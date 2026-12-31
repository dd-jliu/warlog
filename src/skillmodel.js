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
// durationMsValues is null for a buff that always lasts the same time and, for a buff whose
// lifetime depends on the caster's skill level or the game version, the distinct lifetimes with
// the number of rows that evidenced each. durationMs of such a row is only the median of those
// members, so a consumer that needs the lifetime has to read durationMsValues.
export const buffsOf = id => Object.entries(skillModel[id]?.buffs || {}).map(([buffId, b]) => ({
  buffId: Number(buffId),
  n: b.n,
  removes: b.removes,
  durationMs: b.durationMs,
  durationMsValues: b.durationMsValues ?? null,
  effects: Object.entries(b.effects || {}).map(([effectId, e]) => ({ effectId: Number(effectId), n: e.n, value: e.value }))
}))

// The members of a fitted duration family, or null when the row's lifetime is one constant.
// `row` is a fitted buff row (skillOf(id).buffs[buffId]) or a compiled buff carrying the same field.
export const durationFamilyOf = row => row?.durationMsValues ?? null

// True when `ms` is one of the members of a fitted duration family.
export const durationFamilyHas = (row, ms) =>
  Number.isSafeInteger(ms) && Object.hasOwn(durationFamilyOf(row) ?? {}, String(ms))

// True when every member of a fitted duration family is a lifetime the family's own formula can
// produce - base + perLevel * level, level a whole number from 1 up.
export const durationFamilyFits = (row, base, perLevel) => {
  const values = durationFamilyOf(row)
  if (!values || typeof values !== 'object') return false
  const members = Object.keys(values)
  return members.length > 0 && members.every(k => {
    const v = Number(k)
    return Number.isSafeInteger(v) && Number(k) === v && v >= base + perLevel && (v - base) % perLevel === 0
  })
}

// True when the row is such a family and the lifetime the formula gives at `level` is one of its
// members. This is how a pin reads a level-dependent row: it never compares durationMs, which is
// only the family's median.
export const durationFamilyHolds = (row, base, perLevel, level) =>
  durationFamilyFits(row, base, perLevel) && Number.isSafeInteger(level) && level >= 1 &&
  durationFamilyHas(row, base + perLevel * level)
