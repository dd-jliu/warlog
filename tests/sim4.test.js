import { describe, it, expect } from 'vitest'
import { simulate4, simulate4Async, lineUp4, loadoutOf, droppedOf, supportOf, isV4, builtinModel4 } from '../src/sim4.js'
import { DEALT_STATE_EXPONENT, TAKEN_STATE_EXPONENT } from '../src/buffmodel.js'
import { builtinModel } from '../src/sim.js'
import { heroArmy } from '../src/lookup.js'
import { skillOf } from '../src/skillmodel.js'
import { skillLevels } from '../src/dict/skilllevels.js'

const eff = (effectId, value) => ({ effectId, value })
// 50021 carries 502145, which the pool has seen it cast, and 502125, which it never casts.
const hero = (hp = 1e6, skills = [{ skillId: 502145 }, { skillId: 502125 }], id = 50021) => ({
  id,
  hp,
  skills,
  effects: [eff(50015, 1e5), eff(50017, 2e4), eff(50011, 0.4), eff(50012, 2.1)]
})
const team = (hp = 1e6, n = 5) => Array.from({ length: n }, () => hero(hp))

describe('asynchronous simulation', () => {
  it('keeps the seeded results identical across batches', async () => {
    const a = { heroes: team() }, b = { heroes: team() }
    const opts = { trace: true, bucketMs: 2000, support: true, taken: true, troops: true }
    const progress = []
    const result = await simulate4Async(a, b, builtinModel4, 25, opts, {
      onProgress: count => progress.push(count), pause: async () => {}
    })
    expect(result).toEqual(simulate4(a, b, builtinModel4, 25, opts))
    expect(progress.at(-1)).toBe(25)
    expect(progress.every((n, i) => !i || n > progress[i - 1])).toBe(true)
  })

  it('does not publish results after cancellation during the first yield', async () => {
    let current = true
    const a = { heroes: team() }, b = { heroes: team() }
    const progress = []
    const result = await simulate4Async(a, b, builtinModel4, 25, {}, {
      onProgress: count => progress.push(count), isCurrent: () => current,
      pause: async () => { current = false }
    })
    expect(result).toBeNull()
    expect(progress).toEqual([])
  })
})

describe('v4 simulator', () => {
  it('is a v4 model', () => {
    expect(isV4(builtinModel4)).toBe(true)
    expect(isV4(builtinModel)).toBe(false)
    expect(isV4(null)).toBe(false)
  })

  it('casts only the carried skills the pool has seen that hero cast', () => {
    expect(loadoutOf(hero()).map(s => s.id)).toEqual([502145])
    // A skill of another hero, and one the table does not know at all, are left out.
    expect(loadoutOf(hero(1e6, [{ skillId: 502145 }], 50006)).map(s => s.id)).toEqual([])
    expect(loadoutOf(hero(1e6, [{ skillId: 1 }])).map(s => s.id)).toEqual([])
    expect(loadoutOf({ id: 50021, skills: [] })).toEqual([])
  })

  it('is deterministic for a fixed seed', () => {
    expect(simulate4(team(), team(), builtinModel4, 30)).toEqual(simulate4(team(), team(), builtinModel4, 30))
  })

  it('gives the stronger side the win and counts every run', () => {
    const sim = simulate4(team(2e6), team(1e6), builtinModel4, 100)
    expect(sim.wins[0]).toBeGreaterThan(sim.wins[1])
    expect(sim.wins[0] + sim.wins[1] + sim.wins[2]).toBe(100)
  })

  it('a hero without hit points is dead from the start', () => {
    const sim = simulate4([hero(null)], team(1e6, 1), builtinModel4, 20)
    expect(sim.wins).toEqual([0, 20, 0])
    expect(sim.damage[0][0]).toBe(0)
    expect(sim.damage[1][0]).toBe(0)
  })

  it('a hero that casts nothing deals nothing and the fight draws', () => {
    const idle = team(1e6, 5).map(h => ({ ...h, skills: [] }))
    const sim = simulate4(idle, idle, builtinModel4, 20)
    expect(sim.wins).toEqual([0, 0, 20])
    expect(sim.seconds).toBe(builtinModel4.cap)
  })

  it('decides a fight that runs out of time by the troops each side still has', () => {
    const idle = soldiers => team(1e6, 5).map(h => ({ ...h, skills: [], soldiers }))
    const sim = simulate4(idle(100), idle(50), builtinModel4, 20)
    expect(sim.wins).toEqual([20, 0, 0])
    expect(sim.seconds).toBe(builtinModel4.cap)
  })

  it('leaves a fight that runs out of time level a draw', () => {
    const idle = soldiers => team(1e6, 5).map(h => ({ ...h, skills: [], soldiers }))
    const sim = simulate4(idle(100), idle(100), builtinModel4, 20)
    expect(sim.wins).toEqual([0, 0, 20])
  })

  it('runs to the time limit of the game', () => {
    expect(builtinModel4.cap).toBe(180)
  })

  it('reads a side as a player record as well as a list of heroes', () => {
    const list = team()
    expect(lineUp4({ heroes: list })).toEqual(lineUp4(list))
  })

  it('scales the damage with the model rate', () => {
    const total = sim => sim.damage[0].reduce((x, y) => x + y, 0)
    const fast = total(simulate4(team(1e9), team(1e9), { ...builtinModel4, cap: 20 }, 10))
    const slow = total(simulate4(team(1e9), team(1e9), { ...builtinModel4, cap: 20, rate: 0.5 }, 10))
    expect(slow).toBeCloseTo(fast / 2, 6)
  })

  it('leaves the shape alone when nothing is recorded', () => {
    expect(Object.keys(simulate4(team(), team(), builtinModel4, 5)).sort()).toEqual(['damage', 'runs', 'seconds', 'wins'])
  })

  it('records the cast list of the first run when asked', () => {
    const sim = simulate4(team(2e6), team(1e6), builtinModel4, 5, { trace: true })
    expect(sim.trace.length).toBeGreaterThan(0)
    for (const e of sim.trace) {
      expect(e.t).toBeGreaterThanOrEqual(0)
      expect([0, 1]).toContain(e.side)
      expect(e.slot).toBeGreaterThanOrEqual(1)
      expect(e.heroId).toBe(50021)
      expect(typeof e.skillId).toBe('number')
      expect(e.hp).toHaveLength(2)
      expect(e.hp[0]).toHaveLength(5)
      for (const h of e.hits) {
        expect(h.damage).toBeGreaterThan(0)
        expect(h.hpAfter).toBeGreaterThanOrEqual(0)
      }
    }
    // Time never runs backwards, and the last cast of a dead side leaves no hit points behind.
    const times = sim.trace.map(e => e.t)
    expect([...times].sort((x, y) => x - y)).toEqual(times)
    const last = sim.trace[sim.trace.length - 1]
    expect(Math.min(...last.hp[0], ...last.hp[1])).toBe(0)
  })

  it('records nothing for a side that casts nothing', () => {
    const idle = team(1e6, 5).map(h => ({ ...h, skills: [] }))
    expect(simulate4(idle, idle, builtinModel4, 3, { trace: true }).trace).toEqual([])
  })

  it('repeats the same cast list for the same seed', () => {
    const one = simulate4(team(), team(), builtinModel4, 5, { trace: true }).trace
    const two = simulate4(team(), team(), builtinModel4, 5, { trace: true }).trace
    expect(one).toEqual(two)
  })

  it('averages every run into buckets of the timeline', () => {
    const runs = 40
    const sim = simulate4(team(2e6), team(1e6), builtinModel4, runs, { bucketMs: 1000 })
    const b = sim.series.buckets
    expect(sim.series.bucketMs).toBe(1000)
    expect(b.length).toBeGreaterThan(0)
    expect(b[0].t).toBe(0)
    // A bucket only counts the runs that reached it.
    expect(b[0].samples).toBe(runs)
    for (let i = 1; i < b.length; i++) {
      expect(b[i].t).toBe(i * 1000)
      expect(b[i].samples).toBeLessThanOrEqual(b[i - 1].samples)
      expect(b[i].samples).toBeGreaterThan(0)
    }
    // Hit points only ever go down while the same runs are still counted: a later bucket averages
    // over the runs that lived long enough to reach it, so it is not comparable to an earlier one.
    for (const side of [0, 1]) {
      for (let k = 0; k < 5; k++) {
        expect(b[0].hp[side][k]).toBeLessThanOrEqual(side === 0 ? 2e6 : 1e6)
        for (let i = 1; i < b.length; i++) {
          if (b[i].samples === b[i - 1].samples) expect(b[i].hp[side][k]).toBeLessThanOrEqual(b[i - 1].hp[side][k] + 1e-6)
        }
      }
    }
    const end = b[b.length - 1]
    expect(end.alive[0]).toBeGreaterThan(end.alive[1])
    // The buckets add up to the damage the plain result reports.
    for (const side of [0, 1]) {
      const total = b.reduce((x, r) => x + (r.damage[side] * r.samples) / runs, 0)
      const plain = sim.damage[side].reduce((x, y) => x + y, 0)
      expect(Math.abs(total - plain) / plain).toBeLessThan(1e-9)
    }
  })

  it('hands a cast its buffs and the state its ratio was measured in', () => {
    const [skill] = loadoutOf(hero())
    expect(skill.buffs).toEqual([])
    expect(skill.state.dealt).toBeGreaterThan(0)
    expect(skill.state.taken).toBeGreaterThan(0)
    // 50006 casts 500655, which deals nothing and only hands out a buff.
    const support = loadoutOf(hero(1e6, [{ skillId: 500655 }], 50006))
    expect(support.map(s => s.id)).toEqual([500655])
    expect(support[0].ratio).toBe(0)
    expect(support[0].buffs.length).toBeGreaterThan(0)
    for (const b of support[0].buffs) {
      expect(b.count).toBeGreaterThanOrEqual(1)
      expect(b.every).toBeGreaterThan(0)
      expect(b.effects.size).toBeGreaterThan(0)
      expect(b.onEnemy).toBe(false)
    }
  })

  it('scales a hit by the buff state against the state the ratio was measured in', () => {
    const off = simulate4(team(1e9), team(1e9), { ...builtinModel4, buffs: 0 }, 1, { trace: true }).trace[0]
    const on = simulate4(team(1e9), team(1e9), { ...builtinModel4, buffs: 1 }, 1, { trace: true }).trace[0]
    const { dealt, taken } = loadoutOf(hero())[0].state
    // No skill in this fight hands out a buff, so nobody carries one and a hit is the measured
    // ratio with the buffs it was measured under taken off - at the share of that difference the
    // log shows, not at full strength. Nothing draws a random number on the way, so both runs are
    // the same fight up to that scale.
    expect(on.t).toBe(off.t)
    expect(on.hits[0].slot).toBe(off.hits[0].slot)
    expect(on.hits[0].damage).toBeCloseTo(off.hits[0].damage / (Math.pow(dealt, DEALT_STATE_EXPONENT) * Math.pow(taken, TAKEN_STATE_EXPONENT)), 6)
    // The full division would move the hit further from the measured ratio than the log shows:
    // the measured taken state is under 1, so dividing by it in full raises the hit.
    expect(on.hits[0].damage).toBeLessThan(off.hits[0].damage / (dealt * taken))
  })

  it('lets a hero that only hands out buffs change the fight', () => {
    const support = { ...hero(1e6), id: 50006, skills: [{ skillId: 500655 }] }
    const side = [...team(1e6, 4), support]
    const off = simulate4(side, team(1e6), { ...builtinModel4, buffs: 0 }, 20)
    const on = simulate4(side, team(1e6), { ...builtinModel4, buffs: 1 }, 20)
    expect(on.damage).not.toEqual(off.damage)
  })

  it('switches the buffs off without changing the shape', () => {
    expect(Object.keys(simulate4(team(), team(), { ...builtinModel4, buffs: 0 }, 5)).sort()).toEqual(['damage', 'runs', 'seconds', 'wins'])
  })

  it('casts a skill that is cast once, at the moment the log shows', () => {
    // 501775 opens a fight: every caster in the pool casts it once, a little over a second in.
    const opener = { ...hero(1e9), id: 50017, skills: [{ skillId: 501775 }] }
    const [skill] = loadoutOf(opener)
    expect(skill.id).toBe(501775)
    expect(skill.every).toBe(Infinity)
    expect(skill.at).toBeGreaterThan(0)
    const sim = simulate4([opener], team(1e9, 1), builtinModel4, 5, { trace: true })
    const casts = sim.trace.filter(e => e.skillId === 501775)
    expect(casts.length).toBe(1)
    expect(casts[0].t).toBe(skill.at)
  })

  it('keeps a support skill whose one cast is split over several actions', () => {
    // 502155 is cast once per cooldown, but the game writes its three effects as three actions at
    // the same moment, which used to measure a cadence of zero and drop the skill with its buffs.
    const support = { ...hero(1e6), id: 50021, skills: [{ skillId: 502155 }] }
    const [skill] = loadoutOf(support)
    expect(skill.id).toBe(502155)
    expect(skill.every).toBeGreaterThan(0)
    expect(skill.buffs.length).toBeGreaterThan(0)
  })

  it('counts the enemies a cast reaches from the casts that reach one', () => {
    // 502715 hands out its buff in one action and hits in another; the buff half declares no enemy.
    const [skill] = loadoutOf({ ...hero(1e6), id: 50027, skills: [{ skillId: 502715 }] })
    expect(skill.ratio).toBeGreaterThan(0)
    expect(skill.enemyCount).toBeGreaterThan(0)
  })
})

describe('the Gorilla and the troops', () => {
  const gorilla = (hp = 5e6, soldiers = 350) => ({ id: 1000000, name: 'Harambe', hp, maxHp: hp, soldiers, effects: [] })
  const soldiers = (list, n) => list.map(h => ({ ...h, soldiers: n }))
  // 50006 casts 500645, which the log shows landing on the Gorilla as often as on the heroes.
  const murphy = (hp = 1e6, n = 500) => ({ id: 50006, hp, soldiers: n, skills: [{ skillId: 500645 }], effects: [eff(50015, 1e5), eff(50017, 2e4), eff(50011, 0.4), eff(50012, 2.1)] })

  it('puts the Gorilla on the field as a target and keeps the drone out of reach', () => {
    const units = supportOf({ heroes: team(), gorilla: gorilla(), droneUnit: { id: 1000, level: 145, skills: [{ skillId: 700105 }] } })
    expect(units.map(u => [u.slot, u.target])).toEqual([[6, true], [7, false]])
    expect(units[0].hp).toBe(5e6)
    expect(units[0].soldiers).toBe(350)
    expect(units[0].skills).toEqual([])
    expect(units[1].skills.map(s => s.id)).toEqual([700105])
  })

  it('produces the same second simulation for a saved Gorilla with string HP', () => {
    const attackers = { heroes: Array.from({ length: 5 }, () => murphy()) }
    const current = { heroes: soldiers(team(1e6), 100), gorilla: gorilla() }
    const legacy = { ...current, gorilla: { ...current.gorilla, hp: String(current.gorilla.hp) } }
    const model = { ...builtinModel4, seed: 42 }
    const first = simulate4(attackers, current, model, 10, { taken: true })
    expect(first.takenSupport[1]).toBeGreaterThan(0)
    expect(simulate4(attackers, legacy, model, 10, { taken: true })).toEqual(first)
    expect(supportOf({ gorilla: { ...gorilla(), hp: 'not HP' } })).toEqual([])
    expect(supportOf({ gorilla: { ...gorilla(), hp: undefined, maxHp: '5000000' } })[0].hp).toBe(5e6)
  })

  it('lets the Gorilla take the share of the hits the log shows', () => {
    const [skill] = loadoutOf(murphy())
    expect(skill.gorilla).toBeGreaterThan(0)
    const sim = simulate4({ heroes: [murphy(), murphy(), murphy(), murphy(), murphy()], gorilla: gorilla() }, { heroes: team(1e9), gorilla: gorilla() }, builtinModel4, 5, { trace: true })
    expect(sim.trace.flatMap(e => e.hits).filter(h => h.slot === 6).length).toBeGreaterThan(0)
  })

  it('keeps a side alive while its Gorilla stands', () => {
    const foe = { heroes: soldiers(team(1e6), 100) }
    const withGorilla = simulate4({ heroes: soldiers(team(1e6), 100), gorilla: gorilla() }, foe, builtinModel4, 20, { troops: true })
    const without = simulate4({ heroes: soldiers(team(1e6), 100) }, foe, builtinModel4, 20, { troops: true })
    expect(withGorilla.troopsStart).toEqual([850, 500])
    expect(withGorilla.wins[0]).toBeGreaterThan(without.wins[0])
  })

  it('calls a side out when it has no soldiers left', () => {
    const sim = simulate4({ heroes: [soldiers([hero(1e6)], 100)[0]], gorilla: gorilla() }, { heroes: soldiers(team(1e6), 100) }, builtinModel4, 20, { troops: true })
    expect(sim.wins[0]).toBe(0)
    expect(sim.troops[0]).toBe(0)
    expect(sim.troops[1]).toBeGreaterThan(0)
  })

  it('falls back on the units when a record carries no soldier counts', () => {
    const sim = simulate4(team(2e6), team(1e6), builtinModel4, 20, { troops: true })
    expect(sim.troopsStart).toEqual([0, 0])
    expect(sim.wins[0]).toBeGreaterThan(sim.wins[1])
  })
})

describe('the drone', () => {
  // 1000 carries 700105, which the log shows it land on the enemy heroes and on the Gorilla.
  const drone = (attack = 1e5) => ({ id: 1000, level: 166, attack, skills: [{ skillId: 700105 }] })
  const side = (attack = 1e5) => ({ heroes: team(1e9), droneUnit: drone(attack) })

  it('reads the damage per point of attack the pool measured for it', () => {
    const [skill] = loadoutOf(drone())
    expect(skill.id).toBe(700105)
    expect(skill.ratio).toBeGreaterThan(0)
    expect(skill.enemyCount).toBeGreaterThan(0)
    expect(skill.state.taken).toBeGreaterThan(0)
    expect(supportOf({ droneUnit: drone() })[0].attack).toBe(1e5)
  })

  it('deals damage without entering the hero rows', () => {
    const sim = simulate4(side(), team(1e9), builtinModel4, 20, { support: true, trace: true })
    expect(sim.damageSupport[0]).toBeGreaterThan(0)
    expect(sim.damageSupport[1]).toBe(0)
    expect(sim.trace.some(e => e.slot === 7 && e.hits.length > 0)).toBe(true)
    // The hero rows are still the five heroes, and nothing ever lands on a drone.
    expect(sim.damage[0]).toHaveLength(5)
    expect(sim.trace.flatMap(e => e.hits).some(h => h.slot === 7)).toBe(false)
  })

  it('leaves a record without a drone attack exactly as it was', () => {
    const without = simulate4(side(null), team(1e9), builtinModel4, 20, { support: true })
    expect(without.damageSupport).toEqual([0, 0])
    expect(simulate4(side(null), team(1e9), { ...builtinModel4, drone: 0 }, 20, { support: true })).toEqual(without)
  })

  it('switches the drone damage off without changing the shape', () => {
    expect(simulate4(side(), team(1e9), { ...builtinModel4, drone: 0 }, 20, { support: true }).damageSupport).toEqual([0, 0])
    expect(Object.keys(simulate4(side(), team(1e9), { ...builtinModel4, drone: 0 }, 5)).sort()).toEqual(['damage', 'runs', 'seconds', 'wins'])
  })

  // A drone that carries three stars the pool has never measured: 700104, the four-star variant of
  // the main skill, whose group has measured skills that only hit, and 714020 and 714040, chip
  // variants whose groups only hand out a buff or a shield.
  const variant = () => ({ id: 1000, level: 278, attack: 291007, skills: [700104, 714020, 714040].map(skillId => ({ skillId })) })

  it('reads a hit the pool never saw from a measured skill of the same group', () => {
    // 700104 is the one variant whose group has a measured skill that only hits, and the unit keeps
    // the id it actually carries.
    expect(loadoutOf(variant()).map(s => s.id)).toEqual([700104])
    // The two chip variants have measured skills of their group that only hand out a buff or a
    // shield. Those are left out rather than guessed at: handing them out changed fights that
    // were already right, and the values they hand out at this star are unknown.
    expect(droppedOf(variant())).toEqual([714020, 714040])
  })

  it('leaves out a variant whose group only hands out a buff or a shield', () => {
    // 714020 and 714040 are chip variants whose measured stars only hand out buffs or shields.
    const unit = { id: 1000, level: 198, attack: 121197, skills: [{ skillId: 714020 }, { skillId: 714040 }, { skillId: 700105 }] }
    expect(loadoutOf(unit).map(s => s.id)).toEqual([700105])
    expect(droppedOf(unit)).toEqual([714020, 714040])
  })

  it('prefers the measured skill that declares the same damage ratio', () => {
    // 700104 declares a ratio of 1.4, like the five-star 700105 and unlike the six-star 700106, so
    // the measured hit it reads is the one 700105 was measured with.
    const [main] = loadoutOf({ id: 1000, skills: [{ skillId: 700104 }] })
    expect(main.id).toBe(700104)
    expect(main.ratio).toBe(loadoutOf({ id: 1000, skills: [{ skillId: 700105 }] })[0].ratio)
    expect(main.ratio).not.toBe(loadoutOf({ id: 1000, skills: [{ skillId: 700106 }] })[0].ratio)
    // The cadence the log shows is the one the measured skill was measured with.
    expect(main.at).toBe(9000)
    expect(main.every).toBe(9000)
  })

  it('leaves out a variant whose whole group the pool has never seen', () => {
    // 713020 opens the 713 chip series, which no report in the pool carries at any star.
    const unit = { id: 1000, level: 278, attack: 291007, skills: [{ skillId: 713020 }, { skillId: 700105 }] }
    expect(loadoutOf(unit).map(s => s.id)).toEqual([700105])
    expect(droppedOf(unit)).toEqual([713020])
  })

  it('does not cast a measured skill twice when the unit also carries the variant', () => {
    // 700103 has no measured entry of its own and reads from 700105, which the unit also carries.
    const unit = { id: 1000, level: 278, attack: 291007, skills: [{ skillId: 700103 }, { skillId: 700105 }] }
    expect(loadoutOf(unit).map(s => s.id)).toEqual([700105])
    expect(droppedOf(unit)).toEqual([700103])
  })

  it('lets a drone that carries only variants deal damage', () => {
    const sim = simulate4({ heroes: team(1e9), droneUnit: variant() }, team(1e9), builtinModel4, 20, { support: true, trace: true })
    expect(sim.damageSupport[0]).toBeGreaterThan(0)
    expect(sim.trace.some(e => e.slot === 7 && e.hits.length > 0)).toBe(true)
  })

  it('leaves a hero that carries a skill of another unit alone', () => {
    // The group table only holds the drone's skills, so a hero never reads anything from it.
    const unit = hero(1e6, [{ skillId: 714170 }])
    expect(loadoutOf(unit)).toEqual([])
    expect(droppedOf(unit)).toEqual([714170])
  })
})

describe('shields', () => {
  // 50021 casts 502180, which deals nothing and hands a shield to its own side.
  const lucius = (hp = 1e6) => ({ id: 50021, hp, skills: [{ skillId: 502180 }], effects: [eff(50015, 1e5), eff(50017, 2e4), eff(50011, 0.4), eff(50012, 2.1)] })

  it('reads the shield a skill hands to its own side', () => {
    const [skill] = loadoutOf(lucius())
    expect(skill.id).toBe(502180)
    expect(skill.shield.perCast).toBeGreaterThan(0)
    expect(skill.shield.perAttack).toBeGreaterThan(0)
    expect(skill.shield.every).toBeGreaterThan(0)
    expect([...skill.shield.slots.keys()].sort()).toEqual([1, 2, 3, 4, 5])
  })

  it('lets a shield take a hit before the hit points do', () => {
    // Hit points high enough that the fight outlasts the first shield, which goes out two seconds in.
    const side = [lucius(1e9), ...team(1e9, 4)]
    const on = simulate4(side, team(1e9), builtinModel4, 3, { trace: true }).trace.flatMap(e => e.hits)
    const off = simulate4(side, team(1e9), { ...builtinModel4, shields: 0 }, 3, { trace: true }).trace.flatMap(e => e.hits)
    expect(on.some(h => h.absorbed > 0)).toBe(true)
    expect(off.every(h => h.absorbed === 0)).toBe(true)
    // The hit itself is still counted whole, shield or no shield.
    expect(on.every(h => h.damage > 0)).toBe(true)
  })
})
describe('the damage-taken scale', () => {
  const total = list => list.reduce((x, y) => x + y, 0)
  const POWER = 5e7
  const side = (extra = {}) => ({ power: POWER, heroes: team(1e9).map(h => ({ ...h, ...extra })) })
  const took = (a, b, m = builtinModel4) => total(simulate4(a, b, m, 5, { taken: true }).taken[1])

  it('leaves a fight alone when a side carries no power', () => {
    // A bare list of heroes has no power, and the power ratio carries the scale.
    expect(simulate4(team(), team(), builtinModel4, 5)).toEqual(simulate4(team(), team(), { ...builtinModel4, scale: 0 }, 5))
  })

  it('switches the scale off without changing the shape', () => {
    expect(Object.keys(simulate4(side(), side(), { ...builtinModel4, scale: 0 }, 5)).sort()).toEqual(['damage', 'runs', 'seconds', 'wins'])
  })

  it('makes a target that resists more take less, and only when the scale is on', () => {
    const tough = side({ effects: [...hero().effects, eff(76057, 0.6), eff(76050, 0.4), eff(76150, 0.3)] })
    const plain = side()
    expect(took(plain, tough)).toBeLessThan(took(plain, plain))
    // The same two fights without the scale are the same fight.
    expect(took(plain, tough, { ...builtinModel4, scale: 0 })).toBe(took(plain, plain, { ...builtinModel4, scale: 0 }))
  })

  it('makes a target that wears better gear take less', () => {
    const geared = side({ gear: [{ equipId: 410100, equipLv: 40, promote: 25 }, { equipId: 410200, equipLv: 40, promote: 25 }] })
    expect(took(side(), geared)).toBeLessThan(took(side(), side()))
  })

  it('makes the stronger side hit harder', () => {
    const strong = { power: POWER * 2, heroes: team(1e9) }
    expect(took(strong, side())).toBeGreaterThan(took(side(), side()))
    expect(took(strong, side(), { ...builtinModel4, scale: 0 })).toBe(took(side(), side(), { ...builtinModel4, scale: 0 }))
  })
})

describe('the static state, the counter state and the crit', () => {
  // 50021 is an aircraft hero; a missile hero takes less from it and a tank hero does not.
  const BOOST = { tank: 75153, missile: 75154, air: 75155 }
  const attacker = (extra = []) => [{ ...hero(1e9, [{ skillId: 502145 }], 50021), effects: [...hero(1e9).effects, ...extra] }]
  const defender = (id, extra = []) => [{ ...hero(1e9, [], id), effects: [...hero(1e9).effects, ...extra] }]
  const firstHit = (a, b) => simulate4(a, b, builtinModel4, 1, { trace: true }).trace[0].hits[0]

  it('carries the state its ratio was measured in', () => {
    const [skill] = loadoutOf(hero())
    expect(skill.state.staticDealt).toBeGreaterThan(1)
    expect(skill.state.countered).toBeGreaterThanOrEqual(0)
    expect(skill.state.countered).toBeLessThanOrEqual(1)
  })

  it('lets the troop counter cut a hit, over the state the ratio was measured in', () => {
    // Both fights are the same fight up to the counter: one target, the same random numbers.
    const countered = firstHit(attacker(), defender(50015))
    const free = firstHit(attacker(), defender(50007))
    expect(countered.damage / free.damage).toBeCloseTo(1 - builtinModel4.counter, 6)
  })

  it('scales a hit by the troop-type attack boost against the state it was measured in', () => {
    const plain = firstHit(attacker(), defender(50015))
    const boosted = firstHit(attacker([eff(BOOST.air, 0.3)]), defender(50015))
    // The measured state divides out, so the boost is what is left.
    expect(boosted.damage / plain.damage).toBeCloseTo(1.3, 6)
  })

  it('gives the counter boost to a caster that counters its target', () => {
    const free = firstHit(attacker(), defender(50015))
    const countering = firstHit(attacker([eff(50151, 0.1)]), defender(50007))
    const counteringWithout = firstHit(attacker(), defender(50007))
    expect(countering.damage / counteringWithout.damage).toBeCloseTo(1.1, 6)
    // The same caster against a target it does not counter keeps nothing of the boost.
    expect(firstHit(attacker([eff(50151, 0.1)]), defender(50015)).damage).toBeCloseTo(free.damage, 6)
  })

  it('lowers the chance a hit crits when the target carries 50153', () => {
    const plain = simulate4(attacker(), defender(50015), builtinModel4, 1, { trace: true }).trace[0].hits
    const guarded = simulate4(attacker(), defender(50015, [eff(50153, 0.224)]), builtinModel4, 1, { trace: true }).trace[0].hits
    expect(guarded.map(h => h.slot)).toEqual(plain.map(h => h.slot))
    expect(guarded.filter(h => h.crit).length).toBeLessThanOrEqual(plain.filter(h => h.crit).length)
    expect(guarded[0].damage).toBeLessThanOrEqual(plain[0].damage)
  })

  it('lowers the damage a crit does when the target carries 50154', () => {
    // A caster that always crits, so the hit under the lens is a critical one.
    const always = [{ ...hero(1e9, [{ skillId: 502145 }], 50021), effects: [eff(50015, 1e5), eff(50017, 2e4), eff(50011, 1), eff(50012, 2.1)] }]
    const plain = firstHit(always, defender(50015))
    const guarded = firstHit(always, defender(50015, [eff(50154, 0.4)]))
    expect(plain.crit).toBe(true)
    expect(guarded.crit).toBe(true)
    expect(guarded.damage / plain.damage).toBeCloseTo(1 - 0.2749 * 0.4, 6)
  })

  it('reads nothing for a unit that carries none of these effects', () => {
    const [unit] = lineUp4([hero()])
    expect(unit.boost).toBe(0)
    expect(unit.counterBoost).toBe(0)
    expect(unit.critTaken.size).toBe(0)
    expect(supportOf({ gorilla: { id: 1000000, hp: 5e6, effects: [] } })[0].critTaken.size).toBe(0)
  })
})

describe('skill levels', () => {
  // 50021 carries 502145, whose level the log shows moving the damage it deals.
  const at = (level, id = 50021, skillId = 502145) => loadoutOf({ ...hero(1e6, [{ skillId, skillLv: level }], id) })[0]
  const measured = skillOf(502145).damageOverAttack.median
  const [reference, exponent, low, high] = skillLevels[502145]

  it('leaves a record that carries no level alone', () => {
    expect(at(undefined).ratio).toBe(measured)
    expect(at(0).ratio).toBe(measured)
  })

  it('keeps the measured ratio at the reference level', () => {
    // (reference / reference) ^ exponent is exactly 1, so the ratio is untouched.
    expect(at(reference).ratio).toBe(measured)
  })

  it('moves the damage with the level, inside the range the log shows', () => {
    const below = at(reference - 1).ratio
    const above = at(reference + 1).ratio
    expect(below).toBeLessThan(measured)
    expect(above).toBeGreaterThan(measured)
    expect(above / measured).toBeCloseTo(Math.pow((reference + 1) / reference, exponent), 9)
  })

  it('holds a level outside that range at its edge', () => {
    expect(at(high + 10).ratio).toBe(at(high).ratio)
    expect(at(Math.max(1, low - 5)).ratio).toBe(at(low).ratio)
  })

  it('leaves a skill the log shows no level effect for alone', () => {
    // 50006 casts 500645, which the pool measured and the level table does not move.
    expect(skillLevels[500645]).toBeUndefined()
    const unit = { id: 50006, hp: 1e6, skills: [{ skillId: 500645, skillLv: 20 }], effects: hero().effects }
    expect(loadoutOf(unit)[0].ratio).toBe(skillOf(500645).damageOverAttack.median)
  })

  it('leaves a variant read from another skill of the same group alone', () => {
    // 700104 has no measured entry of its own and reads from 700105, at that skill's level.
    const variant = loadoutOf({ id: 1000, skills: [{ skillId: 700104, skillLv: 1 }] })[0]
    expect(variant.ratio).toBe(loadoutOf({ id: 1000, skills: [{ skillId: 700105 }] })[0].ratio)
  })
})

describe('the crit chance', () => {
  // Two sides that cannot die, so every run reaches the cap and every cast lands.
  const caster = rate => [{ ...hero(1e12, [{ skillId: 502145 }], 50021), effects: [eff(50015, 1e5), eff(50017, 2e4), eff(50011, rate), eff(50012, 2.1)] }]
  const target = v => [{ ...hero(1e12, [], 50015), effects: [...hero(1e12).effects, ...(v ? [eff(50153, v)] : [])] }]
  const shareOf = (rate, v, runs = 60) => {
    let hits = 0, crits = 0
    for (let seed = 1; seed <= runs; seed++) {
      const sim = simulate4(caster(rate), target(v), { ...builtinModel4, seed, cap: 20 }, 1, { trace: true })
      for (const ev of sim.trace) for (const h of ev.hits) { hits++; if (h.crit) crits++ }
    }
    return crits / hits
  }

  it('leaves the chance at the rate of the caster when the target carries no 50153', () => {
    const share = shareOf(0.815, 0)
    expect(share).toBeGreaterThan(0.74)
    expect(share).toBeLessThan(0.89)
  })

  it('takes the same points off whatever the rate of the caster', () => {
    // The second fight: a caster at 0.815 and one at 0.478 against a target at 0.224. The log crits
    // 0.75 and 0.26 of those hits; a share of the rate would leave 0.31 and 0.18.
    const high = shareOf(0.815, 0.224)
    const low = shareOf(0.478, 0.224)
    expect(high).toBeGreaterThan(0.48)
    expect(high).toBeLessThan(0.64)
    expect(low).toBeGreaterThan(0.17)
    expect(low).toBeLessThan(0.29)
    expect(Math.abs((0.815 - high) - (0.478 - low))).toBeLessThan(0.06)
  })

  it('never lets a target take the chance below nothing', () => {
    expect(shareOf(0.2, 1)).toBe(0)
  })
})

