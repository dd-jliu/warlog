// Sarah base Airspace Supremacy (502710-502714): a V4.1-only table projection
// of both source branches. The carried lower-star tactic has no measured
// skill-model row, so it is compiled from its declared star tier using the
// already-fitted five-star 502715 as donor.
//   Enemy branch (source effect 50271x1): ratio = fitted five-star ratio *
//   (declared dp0 base / five-star dp0 base 1.844). The source enemy effect
//   fires the same-star Phantom Shot bullet (pvp_bullet 50270x), so the factor
//   is the declared dp0 base, not the tactic row dr or the normal row dr.
//   Ally branch (source effect 50271x0): the star's own lw_buff row 50271x,
//   para "75151;base;0.001", lasting 10000 ms (lw_buff.buff_time). The base is
//   the source value, not a value derived from the donor's fitted 0.15.
// The dp0 per-level terms and the para per-level term 0.001 are declared but
// not applied: both branches are level-invariant tier estimates. Star tiers
// replace, never add. The clock is the declared source clock (10000 ms first
// and repeat); the donor's fitted 9090 ms stays scoped to the five-star 502715.
// Marker recipient weights, count and self weight inherit the fitted donor.
// The engine's Aircraft-only recipient exclusion is keyed to the exact
// five-star marker 502715 and does not cover these projected markers.
// This projects the enemy-branch damage and the ally buff only; it is not the
// skill's total damage. Pinned 1.0.328 declares no Sarah unique-weapon row and
// no exclusive-weapon family, so no weapon gate is applied and any Sarah row
// outside the four base groups abstains. Five-star 502715, the existing
// 10-second ally window, the submax amount estimate, V4 and Fit are unchanged.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {loadoutOf} from './sim4.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow,exactFactor,exactRatio,fixedReferenceDisclosure} from './sim41-low-star-guards.js'

const HERO=50027,KIND='sarah-airspace-supremacy-low-star-tactic',STAR_GROUP=502710,FIVE=502715
const BASE_GROUPS=[502700,502710,502720,502730]
const STAT=75151,CLOCK_MS=10000,BUFF_MS=10000
const FIVE_DP0=1.844,DONOR_RATIO=1.402,DONOR_CLOCK_MS=9090,DONOR_BUFF_MS=10000,DONOR_BUFF=0.15
const DONOR_TARGETS=6,DONOR_GORILLA=49,DONOR_ENEMY_SLOTS=[82,86,87,82,88],DONOR_ALLY_SLOTS=[94,90,83,88,7]
const DONOR_SELF_WEIGHT=89,DONOR_MARKER_COUNT=5,DONOR_DAMAGE_SAMPLES=281
// dp0 / dp1 are the compact dictionary's declared damage and buff parameter
// pairs; buffBase is the pinned lw_buff.para base for the star's own buff row.
const LOW_STARS={
 502710:{star:0,nr:1,ml:1,dr:1,dp0:0.488,dp0Step:0.009,dpBuff:0.06,buffBase:0.045},
 502711:{star:1,nr:6,ml:1,dr:1.3,dp0:0.635,dp0Step:0.012,dpBuff:0.06,buffBase:0.070},
 502712:{star:2,nr:11,ml:5,dr:1.3,dp0:0.832,dp0Step:0.015,dpBuff:0.09,buffBase:0.070},
 502713:{star:3,nr:16,ml:10,dr:1.7,dp0:1.088,dp0Step:0.02,dpBuff:0.09,buffBase:0.095},
 502714:{star:4,nr:21,ml:20,dr:1.7,dp0:1.425,dp0Step:0.026,dpBuff:0.12,buffBase:0.095},
}
const FIVE_SPEC={star:5,nr:26,ml:30,dr:2.2,dp0:FIVE_DP0,dp0Step:0.034,dpBuff:0.12}
const SOURCE_NOTE='V4.1 table projection of Sarah base Airspace Supremacy lower stars 502710-502714. Enemy branch: ratio = fitted five-star 502715 damageOverAttack median 1.402 * (declared dp0 base / five-star dp0 base 1.844); declared dp0 bases 0.488/0.635/0.832/1.088/1.425 for 502710-502714. The source enemy effect 50271x1 fires the same-star Phantom Shot bullet (pvp_bullet 50270x), so the factor is the declared dp0 base, not the tactic row dr or the normal row dr. Ally branch: the star own lw_buff row 50271x with para 75151;base;0.001, base 0.045/0.070/0.070/0.095/0.095, lasting 10000 ms (lw_buff.buff_time); the base is the source value and is not derived from the donor fitted 0.15. The dp0 per-level terms (0.009/0.012/0.015/0.020/0.026) and the para per-level term 0.001 are declared but not applied, so both branches are level-invariant tier estimates; star tiers replace, never add. The declared 10000 ms source clock is used for the first cast and every repeat; the donor fitted 9090 ms stays scoped to the five-star 502715. Target selection inherits the fitted donor weights (five regular slots and Gorilla, up to six distinct living targets, rule null) and the marker recipient weights, count and self weight inherit the fitted donor marker; the engine Aircraft-only recipient exclusion is keyed to the exact five-star marker 502715 and does not cover these projected markers. This projects the enemy-branch damage and the ally buff only; it is not the skill total damage. Pinned 1.0.328 declares no Sarah unique-weapon row and no exclusive-weapon family, so no weapon gate is applied. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
// Everything outside the declared tactic shape must stay absent: no basic
// attack, child, trigger, selector or fallback field on this family.
const ABSENT=['na','tt','tp','tg','pv','pp','pc','pn','ob','ap','apt','cc','ci','op','fc','bc','bp','oc']
function declaredRow(r,id,spec){
 if(!(!!r&&typeof r==='object'&&r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&
  r.nr===spec.nr&&r.dr===spec.dr&&r.at===2&&r.iv===CLOCK_MS&&r.cd===CLOCK_MS&&r.rg===50&&r.pr===2&&
  r.dt===5&&r.bf===String(id)&&r.tc==='3'&&Array.isArray(r.dp)&&r.dp.length===3&&
  ABSENT.every(k=>r[k]===undefined)))return false
 const [dmg,buff,extra]=r.dp
 return Array.isArray(dmg)&&dmg.length===2&&dmg[0]===spec.dp0&&dmg[1]===spec.dp0Step&&
  Array.isArray(buff)&&buff.length===2&&buff[0]===spec.dpBuff&&buff[1]===0.001&&
  Array.isArray(extra)&&extra.length===2&&extra[0]===9&&extra[1]===0
}
export const hasSarahAirspaceFittedDamageModel=id=>{
 const m=skillOf(id)
 return !!m&&typeof m==='object'&&Object.hasOwn(m,'damageOverAttack')&&
  m.damageOverAttack!==null&&typeof m.damageOverAttack==='object'&&
  Number.isFinite(m.damageOverAttack.median)
}
// The donor fit must still be exactly the row this projection was reviewed
// against. A wider or changed fit fails closed.
const donorFitAgrees=()=>{
 const m=skillOf(FIVE)
 if(!m||typeof m!=='object')return false
 const slots=m.enemySlots,buff=m.buffs?.[FIVE]
 return Array.isArray(m.heroes)&&m.heroes.length===1&&m.heroes[0]===HERO&&
  m.firstCastMs===DONOR_CLOCK_MS&&m.intervalMs===DONOR_CLOCK_MS&&m.targetRule===null&&
  m.damageOverAttack?.n===DONOR_DAMAGE_SAMPLES&&m.damageOverAttack?.median===DONOR_RATIO&&
  !!slots&&typeof slots==='object'&&DONOR_ENEMY_SLOTS.every((v,k)=>slots[k+1]===v)&&slots.gorilla===DONOR_GORILLA&&
  !!m.buffs&&typeof m.buffs==='object'&&Object.keys(m.buffs).length===1&&
  buff?.durationMs===DONOR_BUFF_MS&&buff.perCast===DONOR_MARKER_COUNT&&
  Object.keys(buff.effects??{}).length===1&&buff.effects?.[STAT]?.value===DONOR_BUFF
}
const sourceAgrees=()=>Object.entries(LOW_STARS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 declaredRow(def(FIVE),FIVE,FIVE_SPEC)&&donorFitAgrees()&&
 // No Sarah exclusive-weapon family exists in the pinned catalog: a row outside
 // the four base groups would make this base-only projection unverifiable.
 source().every(r=>BASE_GROUPS.includes(r.g))&&
 Object.keys(LOW_STARS).every(id=>!hasSarahAirspaceFittedDamageModel(Number(id)))&&
 hasSarahAirspaceFittedDamageModel(FIVE)
const unchangedSarahAirspace=(unit,reason)=>({unit,receipt:null,reason})
// The declared source contract this projection was reviewed against. Only the
// pinned-table audit reads it; nothing in the schedule depends on this export.
export const sarahAirspaceLowStarSource=Object.freeze({
  sourceVersion:'1.0.328',heroId:HERO,starGroup:STAR_GROUP,five:FIVE,clockMs:CLOCK_MS,
  buffDurationMs:BUFF_MS,buffStat:STAT,fiveDp0:FIVE_DP0,
  tiers:Object.freeze(Object.entries(LOW_STARS).map(([id,spec])=>Object.freeze({
    skillId:Number(id),star:spec.star,nr:spec.nr,ml:spec.ml,dr:spec.dr,dp0:spec.dp0,dp0Step:spec.dp0Step,
    dpBuff:spec.dpBuff,buffId:Number(id),buffBase:spec.buffBase,
    allyEffectId:Number(id)*10,enemyEffectId:Number(id)*10+1,enemyBulletId:502700+spec.star})))
})
export function sarahAirspaceLowStarFactor(skillId){
 const spec=LOW_STARS[skillId]
 if(!spec)return null
 const factor=spec.dp0/FIVE_DP0
 return Number.isFinite(factor)&&factor>0?factor:null
}
export function projectV41SarahAirspaceLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedSarahAirspace(unit,'unverified-sarah-airspace-low-star-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'air'}))
  return unchangedSarahAirspace(unit,'unverified-sarah-airspace-low-star-actor')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'sarah-airspace')
 if(!carry.ok)return unchangedSarahAirspace(unit,carry.reason)
 const rows=carry.rows
 const parent=lowStarParentRow(rows,known,{name:'sarah-airspace',starGroup:STAR_GROUP,five:FIVE,parentSlot:2,
  replacedGroups:[],accept:id=>Object.hasOwn(LOW_STARS,id)})
 if(!parent.ok)return unchangedSarahAirspace(unit,parent.reason)
 const parentRow=parent.parentRow,spec=LOW_STARS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedSarahAirspace(unit,'unverified-sarah-airspace-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedSarahAirspace(unit,'unverified-sarah-airspace-low-star-rank')
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return s?.id===FIVE||(k&&k.g===STAR_GROUP)
 }))return unchangedSarahAirspace(unit,'sarah-airspace-low-star-parent-already-scheduled')
 const donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 const marker=donor?.buffs?.[0]
 if(donor?.id!==FIVE||donor.ratio!==DONOR_RATIO||donor.enemyCount!==DONOR_TARGETS||donor.rule!==null||
  donor.shield!==null||donor.gorilla!==DONOR_GORILLA||donor.buffs?.length!==1||donor.at!==DONOR_CLOCK_MS||
  donor.every!==DONOR_CLOCK_MS||!donor.slots||typeof donor.slots!=='object'||
  DONOR_ENEMY_SLOTS.some((v,k)=>donor.slots[k+1]!==v)||
  !(donor.state?.dealt>0)||!(donor.state?.taken>0)||!(donor.state?.staticDealt>0)||!(donor.state?.countered>=0)||
  marker?.id!==FIVE||marker.every!==DONOR_BUFF_MS||marker.onEnemy!==false||marker.count!==DONOR_MARKER_COUNT||
  marker.selfWeight!==DONOR_SELF_WEIGHT||!(marker.slots instanceof Map)||marker.slots.size!==5||
  DONOR_ALLY_SLOTS.some((v,k)=>marker.slots.get(k+1)!==v)||
  !(marker.effects instanceof Map)||marker.effects.size!==1||marker.effects.get(STAT)!==DONOR_BUFF)
  return unchangedSarahAirspace(unit,'unverified-sarah-airspace-low-star-donor')
 const factor=sarahAirspaceLowStarFactor(parentRow.skillId)
 const ratio=factor===null?NaN:donor.ratio*factor
 if(!Number.isFinite(ratio)||!(ratio>0))return unchangedSarahAirspace(unit,'invalid-sarah-airspace-low-star-ratio')
 const declared=known.get(parentRow.skillId),clockMs=declared.iv,cdMs=declared.cd
 if(clockMs!==CLOCK_MS||cdMs!==CLOCK_MS||!(spec.buffBase>0)||!(spec.buffBase<1))
  return unchangedSarahAirspace(unit,'unverified-sarah-airspace-low-star-source')
 const projectedMarker={...marker,id:parentRow.skillId,every:BUFF_MS,
  slots:new Map(marker.slots),effects:new Map([[STAT,spec.buffBase]])}
 const parentSkill={...donor,id:parentRow.skillId,at:clockMs,every:cdMs,ratio,
  slots:{...donor.slots},state:{...donor.state},buffs:[projectedMarker],shield:null}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,heroId:HERO,
  skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,parentScheduled:true,
  damageRatioFactor:factor,damageRatio:ratio,donorRatio:donor.ratio,clockMs,
  dp0:spec.dp0,donorDp0:FIVE_DP0,targetCount:DONOR_TARGETS,donorDamageSamples:DONOR_DAMAGE_SAMPLES,
  buffId:parentRow.skillId,buffStat:STAT,buffAmount:spec.buffBase,buffDurationMs:BUFF_MS,
  donorBuffAmount:DONOR_BUFF,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
// A receipt may only describe a projected lower tier: the five-star 502715 is
// never a low-star receipt, and no weapon value qualifies or disqualifies one.
export const isSarahAirspaceLowStarReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&
 exactFactor(x.damageRatioFactor,LOW_STARS[x.skillId].dp0/FIVE_DP0)&&
 exactRatio(x.damageRatio,DONOR_RATIO,x.damageRatioFactor)&&x.donorRatio===DONOR_RATIO&&
 x.clockMs===CLOCK_MS&&x.dp0===LOW_STARS[x.skillId].dp0&&x.donorDp0===FIVE_DP0&&
 x.targetCount===DONOR_TARGETS&&x.donorDamageSamples===DONOR_DAMAGE_SAMPLES&&
 x.buffId===x.skillId&&x.buffStat===STAT&&x.buffAmount===LOW_STARS[x.skillId].buffBase&&
 x.buffDurationMs===BUFF_MS&&x.donorBuffAmount===DONOR_BUFF&&
 x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function sarahAirspaceLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (xs??[]).filter(isSarahAirspaceLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=Math.round(x.damageRatioFactor*10000)/100
  const buff=Math.round(x.buffAmount*10000)/100
  const head={
   en:'Star '+x.star+' base tactic (skill Lv.'+x.skillLv+'): '+pct+'% of the five-star enemy-branch damage ratio, plus a +'+buff+'% ally attack buff for 10 seconds (skill-table estimate).',
   de:'Basistaktik mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): '+pct+' % des 5-Sterne-Schadensverhältnisses des Gegnerzweigs, dazu +'+buff+' % Angriff für Verbündete über 10 Sekunden (Schätzung aus der Skilltabelle).',
   zh:x.star+'星基础战技（技能等级'+x.skillLv+'）：敌方分支伤害系数为五星的'+pct+'%，并为友军提供 +'+buff+'% 攻击增益，持续 10 秒（技能表估算）。'}[l]
  // User-visible limits of the estimate. The dp0 basis, the source buff base,
  // the inherited weights and the missing recipient exclusion are properties of
  // the estimate, not established game rules.
  const limits={
   en:' The enemy factor is the declared dp0 base against the five-star dp0 base 1.844, because the source enemy effect fires the same-star Phantom Shot bullet; neither the tactic dr nor the normal dr is used. The ally buff uses the star own lw_buff.para base, not the donor fitted 0.15. The dp0 and para per-level terms are declared but not applied, so both branches are level-invariant; star tiers replace, never add. This is the projected enemy-branch damage and ally buff only, not the skill total damage. Target selection and marker recipients inherit the fitted five-star weights and were not validated for lower stars; the engine Aircraft-only recipient exclusion is keyed to the five-star marker 502715 and does not cover this marker. The declared 10000 ms source clock is used for the first cast and every repeat; the donor fitted 9090 ms stays scoped to 502715. No weapon gate is applied: the pinned source has no Sarah exclusive-weapon family.',
   de:' Der Gegnerfaktor ist die deklarierte dp0-Basis gegen die 5-Sterne-dp0-Basis 1.844, da der Quell-Gegnereffekt das gleichstufige Phantomschuss-Projektil abfeuert; weder das Taktik-dr noch das Normalangriff-dr wird verwendet. Der Verbündetenbonus nutzt die eigene lw_buff.para-Basis des Sterns, nicht die angepassten 0.15 des Donors. Die Stufenwerte von dp0 und para sind deklariert, werden aber nicht angewendet, beide Zweige sind also stufeninvariant; Sternstufen ersetzen, addieren nie. Dies ist nur der projizierte Schaden des Gegnerzweigs und der Verbündetenbonus, nicht der Gesamtschaden der Fertigkeit. Zielwahl und Bonusempfänger erben die angepassten 5-Sterne-Gewichte und wurden für niedrigere Sterne nicht validiert; der Aircraft-Ausschluss des Empfängers ist auf den 5-Sterne-Marker 502715 festgelegt und deckt diesen Marker nicht ab. Es wird der deklarierte Quell-Takt von 10000 ms für den ersten Einsatz und jede Wiederholung verwendet; die angepassten 9090 ms bleiben auf 502715 beschränkt. Keine Waffenbedingung: die fixierte Quelle hat keine Sarah-Spezialwaffenfamilie.',
   zh:' 敌方系数取声明的 dp0 基数与五星 dp0 基数 1.844 之比，因为源表敌方效果发射同星影袭射击弹体；不使用战技 dr 或普攻 dr。友方增益取该星级自身的 lw_buff.para 基数，而非 donor 拟合的 0.15。dp0 与 para 的每级增量仅声明而不套用，因此两个分支均为等级不变的星级估算；星级层级替换而不累加。本项仅为敌方分支伤害与友方增益的投影，不代表该技能的总伤害。目标选择与增益受体继承五星拟合权重，低星未单独验证；引擎中仅限空军的受体排除规则绑定五星标记 502715，不覆盖本标记。首次施放与每次重复均使用声明的 10000 ms 源表时钟；donor 拟合的 9090 ms 仅适用于 502715。不设专武条件：固定源表中不存在 Sarah 专武系列。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+limits+fixedReferenceDisclosure(l,true)
 })
}
