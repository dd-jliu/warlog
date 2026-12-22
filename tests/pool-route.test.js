import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'
import { createRequire } from 'node:module'
import { gunzipSync } from 'node:zlib'
import { backup } from '../src/backup.js'
import { isPvP, saveReport, readReports } from '../src/pool.js'

const loadBuiltWorker = createRequire(import.meta.url)('./helpers/built-worker.cjs')

let fresh, worker
beforeAll(async () => {
  fresh = (await loadBuiltWorker()).createWorker
})
beforeEach(() => { worker = fresh() })

const env = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_KEY: 'anon-key' }
const firstId = Object.keys(backup)[0]
const bin = () => new Uint8Array(gunzipSync(Buffer.from(backup[firstId], 'base64')))
const post = body => new Request('https://warlog.test/reports', { method: 'POST', body })

// Stands in for PostgREST and records what the worker asked for.
const stub = (reply, status = 200) => {
  const calls = []
  vi.stubGlobal('fetch', async (url, init = {}) => {
    calls.push({ url: String(url), init })
    return new Response(JSON.stringify(reply), { status, headers: { 'content-type': 'application/json' } })
  })
  return calls
}
afterEach(() => vi.unstubAllGlobals())

describe('sample pool route', () => {
  it('answers 503 until the host is configured', async () => {
    expect((await worker.fetch(post(bin()))).status).toBe(503)
    expect((await worker.fetch(new Request('https://warlog.test/model'))).status).toBe(503)
  })

  it('accepts an upload without any credential', async () => {
    stub([])
    const res = await worker.fetch(post(bin()), env)
    expect(res.status).toBe(200)
    expect((await res.json()).id).toBe(firstId)
  })

  it('stores an uploaded report without its identity fields', async () => {
    const calls = stub([])
    const res = await worker.fetch(post(bin()), env)
    expect(res.status).toBe(200)
    expect((await res.json()).id).toBe(firstId)
    expect(calls[0].url).toContain('/rest/v1/reports')
    // Insert only: an upsert would need an UPDATE policy the anon role does not have.
    expect(calls[0].init.headers.Prefer).toContain('ignore-duplicates')
    expect(calls[0].init.headers.apikey).toBe('anon-key')
    const stored = JSON.parse(JSON.parse(calls[0].init.body)[0].payload)
    expect(stored.sides[0].name).toBeUndefined()
    expect(stored.sides[0].server).toBeUndefined()
    expect(stored.actions.length).toBeGreaterThan(0)
    expect(stored.sides[0].heroes).toHaveLength(5)
    // No identity field may survive anywhere in the stored copy.
    const keys = new Set()
    const walk = o => { if (o && typeof o === 'object') for (const k of Object.keys(o)) { keys.add(k); walk(o[k]) } }
    walk(stored)
    for (const k of ['uid', 'allianceInfo', 'srcServerId', 'pointId']) expect(keys.has(k)).toBe(false)
  })

  it('writes with the service key when the host has one', async () => {
    const calls = stub([])
    const res = await worker.fetch(post(bin()), { ...env, SUPABASE_SERVICE_KEY: 'service-key' })
    expect(res.status).toBe(200)
    expect(calls[0].init.headers.apikey).toBe('service-key')
    expect(calls[0].init.headers.Authorization).toBe('Bearer service-key')
  })

  it('refuses a body that is not a report', async () => {
    stub([])
    expect((await worker.fetch(post(new Uint8Array([1, 2, 3])), env)).status).toBe(400)
  })

  it('answers 405 for a GET on /reports', async () => {
    stub([])
    expect((await worker.fetch(new Request('https://warlog.test/reports'), env)).status).toBe(405)
  })

  it('serves the active model without a token', async () => {
    stub([{ id: 'fit-1', payload: JSON.stringify({ id: 'fit-1', critRate: 0.3 }), metrics: '{}' }])
    const res = await worker.fetch(new Request('https://warlog.test/model'), env)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.id).toBe('fit-1')
    expect(body.model.critRate).toBe(0.3)
  })

  it('serves no model when none is active', async () => {
    stub([])
    expect((await (await worker.fetch(new Request('https://warlog.test/model'), env)).json()).model).toBe(null)
  })
})

describe('player-versus-player rule', () => {
  const player = { monster: 0, npc: false }
  const report = (a, b) => ({ id: 'x', sides: [a, b] })

  it('recognises a report of two players', () => {
    expect(isPvP(report(player, player))).toBe(true)
    expect(isPvP(report(player, { monster: 1001, npc: false }))).toBe(false)
    expect(isPvP(report(player, { monster: 0, npc: true }))).toBe(false)
    expect(isPvP({ id: 'x' })).toBe(false)
  })

  it('writes nothing for a report against a monster', async () => {
    const calls = stub([])
    expect(await saveReport(env, report(player, { monster: 1001, npc: false }))).toBe(null)
    expect(calls).toHaveLength(0)
  })

  it('drops stored rows that are not player versus player', async () => {
    stub([
      { payload: JSON.stringify(report(player, player)) },
      { payload: JSON.stringify(report(player, { monster: 1001, npc: false })) },
      { payload: 'not json' }
    ])
    const rows = await readReports(env)
    expect(rows).toHaveLength(1)
    expect(rows[0].id).toBe('x')
  })
})
