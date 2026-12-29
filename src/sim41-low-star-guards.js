// Shared fail-closed guards for the V4.1 low-star table projections.
// Reviewer REVISE items (2026-12-24) for Swift, Carlie, Williams, Lucius and
// Murphy share one admission family:
//   1. competing / replaced replacement parents abstain (old base normal/tactic
//      plus upgraded low-star parent, or any second parent in the family);
//   2. a contradictory original actor level (Lv0, missing or non-positive) abstains;
//   3. unproven carry/source slots (out of range, duplicate, or a parent outside
//      its canonical source slot) abstain;
//   4. receipt ratio/factor math is exact - a tampered positive factor abstains;
//   5. level-invariant tier estimates disclose a fixed star-tier reference value.
// No module-specific model data lives here; callers supply the catalog and tier ids.

export const own = (o, k) => o && typeof o === 'object' ? Object.getOwnPropertyDescriptor(o, k)?.value : undefined

// The wire carry list can hold the four core skills plus up to four
// supplemental entries (for example Carlie EW30 extras occupy slots 5-8).
export const LOW_STAR_MAX_CARRY_SLOT = 8

const positiveInt = n => Number.isSafeInteger(n) && n > 0

// requireAttack defaults to true and is only relaxed by buff-only projections
// whose compiled row never reads attack (ratio 0, enemyCount 0); every other
// admission condition stays identical.
export function lowStarActorOK(rawHero, unit, index, { heroId, army, requireAttack = true } = {}) {
  const rawId = own(rawHero, 'id'), hp = own(rawHero, 'hp'), unitType = own(rawHero, 'unitType')
  const level = own(rawHero, 'level')
  return rawId === heroId && unit?.id === heroId &&
    (unitType === undefined || unitType === 1) && unit.target !== false &&
    Number.isFinite(hp) && hp > 0 && hp === unit.hp &&
    (!requireAttack || (Number.isFinite(unit.attack) && unit.attack > 0)) &&
    Number.isSafeInteger(unit.slot) && unit.slot >= 1 && unit.slot <= 5 && unit.slot === index + 1 &&
    unit.army === army && unit.gorilla === false &&
    // Guard 2: the original actor's typed hero level has to be a real positive
    // level. Lv0 / absent / malformed levels contradict the projection premise.
    positiveInt(level)
}

// Guard 3 (row shape and source slots): every carried row must be a known id,
// a positive safe skill level, a distinct proven slot 1..LOW_STAR_MAX_CARRY_SLOT.
export function lowStarCarryRows(rawHero, known, name) {
  const carried = own(rawHero, 'skills')
  const reason = 'unverified-' + name + '-low-star-carry'
  if (!Array.isArray(carried) || !carried.length || carried.length > 64) return { ok: false, reason }
  const rows = Array.from({ length: carried.length }, (_, i) => {
    const s = own(carried, i)
    return s && typeof s === 'object'
      ? { skillId: own(s, 'skillId'), skillLv: own(s, 'skillLv'), slot: own(s, 'slot') } : null
  })
  if (rows.some(r => !r || !known.has(r.skillId)) ||
      new Set(rows.map(r => r.slot)).size !== rows.length ||
      new Set(rows.map(r => r.skillId)).size !== rows.length ||
      rows.some(r => !Number.isSafeInteger(r.slot) || r.slot < 1 || r.slot > LOW_STAR_MAX_CARRY_SLOT ||
        !Number.isSafeInteger(r.skillLv) || r.skillLv < 1))
    return { ok: false, reason }
  return { ok: true, rows }
}

// Guard 1 (replacement-parent consistency) and the canonical parent slot part
// of guard 3. replacedGroups lists the older families the low-star family
// replaces (for example 500700 for Williams 500740); carrying one alongside the
// low-star parent contradicts the replacement premise and fails closed.
export function lowStarParentRow(rows, known, { name, starGroup, five, parentSlot, replacedGroups = [], accept }) {
  const competing = 'missing-or-competing-' + name + '-low-star-parent'
  const parents = rows.filter(r => known.get(r.skillId).g === starGroup)
  if (parents.length !== 1) return { ok: false, reason: competing }
  const parentRow = parents[0]
  if (parentRow.skillId === five || !accept(parentRow.skillId)) return { ok: false, reason: competing }
  const replaced = new Set(replacedGroups)
  if (replaced.size && rows.some(r => replaced.has(known.get(r.skillId)?.g))) return { ok: false, reason: competing }
  if (parentRow.slot !== parentSlot) return { ok: false, reason: 'unverified-' + name + '-low-star-carry' }
  return { ok: true, parentRow }
}

// Guard 4: exact receipt math helpers. A tampered positive factor (for example
// 99) or a ratio that does not equal donorRatio * factor is rejected.
export function exactFactor(actual, expected) {
  return Number.isFinite(actual) && Number.isFinite(expected) && expected > 0 && actual === expected
}
export function exactRatio(actual, donorRatio, factor) {
  return Number.isFinite(actual) && Number.isFinite(donorRatio) && donorRatio > 0 &&
    Number.isFinite(factor) && factor > 0 && actual === donorRatio * factor
}

// Guard 5: disclosure for tier estimates whose ratio does not vary with skill
// level (including every four-star Lv1/5/10/20 estimate).
const FIXED_REFERENCE = {
  en: ' Fixed star-tier reference value; not validated separately for each skill level.',
  de: ' Fester Sternen-Referenzwert; nicht für jede Skill-Stufe gesondert validiert.',
  zh: ' 固定星级参考值，未按技能等级分别验证。'
}
export function fixedReferenceDisclosure(lang, levelInvariant) {
  return levelInvariant ? (FIXED_REFERENCE[lang] ?? FIXED_REFERENCE.en) : ''
}
