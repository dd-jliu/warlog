// V4.1 candidate: correct one already modeled EW30 Winning Pursuit self
// marker's nominal lifetime only. No new trigger, attack, marker or target.
import { heroSkills } from './dict/heroskills.js'
import { skillOf } from './skillmodel.js'
import { castIntervalOf } from './castinterval.js'

const HERO=50013, SKILL=501362, EFFECT=5013620, MARKER=501334, STAT=76050
const WEAPON=30, OLD=8000, WINDOW=8000, DUE=8272
const KIND='mcgregor-self-marker-window'
const BASIS='observed-nominal-mcgregor-self-marker-window'
const catalog=new Map((heroSkills[HERO]?.skills??[]).map(s=>[s.id,s]))
const pos=x=>Number.isSafeInteger(x)&&x>0
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const skip=(unit,reason)=>({unit,applied:null,reason})

export function isV41McGregorSelfWindow(x) {
  return x?.kind===KIND&&x.basis===BASIS&&x.heroId===HERO&&x.skillId===SKILL&&
    x.effectId===EFFECT&&x.markerId===MARKER&&x.weaponLevel===WEAPON&&x.fromMs===OLD&&x.toMs===WINDOW&&
    (x.side===0||x.side===1)&&pos(x.slot)&&x.slot<=5
}

export function applyV41McGregorSelfWindow(raw,unit) {
  const hp=own(raw,'hp'), type=own(raw,'unitType')
  if (own(raw,'id')!==HERO || (type!==undefined&&type!==1) || unit?.id!==HERO ||
      !pos(unit.slot)||unit.slot>5||unit.target===false||!Number.isFinite(hp)||hp<=0||unit.hp!==hp)
    return skip(unit,'unverified-regular-mcgregor')
  if (own(raw,'weapon')!==WEAPON) return skip(unit,'unverified-mcgregor-ew30')
  const rows=own(raw,'skills')
  if(!Array.isArray(rows)||!rows.length||rows.length>64)return skip(unit,'missing-mcgregor-carries')
  const carries=Array.from({length:rows.length},(_,i)=>own(rows,i))
  const ids=carries.map(s=>own(s,'skillId')), slots=carries.map(s=>own(s,'slot'))
  if(ids.some(id=>!catalog.has(id))||slots.some(k=>!Number.isSafeInteger(k)||k<0)||
      new Set(ids).size!==ids.length||new Set(slots).size!==slots.length||
      own(carries[ids.indexOf(SKILL)],'skillLv')!==1)
    return skip(unit,'unverified-exact-mcgregor-self-carry')
  const def=catalog.get(SKILL), learned=skillOf(SKILL), t=castIntervalOf(SKILL)
  const learnedMarker=learned?.buffs?.[MARKER]
  if(def?.g!==SKILL||def.ml!==1||def.at!==2||def.bf!=='501333|501334|501335'||
      def.pc!=='1|1|1'||def.pn!=='1|1|1'||def.cd!==9100||def.iv!==9100||def.tt||def.pv||def.tp||
      learned?.heroes?.length!==1||learned.heroes[0]!==HERO||learned.firstCastMs!==DUE||
      learned.intervalMs!==DUE||t?.ms!==DUE||learnedMarker?.durationMs!==OLD||
      learnedMarker?.on?.self!==learnedMarker?.n||!pos(learnedMarker.n)||
      learnedMarker.on.ally!==0||learnedMarker.on.enemy!==0||learnedMarker.on.other!==0||
      learnedMarker.effects?.[STAT]?.value!==.05)
    return skip(unit,'mcgregor-self-window-source-drift')
  const compiled=Array.isArray(unit.skills)?unit.skills.filter(s=>s?.id===SKILL):[]
  const native=compiled[0], b=native?.buffs?.[0]
  if(compiled.length!==1||native.at!==DUE||native.every!==DUE||native.ratio!==0||
      native.enemyCount!==0||native.shield!==null||!Array.isArray(native.buffs)||native.buffs.length!==1||
      b?.id!==MARKER||b.onEnemy!==false||b.count!==1||!Number.isFinite(b.selfWeight)||b.selfWeight<=0||
      !(b.slots instanceof Map)||b.slots.size!==0||!(b.effects instanceof Map)||b.effects.size!==1||
      b.effects.get(STAT)!==.05)
    return skip(unit,'unverified-existing-mcgregor-self-marker')
  // The fitted stock is the nominal window itself, so a compiled marker that already carries it
  // is already exact and the rule has nothing to rewrite; any other lifetime is drift.
  if(b.every===WINDOW) return skip(unit,'mcgregor-self-window-already-exact')
  if(b.every!==OLD) return skip(unit,'mcgregor-self-window-drift')
  const prepared={...native,buffs:[{...b,every:WINDOW}]}
  return {unit:{...unit,skills:unit.skills.map(s=>s===native?prepared:s)},
    applied:{kind:KIND,basis:BASIS,heroId:HERO,skillId:SKILL,effectId:EFFECT,markerId:MARKER,
      weaponLevel:WEAPON,fromMs:OLD,toMs:WINDOW},reason:null}
}
