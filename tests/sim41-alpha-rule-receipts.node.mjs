import test from 'node:test'
import assert from 'node:assert/strict'
import { builtinModel4 } from '../src/sim4.js'
import { simulate4WithEngine, simulate4AsyncWithEngine } from '../src/sim41.js'
import { simulationRulesEmptyText } from '../src/simulator-result.js'
import { isScarlettSelfShieldShareReceipt } from '../src/sim41-scarlett-shield-window.js'
import { isLuciusAircraftExcludedReceipt } from '../src/sim41-lucius-aircraft-scope.js'
import { isMarshallAttackWindowReceipt } from '../src/sim41-marshall-attack-window.js'
import { scarlettSelfShieldShareNotes } from '../src/sim41-scarlett-shield-output.js'
import { luciusAircraftExcludedNotes } from '../src/sim41-lucius-aircraft-output.js'
import { marshallAttackWindowNotes } from '../src/sim41-marshall-attack-window-output.js'

const UNCHANGED = '本场未触发实验规则，保留原有技能规则。'
const hp = 5e8
const sk = (skillId, skillLv, slot) => ({ skillId, skillLv, slot })
const hero = (id, attack = 100000, skills = [], weapon = 0) => ({
  id, hp, weapon, skills, soldiers: 500, gear: [],
  effects: [{ effectId: 50015, value: attack }]
})
const originalOf = sides => {
  const indexed = sides.map((side, j) => side.heroes.map((h, i) => ({ ...h, unitIndex: j * 5 + i + 1 })))
  const report = {
    id: 'authored-alpha-receipts', version: 8, type: 8,
    sides: indexed.map(heroes => ({ npc: false, monster: 0, heroes })),
    units: indexed.flat().map(h => ({ ...h, index: h.unitIndex, heroId: h.id, unitType: 1, summonId: 0 }))
  }
  for (const key of ['actions', 'fightResult', 'winner']) {
    Object.defineProperty(report, key, { get() { throw Error('Forbidden replay access: ' + key) } })
  }
  return report
}
const marshallSides = () => [
  { reportId: 'authored-alpha-receipts', side: 0, heroes: [
    hero(50007),
    hero(50009, 145000, [sk(500945, 40, 1)], 30),
    hero(50008, 100000, [sk(500855, 40, 2), sk(500861, 1, 7), sk(500862, 1, 6)], 30),
    hero(50006), hero(50021)
  ] },
  { reportId: 'authored-alpha-receipts', side: 1, heroes: [50019, 50013, 50018, 50020, 50027].map(id => hero(id)) }
]
const combinedSides = () => [
  { reportId: 'authored-alpha-receipts', side: 0, heroes: [
    hero(50007),
    hero(50009, 145000, [sk(500945, 40, 1)], 30),
    hero(50008, 100000, [sk(500855, 40, 2), sk(500861, 1, 7), sk(500862, 1, 6)], 30),
    hero(50026, 100000, [sk(502615, 30, 2)], 0),
    hero(50021, 100000, [sk(502155, 30, 2)], 15)
  ] },
  { reportId: 'authored-alpha-receipts', side: 1, heroes: [50019, 50013, 50018, 50020, 50027].map(id => hero(id)) }
]
const marshallModel = { ...builtinModel4, cap: 31, spread: 0, scale: 0, shields: 0, counter: 0, seed: 3929 }
const alpha = { engineVersion: 'v4.1', trace: true, taken: true, troops: true, bucketMs: 2000 }
const sideOf = line => /^([AB]) /.exec(line)?.[1] ?? null

const copy = {
  scarlett: {
    zh: '斯卡蕾特 · 火焰壁垒：护盾不再分给自己，原有分配比例不变。',
    en: 'Scarlett · Flame Barrier: the shield is no longer assigned to herself; the original distribution shares are unchanged.',
    de: 'Scarlett · Flammenbarriere: Der Schild wird nicht mehr ihr selbst zugewiesen; die ursprünglichen Verteilungsanteile bleiben unverändert.'
  },
  lucius: {
    zh: '卢修斯 · 骑士精神Ⅱ型：专武额外减伤只对空军生效，已跳过选中的坦克或导弹英雄，没有改选目标。',
    en: 'Lucius · Knight’s Spirit II: the exclusive-weapon extra damage reduction applies only to Aircraft; selected Tank or Missile heroes were skipped without choosing a replacement.',
    de: 'Lucius · Ritterlichkeit II: Die zusätzliche Schadensreduktion der Spezialwaffe gilt nur für Lufteinheiten; ausgewählte Panzer- oder Raketenhelden wurden ohne Ersatz übersprungen.'
  },
  marshall: {
    zh: '马歇尔 · 指挥：极限重启：专武 30 级首次施加的攻击加成持续 3 秒，原有持续时间为 28.614 秒。',
    en: 'Marshall · Command: Ultimate Reset: the attack buff from the first Lv. 30 exclusive-weapon grant lasts 3 seconds instead of the original 28.614 seconds.',
    de: 'Marshall · Befehl: Ultimatives Zurücksetzen: Der Angriffsbonus der ersten Anwendung der Spezialwaffe Stufe 30 hält 3 Sekunden statt der ursprünglichen 28.614 Sekunden.'
  }
}

test('Marshall window battle no longer reports that no experimental rule applied', async () => {
  const sides = marshallSides(), report = originalOf(sides)
  const opts = { ...alpha, marshallOpenedReports: [report, null] }
  const result = simulate4WithEngine(...sides, marshallModel, 1, opts)
  assert.equal(result.engineRules?.marshallAttackWindowsShortened, 1)
  const rows = result.engineExperiment.applied.filter(isMarshallAttackWindowReceipt)
  assert.equal(rows.length, 1)
  assert.equal(rows[0].shortenedWindows, result.engineRules.marshallAttackWindowsShortened)
  assert.equal('side' in rows[0], false)
  for (const lang of ['zh', 'en', 'de']) {
    const lines = marshallAttackWindowNotes(result.engineExperiment.applied, lang)
    assert.deepEqual(lines, [copy.marshall[lang]], lang)
    assert.equal(sideOf(lines[0]), null, 'side-less row belongs to the full-width list')
    assert.notEqual(simulationRulesEmptyText(lang, result.engineExperiment.applied.length !== 0, UNCHANGED), UNCHANGED, lang)
  }
  assert.deepEqual(await simulate4AsyncWithEngine(...sides, marshallModel, 1, opts, { pause: async () => {} }), result)
})

test('the same Marshall scope with a zero counter adds no receipt and keeps the unchanged text', () => {
  const sides = marshallSides(), report = originalOf(sides)
  const quiet = { ...marshallModel, seed: 1397 }
  const opts = { ...alpha, marshallOpenedReports: [report, null] }
  const result = simulate4WithEngine(...sides, quiet, 1, opts)
  assert.equal(result.engineRules?.marshallAttackWindowsShortened ?? 0, 0)
  assert.deepEqual(result.engineExperiment.applied, [])
  for (const lang of ['zh', 'en', 'de']) {
    assert.deepEqual(marshallAttackWindowNotes(result.engineExperiment.applied, lang), [])
    assert.equal(simulationRulesEmptyText(lang, false, UNCHANGED), UNCHANGED)
  }
  const none = simulate4WithEngine(...sides, marshallModel, 1, alpha)
  assert.equal(none.engineRules, undefined)
  assert.deepEqual(none.engineExperiment.applied, [])
})

test('a battle triggering all three rules emits one side-less receipt per counter and localized rows', () => {
  const sides = combinedSides(), report = originalOf(sides)
  const model = { ...marshallModel, shields: 1, buffs: 1, seed: 1397 }
  const opts = { ...alpha, openedReports: [report, null], marshallOpenedReports: [report, null] }
  const result = simulate4WithEngine(...sides, model, 1, opts)
  const rules = result.engineRules
  assert.ok(rules.scarlettExcludedSelfShieldShares > 0)
  assert.ok(rules.luciusAircraftExcludedRecipients > 0)
  assert.ok(rules.marshallAttackWindowsShortened > 0)
  const applied = result.engineExperiment.applied
  const scarlett = applied.filter(isScarlettSelfShieldShareReceipt)
  const lucius = applied.filter(isLuciusAircraftExcludedReceipt)
  const marshall = applied.filter(isMarshallAttackWindowReceipt)
  assert.equal(scarlett.length, 1)
  assert.equal(lucius.length, 1)
  assert.equal(marshall.length, 1)
  assert.equal(scarlett[0].excludedShares, rules.scarlettExcludedSelfShieldShares)
  assert.equal(lucius[0].excludedRecipients, rules.luciusAircraftExcludedRecipients)
  assert.equal(marshall[0].shortenedWindows, rules.marshallAttackWindowsShortened)
  for (const row of [...scarlett, ...lucius, ...marshall]) assert.equal('side' in row, false)
  for (const lang of ['zh', 'en', 'de']) {
    const notes = [
      ...scarlettSelfShieldShareNotes(applied, lang),
      ...luciusAircraftExcludedNotes(applied, lang),
      ...marshallAttackWindowNotes(applied, lang)
    ]
    assert.deepEqual(notes, [copy.scarlett[lang], copy.lucius[lang], copy.marshall[lang]], lang)
    assert.ok(notes.every(line => sideOf(line) === null), 'all three rows go to the full-width list')
  }
})

test('the V4 engine keeps no new receipts', () => {
  const sides = combinedSides(), report = originalOf(sides)
  const model = { ...marshallModel, shields: 1, buffs: 1, seed: 1397 }
  const result = simulate4WithEngine(...sides, model, 1,
    { ...alpha, engineVersion: 'v4', openedReports: [report, null], marshallOpenedReports: [report, null] })
  assert.equal(result.engineExperiment, undefined)
  assert.equal(result.engineRules, undefined)
})
