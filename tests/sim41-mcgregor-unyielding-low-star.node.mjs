// Dedicated suite for the McGregor base Unyielding Heart low-star projection
// (rows 501310-501314, 0-4★) and the 75200 engine reader in src/sim41-core.js.
// Fixed seed, no wall clock, no network. Every guard is covered with its
// named reason. Every mutation check rewrites a source file on disk, runs a
// named test's assertion against the mutated file, observes that assertion
// fail (and the same assertion pass on the unmutated file), then restores the
// file byte-identically and compares its sha256.
import assert from 'node:assert/strict'
import test from 'node:test'
import crypto from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, join } from 'node:path'
import { heroSkills } from '../src/dict/heroskills.js'
import { skillOf } from '../src/skillmodel.js'
import { lineUp4, builtinModel4 } from '../src/sim4.js'
import { simulate4 } from '../src/sim41-core.js'
import {
  mcgregorUnyieldingLowStarAmount,
  projectV41McGregorUnyieldingLowStar,
  mcgregorUnyieldingLowStarSafe,
  isMcGregorUnyieldingLowStarReceipt
} from '../src/sim41-mcgregor-unyielding-low-star.js'

const MCGREGOR = 50013, STAR_GROUP = 501310, FIVE = 501315, STAT = 75200
const __dirname = dirname(fileURLToPath(import.meta.url))
const modulePath = join(__dirname, '..', 'src', 'sim41-mcgregor-unyielding-low-star.js')
const corePath = join(__dirname, '..', 'src', 'sim41-core.js')
const sha = p => crypto.createHash('sha256').update(readFileSync(p)).digest('hex')
const mutate = (path, from, to) => {
  const before = sha(path)
  const src = readFileSync(path, 'utf8')
  if (src.split(from).length !== 2) throw new Error('mutate target must occur exactly once in ' + path)
  writeFileSync(path, src.replace(from, to))
  return before
}
const restore = (path, before) => {
  const after = sha(path)
  assert.equal(after, before, 'mutation must be restored byte-identically')
}

// Helpers
const rawHero = (overrides = {}) => ({
  id: MCGREGOR, hp: 1e8, weapon: 5, soldiers: 0, gear: [], level: 40, star: 1,
  effects: [{ effectId: 50015, value: 10000 }],
  skills: [
    { skillId: 501300, slot: 1, skillLv: 1 },
    { skillId: 501310, slot: 2, skillLv: 1 },
  ],
  ...overrides
})
const compiledUnitFor = raw => {
  const team = { heroes: [raw, { id: 50007, hp: 0, soldiers: 0, gear: [], effects: [], skills: [] }, { id: 50014, hp: 1e8, soldiers: 0, gear: [], effects: [{ effectId: 50015, value: 10000 }], skills: [] }] }
  return lineUp4(team)[0]
}

// ----------------------------------------------------------------------
// 1. Source-row agreement
test('source rows 501310-501315 match declared shape, five-star 501315 included', () => {
  const source = heroSkills[MCGREGOR].skills
  const rows = [501310, 501311, 501312, 501313, 501314, 501315].map(id => source.find(s => s.id === id))
  assert.ok(rows.every(r => !!r), 'all six rows exist')
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i], id = 501310 + i
    assert.equal(r.g, STAR_GROUP, id + ' group')
    assert.equal(r.s ?? 0, i, id + ' star')
    assert.equal(r.at, 2, id + ' action type')
    assert.equal(r.iv, 10000, id + ' interval')
    assert.equal(r.cd, 10000, id + ' cooldown')
    assert.equal(r.dr, 1, id + ' dr')
    assert.equal(r.rg, 6, id + ' range')
    assert.equal(r.pr, 2, id + ' priority')
    assert.equal(r.dt, 6, id + ' dt')
    assert.equal(r.bf, String(id) + '|' + String(id + 10), id + ' bf')
    assert.equal(r.pc, '0|0', id + ' pc')
    assert.equal(r.oc, '0|0', id + ' oc')
    assert.equal(r.dp, undefined, id + ' no dp')
    assert.equal(r.na, undefined, id + ' no na (tactic)')
  }
})

// ----------------------------------------------------------------------
// 2. Donor pins
test('fitted donors 501314, 501315, 501355 carry the pinned 75200 values and durations', () => {
  const m14 = skillOf(501314), m15 = skillOf(501315), m55 = skillOf(501355)
  assert.ok(m14 && m15 && m55, 'all three fitted rows compiled')
  assert.equal(m14.buffs[501314].effects[STAT].value, 0.1015, '501314 value')
  assert.equal(m14.buffs[501314].durationMs, 15688, '501314 duration')
  assert.equal(m14.buffs[501324].durationMs, 17853, '501324 taunt duration')
  assert.deepEqual(m14.buffs[501324].effects, {}, '501324 no effects')
  assert.equal(m15.buffs[501315].effects[STAT].value, 0.165, '501315 value')
  assert.equal(m15.buffs[501315].durationMs, 16082, '501315 duration')
  assert.equal(m15.buffs[501325].durationMs, 17853, '501325 taunt duration')
  assert.deepEqual(m15.buffs[501325].effects, {}, '501325 no effects')
  assert.equal(m55.buffs[501315].effects[STAT].value, 0.18, '501355 value')
  assert.equal(m55.buffs[501315].durationMs, 24190, '501355 duration')
  assert.equal(m55.buffs[501325].durationMs, 26190, '501355 taunt duration')
  assert.deepEqual(m55.buffs[501325].effects, {}, '501355 taunt no effects')
})

// ----------------------------------------------------------------------
// 3. Amount formula
test('amount = star base + 0.0015 × skillLv; rejects out-of-range skillLv', () => {
  assert.equal(mcgregorUnyieldingLowStarAmount(501310, 1), 0.0615)
  assert.equal(mcgregorUnyieldingLowStarAmount(501311, 1), 0.0815)
  assert.equal(mcgregorUnyieldingLowStarAmount(501312, 5), 0.0875)
  assert.equal(mcgregorUnyieldingLowStarAmount(501313, 10), 0.115)
  assert.equal(mcgregorUnyieldingLowStarAmount(501314, 20), 0.13)
  assert.equal(mcgregorUnyieldingLowStarAmount(501310, 0), null, 'skillLv below cap')
  assert.equal(mcgregorUnyieldingLowStarAmount(501310, 2), null, 'skillLv above ml=1')
  assert.equal(mcgregorUnyieldingLowStarAmount(999999, 1), null, 'unknown id')
})

// ----------------------------------------------------------------------
// 4. Guards (each with its named reason)
test('guard: actor must be hero 50013 army missile', () => {
  const raw = rawHero({ id: 50001 })
  const unit = compiledUnitFor(raw)
  const r = projectV41McGregorUnyieldingLowStar(raw, unit, 0)
  assert.equal(r.reason, 'unverified-mcgregor-unyielding-low-star-actor')
})

test('guard: weapon must be 0-9 (EW10 replaces 501310 with 501350)', () => {
  for (const w of [-1, 10, 30]) {
    const raw = rawHero({ weapon: w })
    const unit = compiledUnitFor(raw)
    const r = projectV41McGregorUnyieldingLowStar(raw, unit, 0)
    assert.equal(r.reason, 'unverified-mcgregor-unyielding-low-star-weapon', 'weapon ' + w)
  }
  for (const w of [0, 9]) {
    const raw = rawHero({ weapon: w })
    const unit = compiledUnitFor(raw)
    const r = projectV41McGregorUnyieldingLowStar(raw, unit, 0)
    assert.notEqual(r.reason, 'unverified-mcgregor-unyielding-low-star-weapon', 'weapon ' + w + ' admitted')
  }
})

test('guard: skill level must not exceed ml cap', () => {
  const raw = rawHero({
    star: 11,
    skills: [
      { skillId: 501302, slot: 1, skillLv: 5 },
      { skillId: 501312, slot: 2, skillLv: 6 },
    ]
  })
  const unit = compiledUnitFor(raw)
  const r = projectV41McGregorUnyieldingLowStar(raw, unit, 0)
  assert.equal(r.reason, 'unverified-mcgregor-unyielding-low-star-skill-level')
})

test('guard: star rank must be within nr..nr+4 of the carried row', () => {
  const raw = rawHero({ star: 6 })
  const unit = compiledUnitFor(raw)
  const r = projectV41McGregorUnyieldingLowStar(raw, unit, 0)
  assert.equal(r.reason, 'unverified-mcgregor-unyielding-low-star-rank')
})

test('guard: 4★ fitted 501314 row abstains when already compiled', () => {
  const raw = rawHero({
    star: 21,
    skills: [
      { skillId: 501304, slot: 1, skillLv: 20 },
      { skillId: 501314, slot: 2, skillLv: 20 },
    ]
  })
  const unit = compiledUnitFor(raw)
  const r = projectV41McGregorUnyieldingLowStar(raw, unit, 0)
  assert.equal(r.reason, 'mcgregor-unyielding-low-star-parent-already-scheduled')
})

// The three assertions below are also what the module mutation checks run in a
// child process against the mutated module. Each takes the module namespace
// and assert as its only parameters and uses only the free names MCGREGOR,
// STAT, rawHero and compiledUnitFor, which the child source declares.
const admissionScenario = (mod, assert) => {
  const raw = rawHero({ star: 1, weapon: 5 })
  const unit = compiledUnitFor(raw)
  const r = mod.projectV41McGregorUnyieldingLowStar(raw, unit, 0)
  assert.equal(r.reason, null, 'projection admits')
  return r
}
const idempotencyScenario = (mod, assert) => {
  const raw = rawHero({ star: 1, weapon: 5 })
  const unit = compiledUnitFor(raw)
  const first = mod.projectV41McGregorUnyieldingLowStar(raw, unit, 0)
  assert.equal(first.reason, null, 'first projection admits')
  const second = mod.projectV41McGregorUnyieldingLowStar(raw, first.unit, 0)
  assert.equal(second.reason, 'mcgregor-unyielding-low-star-parent-already-scheduled',
    'second projection must abstain (already-scheduled)')
}
const colliderScenario = (mod, assert) => {
  const foe = {
    skills: [{
      buffs: [{
        id: 999999, onEnemy: true, selfWeight: 0,
        slots: new Map([[1, 1], [2, 1]]),
        effects: new Map([[STAT, 0.1]])
      }]
    }]
  }
  const ally = { skills: [{ buffs: [{ effects: new Map() }] }] }
  const teams = [[ally, ally, ally, ally, ally], [foe, foe, foe, foe, foe]]
  // Side 0 carries exactly one g501310 row, so the gate gets past its carrier
  // checks and reaches the intersection test; without a carrier it abstains
  // for that reason alone and would prove nothing.
  const carrier = { id: MCGREGOR, skills: [{ skillId: 501310 }] }
  const rawHeroes = [carrier, null, null, null, null, null, null, null, null, null]
  const rawSides = [rawHeroes.slice(0, 5), rawHeroes.slice(5, 10)]
  assert.equal(mod.mcgregorUnyieldingLowStarSafe(teams, rawHeroes, rawSides), false,
    'the collider gate must abstain for a constructed second writer')
}
const liveModule = { projectV41McGregorUnyieldingLowStar, mcgregorUnyieldingLowStarSafe }

// ----------------------------------------------------------------------
// 5. Receipt shape
test('receipt carries the expected fields and isMcGregorUnyieldingLowStarReceipt validates', () => {
  const r = admissionScenario(liveModule, assert)
  const rec = { ...r.receipt, side: 0 }
  assert.equal(rec.kind, 'mcgregor-unyielding-low-star-tactic')
  assert.equal(rec.heroId, MCGREGOR)
  assert.equal(rec.skillId, 501310)
  assert.equal(rec.star, 0)
  assert.equal(rec.skillLv, 1)
  assert.equal(rec.weapon, 5)
  assert.equal(rec.buffStat, STAT)
  assert.equal(rec.markerId75200, 501310)
  assert.equal(rec.markerIdTaunt, 501320)
  assert.equal(rec.amount75200, 0.0615)
  assert.equal(rec.duration75200Ms, 6000)
  assert.equal(rec.durationTauntMs, 8000)
  assert.equal(rec.recipientCount, 2)
  assert.equal(rec.evidence, 'skill-table-estimate')
  assert.equal(rec.reportVerified, false)
  assert.equal(rec.sourceVersion, '1.0.328')
  assert.ok(isMcGregorUnyieldingLowStarReceipt(rec))
})

// ----------------------------------------------------------------------
// 6. Idempotency on re-projection
test('second projection on the same unit abstains (already-scheduled)', () => {
  idempotencyScenario(liveModule, assert)
})

// ----------------------------------------------------------------------
// 7. Collider gate
test('collider gate is a no-op today (only McGregor writes 75200)', () => {
  const teamA = [{ skills: [{ buffs: [{ effects: new Map() }] }] }]
  const teamB = [{ skills: [{ buffs: [{ effects: new Map() }] }] }]
  assert.ok(mcgregorUnyieldingLowStarSafe([teamA, teamB]))
})

test('collider gate abstains when a constructed second writer reaches the same recipients', () => {
  colliderScenario(liveModule, assert)
})

// ----------------------------------------------------------------------
// 8. Engine reader proof (reader on vs off)
// The marked caster carries the 75200 marker on itself (selfWeight 1,
// onEnemy false, granted by its own 500 ms marker cast with a duration far
// past the fight) and deals a basic attack every 1000 ms. The control arm is
// the same lineups, the same seed and the same grant draw with the marker's
// effects map empty, so both arms consume the identical random stream; the
// bare arm drops the buff entirely. Cast times are offset (500 / 1000 /
// 1500 ms) so no two casts tie, and critRate 0, spread 0, counter 0, scale 0
// leave the damage independent of the random stream, which makes the bare
// arm comparable as well. The non-carrier is the enemy caster on side 1,
// which never carries the marker.
const PROOF_VALUE = 0.1
const PROOF_STATE = { dealt: 1, taken: 1, staticDealt: 1, countered: 0 }
const proofHero = (id, skillId, hp = 1e8) => ({
  id, hp, weapon: 0, soldiers: 0, gear: [],
  effects: [{ effectId: 50015, value: 10000 }],
  skills: skillId ? [{ skillId, slot: 1, skillLv: 30 }] : []
})
const proofArms = (simulate, value = PROOF_VALUE) => {
  const teamA = { heroes: [proofHero(MCGREGOR, null), proofHero(50007, null, 0), proofHero(50014)] }
  const teamB = { heroes: [proofHero(50017, 501755)] }
  const run = effects => {
    const a = lineUp4(teamA), b = lineUp4(teamB)
    const normal = b[0].skills[0]
    const strike = at => ({
      ...normal, at, every: 1000, ratio: 1, enemyCount: 1, slots: { 1: 1 }, gorilla: 0,
      rule: null, shield: null, buffs: [], state: { ...PROOF_STATE }
    })
    a[0].critRate = 0
    b[0].critRate = 0
    a[0].skills = [
      { id: 999991, at: 500, every: Infinity, ratio: 0, enemyCount: 0, slots: {}, gorilla: 0,
        rule: null, shield: null, state: { ...PROOF_STATE },
        buffs: effects === null ? [] : [{
          id: 999999, every: 1e9, count: 1, onEnemy: false, selfWeight: 1,
          slots: new Map(), effects
        }] },
      strike(1000)
    ]
    b[0].skills = [strike(1500)]
    const result = simulate(teamA, teamB,
      { ...builtinModel4, seed: 42, cap: 12, spread: 0, counter: 0, scale: 0, shields: 0 },
      1, { demoLineups: [a, b], trace: true, taken: true })
    const damageOf = side => result.trace.filter(e => e.side === side).flatMap(e => e.hits.map(h => h.damage))
    return {
      carrier: damageOf(0), other: damageOf(1), attack: a[0].attack,
      foeHp: result.trace.filter(e => e.side === 0).flatMap(e => e.hits.map(h => h.hpAfter))
    }
  }
  return { marked: run(new Map([[STAT, value]])), control: run(new Map()), bare: run(null) }
}
const assertReaderProof = arms => {
  for (const base of ['control', 'bare']) {
    const marked = arms.marked, unmarked = arms[base]
    assert.ok(marked.carrier.length > 0 && unmarked.carrier.length > 0, base + ': both arms have carrier hits')
    assert.equal(marked.carrier.length, unmarked.carrier.length, base + ': same carrier hit count')
    assert.ok(unmarked.carrier.every(d => d > 0), base + ': unmarked carrier damage is positive')
    for (let i = 0; i < marked.carrier.length; i++) {
      const expected = unmarked.carrier[i] * (1 - PROOF_VALUE)
      assert.ok(Math.abs(marked.carrier[i] - expected) <= 1e-9 * unmarked.carrier[i],
        base + ': hit ' + i + ' damage ' + marked.carrier[i] + ' must be (1 - value) x ' + unmarked.carrier[i])
    }
    assert.ok(marked.other.length > 0, base + ': the non-carrier has hits')
    assert.deepEqual(marked.other, unmarked.other, base + ': the non-carrier is bit-identical')
  }
}
test('engine reader proof: a caster with 75200 marker deals (1-value) of usual damage; non-carrier bit-identical', () => {
  assertReaderProof(proofArms(simulate4))
})

// A 75200 value of 1 or more must not produce a negative damage number: the
// reader clamps the multiplier at zero. Values in [0, 1) are unchanged, and
// here that is asserted exactly, not within a tolerance.
test('reader clamp: a 75200 value of 1 or more deals exactly zero, never negative; a value in [0, 1) is unchanged', () => {
  const unmarked = proofArms(simulate4).control
  for (const value of [0, 0.0615, 0.18, 0.5, 0.999]) {
    const marked = proofArms(simulate4, value).marked
    assert.equal(marked.carrier.length, unmarked.carrier.length, 'value ' + value + ': same hit count')
    for (let i = 0; i < marked.carrier.length; i++) {
      assert.ok(Object.is(marked.carrier[i], unmarked.carrier[i] * (1 - value)),
        'value ' + value + ': hit ' + i + ' damage ' + marked.carrier[i] + ' must be exactly ' + unmarked.carrier[i] + ' * (1 - ' + value + ')')
    }
    assert.deepEqual(marked.other, unmarked.other, 'value ' + value + ': the non-carrier is bit-identical')
  }
  for (const value of [1, 1.5, 2]) {
    const marked = proofArms(simulate4, value).marked
    assert.equal(marked.carrier.length, unmarked.carrier.length, 'value ' + value + ': same hit count')
    for (let i = 0; i < marked.carrier.length; i++) {
      assert.ok(Object.is(marked.carrier[i], 0),
        'value ' + value + ': hit ' + i + ' damage ' + marked.carrier[i] + ' must be exactly +0')
    }
    assert.ok(marked.foeHp.every(hp => hp === 1e8), 'value ' + value + ': a zero hit takes no hit points')
    assert.deepEqual(marked.other, unmarked.other, 'value ' + value + ': the non-carrier is bit-identical')
  }
})

// The projected recipient slots are behaviourally pinned: with only one live
// enemy, placed in turn in each projected slot, that enemy must come back
// marked. The slot list is written out here on purpose - deriving it from the
// module would let a dropped slot shrink this test instead of failing it.
const PROJECTED_SLOT_PIN = [1, 2, 3, 4, 5]
const slotArm = (slot, strip75200) => {
  const raw = rawHero({ star: 1, weapon: 5 })
  const teamA = { heroes: [raw, { id: 50007, hp: 0, soldiers: 0, gear: [], effects: [], skills: [] }, { id: 50014, hp: 1e8, soldiers: 0, gear: [], effects: [{ effectId: 50015, value: 10000 }], skills: [] }] }
  const a = lineUp4(teamA)
  const out = projectV41McGregorUnyieldingLowStar(raw, a[0], 0)
  assert.equal(out.reason, null, 'the projection admits')
  let unit = out.unit
  if (strip75200) {
    // Same grant draw, same recipients, no 75200 effect: the unmarked arm.
    unit = { ...unit, skills: unit.skills.map(sk => sk.id === 501310
      ? { ...sk, buffs: sk.buffs.map((b, i) => i === 0 ? { ...b, effects: new Map() } : b) }
      : sk) }
  }
  a[0] = unit
  const teamB = { heroes: [0, 1, 2, 3, 4].map(k => k === slot - 1 ? proofHero(50017, 501755) : proofHero(50007, null, 0)) }
  const b = lineUp4(teamB)
  const result = simulate4(teamA, teamB,
    { ...builtinModel4, seed: 42, cap: 20, spread: 0, counter: 0, scale: 0, shields: 0 },
    1, { demoLineups: [a, b], trace: true, taken: true })
  const casts = result.trace.filter(e => e.side === 1)
  return {
    receipt: out.receipt,
    casts: casts.map(e => ({ t: e.t, slot: e.slot })),
    hits: casts.flatMap(e => e.hits.map(h => ({ t: e.t, damage: h.damage })))
  }
}
test('projected recipient slots are behavioural: the only live enemy in each projected slot comes back marked', () => {
  const amount = mcgregorUnyieldingLowStarAmount(501310, 1)
  const FIRST = 9090, REPEAT = 10000, DURATION = 6000
  const inWindow = t => t >= FIRST && ((t - FIRST) % REPEAT) < DURATION
  for (const slot of PROJECTED_SLOT_PIN) {
    const marked = slotArm(slot, false), control = slotArm(slot, true)
    assert.equal(marked.receipt.amount75200, amount, 'the receipt carries the projected amount')
    assert.ok(marked.casts.length > 0 && marked.casts.every(c => c.slot === slot),
      'slot ' + slot + ': the only live enemy casts from that slot')
    assert.deepEqual(marked.casts, control.casts, 'slot ' + slot + ': same casts in both arms')
    assert.equal(marked.hits.length, control.hits.length, 'slot ' + slot + ': same hit count')
    const inside = marked.hits.filter(h => inWindow(h.t))
    assert.ok(inside.length >= 4, 'slot ' + slot + ': hits fall inside the marker window')
    for (let i = 0; i < marked.hits.length; i++) {
      const { t, damage } = marked.hits[i], base = control.hits[i].damage
      if (inWindow(t)) {
        assert.ok(Math.abs(damage - base * (1 - amount)) <= 1e-9 * base,
          'slot ' + slot + ': t=' + t + ' damage ' + damage + ' must be ' + base + ' * (1 - ' + amount + ')')
      } else {
        assert.equal(damage, base, 'slot ' + slot + ': t=' + t + ' outside the window is unchanged')
      }
    }
  }
  // After the behaviour, so a dropped slot fails on the unmarked enemy first.
  for (const slot of PROJECTED_SLOT_PIN) {
    assert.equal(slotArm(slot, false).receipt.enemySlotWeights, '1:1,2:1,3:1,4:1,5:1',
      'slot ' + slot + ': the receipt label names every projected slot')
  }
})

// ----------------------------------------------------------------------
// 9. Mutation checks
// The two reader mutations rewrite src/sim41-core.js on disk, load the
// mutated engine under a fresh module URL and run the engine reader proof
// against it. The three module mutations rewrite the projection module on
// disk and run the named test's assertion in a child node process that
// imports the mutated module fresh (an in-process import would reuse the
// module instance this suite already holds). Each check first runs the same
// code against the unmutated file and requires it to pass, then requires the
// mutated file to fail, then restores the file and compares its sha256.
const READER_LINE = 'const attackReduction75200 = casterLive?.get(75200) ?? 0'
const READER_OFF = 'const attackReduction75200 = 0'
const READER_PRODUCT = 'me.attack * Math.max(0, 1 - attackReduction75200)'
const READER_FLAT = 'me.attack - attackReduction75200'
const proofFailure = simulate => {
  const arms = proofArms(simulate)
  let err = null
  try { assertReaderProof(arms) } catch (e) { err = e }
  return { arms, err }
}
test('mutation: reader disabled in src/sim41-core.js -> the engine reader proof fails; restore byte-identically', async () => {
  const before = mutate(corePath, READER_LINE, READER_OFF)
  let result
  try {
    const mutated = await import(pathToFileURL(corePath).href + '?mutated=reader-disabled')
    result = proofFailure(mutated.simulate4)
  } finally {
    writeFileSync(corePath, readFileSync(corePath, 'utf8').replace(READER_OFF, READER_LINE))
  }
  restore(corePath, before)
  assert.ok(result.err, 'the proof must fail when the reader is disabled')
  // The right reason: the first carrier hit is not reduced at all.
  assert.match(result.err.message, /^control: hit 0 damage \d+ must be \(1 - value\) x \d+$/)
  assert.deepEqual(result.arms.marked.carrier, result.arms.control.carrier,
    'with the reader disabled the marked caster deals exactly the unmarked damage')
  assert.deepEqual(result.arms.marked.other, result.arms.control.other)
})

test('mutation: reader made flat (additive) instead of proportional -> the engine reader proof fails; restore byte-identically', async () => {
  const before = mutate(corePath, READER_PRODUCT, READER_FLAT)
  let result
  try {
    const mutated = await import(pathToFileURL(corePath).href + '?mutated=reader-flat')
    result = proofFailure(mutated.simulate4)
  } finally {
    writeFileSync(corePath, readFileSync(corePath, 'utf8').replace(READER_FLAT, READER_PRODUCT))
  }
  restore(corePath, before)
  assert.ok(result.err, 'the proof must fail when the reader is flat')
  assert.match(result.err.message, /^control: hit 0 damage \d+(\.\d+)? must be \(1 - value\) x \d+$/)
  // The right reason: the hit is the attack minus value, not attack times (1 - value),
  // so it misses the proportional expectation by the additive amount, not by rounding.
  const { marked, control } = result.arms
  const proportional = control.carrier[0] * (1 - PROOF_VALUE)
  const additive = control.carrier[0] * (result.arms.marked.attack - PROOF_VALUE) / result.arms.marked.attack
  assert.ok(Math.abs(marked.carrier[0] - proportional) > 1e-3 * control.carrier[0],
    'the flat reader must miss the proportional expectation by more than rounding')
  assert.ok(Math.abs(marked.carrier[0] - additive) <= 1e-9 * control.carrier[0],
    'the flat reader must subtract value from the attack: ' + marked.carrier[0] + ' vs ' + additive)
  assert.deepEqual(marked.other, control.other, 'the non-carrier is still bit-identical')
})

// A child node process that imports the projection module from disk and runs
// one scenario against it. Exit status 0 means the scenario passed.
const childSource = scenario => [
  `import assert from 'node:assert/strict'`,
  `import { lineUp4 } from ${JSON.stringify(pathToFileURL(join(__dirname, '..', 'src', 'sim4.js')).href)}`,
  `const MCGREGOR = ${MCGREGOR}, STAT = ${STAT}`,
  `const rawHero = ${rawHero.toString()}`,
  `const compiledUnitFor = ${compiledUnitFor.toString()}`,
  `const mod = await import(${JSON.stringify(pathToFileURL(modulePath).href)})`,
  `;(${scenario.toString()})(mod, assert)`
].join('\n')
const runScenario = scenario => spawnSync(process.execPath, ['--input-type=module', '-e', childSource(scenario)],
  { cwd: join(__dirname, '..'), encoding: 'utf8', timeout: 60000 })
const moduleMutation = (name, anchor, mutated, scenario, expected) => test(name, () => {
  const control = runScenario(scenario)
  assert.equal(control.error, undefined, 'the child process must start')
  assert.equal(control.status, 0, 'the scenario must pass on the unmutated module: ' + control.stderr)
  const before = mutate(modulePath, anchor, mutated)
  let failed
  try {
    failed = runScenario(scenario)
  } finally {
    writeFileSync(modulePath, readFileSync(modulePath, 'utf8').replace(mutated, anchor))
  }
  restore(modulePath, before)
  assert.equal(failed.error, undefined, 'the child process must start')
  assert.equal(failed.signal, null, 'the child process must not be killed')
  assert.notEqual(failed.status, 0, 'the scenario must fail on the mutated module')
  assert.match(failed.stderr, expected)
})

moduleMutation(
  'mutation: collider gate intersection disabled -> the collider gate test fails; restore byte-identically',
  'for(const k of reach.indices)if(candidates.has(k))return false',
  'for(const k of reach.indices)if(false&&candidates.has(k))return false',
  colliderScenario,
  /the collider gate must abstain for a constructed second writer/)

moduleMutation(
  'mutation: donor pin made unsatisfiable (501315 value must be -1) -> sourceAgrees is false and the receipt test fails; restore byte-identically',
  'b1.effects[STAT].value===DONOR_BUFF_75200_VALUE',
  'b1.effects[STAT].value===-1',
  admissionScenario,
  /projection admits[\s\S]*unverified-mcgregor-unyielding-low-star-source/)

moduleMutation(
  'mutation: already-scheduled guard removed -> the second projection stops abstaining and the idempotency test fails; restore byte-identically',
  `unit.skills.some(s=>{
  const k=known.get(s?.id);return !!k&&k.g===STAR_GROUP
 })`,
  `unit.skills.some(s=>{
  const k=known.get(s?.id);return false&&!!k&&k.g===STAR_GROUP
 })`,
  idempotencyScenario,
  /second projection must abstain \(already-scheduled\)/)
