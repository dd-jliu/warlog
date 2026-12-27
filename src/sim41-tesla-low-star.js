// Tesla base Electric Grid Lockdown (501610-501614): a V4.1-only table
// projection. The carried lower-star base tactic has no measured skill-model
// row, so it is compiled from its declared star tier using the already-fitted
// five-star 501615 as template. Each lower tier scales the declared dr
// relative to the five-star dr (3.7); star tiers replace, never add.
// Source classification: lw_hero_skill 501610-501615 (1.0.328) declare
// is_normal_attack=0, priority 2 and a 10000 ms clock, so this family is the
// base tactic, not the normal attack; 501600-501605 is the normal attack
// (is_normal_attack=1). Target selection inherits the fitted five-star
// slot/Gorilla weights and buff state (rule stays null); lower-star target
// selection was not separately validated. The base 501610 family is the tactic
// an unequipped Tesla keeps: lw_hero_unique_weapon 50016001-50016030 list
// 501610 only at weapon 1-9, replace it with 501650 at EW10 and add 501680 at
// EW20 and 501660/501670 at EW30, so carrying 501610-501614 implies weapon
// 0..9; that evidence-derived gate fails closed on a missing, non-integer or
// out-of-range weapon value, and a carried 501650/501660/501670/501680 family
// contradicts the premise and abstains. No child skill, buff or marker is
// projected. Five-star 501615 and V4 Fit are unchanged.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {loadoutOf} from './sim4.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow,exactFactor,exactRatio,fixedReferenceDisclosure} from './sim41-low-star-guards.js'

const HERO=50016,KIND='tesla-low-star-tactic',STAR_GROUP=501610,FIVE=501615,FIVE_DR=3.7
const FIVE_RATIO=3.2134
// EW-only families that contradict a carried base 501610-501614 row: EW10
// replaces the base tactic with 501650, 501680 exists from EW20 and
// 501660/501670 from EW30.
const EW_FAMILIES=[501650,501660,501670,501680]
const LOW_STARS={
 501610:{star:0,nr:1,ml:1,dr:1},
 501611:{star:1,nr:6,ml:1,dr:1.3},
 501612:{star:2,nr:11,ml:5,dr:1.7},
 501613:{star:3,nr:16,ml:10,dr:2.2},
 501614:{star:4,nr:21,ml:20,dr:2.85},
}
const SOURCE_NOTE='V4.1 table projection: lower-star ratio = fitted 5-star 501615 ratio 3.2134 × (declared dr / 5-star dr 3.7); declared dr 1/1.3/1.7/2.2/2.85 for 501610-501614, 10000 ms source clock. Star tiers replace, never add. Target selection inherits the fitted five-star 501615 slot/Gorilla weights and buff state (rule null) and was not separately validated for lower stars. 501610-501615 declare is_normal_attack=0 with priority 2 in the 1.0.328 skill table, so this is the base tactic, not the normal attack. Carried 501610-501614 implies EW 0-9: the 1.0.328 unique-weapon rows 50016001-50016030 replace the base tactic with 501650 at EW10 and add 501680 at EW20 and 501660/501670 at EW30. No child skill, buff or marker is projected. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
const ABSENT=['bf','bc','bp','tt','tp','tg','pv','pp','pc','pn','tc','ob','ap','apt','cc','ci','op','fc','na','dp']
function declaredRow(r,id,spec){
 return !!r&&typeof r==='object'&&
  r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&r.nr===spec.nr&&
  r.dr===spec.dr&&r.at===1&&r.iv===10000&&r.cd===10000&&r.rg===40&&r.pr===2&&r.dt===2&&
  r.oc==='1'&&ABSENT.every(k=>r[k]===undefined)
}
const hasFittedDamageModel=id=>{
 const m=skillOf(id)
 return !!m&&typeof m==='object'&&Object.hasOwn(m,'damageOverAttack')&&
  m.damageOverAttack!==null&&typeof m.damageOverAttack==='object'&&
  Number.isFinite(m.damageOverAttack.median)
}
const sourceAgrees=()=>Object.entries(LOW_STARS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 declaredRow(def(FIVE),FIVE,{star:5,nr:26,ml:30,dr:FIVE_DR})&&
 Object.keys(LOW_STARS).every(id=>!hasFittedDamageModel(Number(id)))&&
 hasFittedDamageModel(FIVE)
const unchangedTesla=(unit,reason)=>({unit,receipt:null,reason})
export function teslaLowStarFactor(skillId){
 const spec=LOW_STARS[skillId]
 if(!spec)return null
 const factor=spec.dr/FIVE_DR
 return Number.isFinite(factor)&&factor>0?factor:null
}
export function projectV41TeslaLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedTesla(unit,'unverified-tesla-low-star-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'missile'}))
  return unchangedTesla(unit,'unverified-tesla-low-star-actor')
 const weapon=own(rawHero,'weapon')
 if(!Number.isSafeInteger(weapon)||weapon<0||weapon>9)
  return unchangedTesla(unit,'unverified-tesla-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'tesla')
 if(!carry.ok)return unchangedTesla(unit,carry.reason)
 const rows=carry.rows
 const parent=lowStarParentRow(rows,known,{name:'tesla',starGroup:STAR_GROUP,five:FIVE,parentSlot:2,replacedGroups:EW_FAMILIES,accept:id=>Object.hasOwn(LOW_STARS,id)})
 if(!parent.ok)return unchangedTesla(unit,parent.reason)
 const parentRow=parent.parentRow,spec=LOW_STARS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedTesla(unit,'unverified-tesla-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedTesla(unit,'unverified-tesla-low-star-rank')
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return s?.id===FIVE||(k&&k.g===STAR_GROUP)
 }))return unchangedTesla(unit,'tesla-low-star-parent-already-scheduled')
 const donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 if(donor?.id!==FIVE||donor.ratio!==FIVE_RATIO||donor.enemyCount!==3||donor.rule!==null||
    donor.shield!==null||donor.buffs?.length!==0||!Object.values(donor.slots??{}).some(v=>v>0)||
    !(donor.state?.dealt>0)||!(donor.state?.taken>0)||!(donor.state?.staticDealt>0)||
    !(donor.state?.countered>=0)||!Number.isFinite(donor.at)||donor.every!==10000)
  return unchangedTesla(unit,'unverified-tesla-low-star-donor')
 const factor=teslaLowStarFactor(parentRow.skillId)
 const ratio=factor===null?NaN:donor.ratio*factor
 if(!Number.isFinite(ratio)||!(ratio>0))return unchangedTesla(unit,'invalid-tesla-low-star-ratio')
 const declared=known.get(parentRow.skillId),clockMs=declared.iv,cdMs=declared.cd
 if(!Number.isSafeInteger(clockMs)||!(clockMs>0)||!Number.isSafeInteger(cdMs)||!(cdMs>0))
  return unchangedTesla(unit,'unverified-tesla-low-star-source')
 const parentSkill={...donor,id:parentRow.skillId,at:clockMs,every:cdMs,
  ratio,slots:{...donor.slots},state:{...donor.state},buffs:[],shield:null}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,heroId:HERO,
  skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  damageRatioFactor:factor,damageRatio:ratio,donorRatio:donor.ratio,clockMs,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
export const isTeslaLowStarReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&
 Number.isInteger(x.weapon)&&x.weapon>=0&&x.weapon<=9&&
 exactFactor(x.damageRatioFactor,LOW_STARS[x.skillId].dr/FIVE_DR)&&
 exactRatio(x.damageRatio,FIVE_RATIO,x.damageRatioFactor)&&
 x.donorRatio===FIVE_RATIO&&x.clockMs===10000&&
 x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function teslaLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (xs??[]).filter(isTeslaLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=Math.round(x.damageRatioFactor*10000)/100
  const head={
   en:'Star '+x.star+' base tactic (skill Lv.'+x.skillLv+'): '+pct+'% of the five-star damage ratio; star tiers replace, never add (skill-table estimate).',
   de:'Basistaktik mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): '+pct+' % des 5-Sterne-Schadensverhältnisses; Sternstufen ersetzen, addieren nie (Schätzung aus der Skilltabelle).',
   zh:x.star+'星基础战技（技能等级'+x.skillLv+'）：五星伤害系数的'+pct+'%；星级层级替换而不累加（技能表估算）。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+fixedReferenceDisclosure(l,true)
 })
}
