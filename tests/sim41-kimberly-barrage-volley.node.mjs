import test from 'node:test'
import assert from 'node:assert/strict'
import { builtinModel4, lineUp4, simulate4 } from '../src/sim4.js'
import { heroesOf } from '../src/sim.js'
import { simulate4WithEngine, simulate4AsyncWithEngine } from '../src/sim41.js'
import { simulationScheduleStatus } from '../src/sim41-basic-star-output.js'
import {
  KIMBERLY_BARRAGE_VOLLEY, applyV41KimberlyBarrageVolley,
  isV41KimberlyBarrageVolleyReceipt, v41KimberlyBarrageVolleyNotes
} from '../src/sim41-kimberly-barrage-volley.js'

const HERO = 50009, NORMAL = 500945, BARRAGE = 500955
const TANK = [50006, HERO, 50007, 50021, 50008]
const AIR = [50021, 50019, 50018, 50017, 50027]

function hero(id, overrides = {}) {
  return { id, star:26, level: 150, hp: 100000000, soldiers: 500, gear: [],
    effects: [{ effectId: 50015, value: 100000 }, { effectId: 50011, value: 0 }, { effectId: 50017, value: 30000 }],
    skills: [], ...overrides }
}
function pair({ side = 0, slot = 2, weapon = 30, skillLv = 40, skills, gorilla = false } = {}) {
  const tank = TANK.slice()
  ;[tank[slot - 1], tank[1]] = [tank[1], tank[slot - 1]]
  const attacker = { power: 63360000, heroes: tank.map(id => hero(id)) }
  const defender = { power: 53830000, heroes: AIR.map(id => hero(id)) }
  const kim = attacker.heroes[slot - 1]
  if (weapon !== undefined) kim.weapon = weapon
  kim.skills = skills ?? [{ skillId: NORMAL, skillLv, slot: 1 }, { skillId: BARRAGE, skillLv, slot: 2 }]
  if (gorilla) defender.gorilla = { id: 80000, hp: 100000000, soldiers: 500 }
  return { sides: side === 0 ? [attacker, defender] : [defender, attacker], side, slot, attacker, defender }
}
const model = (cap = 10.5) => ({ ...builtinModel4, cap, seed: 1397, spread: 0, buffs: 0, shields: 0, scale: 0 })
const run = (p, { m = model(), engineVersion = 'v4.1' } = {}) =>
  simulate4WithEngine(...p.sides, m, 1, { trace: true, engineVersion })
const events = (r, p, id = BARRAGE) =>
  r.trace.filter(x => x.side === p.side && x.slot === p.slot && x.heroId === HERO && x.skillId === id)
const volleyReceipts = r => (r.engineExperiment?.applied ?? []).filter(isV41KimberlyBarrageVolleyReceipt)
const total = (r, p) => events(r, p).reduce((s, e) => s + e.hits.reduce((q, h) => q + h.damage, 0), 0)

test('V4.1 expands one verified Barrage Strike II release into 16 weighted hits while V4 keeps the single-entry dispatch', () => {
  const p = pair()
  const stock = simulate4(...p.sides, model(), 1, { trace: true })
  const v4 = run(p, { engineVersion: 'v4' })
  assert.deepEqual(v4, stock)
  const a = run(p)
  const before = events(stock, p), after = events(a, p)
  assert.equal(before.length, 1)
  assert.equal(before[0].t, 9090)
  assert.equal(before[0].hits.length, 1)
  assert.equal(after.length, 1)
  assert.equal(after[0].t, 9090)
  assert.equal(after[0].hits.length, 16)
  assert(after[0].hits.every(h => h.damage > 0 && h.slot >= 1 && h.slot <= 5))
  // The fitted per-entry ratio is reused unchanged for each of the 16 entries.
  assert(Math.abs(total(a, p) / total(stock, p) - 16) < 1e-9)
  const skew = run(p, { m: { ...model(), spread: 0.175, buffs: 1, shields: 1, scale: 1 } })
  const skewEvents = events(skew, p)
  assert.equal(skewEvents.length, 1)
  assert.equal(skewEvents[0].hits.length, 16)
  assert(skewEvents[0].hits.every(h => h.damage > 0))
})

test('a long fight keeps exactly one 9090 ms dispatch per cast and a mirrored Kimberly gets its own receipt', () => {
  const p = pair({ gorilla: true })
  const long = run(p, { m: model(30) })
  const ev = events(long, p)
  assert.deepEqual(ev.map(x => x.t), [9090, 18180, 27270])
  assert(ev.every(x => x.hits.length === 16))
  assert(ev.every(x => x.hits.every(h => h.slot >= 1 && h.slot <= 6)))
  assert(ev.some(x => x.hits.some(h => h.slot === 6)))
  const receipts = volleyReceipts(long)
  assert.equal(receipts.length, 1)
  assert.deepEqual([receipts[0].side, receipts[0].slot, receipts[0].heroId, receipts[0].skillId, receipts[0].entryCount],
    [0, 2, HERO, BARRAGE, 16])
  // Both sides carrying the same skill produce one receipt per side and one
  // dispatch series per caster, never a duplicated schedule.
  const mirror = pair({ gorilla: true })
  mirror.defender.heroes[0] = hero(HERO, { weapon: 30,
    skills: [{ skillId: NORMAL, skillLv: 40, slot: 1 }, { skillId: BARRAGE, skillLv: 40, slot: 2 }] })
  const both = simulate4WithEngine(...mirror.sides, model(), 1, { trace: true, engineVersion: 'v4.1' })
  const mirrorReceipts = volleyReceipts(both)
  assert.deepEqual(mirrorReceipts.map(x => [x.side, x.slot, x.entryCount]).sort(), [[0, 2, 16], [1, 1, 16]])
  for (const [side, slot] of [[0, 2], [1, 1]]) {
    const rows = both.trace.filter(x => x.side === side && x.slot === slot && x.heroId === HERO && x.skillId === BARRAGE)
    assert.deepEqual(rows.map(x => x.t), [9090])
    assert.equal(rows[0].hits.length, 16)
  }
})

test('the receipt records direct-report evidence and all three note languages while schedule status stays intact', async () => {
  const p = pair()
  const a = run(p)
  const receipts = volleyReceipts(a)
  assert.equal(receipts.length, 1)
  const r = receipts[0]
  assert.deepEqual({
    side: r.side, slot: r.slot, kind: r.kind, heroId: r.heroId, skillId: r.skillId, effectId: r.effectId,
    weaponLevel: r.weaponLevel, skillLv: r.skillLv, declaredTargets: r.declaredTargets,
    entryCount: r.entryCount, nominalEntryIntervalMs: r.nominalEntryIntervalMs, perHitRatio: r.perHitRatio,
    firstCastMs: r.firstCastMs, repeatMs: r.repeatMs, evidence: r.evidence,
    reportVerified: r.reportVerified, sourceVersion: r.sourceVersion
  }, {
    side: 0, slot: 2, kind: 'kimberly-barrage-volley', heroId: HERO, skillId: BARRAGE, effectId: 5009550,
    weaponLevel: 30, skillLv: 40, declaredTargets: 1, entryCount: 16, nominalEntryIntervalMs: 100,
    perHitRatio: 0.0887, firstCastMs: 9090, repeatMs: 9090, evidence: 'direct-report-volley',
    reportVerified: true, sourceVersion: '1.0.328'
  })
  assert.equal(r.sourceNote, KIMBERLY_BARRAGE_VOLLEY.sourceNote)
  assert(r.sourceNote.includes('43 reports') && r.sourceNote.includes('131 500955 releases'))
  assert(r.sourceNote.includes('early full-roster positive entries median 18'))
  assert(r.sourceNote.includes('not rerolled after a kill') && r.sourceNote.includes('No outcome labels read'))
  const texts = ['zh', 'en', 'de'].map(lang => v41KimberlyBarrageVolleyNotes(a.engineExperiment.applied, lang))
  assert(texts.every(rows => rows.length === 1 && rows[0].startsWith('A ')))
  assert(texts[0][0].includes('战报已验证条目数') && !texts[0][0].includes('16 个弹体条目'))
  assert(texts[1][0].includes('battle-report-verified number of projectile entries') && !texts[1][0].includes('16 projectile entries'))
  assert(texts[2][0].includes('durch Kampfberichte bestätigte Zahl der Projektil-Einträge') && !texts[2][0].includes('16 Projektil-Einträge'))
  assert(texts[0][0].includes('弹幕轰炸Ⅱ型') && texts[0][0].includes('43 份战报') && texts[0][0].includes('131 次施放'))
  assert(texts[1][0].includes('Barrage Strike II') && texts[1][0].includes('9,090 ms') && texts[1][0].includes('43 reports, 131 casts'))
  assert(texts[2][0].includes('Raketenhagel II') && texts[2][0].includes('9.090 ms') && texts[2][0].includes('43 Berichte, 131 Einsätze'))
  assert.equal(new Set(texts.flat()).size, 3)
  assert(!texts[0][0].includes('弹幕轰炸Ⅱ型：弹幕轰炸Ⅱ型'))
  assert.deepEqual(v41KimberlyBarrageVolleyNotes([{ kind: 'other' }], 'en'), [])
  assert.deepEqual(v41KimberlyBarrageVolleyNotes(a.engineExperiment.applied, 'fr'), texts[1])
  const status = simulationScheduleStatus(p.sides, a.engineExperiment)
  assert.equal(status[0][1].scheduled, true)
  assert.equal(status[0][1].omitted.includes(BARRAGE), false)
  const b = await simulate4AsyncWithEngine(...p.sides, model(), 1, { trace: true, engineVersion: 'v4.1' }, { pause: async () => {} })
  assert.deepEqual(a, b)
})

test('the volley abstains on missing, contradictory or drifted inputs instead of changing the roster', () => {
  const p = pair()
  const raw = heroesOf(p.attacker)
  const units = lineUp4(p.attacker)
  const kimRaw = raw[1], kimUnit = units[1]
  const apply = (r = kimRaw, u = kimUnit, i = 1) => applyV41KimberlyBarrageVolley(r, u, i)
  const ok = apply()
  assert.equal(ok.reason, null)
  assert.equal(isV41KimberlyBarrageVolleyReceipt({ ...ok.receipt, side: 0 }), true)
  const expanded = ok.unit.skills[1]
  assert.equal(expanded.volley, 16)
  assert.equal(expanded.ratio, 0.0887)
  assert.equal(expanded.at, 9090)
  assert.equal(expanded.every, 9090)
  assert.equal(expanded.enemyCount, 1)
  assert.equal(Object.hasOwn(kimUnit.skills[1], 'volley'), false)
  // A second application on the already expanded roster is refused.
  const twice = apply(kimRaw, ok.unit, 1)
  assert.equal(twice.reason, 'kimberly-volley-already-applied')
  assert.equal(twice.unit, ok.unit)
  // Actor identity, position and type guards.
  assert.equal(apply({ ...kimRaw, id: 50008 }, kimUnit, 1).reason, 'unverified-kimberly-volley-actor')
  assert.equal(apply({ ...kimRaw, hp: 0 }, kimUnit, 1).reason, 'unverified-kimberly-volley-actor')
  assert.equal(apply(kimRaw, { ...kimUnit, army: 'air' }, 1).reason, 'unverified-kimberly-volley-actor')
  assert.equal(apply(kimRaw, { ...kimUnit, gorilla: true }, 1).reason, 'unverified-kimberly-volley-actor')
  assert.equal(apply(kimRaw, { ...kimUnit, target: false }, 1).reason, 'unverified-kimberly-volley-actor')
  assert.equal(apply(kimRaw, { ...kimUnit, slot: 3 }, 1).reason, 'unverified-kimberly-volley-actor')
  assert.equal(apply(kimRaw, kimUnit, 0).reason, 'unverified-kimberly-volley-actor')
  assert.equal(apply(kimRaw, { ...kimUnit, attack: 0 }, 1).reason, 'unverified-kimberly-volley-actor')
  // Weapon tier bounds and the exclusive-weapon skill-level caps.
  for (const weapon of [null, undefined, 9, 31, '30', 30.5])
    assert.equal(apply({ ...kimRaw, weapon }, kimUnit, 1).reason, 'unverified-kimberly-volley-weapon')
  const capped = (weapon, level) => apply({ ...kimRaw, weapon,
    skills: kimRaw.skills.map((s, k) => k === 1 ? { ...s, skillLv: level } : s) }, kimUnit, 1)
  assert.equal(capped(10, 33).reason, null)
  assert.equal(capped(10, 34).reason, 'unverified-kimberly-volley-skill-level')
  assert.equal(capped(29, 39).reason, null)
  assert.equal(capped(29, 40).reason, 'unverified-kimberly-volley-skill-level')
  assert.equal(capped(30, 40).reason, null)
  assert.equal(capped(30, 41).reason, 'unverified-kimberly-volley-skill-level')
  // Missing, duplicate, foreign or competing carries.
  const withSkills = skills => apply({ ...kimRaw, skills }, kimUnit, 1)
  assert.equal(withSkills([]).reason, 'unverified-kimberly-volley-carry')
  assert.equal(withSkills(null).reason, 'unverified-kimberly-volley-carry')
  assert.equal(withSkills([{ skillId: NORMAL, skillLv: 40, slot: 1 }]).reason, 'missing-or-competing-kimberly-volley-parent')
  assert.equal(withSkills([{ skillId: NORMAL, skillLv: 40, slot: 1 }, { skillId: BARRAGE, skillLv: 40, slot: 2 },
    { skillId: 500954, skillLv: 1, slot: 3 }]).reason, 'missing-or-competing-kimberly-volley-parent')
  assert.equal(withSkills([{ skillId: NORMAL, skillLv: 40, slot: 1 }, { skillId: BARRAGE, skillLv: 40, slot: 2 },
    { skillId: BARRAGE, skillLv: 1, slot: 3 }]).reason, 'unverified-kimberly-volley-carry')
  assert.equal(withSkills([{ skillId: NORMAL, skillLv: 40, slot: 1 }, { skillId: BARRAGE, skillLv: 40, slot: 1 }]).reason, 'unverified-kimberly-volley-carry')
  assert.equal(withSkills([{ skillId: NORMAL, skillLv: 40, slot: 1 }, { skillId: 999999, skillLv: 1, slot: 2 }]).reason, 'unverified-kimberly-volley-carry')
  assert.equal(withSkills([{ skillId: NORMAL, skillLv: 40, slot: 1 }, { skillId: BARRAGE, skillLv: 0, slot: 2 }]).reason, 'unverified-kimberly-volley-carry')
  // Compiled schedule shape drift.
  assert.equal(apply(kimRaw, { ...kimUnit, skills: undefined }, 1).reason, 'kimberly-volley-compiled-skills-missing')
  const variant = mutate => apply(kimRaw, { ...kimUnit,
    skills: kimUnit.skills.map((s, k) => k === 1 ? mutate({ ...s }) : s) }, 1).reason
  assert.equal(variant(s => { delete s.buffs; return s }), 'kimberly-volley-compiled-shape-drift')
  assert.equal(variant(s => ({ ...s, extra: 1 })), 'kimberly-volley-compiled-shape-drift')
  assert.equal(variant(s => ({ ...s, at: 1550 })), 'kimberly-volley-compiled-shape-drift')
  assert.equal(variant(s => ({ ...s, every: 10000 })), 'kimberly-volley-compiled-shape-drift')
  assert.equal(variant(s => ({ ...s, ratio: 0.1 })), 'kimberly-volley-compiled-shape-drift')
  assert.equal(variant(s => ({ ...s, enemyCount: 2 })), 'kimberly-volley-compiled-shape-drift')
  assert.equal(variant(s => ({ ...s, rule: 'mirrored slot' })), 'kimberly-volley-compiled-shape-drift')
  assert.equal(variant(s => ({ ...s, shield: {} })), 'kimberly-volley-compiled-shape-drift')
  assert.equal(variant(s => ({ ...s, buffs: [{}] })), 'kimberly-volley-compiled-shape-drift')
  assert.equal(variant(s => ({ ...s, slots: {} })), 'kimberly-volley-compiled-shape-drift')
  assert.equal(variant(s => ({ ...s, gorilla: -1 })), 'kimberly-volley-compiled-shape-drift')
  assert.equal(variant(s => ({ ...s, state: { ...s.state, dealt: 0 } })), 'kimberly-volley-compiled-shape-drift')
  assert.equal(variant(s => ({ ...s, id: 500954 })), 'missing-or-competing-kimberly-volley-schedule')
  assert.equal(apply(kimRaw, { ...kimUnit,
    skills: [...kimUnit.skills, { ...kimUnit.skills[1], id: 500954 }] }, 1).reason,
    'missing-or-competing-kimberly-volley-schedule')
})

test('engine-level abstention keeps the V4.1 forecast identical to stock', () => {
  const cases = [
    pair({ weapon: 9 }), pair({ weapon: 31 }), pair({ weapon: null }),
    pair({ weapon: 10, skillLv: 34 }), pair({ weapon: 30, skillLv: 41 }),
    pair({ skills: [{ skillId: NORMAL, skillLv: 40, slot: 1 }] }),
    pair({ skills: [{ skillId: NORMAL, skillLv: 40, slot: 1 }, { skillId: BARRAGE, skillLv: 40, slot: 2 },
      { skillId: 500954, skillLv: 1, slot: 3 }] })
  ]
  for (const p of cases) {
    const stock = simulate4(...p.sides, model(), 1, { trace: true })
    const a = run(p)
    assert.deepEqual(a.trace, stock.trace)
    assert.deepEqual(volleyReceipts(a), [])
  }
})
