import { skillRemoves, skillRemovesEffectIdSkills, REMOVED_BUFF_IDS } from './dict/skillremoves.js'

// Evidence reader for buff removal (dispel). The generated table in src/dict/skillremoves.js is
// keyed by the wire effectId of the phase-7 removal action; the engine knows only the casting
// skill id, so this module resolves skill id -> effect row(s).
//
// This module decides nothing. It answers "what has this skill been seen removing?"; the
// hand-written gate in src/sim41-removal-declarations.js says what is switched on, and the engine
// acts only on ids that are both declared and evidenced here.

// The five casting skills whose removal rows belong to an exclusive-weapon effect row rather than
// to skillId x 10 (81 of the corpus's 4,811 rows). 5007050 is shared: it is both 500705 x 10 and
// the weapon row of 500745, which is why the generated table also records the contributing skills.
export const EXCLUSIVE_WEAPON_EFFECT_IDS = new Map([
  [500745, [5007050]],
  [500755, [5007150, 5007100]],
  [500775, [5007500]],
  [502190, [5021452]],
  [502265, [5022600]]
])

export const REMOVABLE_BUFF_IDS = new Set(REMOVED_BUFF_IDS)

// The wire effect row(s) a casting skill's removals were logged under.
export const effectIdsOf = skillId => {
  if (!Number.isSafeInteger(skillId)) return []
  return [...new Set([skillId * 10, ...(EXCLUSIVE_WEAPON_EFFECT_IDS.get(skillId) ?? [])])]
}

// One entry per effect row, exactly as generated. Null for an effect row with no removal evidence.
export const removesOfEffectId = effectId => skillRemoves[effectId] ?? null

// Which casting skills contributed the rows of an effect row (more than one for a shared
// exclusive-weapon row).
export const skillsOfEffectId = effectId => skillRemovesEffectIdSkills[effectId] ?? []

const cache = new Map()

// The merged evidence for a casting skill, or null when no effect row of that skill has any.
// Shape: { enemy: number[], own: number[], self: number[], rows, reports, effectIds }.
// `own` is another unit of the caster's side and `self` is the caster; a skill with two effect
// rows (500755) gets the union of their ids and the sum of their rows, and its `reports` is the
// larger of the two counts, because the generated table keeps counts, not report sets.
export function removesOf (skillId) {
  if (!Number.isSafeInteger(skillId)) return null
  if (cache.has(skillId)) return cache.get(skillId)
  const effectIds = effectIdsOf(skillId)
  const parts = effectIds.map(removesOfEffectId).filter(Boolean)
  let out = null
  if (parts.length === 1) out = { ...parts[0], effectIds: effectIds.filter(id => removesOfEffectId(id)) }
  else if (parts.length > 1) {
    const union = key => [...new Set(parts.flatMap(p => p[key]))].sort((a, b) => a - b)
    out = {
      enemy: union('enemy'), own: union('own'), self: union('self'),
      rows: parts.reduce((n, p) => n + p.rows, 0),
      reports: Math.max(...parts.map(p => p.reports)),
      effectIds: effectIds.filter(id => removesOfEffectId(id))
    }
  }
  cache.set(skillId, out)
  return out
}
