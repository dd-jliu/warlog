// V4.1 only: exact DVA first normal from a selected starting squad.
// The saved-player format retains a reported start list when present, but
// does not attest that all opening effects are present. Do not equate that
// list with a full-width measurement of live attack speed.
import { heroSkills } from './dict/heroskills.js'
import { castIntervalOf } from './castinterval.js'
import { skillOf } from './skillmodel.js'

const HERO = 50017, SKILL = 501755, SPEED = 75650
const STOCK = 675, FIRST = 1650, EVERY = 1350
const positive = n => Number.isSafeInteger(n) && n > 0
const slotIndex = n => Number.isSafeInteger(n) && n >= 0
const unchanged = (unit, reason) => ({ unit, applied: null, reason })

// Parsed/exported players are own data, never prototypes or accessors.
const own = (o,k) => o && typeof o === 'object' ? Object.getOwnPropertyDescriptor(o,k)?.value : undefined

function withoutSpeed(hero) {
  const effects = own(hero, 'effects')
  if (!Array.isArray(effects) || !effects.length)
    return { reason: 'opening-effects-missing' }
  if (effects.length > 4096) return { reason: 'opening-effects-unverified' }
  const ids = new Set()
  let valuesReported = true
  for (let i = 0; i < effects.length; i++) {
    const row = own(effects, i), id = own(row, 'effectId'), value = own(row, 'value')
    // An explicit 0 or a missing value on this ID is a separate control,
    // not the forecast's no-recorded-opening-speed case. Never use 75750.
    if (id === SPEED) return { reason: 'opening-attack-speed-present' }
    if (!positive(id) || ids.has(id) || (value !== undefined && !Number.isFinite(value)))
      return { reason: 'opening-effects-unverified' }
    ids.add(id)
    valuesReported &&= Number.isFinite(value)
  }
  return { valuesReported }
}

function normalSource() {
  const catalog = heroSkills[HERO]?.skills ?? []
  const normals = catalog.filter(s => s.na === 1 && (s.tt == null || s.tt === 0) &&
    (s.pv == null || s.pv === 0) && positive(s.iv))
  const exact = normals.filter(s => s.id === SKILL)
  const learned = skillOf(SKILL), interval = castIntervalOf(SKILL)
  if (exact.length !== 1 || exact[0].g !== 501750 || exact[0].at !== 1 ||
      exact[0].cd !== FIRST || exact[0].iv !== EVERY ||
      learned?.heroes?.length !== 1 || learned.heroes[0] !== HERO ||
      learned.firstCastMs !== FIRST || learned.intervalMs !== STOCK ||
      interval?.ms !== EVERY || interval.from !== 'table') return null
  return { normals: new Set(normals.map(s => s.id)), known: new Set(catalog.map(s => s.id)) }
}

/**
 * The optional witness reader is installed by trusted code when creating
 * the rule, never obtained from a lineup, JSON or per-run options. It must
 * certify explicit positive starting HP/actor identity and completeness of
 * the same opening effects for this exact actor and run. The ordinary app
 * has no such proof in its saved-player format, so it uses the default arm.
 */
export function createV41DvaFirstNormalRule(readVerifiedOpening = null) {
  if (readVerifiedOpening !== null && typeof readVerifiedOpening !== 'function')
    throw TypeError('Expected an internal opening witness reader')
  return function apply(hero, unit) {
    if (own(hero, 'id') !== HERO) return unchanged(unit, 'outside-dva-owner')
    const hp = own(hero, 'hp'), type = own(hero, 'unitType')
    if (!Number.isFinite(hp) || hp <= 0 || (type !== undefined && type !== 1) ||
        unit?.id !== HERO || unit.hp !== hp || !positive(unit.slot) || unit.slot > 5)
      return unchanged(unit, 'unverified-dva-start')

    const skills = own(hero, 'skills')
    if (!Array.isArray(skills) || !skills.length || skills.length > 64)
      return unchanged(unit, 'unverified-dva-carry')
    const carries = Array.from({ length: skills.length }, (_, i) => own(skills, i))
    if (!carries.some(s => own(s, 'skillId') === SKILL)) return unchanged(unit, 'outside-dva-variant')
    const source = normalSource()
    if (!source) return unchanged(unit, 'dva-source-clock-drift')
    const exact = carries.filter(s => source.normals.has(own(s, 'skillId')))
    const s = exact[0], slot = own(s, 'slot')
    if (exact.length !== 1 || own(s, 'skillId') !== SKILL) return unchanged(unit, 'competing-dva-normal')
    if (!slotIndex(slot) || !positive(own(s, 'skillLv')) ||
        carries.filter(x => own(x, 'slot') === slot).length !== 1 ||
        carries.some(x => !source.known.has(own(x, 'skillId'))))
      return unchanged(unit, 'unverified-dva-carry')

    const effect = withoutSpeed(hero)
    if (effect.reason) return unchanged(unit, effect.reason)
    if (!Array.isArray(unit.skills)) return unchanged(unit, 'dva-stock-clock-drift')
    const compiled = unit.skills.filter(x => source.normals.has(x?.id))
    const normal = compiled[0]
    if (compiled.length !== 1 || normal.id !== SKILL || normal.at !== STOCK || normal.every !== EVERY)
      return unchanged(unit, 'dva-stock-clock-drift')

    const basis = effect.valuesReported && readVerifiedOpening?.(hero, unit) === true
      ? 'verified-no-opening-75650'
      : 'assumed-no-opening-75650'
    return {
      unit: { ...unit, skills: unit.skills.map(x => x === normal ? { ...x, at: FIRST } : x) },
      applied: { heroId: HERO, skillId: SKILL, stockFirstMs: STOCK, firstMs: FIRST, repeatMs: EVERY, basis },
      reason: null
    }
  }
}

export const applyV41DvaFirstNormal = createV41DvaFirstNormalRule()
