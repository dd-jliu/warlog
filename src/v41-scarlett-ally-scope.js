// Exclusion only, after the incumbent draw. Keep the existing pool depletion
// and RNG, do not choose a fallback or infer the adjacency/rear priority.
const regularSlot = n => Number.isInteger(n) && n >= 1 && n <= 5

/**
 * Exact gold Scarlett PvP support writes with documented non-self scope.
 * Identity is bound by owning hero, carried skill, PvP effect and live marker;
 * the same number in another namespace does not match. 'false' means the
 * selected write is unchanged, not that a non-self target is game-certified.
 * No 502600 shield, own 502615 grant or stat/expiry change is authorized here.
 */
export function excludesScarlettAllyWrite({
  pvp, heroId, skillId, effectId, markerId, onEnemy, casterRegular, recipientRegular, casterSlot, recipientSlot
} = {}) {
  if (pvp !== true || heroId !== 50026 || onEnemy !== false || casterRegular !== true || recipientRegular !== true ||
      !regularSlot(casterSlot) || casterSlot !== recipientSlot) return false
  return (skillId === 502625 && effectId === 5026250 && markerId === 502625) ||
    (skillId === 502615 && effectId === 5026150 && markerId === 502635)
}
