// Display evidence only. Never samples targets, never touches the fight state and never draws a
// random number, so a run with the note on fights exactly like a run with it off.
import { chipSkillsOf } from './chip-skills.js'
import { skillOf } from './skillmodel.js'

// What the model does with each side's chips: how many chip-shaped skills the drone carries, how
// many of them the cast list keeps, and how many of the kept ones the skill table gives a damage
// ratio. `castIds` is the cast list the engine just built for each side, so the kept and dropped
// counts are read off the engine's own decision instead of being re-derived here.
export function chipReceipt(sides, enabled, castIds = [null, null]) {
  if (enabled !== true) return null
  return sides.map((side, j) => {
    const chips = chipSkillsOf(side?.droneUnit, side?.chips)
    const cast = castIds[j] || []
    const kept = chips.skillIds.filter(id => cast.includes(id))
    return {
      carried: chips.skillIds.length,
      kept: kept.length,
      dropped: chips.skillIds.length - kept.length,
      withDamage: kept.filter(id => (skillOf(id)?.damageOverAttack?.median ?? 0) > 0).length,
      branch: chips.branch,
      verified: chips.verified,
      branchOnly: chips.branchOnly,
      // The ids no worn chip accounts for. The family ratio this used to carry is gone: a side that
      // wears one chip per slot contains every family digit by construction, so it always scored 1.
      orphans: chips.orphans,
      cfgIds: chips.cfgIds,
      lv: chips.lv,
      stars: chips.stars
    }
  })
}
