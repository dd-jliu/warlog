import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const cli = fileURLToPath(new URL('../scripts/gold17-runtime-audit.mjs', import.meta.url))
const run = () => JSON.parse(execFileSync(process.execPath, [cli], { cwd: tmpdir(), encoding: 'utf8' }))
const report = run()

test('audit CLI measures the pinned inventory without regenerating the planning manifest', () => {
  const raw = readFileSync(new URL('../docs/v41-alpha17/skill-gaps.json', import.meta.url))
  const manifest = JSON.parse(raw)
  assert.equal(report.source.manifestSha256, createHash('sha256').update(raw).digest('hex'))
  assert.equal(report.source.manifestEngineCommit, manifest.scope.engineCommit)
  assert.equal(report.source.frozenDefinitionSha256, manifest.definitionSha256)
  assert.equal(report.node, process.version)
  assert.equal(report.probe.synthetic, true)
  assert.equal(report.probe.realReportCount, 0)
  assert.equal(report.probe.overrides.seed, 777)
  assert.deepEqual(report.inventory, { definitions: 718, families: 168, heroes: 17 })
  assert.deepEqual(Object.fromEntries(Object.entries(report.native).map(([k,v]) => [k, v.definitions])),
    { modeled: 69, inertTimer: 13, writesWithoutReader: 5, unscheduled: 631 })
  assert.equal(Object.values(report.native).reduce((s,c) => s+c.definitions, 0), report.inventory.definitions)
})

test('runtime-only candidates are distinct owner/IDs, with observed casts in Alpha and none in V4', () => {
  const { cases, runtime } = report
  const byKind = k => cases.filter(c => c.kind === k)
  const ids = xs => xs.map(c => c.skillId).sort((a,b) => a-b)
  const basicIds = [[501000,5],[501300,4],[502000,5],[502100,4],[502200,5],[502240,5],[502600,5],[502700,5]]
    .flatMap(([base,count]) => Array.from({length:count}, (_,i) => base+i))
  assert.deepEqual(ids(byKind('projectedBasic')), basicIds)
  assert.deepEqual(ids(byKind('projectedFrontDefense')), [500710,500711,500712])
  assert.deepEqual(ids(byKind('projectedTeamAttack')), [500810,500811,500812,500813,500814])
  assert.deepEqual(ids(byKind('projectedSelfMitigation')), [502610,502611,502612,502613,502614])
  for (const c of cases) {
    for (const trial of c.kind === 'projectedBasic' ? [c.oneOpponent,c.fiveOpponents] : [c.supportFixture]) {
      assert.equal(trial.v4.casts, 0, c.skillId)
      assert.ok(trial.alpha.casts > 0, c.skillId)
      if (c.supportFixture) assert.equal(trial.alpha.positiveDamageHitRows, 0)
    }
  }
  assert.equal(new Set(cases.map(c => c.hero+':'+c.skillId)).size, 51)
  assert.equal(runtime.observedAlphaOnly.definitions, cases.length)
  assert.equal(runtime.basicAlphaOnlyBothRosters, 38)
  assert.equal(runtime.supportAlphaOnly, 13)
  assert.deepEqual(runtime.nativeModeledOrObservedExtra, { definitions: 120, families: 65, heroes: 17 })
  assert.equal(runtime.nativeTimerOrObservedExtra.definitions, 138)
})

test('one target versus five: four McGregor skills cast without positive damage on the thin roster', () => {
  const basics = report.cases.filter(c => c.kind === 'projectedBasic')
  assert.deepEqual(basics.filter(c => c.oneOpponent.alpha.positiveDamageHitRows === 0).map(c => c.skillId),
    [501300,501301,501302,501303])
  assert.ok(basics.every(c => c.fiveOpponents.alpha.positiveDamageHitRows > 0))
  assert.equal(report.runtime.basicsWithPositiveDamageOneOpponent, 34)
  assert.equal(report.runtime.basicsWithPositiveDamageFiveOpponents, 38)
  assert.deepEqual(run().cases, report.cases)
})
