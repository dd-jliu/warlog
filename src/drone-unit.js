// Opening-only player/simulator projection shared by player storage and private roster matching.
const num = v => typeof v === 'number' && Number.isFinite(v) ? v : 0
// The drone's own final attack: effect 50082, with 50099 as the value before the last round of
// bonuses. A drone carries no hero attack effect (50015), so its hits are measured against this.
const DRONE_ATTACK = 50082
const DRONE_ATTACK_BASE = 50099
const droneAttack = u => {
  const of = id => {
    const e = (u?.effects || []).find(x => x.effectId === id)
    return e?.value
  }
  const final = of(DRONE_ATTACK), base = of(DRONE_ATTACK_BASE)
  const effective = num(final) || num(base)
  // Preserve a recorded zero for display without changing the engine's existing positive fallback.
  return effective > 0 || (effective === 0 && (final === 0 || base === 0)) ? effective : undefined
}

export function droneUnitOf(unit) {
  if (!unit) return undefined
  // The worn chips travel with the drone they are worn on, so a saved record can tell a
  // chip-shaped skill from one the drone carries in its own kit.
  const projected = { id: unit.heroId, level: unit.level, skills: structuredClone(unit.skills || []),
    chips: structuredClone(unit.chips || unit.skillChipInfos || []) }
  const attack = droneAttack(unit)
  if (attack !== undefined) projected.attack = attack
  return projected
}
