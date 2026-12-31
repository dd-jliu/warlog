// McGregor Relentless Assault EW1-29 (501340-501344): a V4.1-only table projection.
// The carried lower-star normal has no measured skill-model row, so it is
// compiled from its declared star tier using the already-fitted five-star
// 501345 as template. Each lower tier scales the declared dr relative to the
// five-star dr (3.7); star tiers replace, never add. The 501340 family is the
// EW1 replacement of base 501300 and is itself replaced by the EW30 501370
// family, so carrying it implies weapon 1..29; both gates fail closed on a
// contradictory weapon value or a carried replaced family. Target selection
// inherits the fitted five-star 501345 slot/Gorilla weights and buff state
// (rule stays null); lower-star target selection was not separately validated
// and neither the source front priority nor the Fury 501330 marker is modeled.
// The donor's own V4 opening clock is its fitted intervalMs, 1350 ms since the
// counter refit (it was 1000 ms), which is the declared source clock the
// unmeasured rows take: 1350 ms first and 1350 ms repeat, also the measured
// 501345 firstCastMs. No child skill, buff
// or marker is projected. Five-star 501345, V4 and Fit are unchanged.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {loadoutOf} from './sim4.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow,exactFactor,exactRatio,fixedReferenceDisclosure} from './sim41-low-star-guards.js'

const HERO=50013,KIND='mcgregor-low-star-normal',STAR_GROUP=501340,FIVE=501345,FIVE_DR=3.7
const FIVE_RATIO=0.6519884180315648
const LOW_STARS={
 501340:{star:0,nr:1,ml:1,dr:1},
 501341:{star:1,nr:6,ml:1,dr:1.3},
 501342:{star:2,nr:11,ml:5,dr:1.7},
 501343:{star:3,nr:16,ml:10,dr:2.2},
 501344:{star:4,nr:21,ml:20,dr:2.85},
}
const SOURCE_NOTE='V4.1 table projection: lower-star ratio = fitted 5-star 501345 ratio 0.6519884180315648 * (declared dr / 5-star dr 3.7); declared dr 1/1.3/1.7/2.2/2.85 for 501340-501344, 1350 ms source clock. Star tiers replace, never add. Target selection inherits the fitted five-star 501345 slot/Gorilla weights and buff state (rule null) and was not separately validated for lower stars; the source front priority and the Fury 501330 marker on the hit enemy are not modeled. The donor 501345 V4 opening clock (first cast 1350 ms, its fitted intervalMs) equals the declared source clock the unmeasured rows use, 1350 ms first and 1350 ms repeat, which is also the measured 501345 firstCastMs. Carried 501340-501344 implies EW1..EW29: EW1 replaces base 501300 with the 501340 family and EW30 replaces 501340 with the 501370 family. No child skill, buff or marker is projected. Not independently cross-checked against the 1.0.328 tables_lua archive. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
// The pinned rows carry no dp, bf or child field at all; an added or removed
// source field must fail closed rather than be silently tolerated.
const BASE_KEYS=['id','g','ml','nr','at','iv','cd','na','dr','rg','pr','dt','oc']
// A fitted damage model must carry damageOverAttack; a marker or buff entry
// keyed by one of these ids must neither stand in for a model nor block us.
export const hasMcGregorFittedDamageModel=id=>{
 const m=skillOf(id)
 return !!m&&typeof m==='object'&&Object.hasOwn(m,'damageOverAttack')&&
  m.damageOverAttack!==null&&typeof m.damageOverAttack==='object'&&
  Number.isFinite(m.damageOverAttack.median)
}
function declaredRow(r,id,spec){
 const keys=spec.star===0?BASE_KEYS:[...BASE_KEYS,'s']
 return !!r&&typeof r==='object'&&Reflect.ownKeys(r).length===keys.length&&keys.every(k=>Object.hasOwn(r,k))&&
  r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&r.nr===spec.nr&&
  r.dr===spec.dr&&r.na===1&&r.at===1&&r.iv===1350&&r.cd===1350&&r.rg===40&&r.pr===1&&r.dt===1&&
  r.oc==='1'
}
const sourceAgrees=()=>Object.entries(LOW_STARS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 declaredRow(def(FIVE),FIVE,{star:5,nr:26,ml:30,dr:FIVE_DR})&&
 Object.keys(LOW_STARS).every(id=>!hasMcGregorFittedDamageModel(Number(id)))&&
 hasMcGregorFittedDamageModel(FIVE)
const unchangedMcGregor=(unit,reason)=>({unit,receipt:null,reason})
export function mcgregorLowStarFactor(skillId){
 const spec=LOW_STARS[skillId]
 if(!spec)return null
 const factor=spec.dr/FIVE_DR
 return Number.isFinite(factor)&&factor>0?factor:null
}
export function projectV41McGregorLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedMcGregor(unit,'unverified-mcgregor-low-star-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'missile'}))
  return unchangedMcGregor(unit,'unverified-mcgregor-low-star-actor')
 const weapon=own(rawHero,'weapon')
 if(!Number.isSafeInteger(weapon)||weapon<1||weapon>29)
  return unchangedMcGregor(unit,'unverified-mcgregor-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'mcgregor')
 if(!carry.ok)return unchangedMcGregor(unit,carry.reason)
 const rows=carry.rows
 const parent=lowStarParentRow(rows,known,{name:'mcgregor',starGroup:STAR_GROUP,five:FIVE,parentSlot:1,replacedGroups:[501300,501370],accept:id=>Object.hasOwn(LOW_STARS,id)})
 if(!parent.ok)return unchangedMcGregor(unit,parent.reason)
 const parentRow=parent.parentRow,spec=LOW_STARS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedMcGregor(unit,'unverified-mcgregor-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedMcGregor(unit,'unverified-mcgregor-low-star-rank')
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return s?.id===FIVE||(k&&k.g===STAR_GROUP)
 }))return unchangedMcGregor(unit,'mcgregor-low-star-parent-already-scheduled')
 const donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 if(donor?.id!==FIVE||donor.ratio!==FIVE_RATIO||donor.enemyCount!==1||donor.rule!==null||
    donor.shield!==null||donor.buffs?.length!==0||!Object.values(donor.slots??{}).some(v=>v>0)||
    !(donor.state?.dealt>0)||!(donor.state?.taken>0)||!(donor.state?.staticDealt>0)||
    !(donor.state?.countered>=0)||donor.at!==1350||donor.every!==1350)
  return unchangedMcGregor(unit,'unverified-mcgregor-low-star-donor')
 const factor=mcgregorLowStarFactor(parentRow.skillId)
 const ratio=factor===null?NaN:donor.ratio*factor
 if(!Number.isFinite(ratio)||!(ratio>0))return unchangedMcGregor(unit,'invalid-mcgregor-low-star-ratio')
 const declared=known.get(parentRow.skillId),clockMs=declared.iv,cdMs=declared.cd
 if(!Number.isSafeInteger(clockMs)||!(clockMs>0)||!Number.isSafeInteger(cdMs)||!(cdMs>0))
  return unchangedMcGregor(unit,'unverified-mcgregor-low-star-source')
 const parentSkill={...donor,id:parentRow.skillId,at:clockMs,every:cdMs,
  ratio,slots:{...donor.slots},state:{...donor.state},buffs:[],shield:null}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,heroId:HERO,
  skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  damageRatioFactor:factor,damageRatio:ratio,donorRatio:donor.ratio,clockMs,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
export const isMcGregorLowStarReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&
 Number.isInteger(x.weapon)&&x.weapon>=1&&x.weapon<=29&&
 exactFactor(x.damageRatioFactor,LOW_STARS[x.skillId].dr/FIVE_DR)&&
 exactRatio(x.damageRatio,FIVE_RATIO,x.damageRatioFactor)&&
 x.donorRatio===FIVE_RATIO&&x.clockMs===1350&&
 x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function mcgregorLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (xs??[]).filter(isMcGregorLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=Math.round(x.damageRatioFactor*10000)/100
  const head={
   en:'Star '+x.star+' normal (skill Lv.'+x.skillLv+'): '+pct+'% of the five-star damage ratio; star tiers replace, never add (skill-table estimate).',
   de:'Standardangriff mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): '+pct+' % des 5-Sterne-Schadensverhältnisses; Sternstufen ersetzen, addieren nie (Schätzung aus der Skilltabelle).',
   zh:x.star+'星普攻（技能等级'+x.skillLv+'）：五星伤害系数的'+pct+'%；星级层级替换而不累加（技能表估算）。'}[l]
  const scope={
   en:' Target selection inherits the five-star 501345 weights; the source front priority and the Fury 501330 marker are not modeled.',
   de:' Die Zielauswahl übernimmt die Gewichte des 5-Sterne-Angriffs 501345; die vordere Priorität der Quelle und der Fury-Marker 501330 werden nicht modelliert.',
   zh:' 目标选择沿用五星 501345 的权重；未模拟源表的前排优先与 Fury 501330 标记。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+scope+fixedReferenceDisclosure(l,true)
 })
}
