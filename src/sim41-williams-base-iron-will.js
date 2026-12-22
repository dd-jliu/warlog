// Narrow V4.1 source-table estimate for the previously unscheduled base tactic.
// The PvP effect projects a live 75251 marker, not a second damage multiplier.
import { isWilliamsLowEstimate } from './sim41-williams-low-iron-will.js'
import { originalOpeningWire } from './opening-wire.js'
import { heroSkills } from './dict/heroskills.js'
import {admitsSupportUnlock} from './sim41-support-slot-unlock.js'
import { proveV41OpeningNonAwakening } from './sim41-opening-awakening.js'

const HERO=50007, SKILL=500712, EFFECT=5007120, DEFENSE=75251, SPEED=75750
const CLOCK=10000, WINDOW=8000
const KIND='williams-base-iron-will'
const catalog=new Map((heroSkills[HERO]?.skills??[]).map(row=>[row.id,row]))
const source=catalog.get(SKILL)
const baseGroups=new Set([500700,500710,500720,500730])
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const uint=n=>Number.isSafeInteger(n)&&n>=0
const levelOK=n=>Number.isSafeInteger(n)&&n>=1&&n<=5
const defenseBps=n=>2500+50*n
const unchanged=(unit,reason)=>({unit,applied:null,reason})
// Pinned 1.0.328: this is the two-front position code, not the broad
// 500713–715 recipient check or either exclusive tactic's compound branches.
const sourceMatches=source?.g===500710&&source.s===2&&source.nr===11&&source.ml===5&&
  source.at===2&&!source.na&&source.cd===CLOCK&&source.iv===CLOCK&&source.bf===String(SKILL)&&
  source.pc==='7'&&source.pn==='2'&&source.dp?.length===2&&
  source.dp[0]?.[0]===.25&&source.dp[0]?.[1]===.005&&source.dp[1]?.[0]===8&&source.dp[1]?.[1]===0

export const isV41WilliamsBaseRank = rank => Number.isSafeInteger(rank)&&rank>=11&&rank<=15

export function isV41WilliamsBaseIronWill(row) {
  if(isWilliamsLowEstimate(row))return true
  return row?.kind===KIND&&row.heroId===HERO&&row.skillId===SKILL&&row.effectId===EFFECT&&
    row.markerId===SKILL&&row.evidence==='skill-table-estimate'&&row.reportVerified===false&&
    ['explicit-non-report-zero','matched-opened-original-zero'].includes(row.awakeningProof)&&
    levelOK(row.skillLv)&&row.defenseBps===defenseBps(row.skillLv)&&row.windowMs===WINDOW&&
    (row.clockMs===CLOCK||row.clockMs===9090)
}

// Called only after original identity, carry, slot unlock and awakening are proved.
// Position and gear are editable: address Williams by his unique original slot.
function matchesOriginalIronWillInputs(raw,roster,report,speed) {
  const side=own(roster,'side'), heroes=report.sides[side].heroes
  const i=heroes.findIndex(h=>h.id===HERO), unit=report.units.find(u=>u.index===side*5+i+1)
  const wire=originalOpeningWire(report,{reportId:roster.reportId,side,slot:i+1,heroId:HERO})
  const typed=(field,value)=>field?.status==='present'&&Object.is(field.value,value)
  const presentZero=(h,k)=>Object.is(own(h,k),0)
  const absentOrZero=(h,k)=>!(k in h)||presentZero(h,k)
  return typed(wire?.rank,raw.star)&&typed(wire.weapon,0)&&typed(wire.awakening,0)&&
    [raw,heroes[i],unit].every(h=>presentZero(h,'weapon'))&&
    [raw,heroes[i]].every(h=>absentOrZero(h,'awakenLv'))&&presentZero(unit,'awakenLv')&&
    (wire.summon.status==='absent'||typed(wire.summon,0))&&
    [raw,heroes[i],unit].every(h=>!('summonId' in h)||Object.is(own(h,'summonId'),0))&&
    (Object.is(speed,0)||Object.is(speed,Math.fround(.1)))&&typed(wire.tacticSpeed,speed)
}

export function applyV41WilliamsBaseIronWill(raw,unit,{fiveRegularSlots=false,stableTacticSpeed=false,roster,openedReport}={}) {
  const hp=own(raw,'hp'), rank=own(raw,'star'), type=own(raw,'unitType'), awake=own(raw,'awakenLv')
  if (!fiveRegularSlots||!stableTacticSpeed||!sourceMatches||own(raw,'id')!==HERO||unit?.id!==HERO||
      (type!=null&&type!==1)||(awake!=null&&awake!==0)||own(raw,'weapon')!==0||
      !isV41WilliamsBaseRank(rank)||
      !Number.isSafeInteger(unit.slot)||unit.slot<1||unit.slot>5||unit.target===false||
      !(Number.isFinite(hp)&&hp>0)||unit.hp!==hp)
    return unchanged(unit,'unverified-base-williams')

  const carried=own(raw,'skills')
  if(!Array.isArray(carried)||!carried.length||carried.length>4)
    return unchanged(unit,'unverified-base-iron-will-carries')
  const rows=Array.from({length:carried.length},(_,i)=>own(carried,i))
  const ids=new Set(), slots=new Set(), groups=new Set()
  for(const row of rows){
    const id=own(row,'skillId'), lv=own(row,'skillLv'), slot=own(row,'slot'), def=catalog.get(id)
    if(!baseGroups.has(def?.g)||def.s!==2||!Number.isSafeInteger(lv)||lv<1||lv>def.ml||
       !uint(slot)||ids.has(id)||slots.has(slot)||groups.has(def.g))
      return unchanged(unit,'unverified-base-iron-will-carries')
    ids.add(id);slots.add(slot);groups.add(def.g)
  }
  const exact=rows.find(row=>own(row,'skillId')===SKILL), lv=own(exact,'skillLv')
  if(!levelOK(lv)||!Array.isArray(unit.skills)||unit.skills.some(sk=>[500710,500750,500770].includes(catalog.get(sk?.id)?.g)))
    return unchanged(unit,'missing-or-already-compiled-base-iron-will')

  const effects=own(raw,'effects')
  if(!Array.isArray(effects)||!effects.length||effects.length>4096)
    return unchanged(unit,'no-explicit-iron-will-clock')
  const opening=Array.from({length:effects.length},(_,i)=>own(effects,i))
  const rate=opening.filter(row=>own(row,'effectId')===SPEED)
  const speed=own(rate[0],'value')
  if(rate.length!==1||!Number.isFinite(speed)||opening.some(row=>!uint(own(row,'effectId'))||own(row,'effectId')===0)||
     (speed!==0&&Math.fround(speed)!==Math.fround(.1)))
    return unchanged(unit,'outside-verified-iron-will-clock-input')
  const proof=proveV41OpeningNonAwakening(raw,roster,openedReport)
  if(!proof)return unchanged(unit,'unverified-iron-will-awakening')
  if(!admitsSupportUnlock(raw,roster,openedReport,proof==='explicit-non-report-zero'))
    return unchanged(unit,'unverified-iron-will-slot-unlock')
  if(proof==='matched-opened-original-zero'&&!matchesOriginalIronWillInputs(raw,roster,openedReport,speed))
    return unchanged(unit,'unverified-iron-will-original-inputs')
  const clockMs=speed===0?CLOCK:9090, bps=defenseBps(lv)
  return {
    unit:{...unit,skills:[...unit.skills,{
      id:SKILL,at:clockMs,every:clockMs,ratio:0,enemyCount:0,slots:{},gorilla:0,rule:null,
      state:{dealt:1,taken:1,staticDealt:1,countered:0},shield:null,
      buffs:[{id:SKILL,every:WINDOW,count:2,onEnemy:false,selfWeight:0,
        slots:new Map([[1,1],[2,1]]),effects:new Map([[DEFENSE,bps/10000]])}]
    }]},
    applied:{kind:KIND,basis:'exact-front-slot-source-marker',evidence:'skill-table-estimate',reportVerified:false,
      sourceVersion:'1.0.328',heroId:HERO,skillId:SKILL,effectId:EFFECT,markerId:SKILL,
      skillLv:lv,defenseBps:bps,windowMs:WINDOW,clockMs,awakeningProof:proof},
    reason:null
  }
}
