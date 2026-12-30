// Scarlett Armored Shell, zero- to four-star (502620-502624): a V4.1-only table
// projection under the 2026-12-29 fixed-formula ruling.
//   Stage A - fixed formulas, source-audited for every star:
//     self defense property pp[75251] = selfBase + 0.005 * skillLv with selfBase
//     0.1/0.2/0.3/0.4/0.5 for stars 0-4 (top 0.6 + 0.005 L);
//     ally grant dp[1] = allyBase + 0.0025 * skillLv with allyBase
//     0.05/0.1/0.15/0.2/0.25 for stars 0-4 (top 0.3 + 0.0025 L).
//   The self pp branch is assumed to be already included in the supplied opening
//   totals (never verified from a report), so it is disclosed by the receipt and
//   the notes but NEVER scheduled: the projected row carries selfWeight 0 and no
//   self write, which is what forbids the double count.
//   Stage A2 - same-family donor template: the carried lower tactic is projected
//   once at the fitted top donor's 264 ms first-cast offset, copied from the
//   compiled donor shape (no repeat, duration sentinel 100000263), with marker id
//   = the carried skill id (the compact bf "502620" is a constant across the
//   family and is not a reliable top marker id), stat 75251 ally amount
//   allyBase + 0.0025 * skillLv, count 1, self weight 0 and the donor's learned
//   ally slot weights {4:24,5:6}. Those weights are fitted top positions, not
//   adjacency proof; the true lower-star trigger/clock, adjacency, tie and
//   depletion fallback, the sentinel expiry and stacking remain unmodeled, and the
//   compact iv 90000 ms was not adopted as a verified clock.
// There is no exclusive-weapon override for this family, so the row requires
// weapon 0. The projection abstains when any 502620-group row (including the
// fitted top 502625) is already compiled, so the existing report-gated top
// correction in sim41-scarlett-armor-amount.js is never doubled. The fitted top,
// the Flame Barrier self table module, V4 and Fit are unchanged. Skill-table
// estimate, not report-confirmed.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {loadoutOf} from './sim4.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow} from './sim41-low-star-guards.js'

const HERO=50026,KIND='scarlett-armor-low-star-tactic',BASIS='table-projected-scarlett-armor'
const STAR_GROUP=502620,FIVE=502625,DONOR=502625,STAT=75251
const PARENT_SLOT=3,COMPACT_BF=502620,COMPACT_IV_MS=90000
// Donor template: one cast at 264 ms, never repeated (Infinity), with the
// fitted sentinel-long marker lifetime.
const DONOR_FIRST_MS=264,DONOR_REPEAT_MS=Infinity,DURATION_SENTINEL_MS=100000263
const DONOR_LEVEL=30,DONOR_TOP_AMOUNT=0.375,RECIPIENT_COUNT=1,SELF_WEIGHT=0
const SELF_GROWTH=0.005,ALLY_GROWTH=0.0025
// star, raw rank floor, skill-level cap, self pp base, ally dp base.
const LOW_STARS={
  502620:{star:0,nr:1,ml:1,selfBase:0.1,allyBase:0.05},
  502621:{star:1,nr:6,ml:1,selfBase:0.2,allyBase:0.1},
  502622:{star:2,nr:11,ml:5,selfBase:0.3,allyBase:0.15},
  502623:{star:3,nr:16,ml:10,selfBase:0.4,allyBase:0.2},
  502624:{star:4,nr:21,ml:20,selfBase:0.5,allyBase:0.25},
}
const TOP={star:5,nr:26,ml:30,selfBase:0.6,allyBase:0.3}
const DONOR_SLOTS=[[4,24],[5,6]]
const SOURCE_NOTE='V4.1 table projection of the Scarlett Armored Shell rows 502620-502624, with no opened report required. Fixed formulas: the self defense property pp[75251] is the star base 0.1/0.2/0.3/0.4/0.5 plus 0.005 per skill level, the ally grant is the star base 0.05/0.1/0.15/0.2/0.25 plus 0.0025 per skill level. The self branch is assumed to be already included in the supplied opening totals; that inclusion is not verified from a report, so it is never scheduled as a second cast and the projected row carries self weight 0 with no self write. Stage A2 projects the carried lower tactic once at the fitted top donor 502625 first-cast offset of 264 ms with no repeat and the donor sentinel lifetime of 100000263 ms; marker id = the carried skill id, because the compact bf entry "502620" is constant across the family and is not a reliable top marker id. The ally slot weights 4:24 and 5:6 are learned positions of the fitted top donor, not adjacency proof; the true lower-star trigger and clock, adjacency, tie and depletion fallback, the sentinel expiry and stacking remain unmodeled and the compact iv of 90000 ms was not adopted as a verified clock. There is no exclusive-weapon override for this family, so the row requires weapon 0. The projection abstains when any 502620-group row, including the fitted top 502625, is already compiled, so the report-gated top amount correction is never doubled. The fitted top 502625 and the Flame Barrier self table module are unchanged. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
const tuple=(v,a)=>Array.isArray(v)&&v.length===a.length&&a.every((x,k)=>v[k]===x)
// Everything outside the declared compact shape must stay absent, including cd:
// the family declares iv only, and that iv was never resolved as a real clock.
const ABSENT=['cd','na','tt','tp','tg','pv','dt','tc','ob','ap','apt','cc','ci','op','fc','bc','bp','rg']
function declaredRow(r,id,spec){
 return !!r&&typeof r==='object'&&r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&
  r.ml===spec.ml&&r.nr===spec.nr&&r.dr===1&&r.at===2&&r.iv===COMPACT_IV_MS&&r.pr===1&&
  r.bf===String(COMPACT_BF)&&r.pc==='10'&&r.pn==='1'&&r.oc==='1'&&
  ABSENT.every(k=>r[k]===undefined)&&Array.isArray(r.pp)&&r.pp.length===1&&
  tuple(r.pp[0],[STAT,spec.selfBase,SELF_GROWTH])&&Array.isArray(r.dp)&&r.dp.length===2&&
  tuple(r.dp[0],[spec.selfBase,SELF_GROWTH])&&tuple(r.dp[1],[spec.allyBase,ALLY_GROWTH])
}
// The fit must still be exactly the narrow donor row this projection was
// reviewed against; a changed fit fails closed.
const donorFitAgrees=()=>{
 const m=skillOf(DONOR)
 if(!m||typeof m!=='object')return false
 const marker=m.buffs?.[DONOR]
 return Array.isArray(m.heroes)&&m.heroes.length===1&&m.heroes[0]===HERO&&
  m.casts===30&&m.casters===30&&m.castsWithDamage===0&&m.intervalMs===null&&
  m.firstCastMs===DONOR_FIRST_MS&&m.burst===1&&m.hits===0&&
  tuple(Object.keys(m.enemyTargets??{}).map(Number),[0])&&m.enemyTargets?.[0]===30&&
  tuple(Object.keys(m.allyTargets??{}).map(Number),[1])&&m.allyTargets?.[1]===30&&
  Object.keys(m.enemySlots??{}).length===0&&m.targetRule===null&&
  m.damageOverAttack?.median===null&&m.buffState?.taken===null&&
  !!m.buffs&&typeof m.buffs==='object'&&Object.keys(m.buffs).length===1&&
  marker?.n===30&&marker.removes===0&&marker.durationMs===DURATION_SENTINEL_MS&&
  marker.perCast===1&&marker.on?.self===0&&marker.on?.ally===30&&marker.on?.enemy===0&&
  marker.on?.other===0&&tuple(Object.keys(marker.allySlots??{}).map(Number),[4,5])&&
  marker.allySlots?.[4]===24&&marker.allySlots?.[5]===6&&
  Object.keys(marker.enemySlots??{}).length===0&&
  tuple(Object.keys(marker.effects??{}).map(Number),[STAT])&&
  marker.effects?.[STAT]?.n===30&&marker.effects[STAT].value===DONOR_TOP_AMOUNT
}
const sourceAgrees=()=>Object.entries(LOW_STARS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 declaredRow(def(FIVE),FIVE,TOP)&&def(STAR_GROUP)?.g===STAR_GROUP&&
 Object.keys(LOW_STARS).every(id=>!skillOf(Number(id)))&&donorFitAgrees()
const unchangedScarlettArmor=(unit,reason)=>({unit,receipt:null,reason})
// Stage A: the self static property, as a descriptor only. Scheduling this value
// would double-count the opening property it is assumed to already sit in.
export function scarlettArmorLowStarSelfAmount(skillId,skillLv){
 const spec=LOW_STARS[skillId]
 if(!spec||!Number.isSafeInteger(skillLv)||skillLv<1||skillLv>spec.ml)return null
 return spec.selfBase+SELF_GROWTH*skillLv
}
export function scarlettArmorLowStarAllyAmount(skillId,skillLv){
 const spec=LOW_STARS[skillId]
 if(!spec||!Number.isSafeInteger(skillLv)||skillLv<1||skillLv>spec.ml)return null
 return spec.allyBase+ALLY_GROWTH*skillLv
}
// The compiled donor template, exactly as the fitted top row schedules it.
function donorTemplate(){
 const donor=loadoutOf({id:HERO,skills:[{skillId:DONOR,skillLv:DONOR_LEVEL}]})[0]
 const buff=donor?.buffs?.[0]
 if(donor?.id!==DONOR||donor.at!==DONOR_FIRST_MS||donor.every!==DONOR_REPEAT_MS||
    donor.ratio!==0||donor.enemyCount!==0||donor.rule!==null||donor.shield!==null||
    donor.gorilla!==0||Object.keys(donor.slots??{}).length!==0||
    donor.state?.dealt!==1||donor.state?.taken!==1||donor.state?.staticDealt!==1||
    donor.state?.countered!==0||donor.buffs?.length!==1||buff?.id!==DONOR||
    buff.every!==DURATION_SENTINEL_MS||buff.count!==RECIPIENT_COUNT||
    buff.onEnemy!==false||buff.selfWeight!==SELF_WEIGHT||
    !(buff.slots instanceof Map)||buff.slots.size!==DONOR_SLOTS.length||
    !DONOR_SLOTS.every(([k,v])=>buff.slots.get(k)===v)||
    !(buff.effects instanceof Map)||buff.effects.size!==1||buff.effects.get(STAT)!==DONOR_TOP_AMOUNT)
   return null
 return donor
}
export function projectV41ScarlettArmorLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedScarlettArmor(unit,'unverified-scarlett-armor-low-star-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'tank',requireAttack:false}))
  return unchangedScarlettArmor(unit,'unverified-scarlett-armor-low-star-actor')
 const weapon=own(rawHero,'weapon')
 if(weapon!==0)return unchangedScarlettArmor(unit,'unverified-scarlett-armor-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'scarlett-armor')
 if(!carry.ok)return unchangedScarlettArmor(unit,carry.reason)
 const parent=lowStarParentRow(carry.rows,known,{name:'scarlett-armor',starGroup:STAR_GROUP,five:FIVE,
  parentSlot:PARENT_SLOT,replacedGroups:[],accept:id=>Object.hasOwn(LOW_STARS,id)})
 if(!parent.ok)return unchangedScarlettArmor(unit,parent.reason)
 const parentRow=parent.parentRow,spec=LOW_STARS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedScarlettArmor(unit,'unverified-scarlett-armor-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedScarlettArmor(unit,'unverified-scarlett-armor-low-star-rank')
 // Never a fitted lower row, and never a second cast when any 502620-group row
 // (including the fitted top 502625) is already compiled.
 if(skillOf(parentRow.skillId)||!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return s?.id===FIVE||(k&&k.g===STAR_GROUP)
 }))return unchangedScarlettArmor(unit,'scarlett-armor-low-star-parent-already-scheduled')
 const donor=donorTemplate()
 if(!donor)return unchangedScarlettArmor(unit,'unverified-scarlett-armor-low-star-donor')
 const allyAmount=scarlettArmorLowStarAllyAmount(parentRow.skillId,parentRow.skillLv)
 const selfAmount=scarlettArmorLowStarSelfAmount(parentRow.skillId,parentRow.skillLv)
 if(allyAmount===null||selfAmount===null)
  return unchangedScarlettArmor(unit,'invalid-scarlett-armor-low-star-amount')
 const donorBuff=donor.buffs[0]
 // The donor template is copied, never mutated. Ally grants only: self weight 0
 // keeps the static pp property out of the schedule.
 const parentSkill={...donor,id:parentRow.skillId,slots:{...donor.slots},state:{...donor.state},
  buffs:[{...donorBuff,id:parentRow.skillId,slots:new Map(donorBuff.slots),
   effects:new Map([[STAT,allyAmount]])}]}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,basis:BASIS,slot:unit.slot,
  heroId:HERO,skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  effectId:parentRow.skillId*10,markerId:parentRow.skillId,compactBf:COMPACT_BF,buffStat:STAT,
  allyAmount,selfAmount,selfStaticScheduled:false,donorSkillId:DONOR,donorAmount:DONOR_TOP_AMOUNT,
  donorLevel:DONOR_LEVEL,firstMs:DONOR_FIRST_MS,repeats:false,durationMs:DURATION_SENTINEL_MS,
  recipientCount:RECIPIENT_COUNT,selfWeight:SELF_WEIGHT,allySlotWeights:'4:24,5:6',compactIvMs:COMPACT_IV_MS,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
export const isV41ScarlettArmorLowStarReceipt=x=>x?.kind===KIND&&x.basis===BASIS&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&x.weapon===0&&
 x.allyAmount===LOW_STARS[x.skillId].allyBase+ALLY_GROWTH*x.skillLv&&
 x.selfAmount===LOW_STARS[x.skillId].selfBase+SELF_GROWTH*x.skillLv&&
 x.effectId===x.skillId*10&&x.markerId===x.skillId&&x.compactBf===COMPACT_BF&&x.buffStat===STAT&&
 x.selfStaticScheduled===false&&x.donorSkillId===DONOR&&x.donorAmount===DONOR_TOP_AMOUNT&&
 x.donorLevel===DONOR_LEVEL&&x.firstMs===DONOR_FIRST_MS&&x.repeats===false&&
 x.durationMs===DURATION_SENTINEL_MS&&x.recipientCount===RECIPIENT_COUNT&&x.selfWeight===SELF_WEIGHT&&
 x.allySlotWeights==='4:24,5:6'&&x.compactIvMs===COMPACT_IV_MS&&x.parentScheduled===true&&
 x.evidence==='skill-table-estimate'&&x.reportVerified===false&&x.sourceVersion==='1.0.328'&&
 x.sourceNote===SOURCE_NOTE
export function scarlettArmorLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 const percent=new Intl.NumberFormat(l,{style:'percent',maximumFractionDigits:2})
 return (xs??[]).filter(isV41ScarlettArmorLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const ally=percent.format(x.allyAmount),self=percent.format(x.selfAmount)
  const head={
   en:'Star '+x.star+' tactic (skill Lv.'+x.skillLv+'): grants one allied hero +'+ally+' defense (skill-table estimate). Scarlett herself keeps +'+self+' as a static opening property that is assumed to be already counted in the supplied opening totals; that assumption is not verified from a report, so it is never scheduled as a second cast.',
   de:'Taktik mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): gewährt einem verbündeten Helden +'+ally+' Verteidigung (Schätzung aus der Skilltabelle). Scarlett selbst behält +'+self+' als statische Anfangseigenschaft; sie wird nach einer nicht durch einen Kampfbericht verifizierten Annahme bereits gezählt und wird nicht erneut eingeplant.',
   zh:x.star+'星战技（技能等级'+x.skillLv+'）：为一名友军提供 +'+ally+' 防御（技能表估算）。Scarlett 自身的 +'+self+' 按开场静态属性处理：本估算假定其已包含在给定的开场属性总和中，这一假定未经战报核实，因此不会作为第二次施放安排。'}[l]
  const limits={
   en:' The ally amount is the star base 5/10/15/20/25% plus 0.25 percentage points per carried skill level; the self property is the star base 10/20/30/40/50% plus 0.5 points per level and is a static opening property, never a scheduled cast. The grant is projected once at the fitted top donor 502625 offset of 264 ms, without repeat and with the donor sentinel lifetime of about 27.8 hours; the marker id is the carried skill id, not the constant compact bf 502620. The ally slot weights 4:24 and 5:6 are learned positions of the fitted top donor, not adjacency proof; the true lower-star trigger and clock, adjacency, tie and depletion fallback, expiry and stacking are unmodeled, and the compact 90000 ms interval was not adopted. Weapon 0 only: this family has no exclusive-weapon override. No opened report is required. Not report-confirmed.',
   de:' Der Verbündetenwert ist die Sternbasis 5/10/15/20/25 % plus 0,25 Prozentpunkte je getragener Skill-Stufe; die Eigenschaft ist die Sternbasis 10/20/30/40/50 % plus 0,5 Punkte je Stufe, eine statische Anfangseigenschaft und niemals ein eingeplanter Einsatz. Die Gewährung wird einmal um den angepassten Donor-Versatz von 264 ms der Fünf-Sterne-Zeile 502625 projiziert, ohne Wiederholung und mit der Donor-Sentinel-Lebensdauer von etwa 27,8 Stunden; die Marker-ID ist die getragene Fähigkeits-ID, nicht die konstante kompakte bf-Kennung 502620. Die Verbündeten-Gewichte 4:24 und 5:6 sind gelernte Positionen des angepassten Donors, kein Nachweis der Nachbarschaft; der tatsächliche Auslöser und Takt der niedrigen Sterne, Nachbarschaft, Gleichstand- und Erschöpft-Auswahl, Ablauf und Stapelung sind unmodelliert, und das kompakte Intervall von 90000 ms wurde nicht übernommen. Nur Waffe 0: diese Familie hat keine Spezialwaffen-Übersteuerung. Kein geöffneter Bericht erforderlich. Nicht durch Kampfberichte bestätigt.',
   zh:' 友军数值取星级基数 5/10/15/20/25% 加每级 0.25 个百分点；自身数值取星级基数 10/20/30/40/50% 加每级 0.5 个百分点，属于开场静态属性，不会作为施放安排。投影按 EW 五星 502625 拟合 donor 的 264 ms 偏移安排一次，不重复，持续取 donor 的哨兵生命周期（约 27.8 小时）；标记 id 为携带技能 id，而非系列恒定的紧凑 bf 502620。友军位置权重 4:24、5:6 是拟合 top donor 学到的位置，不是相邻性证明；低星真实触发与时钟、相邻选择、并列与耗尽回退、到期与叠加均未建模，紧凑 90000 ms 间隔未被采用。本系列无专武覆盖，仅限专武 0 级。无需已打开战报。未经战报确认。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+limits
 })
}
