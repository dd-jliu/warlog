// Swift base Targeted Strike (501500-501504): a V4.1-only table projection.
// The carried lower-star normal has no measured skill-model row, so it is
// compiled from its declared star tier using the already-fitted five-star
// 501505 as template. Each lower tier scales the declared dr relative to the
// five-star dr (3.7); star tiers replace, never add. Target selection inherits
// the fitted five-star slot/Gorilla weights and buff state (rule stays null);
// lower-star target selection was not separately validated. The 501500-501505
// source rows declare no fallback, sole-survivor or secondary selector field,
// so none is projected: an empty weighted slot keeps hitting nobody exactly as
// the fitted five-star row does. The base family is replaced by the 501540
// exclusive-weapon family from EW1, so this projection requires weapon 0 and
// abstains on any positive weapon value. No child skill, buff or marker is
// projected. Five-star 501505, V4 and Fit are unchanged.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {loadoutOf} from './sim4.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow,exactFactor,exactRatio,fixedReferenceDisclosure} from './sim41-low-star-guards.js'

const HERO=50015,KIND='swift-base-low-star-normal',STAR_GROUP=501500,FIVE=501505,FIVE_DR=3.7
const FIVE_RATIO=2.1522
const LOW_STARS={
 501500:{star:0,nr:1,ml:1,dr:1},
 501501:{star:1,nr:6,ml:1,dr:1.3},
 501502:{star:2,nr:11,ml:5,dr:1.7},
 501503:{star:3,nr:16,ml:10,dr:2.2},
 501504:{star:4,nr:21,ml:20,dr:2.85},
}
const SOURCE_NOTE='V4.1 table projection: lower-star ratio = fitted 5-star 501505 ratio 2.1522 * (declared dr / 5-star dr 3.7); declared dr 1/1.3/1.7/2.2/2.85 for 501500-501504, 1350 ms source clock. Star tiers replace, never add. Target selection inherits the fitted five-star 501505 slot/Gorilla weights and buff state (rule null) and was not separately validated for lower stars; the 501500-501505 source rows declare no fallback, sole-survivor or secondary selector field, so no fallback is projected. The base family is replaced by the 501540 exclusive-weapon family from EW1, so a carried 501500-501504 row requires weapon 0. No child skill, buff or marker is projected. Not independently cross-checked against the 1.0.328 tables_lua archive. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
// A fitted damage model must carry damageOverAttack. A buff/marker entry keyed
// by one of these ids has none and must neither stand in for a model nor block us.
export const hasSwiftBaseFittedDamageModel=id=>{
 const m=skillOf(id)
 return !!m&&typeof m==='object'&&Object.hasOwn(m,'damageOverAttack')&&
  m.damageOverAttack!==null&&typeof m.damageOverAttack==='object'&&
  Number.isFinite(m.damageOverAttack.median)
}
// Child, buff, marker, selector and fallback fields must stay absent; unrelated
// extra fields are tolerated. op is a semantic selector elsewhere (Swift 501561)
// and fc is read by the source tables, so both are guarded here though no base
// Targeted Strike row uses them.
const ABSENT=['bf','bc','bp','tt','tp','tg','pv','pp','pc','pn','tc','ob','ap','apt','cc','ci','op','fc','dp']
function declaredRow(r,id,spec){
 return !!r&&typeof r==='object'&&
  r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&r.nr===spec.nr&&
  r.dr===spec.dr&&r.na===1&&r.at===1&&r.iv===1350&&r.cd===1350&&r.rg===40&&r.pr===1&&r.dt===1&&
  r.oc==='2'&&ABSENT.every(k=>r[k]===undefined)
}
const sourceAgrees=()=>Object.entries(LOW_STARS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 declaredRow(def(FIVE),FIVE,{star:5,nr:26,ml:30,dr:FIVE_DR})&&
 Object.keys(LOW_STARS).every(id=>!hasSwiftBaseFittedDamageModel(Number(id)))&&
 hasSwiftBaseFittedDamageModel(FIVE)
const unchangedSwiftBase=(unit,reason)=>({unit,receipt:null,reason})
export function swiftBaseLowStarFactor(skillId){
 const spec=LOW_STARS[skillId]
 if(!spec)return null
 const factor=spec.dr/FIVE_DR
 return Number.isFinite(factor)&&factor>0?factor:null
}
export function projectV41SwiftBaseLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedSwiftBase(unit,'unverified-swift-base-low-star-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'missile'}))
  return unchangedSwiftBase(unit,'unverified-swift-base-low-star-actor')
 const weapon=own(rawHero,'weapon')
 if(!Number.isSafeInteger(weapon)||weapon!==0)
  return unchangedSwiftBase(unit,'unverified-swift-base-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'swift-base')
 if(!carry.ok)return unchangedSwiftBase(unit,carry.reason)
 const rows=carry.rows
 const parent=lowStarParentRow(rows,known,{name:'swift-base',starGroup:STAR_GROUP,five:FIVE,
  parentSlot:1,replacedGroups:[501540],accept:id=>Object.hasOwn(LOW_STARS,id)})
 if(!parent.ok)return unchangedSwiftBase(unit,parent.reason)
 const parentRow=parent.parentRow,spec=LOW_STARS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedSwiftBase(unit,'unverified-swift-base-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedSwiftBase(unit,'unverified-swift-base-low-star-rank')
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return s?.id===FIVE||(k&&k.g===STAR_GROUP)
 }))return unchangedSwiftBase(unit,'swift-base-low-star-parent-already-scheduled')
 const donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 if(donor?.id!==FIVE||donor.ratio!==FIVE_RATIO||donor.enemyCount!==1||donor.rule!==null||
    donor.shield!==null||donor.buffs?.length!==0||donor.gorilla!==0||
    !Object.values(donor.slots??{}).some(v=>v>0)||
    !(donor.state?.dealt>0)||!(donor.state?.taken>0)||!(donor.state?.staticDealt>0)||
    !(donor.state?.countered>=0)||donor.at!==1350||donor.every!==1350)
  return unchangedSwiftBase(unit,'unverified-swift-base-low-star-donor')
 const factor=swiftBaseLowStarFactor(parentRow.skillId)
 const ratio=factor===null?NaN:donor.ratio*factor
 if(!Number.isFinite(ratio)||!(ratio>0))return unchangedSwiftBase(unit,'invalid-swift-base-low-star-ratio')
 const declared=known.get(parentRow.skillId),clockMs=declared.iv,cdMs=declared.cd
 if(!Number.isSafeInteger(clockMs)||!(clockMs>0)||!Number.isSafeInteger(cdMs)||!(cdMs>0))
  return unchangedSwiftBase(unit,'unverified-swift-base-low-star-source')
 const parentSkill={...donor,id:parentRow.skillId,at:clockMs,every:cdMs,
  ratio,slots:{...donor.slots},state:{...donor.state},buffs:[],shield:null}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,heroId:HERO,
  skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  damageRatioFactor:factor,damageRatio:ratio,donorRatio:donor.ratio,clockMs,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
export const isSwiftBaseLowStarReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&
 x.weapon===0&&
 exactFactor(x.damageRatioFactor,LOW_STARS[x.skillId].dr/FIVE_DR)&&
 exactRatio(x.damageRatio,FIVE_RATIO,x.damageRatioFactor)&&x.donorRatio===FIVE_RATIO&&x.clockMs===1350&&
 x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function swiftBaseLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (xs??[]).filter(isSwiftBaseLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=Math.round(x.damageRatioFactor*10000)/100
  const head={
   en:'Star '+x.star+' normal (skill Lv.'+x.skillLv+'): '+pct+'% of the five-star damage ratio; star tiers replace, never add (skill-table estimate).',
   de:'Standardangriff mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): '+pct+' % des 5-Sterne-Schadensverhältnisses; Sternstufen ersetzen, addieren nie (Schätzung aus der Skilltabelle).',
   zh:x.star+'星普攻（技能等级'+x.skillLv+'）：五星伤害系数的'+pct+'%；星级层级替换而不累加（技能表估算）。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+fixedReferenceDisclosure(l,true)
 })
}
