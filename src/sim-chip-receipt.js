// Display evidence only. Never samples targets, never touches the fight state and never draws a
// random number, so a run with the note on fights exactly like a run with it off.
import { chipSkillsOf } from './chip-skills.js'
import { skillOf } from './skillmodel.js'
import { chipDamageOn, damageSlotOf } from './chip-damage.js'

// What the model does with each side's chips: how many chip-shaped skills the drone carries, how
// many of them the cast list keeps, and how many of the kept ones the skill table gives a damage
// ratio. `castIds` is the cast list the engine just built for each side, so the kept and dropped
// counts are read off the engine's own decision instead of being re-derived here.
// `opts` is the fight's own options, read for one thing only: the chip damage switch. The count
// below used to ask the dictionary directly, which was honest while no chip entry carried a ratio
// and would be a lie now that some do: the published arm leaves that ratio unread, so it has to
// report zero, and a receipt that booked one would make the off-arm equivalence claim stale.
export function chipReceipt(sides, enabled, castIds = [null, null], opts = null) {
  if (enabled !== true) return null
  return sides.map((side, j) => {
    const chips = chipSkillsOf(side?.droneUnit, side?.chips)
    const cast = castIds[j] || []
    const kept = chips.skillIds.filter(id => cast.includes(id))
    return {
      carried: chips.skillIds.length,
      kept: kept.length,
      dropped: chips.skillIds.length - kept.length,
      withDamage: kept.filter(id => damageSlotOf(id, skillOf(id)?.damageOverAttack, opts)?.median > 0).length,
      // How much of what this note books is a carry-over rather than a fit: an id the reports
      // evidenced with four hits or fewer carries that mark in the dictionary, so it is read here
      // rather than recomputed from n.
      extrapolated: chipDamageOn(opts) ? kept.filter(id => skillOf(id)?.damageOverAttack?.extrapolated === true).length : 0,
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
