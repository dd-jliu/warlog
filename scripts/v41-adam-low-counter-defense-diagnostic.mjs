// Offline source contract, deliberately not imported by the public simulator.
// A numeric source marker is neither an already-scheduled cast nor a counterattack.
import { heroSkills } from '../src/dict/heroskills.js'
import { skillOf } from '../src/skillmodel.js'
import { TAKEN_STATE_EXPONENT, stateScale, takenModifier } from '../src/buffmodel.js'

const HERO=50022, GROUP=502210, STAT=76050
// Independently validated against pinned lw_hero_skill/lw_hero_skill_effect_pvp/lw_buff
// by audit-v41-adam-low-counter-defense-source.py. 3-star is the older WL334 control.
const ranks=[[1,1,25,5000,700],[6,1,40,6000,700],[11,5,55,6000,850],
 [16,10,70,7000,850],[21,20,85,7000,850]]
const legal=(n,lo,hi)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)

// Nominal data, not evidence that a selected report actor meets the conditions.
export function describeAdamLowCounterDefense(selection){
 if(!record(selection))return null
 const {heroId,rank,heroLevel,weapon,awakening,slot,skillId,skillLevel}=selection
 if(!Number.isSafeInteger(skillId))return null
 const tier=skillId-GROUP, spec=ranks[tier]
 if(heroId!==HERO||weapon!==0||awakening!==0||slot!==2||!legal(tier,0,4)||!spec||
    !legal(rank,spec[0],spec[0]+4)||!legal(heroLevel,5,Number.MAX_SAFE_INTEGER)||!legal(skillLevel,1,spec[1]))return null
 const [floor,cap,base,ms,counter]=spec, markerId=skillId+10
 const rows=heroSkills[HERO].skills,d=rows.find(row=>row.id===skillId),passive=rows.find(row=>row.id===markerId)
 const compact=tier===4?[`${skillId}|${markerId}|${skillId}|${markerId}`,'7|7|1|1','2|2|1|1','0|2|0|0']:
   [`${skillId}|${markerId}`,'1|1','1|1','0|2']
 if(d?.g!==GROUP||(d.s??0)!==tier||d.nr!==floor||d.ml!==cap||d.at!==2||d.cd!==10000||d.iv!==10000||
    compact.some((v,i)=>v!==[d.bf,d.pc,d.pn,d.tc][i])||d.dp?.[0]?.[0]!==ms/1000||d.dp[0][1]!==.06||
    passive?.g!==502220||(passive.s??0)!==tier||passive.nr!==floor||passive.ml!==cap||passive.at!==3||passive.tt!==3||
    passive.pp?.length!==1||passive.pp[0].length!==3||passive.pp[0][0]!==STAT||passive.pp[0][1]!==base/1000||
    passive.pp[0][2]!==.001||skillOf(skillId)||skillOf(markerId))return null
 const clauses=tier===4?[
  {id:skillId+20,type:8,targetType:4,position:7,count:3,troopFilter:0},
  {id:markerId,type:1,targetType:4,position:7,count:3,troopFilter:2},
  {id:skillId,type:8,targetType:4,position:1,count:1,troopFilter:0},
  {id:markerId,type:1,targetType:4,position:1,count:1,troopFilter:0}
 ]:[{id:skillId,type:8,targetType:4,position:1,count:1,troopFilter:0},
  {id:markerId,type:1,targetType:4,position:1,count:1,troopFilter:2}]
 return {heroId,skillId,skillLevel,markerId,rankTier:tier,firstMs:10000,repeatMs:10000,
  nominalStatId:STAT,baseBps:base*10,perLevelBps:10,nominalBps:(base+skillLevel)*10,
  durationMs:ms+60*skillLevel,clauses,
  sourceCounterTuple:[counter/1000,1000],
  evidence:'source-table-descriptor',sourceVersion:'1.0.328',reportVerified:false,
  gameplayScheduled:false,startingStatusProven:false}
}

// Hypothetical isolated same-self grant *already occurred*; no cast scheduling or
// actual damage payment. Caller supplies assumptions rather than report proof.
// Equal-time pre-grant and unproved marker level are deliberately not evaluated.
export function conditionalAdamSelfSensitivity(selection,assumptions){
 if(!record(selection)||!record(assumptions))return null
 const {elapsedMs,orderedAfterGrant,markerSkillLevel,assumeInitialMarkerAbsent,
  assumeNoCompetingWriter,assumeUninterruptedCast,sameLivingSelf}=assumptions
 const d=describeAdamLowCounterDefense(selection)
 if(!d||markerSkillLevel!==d.skillLevel||!Number.isSafeInteger(elapsedMs)||elapsedMs<0||
    orderedAfterGrant!==true||assumeInitialMarkerAbsent!==true||assumeNoCompetingWriter!==true||
    assumeUninterruptedCast!==true||sameLivingSelf!==true)return null
 const active=elapsedMs<d.durationMs
 const effects=new Map(active?[[STAT,d.nominalBps/10000]]:[])
 return {active,conditionalIncomingMultiplier:stateScale(takenModifier(effects),1,TAKEN_STATE_EXPONENT),
  evidence:'synthetic-model-sensitivity',reportVerified:false,gameplayScheduled:false}
}
