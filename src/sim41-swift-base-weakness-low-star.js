// Swift base Weakness Targeting (501510-501514): a V4.1-only table projection.
// The carried lower-star tactic has no measured skill-model row, so it is
// compiled from its declared star tier using the already-fitted five-star
// 501515 as template. Each lower tier scales the declared dr relative to the
// five-star dr (2.2); star tiers replace, never add. Target selection inherits
// the fitted five-star slot/Gorilla weights and buff state (rule stays null);
// lower-star target selection was not separately validated. The base family is
// replaced by the 501550 exclusive-weapon family from EW10, so this projection
// requires weapon 0–9 and abstains at EW10+. No child skill, buff or marker is
// projected. The source-table ATK buff (bf/bc on stars 2–5, effect 75151) is
// disclosed but not simulated; WL-384 (501555+501562 post-cast ATK stack) is
// unchanged. Five-star 501515, V4 and Fit are unchanged.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {loadoutOf} from './sim4.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow,exactFactor,exactRatio,fixedReferenceDisclosure} from './sim41-low-star-guards.js'

const HERO=50015,KIND='swift-base-weakness-low-star-tactic',STAR_GROUP=501510,FIVE=501515,FIVE_DR=2.2
const FIVE_RATIO=1.1631
const LOW_STARS={
 501510:{star:0,nr:1,ml:1,dr:1},
 501511:{star:1,nr:6,ml:1,dr:1.3},
 501512:{star:2,nr:11,ml:5,dr:1.3},
 501513:{star:3,nr:16,ml:10,dr:1.7},
 501514:{star:4,nr:21,ml:20,dr:1.7},
}
const SOURCE_NOTE='V4.1 table projection: lower-star ratio = fitted 5-star 501515 ratio 1.1631 * (declared dr / 5-star dr 2.2); declared dr 1/1.3/1.3/1.7/1.7 for 501510-501514, 10000 ms source clock (first and repeat). Star tiers replace, never add. Target selection inherits the fitted five-star 501515 slot/Gorilla weights and buff state (rule null) and was not separately validated for lower stars. The base family is replaced by the 501550 exclusive-weapon family from EW10, so a carried 501510-501514 row requires weapon 0–9. The source-table ATK buff (bf/bc on stars 2–5, effect 75151 +0.05/+0.10) is declared but not projected; WL-384 (501555+501562 post-cast ATK stack) is unchanged. No child skill or marker is projected. Five-star 501515 fitted firstCastMs=9090 with no measured repeat interval (burst=1, 4 casts); the projection uses the source-table 10000 ms for both first and repeat. Not independently cross-checked against the 1.0.328 tables_lua archive. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
// A fitted damage model must carry damageOverAttack. A buff/marker entry keyed
// by one of these ids has none and must neither stand in for a model nor block us.
export const hasSwiftBaseWeaknessFittedDamageModel=id=>{
 const m=skillOf(id)
 return !!m&&typeof m==='object'&&Object.hasOwn(m,'damageOverAttack')&&
  m.damageOverAttack!==null&&typeof m.damageOverAttack==='object'&&
  Number.isFinite(m.damageOverAttack.median)
}
// Stars 0–1 have no bf/bc; stars 2–5 declare bf="5015xx" and bc="4" (the ATK
// buff on cast). These are verified but not projected. All other child, buff,
// marker, selector and fallback fields must stay absent.
const ABSENT_ALWAYS=['bp','tt','tp','tg','pv','pp','pc','pn','tc','ob','ap','apt','cc','ci','op','fc','dp','na']
function declaredRowStars01(r,id,spec){
 return !!r&&typeof r==='object'&&
  r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&r.nr===spec.nr&&
  r.dr===spec.dr&&r.at===1&&r.iv===10000&&r.cd===10000&&r.rg===40&&r.pr===2&&r.dt===1&&
  r.oc==='4'&&ABSENT_ALWAYS.every(k=>r[k]===undefined)&&r.bf===undefined&&r.bc===undefined
}
function declaredRowStars25(r,id,spec){
 return !!r&&typeof r==='object'&&
  r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&r.nr===spec.nr&&
  r.dr===spec.dr&&r.at===1&&r.iv===10000&&r.cd===10000&&r.rg===40&&r.pr===2&&r.dt===1&&
  r.oc==='4'&&ABSENT_ALWAYS.every(k=>r[k]===undefined)&&
  r.bf===String(id)&&r.bc==='4'
}
function declaredRow(r,id,spec){
 return spec.star<=1?declaredRowStars01(r,id,spec):declaredRowStars25(r,id,spec)
}
function declaredFive(r){
 return !!r&&typeof r==='object'&&
  r.id===FIVE&&r.g===STAR_GROUP&&r.s===5&&r.ml===30&&r.nr===26&&
  r.dr===FIVE_DR&&r.at===1&&r.iv===10000&&r.cd===10000&&r.rg===40&&r.pr===2&&r.dt===1&&
  r.oc==='4'&&ABSENT_ALWAYS.every(k=>r[k]===undefined)&&
  r.bf==='501515'&&r.bc==='4'
}
const sourceAgrees=()=>Object.entries(LOW_STARS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 declaredFive(def(FIVE))&&
 Object.keys(LOW_STARS).every(id=>!hasSwiftBaseWeaknessFittedDamageModel(Number(id)))&&
 hasSwiftBaseWeaknessFittedDamageModel(FIVE)
const unchangedSwiftBaseWeakness=(unit,reason)=>({unit,receipt:null,reason})
export function swiftBaseWeaknessLowStarFactor(skillId){
 const spec=LOW_STARS[skillId]
 if(!spec)return null
 const factor=spec.dr/FIVE_DR
 return Number.isFinite(factor)&&factor>0?factor:null
}
export function projectV41SwiftBaseWeaknessLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedSwiftBaseWeakness(unit,'unverified-swift-base-weakness-low-star-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'missile'}))
  return unchangedSwiftBaseWeakness(unit,'unverified-swift-base-weakness-low-star-actor')
 const weapon=own(rawHero,'weapon')
 // EW10 replaces 501510→501550; base Weakness Targeting is valid at weapon 0–9.
 if(!Number.isSafeInteger(weapon)||weapon<0||weapon>9)
  return unchangedSwiftBaseWeakness(unit,'unverified-swift-base-weakness-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'swift-base-weakness')
 if(!carry.ok)return unchangedSwiftBaseWeakness(unit,carry.reason)
 const rows=carry.rows
 const parent=lowStarParentRow(rows,known,{name:'swift-base-weakness',starGroup:STAR_GROUP,five:FIVE,
  parentSlot:2,replacedGroups:[501550],accept:id=>Object.hasOwn(LOW_STARS,id)})
 if(!parent.ok)return unchangedSwiftBaseWeakness(unit,parent.reason)
 const parentRow=parent.parentRow,spec=LOW_STARS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedSwiftBaseWeakness(unit,'unverified-swift-base-weakness-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedSwiftBaseWeakness(unit,'unverified-swift-base-weakness-low-star-rank')
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return s?.id===FIVE||(k&&k.g===STAR_GROUP)||(k&&k.g===501550)
 }))return unchangedSwiftBaseWeakness(unit,'swift-base-weakness-low-star-parent-already-scheduled')
 const donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 // Five-star 501515 donor: fitted firstCastMs=9090, no measured repeat
 // (intervalMs=null, burst=1). The projection overrides at/every with the
 // source-table 10000 ms for both first and repeat.
 if(donor?.id!==FIVE||donor.ratio!==FIVE_RATIO||donor.enemyCount!==1||donor.rule!==null||
    donor.shield!==null||donor.buffs?.length!==0||donor.gorilla!==1||
    !Object.values(donor.slots??{}).some(v=>v>0)||
    !(donor.state?.dealt>0)||!(donor.state?.taken>0)||!(donor.state?.staticDealt>0)||
    !(donor.state?.countered>=0)||donor.at!==9090)
  return unchangedSwiftBaseWeakness(unit,'unverified-swift-base-weakness-low-star-donor')
 const factor=swiftBaseWeaknessLowStarFactor(parentRow.skillId)
 const ratio=factor===null?NaN:donor.ratio*factor
 if(!Number.isFinite(ratio)||!(ratio>0))return unchangedSwiftBaseWeakness(unit,'invalid-swift-base-weakness-low-star-ratio')
 const declared=known.get(parentRow.skillId),clockMs=declared.iv,cdMs=declared.cd
 if(!Number.isSafeInteger(clockMs)||!(clockMs>0)||!Number.isSafeInteger(cdMs)||!(cdMs>0))
  return unchangedSwiftBaseWeakness(unit,'unverified-swift-base-weakness-low-star-source')
 const parentSkill={...donor,id:parentRow.skillId,at:clockMs,every:cdMs,
  ratio,slots:{...donor.slots},state:{...donor.state},buffs:[],shield:null}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,heroId:HERO,
  skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  damageRatioFactor:factor,damageRatio:ratio,donorRatio:donor.ratio,clockMs,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
export const isSwiftBaseWeaknessLowStarReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&
 Number.isInteger(x.weapon)&&x.weapon>=0&&x.weapon<=9&&
 exactFactor(x.damageRatioFactor,LOW_STARS[x.skillId].dr/FIVE_DR)&&
 exactRatio(x.damageRatio,FIVE_RATIO,x.damageRatioFactor)&&x.donorRatio===FIVE_RATIO&&x.clockMs===10000&&
 x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function swiftBaseWeaknessLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (xs??[]).filter(isSwiftBaseWeaknessLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=Math.round(x.damageRatioFactor*10000)/100
  const head={
   en:'Star '+x.star+' tactic (skill Lv.'+x.skillLv+'): '+pct+'% of the five-star damage ratio; star tiers replace, never add (skill-table estimate). Source-table ATK buff (stars 2+) not simulated.',
   de:'Taktik mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): '+pct+' % des 5-Sterne-Schadensverhältnisses; Sternstufen ersetzen, addieren nie (Schätzung aus der Skilltabelle). ATK-Puff der Quelltabelle (Sterne 2+) nicht simuliert.',
   zh:x.star+'星战术（技能等级'+x.skillLv+'）：五星伤害系数的'+pct+'%；星级层级替换而不累加（技能表估算）。源表ATK增益（2星+）未模拟。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+fixedReferenceDisclosure(l,true)
 })
}
