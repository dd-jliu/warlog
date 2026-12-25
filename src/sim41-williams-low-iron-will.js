// Source-estimated zero-/one-star base Iron Will. This is not a projection
// from the two-star marker: both low-rank PvP rows name their own buff.
import {admitsSupportUnlock} from './sim41-support-slot-unlock.js'
import { heroSkills } from './dict/heroskills.js'
import { skillOf } from './skillmodel.js'
import { matchBaseOpening } from './sim41-base-marker-opening.js'
import { originalOpeningWire } from './opening-wire.js'
import { sameOpeningSource } from './gorilla-entry-source.js'

const HERO=50007, DEF=75251, KIND='williams-low-front-defense'
const specs=new Map([[500710,{star:0,min:1,base:.15,bps:1550}],[500711,{star:1,min:6,base:.25,bps:2550}]])
const rows=new Map(heroSkills[HERO].skills.map(s=>[s.id,s]))
const families=[500700,500710,500720,500730]
function specFor(h){
 if(h?.id!==HERO||h.weapon!==0||!Number.isSafeInteger(h.star)||!Array.isArray(h.skills)||h.skills.length>4)return null
 const carry=h.skills.find(s=>s?.slot===2), id=carry?.skillId, spec=specs.get(id), source=rows.get(id)
 if(!spec||skillOf(id)||h.star<spec.min||h.star>=spec.min+5||source?.g!==500710||
    (source.s??0)!==spec.star||source.nr!==spec.min||source.ml!==1||source.at!==2||
    source.na||source.oc!=='1'||source.dt!==5||source.tt||source.pv||source.cd!==10000||source.iv!==10000||source.bf!==String(id)||source.pc!=='7'||source.pn!=='2'||
    source.dp?.length!==2||source.dp[0]?.[0]!==spec.base||source.dp[0]?.[1]!==.005||
    source.dp[1]?.[0]!==6||source.dp[1]?.[1]!==0)return null
 const slots=new Set()
 for(const s of h.skills){
   if(!Number.isSafeInteger(s?.slot)||s.slot<1||s.slot>4||slots.has(s.slot)||s.skillLv!==1||
     s.skillId!==families[s.slot-1]+spec.star||rows.get(s.skillId)?.ml!==1)return null
   slots.add(s.slot)
 }
 return {id,spec}
}
export const isWilliamsLowCarry=h=>!!specFor(h)
// Ordinary-only mode identity: the current original report, its private
// opening receipt and any bound selected player must agree on report ID, mode
// and protocol. A saved player is unbound, not contradictory; a Duel (mode 24)
// binding is not an alias for ordinary mode 8, and absent, malformed,
// duplicated or conflicting mode markers fail closed through the receipt.
export function ordinaryWilliamsLowSource(player,report){
 return report?.type===8&&sameOpeningSource(player,report,report)
}
export function openedWilliamsLow(roster,report) {
 const h=roster?.heroes?.find(isWilliamsLowCarry)
 if(!h||!ordinaryWilliamsLowSource(roster,report))return null
 const p=matchBaseOpening(roster,report,isWilliamsLowCarry,{
  expectedRank:h.star,explicitZeroAwakening:true,expectMeasuredTacticSpeed:true})
 if(!p||!admitsSupportUnlock(h,roster,report))return null
 const wire=originalOpeningWire(report,{reportId:roster.reportId,side:roster.side,slot:p.slot,heroId:HERO})
 const speed=wire?.tacticSpeed?.value, rows=h.effects?.filter(x=>x.effectId===75750)
 if(rows?.length!==1||!Object.is(rows[0].value,speed))return null
 return {slot:p.slot,clockMs:speed===0?10000:9090}
}
// Called only within the selector's already-checked stable-speed, full regular
// roster gate. Unscheduled IDs cannot be promoted merely by passing a save.
export function applyWilliamsLow(roster,report,unit,stableTacticSpeed){
 if(!stableTacticSpeed||unit?.id!==HERO||unit.target===false||unit.gorilla!==false)return null
 const p=openedWilliamsLow(roster,report), h=roster?.heroes?.[unit.slot-1]
 if(!p||p.slot!==unit.slot||h?.hp!==unit.hp||!Array.isArray(unit.skills)||
    unit.skills.some(s=>[500710,500750,500770].includes(rows.get(s.id)?.g)))return null
 const {id,spec}=specFor(h),clock=p.clockMs
 const skill={id,at:clock,every:clock,ratio:0,enemyCount:0,slots:{},gorilla:0,rule:null,
  state:{dealt:1,taken:1,staticDealt:1,countered:0},shield:null,
  buffs:[{id,every:6000,count:2,onEnemy:false,selfWeight:0,slots:new Map([[1,1],[2,1]]),
   effects:new Map([[DEF,spec.bps/10000]])}]}
 return {unit:{...unit,skills:[...unit.skills,skill]},applied:{kind:KIND,sourceVersion:'1.0.328',
  evidence:'skill-table-estimate',reportVerified:false,awakeningProof:'matched-opened-original-zero',
  heroId:HERO,skillId:id,effectId:id*10,markerId:id,skillLv:1,defenseBps:spec.bps,windowMs:6000,clockMs:clock}}
}
export function isWilliamsLowEstimate(r){
 const spec=specs.get(r?.skillId)
 return !!spec&&r.kind===KIND&&r.heroId===HERO&&r.effectId===r.skillId*10&&r.markerId===r.skillId&&
  r.windowMs===6000&&r.skillLv===1&&r.defenseBps===spec.bps&&[10000,9090].includes(r.clockMs)&&
  r.sourceVersion==='1.0.328'&&r.reportVerified===false&&r.evidence==='skill-table-estimate'&&
  r.awakeningProof==='matched-opened-original-zero'
}
