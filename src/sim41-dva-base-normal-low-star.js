// DVA base Vortex Missile (501700-501704): a V4.1-only table projection
// under the 2026-12-29 fixed-formula ruling. The carried lower-star base normal
// has no measured skill-model row, so it is compiled from its declared star
// tier using the already-fitted EW five-star 501755 as donor. Each lower tier
// scales the declared dr relative to the donor dr (3.7); star tiers replace,
// never add. The base family is replaced by the 501750 family from EW1, so a
// carried 501700-501704 row requires weapon 0; a positive or unknown weapon
// value abstains. Target selection inherits the fitted donor regular-slot
// single-target draw {1:825,2:713,3:14,4:52,5:40} (no Gorilla key in the
// fitted model); that recipient distribution is inherited from the EW donor
// and was not validated for the base rows, and no base native positive cohort
// exists. The donor clock (first 1650, repeat 675) differs from the base
// source clock (1350/1350); the source clock is authoritative for this
// projection. The donor target-rule accuracy 0.597 is below the 0.9 threshold,
// so rule stays null. No child skill, buff, shield or marker is projected.
// The donor 501755, the EW rows 501750-501755, the fitted top and V4/Fit are
// unchanged. Skill-table estimate, not report-confirmed.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {skillLevels} from './dict/skilllevels.js'
import {loadoutOf} from './sim4.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow,exactFactor,exactRatio,fixedReferenceDisclosure} from './sim41-low-star-guards.js'

const HERO=50017,KIND='dva-base-normal-low-star',STAR_GROUP=501700,FIVE=501705,DONOR=501755,FIVE_DR=3.7
const REPLACED_GROUP=501750
const FIVE_RATIO=0.7524
const CLOCK_MS=1350
const LOW_STARS={
  501700:{star:0,nr:1,ml:1,dr:1},
  501701:{star:1,nr:6,ml:1,dr:1.3},
  501702:{star:2,nr:11,ml:5,dr:1.7},
  501703:{star:3,nr:16,ml:10,dr:2.2},
  501704:{star:4,nr:21,ml:20,dr:2.85},
}
const SOURCE_NOTE='V4.1 table projection of DVA base Vortex Missile rows 501700-501704: lower-star ratio = fitted EW 5-star donor 501755 ratio 0.7524 * (declared dr / donor dr 3.7); declared dr 1/1.3/1.7/2.2/2.85 for 501700-501704, 1350 ms source clock for the first cast and every repeat. Star tiers replace, never add. Target selection inherits the fitted donor 501755 regular-slot single-target weights {1:825,2:713,3:14,4:52,5:40} (no Gorilla key in the fitted model); that recipient distribution is inherited from the EW donor and was not validated for the base rows, and no base native positive cohort exists. The EW donor clock (first 1650, repeat 675) differs from the base source clock (1350/1350); the source clock is authoritative for this projection. The donor target-rule accuracy 0.597 is below the 0.9 threshold, so rule stays null. The donor ratio used here is the measured median 0.7524 at its reference level: src/dict/skilllevels.js moves 501755 away from that reference (entry [40, 0.3951, 1, 40]), while rows 501700-501704 carry no level entry, so the projection keeps 0.7524 as a level-invariant star-tier value. Carried 501700-501704 implies weapon 0 only: EW1 replaces base 501700 with the 501750 family, so a positive or unknown weapon value abstains. No child skill, buff, shield or marker is projected. The donor 501755 and the EW rows 501750-501755 are unchanged. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
const ABSENT=['dp','bf','bc','bp','tt','tp','tg','pv','pp','pc','pn','tc','ob','ap','apt','cc','ci','op','fc']
function declaredRow(r,id,spec){
 return !!r&&typeof r==='object'&&
  r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&r.nr===spec.nr&&
  r.dr===spec.dr&&r.na===1&&r.at===1&&r.iv===CLOCK_MS&&r.cd===CLOCK_MS&&r.rg===40&&r.pr===1&&r.dt===2&&
  r.oc==='4'&&ABSENT.every(k=>r[k]===undefined)
}
export const hasDvaBaseNormalFittedDamageModel=id=>{
 const m=skillOf(id)
 return !!m&&typeof m==='object'&&Object.hasOwn(m,'damageOverAttack')&&
  m.damageOverAttack!==null&&typeof m.damageOverAttack==='object'&&
  Number.isFinite(m.damageOverAttack.median)
}
const donorFitAgrees=()=>{
 const m=skillOf(DONOR)
 if(!m||typeof m!=='object')return false
 return Array.isArray(m.heroes)&&m.heroes.length===1&&m.heroes[0]===HERO&&
  m.intervalMs===675&&m.firstCastMs===1650&&m.burst===1&&
  m.damageOverAttack?.median===FIVE_RATIO&&m.damageOverAttack?.n===611&&
  m.targetRule?.accuracy===0.597&&
  !!m.buffs&&typeof m.buffs==='object'&&Object.keys(m.buffs).length===0&&
  m.enemySlots?.['1']===825&&m.enemySlots?.['2']===713&&m.enemySlots?.['3']===14&&
  m.enemySlots?.['4']===52&&m.enemySlots?.['5']===40&&
  Object.keys(m.enemySlots).length===5&&
  // The level table the disclosure names: 501755 moves away from the reference
  // level its median was measured at. A changed entry fails closed.
  Array.isArray(skillLevels[DONOR])&&skillLevels[DONOR].length===4&&
  skillLevels[DONOR][0]===40&&skillLevels[DONOR][1]===0.3951&&
  skillLevels[DONOR][2]===1&&skillLevels[DONOR][3]===40
}
const sourceAgrees=()=>Object.entries(LOW_STARS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 declaredRow(def(FIVE),FIVE,{star:5,nr:26,ml:30,dr:FIVE_DR})&&
 def(REPLACED_GROUP)?.g===REPLACED_GROUP&&def(DONOR)?.g===REPLACED_GROUP&&
 Object.keys(LOW_STARS).every(id=>!hasDvaBaseNormalFittedDamageModel(Number(id)))&&
 !hasDvaBaseNormalFittedDamageModel(FIVE)&&
 // No projected row and no five-star base row moves with its level, so the
 // ratio below is level-invariant by source, not by assumption.
 Object.keys(LOW_STARS).every(id=>skillLevels[Number(id)]===undefined)&&
 skillLevels[FIVE]===undefined&&
 hasDvaBaseNormalFittedDamageModel(DONOR)&&donorFitAgrees()
const unchangedDvaBaseNormal=(unit,reason)=>({unit,receipt:null,reason})
export function dvaBaseNormalLowStarFactor(skillId){
 const spec=LOW_STARS[skillId]
 if(!spec)return null
 const factor=spec.dr/FIVE_DR
 return Number.isFinite(factor)&&factor>0?factor:null
}
export function projectV41DvaBaseNormalLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedDvaBaseNormal(unit,'unverified-dva-base-normal-low-star-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'air'}))
  return unchangedDvaBaseNormal(unit,'unverified-dva-base-normal-low-star-actor')
 const weapon=own(rawHero,'weapon')
 if(weapon!==0)return unchangedDvaBaseNormal(unit,'unverified-dva-base-normal-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'dva-base-normal')
 if(!carry.ok)return unchangedDvaBaseNormal(unit,carry.reason)
 const rows=carry.rows
 const parent=lowStarParentRow(rows,known,{name:'dva-base-normal',starGroup:STAR_GROUP,five:FIVE,parentSlot:1,replacedGroups:[REPLACED_GROUP],accept:id=>Object.hasOwn(LOW_STARS,id)})
 if(!parent.ok)return unchangedDvaBaseNormal(unit,parent.reason)
 const parentRow=parent.parentRow,spec=LOW_STARS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedDvaBaseNormal(unit,'unverified-dva-base-normal-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedDvaBaseNormal(unit,'unverified-dva-base-normal-low-star-rank')
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id)
  return s?.id===FIVE||s?.id===DONOR||(k&&(k.g===STAR_GROUP||k.g===REPLACED_GROUP))
 }))return unchangedDvaBaseNormal(unit,'dva-base-normal-low-star-parent-already-scheduled')
 const donor=loadoutOf({id:HERO,skills:[{skillId:DONOR,skillLv:30}]})[0]
 // The donor template is the compiled 501755 row; its own ratio is never read.
 // loadoutOf scales the fitted median 0.7524 by src/dict/skilllevels.js at the
 // carried level (0.6716 at Lv30); the source row dp:[[2.0831,0.0666]] is a
 // 501750-family field the base rows do not carry and does not enter the ratio.
 // The projection
 // ratio is the measured median FIVE_RATIO * factor, so the receipt records
 // FIVE_RATIO as donorRatio: damageRatio must equal donorRatio * factor.
 if(donor?.id!==DONOR||donor.enemyCount!==1||donor.rule!==null||
   donor.shield!==null||donor.buffs?.length!==0||donor.gorilla!==0||
   donor.slots?.['1']!==825||donor.slots?.['2']!==713||donor.slots?.['3']!==14||
   donor.slots?.['4']!==52||donor.slots?.['5']!==40||Object.keys(donor.slots??{}).length!==5||
   !(donor.state?.dealt>0)||!(donor.state?.taken>0)||!(donor.state?.staticDealt>0)||
   !(donor.state?.countered>=0))
  return unchangedDvaBaseNormal(unit,'unverified-dva-base-normal-low-star-donor')
 const factor=dvaBaseNormalLowStarFactor(parentRow.skillId)
 const ratio=factor===null?NaN:FIVE_RATIO*factor
 if(!Number.isFinite(ratio)||!(ratio>0))return unchangedDvaBaseNormal(unit,'invalid-dva-base-normal-low-star-ratio')
 const declared=known.get(parentRow.skillId),clockMs=declared.iv,cdMs=declared.cd
 if(!Number.isSafeInteger(clockMs)||!(clockMs>0)||!Number.isSafeInteger(cdMs)||!(cdMs>0))
  return unchangedDvaBaseNormal(unit,'unverified-dva-base-normal-low-star-source')
 const parentSkill={...donor,id:parentRow.skillId,at:clockMs,every:cdMs,
  ratio:FIVE_RATIO*factor,slots:{...donor.slots},state:{...donor.state},buffs:[],shield:null}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,heroId:HERO,
  skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  damageRatioFactor:factor,damageRatio:ratio,donorRatio:FIVE_RATIO,donorSkillId:DONOR,clockMs,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
export const isDvaBaseNormalLowStarReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&
 x.weapon===0&&
 exactFactor(x.damageRatioFactor,LOW_STARS[x.skillId].dr/FIVE_DR)&&
 exactRatio(x.damageRatio,FIVE_RATIO,x.damageRatioFactor)&&
 x.donorRatio===FIVE_RATIO&&x.donorSkillId===DONOR&&x.clockMs===CLOCK_MS&&
 x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function dvaBaseNormalLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (xs??[]).filter(isDvaBaseNormalLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=Math.round(x.damageRatioFactor*10000)/100
  const head={
   en:'Star '+x.star+' base normal (skill Lv.'+x.skillLv+'): '+pct+'% of the donor damage ratio; star tiers replace, never add (skill-table estimate).',
   de:'Basis-Standardangriff mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): '+pct+' % des Donor-Schadensverhältnisses; Sternstufen ersetzen, addieren nie (Schätzung aus der Skilltabelle).',
   zh:x.star+'星基础普攻（技能等级'+x.skillLv+'）：donor 伤害系数的'+pct+'%；星级层级替换而不累加（技能表估算）。'}[l]
  const limits={
   en:' The ratio is the fitted EW five-star 501755 ratio 0.7524 scaled by declared dr / 3.7 on the declared 1350 ms source clock. The EW donor clock (first 1650, repeat 675) differs from the base source clock (1350/1350); the source clock is authoritative. The donor ratio is the measured median 0.7524 at its reference level: src/dict/skilllevels.js moves 501755 away from that reference, while rows 501700-501704 carry no level entry, so the projected ratio is level-invariant. Target selection inherits the donor regular-slot single-target weights (rule null: fitted target-rule accuracy 0.597 is below the 0.9 threshold); that recipient distribution is inherited from the EW donor and was not validated for the base rows, and no base native positive cohort exists. Weapon 0 only: EW1 replaces the base family with 501750. Not report-confirmed.',
   de:' Das Verhältnis ist das angepasste EW-5-Sterne-Verhältnis 0.7524 von 501755, skaliert mit deklariertem dr / 3.7 auf dem deklarierten Quell-Takt von 1350 ms. Der EW-Donor-Takt (erstes 1650, Wiederholung 675) weicht vom Basis-Quell-Takt (1350/1350) ab; der Quell-Takt ist maßgeblich. Das Donor-Verhältnis ist der gemessene Median 0.7524 auf seiner Referenzstufe: src/dict/skilllevels.js verschiebt 501755 von dieser Referenz weg, während die Zeilen 501700-501704 keinen Stufeneintrag tragen, das projizierte Verhältnis ist also stufeninvariant. Die Zielauswahl erbt die regulären Einzelziel-Gewichte des Donors (Regel null: angepasste Zielregel-Genauigkeit 0.597 liegt unter dem Schwellenwert 0.9); dieser Empfängerumfang stammt vom Donor und wurde für die Basiszeilen nicht validiert, und eine native positive Basis-Kohorte existiert nicht. Nur Waffe 0: EW1 ersetzt die Basisfamilie durch 501750. Nicht durch Kampfberichte bestätigt.',
   zh:' 伤害系数取 EW 五星 501755 的拟合值 0.7524，按声明 dr / 3.7 缩放，使用声明的 1350 ms 源表时钟。EW donor 时钟（首次 1650、重复 675）与基础源表时钟（1350/1350）不同；以源表时钟为准。donor 伤害系数取参考等级下的拟合中位数 0.7524：src/dict/skilllevels.js 会使 501755 偏离该参考等级，而 501700-501704 无等级条目，故投影系数与技能等级无关。目标选择继承 donor 的常规位置单体目标权重（规则为 null：拟合目标规则精度 0.597 低于 0.9 阈值）；该受体分布取自 EW donor，未针对基础行验证，且不存在基础原生正样本。仅限专武 0 级：EW1 起基础系列被 501750 替换。未经战报确认。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+limits+fixedReferenceDisclosure(l,true)
 })
}
