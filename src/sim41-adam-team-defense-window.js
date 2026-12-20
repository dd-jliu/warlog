// V4.1 Alpha: exact gold Adam's existing 502272 team defense, window only.
// 502255 type-8 state and 502225 Spike Armor are separate branches.
import { heroSkills } from './dict/heroskills.js'
import { weaponSkillCaps } from './dict/weaponcaps.js'
import { castIntervalOf } from './castinterval.js'
import { skillOf } from './skillmodel.js'

const HERO=50022, SKILL=502255, EFFECT=5022550, GROUP=502250, MARKER=502272, STAT=75251
const OLD=18754, TICK=9090, KIND='adam-team-defense-window'
const BASIS='observed-nominal-adam-team-defense-window'
const levels=new Set([26,33,36,37,40])
const windowOf=lv=>levels.has(lv)?7000+60*lv:null
const catalog=new Map((heroSkills[HERO]?.skills??[]).map(s=>[s.id,s]))
const counterFamily=id=>[502210,GROUP].includes(catalog.get(id)?.g)
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const posInt=x=>Number.isSafeInteger(x)&&x>0
const regularSlot=x=>posInt(x)&&x<=5
const validWeight=x=>Number.isFinite(x)&&x>0
const validEW=x=>Number.isSafeInteger(x)&&x>=10&&x<=30
const supportedPair=(weapon,level)=>{
  if(!validEW(weapon)||!levels.has(level)) return false
  const cap=weaponSkillCaps[weapon]
  return posInt(cap)&&level<=cap
}
const skip=(unit,reason)=>({unit,applied:null,reason})

export function isV41AdamTeamDefenseWindow(row) {
  return row?.kind===KIND&&row.basis===BASIS&&row.heroId===HERO&&row.skillId===SKILL&&row.effectId===EFFECT&&
    row.markerId===MARKER&&supportedPair(row.weaponLevel,row.skillLevel)&&row.fromMs===OLD&&
    row.toMs===windowOf(row.skillLevel)&&(row.side===0||row.side===1)&&regularSlot(row.slot)
}

export function applyV41AdamTeamDefenseWindow(raw,unit) {
  const hp=own(raw,'hp'),type=own(raw,'unitType')
  if(own(raw,'id')!==HERO||(type!==undefined&&type!==1)||unit?.id!==HERO||
      unit.army!=='missile'||unit.gorilla!==false||unit.target===false||!regularSlot(unit.slot)||
      !Number.isFinite(hp)||hp<=0||hp!==unit.hp) return skip(unit,'unverified-regular-adam')
  const rawCarries=own(raw,'skills'), weaponLevel=own(raw,'weapon')
  if(!validEW(weaponLevel)||!Array.isArray(rawCarries)||!rawCarries.length||rawCarries.length>64)
    return skip(unit,'unverified-adam-weapon-or-carries')
  const carries=Array.from({length:rawCarries.length},(_,i)=>own(rawCarries,i))
  const family=carries.filter(s=>counterFamily(own(s,'skillId')))
  const carry=family[0],slot=own(carry,'slot'),skillLevel=own(carry,'skillLv'),toMs=windowOf(skillLevel)
  if(carries.some(c=>!catalog.has(own(c,'skillId')))||family.length!==1||own(carry,'skillId')!==SKILL||
      !supportedPair(weaponLevel,skillLevel)||!Number.isSafeInteger(slot)||slot<0||carries.filter(c=>own(c,'slot')===slot).length!==1)
    return skip(unit,'unverified-adam-team-defense-carry')

  const def=catalog.get(SKILL), learned=skillOf(SKILL), cadence=castIntervalOf(SKILL)
  const ref=learned?.buffs?.[MARKER]
  if(def?.g!==GROUP||def.s!==5||def.at!==2||def.bf!=='502255|502225'||def.cd!==10000||def.iv!==10000||
      def.tt||def.pv||def.tp||learned?.heroes?.length!==1||learned.heroes[0]!==HERO||
      learned.firstCastMs!==TICK||learned.intervalMs!==TICK||cadence?.ms!==TICK||
      ref?.durationMs!==OLD||ref.on?.enemy!==0||ref.effects?.[STAT]?.value!==.1||
      Object.keys(ref.effects).length!==1) return skip(unit,'adam-team-defense-source-drift')
  const compiled=Array.isArray(unit.skills)?unit.skills.filter(s=>counterFamily(s?.id)):[]
  const tactic=compiled[0]
  if(compiled.length!==1||tactic.id!==SKILL||tactic.at!==TICK||tactic.every!==TICK||tactic.ratio!==0||
      tactic.enemyCount!==0||tactic.shield!==null||!Array.isArray(tactic.buffs)||tactic.buffs.length!==2||
      tactic.buffs.filter(b=>b?.id===502225&&b.onEnemy===false).length!==1)
    return skip(unit,'adam-team-defense-schedule-drift')
  const target=tactic.buffs.filter(b=>b?.id===MARKER),marker=target[0]
  if(target.length!==1||marker.onEnemy!==false||!(marker.effects instanceof Map)||marker.effects.size!==1||
      marker.effects.get(STAT)!==.1||!posInt(marker.count)||!(marker.slots instanceof Map)||marker.slots.size!==5||
      [1,2,3,4,5].some(s=>!validWeight(marker.slots.get(s))))
    return skip(unit,'unverified-existing-adam-team-defense')
  if(marker.every===toMs)return skip(unit,'adam-team-defense-already-exact')
  if(marker.every!==OLD)return skip(unit,'adam-team-defense-window-drift')
  const updated={...tactic,buffs:tactic.buffs.map(b=>b===marker?{...b,every:toMs}:b)}
  return {unit:{...unit,skills:unit.skills.map(s=>s===tactic?updated:s)},
    applied:{kind:KIND,basis:BASIS,heroId:HERO,skillId:SKILL,effectId:EFFECT,markerId:MARKER,
      weaponLevel,skillLevel,fromMs:OLD,toMs},reason:null}
}
