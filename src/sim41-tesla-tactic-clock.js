// V4.1 Alpha estimate for one already scheduled Tesla tactic. The
// source declares 10,000 ms; one aggregate recurrence is 9,090 ms.
// That does not prove a general cooldown formula or a verified Tesla result.
import { heroSkills } from './dict/heroskills.js'
import { weaponSkillCaps } from './dict/weaponcaps.js'
import { castIntervalOf } from './castinterval.js'
import { skillOf } from './skillmodel.js'

const HERO = 50016, SKILL = 501615, EFFECT = 5016150, SPEED = 75750
const RANK = 26, OPENING_BPS = 1000, FIRST = 9090, NATIVE_REPEAT = 10000
const REPEAT = Math.floor(NATIVE_REPEAT * 10000 / (10000 + OPENING_BPS))
const KIND = 'tesla-tactic-repeat-estimate'
const catalog = new Map((heroSkills[HERO]?.skills ?? []).map(row => [row.id, row]))
const tactics = new Set([501610, 501650])
const own = (row, key) => row && typeof row === 'object' ? Object.getOwnPropertyDescriptor(row, key)?.value : undefined
const positive = value => Number.isSafeInteger(value) && value > 0
const skip = unit => ({ unit, applied: null })

export const isV41TeslaTacticCadence = row => row?.kind === KIND && row.heroId === HERO &&
  row.skillId === SKILL && row.effectId === EFFECT && row.firstMs === FIRST &&
  row.stockRepeatMs === NATIVE_REPEAT && row.repeatMs === REPEAT && row.reportVerified === false

export function applyV41TeslaTacticCadence(rawHero, unit, { stableTacticSpeed = false, reportLinked = false } = {}) {
  const hp = own(rawHero, 'hp'), weapon = own(rawHero, 'weapon'), type = own(rawHero, 'unitType')
  const awake = own(rawHero, 'awakenLv'), summon = own(rawHero, 'summonId')
  if (stableTacticSpeed !== true || reportLinked !== false || own(rawHero, 'id') !== HERO || unit?.id !== HERO ||
      own(rawHero, 'star') !== RANK || (type !== undefined && type !== 1) ||
      (awake !== undefined && awake !== 0) || (summon !== undefined && summon !== 0) ||
      !positive(unit.slot) || unit.slot > 5 || unit.target === false ||
      !Number.isFinite(hp) || hp <= 0 || hp !== unit.hp ||
      !Number.isSafeInteger(weapon) || weapon < 0 || weapon > 9)
    return skip(unit)

  // Normalized report values do not prove original weapon or tactic speed.
  // This estimate is restricted to explicit non-report inputs.
  // Pinned stage: EW1 replaces the normal, EW10 replaces this tactic.
  const allowed = [weapon === 0 ? 501605 : 501645, SKILL, 501625, 501635]
  const cap = weapon === 0 ? 30 : weaponSkillCaps[weapon]
  const carries = own(rawHero, 'skills')
  if (!positive(cap) || !Array.isArray(carries) || !carries.length || carries.length > allowed.length)
    return skip(unit)
  const slots = new Set()
  for (let i = 0; i < carries.length; i++) {
    const row = own(carries, i), id = own(row, 'skillId'), slot = own(row, 'slot')
    const level = own(row, 'skillLv'), effect = own(row, 'pvpEffectId')
    if (!positive(slot) || allowed[slot - 1] !== id || !positive(id) || slots.has(slot) ||
        !positive(level) || level > (slot === 4 ? 1 : cap) ||
        (id === SKILL && effect !== undefined && effect !== EFFECT))
      return skip(unit)
    slots.add(slot)
  }
  if (!slots.has(2)) return skip(unit)

  // Read only the explicit selected +10% stat, not the Super Sensing carry.
  // Both the exact JS decimal and its decoded binary32 representation are
  // valid inputs; a neighboring Float32, a string, or a duplicate is not.
  const effects = own(rawHero, 'effects')
  if (!Array.isArray(effects) || !effects.length || effects.length > 4096) return skip(unit)
  const rows = Array.from({ length: effects.length }, (_, i) => own(effects, i))
  const speeds = rows.filter(row => own(row, 'effectId') === SPEED)
  const value = own(speeds[0], 'value')
  if (rows.some(row => !positive(own(row, 'effectId'))) || speeds.length !== 1 ||
      (value !== .1 && value !== Math.fround(.1))) return skip(unit)

  const source = catalog.get(SKILL), interval = castIntervalOf(SKILL), learned = skillOf(SKILL)
  if (heroSkills[HERO]?.weapon !== 5016 || source?.g !== 501610 || source.s !== 5 ||
      source.nr !== RANK || source.ml !== 30 || source.at !== 1 || source.dt !== 2 ||
      source.cd !== NATIVE_REPEAT || source.iv !== NATIVE_REPEAT ||
      source.na || source.tt || source.pv || source.tp || source.bf || source.pp || source.ob ||
      interval?.ms !== NATIVE_REPEAT || interval.from !== 'table' ||
      learned?.heroes?.length !== 1 || learned.heroes[0] !== HERO ||
      learned.firstCastMs !== FIRST || learned.intervalMs !== REPEAT)
    return skip(unit)

  const candidates = Array.isArray(unit.skills) ? unit.skills.filter(row => tactics.has(catalog.get(row?.id)?.g)) : []
  const current = candidates[0]
  if (candidates.length !== 1 || current.id !== SKILL || current.at !== FIRST ||
      current.every !== NATIVE_REPEAT || !Number.isFinite(current.ratio) || current.ratio <= 0 ||
      current.enemyCount !== 3 || current.rule !== null || current.gorilla !== 0 ||
      Object.keys(current.slots ?? {}).length !== 3 || [3, 4, 5].some(slot => !(current.slots?.[slot] > 0)) ||
      current.shield !== null || !Array.isArray(current.buffs) || current.buffs.length)
    return skip(unit)

  return {
    unit: { ...unit, skills: unit.skills.map(row => row === current ? { ...row, every: REPEAT } : row) },
    applied: {
      kind: KIND, heroId: HERO, skillId: SKILL, effectId: EFFECT, weapon,
      firstMs: FIRST, stockRepeatMs: NATIVE_REPEAT, repeatMs: REPEAT, openingCooldownBps: OPENING_BPS,
      basis: 'source-plus-ten-cooldown-estimate', sourceVersion: '1.0.328', reportVerified: false
    }
  }
}
