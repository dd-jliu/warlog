// Opening-only player/simulator projection shared by player storage and private roster matching.
const num = v => typeof v === 'number' && Number.isFinite(v) ? v : 0
// The report carries the drone's attack twice: 50082 is the value before the panel's bonus round
// and 50099 is the value after it (byte-for-byte the side's own 50007). The engine has always
// measured a drone hit against 50082, so `droneFinalAttack` opts into the bonus-included value;
// with the switch off nothing here changes, and no published number moves.
const DRONE_ATTACK_BASE = 50082
const DRONE_ATTACK_FINAL = 50099
// The single source for the switch's answer when a caller states no preference: flipping this one
// line is the whole default change, at every read site. `??` (not `||`) is what lets an explicit
// `false` still mean "no" while an absent option means "whatever this line says".
export const DRONE_FINAL_ATTACK_DEFAULT = false
const droneAttack = (unit, opts) => {
  const of = id => {
    const e = (unit?.effects || []).find(x => x.effectId === id)
    return e?.value
  }
  const base = of(DRONE_ATTACK_BASE), final = of(DRONE_ATTACK_FINAL)
  const effective = (opts?.droneFinalAttack ?? DRONE_FINAL_ATTACK_DEFAULT) ? num(final) || num(base) : num(base) || num(final)
  // Preserve a recorded zero for display without changing the engine's existing positive fallback.
  return effective > 0 || (effective === 0 && (final === 0 || base === 0)) ? effective : undefined
}

export function droneUnitOf(unit, opts) {
  if (!unit) return undefined
  // The worn chips travel with the drone they are worn on, so a saved record can tell a
  // chip-shaped skill from one the drone carries in its own kit.
  const projected = { id: unit.heroId, level: unit.level, skills: structuredClone(unit.skills || []),
    chips: structuredClone(unit.chips || unit.skillChipInfos || []) }
  const attack = droneAttack(unit, opts)
  if (attack !== undefined) projected.attack = attack
  return projected
}
