// Williams base Iron Will, three- and four-star (500713, 500714): a V4.1-only
// table projection. The carried lower-star tactic has no measured skill-model
// row, so it is compiled from the pinned source tables using the already-fitted
// five-star 500715 as donor.
//   Buff-only family: the source effect 50071x0 is a single ally marker write,
//   so the projected row deals no damage (ratio 0, enemyCount 0, no dr scaling).
//   Amount: the star's own lw_buff.para "75251;base;0.005", read as
//   base + 0.005 * carried skill level (0.255..0.300 for 500713 Lv1-10,
//   0.355..0.450 for 500714 Lv1-20). The donor's fitted 0.5 is not used.
//   Duration: lw_buff.buff_time 8000 ms for both tiers; the donor's fitted
//   19390 ms is not inherited. Clock: the declared source clock, 10000 ms for
//   the first cast and every repeat; the donor's fitted 9090 ms first cast stays
//   scoped to 500715.
//   Recipients: the source declares pos_condition 0 (no position restriction)
//   for these tiers, unlike the two-front code of 500710-500712. The marker
//   therefore inherits the fitted 500715 template (five ally slots at
//   3/1/4/4/4, count 5, self weight 4). That lower-star recipient scope is
//   adopted from the donor and was not independently validated.
// The base family is replaced by 500750 from EW10 and by 500770 at EW30, so a
// carried 500713/500714 row requires weapon 0..9. The zero-, one- and two-star
// estimates (sim41-williams-low-iron-will.js, sim41-williams-base-iron-will.js),
// the fitted five-star 500715, the exclusive-weapon families, V4 and Fit are
// unchanged, and this projection abstains when one of them already compiled a
// 500710/500750/500770-group row. Skill-table estimate, not report-confirmed.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {loadoutOf} from './sim4.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow,fixedReferenceDisclosure} from './sim41-low-star-guards.js'

const HERO=50007,KIND='williams-base-iron-will-low-star-tactic',STAR_GROUP=500710,FIVE=500715
const REPLACED=[500750,500770]
const STAT=75251,CLOCK_MS=10000,WINDOW_MS=8000,GROWTH_BPS=50
const DONOR_AT_MS=9090,DONOR_EVERY_MS=10000,DONOR_BUFF_MS=10000,DONOR_BUFF=0.5
const DONOR_MARKER_COUNT=5,DONOR_SELF_WEIGHT=4,DONOR_ALLY_SLOTS=[3,1,4,4,4]
const DONOR_FIT_CASTS=4,DONOR_FIT_CASTERS=3,DONOR_BUFF_SAMPLES=23,DONOR_PER_CAST=6
// dp0 / dp1 are the compact dictionary's declared amount and duration pairs;
// baseBps is the pinned lw_buff.para intercept in basis points.
const LOW_STARS={
 500713:{star:3,nr:16,ml:10,dr:1,dp0:0.25,dp0Step:0.005,dur:8,baseBps:2500},
 500714:{star:4,nr:21,ml:20,dr:1,dp0:0.35,dp0Step:0.005,dur:8,baseBps:3500},
}
const FIVE_SPEC={star:5,nr:26,ml:30,dr:1,dp0:0.35,dp0Step:0.005,dur:10}
const SOURCE_NOTE='V4.1 table projection of Williams base Iron Will three- and four-star rows 500713 and 500714. Buff-only family: the source effect 50071x0 is one ally marker write, so the projected row has ratio 0, enemyCount 0 and no dr scaling. Amount = the star own lw_buff.para intercept plus 0.005 per carried skill level (0.25 + 0.005 * level for 500713 Lv1-10, 0.35 + 0.005 * level for 500714 Lv1-20); the donor fitted 0.5 is not used. Duration = lw_buff.buff_time 8000 ms for both tiers; the donor fitted 19390 ms is not inherited. Clock = the declared source clock 10000 ms for the first cast and every repeat; the donor fitted 9090 ms first cast stays scoped to 500715. The source declares pos_condition 0 for these tiers, so the marker inherits the fitted five-star 500715 template (five ally slots at weights 3/1/4/4/4, count 5, self weight 4); that lower-star recipient scope is adopted from the donor and was not independently validated. Carried 500713/500714 implies exclusive weapon 0-9: the pinned unique-weapon rows replace 500710 with 500750 at weapon level 10 and 500750 with 500770 at level 30. The zero-, one- and two-star estimates and the fitted five-star 500715 are unchanged. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
// Everything outside the declared tactic shape must stay absent: no basic
// attack, child, trigger, selector or fallback field on this family.
const ABSENT=['na','tt','tp','tg','pv','pp','ob','ap','apt','cc','ci','op','fc','bc','bp']
function declaredRow(r,id,spec){
 if(!(!!r&&typeof r==='object'&&r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&
  r.nr===spec.nr&&r.dr===spec.dr&&r.at===2&&r.iv===CLOCK_MS&&r.cd===CLOCK_MS&&r.rg===40&&r.pr===2&&
  r.dt===5&&r.oc==='1'&&r.bf===String(id)&&Array.isArray(r.dp)&&r.dp.length===2&&
  ABSENT.every(k=>r[k]===undefined)))return false
 // Stars 0-2 declare the two-front position code pc "7" / pn "2"; stars 3-5
 // declare no position code at all (source pos_condition 0).
 if(spec.star<=2?!(r.pc==='7'&&r.pn==='2'):!(r.pc===undefined&&r.pn===undefined))return false
 const [amount,duration]=r.dp
 return Array.isArray(amount)&&amount.length===2&&amount[0]===spec.dp0&&amount[1]===spec.dp0Step&&
  Array.isArray(duration)&&duration.length===2&&duration[0]===spec.dur&&duration[1]===0
}
export const hasWilliamsBaseIronWillFittedModel=id=>{
 const m=skillOf(id)
 return !!m&&typeof m==='object'&&Object.hasOwn(m,'buffs')&&m.buffs!==null&&typeof m.buffs==='object'
}
// The donor fit must still be exactly the narrow buff-only row this projection
// was reviewed against. A wider or changed fit fails closed.
const donorFitAgrees=()=>{
 const m=skillOf(FIVE)
 if(!m||typeof m!=='object')return false
 const buff=m.buffs?.[FIVE],slots=buff?.allySlots
 return Array.isArray(m.heroes)&&m.heroes.length===1&&m.heroes[0]===HERO&&
  m.casts===DONOR_FIT_CASTS&&m.casters===DONOR_FIT_CASTERS&&m.castsWithDamage===0&&m.hits===0&&
  m.intervalMs===DONOR_AT_MS&&m.firstCastMs===DONOR_AT_MS&&m.burst===1&&m.targetRule===null&&
  m.damageOverAttack?.n===0&&m.damageOverAttack?.median===null&&
  !!m.buffs&&typeof m.buffs==='object'&&Object.keys(m.buffs).length===1&&
  buff?.n===DONOR_BUFF_SAMPLES&&buff.removes===0&&buff.durationMs===DONOR_BUFF_MS&&
  buff.perCast===DONOR_PER_CAST&&!!slots&&typeof slots==='object'&&
  DONOR_ALLY_SLOTS.every((v,k)=>slots[k+1]===v)&&
  Object.keys(buff.effects??{}).length===1&&buff.effects?.[STAT]?.value===DONOR_BUFF
}
// The weapon gate rests on these source rows: the exclusive-weapon tactics are
// separate groups that replace the base family.
const replacementAgrees=()=>REPLACED.every(g=>def(g)?.g===g&&def(g)?.bf==='500750'&&
 def(g)?.pr===2&&def(g)?.iv===CLOCK_MS)&&def(500710)?.g===STAR_GROUP
const sourceAgrees=()=>Object.entries(LOW_STARS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 declaredRow(def(FIVE),FIVE,FIVE_SPEC)&&donorFitAgrees()&&replacementAgrees()&&
 Object.keys(LOW_STARS).every(id=>!hasWilliamsBaseIronWillFittedModel(Number(id)))&&
 hasWilliamsBaseIronWillFittedModel(FIVE)
const unchangedWilliamsIronWill=(unit,reason)=>({unit,receipt:null,reason})
// The declared source contract this projection was reviewed against. Only the
// pinned-table audit reads it; nothing in the schedule depends on this export.
export const williamsBaseIronWillLowStarSource=Object.freeze({
  sourceVersion:'1.0.328',heroId:HERO,starGroup:STAR_GROUP,five:FIVE,clockMs:CLOCK_MS,
  buffDurationMs:WINDOW_MS,buffStat:STAT,growthBps:GROWTH_BPS,replacedGroups:Object.freeze([...REPLACED]),
  tiers:Object.freeze(Object.entries(LOW_STARS).map(([id,spec])=>Object.freeze({
    skillId:Number(id),star:spec.star,nr:spec.nr,ml:spec.ml,dr:spec.dr,dp0:spec.dp0,dp0Step:spec.dp0Step,
    dur:spec.dur,buffId:Number(id),baseBps:spec.baseBps,allyEffectId:Number(id)*10})))
})
// Integer basis points: the declared intercept plus 0.5 percentage points
// (50 bps) per carried level, the convention of the existing two-star rule.
export function williamsBaseIronWillLowStarDefenseBps(skillId,skillLv){
 const spec=LOW_STARS[skillId]
 if(!spec||!Number.isSafeInteger(skillLv)||skillLv<1||skillLv>spec.ml)return null
 return spec.baseBps+GROWTH_BPS*skillLv
}
export function projectV41WilliamsBaseIronWillLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedWilliamsIronWill(unit,'unverified-williams-base-iron-will-low-star-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'tank'}))
  return unchangedWilliamsIronWill(unit,'unverified-williams-base-iron-will-low-star-actor')
 const weapon=own(rawHero,'weapon')
 if(!Number.isSafeInteger(weapon)||weapon<0||weapon>9)
  return unchangedWilliamsIronWill(unit,'unverified-williams-base-iron-will-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'williams-base-iron-will')
 if(!carry.ok)return unchangedWilliamsIronWill(unit,carry.reason)
 const rows=carry.rows
 const parent=lowStarParentRow(rows,known,{name:'williams-base-iron-will',starGroup:STAR_GROUP,five:FIVE,
  parentSlot:2,replacedGroups:REPLACED,accept:id=>Object.hasOwn(LOW_STARS,id)})
 if(!parent.ok)return unchangedWilliamsIronWill(unit,parent.reason)
 const parentRow=parent.parentRow,spec=LOW_STARS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedWilliamsIronWill(unit,'unverified-williams-base-iron-will-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedWilliamsIronWill(unit,'unverified-williams-base-iron-will-low-star-rank')
 // The zero-, one- and two-star estimates and the five-star row compile their
 // own 500710-group skill; never schedule a second one on the same unit.
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return s?.id===FIVE||(k&&(k.g===STAR_GROUP||REPLACED.includes(k.g)))
 }))return unchangedWilliamsIronWill(unit,'williams-base-iron-will-low-star-parent-already-scheduled')
 const donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 const marker=donor?.buffs?.[0]
 if(donor?.id!==FIVE||donor.ratio!==0||donor.enemyCount!==0||donor.gorilla!==0||donor.rule!==null||
  donor.shield!==null||donor.buffs?.length!==1||donor.at!==DONOR_AT_MS||donor.every!==DONOR_EVERY_MS||
  !donor.slots||typeof donor.slots!=='object'||Object.keys(donor.slots).length!==0||
  !(donor.state?.dealt>0)||!(donor.state?.taken>0)||!(donor.state?.staticDealt>0)||!(donor.state?.countered>=0)||
  marker?.id!==FIVE||marker.every!==DONOR_BUFF_MS||marker.onEnemy!==false||marker.count!==DONOR_MARKER_COUNT||
  marker.selfWeight!==DONOR_SELF_WEIGHT||!(marker.slots instanceof Map)||marker.slots.size!==5||
  DONOR_ALLY_SLOTS.some((v,k)=>marker.slots.get(k+1)!==v)||
  !(marker.effects instanceof Map)||marker.effects.size!==1||marker.effects.get(STAT)!==DONOR_BUFF)
  return unchangedWilliamsIronWill(unit,'unverified-williams-base-iron-will-low-star-donor')
 const defenseBps=williamsBaseIronWillLowStarDefenseBps(parentRow.skillId,parentRow.skillLv)
 if(defenseBps===null)return unchangedWilliamsIronWill(unit,'invalid-williams-base-iron-will-low-star-amount')
 const declared=known.get(parentRow.skillId),clockMs=declared.iv,cdMs=declared.cd
 if(clockMs!==CLOCK_MS||cdMs!==CLOCK_MS||spec.dur*1000!==WINDOW_MS)
  return unchangedWilliamsIronWill(unit,'unverified-williams-base-iron-will-low-star-source')
 const projectedMarker={...marker,id:parentRow.skillId,every:WINDOW_MS,
  slots:new Map(marker.slots),effects:new Map([[STAT,defenseBps/10000]])}
 const parentSkill={...donor,id:parentRow.skillId,at:clockMs,every:cdMs,ratio:0,enemyCount:0,
  slots:{},state:{...donor.state},buffs:[projectedMarker],shield:null}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,heroId:HERO,
  skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  defenseBps,buffAmount:defenseBps/10000,buffId:parentRow.skillId,buffStat:STAT,buffDurationMs:WINDOW_MS,
  clockMs,recipientCount:DONOR_MARKER_COUNT,donorBuffAmount:DONOR_BUFF,donorBuffDurationMs:DONOR_BUFF_MS,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
// A receipt may only describe a projected three- or four-star tier: the
// five-star 500715 and the zero-, one- and two-star rows are never low-star
// receipts, and no weapon value outside 0..9 qualifies one.
export const isWilliamsBaseIronWillLowStarReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&
 Number.isInteger(x.weapon)&&x.weapon>=0&&x.weapon<=9&&
 Number.isSafeInteger(x.defenseBps)&&x.defenseBps===LOW_STARS[x.skillId].baseBps+GROWTH_BPS*x.skillLv&&
 x.buffAmount===x.defenseBps/10000&&x.buffId===x.skillId&&x.buffStat===STAT&&
 x.buffDurationMs===WINDOW_MS&&x.clockMs===CLOCK_MS&&x.recipientCount===DONOR_MARKER_COUNT&&
 x.donorBuffAmount===DONOR_BUFF&&x.donorBuffDurationMs===DONOR_BUFF_MS&&
 x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function williamsBaseIronWillLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 const percent=new Intl.NumberFormat(l,{style:'percent',maximumFractionDigits:1})
 return (xs??[]).filter(isWilliamsBaseIronWillLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=percent.format(x.defenseBps/10000)
  const head={
   en:'Star '+x.star+' base tactic (skill Lv.'+x.skillLv+'): +'+pct+' defense for allied heroes for 8 seconds (skill-table estimate).',
   de:'Basistaktik mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): +'+pct+' Verteidigung für verbündete Helden über 8 Sekunden (Schätzung aus der Skilltabelle).',
   zh:x.star+'星基础战技（技能等级'+x.skillLv+'）：为友方英雄提供 +'+pct+' 防御，持续 8 秒（技能表估算）。'}[l]
  // User-visible limits of the estimate. The level-scaled amount, the source
  // duration, the donor-inherited recipients and the weapon boundary are
  // properties of the estimate, not established game rules.
  const limits={
   en:' The amount is the star own lw_buff.para intercept plus 0.5 percentage points per carried skill level; the donor fitted 0.50 is not used. The 8000 ms duration is the source lw_buff.buff_time; the donor fitted 19390 ms is not inherited. This is a buff-only family: no damage branch, no dr scaling. The source declares no position restriction for this tier, so recipients inherit the fitted five-star 500715 marker (five ally slots, self weight 4); that lower-star recipient scope is adopted from the donor and was not independently validated. The declared 10000 ms source clock is used for the first cast and every repeat; the donor fitted 9090 ms stays scoped to 500715. The base family is replaced from exclusive weapon Lv. 10, so this row requires weapon 0-9.',
   de:' Der Wert ist der eigene lw_buff.para-Achsenabschnitt des Sterns plus 0,5 Prozentpunkte je getragener Skill-Stufe; die angepassten 0.50 des Donors werden nicht verwendet. Die Dauer von 8000 ms ist der Quellwert lw_buff.buff_time; die angepassten 19390 ms des Donors werden nicht übernommen. Dies ist eine reine Bonusfamilie: kein Schadenszweig, keine dr-Skalierung. Die Quelle deklariert für diese Stufe keine Positionsbeschränkung, daher erben die Empfänger den angepassten 5-Sterne-Marker 500715 (fünf Verbündetenplätze, Eigengewicht 4); dieser Empfängerumfang niedrigerer Sterne stammt vom Donor und wurde nicht unabhängig validiert. Es wird der deklarierte Quell-Takt von 10000 ms für den ersten Einsatz und jede Wiederholung verwendet; die angepassten 9090 ms bleiben auf 502715 beschränkt. Die Basisfamilie wird ab Spezialwaffe Stufe 10 ersetzt, daher erfordert diese Zeile Waffe 0-9.',
   zh:' 数值取该星级自身的 lw_buff.para 截距加每级携带技能等级 0.5 个百分点；不使用 donor 拟合的 0.50。8000 ms 持续时间取源表 lw_buff.buff_time；不继承 donor 拟合的 19390 ms。本系列为纯增益：无伤害分支、无 dr 缩放。源表对该星级未声明位置限制，因此受体继承五星 500715 的拟合标记（五个友军位置、自身权重 4）；该低星受体范围取自 donor，未经独立验证。首次施放与每次重复均使用声明的 10000 ms 源表时钟；donor 拟合的 9090 ms 仅适用于 502715。基础系列自专武 10 级起被替换，因此本行要求专武 0–9 级。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+limits+fixedReferenceDisclosure(l,false)
 })
}
