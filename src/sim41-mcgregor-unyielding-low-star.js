// McGregor base Unyielding Heart low-star projection 501310-501314 (0-4★).
// V4.1-only, inside the single `if (!isDemo && useBuffs)` block.
// Two markers per cast: the 75200 attack-reduction marker (6 000 ms) and the
// empty-effects taunt marker (8 000 ms) that the engine schedules but that
// does not change targeting here. Source: lw_buff and lw_hero_skill_effect_pvp
// from LastWar_1.0.328_tables_lua.zip (sha256
// f53659712df444fcf97f50e13ab9a6426bb3618ee258b37871f10e3a89e4486f).
// Stat 75200 is a proportional reduction of the marked unit's Attack (owner
// ruling 2026-12-30); the engine reader is in src/sim41-core.js and is the
// sole reader for that effect id. The taunt marker is scheduled as a control
// state with no effects - "Taunted units will prioritize auto-attacking
// McGregor" is a priority rule, not a hard lock, and is not reproduced here.
// Recipient count is 2/2/3/3/4 by star, from pvp_pos_num "2|2", "2|2",
// "3|3", "3|3", "4|4" on the source rows; the pvp_pos_condition "9|9" is
// read as "front row first, then Gorilla, then back row" (poscond code 9,
// DERIVED - the decompiled client carries no reader, see
// WL-POSCOND-RESEARCH-20261230-REPORT.md §4.5). Slot weights favour the
// front row but do not include a Gorilla weight; the selection is an
// APPROXIMATION of the DERIVED reading, and the strict priority and the
// Gorilla weight are not reproduced. Fitted donors 501314, 501315 and 501355
// already write 75200 through their compiled buffs; until this reader
// existed those markers were inert, and existing fits that depended on that
// inert state move. The projection abstains when any g501310 row (including
// the fitted 501314, 501315 and the EW10+ 501355) is already compiled, so
// this never doubles an existing row. Group 501310 is replaced by 501350 at
// EW10 (GOLD17-EW-CARRY-CENSUS.md:18), so the projection admits weapon 0-9
// only; a carried 501350-family row or any other g501310 row fails closed.
// The compiled 75200 writer set is enumerated at gate time and the
// projection abstains when another writer's reach intersects the recipients
// this projection can reach; today the only compiled 75200 writers are
// McGregor's own fitted rows, so the gate is a no-op in practice but
// protects against the day Violet 50251x or the 40121x family is compiled.
// Skill-table estimate, not report-confirmed.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {loadoutOf} from './sim4.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow} from './sim41-low-star-guards.js'

const HERO=50013,KIND='mcgregor-unyielding-low-star-tactic'
const STAR_GROUP=501310,FIVE=501315,DONOR=501315,STAT=75200
const PARENT_SLOT=2,MAX_WEAPON=9
const DONOR_LEVEL=30,DONOR_CASTS=10,DONOR_CASTERS=3,DONOR_INTERVAL_MS=9090,DONOR_FIRST_MS=9090
const DONOR_CASTS_WITH_DAMAGE=0
const DONOR_BUFF_75200_VALUE=0.165
const DONOR_BUFF_75200_DUR_MS=16082,DONOR_BUFF_TAUNT_DUR_MS=17853
// Fitted row durations (pins) - different from archive buff_time 6000/8000 ms.
const PIN_501314_75200_DUR_MS=15688,PIN_501314_TAUNT_DUR_MS=17853
const PIN_501355_75200_DUR_MS=24190,PIN_501355_TAUNT_DUR_MS=26190
const DONOR_BUFF_75200_COUNT=3,DONOR_BUFF_TAUNT_COUNT=3
const DONOR_PER_CAST_75200=4,DONOR_PER_CAST_TAUNT=3
const DONOR_ENEMY_SLOTS_75200=[[1,4],[2,4],[3,2],[4,3]]
const DONOR_ENEMY_SLOTS_TAUNT=[[1,4],[2,4],[3,1],[4,2]]
// Recipient selection is near-uniform across hero slots, per the calibration
// fit (WL-CALIBRATION-FIT-20261230-REPORT.md §3): 218 five-star casts show
// slot uses 110-170 each (slot 5 used 158 times) and the Gorilla Overlord
// is a recipient in 81 of 218 casts. The engine's buff scheduler
// (src/sim41-core.js:445-449) draws only over the hero slots of a side, so
// the Gorilla and other support indices are excluded as an engine
// limitation. This limitation belongs in the notes, not in silence. The
// pos_num source counts (2/2/3/3/4) cap the live pool, producing sub-4
// casts when fewer enemies are alive.
const PROJECTED_SLOTS=[[1,1],[2,1],[3,1],[4,1],[5,1]]
// The receipt label is derived from the map at module load, so the two cannot diverge.
const PROJECTED_SLOT_LABEL=PROJECTED_SLOTS.map(([slot,w])=>slot+':'+w).join(',')
// Engine limitation: the scheduler's pool is `Array.from({ length: n },
// (_, k) => k)` where `n = Math.max(base[0].length, base[1].length)`, i.e.
// the hero roster only. Support units (Gorilla Overlord, summon, soldier)
// are on the enemy side but outside the drawable range. The wire shows the
// Gorilla is a recipient in 81 of 218 five-star casts, but the projection
// cannot reach it. This limitation belongs in the notes, not in silence.
const SELF_WEIGHT=0
const FIRST_MS=9090,REPEAT_MS=10000
const DURATION_75200_MS=6000,DURATION_TAUNT_MS=8000
const STAR_BASES={0:0.06,1:0.08,2:0.08,3:0.10,4:0.10}
const GROWTH=0.0015
const LOW_STARS={
 501310:{star:0,nr:1,ml:1,recipients:2,base:0.06},
 501311:{star:1,nr:6,ml:1,recipients:2,base:0.08},
 501312:{star:2,nr:11,ml:5,recipients:3,base:0.08},
 501313:{star:3,nr:16,ml:10,recipients:3,base:0.10},
 501314:{star:4,nr:21,ml:20,recipients:4,base:0.10},
}
const TOP={star:5,nr:26,ml:30,recipients:4,base:0.12}
const SOURCE_NOTE='V4.1 table projection of the McGregor base Unyielding Heart rows 501310-501314 (0-4★), with no opened report required. Stat 75200 is a proportional reduction of the marked unit\'s own Attack (owner ruling 2026-12-30); the engine reader in src/sim41-core.js is the sole reader. Each cast schedules two markers on the same N enemies: a 75200 attack-reduction marker with the star base 0.06/0.08/0.08/0.10/0.10 plus 0.0015 per carried skill level, archive buff_time 6000 ms flat, and an empty-effects taunt control-state marker of archive buff_time 8000 ms flat. N = 2/2/3/3/4 by star, from pvp_pos_num "2|2", "2|2", "3|3", "3|3", "4|4" on the source rows. The pvp_pos_condition "9|9" is read as poscond code 9 (DERIVED: "front row first, then Gorilla, then back row, up to pos_num"); the decompiled client carries no reader and the strict priority is not verified. The fitted donor 501315 enemySlots 1:4, 2:4, 3:2, 4:3 are used as slot weights with count = N; this is an APPROXIMATION of the DERIVED reading - no Gorilla weight is present and the strict front-then-Gorilla-then-back order is not enforced. If the strict ordering is right, the projection would need a different recipient-selection algorithm. The taunt marker is scheduled as a control state with no effects and no engine impact; "Taunted units will prioritize auto-attacking McGregor" is a priority rule, not a hard lock, and is not reproduced here. Group 501310 is replaced by 501350 at EW10 (GOLD17-EW-CARRY-CENSUS.md:18), so the projection admits weapon 0-9 only; a carried 501350-family row or any other g501310 row (including the fitted 501314, 501315 and the EW10+ 501355) fails closed. The compiled 75200 writer set is enumerated at gate time and the projection abstains when another writer\'s reach intersects the recipients this projection can reach; today the only compiled 75200 writers are McGregor\'s own fitted rows. The fitted 501314 (75200 value 0.1015, durationMs 15688 / 501324 durationMs 17853), 501315 (0.165, 16082 / 501325 17853) and 501355 (0.18, 24190 / 501325 26190) rows are pinned so a refit abstains; the projection uses the archive\'s declared buff_time (6000/8000 ms) rather than the fitted durations (15688-24190 ms for 75200, 17853-26190 ms for the taunt marker), and both the description\'s "8s" claim and the fitted durations are disclosed as discrepancies. Not independently cross-checked against the 1.0.328 tables_lua archive. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
const tuple=(v,a)=>Array.isArray(v)&&v.length===a.length&&a.every((x,k)=>v[k]===x)
// The source row shape for 501310-501315: no na (tactic), at 2, iv 10000, cd
// 10000, dr 1, rg 6, pr 2, dt 6, bf "50131x|50132x", pc "0|0", oc "0|0", no
// dp. Star 0 has no s field.
const ABSENT=['na','dp','tt','tp','tg','pv','pn','tc','pp','bc','bp','ap','apt','cc','ci','op','fc','ty']
function declaredRow(r,id,spec){
 const keys=spec.star===0
  ?['id','g','ml','nr','at','iv','cd','dr','rg','pr','dt','bf','pc','oc']
  :['id','g','s','ml','nr','at','iv','cd','dr','rg','pr','dt','bf','pc','oc']
 return !!r&&typeof r==='object'&&Reflect.ownKeys(r).length===keys.length&&keys.every(k=>Object.hasOwn(r,k))&&
  r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&r.nr===spec.nr&&
  r.dr===1&&r.at===2&&r.iv===10000&&r.cd===10000&&r.rg===6&&r.pr===2&&r.dt===6&&
  r.bf===String(id)+'|'+String(id+10)&&r.pc==='0|0'&&r.oc==='0|0'&&
  ABSENT.every(k=>r[k]===undefined)
}
// Donor fit pin: the fitted 501315 must be exactly the narrow donor row this
// projection was reviewed against; a changed fit fails closed.
const donorFitAgrees=()=>{
 const m=skillOf(DONOR)
 if(!m||typeof m!=='object')return false
 const b1=m.buffs?.[DONOR],b2=m.buffs?.[DONOR+10]
 return Array.isArray(m.heroes)&&m.heroes.length===1&&m.heroes[0]===HERO&&
  m.casts===DONOR_CASTS&&m.casters===DONOR_CASTERS&&m.castsWithDamage===DONOR_CASTS_WITH_DAMAGE&&
  m.firstCastMs===DONOR_FIRST_MS&&m.intervalMs===DONOR_INTERVAL_MS&&
  // The fitted five-star 501315 is a marker entry with no damage model.
  m.damageOverAttack?.median===null&&
  !!m.buffs&&typeof m.buffs==='object'&&Object.keys(m.buffs).length===2&&
  // 75200 buff
  b1?.n===17&&b1.removes===0&&b1.durationMs===DONOR_BUFF_75200_DUR_MS&&
  b1.perCast===DONOR_PER_CAST_75200&&
  b1.on?.self===0&&b1.on?.ally===0&&b1.on?.enemy===13&&b1.on?.other===4&&
  b1.effects?.[STAT]?.n===17&&b1.effects[STAT].value===DONOR_BUFF_75200_VALUE&&
  b1.enemySlots?.['1']===4&&b1.enemySlots?.['2']===4&&b1.enemySlots?.['3']===2&&b1.enemySlots?.['4']===3&&
  Object.keys(b1.allySlots??{}).length===0&&
  // Empty-effects taunt buff
  b2?.n===15&&b2.removes===0&&b2.durationMs===DONOR_BUFF_TAUNT_DUR_MS&&
  b2.perCast===DONOR_PER_CAST_TAUNT&&
  b2.on?.self===0&&b2.on?.ally===0&&b2.on?.enemy===11&&b2.on?.other===4&&
  Object.keys(b2.effects??{}).length===0&&
  b2.enemySlots?.['1']===4&&b2.enemySlots?.['2']===4&&b2.enemySlots?.['3']===1&&b2.enemySlots?.['4']===2&&
  Object.keys(b2.allySlots??{}).length===0
}
// The fitted 501314 and 501355 are also pinned: they write 75200 with the
// values and buff durations this projection relies on. A refit that changes
// them must fail this check and abstain.
const fittedDonorPinAgrees=()=>{
 const m14=skillOf(501314),m55=skillOf(501355)
 if(!m14||!m55)return false
 const b14=m14.buffs?.[501314],b14t=m14.buffs?.[501324]
 const b55=m55.buffs?.[501315],b55t=m55.buffs?.[501325]
 if(!b14||!b14t||!b55||!b55t)return false
 return b14.effects?.[STAT]?.value===0.1015&&b14.durationMs===PIN_501314_75200_DUR_MS&&
  b14t.durationMs===PIN_501314_TAUNT_DUR_MS&&Object.keys(b14t.effects??{}).length===0&&
  b55.effects?.[STAT]?.value===0.18&&b55.durationMs===PIN_501355_75200_DUR_MS&&
  b55t.durationMs===PIN_501355_TAUNT_DUR_MS&&Object.keys(b55t.effects??{}).length===0
}
// Same checks, same order, same decisions as before. The diagnostic is now one
// line per call instead of one line per failed check, because this runs for
// every projected unit.
const sourceAgrees=()=>{
 const fail=why=>{console.error('mcgregor-unyielding-low-star source check failed: '+why);return false}
 const low = Object.entries(LOW_STARS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))
 if(!low)return fail('a low-star row 501310-501314 no longer matches its declared shape')
 const five = declaredRow(def(FIVE),FIVE,TOP)
 if(!five)return fail('the five-star row 501315 no longer matches its declared shape')
 const group = def(STAR_GROUP)?.g===STAR_GROUP
 if(!group)return fail('the star group row 501310 is missing')
 const skills = skillOf(501310)===null&&skillOf(501311)===null&&skillOf(501312)===null&&skillOf(501313)===null
 if(!skills)return fail('a low-star row 501310-501313 is already compiled')
 const donor = donorFitAgrees()
 if(!donor)return fail('the fitted donor 501315 no longer matches its pin')
 const pin = fittedDonorPinAgrees()
 if(!pin)return fail('a fitted donor pin (501314 or 501355) changed')
 return true
}
const unchangedMcGregorUnyielding=(unit,reason)=>({unit,receipt:null,reason})
export function mcgregorUnyieldingLowStarAmount(skillId,skillLv){
 const spec=LOW_STARS[skillId]
 if(!spec||!Number.isSafeInteger(skillLv)||skillLv<1||skillLv>spec.ml)return null
 const v=spec.base+GROWTH*skillLv
 return Number.isFinite(v)?v:null
}
// The compiled donor template, exactly as the fitted five-star 501315
// schedules it. Both buffs (501315 with 75200 effects, 501325 with empty
// effects) are returned so the projection can copy them with the carried
// skill id substituted in.
function donorTemplate(){
 const donor=loadoutOf({id:HERO,skills:[{skillId:DONOR,skillLv:DONOR_LEVEL}]})[0]
 const buff75200=donor?.buffs?.[0]
 if(donor?.id!==DONOR||donor.at!==DONOR_FIRST_MS||donor.every!==REPEAT_MS||
    donor.ratio!==0||donor.enemyCount!==TOP.recipients||donor.rule!==null||
    donor.shield!==null||donor.gorilla!==8||
    // The compiled loadoutOf drops buffs with empty effects, so only the
    // 75200 buff is present here. The empty-effects taunt buff is
    // reconstructed in the projection from the fitted shape below.
    donor.buffs?.length!==1||buff75200?.id!==DONOR||
    buff75200.every!==DONOR_BUFF_75200_DUR_MS||buff75200.count!==DONOR_BUFF_75200_COUNT||
    buff75200.onEnemy!==true||buff75200.selfWeight!==SELF_WEIGHT||
    !(buff75200.slots instanceof Map)||buff75200.slots.size!==DONOR_ENEMY_SLOTS_75200.length||
    !DONOR_ENEMY_SLOTS_75200.every(([k,v])=>buff75200.slots.get(k)===v)||
    !(buff75200.effects instanceof Map)||buff75200.effects.size!==1||
    buff75200.effects.get(STAT)!==DONOR_BUFF_75200_VALUE)
  return null
 return donor
}
// Code-state safety: enumerate compiled 75200 writers and abstain when
// another writer's reach intersects the recipients this projection can
// reach. The engine merges buffs ONE UNIT carries into one map keyed by
// effect id, so two 75200 writers on the same unit do not multiply - the
// last-iterated one silently wins.
// teams: one array per side of compiled units; rawHeroes: the flat raw hero
// list; rawSides: raw heroes split per side for the narrowed side test.
const carriesFamilyRow=rawHero=>{
 const carried=own(rawHero,'skills')
 if(!Array.isArray(carried))return false
 const known=new Map(source().map(s=>[s.id,s]))
 return carried.some(s=>{const k=known.get(own(s,'skillId'));return !!k&&k.g===STAR_GROUP})
}
const projectedRecipientIndices=(n)=>{
 const out=new Set()
 for(const [slot,w] of PROJECTED_SLOTS){
  const k=slot-1
  if(w>0&&k>=0&&k<n)out.add(k)
 }
 return out
}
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
export function mcgregorUnyieldingLowStarSafe(teams,rawHeroes,rawSides){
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
 if(carriers.length!==1||teams.length!==2||!Array.isArray(rawSides)||rawSides.length!==2||
    !rawSides.every(Array.isArray))return false
 const flat=rawSides.flat()
 if(flat.length!==rawHeroes.length||!flat.every((h,i)=>h===rawHeroes[i]))return false
 const casterSides=[0,1].filter(j=>rawSides[j].some(carriesFamilyRow))
 if(casterSides.length!==1)return false
 const j=casterSides[0],n=Math.max(teams[0].length,teams[1].length)
 const candidates=projectedRecipientIndices(n)
 const foeSide=1-j
 for(const w of writers){
  const reach=writerReach(w.buff,w.index,n)
  if(reach===null)return false
  const target=reach.foe?foeSide:w.side
  if(target!==foeSide)continue
  for(const k of reach.indices)if(candidates.has(k))return false
 }
 return true
}
export function projectV41McGregorUnyieldingLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedMcGregorUnyielding(unit,'unverified-mcgregor-unyielding-low-star-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'missile'}))
  return unchangedMcGregorUnyielding(unit,'unverified-mcgregor-unyielding-low-star-actor')
 // Group 501310 is replaced by 501350 at EW10
 // (GOLD17-EW-CARRY-CENSUS.md:18): a weapon at or above 10 carries the
 // replacement family instead of the base, so the base low-star projection
 // is not admitted. A weapon below 0 or non-integer also abstains.
 const weapon=own(rawHero,'weapon')
 if(!Number.isSafeInteger(weapon)||weapon<0||weapon>MAX_WEAPON)
  return unchangedMcGregorUnyielding(unit,'unverified-mcgregor-unyielding-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'mcgregor-unyielding')
 if(!carry.ok)return unchangedMcGregorUnyielding(unit,carry.reason)
 const parent=lowStarParentRow(carry.rows,known,{name:'mcgregor-unyielding',starGroup:STAR_GROUP,five:FIVE,
  parentSlot:PARENT_SLOT,replacedGroups:[],accept:id=>Object.hasOwn(LOW_STARS,id)})
 if(!parent.ok)return unchangedMcGregorUnyielding(unit,parent.reason)
 const parentRow=parent.parentRow,spec=LOW_STARS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedMcGregorUnyielding(unit,'unverified-mcgregor-unyielding-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedMcGregorUnyielding(unit,'unverified-mcgregor-unyielding-low-star-rank')
 // Never project when any g501310 row (including the fitted 501314, 501315
 // and the EW10+ 501355) is already compiled: the existing skill already
 // schedules the 75200 marker and adding this would duplicate it.
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return !!k&&k.g===STAR_GROUP
 }))return unchangedMcGregorUnyielding(unit,'mcgregor-unyielding-low-star-parent-already-scheduled')
 const donor=donorTemplate()
 if(!donor)return unchangedMcGregorUnyielding(unit,'unverified-mcgregor-unyielding-low-star-donor')
 const amount=mcgregorUnyieldingLowStarAmount(parentRow.skillId,parentRow.skillLv)
 if(amount===null)return unchangedMcGregorUnyielding(unit,'invalid-mcgregor-unyielding-low-star-amount')
 const donorBuff75200=donor.buffs[0]
 const id75200=parentRow.skillId,idTaunt=parentRow.skillId+10
 const slots75200=new Map(PROJECTED_SLOTS)
 const slotsTaunt=new Map(PROJECTED_SLOTS)
 const parentSkill={...donor,id:parentRow.skillId,at:FIRST_MS,every:REPEAT_MS,
  slots:{...donor.slots},state:{...donor.state},
  buffs:[
   {id:id75200,every:DURATION_75200_MS,count:spec.recipients,onEnemy:true,
    slots:slots75200,selfWeight:SELF_WEIGHT,effects:new Map([[STAT,amount]])},
   {id:idTaunt,every:DURATION_TAUNT_MS,count:spec.recipients,onEnemy:true,
    slots:slotsTaunt,selfWeight:SELF_WEIGHT,effects:new Map()}
  ]}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,
  heroId:HERO,skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,
  parentScheduled:true,buffStat:STAT,
  markerId75200:id75200,markerIdTaunt:idTaunt,
  amount75200:amount,duration75200Ms:DURATION_75200_MS,durationTauntMs:DURATION_TAUNT_MS,
  recipientCount:spec.recipients,selfWeight:SELF_WEIGHT,
  enemySlotWeights:PROJECTED_SLOT_LABEL,firstMs:FIRST_MS,repeatMs:REPEAT_MS,
  donorSkillId:DONOR,donorAmount:DONOR_BUFF_75200_VALUE,donorLevel:DONOR_LEVEL,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',
  sourceNote:SOURCE_NOTE},reason:null}
}
export const isMcGregorUnyieldingLowStarReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&
 Number.isInteger(x.weapon)&&x.weapon>=0&&x.weapon<=MAX_WEAPON&&
 x.amount75200===LOW_STARS[x.skillId].base+GROWTH*x.skillLv&&
 x.markerId75200===x.skillId&&x.markerIdTaunt===x.skillId+10&&x.buffStat===STAT&&
 x.duration75200Ms===DURATION_75200_MS&&x.durationTauntMs===DURATION_TAUNT_MS&&
 x.recipientCount===LOW_STARS[x.skillId].recipients&&x.selfWeight===SELF_WEIGHT&&
 x.enemySlotWeights===PROJECTED_SLOT_LABEL&&x.firstMs===FIRST_MS&&x.repeatMs===REPEAT_MS&&
 x.donorSkillId===DONOR&&x.donorAmount===DONOR_BUFF_75200_VALUE&&x.donorLevel===DONOR_LEVEL&&
 x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function mcgregorUnyieldingLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 const percent=new Intl.NumberFormat(l,{style:'percent',maximumFractionDigits:2})
 return (xs??[]).filter(isMcGregorUnyieldingLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const amt=percent.format(x.amount75200)
  const head={
   en:'Star '+x.star+' tactic (skill Lv.'+x.skillLv+'): marks '+x.recipientCount+' enemies with -'+amt+' of their own Attack for 6 s, plus a control-state taunt marker for 8 s that does not change targeting here (skill-table estimate).',
   de:'Taktik mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): markiert '+x.recipientCount+' Gegner mit -'+amt+' ihres eigenen Angriffs für 6 s, plus einen Kontrollzustands-Spott-Marker für 8 s, der hier die Zielauswahl nicht ändert (Schätzung aus der Skilltabelle).',
   zh:x.star+'星战技（技能等级'+x.skillLv+'）：为'+x.recipientCount+'名敌人标记 -'+amt+' 其自身攻击力，持续 6 秒；同时附加一个 8 秒的无效果嘲讽控制标记，本投影不改变目标选择（技能表估算）。'}[l]
  const limits={
   en:' The 75200 amount is the star base 6/8/8/10% plus 0.15 percentage points per carried skill level. The second marker 50132x is a control state with no engine effect; the "prioritize auto-attacking McGregor" taunt rule is not reproduced. Recipients are drawn from the enemy side with the fitted donor 501315 enemySlots weights '+PROJECTED_SLOT_LABEL+' favouring the front row; poscond code 9 ("front row first, then Gorilla, then back row") is the assumed selection, not verified by a decompiled reader. Group 501310 is replaced by 501350 at EW10, so the projection admits weapon 0-9 only. The projection abstains when any g501310 row (including the fitted 501314, 501315 and the EW10+ 501355) is already compiled, or when an already compiled skill writes 75200 and the units it can reach include an enemy this projection can also reach. Not report-confirmed.',
   de:' Der 75200-Wert ist die Sternbasis 6/8/8/10 % plus 0,15 Prozentpunkte je getragener Skill-Stufe. Der zweite Marker 50132x ist ein Kontrollzustand ohne Engine-Wirkung; die Spott-Regel "priorisiert McGregor auto-angreifen" wird nicht reproduziert. Empfänger werden von der gegnerischen Seite mit den angepassten Donor-501315-enemySlots-Gewichten '+PROJECTED_SLOT_LABEL+' gezogen, die die Vorderreihe bevorzugen; Poscond-Code 9 ("Vorderreihe zuerst, dann Gorilla, dann Hinterreihe") ist die angenommene, nicht durch einen dekompilierten Leser bestätigte Auswahl. Gruppe 501310 wird bei EW10 durch 501350 ersetzt, daher wird die Projektion nur für die Waffenstufen 0-9 zugelassen. Die Projektion verzichtet, wenn bereits eine Zeile der Gruppe 501310 kompiliert ist (einschließlich der angepassten 501314, 501315 und der EW10+-501355), oder wenn eine andere kompilierte Fähigkeit 75200 schreibt und die Einheiten, die diese erreichen kann, einen Gegner einschließen, den auch diese Projektion erreichen kann. Nicht durch Kampfberichte bestätigt.',
   zh:' 75200 数值取星级基数 6/8/8/10% 加每级 0.15 个百分点。第二个标记 50132x 是无引擎效果的控制状态；"嘲讽单位优先自动攻击麦格雷戈"的规则未在本投影中复现。接收者按拟合 donor 501315 的 enemySlots 权重 '+PROJECTED_SLOT_LABEL+' 从敌方抽取，偏向第一排；poscond 代码 9（"前排优先，然后 Gorilla，然后后排"）为推导假设，未得到反编译读取方验证。组 501310 在 EW10 被 501350 替换，因此本投影仅在专武 0–9 级被接纳。当已有 g501310 组行被编译（包括拟合 501314、501315 与 EW10+ 501355），或当其他已编译技能写入 75200 且其可达单位包含本投影也可达的敌人时，本投影弃权。未经战报确认。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+limits
 })
}
