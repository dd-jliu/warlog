// Display evidence only. Never sample targets or consume the simulation's RNG.
import { pickTarget } from './targetrules.js'

export function droneReceipt(sides, enabled) {
  if (!enabled) return null
  const missing = sides.map(({ droneUnit }) => {
    const value = droneUnit?.attack
    return Array.isArray(droneUnit?.skills) && !(Number.isFinite(value) && value >= 0)
  })
  if (!missing.some(Boolean)) return null
  const skipped = [false, false]
  return {
    skipped,
    observe(side, caster, skill, live, heroes, foes, hp) {
      if (!missing[side] || skipped[side] || caster.slot !== 7 ||
          !(skill.ratio > 0 && skill.enemyCount > 0)) return
      // The scheduler can pick a weighted live target or an eligible single-hero rule.
      if (live.some(k => (foes[k].slot === 6 ? skill.gorilla : skill.slots[k + 1]) > 0)) {
        skipped[side] = true
      } else if (skill.rule && skill.enemyCount === 1 && heroes.length &&
          !(skill.gorilla > 0 && live.length > heroes.length)) {
        const ctx = { alive: heroes.map(k => k + 1), attack: {}, hp: {} }
        for (const k of heroes) {
          ctx.attack[k + 1] = foes[k].attack
          ctx.hp[k + 1] = hp[k]
        }
        skipped[side] = pickTarget(skill.rule, caster.slot, ctx) !== undefined
      }
    }
  }
}
