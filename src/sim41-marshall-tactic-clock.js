// First and consecutive native 500855 clocks, isolated from other tactics.
// Ordinary old replay evidence: four first casts, six adjacent exact gaps,
// only at explicit +41.2% or +42% 75750, with no dynamic 75750 observed.
import { heroSkills } from './dict/heroskills.js'
import { originalOpeningWire } from './opening-wire.js'
const HERO = 50008, SKILL = 500855, BUFF = 75750, CD = 12000, INCUMBENT = 8474
const def = heroSkills[HERO]?.skills?.find(s => s.id === SKILL)
const tacticIds = new Set((heroSkills[HERO]?.skills ?? []).filter(s => [500810,500850].includes(s.g)).map(s => s.id))
const kind = 'marshall-observed-tactic-clock'

export function isV41MarshallTacticClock(value) {
  return value?.kind === kind && value.heroId === HERO && value.skillId === SKILL
}

// This is a negative-only scope check. Ordinary matched legacy reports were
// already used for the measured clock and may omit rank/stage metadata. Do
// not demand a new opening receipt or reinterpret a projected default zero
// as an explicit zero weapon level. If a typed original is already offered,
// its known rank, weapon and carry are additional source observations.
function contradictsTopTactic(raw, unit, carry, originalReport, originalSide) {
  const ordinarySide = originalSide === 0 || originalSide === 1
  const sideHero = ordinarySide ? originalReport?.sides?.[originalSide]?.heroes?.[unit.slot - 1] : null
  const originalUnit = ordinarySide ? originalReport?.units?.find(u => u.index === originalSide * 5 + unit.slot) : null
  const wire = ordinarySide && originalReport ? originalOpeningWire(originalReport, {
    reportId: originalReport.id, side: originalSide, slot: unit.slot, heroId: HERO
  }) : null
  const ranks = [raw.star, sideHero?.star, originalUnit?.rankLv,
    wire?.rank.status === 'present' ? wire.rank.value : undefined].filter(Number.isSafeInteger)
  if (ranks.some(rank => rank !== 26)) return true
  const stageViews = [raw.weapon, sideHero?.weapon, originalUnit?.weapon]
  const wireWeapon = wire?.weapon.status === 'present' ? wire.weapon.value : undefined
  const stages = stageViews.filter(v => Number.isSafeInteger(v) && v !== 0)
  if (Number.isSafeInteger(wireWeapon)) {
    stages.push(wireWeapon)
    if (stageViews.some(v => Number.isSafeInteger(v) && v !== wireWeapon)) return true
  }
  // An explicit selected zero contradicts a positively known source stage;
  // absent/untyped source zero by itself is ambiguous after normalization.
  if (raw.weapon === 0 && stages.some(v => v > 0)) return true
  if (new Set(stages).size > 1 || stages.some(v => v < 10 || v > 30)) return true
  if (carry.skillLv > 40 || stages.some(v => carry.skillLv > 30 + Math.floor(v / 3))) return true
  const frozenRows = wire?.skillCarry.status === 'present' ? wire.skillCarry.rows : null
  if (frozenRows) {
    const top = frozenRows.filter(row => tacticIds.has(row.skillId))
    if (top.length !== 1 || top[0].skillId !== SKILL ||
        top[0].skillLv !== carry.skillLv || top[0].slot !== carry.slot) return true
  }
  // The canonical tactic slot is known when original/selected rank, stage
  // or typed carry is present. Older ordinary reports lack those facts;
  // preserve their existing clock estimate rather than inventing legality.
  return (ranks.length > 0 || stages.length > 0 || frozenRows != null) && carry.slot !== 2
}

export function applyV41MarshallTacticClock(raw, unit, {
  originalOrdinary = false, stableTacticSpeed = false, originalReport = null, originalSide = null
} = {}) {
  const skip = { unit, applied: null }
  if (!originalOrdinary || !stableTacticSpeed || raw?.id !== HERO || unit?.id !== HERO ||
      !Number.isInteger(unit.slot) || unit.slot < 1 || unit.slot > 5 || !(unit.hp > 0) ||
      !Array.isArray(raw.effects) || !Array.isArray(raw.skills) ||
      def?.g !== 500850 || def.at !== 2 || def.cd !== CD || def.iv !== CD || def.tt || def.pv)
    return skip
  const carries = raw.skills.filter(s => tacticIds.has(s.skillId))
  const carry = carries[0]
  if (carries.length !== 1 || carry.skillId !== SKILL ||
      !Number.isInteger(carry.skillLv) || carry.skillLv <= 0 ||
      !Number.isInteger(carry.slot) || carry.slot < 0 ||
      raw.skills.filter(s => s.slot === carry.slot).length !== 1) return skip
  if (contradictsTopTactic(raw, unit, carry, originalReport, originalSide)) return skip
  const rows = raw.effects.filter(e => e?.effectId === BUFF)
  if (rows.length !== 1 || !Number.isFinite(rows[0].value)) return skip
  const rateBps = [4120,4200].find(x => Math.abs(x / 10000 - rows[0].value) <= 5e-8)
  const compiled = unit.skills?.filter(s => s.id === SKILL)
  const old = compiled?.[0]
  if (rateBps == null || compiled.length !== 1 || old.at !== INCUMBENT || old.every !== INCUMBENT)
    return skip
  const clockMs = Math.floor(CD * 10000 / (10000 + rateBps))
  return {
    unit: { ...unit, skills: unit.skills.map(s => s === old ? { ...s, at: clockMs, every: clockMs } : s) },
    applied: { kind, heroId: HERO, skillId: SKILL, rateBps, fromMs: INCUMBENT, clockMs }
  }
}

export function noModeledTacticSpeedChanges(units) {
  return units.flat().every(u => u.skills.every(s => s.buffs.every(b => !b.effects.has(BUFF))))
}
