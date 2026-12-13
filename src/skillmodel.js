import { skillModel } from './dict/skillmodel.js'

// The v4 skill table. Every number is measured from the action log of the sample pool, so a
// skill the pool never casts has no entry and the simulator has to fall back on a default.
export const skillOf = id => skillModel[id] || null

export const skillIds = () => Object.keys(skillModel).map(Number)

// The median time between two casts of the skill by the same unit, in milliseconds.
export const castIntervalMs = id => skillModel[id]?.intervalMs ?? null

// The median non-critical hit divided by the caster's attack. Null for a skill that never damages.
export const damageOverAttack = id => skillModel[id]?.damageOverAttack?.median ?? null

// A skill can hit both sides at once, so the two questions are asked separately.
const reaches = (hist, above) => Object.entries(hist || {}).some(([n, casts]) => Number(n) > above && casts > 0)
export const targetsEnemies = id => reaches(skillModel[id]?.enemyTargets, 0)
export const targetsAllies = id => reaches(skillModel[id]?.allyTargets, 0)

// One entry per buff the skill applies, with the effect it changes and the value it sets.
export const buffsOf = id => Object.entries(skillModel[id]?.buffs || {}).map(([buffId, b]) => ({
  buffId: Number(buffId),
  n: b.n,
  removes: b.removes,
  durationMs: b.durationMs,
  effects: Object.entries(b.effects || {}).map(([effectId, e]) => ({ effectId: Number(effectId), n: e.n, value: e.value }))
}))
