import { describe, it, expect } from 'vitest'
import { createGuard, COOLDOWNS } from '../src/fetchguard.js'

const DAY = 24 * 3600e3

const make = () => {
  const clock = { t: 1e12 }
  const calls = { read: 0, writes: [] }
  const mirror = { shared: null, failRead: false, failWrite: false }
  const guard = createGuard({
    now: () => clock.t,
    read: async () => { calls.read++; if (mirror.failRead) throw Error('no database'); return mirror.shared },
    write: async (env, state) => { if (mirror.failWrite) throw Error('no database'); calls.writes.push(state) }
  })
  return { guard, clock, calls, mirror }
}

describe('report fetch pause', () => {
  it('is open until the game CDN throttles the host', () => {
    const { guard } = make()
    expect(guard.status()).toMatchObject({ paused: false, retryIn: 0, trips: 0 })
  })

  it('pauses after a throttled answer and mirrors the pause', async () => {
    const { guard, clock, calls } = make()
    const state = await guard.trip(null, 'the game CDN answered 429')
    expect(state).toMatchObject({ paused: true, retryIn: COOLDOWNS[0] / 1000, trips: 1 })
    expect(calls.writes).toHaveLength(1)
    expect(calls.writes[0].blockedUntil).toBe(clock.t + COOLDOWNS[0])
  })

  it('waits longer each time it is throttled again', async () => {
    const { guard } = make()
    await guard.trip(null, 'first')
    expect((await guard.trip(null, 'second')).retryIn).toBe(COOLDOWNS[1] / 1000)
    expect((await guard.trip(null, 'third')).retryIn).toBe(COOLDOWNS[2] / 1000)
    expect((await guard.trip(null, 'fourth')).retryIn).toBe(COOLDOWNS[3] / 1000)
    expect((await guard.trip(null, 'fifth')).retryIn).toBe(COOLDOWNS[3] / 1000)
  })

  it('starts over after a quiet day', async () => {
    const { guard, clock } = make()
    await guard.trip(null, 'first')
    await guard.trip(null, 'second')
    clock.t += DAY + 1
    expect((await guard.trip(null, 'later')).retryIn).toBe(COOLDOWNS[0] / 1000)
  })

  it('opens again when the pause runs out', async () => {
    const { guard, clock } = make()
    await guard.trip(null, 'throttled')
    clock.t += COOLDOWNS[0] + 1
    expect(guard.status()).toMatchObject({ paused: false, retryIn: 0 })
  })

  it('takes the longer pause another isolate wrote', async () => {
    const { guard, clock, mirror } = make()
    mirror.shared = { blockedUntil: clock.t + 5 * 3600e3, trips: 2, trippedAt: clock.t, reason: 'the game CDN answered 429' }
    expect(await guard.sync(null)).toMatchObject({ paused: true, retryIn: 5 * 3600, trips: 2 })
  })

  it('never shortens a pause another isolate set', async () => {
    const { guard, clock, mirror } = make()
    mirror.shared = { blockedUntil: clock.t + 5 * 3600e3, trips: 2, trippedAt: clock.t }
    const state = await guard.trip(null, 'throttled again')
    expect(state.trips).toBe(3)
    expect(state.retryIn).toBe(COOLDOWNS[2] / 1000)
  })

  it('reads the mirror once', async () => {
    const { guard, calls } = make()
    await guard.sync(null)
    await guard.sync(null)
    expect(calls.read).toBe(1)
  })

  it('keeps its own pause when the mirror cannot be read or written', async () => {
    const { guard, mirror } = make()
    mirror.failRead = true
    mirror.failWrite = true
    expect((await guard.trip(null, 'throttled')).paused).toBe(true)
    expect((await guard.sync(null)).paused).toBe(true)
  })
})