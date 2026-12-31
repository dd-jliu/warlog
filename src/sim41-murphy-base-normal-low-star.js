// Murphy Cannon Fire base normal (500600-500604): a V4.1-only table projection
// under the 2026-12-29 fixed-formula ruling. The carried lower-star base normal
// has no measured skill-model row, so it is compiled from its declared star
// tier using the already-fitted EW five-star 500645 as donor. Each lower tier
// scales the declared dr relative to the donor dr (3.7); star tiers replace,
// never add. The base family is replaced by the 500640 family from EW1, so a
// carried 500600-500604 row requires weapon 0; a positive or unknown weapon
// value abstains. Target selection inherits the fitted donor slot/Gorilla
// weights and buff state (rule stays null: the donor target-rule accuracy 0.67
// is below the 0.9 threshold); that recipient distribution is inherited from
// the EW donor and was not validated for the base rows, and no base native
// positive cohort exists. No child skill, buff, shield or marker is projected.
// The donor 500645, the EW rows 500640-500645, the fitted top and V4/Fit are
// unchanged. Skill-table estimate, not report-confirmed.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {loadoutOf} from './sim4.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow,exactFactor,exactRatio,fixedReferenceDisclosure} from './sim41-low-star-guards.js'

const HERO=50006,KIND='murphy-base-normal-low-star',STAR_GROUP=500600,FIVE=500605,DONOR=500645,FIVE_DR=3.7
const REPLACED_GROUP=500640
const FIVE_RATIO=0.9628
const LOW_STARS={
  500600:{star:0,nr:1,ml:1,dr:1},
  500601:{star:1,nr:6,ml:1,dr:1.3},
  500602:{star:2,nr:11,ml:5,dr:1.7},
  500603:{star:3,nr:16,ml:10,dr:2.2},
  500604:{star:4,nr:21,ml:20,dr:2.85},
}
const SOURCE_NOTE='V4.1 table projection of Murphy base Cannon Fire rows 500600-500604: lower-star ratio = fitted EW 5-star donor 500645 ratio 0.9628 * (declared dr / donor dr 3.7); declared dr 1/1.3/1.7/2.2/2.85 for 500600-500604, 1600 ms source clock for the first cast and every repeat. Star tiers replace, never add. Target selection inherits the fitted donor 500645 slot/Gorilla weights and buff state (rule null: fitted target-rule accuracy 0.67 is below the 0.9 threshold); that recipient distribution is inherited from the EW donor and was not validated for the base rows, and no base native positive cohort exists. Carried 500600-500604 implies weapon 0 only: EW1 replaces base 500600 with the 500640 family, so a positive or unknown weapon value abstains. No child skill, buff, shield or marker is projected. The donor 500645 and the EW rows 500640-500645 are unchanged. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
// Child, buff and marker fields must stay absent; unrelated extra fields are
// tolerated. The base rows carry no dp at all, unlike the EW 500640 family.
const ABSENT=['dp','bf','bc','bp','tt','tp','tg','pv','pp','pc','pn','tc','ob','ap','apt','cc','ci','op','fc']
function declaredRow(r,id,spec){
 return !!r&&typeof r==='object'&&
  r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&r.nr===spec.nr&&
  r.dr===spec.dr&&r.na===1&&r.at===1&&r.iv===1600&&r.cd===1600&&r.rg===40&&r.pr===1&&r.dt===1&&
  r.oc==='1'&&ABSENT.every(k=>r[k]===undefined)
}
// A fitted damage model must carry damageOverAttack. A buff/marker entry keyed
// by one of these ids has none and must neither stand in for a model nor block us.
export const hasMurphyBaseNormalFittedDamageModel=id=>{
 const m=skillOf(id)
 return !!m&&typeof m==='object'&&Object.hasOwn(m,'damageOverAttack')&&
  m.damageOverAttack!==null&&typeof m.damageOverAttack==='object'&&
  Number.isFinite(m.damageOverAttack.median)
}
// The donor fit must still be exactly the narrow row this projection was
// reviewed against; a changed fit fails closed.
const donorFitAgrees=()=>{
 const m=skillOf(DONOR)
 if(!m||typeof m!=='object')return false
 return Array.isArray(m.heroes)&&m.heroes.length===1&&m.heroes[0]===HERO&&
  m.intervalMs===1600&&m.firstCastMs===1600&&m.burst===1&&
  m.damageOverAttack?.median===FIVE_RATIO&&m.damageOverAttack?.n===1581&&
  m.targetRule?.accuracy===0.67&&
  !!m.buffs&&typeof m.buffs==='object'&&Object.keys(m.buffs).length===0&&
  m.enemySlots?.['1']===383&&m.enemySlots?.['2']===236&&m.enemySlots?.['3']===39&&
  m.enemySlots?.['4']===31&&m.enemySlots?.['5']===9&&m.enemySlots?.gorilla===294&&
  Object.keys(m.enemySlots).length===6
}
const sourceAgrees=()=>Object.entries(LOW_STARS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 declaredRow(def(FIVE),FIVE,{star:5,nr:26,ml:30,dr:FIVE_DR})&&
 def(REPLACED_GROUP)?.g===REPLACED_GROUP&&def(DONOR)?.g===REPLACED_GROUP&&
 Object.keys(LOW_STARS).every(id=>!hasMurphyBaseNormalFittedDamageModel(Number(id)))&&
 !hasMurphyBaseNormalFittedDamageModel(FIVE)&&
 hasMurphyBaseNormalFittedDamageModel(DONOR)&&donorFitAgrees()
const unchangedMurphyBase=(unit,reason)=>({unit,receipt:null,reason})
export function murphyBaseNormalLowStarFactor(skillId){
 const spec=LOW_STARS[skillId]
 if(!spec)return null
 const factor=spec.dr/FIVE_DR
 return Number.isFinite(factor)&&factor>0?factor:null
}
export function projectV41MurphyBaseNormalLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedMurphyBase(unit,'unverified-murphy-base-normal-low-star-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'tank'}))
  return unchangedMurphyBase(unit,'unverified-murphy-base-normal-low-star-actor')
 const weapon=own(rawHero,'weapon')
 if(weapon!==0)return unchangedMurphyBase(unit,'unverified-murphy-base-normal-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'murphy-base-normal')
 if(!carry.ok)return unchangedMurphyBase(unit,carry.reason)
 const rows=carry.rows
 const parent=lowStarParentRow(rows,known,{name:'murphy-base-normal',starGroup:STAR_GROUP,five:FIVE,parentSlot:1,replacedGroups:[REPLACED_GROUP],accept:id=>Object.hasOwn(LOW_STARS,id)})
 if(!parent.ok)return unchangedMurphyBase(unit,parent.reason)
 const parentRow=parent.parentRow,spec=LOW_STARS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedMurphyBase(unit,'unverified-murphy-base-normal-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedMurphyBase(unit,'unverified-murphy-base-normal-low-star-rank')
 // Any compiled same-group, replacement, donor or already-projected row abstains.
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id)
  return s?.id===FIVE||s?.id===DONOR||(k&&(k.g===STAR_GROUP||k.g===REPLACED_GROUP))
 }))return unchangedMurphyBase(unit,'murphy-base-normal-low-star-parent-already-scheduled')
 const donor=loadoutOf({id:HERO,skills:[{skillId:DONOR,skillLv:30}]})[0]
 if(donor?.id!==DONOR||donor.ratio!==FIVE_RATIO||donor.enemyCount!==1||donor.rule!==null||
   donor.shield!==null||donor.buffs?.length!==0||donor.gorilla!==294||
   donor.slots?.['1']!==383||donor.slots?.['2']!==236||donor.slots?.['3']!==39||
   donor.slots?.['4']!==31||donor.slots?.['5']!==9||Object.keys(donor.slots??{}).length!==5||
   !(donor.state?.dealt>0)||!(donor.state?.taken>0)||!(donor.state?.staticDealt>0)||
   !(donor.state?.countered>=0)||donor.at!==1600||donor.every!==1600)
  return unchangedMurphyBase(unit,'unverified-murphy-base-normal-low-star-donor')
 const factor=murphyBaseNormalLowStarFactor(parentRow.skillId)
 const ratio=factor===null?NaN:donor.ratio*factor
 if(!Number.isFinite(ratio)||!(ratio>0))return unchangedMurphyBase(unit,'invalid-murphy-base-normal-low-star-ratio')
 const declared=known.get(parentRow.skillId),clockMs=declared.iv,cdMs=declared.cd
 if(!Number.isSafeInteger(clockMs)||!(clockMs>0)||!Number.isSafeInteger(cdMs)||!(cdMs>0))
  return unchangedMurphyBase(unit,'unverified-murphy-base-normal-low-star-source')
 // The donor template is copied, never mutated: slots, gorilla and state are new objects.
 const parentSkill={...donor,id:parentRow.skillId,at:clockMs,every:cdMs,
  ratio,slots:{...donor.slots},state:{...donor.state},buffs:[],shield:null}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,heroId:HERO,
  skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  damageRatioFactor:factor,damageRatio:ratio,donorRatio:donor.ratio,donorSkillId:DONOR,clockMs,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
export const isMurphyBaseNormalLowStarReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&
 x.weapon===0&&
 exactFactor(x.damageRatioFactor,LOW_STARS[x.skillId].dr/FIVE_DR)&&
 exactRatio(x.damageRatio,FIVE_RATIO,x.damageRatioFactor)&&
 x.donorRatio===FIVE_RATIO&&x.donorSkillId===DONOR&&x.clockMs===1600&&
 x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function murphyBaseNormalLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (xs??[]).filter(isMurphyBaseNormalLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=Math.round(x.damageRatioFactor*10000)/100
  const head={
   en:'Star '+x.star+' base normal (skill Lv.'+x.skillLv+'): '+pct+'% of the donor damage ratio; star tiers replace, never add (skill-table estimate).',
   de:'Basis-Standardangriff mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): '+pct+' % des Donor-Schadensverhältnisses; Sternstufen ersetzen, addieren nie (Schätzung aus der Skilltabelle).',
   zh:x.star+'星基础普攻（技能等级'+x.skillLv+'）：donor 伤害系数的'+pct+'%；星级层级替换而不累加（技能表估算）。'}[l]
  const limits={
   en:' The ratio is the fitted EW five-star 500645 ratio 0.9628 scaled by declared dr / 3.7 on the declared 1600 ms source clock. Target selection inherits the donor slot/Gorilla weights and buff state (rule null); that recipient distribution is inherited from the EW donor and was not validated for the base rows, and no base native positive cohort exists. Weapon 0 only: EW1 replaces the base family with 500640. Not report-confirmed.',
   de:' Das Verhältnis ist das angepasste EW-5-Sterne-Verhältnis 0.9628 von 500645, skaliert mit deklariertem dr / 3.7 auf dem deklarierten Quell-Takt von 1600 ms. Die Zielauswahl erbt die Platz-/Gorilla-Gewichte und den Bonusstatus des Donors (Regel null); dieser Empfängerumfang stammt vom Donor und wurde für die Basiszeilen nicht validiert, und eine native positive Basis-Kohorte existiert nicht. Nur Waffe 0: EW1 ersetzt die Basisfamilie durch 500640. Nicht durch Kampfberichte bestätigt.',
   zh:' 伤害系数取 EW 五星 500645 的拟合值 0.9628，按声明 dr / 3.7 缩放，使用声明的 1600 ms 源表时钟。目标选择继承 donor 的位置/Gorilla 权重与增益状态（规则为 null）；该受体分布取自 EW donor，未针对基础行验证，且不存在基础原生正样本。仅限专武 0 级：EW1 起基础系列被 500640 替换。未经战报确认。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+limits+fixedReferenceDisclosure(l,true)
 })
}
