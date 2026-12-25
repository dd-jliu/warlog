// Read-only diagnosis. It opens no battle report, never queries a pool, and
// serializes only native events from fixed synthetic prefixes. The two
// anonymized observations below are already exposed aggregate evidence.
import { pathToFileURL } from 'node:url'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4WithEngine, simulate4AsyncWithEngine } from '../src/sim41.js'
import { skillOf } from '../src/skillmodel.js'
import { skillLevels } from '../src/dict/skilllevels.js'
import { counterOf } from '../src/sim.js'

const HERO = 50009, NORMAL = 500945, BARRAGE = 500955, TIMER = 500960
const START_MS = 9090, CUTOFF_MS = 12300
const TANK = [50006, HERO, 50007, 50021, 50008]
const AIR = [50021, 50019, 50018, 50017, 50027]

export const openingWitnesses = Object.freeze([
  Object.freeze({ scope:'ordinary-A', casterSide:0, casterSlot:2, skillLevel:40,
    exclusiveWeaponLevel:null, effect:5009550, castAt:START_MS, declaredTargets:1,
    positiveUnmarkedSingleTargetRows:16, distinctRealizedRecipients:6, offDeclaredEntries:12,
    offDeclaredRepeatedEntries:7, firstAt:10268, lastAt:11534, exactHundredMsGaps:2,
    recordedGrossApprox:4697000 }),
  Object.freeze({ scope:'ordinary-B', casterSide:1, casterSlot:1, skillLevel:null,
    exclusiveWeaponLevel:null, effect:5009550, castAt:START_MS, declaredTargets:1,
    positiveUnmarkedSingleTargetRows:20, distinctRealizedRecipients:5, offDeclaredEntries:16,
    offDeclaredRepeatedEntries:12, firstAt:10234, lastAt:12257, exactHundredMsGaps:1,
    recordedGrossApprox:null })
])

export function learnedReceipt() {
  const skill = id => {
    const row = skillOf(id)
    return row == null ? null : {
      heroes:row.heroes, declarations:row.casts, casterRecords:row.casters,
      damagingDeclarations:row.castsWithDamage, positiveTargetEntries:row.hits,
      truthyCritFlagEntries:row.critHits, declaredTargetCounts:row.enemyTargets,
      firstMs:row.firstCastMs, repeatMs:row.intervalMs, perEntryOverAttack:row.damageOverAttack,
      levelFit:skillLevels[id] ?? null
    }
  }
  return {
    normal:skill(NORMAL), barrage:skill(BARRAGE), timer:skill(TIMER),
    unlearnedSiblings:[500905,500915,500925,500930,500944,500954,500970].filter(id=>skill(id)===null),
    rawCounterAtBuiltin:{tankToAir:counterOf('tank','air',builtinModel4), airToTank:counterOf('air','tank',builtinModel4)}
  }
}

function syntheticInput({ side = 0, slot = 2, level = 40, weapon = 30, gorilla = false, includeTimer = true, seed = 1397 } = {}) {
  const tank = TANK.slice()
  ;[tank[slot-1], tank[1]] = [tank[1], tank[slot-1]]
  const hero = id => ({ id, star:26, level:150, hp:100000000, soldiers:500, gear:[], skills:[],
    effects:[{effectId:50015,value:100000},{effectId:50011,value:0},{effectId:50017,value:30000}] })
  const attacker = { power:63360000, heroes:tank.map(hero) }
  const defender = { power:53830000, heroes:AIR.map(hero) }
  const kim = attacker.heroes[slot - 1]
  kim.weapon = weapon
  kim.skills = [{skillId:NORMAL,skillLv:level,slot:1}, {skillId:BARRAGE,skillLv:level,slot:2},
    ...(includeTimer ? [{skillId:TIMER,skillLv:1,slot:6}] : [])]
  if (gorilla) defender.gorilla = { id:80000, hp:100000000, soldiers:500 }
  const model = { ...builtinModel4, seed, cap:CUTOFF_MS/1000, spread:0, buffs:0, shields:0, scale:0 }
  return { pair:side===0?[attacker,defender]:[defender,attacker], model, side, slot }
}

function openingReceipt(input, simulated) {
  const { side,slot,pair } = input
  const lines = lineUp4(pair[side])[slot-1].skills
  const schedule = id => {
    const f = lines.find(s=>s.id===id)
    return f && {firstMs:f.at,repeatMs:f.every,enemyCount:f.enemyCount,ratio:f.ratio,
      buffs:f.buffs.length,shield:f.shield!==null}
  }
  const event = id => simulated.trace.filter(x=>x.side===side&&x.slot===slot&&x.heroId===HERO&&x.skillId===id)
    .map(x=>({timeMs:x.t, positive:x.hits.filter(h=>h.damage>0)
      .map(h=>({recipientSlot:h.slot,gross:h.damage,critical:h.crit,absorbed:h.absorbed}))}))
  return {
    engine:simulated.engineExperiment?.effective??'v4', casterSide:side, casterSlot:slot,
    fixedOpeningAttack:100000, cutoffMs:CUTOFF_MS,
    schedule:{ normal:schedule(NORMAL), barrage:schedule(BARRAGE), timer:schedule(TIMER) },
    barrage:event(BARRAGE), normal:event(NORMAL), timer:event(TIMER)
  }
}

export function nativeOpening(options = {}) {
  const input = syntheticInput(options)
  const simulated = simulate4WithEngine(...input.pair,input.model,1,{engineVersion:options.engine??'v4.1',trace:true})
  return openingReceipt(input,simulated)
}
export async function nativeOpeningAsync(options = {}) {
  const input = syntheticInput(options)
  const simulated = await simulate4AsyncWithEngine(...input.pair,input.model,1,
    {engineVersion:options.engine??'v4.1',trace:true},{pause:async()=>{}})
  return openingReceipt(input,simulated)
}

/** A comparison of observable packet cardinality, not a simulator input. */
export function compareOpening(receipt, witness) {
  if (receipt.casterSide!==witness.casterSide || receipt.casterSlot!==witness.casterSlot ||
      witness.effect!==5009550 || !receipt.barrage.some(e=>e.timeMs===witness.castAt))
    throw new Error('Opening comparison requires the exact source actor, effect and release clock')
  const count = test => receipt.barrage.filter(e=>test(e.timeMs)).reduce((n,e)=>n+e.positive.length,0)
  return {
    scope:witness.scope, commonReleaseMs:witness.castAt,
    observedPositiveArrivalIntervalMs:[witness.firstAt,witness.lastAt],
    nativePositivePacketsAtRelease:count(t=>t===witness.castAt),
    nativePositivePacketsInObservedInterval:count(t=>witness.firstAt<=t&&t<=witness.lastAt),
    observedPositivePacketsAtRelease:0,
    observedPositivePacketsInObservedInterval:witness.positiveUnmarkedSingleTargetRows,
    observedDistinctRecipients:witness.distinctRealizedRecipients
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const cohorts = openingWitnesses.map(w => {
    const input = {side:w.casterSide,slot:w.casterSlot,gorilla:true}
    const receipts = ['v4','v4.1'].map(engine=>nativeOpening({...input,engine}))
    return {observed:w, synthetic:receipts.map(r=>({engine:r.engine,tactic:r.barrage,
      schedule:r.schedule,comparison:compareOpening(r,w)}))}
  })
  console.log(JSON.stringify({learned:learnedReceipt(),cohorts},null,2))
}
