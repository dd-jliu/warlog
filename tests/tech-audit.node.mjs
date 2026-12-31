// WL-TECH-STEP01 node gate for scripts/tech-audit.mjs.
// Run with: node tests/tech-audit.node.mjs <scan-list.txt>
//   or: WARLOG_TECH_LIST=<scan-list.txt> node tests/tech-audit.node.mjs
//
// Covers: what the audit reports for one side (engine-read ids measured through the engine's
// own readers, unread technology ids with their channel and reason, unmodelled products and
// context nodes), the folding comparison, the same-account pairing, the reproduction block
// (a number that does not match the research report is pinned as a mismatch, not adjusted),
// the corpus-list contract (no list -> skip with exit 0; a list that cannot be read ->
// non-zero), byte-identical output, and the absence of machine-specific strings.
//
// Portability: the corpus is only read when WARLOG_TECH_LIST (or argv[2]) points at a list
// file. Two distinct cases:
//   - no list provided (clean checkout) -> corpus tests SKIP (green), fixture tests run;
//   - a list IS provided but cannot be loaded -> corpus tests FAIL (non-zero exit).
// No local path is read at import.

import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import {
  resolveListPath, loadCorpus, analyze, format, sideView, foldingOf, pairsOf, run,
} from '../scripts/tech-audit.mjs'
import { TECH_EFFECT_CLASS, TECH_CHANNELS, TECH_TROOP_BOOST } from '../src/sim41-tech-input-note.js'

const SCRIPT = fileURLToPath(new URL('../scripts/tech-audit.mjs', import.meta.url))

// Resolve the corpus through the environment/argument only; never a baked-in path.
const LIST = resolveListPath(process.argv[2])
const corpusProvided = !!LIST
let corpus = null
let loadError = null
if (corpusProvided) {
  try {
    corpus = loadCorpus(LIST)
  } catch (e) {
    loadError = e
  }
}
const skipNoCorpus = corpusProvided ? false : 'set WARLOG_TECH_LIST to a scan-list.txt to run corpus assertions'

function corpusTest(name, fn) {
  test(name, { skip: skipNoCorpus }, () => {
    if (loadError) throw new Error(`WARLOG_TECH_LIST is set to "${LIST}" but the corpus could not be loaded: ${(loadError && loadError.code) || loadError}`)
    return fn()
  })
}

function withEnv(value, fn) {
  const saved = process.env.WARLOG_TECH_LIST
  try {
    if (value === undefined) delete process.env.WARLOG_TECH_LIST
    else process.env.WARLOG_TECH_LIST = value
    return fn()
  } finally {
    if (saved !== undefined) process.env.WARLOG_TECH_LIST = saved
    else delete process.env.WARLOG_TECH_LIST
  }
}

// ---------- fixture-only tests: always run (even with no corpus) ----------

const TANK = 50006, MISSILE = 50013, AIR = 50017
const science = [
  { id: 75153, val: 0.30 }, { id: 75154, val: 0.25 }, { id: 75155, val: 0.20 }, { id: 76050, val: 0.30 },
  { id: 75150, val: 0.10 }, { id: 75166, val: 0.12 }, { id: 75957, val: 0.15 }, { id: 75962, val: 0.02 },
  { id: 75965, val: 0.08 }, { id: 76151, val: 0.10 }, { id: 75172, val: 0.20 }, { id: 75173, val: 0.10 },
  { id: 71000, val: 0.05 }, { id: 50076, val: 0.5 }, { id: 75967 }, { id: 99999, val: 1 }
]
// The battle mail folds every source: the technology rows plus one skin row on 75150.
const buffs = [
  ...science.filter(e => typeof e.val === 'number').map(e => ({ id: e.id, val: e.val, src: 'science' })),
  { id: 75150, val: 0.50, src: 'skin' }
]
const tankEffects = [
  { effectId: 50015, value: 1000 }, { effectId: 50017, value: 500 }, { effectId: 75153, value: 0.35 },
  { effectId: 76050, value: 0.40 }, { effectId: 75150, value: 0.60 }, { effectId: 75166, value: 0.12 },
  { effectId: 75957, value: 0.25 }, { effectId: 75962, value: 0.02 }, { effectId: 75965, value: 0.08 },
  { effectId: 76151, value: 0.10 }, { effectId: 75172, value: 0.20 }, { effectId: 75173, value: 0.10 },
  { effectId: 71000, value: 0.05 }, { effectId: 50076, value: 0.5 }
]
const missileEffects = [
  { effectId: 50015, value: 1100 }, { effectId: 50017, value: 400 }, { effectId: 75154, value: 0.25 },
  { effectId: 76050, value: 0.40 }, { effectId: 75150, value: 0.60 }, { effectId: 75958, value: 0.15 },
  { effectId: 75172, value: 0.20 }, { effectId: 75173, value: 0.10 }, { effectId: 71000, value: 0.05 },
  { effectId: 50076, value: 0.5 }
]
const airEffects = [
  { effectId: 50015, value: 900 }, { effectId: 50017, value: 300 }, { effectId: 75155, value: 0.20 },
  { effectId: 76050, value: 0.40 }, { effectId: 75150, value: 0.70 }, { effectId: 75967, value: 0 }
]
const plainEffects = [{ effectId: 50015, value: 800 }, { effectId: 50017, value: 200 }]

const hero = (id, effects) => ({ id, level: 30, star: 5, weapon: 10, hp: 1e7, soldiers: 100, gear: [], skills: [], weaponStrengthen: [], effects })

function fixtureReport(id, { tech = 1000, tab1 = 500, power = 820 } = {}) {
  const heroesA = [hero(TANK, tankEffects), hero(MISSILE, missileEffects), hero(AIR, airEffects)]
  const heroesB = [hero(MISSILE, plainEffects), hero(AIR, plainEffects), hero(TANK, plainEffects)]
  const side = (name, techPower, heroes, t1) => ({
    name, server: 7, npc: false, power, armyStartPower: power, tech: techPower, scienceEffects: name === 'acct' ? science : [],
    buffs: name === 'acct' ? buffs : [], heroes,
    powerTabMap: [{ key: 1, value: t1 }, { key: 2, value: 200 }, { key: 3, value: 30 }, { key: 4, value: 40 }, { key: 5, value: 50 }],
    soldierPower: 200, drone: 100, chip: 5, gorilla: null, soldiers: 300, maxSoldierCount: 300, form: 10, decor: 20, card: { power: 30 }
  })
  const unit = (index, heroId, effects) => ({ index, unitType: 1, heroId, effects })
  return {
    id, version: 8, type: 8, fightResult: 1, duration: 30,
    units: [
      ...heroesA.map((h, k) => unit(1 + k, h.id, h.effects)),
      ...heroesB.map((h, k) => unit(6 + k, h.id, h.effects)),
      { index: 11, unitType: 2, heroId: 1000, effects: [{ effectId: 50082, value: 10 }] },
      { index: 12, unitType: 2, heroId: 1000, effects: [] }
    ],
    sides: [side('acct', tech, heroesA, tab1), side('other', null, heroesB, tab1)]
  }
}

test('no corpus list resolves when neither argument nor env is set', () => {
  withEnv(undefined, () => {
    assert.equal(resolveListPath(undefined), null)
    assert.equal(resolveListPath(''), null)
    assert.equal(resolveListPath('   '), null)
    assert.equal(loadCorpus(undefined), null)
    assert.deepEqual(run(undefined), { skipped: true, text: 'skipped: no corpus list (pass a path as argv[2] or set WARLOG_TECH_LIST); nothing was read\n' })
  })
  withEnv('from-env', () => {
    assert.equal(resolveListPath(undefined), 'from-env')
    assert.equal(resolveListPath('explicit'), 'explicit', 'an explicit argument wins over the environment')
  })
})

test('a list that is set but cannot be read fails; an unsupported replay is only skipped', () => {
  const dir = mkdtempSync(join(tmpdir(), 'tech-audit-'))
  try {
    withEnv(undefined, () => {
      assert.throws(() => loadCorpus(join(dir, 'missing.txt')), e => e.code === 'ENOENT')
      const list = join(dir, 'list.txt')
      writeFileSync(list, join(dir, 'missing.bin') + '\n')
      assert.throws(() => loadCorpus(list), e => e.code === 'ENOENT')
      writeFileSync(list, join(dir, 'garbage.bin') + '\n')
      writeFileSync(join(dir, 'garbage.bin'), 'not a battle report')
      const c = loadCorpus(list)
      assert.equal(c.listed, 1)
      assert.equal(c.entries.length, 0)
      assert.equal(c.skipped.length, 1, 'read() rejected it; it is skipped, not an error')
    })
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('the command line skips with exit 0 without a list and fails with a non-zero exit on an unreadable list', () => {
  const dir = mkdtempSync(join(tmpdir(), 'tech-audit-cli-'))
  try {
    const env = { ...process.env }
    delete env.WARLOG_TECH_LIST
    const skipped = spawnSync(process.execPath, [SCRIPT], { encoding: 'utf8', env })
    assert.equal(skipped.status, 0)
    assert.equal(skipped.stdout, 'skipped: no corpus list (pass a path as argv[2] or set WARLOG_TECH_LIST); nothing was read\n')
    const failed = spawnSync(process.execPath, [SCRIPT, join(dir, 'missing.txt')], { encoding: 'utf8', env })
    assert.notEqual(failed.status, 0)
    assert.equal(failed.stderr, 'cannot read the corpus: ENOENT\n', 'the path itself is not echoed')
    assert.equal(failed.stdout, '')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('one side: what the engine reads, what it does not, and the unmodelled products', () => {
  const v = sideView(fixtureReport('fixture-1'), 0)
  // Engine-read technology ids, measured through lineUp4 and resistOf.
  assert.deepEqual(v.read.map(r => [r.slot, r.hero, r.id, r.value, r.techValue]), [
    [1, TANK, 75153, 0.35, 0.30], [1, TANK, 76050, 0.40, 0.30],
    [2, MISSILE, 75154, 0.25, 0.25], [2, MISSILE, 76050, 0.40, 0.30],
    [3, AIR, 75155, 0.20, 0.20], [3, AIR, 76050, 0.40, 0.30]
  ])
  assert.deepEqual(v.mismatches, [], 'the engine reads exactly the unit effect value')
  assert.deepEqual(v.others.filter(o => o.carried).map(o => [o.id, o.carried.n, o.different]), [
    [50015, 3, 0], [50017, 3, 0]
  ], 'the other static ids the engine reads are listed and agree with the unit values')
  // Technology ids no unit on the side reads, with channel and reason.
  assert.deepEqual(v.unread.map(u => [u.id, u.techValue, u.channel]), [
    [50076, 0.5, 'not-modelled'], [71000, 0.05, 'non-combat'], [75150, 0.10, 'T1'], [75166, 0.12, 'T1'],
    [75172, 0.20, 'T1'], [75173, 0.10, 'T1'], [75957, 0.15, 'T1'], [75962, 0.02, 'T1'], [75965, 0.08, 'T1'],
    [75967, null, 'T1'], [76151, 0.10, 'T2'], [99999, 1, 'unclassified']
  ])
  const reason = Object.fromEntries(v.unread.map(u => [u.id, u.reason]))
  assert.equal(reason[75150], '语义未决：T1 增伤（未建模）')
  assert.equal(reason[75172], '语义未决：T1 增伤（未建模），PvP 攻方节点')
  assert.equal(reason[76151], '语义未决：T2 减伤（未建模），本兵种')
  assert.equal(reason[71000], '非战斗项')
  assert.equal(reason[99999], '引擎不读该 id（未分类）')
  assert.equal(v.unread.find(u => u.id === 75967).rowsWithoutValue, 1)
  // Unmodelled products: every one of them is labelled undecided.
  assert.deepEqual(v.products.map(p => [p.hero, p.army, p.t1.unitProduct, p.t1.techProduct, p.t2.unitProduct, p.t2.techProduct, p.semantics]), [
    // tank: (1+0.60)(1+0.12)(1+0.25+0.02+0.08); technology only: (1+0.10)(1+0.12)(1+0.15+0.02+0.08)
    [TANK, 'tank', 1.6 * 1.12 * 1.35, 1.1 * 1.12 * 1.25, 0.9, 0.9, '语义未决'],
    // missile: (1+0.60)(1+0.15); technology only: 1+0.10 (the side has no missile damage row)
    [MISSILE, 'missile', 1.6 * 1.15, 1.1, 1, 1, '语义未决'],
    // air: 1+0.70; the only own-troop row (75967) has no value
    [AIR, 'air', 1.7, 1.1, 1, 1, '语义未决']
  ])
  assert.deepEqual(v.products[0].t1.factors.map(f => [f.id, f.unit, f.tech]), [
    [75150, 0.60, 0.10], [75156, null, null], [75950, null, null], [75954, null, null], [75955, null, null],
    [75166, 0.12, 0.12], ['75957+75962+75965', 0.25 + 0.02 + 0.08, 0.15 + 0.02 + 0.08]
  ])
  assert.deepEqual(v.products[2].t1.factors.at(-1), { id: '75959+75964+75967', group: 'own-troop-damage', unit: 0, tech: null })
  assert.deepEqual(v.context.map(c => [c.key, c.id, c.tech, c.roleApplies, c.semantics]), [
    ['pvp-attacker', 75172, 0.20, true, '语义未决'], ['pvp-defender', 75173, 0.10, false, '语义未决'],
    ['siege-assault', 75159, null, true, '语义未决'], ['base-defense', 75152, null, false, '语义未决']
  ])
  assert.deepEqual(v.context[0].unitValue, { min: 0.20, max: 0.20, n: 2 })
  assert.deepEqual(v.counts, {
    techIds: 16, readIds: 4, readEntries: 6, unreadIds: 12,
    unreadByChannel: { T1: 8, T2: 1, T3: 0, defense: 0, 'not-modelled': 1, 'non-combat': 1, 'non-pvp': 0, unclassified: 1 },
    engineMismatches: 0, otherReaderDifferences: 0, clampedDifferences: 0
  })
  // The defender carries no technology at all.
  const w = sideView(fixtureReport('fixture-1'), 1)
  assert.deepEqual(w.read, [])
  assert.deepEqual(w.unread, [])
  assert.deepEqual(w.products.map(p => [p.t1.unitProduct, p.t2.unitProduct]), [[1, 1], [1, 1], [1, 1]])
})

test('a side whose technology id the engine reads only for another troop type is reported as unread', () => {
  const report = fixtureReport('fixture-2')
  // The tank hero loses its 75153 row: the id is still in scienceEffects, but nobody reads it.
  report.sides[0].heroes[0].effects = tankEffects.filter(e => e.effectId !== 75153)
  report.units[0].effects = report.sides[0].heroes[0].effects
  const v = sideView(report, 0)
  assert.deepEqual(v.read.filter(r => r.id === 75153), [])
  const row = v.unread.find(u => u.id === 75153)
  assert.equal(row.channel, 'engine')
  assert.equal(row.reason, '引擎不读该 id（本 side 无对应兵种英雄）')
  // A unit that carries no 76050 at all: the same id, the other reason.
  const bare = fixtureReport('fixture-3')
  for (const h of bare.sides[0].heroes) h.effects = h.effects.filter(e => e.effectId !== 76050)
  const w = sideView(bare, 0)
  assert.deepEqual(w.read.filter(r => r.id === 76050), [])
  assert.equal(w.unread.find(u => u.id === 76050).reason, '引擎不读该 id（本 side 无单位携带该效果）')
})

test('the folding comparison: a unit effect against the sum of every source of the side', () => {
  const f = foldingOf([fixtureReport('fixture-1')])
  // Side 0, tank hero: 12 comparisons (75153, 76050, 75957 above; 75150, 75166, 75962, 75965,
  // 76151, 75172, 75173, 71000, 50076 equal); 75154, 75155, 99999 are not on the unit.
  // Missile hero: 7 (76050 above; 75154, 75150, 75172, 75173, 71000, 50076 equal). Air hero: 3
  // (76050, 75150 above; 75155 equal). Side 1 has no source rows at all.
  assert.deepEqual(f, {
    comparisons: 22, equal: 16, unitAbove: 6, unitBelow: 0, unitMissing: 23, equalToTechOnly: 14,
    heroUnits: 6, heroesWithAnyTechId: 3
  })
})

test('same-account pairing: the five power tabs against a technology power change', () => {
  const a = fixtureReport('pair-a', { tech: 1000, tab1: 500 })
  const b = fixtureReport('pair-b', { tech: 2000, tab1: 500 })
  const c = fixtureReport('pair-c', { tech: 3000, tab1: 550, power: 870 })
  const { pairs, accounts } = pairsOf([a, b, c])
  assert.equal(accounts, 1)
  assert.deepEqual(pairs.map(p => [p.a.report, p.b.report, p.techPowerDelta, p.powerDelta, p.tabDelta, p.tabsUnchanged]), [
    ['pair-a', 'pair-b', 1000, 0, [0, 0, 0, 0, 0], true],
    ['pair-a', 'pair-c', 2000, 50, [50, 0, 0, 0, 0], false],
    ['pair-b', 'pair-c', 1000, 50, [50, 0, 0, 0, 0], false]
  ])
  // A different account, a different line-up, an equal technology power and a changed other
  // source are not pairs.
  const other = fixtureReport('pair-d', { tech: 1000 })
  other.sides[0].name = 'someone-else'
  const same = fixtureReport('pair-e', { tech: 1000 })
  const decor = fixtureReport('pair-f', { tech: 2000 })
  decor.sides[0].decor = 21
  const lineup = fixtureReport('pair-g', { tech: 2000 })
  lineup.sides[0].heroes[0].id = 50007
  assert.deepEqual(pairsOf([a, other, same, decor, lineup]).pairs.map(p => p.b.report), [])
})

test('the summary pins what this fixture measures, and the reproduction block reports a mismatch as a mismatch', () => {
  const res = analyze([fixtureReport('fixture-1')])
  const s = res.summary
  assert.equal(s.reports, 1)
  assert.equal(s.sides, 2)
  assert.equal(s.units, 8)
  assert.equal(s.unitEffectRows, 37)
  assert.equal(s.rowsWithReasons, 0)
  assert.equal(s.techRows, 16)
  assert.equal(s.techRowsWithValue, 15)
  assert.equal(s.techRowsWithoutValue, 1)
  assert.equal(s.techIds, 15)
  assert.equal(s.techIdsInTable, 14)
  assert.equal(s.sidesWithFourIdsInTech, 1)
  assert.equal(s.sidesWithReadTroopBoost, 1)
  assert.equal(s.sidesWithReadReduceTaken, 1)
  assert.equal(s.engineMismatches, 0)
  assert.equal(s.otherReaderDifferences, 0)
  assert.equal(s.powerEqualsArmyStart, 2)
  assert.equal(s.powerEqualsTabs, 2)
  assert.equal(s.tab2EqualsSoldier, 2)
  // The reproduction block compares against the research report's corpus numbers, which this
  // one-report fixture does not have: every entry is a mismatch here, and it says so.
  assert.equal(res.reproduction.length, 11)
  assert.ok(res.reproduction.every(r => r.match === false))
  assert.deepEqual(res.reproduction.filter(r => r.match).map(r => r.metric), [])
  assert.deepEqual(res.reproduction.slice(0, 3).map(r => r.measured), ['1/2', '22', '16'])
  // The channel table covers exactly the ids of the research report, once each.
  assert.equal(Object.keys(TECH_EFFECT_CLASS).length, 78)
  assert.deepEqual(Object.keys(TECH_TROOP_BOOST).sort(), ['air', 'missile', 'tank'])
  assert.ok(Object.values(TECH_EFFECT_CLASS).every(c => TECH_CHANNELS.includes(c.channel)))
  assert.deepEqual([...new Set(res.techIds.map(t => t.channel))].sort(), ['T1', 'T2', 'engine', 'non-combat', 'not-modelled', 'unclassified'])
})

test('the output is byte-identical across runs and carries no machine-specific string', () => {
  const reports = [fixtureReport('fixture-1'), fixtureReport('fixture-2', { tech: 2000 })]
  const a = format(analyze(reports))
  const b = format(analyze(reports))
  assert.equal(a, b)
  assert.equal(a, format(analyze(reports), { summaryOnly: false }))
  assert.ok(a.includes('语义未决'))
  assert.ok(a.includes('MISMATCH'))
  // 'acct' is the fixture's account name: it is used to pair, never printed.
  for (const needle of [homedir(), process.cwd(), 'acct', 'someone-else', '/tmp/']) {
    assert.ok(!a.includes(needle), `output must not contain ${needle}`)
  }
})

// ---------- corpus tests: only with a list ----------

let cached = null
const result = () => (cached ??= analyze(corpus.reports))

corpusTest('corpus: the research report\'s five acceptance numbers, and the differences', () => {
  const { summary: s, reproduction } = result()
  assert.equal(s.reports, 147)
  assert.equal(s.sides, 294)
  // 1. 292/294 sides carry 75153/75154/75155 and 76050 in scienceEffects.
  assert.equal(s.sidesWithFourIdsInTech, 292)
  assert.equal(s.sidesWithTechRows, 292)
  // 2. 93,117 (unit, id) comparisons, 64,797 of them equal within 1e-4.
  assert.equal(s.folding.comparisons, 93117)
  assert.equal(s.folding.equal, 64797)
  assert.deepEqual([s.folding.unitAbove, s.folding.unitBelow], [24082, 4238])
  // 3. reasons 0 / 263,098.
  assert.equal(s.rowsWithReasons, 0)
  assert.equal(s.unitEffectRows, 263098)
  assert.equal(s.units, 2013)
  // 4. 80 same-account pairs - but not all of them keep the five tabs unchanged.
  assert.equal(s.pairs, 80)
  assert.equal(s.pairsTabsUnchanged, 76)
  assert.equal(s.pairsTabsChanged, 4)
  assert.equal(s.pairsTabsChangedEqualPowerDelta, 4)
  // 5. 78 distinct technology ids, all in the channel table.
  assert.equal(s.techIds, 78)
  assert.equal(s.techIdsInTable, 78)
  // The engine reads exactly the unit effect values, on every hero of the corpus.
  assert.equal(s.engineMismatches, 0)
  assert.equal(s.otherReaderDifferences, 0)
  // Which of the report's numbers reproduce, and which do not.
  assert.deepEqual(reproduction.filter(r => !r.match).map(r => [r.metric, r.report, r.measured]), [
    ['of those pairs, five power tabs all unchanged', '80', '76'],
    ['accounts behind those pairs', '6', '8'],
    ['scienceEffects rows (projection of the decodable reports)', '17677', '17614'],
    ['scienceEffects rows with a value', '17614', '17138']
  ])
})

corpusTest('corpus: every side view is complete and every product is labelled undecided', () => {
  const { sideViews, summary: s } = result()
  assert.equal(sideViews.length, 294)
  for (const v of sideViews) {
    assert.equal(v.products.length, 5)
    assert.ok(v.products.every(p => p.semantics === '语义未决' && p.t1.unitProduct >= 1 && p.t2.unitProduct <= 1))
    assert.ok(v.context.every(c => c.semantics === '语义未决'))
    // Every technology id of the side is either read by a unit or listed as unread, never both.
    // (A unit may carry an effect the side has no technology row for; that id is read, not unread.)
    const readIds = new Set(v.read.map(r => r.id))
    assert.equal(v.counts.techIds, v.techIdList.length)
    assert.equal(v.counts.unreadIds, v.techIdList.filter(id => !readIds.has(id)).length)
    assert.ok(v.unread.every(u => v.techIdList.includes(u.id) && !readIds.has(u.id)))
    for (const u of v.unread) {
      assert.ok(typeof u.reason === 'string' && u.reason.length > 0, `id ${u.id} has no reason`)
      if (u.channel === 'engine') assert.ok(u.reason.startsWith('引擎不读该 id（本 side'), `id ${u.id}: ${u.reason}`)
      else assert.notEqual(u.channel, 'engine')
    }
  }
  // The context nodes follow the side's role in the corpus: the attacker carries 75172, the
  // defender 75173.
  const withNode = (side, id) => sideViews.filter(v => v.side === side && v.context.find(c => c.id === id).tech != null).length
  assert.equal(withNode(0, 75172), 145)
  assert.equal(withNode(1, 75173), 145)
  assert.equal(withNode(0, 75173) + withNode(1, 75172), 0)
})

corpusTest('corpus: the output is byte-identical across runs and carries no account name or path', () => {
  const a = format(result())
  const b = format(analyze(corpus.reports))
  assert.equal(a, b)
  const names = new Set(corpus.reports.flatMap(r => r.sides.map(s => s.name)).filter(n => n && !['进攻方', '防守方'].includes(n)))
  assert.ok(names.size > 50)
  for (const name of names) assert.ok(!a.includes(name), 'an account name reached the output')
  assert.ok(!a.includes(homedir()))
})

corpusTest('corpus: the command line writes the same bytes twice', () => {
  const env = { ...process.env, WARLOG_TECH_LIST: LIST }
  const first = spawnSync(process.execPath, [SCRIPT, '--summary'], { encoding: 'utf8', env, maxBuffer: 1 << 28 })
  const second = spawnSync(process.execPath, [SCRIPT, '--summary'], { encoding: 'utf8', env, maxBuffer: 1 << 28 })
  assert.equal(first.status, 0, first.stderr)
  assert.equal(first.stdout, second.stdout)
  assert.ok(first.stdout.includes('listed 148 files, decoded 147, rejected by read() 1'))
  // The command line adds one line about the list to the same formatted summary.
  assert.equal(first.stdout, 'listed 148 files, decoded 147, rejected by read() 1\n' + format(result(), { summaryOnly: true }))
})
