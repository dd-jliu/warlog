// Williams base Iron Will, zero-, one- and two-star (500710, 500711, 500712):
// a V4.1-only table projection under the 2026-12-29 fixed-formula ruling. The
// report / peer / opening-speed proof gates of the earlier estimates are gone:
// no opened report, no regular-slot proof and no tactic-speed proof is read.
//   Buff-only family: the source effect 50071x0 is a front-row ally marker
//   write, so the projected row deals no damage (ratio 0, enemyCount 0).
//   Amount: the star's own lw_buff.para intercept plus 0.5 percentage points
//   (50 bps) per carried skill level: 1500 + 50*L for 500710 (L1: 1550),
//   2500 + 50*L for 500711 (L1: 2550) and 500712 (L1-5: 2550..2750).
//   Duration: lw_buff.buff_time 6000 ms for stars 0-1 and 8000 ms for star 2.
//   Recipients: the source two-front position code pc "7" / pn "2" - allied
//   slots 1 and 2, count 2, self weight 0.
//   Clock: the declared source clock 10000 ms for the first cast and every
//   repeat. An explicit opening tactic-speed writer 75750 of exactly +10% on
//   the original roster actor gives the deterministic 9090 ms clock; an absent
//   or zero writer keeps 10000 ms, and any other writer value abstains.
// The base family is replaced by 500750 from EW10 and by 500770 at EW30, so a
// carried 500710-500712 row requires weapon 0..9. The three- and four-star
// module (sim41-williams-base-iron-will-low-star.js), the fitted five-star
// 500715, V4 and Fit are unchanged, and this projection abstains when a
// 500710/500750/500770-group row is already compiled. Skill-table estimate,
// not report-confirmed.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow} from './sim41-low-star-guards.js'

const HERO=50007,KIND='williams-base-iron-will-front-low-star-tactic',STAR_GROUP=500710,FIVE=500715
const REPLACED=[500750,500770]
const STAT=75251,SPEED_STAT=75750,CLOCK_MS=10000,SPEED_CLOCK_MS=9090,GROWTH_BPS=50
const SPEED_VALUE=Math.fround(.1),RECIPIENT_COUNT=2
// dp0 / dur are the compact dictionary's declared amount intercept and
// buff_time; baseBps is the pinned lw_buff.para intercept in basis points.
const TIERS={
  500710:{star:0,nr:1,ml:1,dp0:0.15,dur:6,baseBps:1500,windowMs:6000},
  500711:{star:1,nr:6,ml:1,dp0:0.25,dur:6,baseBps:2500,windowMs:6000},
  500712:{star:2,nr:11,ml:5,dp0:0.25,dur:8,baseBps:2500,windowMs:8000},
}
const SOURCE_NOTE='V4.1 table projection of Williams base Iron Will zero-, one- and two-star rows 500710, 500711 and 500712, with no opened report, peer or opening-speed proof required. Buff-only family: the source effect 50071x0 is one front-row ally marker write, so the projected row has ratio 0 and enemyCount 0. Amount = the star own lw_buff.para intercept plus 0.5 percentage points per carried skill level (1500 + 50 * level bps for 500710 Lv1, 2500 + 50 * level bps for 500711 Lv1 and 500712 Lv1-5). Duration = lw_buff.buff_time 6000 ms for stars 0-1 and 8000 ms for star 2. Recipients = the source two-front position code pc 7 / pn 2: allied slots 1 and 2, count 2, self weight 0. Clock = the declared source clock 10000 ms for the first cast and every repeat; an explicit opening tactic-speed writer 75750 of exactly +10% on the original roster actor gives the deterministic 9090 ms clock, an absent or zero writer keeps 10000 ms, and any other writer value abstains. Carried 500710-500712 implies exclusive weapon 0-9: the base family is replaced by 500750 at weapon level 10 and by 500770 at level 30. The three- and four-star projection, the fitted five-star 500715 and the exclusive-weapon families are unchanged. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
// Everything outside the declared tactic shape must stay absent: no basic
// attack, child, trigger, selector or fallback field on these tiers.
const ABSENT=['na','tt','tp','tg','pv','pp','ob','ap','apt','cc','ci','op','fc','bc','bp']
function declaredRow(r,id,spec){
 if(!(!!r&&typeof r==='object'&&r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&
  r.nr===spec.nr&&r.dr===1&&r.at===2&&r.iv===CLOCK_MS&&r.cd===CLOCK_MS&&r.rg===40&&r.pr===2&&
  r.dt===5&&r.oc==='1'&&r.bf===String(id)&&r.pc==='7'&&r.pn==='2'&&Array.isArray(r.dp)&&r.dp.length===2&&
  ABSENT.every(k=>r[k]===undefined)))return false
 const [amount,duration]=r.dp
 return Array.isArray(amount)&&amount.length===2&&amount[0]===spec.dp0&&amount[1]===0.005&&
  Array.isArray(duration)&&duration.length===2&&duration[0]===spec.dur&&duration[1]===0
}
const replacementAgrees=()=>REPLACED.every(g=>def(g)?.g===g&&def(g)?.bf==='500750'&&def(g)?.pr===2&&def(g)?.iv===CLOCK_MS)&&
 def(STAR_GROUP)?.g===STAR_GROUP
const sourceAgrees=()=>Object.entries(TIERS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 replacementAgrees()&&Object.keys(TIERS).every(id=>!skillOf(Number(id)))
const unchangedWilliamsFront=(unit,reason)=>({unit,receipt:null,reason})
// Integer basis points: the declared intercept plus 50 bps per carried level.
export function williamsBaseIronWillFrontDefenseBps(skillId,skillLv){
 const spec=TIERS[skillId]
 if(!spec||!Number.isSafeInteger(skillLv)||skillLv<1||skillLv>spec.ml)return null
 return spec.baseBps+GROWTH_BPS*skillLv
}
// Declared clock, or the deterministic +10% clock when the original roster
// actor carries exactly one explicit 75750 writer of exactly +10%.
export function williamsBaseIronWillFrontClockMs(rawHero){
 const effects=own(rawHero,'effects')
 if(effects===undefined||effects===null)return CLOCK_MS
 if(!Array.isArray(effects))return null
 const writers=Array.from({length:effects.length},(_,i)=>own(effects,i))
  .filter(row=>own(row,'effectId')===SPEED_STAT)
 if(writers.length>1)return null
 if(!writers.length)return CLOCK_MS
 const value=own(writers[0],'value')
 if(!Number.isFinite(value))return null
 if(value===0)return CLOCK_MS
 // A double 0.1 and its float32 wire image are the same explicit +10% writer.
 return Math.fround(value)===SPEED_VALUE?SPEED_CLOCK_MS:null
}
export function projectV41WilliamsBaseIronWillFrontLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedWilliamsFront(unit,'unverified-williams-base-iron-will-front-low-star-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'tank',requireAttack:false}))
  return unchangedWilliamsFront(unit,'unverified-williams-base-iron-will-front-low-star-actor')
 const weapon=own(rawHero,'weapon')
 if(!Number.isSafeInteger(weapon)||weapon<0||weapon>9)
  return unchangedWilliamsFront(unit,'unverified-williams-base-iron-will-front-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'williams-base-iron-will-front')
 if(!carry.ok)return unchangedWilliamsFront(unit,carry.reason)
 const rows=carry.rows
 const parent=lowStarParentRow(rows,known,{name:'williams-base-iron-will-front',starGroup:STAR_GROUP,five:FIVE,
  parentSlot:2,replacedGroups:REPLACED,accept:id=>Object.hasOwn(TIERS,id)})
 if(!parent.ok)return unchangedWilliamsFront(unit,parent.reason)
 const parentRow=parent.parentRow,spec=TIERS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedWilliamsFront(unit,'unverified-williams-base-iron-will-front-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedWilliamsFront(unit,'unverified-williams-base-iron-will-front-low-star-rank')
 // Any compiled 500710/500750/500770-group row (including the five-star
 // 500715 and the three-/four-star projection) abstains: never schedule twice.
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return s?.id===FIVE||(k&&(k.g===STAR_GROUP||REPLACED.includes(k.g)))
 }))return unchangedWilliamsFront(unit,'williams-base-iron-will-front-low-star-parent-already-scheduled')
 const defenseBps=williamsBaseIronWillFrontDefenseBps(parentRow.skillId,parentRow.skillLv)
 if(defenseBps===null)return unchangedWilliamsFront(unit,'invalid-williams-base-iron-will-front-low-star-amount')
 const clockMs=williamsBaseIronWillFrontClockMs(rawHero)
 if(clockMs===null)return unchangedWilliamsFront(unit,'unverified-williams-base-iron-will-front-low-star-clock')
 const parentSkill={id:parentRow.skillId,at:clockMs,every:clockMs,ratio:0,enemyCount:0,slots:{},gorilla:0,rule:null,
  state:{dealt:1,taken:1,staticDealt:1,countered:0},shield:null,
  buffs:[{id:parentRow.skillId,every:spec.windowMs,count:RECIPIENT_COUNT,onEnemy:false,selfWeight:0,
   slots:new Map([[1,1],[2,1]]),effects:new Map([[STAT,defenseBps/10000]])}]}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,heroId:HERO,
  skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  defenseBps,buffAmount:defenseBps/10000,buffId:parentRow.skillId,buffStat:STAT,buffDurationMs:spec.windowMs,
  clockMs,recipientCount:RECIPIENT_COUNT,evidence:'skill-table-estimate',reportVerified:false,
  sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
export const isWilliamsBaseIronWillFrontLowStarReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(TIERS,x.skillId)&&TIERS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=TIERS[x.skillId].ml&&
 Number.isInteger(x.weapon)&&x.weapon>=0&&x.weapon<=9&&
 Number.isSafeInteger(x.defenseBps)&&x.defenseBps===TIERS[x.skillId].baseBps+GROWTH_BPS*x.skillLv&&
 x.buffAmount===x.defenseBps/10000&&x.buffId===x.skillId&&x.buffStat===STAT&&
 x.buffDurationMs===TIERS[x.skillId].windowMs&&(x.clockMs===CLOCK_MS||x.clockMs===SPEED_CLOCK_MS)&&
 x.recipientCount===RECIPIENT_COUNT&&x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&
 x.reportVerified===false&&x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function williamsBaseIronWillFrontLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 const percent=new Intl.NumberFormat(l,{style:'percent',maximumFractionDigits:1})
 return (xs??[]).filter(isWilliamsBaseIronWillFrontLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=percent.format(x.defenseBps/10000),secs=x.buffDurationMs/1000
  const head={
   en:'Star '+x.star+' base tactic (skill Lv.'+x.skillLv+'): +'+pct+' defense for allied front-row heroes for '+secs+' seconds (skill-table estimate).',
   de:'Basistaktik mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): +'+pct+' Verteidigung für verbündete Helden der vorderen Reihe über '+secs+' Sekunden (Schätzung aus der Skilltabelle).',
   zh:x.star+'星基础战技（技能等级'+x.skillLv+'）：为友方前排英雄提供 +'+pct+' 防御，持续 '+secs+' 秒（技能表估算）。'}[l]
  const limits={
   en:' The amount is the star own lw_buff.para intercept plus 0.5 percentage points per carried skill level; the duration is the source lw_buff.buff_time. This is a buff-only family: no damage branch. Recipients are the source two-front slots 1 and 2 (count 2, self weight 0). No opened report, peer or opening-speed proof is required: the declared 10000 ms source clock is used, or the deterministic 9090 ms clock when the original roster actor carries an explicit +10% tactic-speed writer 75750. The base family is replaced from exclusive weapon Lv. 10, so this row requires weapon 0-9. Not report-confirmed.',
   de:' Der Wert ist der eigene lw_buff.para-Achsenabschnitt des Sterns plus 0,5 Prozentpunkte je getragener Skill-Stufe; die Dauer ist der Quellwert lw_buff.buff_time. Dies ist eine reine Bonusfamilie: kein Schadenszweig. Empfänger sind die beiden vorderen Quellplätze 1 und 2 (Anzahl 2, Eigengewicht 0). Kein geöffneter Bericht, Peer- oder Anfangstempo-Nachweis ist erforderlich: Es wird der deklarierte Quell-Takt von 10000 ms verwendet, oder der deterministische Takt von 9090 ms, wenn der ursprüngliche Aufstellungs-Akteur einen ausdrücklichen +10 %-Taktik-Tempo-Schreiber 75750 trägt. Die Basisfamilie wird ab Spezialwaffe Stufe 10 ersetzt, daher erfordert diese Zeile Waffe 0-9. Nicht durch Kampfberichte bestätigt.',
   zh:' 数值取该星级自身的 lw_buff.para 截距加每级携带技能等级 0.5 个百分点；持续时间取源表 lw_buff.buff_time。本系列为纯增益：无伤害分支。受体为源表声明的两个前排位置 1 和 2（数量 2、自身权重 0）。无需已打开战报、对手或开场速度证明：使用声明的 10000 ms 源表时钟；当原始阵容角色携带明确的 +10% 战技速度写入 75750 时使用确定性的 9090 ms 时钟。基础系列自专武 10 级起被替换，因此本行要求专武 0–9 级。未经战报确认。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+limits
 })
}
