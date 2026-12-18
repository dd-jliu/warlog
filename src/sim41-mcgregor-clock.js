// Exact regular McGregor 501345 first normal only. A positive stage may
// come from the already-opened original parser or a separately labelled
// saved-config assumption, never from weapon power or an omitted field.
import { heroSkills } from './dict/heroskills.js'
import { castIntervalOf } from './castinterval.js'
import { skillOf } from './skillmodel.js'
import { openedClockCandidates } from './sim41-opened-report.js'

const HERO = 50013, SKILL = 501345
const CLOCK = Object.freeze({ heroId: HERO, skillId: SKILL, stockFirstMs: 1000, firstMs: 1350, repeatMs: 1350 })
const integer = n => Number.isSafeInteger(n)
const catalog = heroSkills[HERO]?.skills ?? []
const normals = catalog.filter(s => s.na === 1 && (s.tt == null || s.tt === 0) &&
  (s.pv == null || s.pv === 0) && integer(s.iv) && s.iv > 0)

function exactSource() {
  const match = normals.filter(s => s.id === SKILL)
  const measured = skillOf(SKILL), interval = castIntervalOf(SKILL)
  return match.length === 1 && match[0].g === 501340 && match[0].at === 1 &&
    match[0].cd === CLOCK.firstMs && match[0].iv === CLOCK.repeatMs &&
    measured?.heroes?.length === 1 && measured.heroes[0] === HERO &&
    measured.firstCastMs === CLOCK.firstMs && measured.intervalMs === CLOCK.stockFirstMs &&
    interval?.ms === CLOCK.repeatMs && interval.from === 'table'
}

function eligible(u) {
  if (u?.id !== HERO || (u.unitType !== undefined && u.unitType !== 1) ||
      !integer(u.hp) || u.hp <= 0 ||
      !integer(u.weapon) || u.weapon < 1 || u.weapon >= 30 ||
      !Array.isArray(u.skills) || !Array.isArray(u.effects) || !u.effects.length ||
      u.effects.some(e => !integer(e?.effectId) || e.effectId <= 0 || e.effectId === 75650 || !Number.isFinite(e.value)) ||
      new Set(u.effects.map(e => e.effectId)).size !== u.effects.length ||
      u.skills.some(s => !catalog.some(d => d.id === s?.skillId))) return false
  const exact = u.skills.filter(s => normals.some(n => n.id === s.skillId)), carry = exact[0]
  return exact.length === 1 && carry.skillId === SKILL &&
    integer(carry.slot) && carry.slot >= 0 && integer(carry.skillLv) && carry.skillLv > 0 &&
    u.skills.filter(s => s.slot === carry.slot).length === 1
}

/**
 * Return data-only scheduled first-clock changes; never mutate the supplied
 * stock lineups or open a report. The host must show its chosen assumption
 * before enabling it. An offered but contradictory original never upgrades
 * into a saved-config hypothesis as a fallback.
 */
export function mcgregorV41ClockChanges(sides, stockLineups, opts = {}) {
  const { openedReports, allowOpeningSpeedAssumption, allowSavedOpeningAssumption } = opts
  if (allowOpeningSpeedAssumption !== true && allowSavedOpeningAssumption !== true) return []
  if (!Array.isArray(sides) || sides.length !== 2 || !exactSource()) return []
  const opened = allowOpeningSpeedAssumption === true ? openedClockCandidates(sides, openedReports)
    .filter(x => x.hero === 'mcgregor') : []
  const applied = []
  for (const [side, input] of sides.entries()) {
    if (!Array.isArray(input?.heroes) || input.heroes.length !== 5) continue
    for (const [k, start] of input.heroes.entries()) {
      if (!eligible(start)) continue
      const slot = k + 1, original = opened.find(x => x.side === side && x.slot === slot)
      const mayAssume = allowSavedOpeningAssumption === true && openedReports?.[side] == null
      if (!original && !mayAssume) continue
      const unit = stockLineups?.[side]?.[k], exact = unit?.skills?.filter(s => s.id === SKILL)
      if (unit?.id !== HERO || unit.slot !== slot || exact?.length !== 1 ||
          exact[0].at !== CLOCK.stockFirstMs || exact[0].every !== CLOCK.repeatMs) continue
      applied.push({ side, slot, ...CLOCK, weaponLevel: start.weapon,
        evidence: original ? 'opening-speed-assumption' : 'saved-opening-assumption',
        ...(original ? { mode: original.mode } : {}) })
    }
  }
  return applied
}
