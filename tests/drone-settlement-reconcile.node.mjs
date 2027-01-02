// WL-TASK-006 node gate for scripts/drone-settlement-reconcile.mjs.
// Run with: node tests/drone-settlement-reconcile.node.mjs <scan-list.txt>
//   or: WARLOG_DRONE_LIST=<scan-list.txt> node tests/drone-settlement-reconcile.node.mjs
//
// Covers: the drone band reconciliation (map sum vs stat), the action-visible part of a
// drone's damage, the "no drone is ever a damage target" boundary, the raw root walk for
// the settlement fields src/read.js does not project, the settlement comparison against
// src/soldier-settlement.js (negatives and missing values kept), the corpus-list contract
// (no list -> skip with exit 0; a list that cannot be read -> non-zero), byte-identical
// output, and the absence of machine-specific strings in the output.
//
// Portability: the corpus is only read when WARLOG_DRONE_LIST (or argv[2]) points at a
// list file. Two distinct cases:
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
import { toPlayer } from '../src/players.js'
import {
  resolveListPath, loadCorpus, analyze, format, classifyDiff, sideOfIndex, rootOf, run,
} from '../scripts/drone-settlement-reconcile.mjs'

const SCRIPT = fileURLToPath(new URL('../scripts/drone-settlement-reconcile.mjs', import.meta.url))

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
let cached = null
const result = () => (cached ??= analyze(corpus.entries))
const skipNoCorpus = corpusProvided ? false : 'set WARLOG_DRONE_LIST to a scan-list.txt to run corpus assertions'

function corpusTest(name, fn) {
  test(name, { skip: skipNoCorpus }, () => {
    if (loadError) throw new Error(`WARLOG_DRONE_LIST is set to "${LIST}" but the corpus could not be loaded: ${(loadError && loadError.code) || loadError}`)
    return fn()
  })
}

function withEnv(value, fn) {
  const saved = process.env.WARLOG_DRONE_LIST
  try {
    if (value === undefined) delete process.env.WARLOG_DRONE_LIST
    else process.env.WARLOG_DRONE_LIST = value
    return fn()
  } finally {
    if (saved !== undefined) process.env.WARLOG_DRONE_LIST = saved
    else delete process.env.WARLOG_DRONE_LIST
  }
}

// ---------- fixture-only tests: always run (even with no corpus) ----------

const side = extra => ({ npc: false, monster: 0, heroes: Array.from({ length: 5 }, (_, i) => ({ id: 50000 + i })), ...extra })

function fixtureEntries() {
  const droneEffects = [{ effectId: 50082, value: 1000 }, { effectId: 50099, value: 1000 }]
  const droneSkills = [{ skillId: 700105, skillLv: 1 }, { skillId: 744026, skillLv: 3 }, { skillId: 714026, skillLv: 3 }]
  const report = {
    id: 'fixture-1', version: 8, type: 8, fightResult: 1, duration: 30,
    units: [
      { index: 1, unitType: 1, heroId: 50015, hp: 1000, hpAfter: 700, maxHp: 1000, stat: { damage: 300 } },
      { index: 6, unitType: 1, heroId: 50019, hp: 1000, hpAfter: null, maxHp: 1000, stat: { damage: 0 } },
      { index: 7, unitType: 1, heroId: 50017, hp: 1000, hpAfter: 800, maxHp: 1000, stat: { damage: 0 } },
      { index: 11, unitType: 2, heroId: 1000, level: 167, hp: 0, hpAfter: 5000, maxHp: 0, skills: droneSkills, effects: droneEffects,
        stat: { damage: 700, injured: 400, physicalDamage: 300, damageNum: 2, enhance: 900, weaken: 800,
          skillDamageMap: [{ key: 700105, value: 300 }, { key: 744026, value: 400 }],
          skillInjuredMap: [{ key: 714026, value: 400 }] } },
      // A second drone whose map does not cover its stat: the only unmapped residual.
      { index: 12, unitType: 2, heroId: 1000, level: 167, hp: 0, hpAfter: 5000, maxHp: 0, skills: droneSkills, effects: droneEffects,
        stat: { damage: 1000, skillDamageMap: [{ key: 700105, value: 400 }] } },
    ],
    actions: [
      { id: 1, order: 1, casterIndex: 11, phase: 1, skillId: 700105, targets: [{ index: 6 }, { index: 7 }] },
      { id: 2, order: 2, casterIndex: 11, phase: 2, skillId: 700105, targets: [{ index: 6, damage: 100, shieldChange: 100, shieldTotal: 50 }, { index: 7, damage: 200 }] },
      { id: 3, order: 3, casterIndex: 11, phase: 3, skillId: 700105, targets: [{ index: 6, buffChanges: [{ buffId: 700105, buffDuration: 13000 }] }] },
      { id: 4, order: 4, casterIndex: 11, phase: 3, skillId: 714126, targets: [{ index: 11, buffChanges: [{ buffId: 714126, buffDuration: 100009000 }] }] },
      { id: 5, order: 5, casterIndex: 1, phase: 2, skillId: 502145, targets: [{ index: 6, damage: 300, attackBack: true }] },
    ],
    sides: [
      side({ soldiers: 1000, soldierCount: 506, deadRate: 0.2, deadRateBreakdown: [{ source_id: 920003, value: 0.25 }, { source_id: 91001100, value: -0.05 }],
        injuredRate: 0.6, injuredRateBreakdown: [{ source_id: 930003, value: 0.6 }],
        woundedToRemainDetail: [{ soldierId: 3014, count: 6 }],
        lostDetail: [{ soldierId: 3014, total: 1000, lost: 500, injured: 300, wounded: 100, dead: 100 }] }),
      side({ soldiers: 800, injuredRate: 0.6, injuredRateBreakdown: [{ source_id: 930004, value: 0.6 }],
        lostDetail: [{ soldierId: 3014, total: 800, lost: 800, injured: 480, wounded: 320, degrade: -6 }] }),
    ],
  }
  return [{ report, bytes: null }]
}

test('no corpus list resolves when neither argument nor env is set', () => {
  withEnv(undefined, () => {
    assert.equal(resolveListPath(undefined), null)
    assert.equal(resolveListPath(''), null)
    assert.equal(resolveListPath('   '), null)
    assert.equal(loadCorpus(undefined), null)
  })
  withEnv('from-env', () => {
    assert.equal(resolveListPath(undefined), 'from-env')
    assert.equal(resolveListPath('explicit'), 'explicit', 'an explicit argument wins over the environment')
  })
})

test('a list that is set but cannot be read fails; an unsupported replay is only skipped', () => {
  const dir = mkdtempSync(join(tmpdir(), 'wl006-'))
  try {
    const junk = join(dir, 'junk.bin')
    writeFileSync(junk, Buffer.from([0x08, 0x01, 0x02]))
    const good = join(dir, 'list.txt')
    writeFileSync(good, `${junk}\n`)
    const missingList = join(dir, 'nope.txt')
    assert.throws(() => loadCorpus(missingList), e => e.code === 'ENOENT', 'a missing list file is an error, not an empty corpus')
    const missingBin = join(dir, 'bad.txt')
    writeFileSync(missingBin, `${join(dir, 'absent.bin')}\n`)
    assert.throws(() => loadCorpus(missingBin), e => e.code === 'ENOENT', 'a listed file that cannot be read is an error')
    const loaded = loadCorpus(good)
    assert.equal(loaded.listed, 1)
    assert.equal(loaded.entries.length, 0)
    assert.equal(loaded.skipped.length, 1, 'a file read() rejects is skipped, never fabricated')
    assert.ok(!loaded.skipped[0].error.includes(dir), 'the skipped entry carries no path')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('classifyDiff separates an absent stat, floating error and a real residual', () => {
  assert.deepEqual(classifyDiff(null, 10), { statAbsent: true, diff: null, abs: Infinity, ulp: Infinity, withinFloat: false })
  assert.equal(classifyDiff(1000, 1000).withinFloat, true)
  assert.equal(classifyDiff(1000, 999).withinFloat, false)
  assert.equal(classifyDiff(1000, 999).diff, 1)
})

test('sideOfIndex knows the fixed formation layout and nothing else', () => {
  assert.deepEqual([1, 5, 11, 13, 6, 10, 12, 14, 15, 21].map(sideOfIndex), [0, 0, 0, 0, 1, 1, 1, 1, -1, -1])
})

test('drone band, action-visible damage and the never-hit boundary on a fixture', () => {
  const res = analyze(fixtureEntries())
  const d = res.drone
  assert.equal(d.units, 2)
  assert.equal(d.band.damage.unitsWithMap, 2)
  assert.equal(d.band.damage.floatOnly, 1)
  assert.equal(d.band.damage.residual, 1, 'a map that does not cover stat.damage is a residual, never a silent zero')
  assert.equal(d.band.damage.maxResidualAbs, 600)
  assert.equal(d.band.injured.unitsWithMap, 1)
  assert.equal(d.band.injured.floatOnly, 1)
  assert.equal(d.band.injured.missingDetail, 1, 'no injured map is missing detail, not a zero-sum gap')
  assert.deepEqual(d.residualUnits.map(x => [x.index, x.phase, x.diff]), [[12, 'damage', 600]])
  assert.equal(d.physical.withStat, 1)
  assert.equal(d.physical.exact, 1, 'physicalDamage equals the sum of the drone\'s own damage-bearing hits')
  assert.equal(d.hitsVsDamageNum.equal, 1)
  assert.equal(d.actions.targets, 6)
  assert.equal(d.actions.targetsWithDamage, 2)
  assert.equal(d.actions.targetsWithoutDamage, 4)
  assert.deepEqual([...d.actions.damagePhases.entries()], [[2, 2]], 'only phase 2 carries damage')
  assert.deepEqual([...d.actions.bySkill.entries()], [[700105, { hits: 2, onHero: 2, onGorilla: 0, onOther: 0, damage: 300 }]])
  assert.equal(d.actions.fields.get('attackBack'), undefined, 'no attackBack on a drone-cast target')
  assert.deepEqual([...d.attackBackByCasterKind.entries()], [['hero', 1]])
  assert.equal(d.asTarget.hits, 1)
  assert.equal(d.asTarget.withDamage, 0, 'a drone is never a damage-bearing target')
  assert.equal(d.asTarget.buffChanges, 1)
  // 744026 is a buff-only skill of the drone that acted; 700105 belongs to the drone that never
  // acted, so that drone's own basic-attack key has no action either.
  // WL-CHIP-DAMAGE-FLIP (item 78): 744026 was ratio 0 under the old off default; the dictionary
  // holds a measured median for it (n=40), so the default arm now books 2.0359 on the same fixture.
  assert.deepEqual([...d.keysWithoutAction.entries()], [
    [744026, { units: 1, reports: new Set(['fixture-1']), total: 400, min: 400, max: 400, keptByEngine: true, ratio: 2.0359 }],
    [700105, { units: 1, reports: new Set(['fixture-1']), total: 400, min: 400, max: 400, keptByEngine: true, ratio: 0.8771 }],
  ])
  assert.deepEqual([...d.injuredKeys.keys()], [714026])
  assert.equal(d.hyp.units, 1)
  assert.equal(d.hyp.sideAbsorb, 0)
  assert.equal(d.hyp.ownGrants, 0)
  assert.equal(d.heroExact.exact, 3, 'a hero\'s stat.damage equals its own action damage; the drone\'s hits are not in it')
  assert.equal(d.engine.damageSkills.get(700105).kept, 2, 'the engine keeps the damage skill of both drones')
  assert.equal(d.chip.mapKeys, 4)
  assert.equal(d.chip.mapKeysCarried, 4, 'every map key is a skill the drone itself carries')
  assert.equal(d.chip.unitsWithChips, 0)
  assert.deepEqual(d.actions.negativeHits, [])
  assert.equal(res.evidence.agrees, true, 'the residual expanded here is the one report-evidence reports')
})

test('settlement keeps a negative degrade, a missing value and the adjusted boundary', () => {
  const s = analyze(fixtureEntries()).settlement
  assert.equal(s.sides, 2)
  assert.equal(s.rows, 2)
  assert.deepEqual([...s.degrade.entries()], [[-6, 1]], 'the signed adjustment is kept as sent')
  assert.equal(s.rowMissing.get('dead'), 1)
  assert.equal(s.rowMissing.get('degrade'), 1)
  assert.equal(s.engine.entry, 2)
  assert.deepEqual([...s.engine.issues.entries()], [])
  assert.equal(s.engine.adjusted.get(true), 2, 'a signed degrade and a woundedToRemainDetail both mark the side adjusted')
  assert.equal(s.engine.adjusted.get(false), undefined)
  assert.equal(s.engine.states.get('survive:observed'), 1)
  assert.equal(s.engine.states.get('survive:unknown'), 1, 'an adjusted side without soldierCount stays unknown, never zero')
  assert.equal(s.engine.surviveIdentity, 1)
  assert.equal(s.engine.surviveUnknownAllLost, 1)
  assert.equal(s.engine.partition.complete, 1)
  assert.equal(s.engine.partition.completeEq, 1)
  assert.equal(s.engine.partition.incomplete, 1)
  assert.equal(s.engine.partition.incompleteZero, 1)
  assert.equal(s.engine.deadRateVsBreakdown.eq, 1)
})

// ---- raw root walk: hand-built bytes, so the length-prefix handling is pinned ----

function varint(value) {
  let v = BigInt(value)
  if (v < 0n) v = BigInt.asUintN(64, v)
  const out = []
  do {
    let b = Number(v & 127n)
    v >>= 7n
    if (v > 0n) b |= 0x80
    out.push(b)
  } while (v > 0n)
  return out
}
const tag = (field, wire) => varint(field * 8 + wire)
const len = bytes => [...varint(bytes.length), ...bytes]
const vint = (field, value) => [...tag(field, 0), ...varint(value)]
const f64 = (field, value) => {
  const b = Buffer.alloc(8)
  b.writeDoubleLE(value, 0)
  return [...tag(field, 1), ...b]
}
const row = (field, fields) => [...tag(field, 2), ...len(fields.flatMap(([f, v]) => vint(f, v)))]
const msg = (field, bytes) => [...tag(field, 2), ...len(bytes)]

function fixtureBytes() {
  const player0 = [
    ...row(1, [[1, 1], [2, 2]]),                       // an unknown nested message, skipped by length
    ...row(7, [[1, 3014], [2, 500], [3, 300], [4, 100], [5, 100], [6, 1000], [7, -6]]),
    ...vint(14, 1000),
    ...vint(15, 506),
    ...f64(17, 0.2),
    ...row(22, [[1, 3014], [2, 6]]),
    ...row(27, [[1, 3014], [2, 2]]),
  ]
  const player1 = [...row(7, [[1, 3014], [6, 800]])]
  return new Uint8Array([
    ...vint(1, 12345), ...vint(2, 8), ...vint(5, 1), ...vint(13, 7), ...vint(17, 1), ...vint(20, 8),
    ...msg(4, vint(1, 9)),
    ...msg(6, player0), ...msg(6, player1),
    ...row(33, [[1, 3014], [5, 2]]),
  ])
}

function fixtureProjection() {
  return {
    id: '12345', version: 8, type: 8, fightResult: 1, units: [], actions: [],
    sides: [
      { lostDetail: [{ soldierId: 3014, total: 1000, lost: 500, injured: 300, wounded: 100, dead: 100, degrade: -6 }] },
      { lostDetail: [{ soldierId: 3014, total: 800 }] },
    ],
  }
}

test('the raw root walk reads only the unprojected root fields and is validated against read()', () => {
  const bytes = fixtureBytes()
  const view = rootOf({ report: fixtureProjection(), bytes })
  assert.equal(view.validated, true)
  assert.equal(view.root.uuid, '12345')
  assert.equal(view.root.winKillSoldier, '7')
  assert.equal(view.root.overTime, '1')
  assert.deepEqual(view.root.ricochetDetail, [{ soldierId: 3014, dead: 2 }])
  assert.equal(view.root.winKillSoldierDetail, undefined)
  assert.equal(view.players[0].soldierCount, 506)
  assert.equal(view.players[0].soldierCountBeforeStart, 1000)
  assert.deepEqual(view.players[0].woundedToRemainDetail, [{ soldierId: 3014, count: 6 }])
  assert.deepEqual(view.players[0].seasonPvpDeadReduce, [{ soldierId: 3014, count: 2 }])
  assert.deepEqual(view.players[1].soldierLost, [{ soldierId: 3014, total: 800 }])

  const wrong = fixtureProjection()
  wrong.id = '999'
  assert.equal(rootOf({ report: wrong, bytes }).validated, false, 'a walk that disagrees with read() is not used')
  assert.equal(rootOf({ report: fixtureProjection(), bytes: bytes.slice(0, 12) }).validated, false, 'truncated bytes are not used')
  assert.equal(rootOf({ report: fixtureProjection(), bytes: null }), null)
})

test('an entry without bytes still analyses; the root section then counts it as unvalidated', () => {
  const res = analyze(fixtureEntries())
  assert.equal(res.root.validated, 0)
  assert.equal(res.root.unvalidated, 1)
  assert.equal(res.settlement.ricochet.reports, 0)
})

test('format is deterministic, carries every conclusion bucket and no machine-specific string', () => {
  const entries = fixtureEntries()
  const a = format(analyze(entries))
  const b = format(analyze(entries.slice()))
  assert.equal(a, b)
  const res = analyze(entries)
  assert.ok(res.conclusions.length > 0)
  for (const c of res.conclusions) assert.ok(['A', 'B', 'C'].includes(c.tag), `unexpected tag ${c.tag}`)
  for (const tag of ['A', 'B', 'C']) assert.match(a, new RegExp(`^\\[${tag}\\] \\d+$`, 'm'))
  const counts = a.match(/^counts: A (\d+) B (\d+) C (\d+)$/m)
  assert.ok(counts, 'the three bucket counts are printed')
  assert.equal(Number(counts[1]) + Number(counts[2]) + Number(counts[3]), res.conclusions.length)
  assert.ok(!a.includes(homedir()))
  assert.ok(!/\/(Users|home)\//.test(a))
})

test('the command line skips with exit 0 without a list and fails on a list it cannot read', () => {
  const dir = mkdtempSync(join(tmpdir(), 'wl006-cli-'))
  try {
    const env = { ...process.env }
    delete env.WARLOG_DRONE_LIST
    const skip = spawnSync(process.execPath, [SCRIPT], { encoding: 'utf8', env })
    assert.equal(skip.status, 0)
    assert.match(skip.stdout, /^skipped: no corpus list/)
    const bad = join(dir, 'absent.txt')
    const fail = spawnSync(process.execPath, [SCRIPT, bad], { encoding: 'utf8', env })
    assert.equal(fail.status, 1, 'a list that is set but unreadable must fail')
    assert.match(fail.stderr, /cannot read the corpus: ENOENT/)
    assert.ok(!fail.stderr.includes(dir) && !fail.stdout.includes(dir), 'the failure message repeats no path')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('run() reports the skip reason instead of throwing when no list is given', () => {
  withEnv(undefined, () => {
    const out = run(undefined)
    assert.equal(out.skipped, true)
    assert.match(out.text, /^skipped: /)
  })
})

// ---------- corpus-dependent tests: skip only when no list is provided ----------

corpusTest('corpus: 148 listed, 147 decoded, one unsupported replay skipped, root walk validated', () => {
  assert.equal(corpus.listed, 148)
  assert.equal(corpus.entries.length, 147)
  assert.equal(corpus.skipped.length, 1)
  const res = result()
  assert.equal(res.corpus.decoded, 147)
  assert.equal(res.corpus.distinctIds, 147)
  assert.equal(res.root.validated, 147)
  assert.equal(res.root.unvalidated, 0)
})

corpusTest('corpus: the residual expanded here is the one report-evidence reports', () => {
  assert.equal(result().evidence.agrees, true)
  assert.deepEqual(result().evidence.diffs, [])
})

corpusTest('corpus: drone band, action-visible damage and hit counts', () => {
  const d = result().drone
  assert.equal(d.units, 292)
  assert.equal(d.bothMaps, 281)
  assert.equal(d.band.damage.unitsWithMap, 282)
  assert.equal(d.band.damage.floatOnly, 282)
  assert.equal(d.band.damage.residual, 0, 'no drone has an unmapped residual above the detect floor')
  assert.equal(d.band.damage.missingDetail, 10)
  assert.equal(d.band.injured.unitsWithMap, 290)
  assert.equal(d.band.injured.floatOnly, 290)
  assert.equal(d.band.injured.residual, 0)
  assert.equal(d.band.injured.missingDetail, 2)
  assert.deepEqual(d.residualUnits, [])
  assert.equal(d.physical.withStat, 282)
  assert.equal(d.physical.exact, 265)
  assert.equal(d.physical.mismatch.length, 17)
  assert.equal(d.hitsVsDamageNum.equal, 282)
  assert.equal(d.hitsVsDamageNum.withDamageNum, 282)
  assert.equal(d.actions.targetsWithDamage, 4085)
  assert.deepEqual([...d.actions.damagePhases.entries()], [[2, 4085]])
  assert.deepEqual([...d.actions.bySkill.keys()], [700105, 700106, 700107])
  assert.equal(d.actions.fields.get('attackBack'), undefined)
  assert.equal(d.asTarget.withDamage, 0)
  assert.equal(d.actions.critHits, 3)
})

corpusTest('corpus: chip mapping against the RE candidate ranges', () => {
  const chip = result().drone.chip
  assert.equal(chip.unitsWithChips, 290)
  assert.equal(chip.perUnit.get(4), 290)
  assert.equal(chip.perUnit.get(0), 2)
  assert.equal(chip.mapKeys, 2254)
  assert.equal(chip.mapKeysCarried, 2254, 'no map key names a skill the drone does not carry')
  assert.equal(chip.byCfg.get(1502).units, 109)
  assert.equal(chip.byCfg.get(1502).inRange, 109)
  assert.equal(chip.byCfg.get(2502).inRange, 103)
  assert.equal(chip.byCfg.get(3502).inRange, 102)
  assert.equal(chip.byCfg.get(4502).inRange, 109)
  assert.equal(chip.byCfg.get(1502).carriedMainStar, 107)
  assert.equal(chip.unitsWithoutTableRow.size, 181, 'cfgIds without a table row are counted, never guessed')
})

corpusTest('corpus: every damage-bearing drone skill is kept by the engine with a ratio', () => {
  const d = result().drone
  for (const id of [700105, 700106, 700107]) assert.ok(d.engine.damageSkills.get(id).ratio > 0, `${id} carries a ratio`)
  assert.equal(d.engine.damageSkills.get(700105).kept, 277)
  assert.equal(d.engine.damageSkills.get(700106).kept, 8)
  assert.equal(d.engine.damageSkills.get(700107).kept, 7)
  // Every map key without a damage action is a buff/shield-only skill (ratio 0), dropped (ratio null),
  // or — since WL-CHIP-DAMAGE-FLIP (item 78) — a chip-family id the dictionary fills: a measured chip
  // can buff without ever showing a damage action, so its booked median is allowed here and nothing else is.
  for (const [key, cell] of d.keysWithoutAction) assert.equal(
    cell.ratio === 0 || cell.ratio === null || (/^7[1-4]4\d{3}$/.test(String(key)) && cell.ratio > 0), true,
    `${key} is neither dropped, zero, nor a filled chip ratio`)
})

corpusTest('corpus: settlement against src/soldier-settlement.js', () => {
  const s = result().settlement
  const e = s.engine
  assert.equal(s.sides, 294)
  assert.equal(s.rows, 296)
  assert.equal(s.engine.entry, 294)
  assert.deepEqual([...e.issues.entries()], [['survivors', 1]])
  assert.deepEqual([...s.degrade.entries()].sort((a, b) => a[0] - b[0]), [[-6, 24], [-5, 3], [-4, 1], [-3, 1]], 'negative adjustments are kept, never clamped')
  assert.equal(s.degradeRows.length, 29)
  assert.equal(s.degradeSides, 28)
  assert.equal(e.partition.complete, 195)
  assert.equal(e.partition.completeEq, 195)
  assert.equal(e.partition.incomplete, 99)
  assert.equal(e.partition.incompleteZero, 99)
  assert.equal(e.observedN.survive, 148)
  assert.equal(e.surviveIdentity, 147)
  assert.equal(e.surviveDerived, 117)
  assert.equal(e.surviveUnknown, 28)
  assert.equal(e.deadRateVsBreakdown.eq, 200)
  assert.equal(e.deadRateVsBreakdown.n, 200)
  assert.equal(s.remain.sides, 5)
  assert.equal(s.season.sides, 0)
  assert.equal(s.ricochet.reports, 2)
  assert.equal(s.ricochet.fixedByRicochet, 2)
  assert.equal(s.ricochet.stillFails, 0)
})

corpusTest('corpus: the engine projection carries no post-battle drone statistic', () => {
  let drones = 0
  for (const { report } of corpus.entries) {
    for (const j of [0, 1]) {
      const p = toPlayer(report, j)
      if (p.droneUnit) {
        drones++
        // chips is a pre-battle input (the chip loadout the drone wears), so it belongs to the same side of
        // the line as attack/level/skills; the post-battle statistic this test forbids is hero.stat, checked below.
        assert.deepEqual(Object.keys(p.droneUnit).sort(), ['attack', 'chips', 'id', 'level', 'skills'])
      }
      for (const hero of p.heroes) assert.equal(hero.stat, undefined)
    }
  }
  assert.equal(drones, 292)
})

corpusTest('corpus: two command-line runs are byte-identical and carry no machine-specific string', () => {
  const env = { ...process.env, WARLOG_DRONE_LIST: LIST }
  const a = spawnSync(process.execPath, [SCRIPT], { encoding: 'utf8', env, maxBuffer: 64 * 1024 * 1024 })
  const b = spawnSync(process.execPath, [SCRIPT], { encoding: 'utf8', env, maxBuffer: 64 * 1024 * 1024 })
  assert.equal(a.status, 0)
  assert.equal(b.status, 0)
  assert.equal(a.stdout, b.stdout)
  assert.equal(a.stdout, run(LIST).text, 'the command line prints exactly what run() formats')
  assert.ok(!a.stdout.includes(homedir()))
  assert.ok(!/\/(Users|home)\//.test(a.stdout))
  assert.ok(!a.stdout.includes(process.env.USER || '\u0000'))
  assert.match(a.stdout, /^counts: A \d+ B \d+ C \d+$/m)
})
