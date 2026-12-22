// Local, deterministic reachability audit. No network, stored reports, or fitted database model.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { heroSkills } from '../src/dict/heroskills.js'
import { builtinModel4, loadoutOf } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { v41BasicStarCandidates } from '../src/sim41-basic-star-rules.js'
import { isBuffEffect } from '../src/buffmodel.js'
import { CRIT_CHANCE_TAKEN, CRIT_DAMAGE_TAKEN } from '../src/critmodel.js'
import { read } from '../src/read.js'
import { toPlayer } from '../src/players.js'
import { make, carry, speed, float, scalar } from './fixtures/gold17-support-opening.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const options = Object.freeze({ cap: 19, buffs: 1, seed: 777, spread: 0, counter: 0, defScale: 0, scale: 0 })
const key = (owner, id) => owner + ':' + id
const unique = xs => new Set(xs).size
const tally = rows => ({
  definitions: rows.length, families: unique(rows.map(r => key(r.hero, r.group))), heroes: unique(rows.map(r => r.hero)),
})

// Same *structural* criterion as alpha17-skill-gap-manifest.mjs. Probe the
// current compiler instead of assigning the frozen manifest's payload label.
function classify(hero, skillId) {
  const skill = loadoutOf({ id: hero, skills: [{ skillId, skillLv: 1, slot: 1 }] }).find(s => s.id === skillId)
  if (!skill) return 'unscheduled'
  const readEffect = id => isBuffEffect(id) || id === CRIT_CHANCE_TAKEN || id === CRIT_DAMAGE_TAKEN
  if ((skill.ratio > 0 && skill.enemyCount > 0) || skill.shield ||
      skill.buffs.some(b => [...b.effects.keys()].some(readEffect))) return 'modeled'
  return skill.buffs.length ? 'writesWithoutReader' : 'inertTimer'
}
function traceCase(hero, skillId, pair, openedReports) {
  const model = { ...builtinModel4, ...options }
  function probe(engineVersion) {
    const result = simulate4WithEngine(...pair, model, 1, { trace: true, engineVersion, openedReports })
    const events = result.trace.filter(e => e.side === 0 && e.heroId === hero && e.skillId === skillId)
    return { casts: events.length, positiveDamageHitRows: events.flatMap(e => e.hits ?? []).filter(h => h.damage > 0).length }
  }
  return { v4: probe('v4'), alpha: probe('v4.1') }
}
const heroUnit = (id, skills = [], fields = {}) => ({
  id, hp: 1e9, soldiers: 100, gear: [], effects: [{ effectId: 50015, value: 10000 }], skills, ...fields,
})
const alphaOnly = trial => trial.alpha.casts > 0 && trial.v4.casts === 0
function runtimeCases() {
  const cases = v41BasicStarCandidates().map(c => {
    const s = heroSkills[c.heroId].skills.find(s => s.id === c.skillId)
    const source = heroUnit(c.heroId, [{ skillId: c.skillId, skillLv: 1, slot: 1 }],
      { star: s.nr, weapon: c.native ? 0 : c.weaponLevels[0] })
    const against = ids => traceCase(c.heroId, c.skillId,
      [{ heroes: [source] }, { heroes: ids.map(id => heroUnit(id)) }])
    return { kind: 'projectedBasic', hero: c.heroId, skillId: c.skillId,
      carry: { level: 1, slot: 1, rawRank: source.star ?? null, weaponLevel: source.weapon, donorSkillId: c.donorSkillId },
      oneOpponent: against([50001]), fiveOpponents: against([50001,50002,50003,50004,50005]) }
  })
  // These are partial support paths, not attacks. Preserve typed original
  // fields required by the public entry; never load player data into the probe.
  for (const [star, level] of [1,1,5,10,20].entries()) {
    const skillId = 502610 + star
    const original = read(make({ rank: star * 5 + 1, carries: carry(skillId, level), williamsRank: 11 }), { openingWire: true })
    const pair = original.sides.map((_, side) => toPlayer(original, side))
    const sample = (hero, id) => traceCase(hero, id, pair, [original, original])
    cases.push({ kind: 'projectedSelfMitigation', hero: 50026, skillId,
      carry: { level, slot: 2, rawRank: star * 5 + 1, weaponLevel: 0 }, supportFixture: sample(50026, skillId) })
    if (!star) cases.push({ kind: 'projectedFrontDefense', hero: 50007, skillId: 500712,
      carry: { level: 5, slot: 2, rawRank: 11, weaponLevel: 0 }, supportFixture: sample(50007, 500712) })
  }
  for (const [star, id] of [500710,500711].entries()) {
    const rank=star*5+1
    const original=read(make({heroId:50007,j:2,rank,carries:carry(id,1),effect:speed(float(2,0),75750)}),{openingWire:true})
    const pair=original.sides.map((_,side)=>toPlayer(original,side))
    cases.push({kind:'projectedFrontDefense',hero:50007,skillId:id,
      carry:{level:1,slot:2,rawRank:rank,weaponLevel:0},
      supportFixture:traceCase(50007,id,pair,[original,original])})
  }
  for (const [star, id] of [500810,500811,500812,500813,500814].entries()) {
    const rank=star*5+1, unitIds=[50006,50009,50022,50021,50014,50010,50016,50017,50014,50012]
    const original=read(make({heroId:50008,j:2,unitIds,rank,carries:carry(id,1),
      fields:scalar(2,150),effect:speed(float(2,0),75750)}),{openingWire:true})
    const pair=original.sides.map((_,side)=>toPlayer(original,side))
    cases.push({kind:'projectedTeamAttack',hero:50008,skillId:id,
      carry:{level:1,slot:2,rawRank:rank,weaponLevel:0},
      supportFixture:traceCase(50008,id,pair,[original,original])})
  }
  return cases.sort((a,b) => a.hero - b.hero || a.skillId - b.skillId)
}
function repositoryRevision() {
  // Archives still run: null is preferable to reporting a containing repository's HEAD.
  const git = (...args) => execFileSync('git', ['--no-optional-locks', ...args], { cwd: root, encoding: 'utf8', stdio: ['ignore','pipe','ignore'] }).trim()
  try {
    if (resolve(git('rev-parse','--show-toplevel')) !== resolve(root)) return null
    return { head: git('rev-parse','HEAD'), trackedChanges: !!git('status','--porcelain','--untracked-files=no') }
  } catch { return null }
}
export function runAudit() {
  const bytes = readFileSync(resolve(root, 'docs/v41-alpha17/skill-gaps.json'))
  const manifest = JSON.parse(bytes)
  const rows = manifest.scope.roster.flatMap(hero => heroSkills[hero].skills.map(s => ({
    hero, group: s.g ?? s.id, skillId: s.id, native: classify(hero, s.id),
  })))
  const all = new Set(rows.map(r => key(r.hero, r.skillId)))
  assert.equal(all.size, rows.length, 'duplicate native owner/skill')
  const cases = runtimeCases()
  assert.equal(unique(cases.map(r => key(r.hero, r.skillId))), cases.length, 'duplicate runtime case')
  assert.ok(cases.every(c => all.has(key(c.hero, c.skillId))), 'out-of-roster runtime case')
  const basics = cases.filter(c => c.kind === 'projectedBasic')
  const support = cases.filter(c => c.supportFixture)
  // Count each owner/ID once. A positive hit is NOT required to see a cast.
  const extra = new Set(cases.filter(c => c.supportFixture ? alphaOnly(c.supportFixture) :
    alphaOnly(c.oneOpponent) && alphaOnly(c.fiveOpponents)).map(c => key(c.hero, c.skillId)))
  const withExtra = r => extra.has(key(r.hero, r.skillId))
  return {
    schema: 'warlog/gold17-runtime-audit-v1', node: process.version, repository: repositoryRevision(),
    source: { frozenVersion: manifest.scope.sourceVersion, frozenDefinitionSha256: manifest.definitionSha256, manifestEngineCommit: manifest.scope.engineCommit,
      manifestSha256: sha(bytes), currentHeroSkillsJsSha256: sha(readFileSync(resolve(root,'src/dict/heroskills.js'))) },
    probe: { model: 'builtinModel4', overrides: options, engines: ['v4','v4.1'], battlesPerEnginePerCase: 1,
      trace: true, synthetic: true, realReportCount: 0 },
    inventory: tally(rows), native: Object.fromEntries(['modeled','inertTimer','writesWithoutReader','unscheduled']
      .map(cls => [cls, tally(rows.filter(r => r.native === cls))])),
    runtime: { observedAlphaOnly: tally(rows.filter(withExtra)),
      basicAlphaOnlyBothRosters: basics.filter(c => alphaOnly(c.oneOpponent) && alphaOnly(c.fiveOpponents)).length,
      supportAlphaOnly: support.filter(c => alphaOnly(c.supportFixture)).length,
      basicsWithPositiveDamageOneOpponent: basics.filter(c => c.oneOpponent.alpha.positiveDamageHitRows > 0).length,
      basicsWithPositiveDamageFiveOpponents: basics.filter(c => c.fiveOpponents.alpha.positiveDamageHitRows > 0).length,
      nativeModeledOrObservedExtra: tally(rows.filter(r => r.native === 'modeled' || withExtra(r))),
      nativeTimerOrObservedExtra: tally(rows.filter(r => r.native !== 'unscheduled' || withExtra(r))) },
    cases,
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(runAudit(), null, 2))
}
