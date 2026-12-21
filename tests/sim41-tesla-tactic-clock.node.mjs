import test from 'node:test'
import assert from 'node:assert/strict'
import { castInterval } from '../src/dict/castinterval.js'
import { skillModel } from '../src/dict/skillmodel.js'
import { builtinModel4, lineUp4, simulate4, supportOf } from '../src/sim4.js'
import { makeV41DemoPair, simulate4WithEngine, simulate4AsyncWithEngine } from '../src/sim41.js'
import { noModeledTacticSpeedChanges } from '../src/sim41-marshall-tactic-clock.js'
import { applyV41TeslaTacticCadence, isV41TeslaTacticCadence } from '../src/sim41-tesla-tactic-clock.js'
import { v41TeslaTacticCadenceNotes } from '../src/sim41-tesla-tactic-output.js'
import { progressEngineHtml } from '../src/simulator-progress.js'
import { attributeRules, classify } from '../scripts/attribute-v41-rules.mjs'

const SKILL = 501615, KIND = 'tesla-tactic-repeat-estimate'
const boost = value => ({ effectId: 75750, value })
const skill = (skillId, slot, skillLv) => ({ skillId, slot, skillLv })
const idle = id => ({ id, hp: 100_000_000, soldiers: 100, gear: [],
  skills: [], effects: [{ effectId: 50015, value: 10000 }] })
const tesla = (weapon = 0, skillLv = 30) => ({ ...idle(50016), star: 26, weapon,
  skills: [skill(SKILL, 2, skillLv), skill(501635, 4, 1)],
  effects: [...idle(50016).effects, boost(Math.fround(.1))] })
const side = hero => ({ heroes: hero ? [hero, ...[50006, 50007, 50008, 50009].map(idle)] :
  [50006, 50007, 50008, 50009, 50010].map(idle) })
const linked = hero => ({ ...side(hero), reportId: '1000000000000000001', side: 0 })
const good = { stableTacticSpeed: true }
const options = { trace: true, taken: true, support: true }
const alpha = { ...options, engineVersion: 'v4.1' }
const stockOptions = { ...options, engineVersion: 'v4' }
const model = Object.freeze({ ...builtinModel4, seed: 1397, cap: 40 })
const edits = (hero, change) => { change(hero); return hero }
const activities = (result, id = SKILL) => result.trace.filter(row => row.skillId === id)
const clocks = (result, id) => activities(result, id).map(row => row.t)
const payload = (result, id) => activities(result, id).map(({ t, ...other }) => other)

test('selected Alpha changes only the exact Tesla recurrence, not first cast or isolated hits', () => {
  const match = [side(tesla()), side()]
  const old = simulate4(...match, model, 11, options)
  const next = simulate4WithEngine(...match, model, 11, alpha)
  assert.deepEqual(simulate4WithEngine(...match, model, 11, stockOptions), old)
  assert.deepEqual(clocks(old), [9090, 19090, 29090, 39090])
  assert.deepEqual(clocks(next), [9090, 18180, 27270, 36360])
  assert.deepEqual(next.trace.filter(e => e.t <= 9090), old.trace.filter(e => e.t <= 9090))
  assert.deepEqual(payload(next), payload(old))
  for (const event of activities(next)) assert.deepEqual(event.hits.map(y => y.slot).sort(), [3, 4, 5])
  assert.deepEqual(next.engineExperiment.applied, [{
    side: 0, slot: 1, kind: KIND, heroId: 50016, skillId: SKILL, effectId: 5016150, weapon: 0,
    firstMs: 9090, stockRepeatMs: 10000, repeatMs: 9090, openingCooldownBps: 1000,
    basis: 'source-plus-ten-cooldown-estimate', sourceVersion: '1.0.328', reportVerified: false
  }])
})

test('works on either selected side and both entry points agree over 500 fixed-seed battles', async () => {
  const h = tesla(9, 33)
  h.skills.unshift(skill(501645, 1, 33))
  const match = [side(), side(h)], snapshot = structuredClone(match)
  const v4 = simulate4(...match, model, 500, options)
  assert.deepEqual(simulate4WithEngine(...match, model, 500, stockOptions), v4)
  assert.deepEqual(await simulate4AsyncWithEngine(...match, model, 500, stockOptions, { pause: async () => {} }), v4)
  const trial = simulate4WithEngine(...match, model, 500, alpha)
  let progress
  const asyncTrial = await simulate4AsyncWithEngine(...match, model, 500, alpha,
    { pause: async () => {}, onProgress: value => { progress = value } })
  assert.equal(progress, 500)
  assert.deepEqual(asyncTrial, trial)
  assert.deepEqual(trial.engineExperiment.applied.map(row => [row.kind, row.side, row.weapon]), [[KIND, 1, 9]])
  assert.deepEqual(trial.trace.filter(e => e.t <= 9090), v4.trace.filter(e => e.t <= 9090))
  assert.deepEqual(clocks(trial), [9090, 18180, 27270, 36360])
  assert.deepEqual(match, snapshot, 'no input or Fit parameter rewrites')
})

test('every admitted EW stage uses its real base tactic and skill cap', () => {
  for (const [weapon, cap] of [[0, 30], [1, 30], [2, 30], [3, 31], [4, 31], [5, 31],
    [6, 32], [7, 32], [8, 32], [9, 33]]) {
    const raw = tesla(weapon, cap)
    raw.effects[1].value = .1
    raw.skills.push(skill(weapon ? 501645 : 501605, 1, cap), skill(501625, 3, cap))
    const [compiled] = lineUp4(side(raw))
    const result = applyV41TeslaTacticCadence(raw, compiled, good)
    assert.equal(result.applied?.weapon, weapon)
    assert.deepEqual(result.unit.skills.map(({ every, ...cast }) => cast), compiled.skills.map(({ every, ...cast }) => cast))
    assert.deepEqual(result.unit.skills.map(x => x.every), compiled.skills.map(x => x.id === SKILL ? 9090 : x.every))
    const higher = structuredClone(raw)
    higher.skills.find(x => x.skillId === SKILL).skillLv++
    assert.equal(applyV41TeslaTacticCadence(higher, compiled, good).unit, compiled)
  }
})

test('unknown or nonidentical opening speed, weapon, carry and rank keep stock behavior', () => {
  const bits = new DataView(new ArrayBuffer(4))
  bits.setFloat32(0, .1)
  bits.setUint32(0, bits.getUint32(0) + 1)
  const near = bits.getFloat32(0)
  const matrix = [
    ['missing speed even with Super Sensing', h => h.effects.pop()],
    ['explicit 0', h => h.effects[1].value = 0],
    ['other rate', h => h.effects[1].value = .2],
    ['neighboring binary32', h => h.effects[1].value = near],
    ['arbitrary decimal inside same f32 bin', h => h.effects[1].value = .10000000001],
    ['typed attack speed is not cooldown speed', h => h.effects[1].effectId = 75650],
    ['string value', h => h.effects[1].value = '.1'],
    ['non-finite', h => h.effects[1].value = Infinity],
    ['duplicate row', h => h.effects.push(boost(.1))],
    ['string alias alongside typed entry', h => h.effects.push({ effectId: '75750', value: .1 })],
    ['weapon omitted', h => delete h.weapon],
    ['malformed weapon', h => h.weapon = '0'],
    ['illegal weapon', h => h.weapon = -1],
    ['EW10 cannot carry base tactic', h => h.weapon = 10],
    ['EW10 tactic is a sibling', h => { h.weapon = 10; h.skills[0].skillId = 501655 }],
    ['wrong star tier', h => h.star = 21],
    ['star unknown', h => delete h.star],
    ['rank as star number is not raw rank', h => h.star = 5],
    ['other base tactic tier', h => h.skills[0].skillId = 501614],
    ['explicit awakened', h => h.awakenLv = 1],
    ['explicit summoned', h => h.summonId = 1],
    ['explicit nonhero', h => h.unitType = 3],
    ['invalid level', h => h.skills[0].skillLv = 0],
    ['illegal skill at EW0', h => h.skills[0].skillLv = 31],
    ['wrong slot', h => h.skills[0].slot = 0],
    ['duplicate tactic slot', h => h.skills.push(skill(SKILL, 2, 30))],
    ['duplicate tactic in a different slot', h => h.skills.push(skill(SKILL, 3, 30))],
    ['wrong explicit payout', h => h.skills[0].pvpEffectId = 5016550],
    ['EW normal on unarmed carry', h => h.skills.push(skill(501645, 1, 30))],
    ['native normal at EW9', h => { h.weapon = 9; h.skills.push(skill(501605, 1, 30)) }],
    ['an extra weapon-only passive', h => h.skills.push(skill(501685, 3, 1))],
    ['skill unknown to owner', h => h.skills.push(skill(99999, 3, 1))]
  ]
  const cases = matrix.map(([label, change]) => [label, side(edits(tesla(), change))])
  for (const [weapon, cap] of [[0, 30], [1, 30], [9, 33]]) {
    cases.push(['linked weapon ' + weapon + ' has no original tactic-speed receipt', linked(tesla(weapon, cap))])
  }
  const duplicate = side(tesla())
  duplicate.heroes[1] = tesla()
  cases.push(['a hero is not uniquely selected on its side', duplicate])
  for (const [label, a] of cases) {
    const b = side(), v4 = simulate4(a, b, model, 7, options)
    const { engineExperiment, ...trial } = simulate4WithEngine(a, b, model, 7, alpha)
    assert.deepEqual(engineExperiment.applied, [], label)
    assert.deepEqual(trial, v4, label)
  }
})

test('drift in a compiled tactic or its interval source abstains', () => {
  const raw = tesla(), [compiled] = lineUp4(side(raw))
  assert.ok(applyV41TeslaTacticCadence(raw, compiled, good).applied)
  assert.equal(applyV41TeslaTacticCadence(raw, compiled).unit, compiled)
  for (const fields of [
    { every: 9090 }, { at: 9000 }, { ratio: 0 }, { enemyCount: 2 },
    { slots: { 2: 4, 3: 4, 4: 4 } }, { gorilla: 1 }, { rule: () => [] },
    { shield: {} }, { buffs: [{ id: 1 }] }
  ]) {
    const changed = { ...compiled, skills: [{ ...compiled.skills[0], ...fields }] }
    assert.equal(applyV41TeslaTacticCadence(raw, changed, good).unit, changed)
  }
  const saved = castInterval[SKILL]
  try {
    castInterval[SKILL] = [10000, 'log']
    assert.equal(applyV41TeslaTacticCadence(raw, compiled, good).unit, compiled)
  } finally { castInterval[SKILL] = saved }
})

test('a modeled speed marker on an opponent or its drone holds the stock clock', () => {
  for (const id of [501015, 700105]) {
    const a = side(tesla(9, 33)), b = side(), original = skillModel[id].buffs
    if (id === 700105) b.droneUnit = { id: 1000, attack: 10000, skills: [skill(id, 1, 30)] }
    else b.heroes[4].skills = [skill(id, 2, 30)]
    assert.equal(simulate4WithEngine(a, b, model, 3, alpha).engineExperiment.applied[0]?.kind, KIND)
    try {
      // Deliberately add an authored dynamic marker to the compiled inputs.
      skillModel[id].buffs = { ...original, 900001: { effects: { 75750: { value: .1 } },
        on: id === 700105 ? { ally: 1 } : { self: 1 }, durationMs: 5000,
        perCast: 1, n: 1, allySlots: { 1: 1 }, enemySlots: {} } }
      assert.equal(noModeledTacticSpeedChanges([lineUp4(a), lineUp4(b), supportOf(a), supportOf(b)]), false)
      const { engineExperiment, ...trial } = simulate4WithEngine(a, b, model, 3, alpha)
      assert.deepEqual(engineExperiment.applied, [])
      assert.deepEqual(trial, simulate4(a, b, model, 3, options))
    } finally { skillModel[id].buffs = original }
  }
})

test('fixed demo presets keep only their existing opening rule', () => {
  for (const hero of ['dva', 'mcgregor']) for (const side of [0, 1]) {
    const match = makeV41DemoPair({ hero, side })
    const trial = simulate4WithEngine(...match, model, 5, alpha)
    assert.equal(trial.engineExperiment.applied.length, 1)
    assert.notEqual(trial.engineExperiment.applied[0].kind, KIND)
    assert.ok(trial.engineExperiment.applied[0].firstMs > 0)
  }
})

test('the same result renders a localized estimate in Simulator and Progress', () => {
  const entry = simulate4WithEngine(side(tesla()), side(), model, 1, alpha).engineExperiment.applied
  assert.ok(isV41TeslaTacticCadence(entry[0]))
  for (const [lang, name, estimate, number] of [
    ['zh', '电网压制', '估算', '9.09'], ['en', 'Electric Grid Lockdown', 'estimated', '9.09'],
    ['de', 'Blitzimpuls', 'geschätzt', '9,09']
  ]) {
    const note = v41TeslaTacticCadenceNotes(entry, lang)
    const row = progressEngineHtml(lang).match(/<p data-progress-tesla-tactic-repeat-estimate>([^<]+)<\/p>/)?.[1]
    assert.equal(note.length, 1)
    for (const term of [name, estimate, number]) {
      assert.ok(note[0].includes(term), lang + ' note missing ' + term)
      assert.ok(row?.includes(term), lang + ' progress missing ' + term)
    }
  }
  assert.deepEqual(v41TeslaTacticCadenceNotes(entry, 'unknown'), v41TeslaTacticCadenceNotes(entry, 'en'))
  assert.deepEqual(v41TeslaTacticCadenceNotes([{ ...entry[0], reportVerified: true }], 'en'), [])
})

test('offline attribution isolates the estimate and verifies stock control', () => {
  const pair = [side(tesla(9, 33)), side()]
  const control = structuredClone(pair)
  control[0].heroes[0].effects.pop()
  const out = attributeRules({ runs: 5, seed: 1397, cap: 40,
    arms: [{ ruleId: KIND, pair, control, toggle: ['0.heroes.0.effects'] }] })
  assert.deepEqual(classify({ kind: KIND }), [KIND])
  assert.equal(out.arms[0].status, 'attributed', out.arms[0].reason)
  assert.deepEqual(out.arms[0].admitted, [KIND])
  assert.equal(out.arms[0].control.stockIdentical, true)
})


test('an opened report without a typed tactic-speed receipt cannot activate the direct estimate', () => {
  const match = [side(tesla(9, 33)), side()]
  const plain = simulate4WithEngine(...match, model, 1, alpha)
  assert.equal(plain.engineExperiment.applied[0]?.kind, KIND)
  const { engineExperiment, ...observed } = simulate4WithEngine(...match, model, 1,
    { ...alpha, openedReports: [{ id: '1000000000000000001', type: 8, version: 8 }, null] })
  assert.deepEqual(engineExperiment.applied, [])
  assert.deepEqual(observed, simulate4(...match, model, 1, options))
})
