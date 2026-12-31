import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { attributeRules, classify, knownRuleIds, parseEnvelope, hiddenScopes } from '../scripts/attribute-v41-rules.mjs'

const sk = (skillId, slot = 1, skillLv = 30) => ({ skillId, slot, skillLv })
const hero = (id, skills, fields = {}) => ({
  id, star:26, skills, hp: 100000000, soldiers: 100, gear: [], effects: [{ effectId: 50015, value: 10000 }], ...fields
})
const foe = () => ({ heroes: [hero(50010, [sk(501015)])] })
const pair = h => [{ heroes: [h] }, foe()]
const note = { effectId: 75750, value: 0.10000000149011612 }
const fiona = () => pair(hero(50014, [sk(501415, 2, 30)], { weapon: 0, effects: [{ effectId: 50015, value: 10000 }, note] }))
const scarlett = () => pair(hero(50026, [sk(502615)], {}))
const sarah = () => pair(hero(50027, [sk(502705), sk(502715, 2), sk(502725, 3), sk(502735, 4)],
  { effects: [{ effectId: 50015, value: 7000 }, { effectId: 75650, value: 0 }] }))
const adam = () => pair(hero(50022, [sk(502245, 1, 37), sk(502255, 2, 37), sk(502265, 3, 37), sk(502235, 4, 1)],
  { weapon: 29, effects: [{ effectId: 50015, value: 7000 }, { effectId: 75650, value: 0 }] }))
const mcg = () => pair(hero(50013, [sk(501362, 3, 1), sk(501361, 4, 1), sk(501375, 2)],
  { weapon: 30, effects: [{ effectId: 50015, value: 22000 }] }))
const dva = () => pair(hero(50017, [sk(501755, 1, 30)], { weapon:1,effects: [{ effectId: 50015, value: 15000 }] }))
const lucius = () => pair(hero(50021, [sk(502155, 1, 33), sk(502180, 2, 1), sk(502145, 3)],
  { weapon: 29, effects: [{ effectId: 50015, value: 10000 }, { effectId: 75650, value: 0 }] }))
const plainPair = () => pair(hero(50010, [sk(501015)]))

const edited = (make, edit) => { const p = make(); edit(p); return p }
const arms = () => [
  { ruleId: 'fiona-tactic-recurrence', pair: fiona(),
    control: edited(fiona, p => { p[0].heroes[0].effects = p[0].heroes[0].effects.filter(e => e.effectId !== 75750) }),
    toggle: ['0.heroes.0.effects'] },
  { ruleId: 'scarlett-shield-window', pair: scarlett(),
    control: edited(scarlett, p => { p[0].heroes[0].skills[0].skillLv = 0 }),
    toggle: ['0.heroes.0.skills.0.skillLv'] },
  { ruleId: 'sarah-aircraft-buff-window', pair: sarah(),
    control: edited(sarah, p => { p[0].heroes[0].skills[1].skillLv = 0 }),
    toggle: ['0.heroes.0.skills.1.skillLv'] },
  { ruleId: 'adam-team-defense-window', pair: adam(),
    control: edited(adam, p => { p[0].heroes[0].weapon = 9 }),
    toggle: ['0.heroes.0.weapon'] },
  { ruleId: 'mcgregor-self-marker-window', pair: mcg(),
    control: edited(mcg, p => { p[0].heroes[0].weapon = 20 }),
    toggle: ['0.heroes.0.weapon'] },
  { ruleId: 'dva-first-normal', pair: dva(),
    control: edited(dva, p => { p[0].heroes[0].effects.push({ effectId: 75650, value: 0 }) }),
    toggle: ['0.heroes.0.effects'] }
]
const env = (list = arms()) => ({ runs: 5, seed: 1397, cap: 40, arms: list })
// The fitted lifetimes of these three windows are already the nominal ones, so the rules admit
// nothing and cannot be attributed.
const ALREADY_EXACT = ['scarlett-shield-window', 'sarah-aircraft-buff-window', 'mcgregor-self-marker-window']
const attributable = () => arms().filter(a => !ALREADY_EXACT.includes(a.ruleId))

test('each released rule that still applies is attributed alone against the same fixed-seed V4 baseline', () => {
  const out = attributeRules(env(attributable()))
  assert.equal(out.status, 'changed')
  assert.equal(out.reason, null)
  assert.deepEqual(out.effective, { runs: 5, seed: 1397, cap: 40 })
  assert.deepEqual(out.notCompared, ['opening-hp'])
  assert.equal(out.arms.length, 3)
  for (const arm of out.arms) {
    assert.equal(arm.status, 'attributed', arm.ruleId + ': ' + arm.reason)
    assert.deepEqual(arm.admitted, [arm.ruleId])
    assert.deepEqual(arm.hiddenScopes, { luciusAirOnlyScopes: 0, marshallRapidStartSides: 0 })
    assert.deepEqual(arm.control.admitted, [])
    assert.equal(arm.control.stockIdentical, true)
    assert.deepEqual(arm.control.outsideToggle, [])
    assert.ok(arm.control.changedPaths.length > 0)
    assert.ok(arm.delta)
  }
  // Two rules move the whole battle on these synthetic pairs; the Adam window does not.
  assert.equal(out.arms.find(a => a.ruleId === 'fiona-tactic-recurrence').changed, true)
  assert.equal(out.arms.find(a => a.ruleId === 'dva-first-normal').changed, true)
  assert.equal(out.arms.find(a => a.ruleId === 'adam-team-defense-window').changed, false)
  // The already-exact window rules admit nothing at all.
  for (const id of ALREADY_EXACT) {
    const refused = attributeRules(env([arms().find(a => a.ruleId === id)]))
    assert.equal(refused.status, 'incomplete', id)
    assert.equal(refused.arms[0].reason, 'no-rule-admitted', id)
  }
})

test('a bundled admission is refused instead of being attributed to one rule', () => {
  const out = attributeRules(env([{ ruleId: 'lucius-team-marker-window', pair: lucius(),
    control: edited(lucius, p => { p[0].heroes[0].weapon = 9 }), toggle: ['0.heroes.0.weapon'] }]))
  assert.equal(out.status, 'incomplete')
  assert.equal(out.reason, 'arm-not-attributed')
  assert.equal(out.arms[0].status, 'not-isolable')
  assert.equal(out.arms[0].reason, 'not-single-declared-rule')
  assert.deepEqual(out.arms[0].admitted.sort(), ['lucius-aid-shield-window'])
  assert.equal(out.arms[0].delta, null)
})

test('mixed Lucius and Scarlett admissions are not attributed to either hero', () => {
  const bundle = () => [{ heroes: [lucius()[0].heroes[0], scarlett()[0].heroes[0]] }, foe()]
  const control = edited(bundle, p => {p[0].heroes[0].weapon = 9; p[0].heroes[1].skills[0].skillId = 0})
  const out = attributeRules(env([{ruleId:'lucius-team-shield-window',pair:bundle(),control,
    toggle:['0.heroes.0.weapon','0.heroes.1.skills.0.skillId']}]))
  assert.equal(out.status,'incomplete')
  assert.equal(out.reason,'arm-not-attributed')
  assert.equal(out.arms[0].status,'not-isolable')
  assert.equal(out.arms[0].reason,'not-single-declared-rule')
  assert.deepEqual(out.arms[0].admitted.sort(),
    ['lucius-aid-shield-window','scarlett-self-shield-share-excluded'])
  assert.equal(out.arms[0].delta,null)
})

test('a declared rule that is not the admitted one is refused', () => {
  const out = attributeRules(env([{ ruleId: 'scarlett-shield-window', pair: fiona(),
    control: edited(fiona, p => { p[0].heroes[0].weapon = 10 }), toggle: ['0.heroes.0.weapon'] }]))
  assert.equal(out.arms[0].status, 'not-isolable')
  assert.equal(out.arms[0].reason, 'not-single-declared-rule')
  assert.deepEqual(out.arms[0].admitted, ['fiona-tactic-recurrence'])
})

test('a pair that admits nothing is not reported as an attributed zero delta', () => {
  const out = attributeRules(env([{ ruleId: 'fiona-tactic-recurrence', pair: plainPair(),
    control: edited(plainPair, p => { p[0].heroes[0].hp = 90000000 }), toggle: ['0.heroes.0.hp'] }]))
  assert.equal(out.arms[0].status, 'not-isolable')
  assert.equal(out.arms[0].reason, 'no-rule-admitted')
})

test('a control that still admits a rule, or differs outside the declared toggle, is refused', () => {
  const same = attributeRules(env([{ ruleId: 'fiona-tactic-recurrence', pair: fiona(), control: fiona(), toggle: ['0.heroes.0.effects'] }]))
  assert.equal(same.arms[0].reason, 'control-admits-a-rule')
  const outside = attributeRules(env([{ ruleId: 'fiona-tactic-recurrence', pair: fiona(),
    control: edited(fiona, p => { p[0].heroes[0].effects = p[0].heroes[0].effects.filter(e => e.effectId !== 75750); p[0].heroes[0].hp = 90000000 }),
    toggle: ['0.heroes.0.effects'] }]))
  assert.equal(outside.arms[0].reason, 'control-differs-outside-toggle')
  assert.deepEqual(outside.arms[0].control.outsideToggle, ['0.heroes.0.hp'])
})

test('classification fails closed on an unknown kind and never guesses', () => {
  assert.deepEqual(classify({ kind: 'fiona-tactic-recurrence' }), ['fiona-tactic-recurrence'])
  assert.deepEqual(classify({ basis: 'assumed-no-opening-75650', heroId: 50017 }), ['dva-first-normal'])
  assert.deepEqual(classify({ basis: 'observed-nominal-lucius-team-marker-window' }), ['lucius-team-marker-window'])
  assert.deepEqual(classify({ kind: 'not-a-real-rule' }), [])
  assert.deepEqual(classify({ heroId: 50017, skillId: 501755 }), ['dva-clock-candidate'])
  assert.deepEqual(classify({ heroId: 50013, skillId: 501345 }), ['mcgregor-clock-candidate'])
  assert.deepEqual(classify(null), [])
  for (const id of knownRuleIds()) assert.equal(typeof id, 'string')
  assert.ok(knownRuleIds().includes('basic-star-addition'))
})

test('hidden scopes stay empty because the runner supplies no opened context', () => {
  assert.deepEqual(hiddenScopes(fiona()), { luciusAirOnlyScopes: 0, marshallRapidStartSides: 0 })
  assert.deepEqual(hiddenScopes(lucius()), { luciusAirOnlyScopes: 0, marshallRapidStartSides: 0 })
})

test('the envelope rejects everything outside the documented shape', () => {
  const good = env()
  assert.equal(parseEnvelope(JSON.stringify(good)).arms.length, 6)
  for (const bad of [
    '', 'not json', '[]', JSON.stringify({ ...good, extra: 1 }),
    JSON.stringify({ ...good, runs: 0 }), JSON.stringify({ ...good, runs: 1001 }),
    JSON.stringify({ ...good, seed: 0 }), JSON.stringify({ ...good, seed: 4294967296 }),
    JSON.stringify({ ...good, cap: 3601 }), JSON.stringify({ ...good, arms: [] }),
    JSON.stringify({ ...good, arms: [{ ruleId: 'x', pair: good.arms[0].pair }] }),
    JSON.stringify({ ...good, arms: [{ ...good.arms[0], toggle: [] }] }),
    JSON.stringify({ ...good, arms: [{ ...good.arms[0], options: {} }] })
  ]) {
    assert.throws(() => parseEnvelope(bad), /invalid-input/)
  }
})

test('the CLI prints one JSON object and uses the documented exit codes', () => {
  const script = new URL('../scripts/attribute-v41-rules.mjs', import.meta.url).pathname
  const run = (input, args = ['--stdin']) => {
    try {
      const out = execFileSync(process.execPath, [script, ...args], { input, encoding: 'utf8' })
      return { code: 0, out }
    } catch (error) {
      return { code: error.status, out: error.stdout ?? '', err: error.stderr ?? '' }
    }
  }
  const ok = run(JSON.stringify(env(attributable())))
  assert.equal(ok.code, 3)
  const parsed = JSON.parse(ok.out)
  assert.equal(parsed.status, 'changed')
  assert.equal(parsed.arms.length, 3)
  assert.equal(run('not json').code, 2)
  assert.equal(run('', []).code, 2)
  const refused = run(JSON.stringify(env([{ ruleId: 'fiona-tactic-recurrence', pair: plainPair(),
    control: edited(plainPair, p => { p[0].heroes[0].hp = 90000000 }), toggle: ['0.heroes.0.hp'] }])))
  assert.equal(refused.code, 4)
})