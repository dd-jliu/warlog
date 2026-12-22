// Exact ordinary-PvP Alpha corrections for this marker only. No recipient,
// typed reader, shield or dispatch change. Default V4 retains pooled values.
import { heroSkills } from './dict/heroskills.js'
import { skillOf } from './skillmodel.js'
import { castIntervalOf } from './castinterval.js'

const HERO=50006, SKILL=500655, EFFECT=5006550, MARKER=500615, STAT=76051
const BEFORE=26280, AFTER=8000, VALUE=.311
// The pinned source row and prior same-owner grants agree at these two
// discrete stages only. These are marker values, not flat final damage cuts.
const EW15=Object.freeze({toValue:.305,amountBasis:'frozen-original-ew15-lv35'})
const EW30=Object.freeze({toValue:.320,amountBasis:'frozen-original-ew30-lv40-slot2'})
export function murphyBarrierAmountStage(weapon,level,carrySlot) {
  if(!Number.isSafeInteger(carrySlot)||carrySlot<1)return null
  if(weapon===15&&level===35)return EW15
  if(weapon===30&&level===40&&carrySlot===2)return EW30
  return null
}
const KIND='murphy-barrier-window', BASIS='opened-exact-murphy-barrier-duration'
const definition=heroSkills[HERO]?.skills?.find(s=>s?.id===SKILL)
const slotOK=n=>Number.isSafeInteger(n)&&n>=1&&n<=5
// Exact tuples, not ranges. An opened raw-rank-26 original is still required.
export const isV41MurphyBarrierBuild=(weapon,level)=>
  (weapon===15&&level===35)||(weapon===30&&level===40)
const exactScope=r=>r?.heroId===HERO&&r.skillId===SKILL&&isV41MurphyBarrierBuild(r.weaponLevel,r.skillLevel)&&
  r.mode===8&&r.version===8&&
  (r.side===0||r.side===1)&&slotOK(r.slot)&&Number.isSafeInteger(r.carrySlot)&&r.carrySlot>0

export function isV41MurphyBarrierWindow(row) {
  return exactScope(row)&&row.kind===KIND&&row.basis===BASIS&&row.effectId===EFFECT&&
    row.markerId===MARKER&&row.fromMs===BEFORE&&row.toMs===AFTER
}

export function isV41MurphyBarrierAmount(row) {
  if(!isV41MurphyBarrierWindow(row))return false
  const stage=murphyBarrierAmountStage(row.weaponLevel,row.skillLevel,row.carrySlot)
  return !!stage&&row.amountBasis===stage.amountBasis&&row.fromValue===VALUE&&row.toValue===stage.toValue
}

export function applyV41MurphyBarrierWindow(unit, scope, { backedAmount=false } = {}) {
  const unchanged={unit,applied:null}
  const known=skillOf(SKILL), source=known?.buffs?.[MARKER]
  if(!exactScope(scope)||unit?.id!==HERO||unit.slot!==scope.slot||unit.gorilla!==false||
     unit.army!=='tank'||!(unit.hp>0)||unit.target===false||!Array.isArray(unit.skills)||
     definition?.g!==500650||definition.s!==5||definition.bf!=='500615'||
     known?.heroes?.length!==1||known.heroes[0]!==HERO||
     source?.durationMs!==BEFORE||source.effects?.[STAT]?.value!==VALUE||
     castIntervalOf(SKILL)?.ms!==9090) return unchanged
  const exact=unit.skills.filter(s=>s?.id===SKILL), s=exact[0]
  if(exact.length!==1||s.at!==9090||s.every!==9090||s.ratio!==0||s.enemyCount!==0||
     s.shield!==null||!Array.isArray(s.buffs)||s.buffs.length!==1) return unchanged
  const [b]=s.buffs
  if(b?.id!==MARKER||b.every!==BEFORE||b.onEnemy!==false||
     !(b.effects instanceof Map)||b.effects.size!==1||b.effects.get(STAT)!==VALUE) return unchanged
  const stage=backedAmount===true&&murphyBarrierAmountStage(scope.weaponLevel,scope.skillLevel,scope.carrySlot)
  const updated={...s,buffs:[{...b,every:AFTER,
    ...(stage?{effects:new Map([[STAT,stage.toValue]])}:{})}]}
  return {unit:{...unit,skills:unit.skills.map(row=>row===s?updated:row)},
    applied:{...scope,kind:KIND,basis:BASIS,effectId:EFFECT,markerId:MARKER,fromMs:BEFORE,toMs:AFTER,
      ...(stage?{...stage,fromValue:VALUE}:{})}}
}
