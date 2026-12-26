// V4.1: only Fiona's measured base Atomic Blast at the existing exact
// opening +10% tactic-speed stratum. Do not divide the realized 9090-ms
// first timing again or generalize to other percentages or tactics.
import { heroSkills } from './dict/heroskills.js'
import { castIntervalOf } from './castinterval.js'
import { skillOf } from './skillmodel.js'

const HERO=50014, SKILL=501415, EFFECT=5014150, SPEED=75750
const FIRST=9090, OLD_EVERY=10000, EVERY=9090
const KIND='fiona-tactic-recurrence'
const BASE_NORMAL=501400, EW_NORMAL=501440, EW20_SPECIALIST=501470
const catalog=new Map((heroSkills[HERO]?.skills??[]).map(r=>[r.id,r]))
const tactics=new Set([501410,501450,501460])
const isTactic=id=>tactics.has(catalog.get(id)?.g)
const pos=n=>Number.isSafeInteger(n)&&n>0
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const skip=(unit,reason)=>({unit,applied:null,reason})

export const isV41FionaTacticCadence = row=>row?.kind===KIND&&row.heroId===HERO&&row.skillId===SKILL&&
  row.effectId===EFFECT&&row.stockRepeatMs===OLD_EVERY&&row.repeatMs===EVERY

export function applyV41FionaTacticCadence(rawHero,unit) {
  const hp=own(rawHero,'hp'), type=own(rawHero,'unitType')
  if (own(rawHero,'id')!==HERO || (type!==undefined&&type!==1) || unit?.id!==HERO ||
      !pos(unit.slot)||unit.slot>5||unit.target===false||!Number.isFinite(hp)||hp<=0||unit.hp!==hp)
    return skip(unit,'unverified-regular-fiona')
  const carries=own(rawHero,'skills')
  if (!Array.isArray(carries)||!carries.length||carries.length>64||
      Array.from({length:carries.length},(_,i)=>own(carries,i)).some(s=>!catalog.has(own(s,'skillId'))))
    return skip(unit,'unverified-fiona-carry')
  const exact=carries.filter(s=>isTactic(own(s,'skillId'))), s=exact[0], slot=own(s,'slot'), weapon=own(rawHero,'weapon')
  if (exact.length!==1||own(s,'skillId')!==SKILL||!pos(own(s,'skillLv'))||
      !Number.isSafeInteger(slot)||slot<0||carries.filter(q=>own(q,'slot')===slot).length!==1||
      (weapon!=null&&(!Number.isSafeInteger(weapon)||weapon<0||weapon>=10)))
    return skip(unit,'unverified-base-fiona-tactic')

  // Pinned 1.0.328: no EW has 501400, every EW swaps it for
  // 501440, and 501470 only exists on EW20+ (after 501410 is
  // replaced). Decline contradictions, not absent EW or unproved
  // preview/child IDs. Never fill in equipment or another skill.
  const groups=carries.map(c=>catalog.get(own(c,'skillId')).g)
  const normals=groups.filter(g=>g===BASE_NORMAL||g===EW_NORMAL)
  if (groups.includes(EW20_SPECIALIST)||normals.length>1||
      (weapon!=null&&normals.length===1&&normals[0]!==(weapon===0?BASE_NORMAL:EW_NORMAL)))
    return skip(unit,'incompatible-source-fiona-carry')

  // Use only the selected hero's start snapshot. Ordinary gear swaps do
  // not grant this stat in the pinned equipment tables. A missing,
  // conflicting, malformed or other speed is never converted to +10%.
  const effects=own(rawHero,'effects')
  if (!Array.isArray(effects)||!effects.length||effects.length>4096)
    return skip(unit,'no-explicit-fiona-tactic-speed')
  const rows=Array.from({length:effects.length},(_,i)=>own(effects,i))
  const speed=rows.filter(q=>own(q,'effectId')===SPEED)
  const value=own(speed[0],'value')
  if (rows.some(q=>!pos(own(q,'effectId')))||speed.length!==1||!Number.isFinite(value)||
      Math.fround(value)!==Math.fround(.1))
    return skip(unit,'outside-observed-fiona-tactic-speed')

  const source=catalog.get(SKILL), interval=castIntervalOf(SKILL), learned=skillOf(SKILL)
  if (source?.g!==501410||source.s!==5||source.nr!==26||source.ml!==30||
      source.na||source.at!==1||source.tt||source.pv||source.tp||
      source.cd!==OLD_EVERY||source.iv!==OLD_EVERY||source.bf||source.pp||source.ob||
      interval?.ms!==OLD_EVERY||interval.from!=='table'||learned?.heroes?.length!==1||
      learned.heroes[0]!==HERO||learned.firstCastMs!==FIRST||learned.intervalMs!==EVERY)
    return skip(unit,'fiona-tactic-source-drift')
  // Negative only: this already-scheduled five-star form contradicts a
  // known below-required raw rank, or an explicit unequipped level above
  // the native cap. Missing/malformed rank is not a new eligibility test;
  // the equipped stages have a separate cap and keep their old behavior.
  const rank=own(rawHero,'star')
  if(pos(rank)&&rank<source.nr)return skip(unit,'contradictory-known-fiona-rank')
  if(weapon===0&&own(s,'skillLv')>source.ml)return skip(unit,'contradictory-native-fiona-skill-level')
  const scheduled=Array.isArray(unit.skills)?unit.skills.filter(s=>isTactic(s?.id)):[]
  const x=scheduled[0]
  if (scheduled.length!==1||x.id!==SKILL||x.at!==FIRST||!Number.isFinite(x.ratio)||x.ratio<=0||
      !(x.enemyCount>0)||x.shield||!Array.isArray(x.buffs)||x.buffs.length!==0)
    return skip(unit,'fiona-tactic-schedule-drift')
  if (x.every===EVERY)return skip(unit,'fiona-tactic-recurrence-already-exact')
  if (x.every!==OLD_EVERY)return skip(unit,'fiona-tactic-schedule-drift')
  return {
    unit:{...unit,skills:unit.skills.map(sk=>sk===x?{...sk,every:EVERY}:sk)},
    applied:{kind:KIND,heroId:HERO,skillId:SKILL,effectId:EFFECT,firstMs:FIRST,
      stockRepeatMs:OLD_EVERY,repeatMs:EVERY,openingCooldownBps:1000,
      basis:'observed-fiona-exact-opening-plus-ten'},
    reason:null
  }
}
