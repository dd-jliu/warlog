// The actual team shield is separate from Lucius's two damage-reduction
// markers, and from the three-second auxiliary Shield Breaker branch.
import { skillOf } from './skillmodel.js'
import { applyV41LuciusTeamMarkerWindows } from './sim41-lucius-team-window.js'

const HERO = 50021, END = 8000, KIND = 'lucius-team-shield-window'
const BASIS = 'observed-nominal-lucius-team-shield-window'
const teamShields = new Map([
  [502155,{effectId:5021550,markerId:502120,fromMs:26186,min:10,max:29}],
  [502165,{effectId:5021650,markerId:502122,fromMs:26184,min:30,max:30}]
])
const slotOK = n => Number.isSafeInteger(n) && n >= 1 && n <= 5
const hpOK = n => Number.isFinite(n) && n > 0
const skip = (unit,reason) => ({unit,applied:null,reason})

export function isV41LuciusTeamShieldWindow(row) {
  const x = teamShields.get(row?.skillId)
  return !!x && row.kind === KIND && row.basis === BASIS && row.heroId === HERO &&
    row.effectId === x.effectId && row.markerId === x.markerId && row.fromMs === x.fromMs &&
    row.toMs === END && Number.isSafeInteger(row.weapon) && row.weapon >= x.min && row.weapon <= x.max &&
    (row.side === 0 || row.side === 1) && slotOK(row.slot)
}

export function applyV41LuciusTeamShieldWindow(raw,unit) {
  // Share the established actor/loadout and team-branch guard. The proof
  // result's altered mitigation durations are expressly NOT used here: the
  // shield remains independently selectable with numerical buffs disabled.
  const proof = applyV41LuciusTeamMarkerWindows(raw,unit)
  if (!proof.applied && proof.reason !== 'lucius-team-window-already-exact')
    return skip(unit,'unverified-lucius-team-shield-carry')
  const rows = unit.skills.filter(s => teamShields.has(s.id))
  const tactic = rows[0], shield = tactic?.shield, x = teamShields.get(tactic?.id)
  const learned = skillOf(tactic?.id), stock = learned?.shields, marker = learned?.buffs?.[x?.markerId]
  if (rows.length !== 1 || !x || unit.gorilla !== false ||
      !hpOK(marker?.n) || Object.keys(marker.effects ?? {}).length !== 0 ||
      !hpOK(stock?.n) || stock.durationMs !== x.fromMs || !hpOK(shield?.perCast) ||
      !hpOK(shield?.perAttack) || shield.perCast !== stock.perCast || shield.perAttack !== stock.perAttack ||
      !(shield.slots instanceof Map) || shield.slots.size !== 6 ||
      [...shield.slots].some(([s,w])=> !(slotOK(s)||s===6) || !hpOK(w) ||
        w!==stock.slots?.[s===6?'gorilla':s]) ||
      [...shield.slots.values()].reduce((sum,w)=>sum+w,0)!==shield.total)
    return skip(unit,'unverified-existing-lucius-team-shield')
  if (shield.every === END) return skip(unit,'lucius-team-shield-window-already-exact')
  if (shield.every !== x.fromMs) return skip(unit,'lucius-team-shield-window-drift')
  const updated = {...tactic,shield:{...shield,every:END}}
  return {unit:{...unit,skills:unit.skills.map(s=>s===tactic?updated:s)},
    applied:{kind:KIND,basis:BASIS,heroId:HERO,skillId:tactic.id,effectId:x.effectId,
      markerId:x.markerId,weapon:raw.weapon,fromMs:x.fromMs,toMs:END},reason:null}
}
