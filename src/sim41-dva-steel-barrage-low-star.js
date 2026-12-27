// DVA base Steel Barrage (501710-501714): a V4.1-only table projection.
// The carried lower-star base tactic has no measured skill-model row, so it is
// compiled from its declared star tier using the already-fitted five-star
// 501715 as donor. Each tier scales the declared dr relative to the donor dr
// (3.7); star tiers replace, never add. The declared dr is 1/1.3/1.7/2.2/2.85
// for 501710-501714 against 3.7 for 501715, so every tier has its own ratio;
// no fitted data supports the linear dr scaling.
// The 501710 family is the base tactic DVA keeps up to exclusive-weapon level
// 9: the pinned Gold17 census stage milestones list 501710 at weapon stage 1
// and replace it with the 501760 family at stage 10, so carrying 501710-501714
// implies weapon 0..9; that gate fails closed on a missing, non-integer or
// out-of-range weapon value and on a carry that also lists a 501760 row.
// The donor is narrow: the fitted 501715 model rests on a single cast by a
// single caster (1 damaging cast, 6 hits, 5 of them critical, one damage
// sample, no measured repeat interval). The projection therefore inherits a
// single-sample damage ratio, and any change to that fitted row fails closed.
// The clock is the declared source clock (10000 ms first and repeat): the
// donor's fitted 9090 ms first cast and its absent repeat stay scoped to the
// five-star 501715, which compiles exactly one resolution.
// Target selection inherits the fitted 501715 weights (all five regular slots
// and Gorilla at weight 1, up to six distinct living targets, rule null); no
// per-tier candidate count is declared in the pinned dictionary, so none is
// invented and lower-star target selection was not separately validated.
// The base rows declare no buff, marker or child (no bf/bc/dp), so no 501742
// marker is projected; the catalog-only 501799 triggered attack is not
// projected either. Five-star 501715, the 501760-501765 exclusive-weapon
// family, V4 and Fit are unchanged.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {loadoutOf} from './sim4.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow,exactFactor,exactRatio,fixedReferenceDisclosure} from './sim41-low-star-guards.js'

const HERO=50017,KIND='dva-steel-barrage-low-star-tactic',STAR_GROUP=501710,FIVE=501715,FIVE_DR=3.7
const DONOR=501715,DONOR_DR=3.7,DONOR_RATIO=1.7707,DONOR_CLOCK_MS=9090,CLOCK_MS=10000
const DONOR_TARGETS=6,DONOR_GORILLA=1,DONOR_FIT_CASTS=1,DONOR_DAMAGE_SAMPLES=1
const EW_GROUP=501760,CATALOG_CHILD=501799
const LOW_STARS={
 501710:{star:0,nr:1,ml:1,dr:1},
 501711:{star:1,nr:6,ml:1,dr:1.3},
 501712:{star:2,nr:11,ml:5,dr:1.7},
 501713:{star:3,nr:16,ml:10,dr:2.2},
 501714:{star:4,nr:21,ml:20,dr:2.85},
}
const FIVE_SPEC={star:5,nr:26,ml:30,dr:FIVE_DR}
const SOURCE_NOTE='V4.1 table projection: lower-star ratio = fitted five-star 501715 damageOverAttack median 1.7707 * (declared dr / donor dr 3.7); declared dr 1/1.3/1.7/2.2/2.85 for 501710-501714 against 3.7 for 501715, 10000 ms declared source clock for the first cast and every repeat. The donor fitted 9090 ms first cast and its absent repeat stay scoped to the five-star 501715, which compiles one resolution, and are not extended to lower tiers. Star tiers replace, never add. The donor fit is a single sample: one cast by one caster, six hits, five of them critical, one damageOverAttack observation and no measured repeat interval; the projected tiers inherit that single-sample ratio. Target selection inherits the fitted 501715 weights (all five regular slots and Gorilla at weight 1, up to six distinct living targets, rule null); the pinned dictionary declares no per-tier candidate count, so none is invented, and lower-star target selection was not separately validated. Carried 501710-501714 implies exclusive weapon 0-9: the pinned Gold17 census stage milestones keep 501710 at weapon stage 1 and replace it with the 501760 family at stage 10. The base rows declare no buff, marker or child, so no 501742 marker is projected, and the catalog-only 501799 triggered attack is not projected. The ratio scales the declared dr only, so no fitted data supports that linear scaling. No child skill, buff or marker is projected. Not independently cross-checked against the pinned 1.0.328 tables archive. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
// Child, buff, marker, selector and fallback fields must stay absent; unrelated
// extra fields are tolerated. na stays absent: this family is the base tactic.
const ABSENT=['na','tt','tp','tg','pv','pp','pc','pn','tc','ob','ap','apt','cc','ci','op','fc','dp','bf','bc','bp']
function declaredRow(r,id,spec){
 return !!r&&typeof r==='object'&&
  r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&r.nr===spec.nr&&
  r.dr===spec.dr&&r.at===1&&r.iv===CLOCK_MS&&r.cd===CLOCK_MS&&r.rg===40&&r.pr===2&&r.dt===2&&
  r.oc==='4'&&ABSENT.every(k=>r[k]===undefined)
}
// The weapon gate rests on these source rows: the EW10 family is a separate
// group, and the only catalog child of the base family is the 501799 trigger.
const replacementAgrees=()=>{
 const ew=def(EW_GROUP),cat=def(CATALOG_CHILD)
 return ew?.g===EW_GROUP&&ew.pr===2&&ew.iv===CLOCK_MS&&ew.bf==='501742'&&
  cat?.g===CATALOG_CHILD&&cat.tp===STAR_GROUP&&cat.tg===STAR_GROUP
}
export const hasDvaSteelBarrageFittedDamageModel=id=>{
 const m=skillOf(id)
 return !!m&&typeof m==='object'&&Object.hasOwn(m,'damageOverAttack')&&
  m.damageOverAttack!==null&&typeof m.damageOverAttack==='object'&&
  Number.isFinite(m.damageOverAttack.median)
}
// The donor fit must still be exactly the narrow single-sample row this
// projection was reviewed against. A wider or changed fit fails closed.
const donorFitAgrees=()=>{
 const m=skillOf(DONOR)
 if(!m||typeof m!=='object')return false
 const slots=m.enemySlots
 return Array.isArray(m.heroes)&&m.heroes.length===1&&m.heroes[0]===HERO&&
  m.casts===DONOR_FIT_CASTS&&m.casters===1&&m.castsWithDamage===DONOR_FIT_CASTS&&
  m.intervalMs===null&&m.firstCastMs===DONOR_CLOCK_MS&&m.burst===1&&
  m.hits===6&&m.critHits===5&&
  m.damageOverAttack?.n===DONOR_DAMAGE_SAMPLES&&m.damageOverAttack?.median===DONOR_RATIO&&
  m.targetRule===null&&!!slots&&typeof slots==='object'&&
  [1,2,3,4,5].every(k=>slots[k]===1)&&slots.gorilla===DONOR_GORILLA&&
  !!m.buffs&&typeof m.buffs==='object'&&Object.keys(m.buffs).length===0
}
const sourceAgrees=()=>Object.entries(LOW_STARS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 declaredRow(def(FIVE),FIVE,FIVE_SPEC)&&replacementAgrees()&&donorFitAgrees()&&
 Object.keys(LOW_STARS).every(id=>!hasDvaSteelBarrageFittedDamageModel(Number(id)))&&
 hasDvaSteelBarrageFittedDamageModel(DONOR)
const unchangedDvaSteelBarrage=(unit,reason)=>({unit,receipt:null,reason})
export function dvaSteelBarrageLowStarFactor(skillId){
 const spec=LOW_STARS[skillId]
 if(!spec)return null
 const factor=spec.dr/DONOR_DR
 return Number.isFinite(factor)&&factor>0?factor:null
}
export function projectV41DvaSteelBarrageLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedDvaSteelBarrage(unit,'unverified-dva-steel-barrage-low-star-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'air'}))
  return unchangedDvaSteelBarrage(unit,'unverified-dva-steel-barrage-low-star-actor')
 const weapon=own(rawHero,'weapon')
 if(!Number.isSafeInteger(weapon)||weapon<0||weapon>9)
  return unchangedDvaSteelBarrage(unit,'unverified-dva-steel-barrage-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'dva-steel-barrage')
 if(!carry.ok)return unchangedDvaSteelBarrage(unit,carry.reason)
 const rows=carry.rows
 const parent=lowStarParentRow(rows,known,{name:'dva-steel-barrage',starGroup:STAR_GROUP,five:FIVE,parentSlot:2,
  replacedGroups:[EW_GROUP],accept:id=>Object.hasOwn(LOW_STARS,id)})
 if(!parent.ok)return unchangedDvaSteelBarrage(unit,parent.reason)
 const parentRow=parent.parentRow,spec=LOW_STARS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedDvaSteelBarrage(unit,'unverified-dva-steel-barrage-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedDvaSteelBarrage(unit,'unverified-dva-steel-barrage-low-star-rank')
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return s?.id===DONOR||(k&&k.g===STAR_GROUP)
 }))return unchangedDvaSteelBarrage(unit,'dva-steel-barrage-low-star-parent-already-scheduled')
 const donor=loadoutOf({id:HERO,skills:[{skillId:DONOR,skillLv:30}]})[0]
 if(donor?.id!==DONOR||donor.ratio!==DONOR_RATIO||donor.enemyCount!==DONOR_TARGETS||donor.rule!==null||
    donor.shield!==null||donor.buffs?.length!==0||donor.gorilla!==DONOR_GORILLA||
    !Object.values(donor.slots??{}).every(v=>v>0)||Object.keys(donor.slots??{}).length!==5||
    !(donor.state?.dealt>0)||!(donor.state?.taken>0)||!(donor.state?.staticDealt>0)||
    !(donor.state?.countered>=0)||donor.at!==DONOR_CLOCK_MS||donor.every!==Infinity)
  return unchangedDvaSteelBarrage(unit,'unverified-dva-steel-barrage-low-star-donor')
 const factor=dvaSteelBarrageLowStarFactor(parentRow.skillId)
 const ratio=factor===null?NaN:donor.ratio*factor
 if(!Number.isFinite(ratio)||!(ratio>0))return unchangedDvaSteelBarrage(unit,'invalid-dva-steel-barrage-low-star-ratio')
 const declared=known.get(parentRow.skillId),clockMs=declared.iv,cdMs=declared.cd
 if(clockMs!==CLOCK_MS||cdMs!==CLOCK_MS)
  return unchangedDvaSteelBarrage(unit,'unverified-dva-steel-barrage-low-star-source')
 const parentSkill={...donor,id:parentRow.skillId,at:clockMs,every:cdMs,ratio,
  slots:{...donor.slots},state:{...donor.state},buffs:[],shield:null}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,heroId:HERO,
  skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  damageRatioFactor:factor,damageRatio:ratio,donorRatio:DONOR_RATIO,clockMs,
  targetCount:DONOR_TARGETS,donorFitCasts:DONOR_FIT_CASTS,donorDamageSamples:DONOR_DAMAGE_SAMPLES,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
// A receipt may only describe a projected lower tier: the five-star 501715 is
// never a low-star receipt, and the weapon stage that replaced the family is out.
export const isDvaSteelBarrageLowStarReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&
 Number.isInteger(x.weapon)&&x.weapon>=0&&x.weapon<=9&&
 exactFactor(x.damageRatioFactor,LOW_STARS[x.skillId].dr/DONOR_DR)&&
 exactRatio(x.damageRatio,DONOR_RATIO,x.damageRatioFactor)&&x.donorRatio===DONOR_RATIO&&
 x.clockMs===CLOCK_MS&&x.targetCount===DONOR_TARGETS&&
 x.donorFitCasts===DONOR_FIT_CASTS&&x.donorDamageSamples===DONOR_DAMAGE_SAMPLES&&
 x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function dvaSteelBarrageLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (xs??[]).filter(isDvaSteelBarrageLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=Math.round(x.damageRatioFactor*10000)/100
  const head={
   en:'Star '+x.star+' base tactic (skill Lv.'+x.skillLv+'): '+pct+'% of the five-star damage ratio; star tiers replace, never add (skill-table estimate).',
   de:'Basistaktik mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): '+pct+' % des 5-Sterne-Schadensverhältnisses; Sternstufen ersetzen, addieren nie (Schätzung aus der Skilltabelle).',
   zh:x.star+'星基础战技（技能等级'+x.skillLv+'）：五星伤害系数的'+pct+'%；星级层级替换而不累加（技能表估算）。'}[l]
  // User-visible limits of the estimate. The single-sample donor, the inherited
  // target weights and the declared clock are properties of the estimate, not
  // established game rules.
  const limits={
   en:' The ratio is scaled linearly by the declared dr and no fitted data supports that linear scaling. The five-star donor 501715 was fitted from a single cast by a single caster (one damage sample, six hits, five of them critical, no measured repeat), so this tier inherits a single-sample ratio. Target selection inherits the donor weights: up to six distinct living targets, all five regular slots and Gorilla at weight 1; no per-tier candidate count is declared in the pinned dictionary and lower-star target selection was not separately validated. The declared 10000 ms source clock is used for the first cast and every repeat; the donor fitted 9090 ms with no measured repeat stays scoped to the five-star 501715. The base family is replaced by Steel Barrage II from exclusive weapon Lv. 10, so this row requires weapon 0-9. No buff, marker or child skill is projected.',
   de:' Das Verhältnis wird linear mit dem deklarierten dr skaliert; keine angepassten Daten stützen diese lineare Skalierung. Der 5-Sterne-Donor 501715 wurde aus einem einzigen Einsatz eines einzigen Zaubernden angepasst (eine Schadensstichprobe, sechs Treffer, davon fünf kritisch, keine gemessene Wiederholung); diese Stufe erbt daher ein Verhältnis aus einer einzigen Stichprobe. Die Zielwahl erbt die Donor-Gewichte: bis zu sechs verschiedene lebende Ziele, alle fünf regulären Plätze und Gorilla mit Gewicht 1; die fixierte Tabelle deklariert keine Kandidatenanzahl je Stufe und die Zielwahl niedrigerer Sterne wurde nicht gesondert validiert. Es wird der deklarierte Quell-Takt von 10000 ms für den ersten Einsatz und jede Wiederholung verwendet; die angepassten 9090 ms ohne gemessene Wiederholung bleiben auf die fünf Sterne von 501715 beschränkt. Die Basisfamilie wird ab Spezialwaffe Stufe 10 durch Stahlhagel II ersetzt, daher erfordert diese Zeile Waffe 0-9. Kein Bonus, Marker oder Kind-Skill wird projiziert.',
   zh:' 系数按声明 dr 线性缩放，目前没有任何拟合数据支持这一线性假设。五星 donor 501715 仅由单次施放、单名施放者拟合得到（1 个伤害样本、6 次命中、其中 5 次暴击、无实测重复间隔），因此本星级继承的是单样本系数。目标选择继承 donor 权重：最多 6 个不同的存活目标，五个常规位置与 Gorilla 权重均为 1；固定字典未声明各星级的候选数，低星目标选择亦未经单独验证。首次施放与每次重复均使用声明的 10000 ms 源表时钟；donor 拟合的 9090 ms 且无实测重复，仍仅适用于五星 501715。基础系列自专武 10 级起被钢铁雨帘Ⅱ型替换，因此本行要求专武 0–9 级。不投影任何增益、标记或子技能。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+limits+fixedReferenceDisclosure(l,true)
 })
}
