// Marshall base Triad Harmony normal (500800-500804): a V4.1-only table
// projection under the 2026-12-29 fixed-formula ruling. The carried lower-star
// base normal has no measured skill-model row, so it is compiled from its
// declared star tier using the already-fitted same-hero EW five-star 500845 as
// donor. Each lower tier scales the declared dr relative to the donor dr (3.7);
// star tiers replace, never add. The base family is replaced by the 500840
// family from EW1, so a carried 500800-500804 row requires weapon 0; a positive
// or unknown weapon value abstains. Target selection inherits the fitted donor
// slot/Gorilla weights and buff state (rule stays null: the donor target-rule
// accuracy 0.825 is below the 0.9 threshold); that recipient distribution is
// inherited from the EW donor and was not validated for the base rows, and no
// base native positive cohort exists. The donor carries dt 1 and dp
// [[1.9277,0.0629]] while the base rows carry dt 2 and no dp at all: the donor
// row's own compact fields are never copied, only its compiled template. No
// child skill, buff, shield or marker is projected.
// The donor 500845, the EW rows 500840-500845, the fitted top and V4/Fit are
// unchanged. Skill-table estimate, not report-confirmed.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {skillLevels} from './dict/skilllevels.js'
import {loadoutOf} from './sim4.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow,exactFactor,exactRatio,fixedReferenceDisclosure} from './sim41-low-star-guards.js'

const HERO=50008,KIND='marshall-base-normal-low-star',STAR_GROUP=500800,FIVE=500805,DONOR=500845,FIVE_DR=3.7
const REPLACED_GROUP=500840
const FIVE_RATIO=1.1726
const CLOCK_MS=1250
// The compiled donor buff state the projected row copies verbatim. loadoutOf
// builds it from the donor fit's buffState (dealt, taken) and from the static
// and counter state tables (staticDealt, countered), so a refit that moves any
// of the four fields would silently change every projected row's damage state
// while keeping it positive. It is pinned to the exact literals this projection
// was reviewed against and fails closed on any drift.
const DONOR_STATE={dealt:1.1505,taken:0.5711,staticDealt:1.2969,countered:0.458}
const LOW_STARS={
  500800:{star:0,nr:1,ml:1,dr:1},
  500801:{star:1,nr:6,ml:1,dr:1.3},
  500802:{star:2,nr:11,ml:5,dr:1.7},
  500803:{star:3,nr:16,ml:10,dr:2.2},
  500804:{star:4,nr:21,ml:20,dr:2.85},
}
const SOURCE_NOTE='V4.1 table projection of Marshall base Triad Harmony rows 500800-500804: lower-star ratio = fitted EW 5-star donor 500845 ratio 1.1726 * (declared dr / donor dr 3.7); declared dr 1/1.3/1.7/2.2/2.85 for 500800-500804, 1250 ms source clock for the first cast and every repeat. Star tiers replace, never add. Target selection inherits the fitted donor 500845 slot/Gorilla weights and buff state (rule null: fitted target-rule accuracy 0.825 is below the 0.9 threshold); that recipient distribution is inherited from the EW donor and was not validated for the base rows, and no base native positive cohort exists. The donor row declares dt 1 and dp [[1.9277,0.0629]] while the base rows declare dt 2 and no dp; the donor compact fields are never copied into the projected row. The donor ratio is level-invariant by source: src/dict/skilllevels.js carries no entry for 500845, 500800-500804 or 500805. Carried 500800-500804 implies weapon 0 only: EW1 replaces base 500800 with the 500840 family, so a positive or unknown weapon value abstains. No child skill, buff, shield or marker is projected. The donor 500845 and the EW rows 500840-500845 are unchanged. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
// Child, buff and marker fields must stay absent; unrelated extra fields are
// tolerated. The base rows carry no dp at all, unlike the EW 500840 family.
const ABSENT=['dp','bf','bc','bp','tt','tp','tg','pv','pp','pc','pn','tc','ob','ap','apt','cc','ci','op','fc']
function declaredRow(r,id,spec){
 return !!r&&typeof r==='object'&&
  r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&r.nr===spec.nr&&
  r.dr===spec.dr&&r.na===1&&r.at===1&&r.iv===CLOCK_MS&&r.cd===CLOCK_MS&&r.rg===40&&r.pr===1&&r.dt===2&&
  r.oc==='1'&&ABSENT.every(k=>r[k]===undefined)
}
// A fitted damage model must carry damageOverAttack. A buff/marker entry keyed
// by one of these ids has none and must neither stand in for a model nor block us.
export const hasMarshallBaseNormalFittedDamageModel=id=>{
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
  m.intervalMs===CLOCK_MS&&m.firstCastMs===CLOCK_MS&&m.burst===1&&
  m.casts===1065&&m.casters===53&&m.castsWithDamage===927&&m.hits===927&&m.critHits===248&&
  m.damageOverAttack?.median===FIVE_RATIO&&m.damageOverAttack?.n===679&&
  m.targetRule?.name==='own slot'&&m.targetRule?.accuracy===0.825&&m.targetRule?.n===1017&&
  !!m.buffs&&typeof m.buffs==='object'&&Object.keys(m.buffs).length===0&&
  m.enemySlots?.['1']===103&&m.enemySlots?.['2']===164&&m.enemySlots?.['3']===194&&
  m.enemySlots?.['4']===213&&m.enemySlots?.['5']===343&&m.enemySlots?.gorilla===27&&
  Object.keys(m.enemySlots).length===6
}
const sourceAgrees=()=>Object.entries(LOW_STARS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 declaredRow(def(FIVE),FIVE,{star:5,nr:26,ml:30,dr:FIVE_DR})&&
 def(REPLACED_GROUP)?.g===REPLACED_GROUP&&def(DONOR)?.g===REPLACED_GROUP&&
 Object.keys(LOW_STARS).every(id=>!hasMarshallBaseNormalFittedDamageModel(Number(id)))&&
 !hasMarshallBaseNormalFittedDamageModel(FIVE)&&
 // No projected row, no five-star base row and not the donor move with a level,
 // so the ratio below is level-invariant by source, not by assumption.
 Object.keys(LOW_STARS).every(id=>skillLevels[Number(id)]===undefined)&&
 skillLevels[FIVE]===undefined&&skillLevels[DONOR]===undefined&&
 hasMarshallBaseNormalFittedDamageModel(DONOR)&&donorFitAgrees()
const unchangedMarshallBaseNormal=(unit,reason)=>({unit,receipt:null,reason})
export function marshallBaseNormalLowStarFactor(skillId){
 const spec=LOW_STARS[skillId]
 if(!spec)return null
 const factor=spec.dr/FIVE_DR
 return Number.isFinite(factor)&&factor>0?factor:null
}
export function projectV41MarshallBaseNormalLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedMarshallBaseNormal(unit,'unverified-marshall-base-normal-low-star-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'tank'}))
  return unchangedMarshallBaseNormal(unit,'unverified-marshall-base-normal-low-star-actor')
 const weapon=own(rawHero,'weapon')
 if(weapon!==0)return unchangedMarshallBaseNormal(unit,'unverified-marshall-base-normal-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'marshall-base-normal')
 if(!carry.ok)return unchangedMarshallBaseNormal(unit,carry.reason)
 const rows=carry.rows
 const parent=lowStarParentRow(rows,known,{name:'marshall-base-normal',starGroup:STAR_GROUP,five:FIVE,parentSlot:1,replacedGroups:[REPLACED_GROUP],accept:id=>Object.hasOwn(LOW_STARS,id)})
 if(!parent.ok)return unchangedMarshallBaseNormal(unit,parent.reason)
 const parentRow=parent.parentRow,spec=LOW_STARS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedMarshallBaseNormal(unit,'unverified-marshall-base-normal-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedMarshallBaseNormal(unit,'unverified-marshall-base-normal-low-star-rank')
 // Any compiled same-group, replacement, donor or already-projected row abstains.
 if(skillOf(parentRow.skillId)||!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id)
  return s?.id===FIVE||s?.id===DONOR||(k&&(k.g===STAR_GROUP||k.g===REPLACED_GROUP))
 }))return unchangedMarshallBaseNormal(unit,'marshall-base-normal-low-star-parent-already-scheduled')
 const donor=loadoutOf({id:HERO,skills:[{skillId:DONOR,skillLv:30}]})[0]
 if(donor?.id!==DONOR||donor.ratio!==FIVE_RATIO||donor.enemyCount!==1||donor.rule!==null||
   donor.shield!==null||donor.buffs?.length!==0||donor.gorilla!==27||
   donor.slots?.['1']!==103||donor.slots?.['2']!==164||donor.slots?.['3']!==194||
   donor.slots?.['4']!==213||donor.slots?.['5']!==343||Object.keys(donor.slots??{}).length!==5||
   donor.state?.dealt!==DONOR_STATE.dealt||donor.state?.taken!==DONOR_STATE.taken||
   donor.state?.staticDealt!==DONOR_STATE.staticDealt||donor.state?.countered!==DONOR_STATE.countered||
   donor.at!==CLOCK_MS||donor.every!==CLOCK_MS)
  return unchangedMarshallBaseNormal(unit,'unverified-marshall-base-normal-low-star-donor')
 const factor=marshallBaseNormalLowStarFactor(parentRow.skillId)
 const ratio=factor===null?NaN:FIVE_RATIO*factor
 if(!Number.isFinite(ratio)||!(ratio>0))return unchangedMarshallBaseNormal(unit,'invalid-marshall-base-normal-low-star-ratio')
 const declared=known.get(parentRow.skillId),clockMs=declared.iv,cdMs=declared.cd
 if(!Number.isSafeInteger(clockMs)||!(clockMs>0)||!Number.isSafeInteger(cdMs)||!(cdMs>0))
  return unchangedMarshallBaseNormal(unit,'unverified-marshall-base-normal-low-star-source')
 // The donor template is copied, never mutated: slots, gorilla and state are new objects.
 const parentSkill={...donor,id:parentRow.skillId,at:clockMs,every:cdMs,
  ratio,slots:{...donor.slots},state:{...donor.state},buffs:[],shield:null}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,heroId:HERO,
  skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  damageRatioFactor:factor,damageRatio:ratio,donorRatio:FIVE_RATIO,donorSkillId:DONOR,clockMs,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
export const isMarshallBaseNormalLowStarReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&
 x.weapon===0&&
 exactFactor(x.damageRatioFactor,LOW_STARS[x.skillId].dr/FIVE_DR)&&
 exactRatio(x.damageRatio,FIVE_RATIO,x.damageRatioFactor)&&
 x.donorRatio===FIVE_RATIO&&x.donorSkillId===DONOR&&x.clockMs===CLOCK_MS&&
 x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function marshallBaseNormalLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (xs??[]).filter(isMarshallBaseNormalLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=Math.round(x.damageRatioFactor*10000)/100
  const head={
   en:'Star '+x.star+' base normal (skill Lv.'+x.skillLv+'): '+pct+'% of the donor damage ratio; star tiers replace, never add (skill-table estimate).',
   de:'Basis-Standardangriff mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): '+pct+' % des Donor-Schadensverhältnisses; Sternstufen ersetzen, addieren nie (Schätzung aus der Skilltabelle).',
   zh:x.star+'星基础普攻（技能等级'+x.skillLv+'）：donor 伤害系数的'+pct+'%；星级层级替换而不累加（技能表估算）。'}[l]
  const limits={
   en:' The ratio is the fitted EW five-star 500845 ratio 1.1726 scaled by declared dr / 3.7 on the declared 1250 ms source clock. The donor ratio is level-invariant by source: src/dict/skilllevels.js carries no entry for 500845 or for the base rows. Target selection inherits the donor slot/Gorilla weights and buff state (rule null: fitted target-rule accuracy 0.825 is below the 0.9 threshold); that recipient distribution is inherited from the EW donor and was not validated for the base rows, and no base native positive cohort exists. The donor row declares dt 1 and a dp pair that the base rows do not carry; neither is copied. Weapon 0 only: EW1 replaces the base family with 500840. Not report-confirmed.',
   de:' Das Verhältnis ist das angepasste EW-5-Sterne-Verhältnis 1.1726 von 500845, skaliert mit deklariertem dr / 3.7 auf dem deklarierten Quell-Takt von 1250 ms. Das Donor-Verhältnis ist quellenbedingt stufeninvariant: src/dict/skilllevels.js enthält weder für 500845 noch für die Basiszeilen einen Eintrag. Die Zielauswahl erbt die Platz-/Gorilla-Gewichte und den Bonusstatus des Donors (Regel null: angepasste Zielregel-Genauigkeit 0.825 liegt unter dem Schwellenwert 0.9); dieser Empfängerumfang stammt vom Donor und wurde für die Basiszeilen nicht validiert, und eine native positive Basis-Kohorte existiert nicht. Die Donor-Zeile deklariert dt 1 und ein dp-Paar, das die Basiszeilen nicht tragen; beides wird nicht übernommen. Nur Waffe 0: EW1 ersetzt die Basisfamilie durch 500840. Nicht durch Kampfberichte bestätigt.',
   zh:' 伤害系数取 EW 五星 500845 的拟合值 1.1726，按声明 dr / 3.7 缩放，使用声明的 1250 ms 源表时钟。donor 系数按源表与技能等级无关：src/dict/skilllevels.js 对 500845 及各基础行均无条目。目标选择继承 donor 的位置/Gorilla 权重与增益状态（规则为 null：拟合目标规则精度 0.825 低于 0.9 阈值）；该受体分布取自 EW donor，未针对基础行验证，且不存在基础原生正样本。donor 行声明 dt 1 与一组 dp 参数，基础行并不携带，二者均不复制。仅限专武 0 级：EW1 起基础系列被 500840 替换。未经战报确认。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+limits+fixedReferenceDisclosure(l,true)
 })
}
