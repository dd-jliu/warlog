// Marshall base Rapid Start, zero- to four-star (500820-500824): a V4.1-only
// table projection under the 2026-12-29 fixed-formula ruling.
//   Stage A - fixed formulas, source-audited for every star. The compact row
//     carries two description-parameter pairs: dp[0] base 0.09/0.12/0.15/0.18/
//     0.21 with growth 0.002 and dp[1] base 0.04/0.05/0.06/0.07/0.08 with growth
//     0.001 (top 0.24/0.09). The allied damage-reduction marker 76050 is
//     projected from dp[1] as base + 0.001 * carried skill level. That mapping is
//     an ASSUMPTION, not a measured fact: the only fitted observation of the
//     family (the five-star 500825) measured 0.126, while the table formula
//     gives 0.12 at the five-star top and dp[0] would give 0.30. dp[0] is
//     therefore disclosed on the receipt and in the notes but NEVER scheduled,
//     because the source describes the self cooldown-speed branch as a static
//     property rather than a cast, and the compact out-of-battle code ob
//     807/810/812/814/816 has no engine reader at all.
//   Stage A2 - same-family donor template: the carried lower tactic is projected
//     once at the fitted top donor's 264 ms first-cast offset, copied from the
//     compiled donor shape (no repeat, duration sentinel 100000263), with marker
//     id = the carried skill id (this family's compact bf is the row's own id,
//     so row id and bf agree here, unlike the constant-bf Scarlett family), stat
//     76050, count 1, self weight 0 and the donor's learned ally slot weights
//     {1:7,2:33,3:1,4:8,5:4}. Those weights are fitted top positions, not
//     adjacency proof and not conditioned on the caster's own slot; the true
//     lower-star trigger/clock, adjacency, tie and depletion fallback, the
//     sentinel expiry and stacking remain unmodeled, and the compact iv 90000 ms
//     was not adopted as a verified clock.
// The census role of group 500820 is base-retained: no exclusive-weapon family
// replaces it at any weapon level, so a weapon-0 gate would be wrong here and
// the only weapon gate is an unknown, negative or out-of-range value. The
// projection abstains when any 500820-group row (including the fitted top
// 500825) is already compiled, so the existing report-gated opening recipient
// correction in v41-marshall-rapid-start.js is never doubled. It also abstains,
// as a code-state safety rule, when more than one actor carries a 500820-group
// row, or when an already compiled skill writes the live 76050 taken stat and
// can land on a unit the projected grant can also land on, because the engine
// merges the buffs ONE UNIT carries into one map keyed by effect id, so two
// 76050 writers on the same unit do not multiply - the last-iterated one
// silently wins. The fitted top, the 500810 Command Strategy
// module, V4 and Fit are unchanged. Skill-table estimate, not report-confirmed.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {skillLevels} from './dict/skilllevels.js'
import {loadoutOf} from './sim4.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow} from './sim41-low-star-guards.js'

const HERO=50008,KIND='marshall-base-rapid-start-low-star-tactic',BASIS='table-projected-marshall-rapid-start'
const STAR_GROUP=500820,FIVE=500825,DONOR=500825,STAT=76050
const PARENT_SLOT=2,COMPACT_IV_MS=90000,MAX_WEAPON=30
// Donor template: one cast at 264 ms, never repeated (Infinity), with the
// fitted sentinel-long marker lifetime.
const DONOR_FIRST_MS=264,DONOR_REPEAT_MS=Infinity,DURATION_SENTINEL_MS=100000263
const DONOR_LEVEL=30,DONOR_TOP_AMOUNT=0.126,RECIPIENT_COUNT=1,SELF_WEIGHT=0
const FIRST_PARAM_GROWTH=0.002,ALLY_GROWTH=0.001
// star, raw rank floor, skill-level cap, out-of-battle code, dp[0] base, dp[1] base.
const LOW_STARS={
  500820:{star:0,nr:1,ml:1,ob:807,firstBase:0.09,allyBase:0.04},
  500821:{star:1,nr:6,ml:1,ob:810,firstBase:0.12,allyBase:0.05},
  500822:{star:2,nr:11,ml:5,ob:812,firstBase:0.15,allyBase:0.06},
  500823:{star:3,nr:16,ml:10,ob:814,firstBase:0.18,allyBase:0.07},
  500824:{star:4,nr:21,ml:20,ob:816,firstBase:0.21,allyBase:0.08},
}
const TOP={star:5,nr:26,ml:30,ob:818,firstBase:0.24,allyBase:0.09}
const DONOR_SLOTS=[[1,7],[2,33],[3,1],[4,8],[5,4]]
const DONOR_SLOT_LABEL='1:7,2:33,3:1,4:8,5:4'
const SOURCE_NOTE='V4.1 table projection of the Marshall base Rapid Start rows 500820-500824, with no opened report required. Fixed formulas: the allied damage-reduction marker 76050 is the dp[1] star base 0.04/0.05/0.06/0.07/0.08 plus 0.001 per carried skill level. That dp-pair-to-marker mapping is an assumption: the only fitted observation of this family, the five-star 500825, measured 0.126, while the table formula gives 0.12 at the five-star top and dp[0] would give 0.30, so the projection does not reproduce the fitted top amount and the top row itself is never projected. The first description parameter dp[0] (star base 0.09/0.12/0.15/0.18/0.21 plus 0.002 per level) is disclosed but never scheduled, because the source describes the self cooldown-speed branch as a static property rather than a cast. The out-of-battle property code ob 807/810/812/814/816 has no engine reader and is not modeled. Stage A2 projects the carried lower tactic once at the fitted top donor 500825 first-cast offset of 264 ms with no repeat and the donor sentinel lifetime of 100000263 ms; the marker id is the carried skill id, which here equals the row\'s own compact bf entry. The ally slot weights 1:7, 2:33, 3:1, 4:8 and 5:4 are learned positions of the fitted top donor, not adjacency proof and not conditioned on the caster\'s own slot, so a projected grant can land on the caster itself even though the donor fit recorded zero self grants. The true lower-star trigger and clock, adjacency, tie and depletion fallback, the sentinel expiry and stacking remain unmodeled and the compact iv of 90000 ms was not adopted as a verified clock. The census role of group 500820 is base-retained, so no exclusive-weapon family replaces it and the row is admitted at every weapon level 0-30; only an unknown, negative or out-of-range weapon abstains. The projection abstains when any 500820-group row, including the fitted top 500825, is already compiled, so the existing report-gated opening recipient correction is never doubled, and it abstains when an already compiled skill writes 76050 and the units that skill can reach include a unit on the side of the caster that the projected grant can also reach (at the positions the donor weights cover), when the targeting shape of that writer cannot be read, when the side of the caster cannot be determined, when the compiled side lists and the raw heroes disagree, or when more than one actor carries a 500820-group row; a writer that cannot reach such a unit does not cost the estimate. The engine merges the buffs one unit carries into one map per unit keyed by effect id, so two 76050 writers on the same unit do not multiply and the one read last in the buff list of that unit wins. The fitted top 500825 and the 500810 Command Strategy module are unchanged. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
const tuple=(v,a)=>Array.isArray(v)&&v.length===a.length&&a.every((x,k)=>v[k]===x)
// Everything outside the declared compact shape must stay absent, including cd:
// the family declares iv only, and that iv was never resolved as a real clock.
const ABSENT=['cd','na','tt','tp','tg','pv','dt','rg','pc','pn','tc','pp','bc','bp','ap','apt','cc','ci','op','fc','ty']
function declaredRow(r,id,spec){
 return !!r&&typeof r==='object'&&r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&
  r.ml===spec.ml&&r.nr===spec.nr&&r.dr===1&&r.at===2&&r.iv===COMPACT_IV_MS&&r.pr===1&&
  r.bf===String(id)&&r.oc==='1'&&r.ob===spec.ob&&
  ABSENT.every(k=>r[k]===undefined)&&Array.isArray(r.dp)&&r.dp.length===2&&
  tuple(r.dp[0],[spec.firstBase,FIRST_PARAM_GROWTH])&&tuple(r.dp[1],[spec.allyBase,ALLY_GROWTH])
}
// The fit must still be exactly the narrow donor row this projection was
// reviewed against; a changed fit fails closed.
const donorFitAgrees=()=>{
 const m=skillOf(DONOR)
 if(!m||typeof m!=='object')return false
 const marker=m.buffs?.[DONOR]
 return Array.isArray(m.heroes)&&m.heroes.length===1&&m.heroes[0]===HERO&&
  m.casts===53&&m.casters===53&&m.castsWithDamage===0&&m.intervalMs===null&&
  m.firstCastMs===DONOR_FIRST_MS&&m.burst===1&&m.hits===0&&
  tuple(Object.keys(m.enemyTargets??{}).map(Number),[0])&&m.enemyTargets?.[0]===53&&
  tuple(Object.keys(m.allyTargets??{}).map(Number),[1])&&m.allyTargets?.[1]===53&&
  Object.keys(m.enemySlots??{}).length===0&&m.targetRule===null&&
  m.damageOverAttack?.median===null&&m.buffState?.taken===null&&
  !!m.buffs&&typeof m.buffs==='object'&&Object.keys(m.buffs).length===1&&
  marker?.n===53&&marker.removes===0&&marker.durationMs===DURATION_SENTINEL_MS&&
  marker.perCast===1&&marker.on?.self===0&&marker.on?.ally===53&&marker.on?.enemy===0&&
  marker.on?.other===0&&tuple(Object.keys(marker.allySlots??{}).map(Number),[1,2,3,4,5])&&
  marker.allySlots?.[1]===7&&marker.allySlots?.[2]===33&&marker.allySlots?.[3]===1&&
  marker.allySlots?.[4]===8&&marker.allySlots?.[5]===4&&
  Object.keys(marker.enemySlots??{}).length===0&&
  tuple(Object.keys(marker.effects??{}).map(Number),[STAT])&&
  marker.effects?.[STAT]?.n===53&&marker.effects[STAT].value===DONOR_TOP_AMOUNT
}
const sourceAgrees=()=>Object.entries(LOW_STARS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 declaredRow(def(FIVE),FIVE,TOP)&&def(STAR_GROUP)?.g===STAR_GROUP&&
 // The fitted top is a marker entry with no damage model, so it can never stand
 // in for a projected tier; the five projected rows have no fit at all.
 Object.keys(LOW_STARS).every(id=>skillOf(Number(id))===null)&&
 Object.keys(LOW_STARS).every(id=>skillLevels[Number(id)]===undefined)&&
 skillLevels[FIVE]===undefined&&donorFitAgrees()
const unchangedMarshallRapidStart=(unit,reason)=>({unit,receipt:null,reason})
// Stage A: the first description parameter, as a descriptor only. The source
// describes the self cooldown-speed branch as a static property, so scheduling
// this value would invent a cast the fit never observed.
export function marshallBaseRapidStartLowStarFirstParamAmount(skillId,skillLv){
 const spec=LOW_STARS[skillId]
 if(!spec||!Number.isSafeInteger(skillLv)||skillLv<1||skillLv>spec.ml)return null
 return spec.firstBase+FIRST_PARAM_GROWTH*skillLv
}
export function marshallBaseRapidStartLowStarAllyAmount(skillId,skillLv){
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
// Code-state safety, not a report gate: at most one actor carrying a 500820-group
// row, and no already compiled live 76050 taken-stat writer that can land on a
// unit the projected grant can also land on, because the engine merges the buffs
// ONE UNIT carries into one map keyed by effect id, so a second 76050 writer on
// the same unit would silently overwrite the first instead of multiplying with
// it. The merge is per unit, not per battle: src/sim41-core.js:221-236 (the V4.1
// scheduler that consumes these lineups) and src/sim4.js:496-504 (archived V4)
// both read carried[j][k] - one map per side j and unit index k - and set
// out.set(effectId, value) over that unit's live buffs only.
const carriesFamilyRow=rawHero=>{
 const carried=own(rawHero,'skills')
 if(!Array.isArray(carried))return false
 const known=new Map(source().map(s=>[s.id,s]))
 return carried.some(s=>{const k=known.get(own(s,'skillId'));return !!k&&k.g===STAR_GROUP})
}
// The engine's recipient pool for one buff, src/sim41-core.js:445-449 and
// src/sim4.js:631-635: every index k in 0..n-1 (n = the longer side's hero
// count) whose unit is alive and whose weight buff.slots.get(k+1) plus, for an
// own-side buff, buff.selfWeight on the caster's own index, is positive. The
// draw is a runtime weighted draw, so the candidate set is the whole pool.
// The gate ignores hit points (a unit alive at any moment counts) and reads n
// from the side arrays it is given, which are at least as long as the hero
// counts the engine uses, so both sets below are supersets of the engine's.
const projectedRecipientIndices=(side,n)=>{
 const out=new Set()
 for(const [slot,w] of DONOR_SLOTS){
  const k=slot-1
  if(w>0&&k>=0&&k<n&&k<side.length)out.add(k)
 }
 return out
}
// Every index a compiled 76050-writing buff can reach, or null when its
// targeting shape is not exactly what the engine reads. Unknown shape is never
// "allow": the caller abstains.
const writerReach=(buff,casterIndex,n)=>{
 if(typeof buff.onEnemy!=='boolean'||!(buff.slots instanceof Map)||
    typeof buff.selfWeight!=='number'||!Number.isFinite(buff.selfWeight))return null
 const indices=new Set()
 for(const [slot,w] of buff.slots){
  if(!Number.isSafeInteger(slot)||typeof w!=='number'||!Number.isFinite(w)||w<0)return null
  const k=slot-1
  if(w>0&&k>=0&&k<n)indices.add(k)
 }
 if(!buff.onEnemy&&buff.selfWeight>0&&casterIndex>=0&&casterIndex<n)indices.add(casterIndex)
 return {foe:buff.onEnemy,indices}
}
// teams: one array per side, in engine order (heroes first, then that side's
// support units), exactly as src/sim41-core.js:85 builds units[j]. rawHeroes:
// the flat raw hero list, unchanged, for the single-carrier rule. rawSides: the
// same raw heroes split per side; only when it is supplied and agrees with
// rawHeroes can the gate tell which side the projected caster stands on, and
// only then is the writer test narrowed to that side's candidate recipients.
// Without it, or on any shape this function cannot read, the whole-battle
// writer rule of 4b8e05e applies unchanged.
export function marshallBaseRapidStartLowStarSafe(teams,rawHeroes,rawSides){
 const shapeOK=Array.isArray(teams)&&teams.length>0&&teams.every(team=>Array.isArray(team)&&
  team.every(u=>Array.isArray(u?.skills)&&u.skills.every(s=>Array.isArray(s?.buffs)&&
   s.buffs.every(b=>b?.effects instanceof Map))))
 if(!shapeOK)return false
 const writers=[]
 teams.forEach((team,s)=>team.forEach((u,c)=>u.skills.forEach(sk=>sk.buffs.forEach(b=>{
  if(b.effects.has(STAT))writers.push({side:s,index:c,buff:b})
 }))))
 if(rawHeroes===undefined)return writers.length===0
 if(!Array.isArray(rawHeroes))return false
 const carriers=rawHeroes.filter(carriesFamilyRow)
 if(carriers.length>1)return false
 if(writers.length===0)return true
 // Narrowed test: exactly one carrier, its side known, and every compiled
 // 76050 writer's reach readable and disjoint from that side's candidate
 // recipients. Anything else keeps the whole-battle abstention.
 if(carriers.length!==1||teams.length!==2||!Array.isArray(rawSides)||rawSides.length!==2||
    !rawSides.every(Array.isArray))return false
 const flat=rawSides.flat()
 if(flat.length!==rawHeroes.length||!flat.every((h,i)=>h===rawHeroes[i]))return false
 const casterSides=[0,1].filter(j=>rawSides[j].some(carriesFamilyRow))
 if(casterSides.length!==1)return false
 const j=casterSides[0],n=Math.max(teams[0].length,teams[1].length)
 const candidates=projectedRecipientIndices(teams[j],n)
 for(const w of writers){
  const reach=writerReach(w.buff,w.index,n)
  if(reach===null)return false
  const target=reach.foe?1-w.side:w.side
  if(target!==j)continue
  for(const k of reach.indices)if(candidates.has(k))return false
 }
 return true
}
export function projectV41MarshallBaseRapidStartLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedMarshallRapidStart(unit,'unverified-marshall-base-rapid-start-low-star-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'tank',requireAttack:false}))
  return unchangedMarshallRapidStart(unit,'unverified-marshall-base-rapid-start-low-star-actor')
 // Group 500820 is base-retained: no EW family replaces it at any weapon level,
 // so the only gate is an unknown, negative or out-of-range weapon value.
 const weapon=own(rawHero,'weapon')
 if(!Number.isSafeInteger(weapon)||weapon<0||weapon>MAX_WEAPON)
  return unchangedMarshallRapidStart(unit,'unverified-marshall-base-rapid-start-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'marshall-base-rapid-start')
 if(!carry.ok)return unchangedMarshallRapidStart(unit,carry.reason)
 const parent=lowStarParentRow(carry.rows,known,{name:'marshall-base-rapid-start',starGroup:STAR_GROUP,five:FIVE,
  parentSlot:PARENT_SLOT,replacedGroups:[],accept:id=>Object.hasOwn(LOW_STARS,id)})
 if(!parent.ok)return unchangedMarshallRapidStart(unit,parent.reason)
 const parentRow=parent.parentRow,spec=LOW_STARS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedMarshallRapidStart(unit,'unverified-marshall-base-rapid-start-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedMarshallRapidStart(unit,'unverified-marshall-base-rapid-start-low-star-rank')
 // Never a fitted lower row, and never a second cast when any 500820-group row
 // (including the fitted top 500825) is already compiled.
 if(skillOf(parentRow.skillId)||!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return s?.id===FIVE||(k&&k.g===STAR_GROUP)
 }))return unchangedMarshallRapidStart(unit,'marshall-base-rapid-start-low-star-parent-already-scheduled')
 const donor=donorTemplate()
 if(!donor)return unchangedMarshallRapidStart(unit,'unverified-marshall-base-rapid-start-low-star-donor')
 const allyAmount=marshallBaseRapidStartLowStarAllyAmount(parentRow.skillId,parentRow.skillLv)
 const firstParamAmount=marshallBaseRapidStartLowStarFirstParamAmount(parentRow.skillId,parentRow.skillLv)
 if(allyAmount===null||firstParamAmount===null)
  return unchangedMarshallRapidStart(unit,'invalid-marshall-base-rapid-start-low-star-amount')
 const donorBuff=donor.buffs[0]
 // The donor template is copied, never mutated. The marker id is the carried
 // skill id; this family's compact bf entry is that same id, so the two agree.
 const parentSkill={...donor,id:parentRow.skillId,slots:{...donor.slots},state:{...donor.state},
  buffs:[{...donorBuff,id:parentRow.skillId,slots:new Map(donorBuff.slots),
   effects:new Map([[STAT,allyAmount]])}]}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,basis:BASIS,slot:unit.slot,
  heroId:HERO,skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  effectId:parentRow.skillId*10,markerId:parentRow.skillId,compactBf:parentRow.skillId,buffStat:STAT,
  allyAmount,firstParamAmount,firstParamScheduled:false,obCode:spec.ob,
  donorSkillId:DONOR,donorAmount:DONOR_TOP_AMOUNT,
  donorLevel:DONOR_LEVEL,firstMs:DONOR_FIRST_MS,repeats:false,durationMs:DURATION_SENTINEL_MS,
  recipientCount:RECIPIENT_COUNT,selfWeight:SELF_WEIGHT,allySlotWeights:DONOR_SLOT_LABEL,compactIvMs:COMPACT_IV_MS,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
export const isMarshallBaseRapidStartLowStarReceipt=x=>x?.kind===KIND&&x.basis===BASIS&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&
 Number.isInteger(x.weapon)&&x.weapon>=0&&x.weapon<=MAX_WEAPON&&
 x.allyAmount===LOW_STARS[x.skillId].allyBase+ALLY_GROWTH*x.skillLv&&
 x.firstParamAmount===LOW_STARS[x.skillId].firstBase+FIRST_PARAM_GROWTH*x.skillLv&&
 x.firstParamScheduled===false&&x.obCode===LOW_STARS[x.skillId].ob&&
 x.effectId===x.skillId*10&&x.markerId===x.skillId&&x.compactBf===x.skillId&&x.buffStat===STAT&&
 x.donorSkillId===DONOR&&x.donorAmount===DONOR_TOP_AMOUNT&&
 x.donorLevel===DONOR_LEVEL&&x.firstMs===DONOR_FIRST_MS&&x.repeats===false&&
 x.durationMs===DURATION_SENTINEL_MS&&x.recipientCount===RECIPIENT_COUNT&&x.selfWeight===SELF_WEIGHT&&
 x.allySlotWeights===DONOR_SLOT_LABEL&&x.compactIvMs===COMPACT_IV_MS&&x.parentScheduled===true&&
 x.evidence==='skill-table-estimate'&&x.reportVerified===false&&x.sourceVersion==='1.0.328'&&
 x.sourceNote===SOURCE_NOTE
export function marshallBaseRapidStartLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 const percent=new Intl.NumberFormat(l,{style:'percent',maximumFractionDigits:2})
 return (xs??[]).filter(isMarshallBaseRapidStartLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const ally=percent.format(x.allyAmount),first=percent.format(x.firstParamAmount)
  const head={
   en:'Star '+x.star+' tactic (skill Lv.'+x.skillLv+'): grants one allied hero -'+ally+' damage taken (skill-table estimate). The first description parameter '+first+' is a static self cooldown-speed property that is never scheduled as a cast.',
   de:'Taktik mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): gewährt einem verbündeten Helden -'+ally+' erlittenen Schaden (Schätzung aus der Skilltabelle). Der erste Beschreibungsparameter '+first+' ist eine statische Eigen-Eigenschaft der Abklingzeit und wird nie als Einsatz eingeplant.',
   zh:x.star+'星战技（技能等级'+x.skillLv+'）：为一名友军提供 -'+ally+' 受到伤害（技能表估算）。首个说明参数 '+first+' 为自身冷却速度的静态属性，不会作为施放安排。'}[l]
  const limits={
   en:' The marker amount is the dp[1] star base 4/5/6/7/8% plus 0.1 percentage points per carried skill level. Which dp pair is the marker amount is an assumption: the fitted five-star 500825 measured 0.126, while this formula gives 0.12 at the five-star top and dp[0] would give 0.30, so the projection does not reproduce the fitted top amount and the top row is never projected. The out-of-battle property code '+x.obCode+' has no engine reader and is not modeled. The grant is projected once at the fitted top donor 500825 offset of 264 ms, without repeat and with the donor sentinel lifetime of about 27.8 hours; the marker id is the carried skill id, which here equals the row\'s own compact bf entry. The ally slot weights 1:7, 2:33, 3:1, 4:8 and 5:4 are learned positions of the fitted top donor, not adjacency proof and not conditioned on the caster\'s own slot, so a projected grant can land on the caster itself although the donor fit recorded zero self grants; the true lower-star trigger and clock, adjacency, tie and depletion fallback, expiry and stacking are unmodeled, and the compact 90000 ms interval was not adopted. This family is base-retained: no exclusive-weapon family replaces it, so the row is admitted at every weapon level 0-30. The projection abstains when any 500820-group row is already compiled, when another compiled skill writes 76050 and the units that skill can reach include a unit on the side of the caster that the projected grant can also reach (at the positions the donor weights cover), when the targeting shape of that writer cannot be read, when the side of the caster cannot be determined, when the compiled side lists and the raw heroes disagree, or when more than one actor carries a 500820-group row; a writer that cannot reach such a unit does not cost the estimate. The engine merges the buffs one unit carries into one map per unit keyed by effect id, so two 76050 writers on the same unit do not multiply and the one read last in the buff list of that unit wins. No opened report is required. Not report-confirmed.',
   de:' Der Markerwert ist die dp[1]-Sternbasis 4/5/6/7/8 % plus 0,1 Prozentpunkte je getragener Skill-Stufe. Welches dp-Paar der Markerwert ist, ist eine Annahme: die angepasste Fünf-Sterne-Zeile 500825 maß 0.126, während diese Formel am Fünf-Sterne-Top 0.12 ergibt und dp[0] 0.30 ergäbe; die Projektion reproduziert den angepassten Top-Wert also nicht und die Top-Zeile wird nie projiziert. Der Außerhalb-des-Kampfes-Code '+x.obCode+' hat keinen Engine-Leser und wird nicht modelliert. Die Gewährung wird einmal um den angepassten Donor-Versatz von 264 ms der Fünf-Sterne-Zeile 500825 projiziert, ohne Wiederholung und mit der Donor-Sentinel-Lebensdauer von etwa 27,8 Stunden; die Marker-ID ist die getragene Fähigkeits-ID, die hier dem eigenen kompakten bf-Eintrag der Zeile entspricht. Die Verbündeten-Gewichte 1:7, 2:33, 3:1, 4:8 und 5:4 sind gelernte Positionen des angepassten Donors, kein Nachweis der Nachbarschaft und nicht auf den eigenen Platz des Wirkenden bedingt, sodass eine projizierte Gewährung auf den Wirkenden selbst fallen kann, obwohl der Donor-Fit null Eigen-Gewährungen verzeichnete; der tatsächliche Auslöser und Takt der niedrigen Sterne, Nachbarschaft, Gleichstand- und Erschöpft-Auswahl, Ablauf und Stapelung sind unmodelliert, und das kompakte Intervall von 90000 ms wurde nicht übernommen. Diese Familie bleibt basis-erhalten: keine Spezialwaffen-Familie ersetzt sie, daher wird die Zeile auf jeder Waffenstufe 0-30 zugelassen. Die Projektion verzichtet, wenn bereits eine Zeile der Gruppe 500820 kompiliert ist, wenn eine andere kompilierte Fähigkeit 76050 schreibt und die Einheiten, die diese Fähigkeit erreichen kann, eine Einheit auf der Seite des Wirkenden einschließen, die auch die projizierte Gewährung erreichen kann (an den Positionen, die die Donor-Gewichte abdecken), wenn die Zielform dieses Schreibers nicht lesbar ist, wenn die Seite des Wirkenden nicht bestimmt werden kann, wenn die kompilierten Seitenlisten und die Rohhelden nicht übereinstimmen, oder wenn mehr als ein Akteur eine Zeile der Gruppe 500820 trägt; ein Schreiber, der keine solche Einheit erreichen kann, kostet die Schätzung nicht. Die Engine fasst die Buffs, die eine Einheit trägt, in einer Karte pro Einheit mit der Effekt-ID als Schlüssel zusammen, sodass sich zwei 76050-Schreiber auf derselben Einheit nicht multiplizieren und der zuletzt in der Buff-Liste dieser Einheit gelesene gewinnt. Kein geöffneter Bericht erforderlich. Nicht durch Kampfberichte bestätigt.',
   zh:' 标记数值取 dp[1] 星级基数 4/5/6/7/8% 加每级 0.1 个百分点。哪一组 dp 是标记数值属于假设：拟合五星 500825 实测 0.126，而该公式在五星顶端给出 0.12、dp[0] 则给出 0.30，因此本投影并不复现拟合顶端数值，且顶端行永不投影。局外属性代码 '+x.obCode+' 在引擎中无读取方，未建模。投影按拟合五星 donor 500825 的 264 ms 偏移安排一次，不重复，持续取 donor 的哨兵生命周期（约 27.8 小时）；标记 id 为携带技能 id，本系列中它与该行自身的紧凑 bf 条目相同。友军位置权重 1:7、2:33、3:1、4:8、5:4 是拟合 top donor 学到的位置，不是相邻性证明，也未以施放者自身位置为条件，因此投影的授予可能落在施放者本人身上，尽管 donor 拟合记录到的自身授予为零；低星真实触发与时钟、相邻选择、并列与耗尽回退、到期与叠加均未建模，紧凑 90000 ms 间隔未被采用。本系列为 base-retained：无专武系列替换它，因此该行在专武 0–30 级均被接纳。当已有 500820 组行被编译；当其他已编译技能写入 76050，且该技能可到达的单位包含施放者所在一方上、投影授予也可到达的单位（donor 权重覆盖的位置）；当该写入者的目标形态无法读取；当无法确定施放者所在一方；当已编译的双方单位列表与原始英雄不一致；或当超过一名角色携带 500820 组行时，本投影弃权；无法到达此类单位的写入者不会使该估算失效。引擎将单个单位携带的 buff 按效果 id 合并为每单位一张映射，因此同一单位上的两个 76050 写入不会相乘，以该单位 buff 列表中最后读取者为准。无需已打开战报。未经战报确认。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+limits
 })
}
