// V4.1 Alpha only: repair two existing Knight's Spirit II marker lifetimes.
// Do not change recipients, values, shields, cast cadence or model data.
import { heroSkills } from './dict/heroskills.js'
import { skillOf } from './skillmodel.js'
import { castIntervalOf } from './castinterval.js'

const HERO = 50021, STAT = 76052, END = 8000
const BASIS = 'observed-nominal-lucius-team-marker-window'
const TARGET_MARKERS = [502115,502119]
const TEAM = new Map([
  [502155,{group:502150,effect:5021550,weapon:[10,29],shieldMarker:502120,legacy:[26186,26186]}],
  [502165,{group:502160,effect:5021650,weapon:[30,30],shieldMarker:502122,legacy:[26186,26184]}],
])
const catalog = new Map((heroSkills[HERO]?.skills ?? []).map(row=>[row.id,row]))
const isTeamFamily = id=>[502110,502150,502160].includes(catalog.get(id)?.g)
const pos = n=>Number.isSafeInteger(n)&&n>0
const own = (o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const skip = (unit,reason)=>({unit,applied:null,reason})

export function isV41LuciusTeamMarkerWindow(row) {
  return row?.basis===BASIS && row.heroId===HERO && TEAM.has(row.skillId) &&
    (row.side===0||row.side===1) && pos(row.slot) && row.slot<=5 &&
    Array.isArray(row.changes) && row.changes.length>0 &&
    row.changes.every(x=>TARGET_MARKERS.includes(x?.markerId) && pos(x.fromMs) && x.toMs===END)
}

export function applyV41LuciusTeamMarkerWindows(raw,unit) {
  const hp=own(raw,'hp'), type=own(raw,'unitType')
  if (own(raw,'id')!==HERO || (type!==undefined && type!==1) || unit?.id!==HERO ||
      !pos(unit.slot)||unit.slot>5||unit.target===false||!Number.isFinite(hp)||hp<=0||unit.hp!==hp)
    return skip(unit,'unverified-regular-lucius')
  const carries=own(raw,'skills')
  if (!Array.isArray(carries)||!carries.length||carries.length>64||
      Array.from({length:carries.length},(_,i)=>own(carries,i)).some(s=>!catalog.has(own(s,'skillId'))))
    return skip(unit,'unverified-lucius-carry')
  const exact=carries.filter(s=>isTeamFamily(own(s,'skillId')))
  if (exact.length!==1) return skip(unit,'missing-or-competing-lucius-team-carry')
  const s=exact[0], skillId=own(s,'skillId'), slot=own(s,'slot'), rule=TEAM.get(skillId)
  if (!rule) return skip(unit,'outside-verified-lucius-team-variant')
  const weapon=own(raw,'weapon')
  if (!pos(weapon)||weapon<rule.weapon[0]||weapon>rule.weapon[1]||!pos(own(s,'skillLv'))||
      !Number.isSafeInteger(slot)||slot<0||carries.filter(c=>own(c,'slot')===slot).length!==1)
    return skip(unit,'unverified-lucius-team-weapon-level')
  const def=catalog.get(skillId), learned=skillOf(skillId), cadence=castIntervalOf(skillId)
  const expectedLinks=[...TARGET_MARKERS,rule.shieldMarker].join('|')
  if (def?.g!==rule.group||def.s!==5||def.at!==2||def.bf!==expectedLinks||
      def.cd!==10000||def.iv!==10000||def.tt||def.pv||def.tp||
      learned?.heroes?.length!==1||learned.heroes[0]!==HERO||learned.intervalMs!==9090||cadence?.ms!==9090)
    return skip(unit,'lucius-team-source-drift')
  const compiled=Array.isArray(unit.skills)?unit.skills.filter(x=>isTeamFamily(x?.id)):[]
  const current=compiled[0]
  if (compiled.length!==1||current.id!==skillId||current.at!==9090||current.every!==9090||
      current.ratio!==0||current.enemyCount!==0||!Array.isArray(current.buffs)||current.buffs.length!==2)
    return skip(unit,'lucius-team-schedule-drift')
  const changes=[]
  for(const [i,id] of TARGET_MARKERS.entries()) {
    const found=current.buffs.filter(b=>b?.id===id), row=found[0], value=row?.effects instanceof Map?row.effects.get(STAT):undefined
    if (found.length!==1||row.onEnemy!==false||!(row.effects instanceof Map)||row.effects.size!==1||
        !Number.isFinite(value)||value<=0||value>=1||id===502119&&value!==0.15||
        (row.every!==END&&row.every!==rule.legacy[i]))
      return skip(unit,'unverified-existing-lucius-marker')
    if (row.every!==END) changes.push({markerId:id,fromMs:row.every,toMs:END})
  }
  if (!changes.length) return skip(unit,'lucius-team-window-already-exact')
  const updated={...current,buffs:current.buffs.map(b=>b.every===END?b:{...b,every:END})}
  return {unit:{...unit,skills:unit.skills.map(sk=>sk===current?updated:sk)},
    applied:{heroId:HERO,skillId,effectId:rule.effect,weapon,
      basis:BASIS,changes},reason:null}
}
