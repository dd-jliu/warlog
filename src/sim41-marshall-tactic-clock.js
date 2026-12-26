// First and consecutive native 500855 clocks, isolated from other tactics.
// Ordinary old replay evidence: four first casts, six adjacent exact gaps,
// only at explicit +41.2% or +42% 75750, with no dynamic 75750 observed.
import { heroSkills } from './dict/heroskills.js'
import { originalOpeningWire, originalEwAdmissionActor } from './opening-wire.js'
import { isOriginalPlayerBattle } from './read.js'
const HERO = 50008, SKILL = 500855, BUFF = 75750, CD = 12000, INCUMBENT = 8474
const def = heroSkills[HERO]?.skills?.find(s => s.id === SKILL)
const tacticIds = new Set((heroSkills[HERO]?.skills ?? []).filter(s => [500810,500850].includes(s.g)).map(s => s.id))
const kind = 'marshall-observed-tactic-clock'

export function isV41MarshallTacticClock(value) {
  return value?.kind === kind && value.heroId === HERO && value.skillId === SKILL
}

// Normal cached reports do not attest a full opening wire. Only a genuine
// standalone actor-local, explicitly encoded zero with the unchanged exact
// own carry may veto this top tactic. Missing/edited evidence does not make
// a new positive admission and does not change the legacy fallback.
function plainExplicitZero(raw, unit, carry, report, side, sideHero, originalUnit) {
  const identity = { reportId: report.id, side, slot: unit.slot, heroId: HERO }
  const wire = originalEwAdmissionActor(report, identity)
  if (wire?.weapon.status !== 'present' || wire.weapon.value !== 0 ||
      wire.skillCarry.status !== 'present' || !isOriginalPlayerBattle(report) ||
      raw.weapon !== 0 || sideHero?.weapon !== 0 || originalUnit?.weapon !== 0 ||
      sideHero.id !== HERO || sideHero.unitIndex !== side * 5 + unit.slot ||
      originalUnit.heroId !== HERO || originalUnit.unitType !== 1 || originalUnit.summonId !== 0 ||
      !(wire.summon.status === 'absent' || (wire.summon.status === 'present' && wire.summon.value === 0)) ||
      report.units.filter(u => u.index === side * 5 + unit.slot).length !== 1) return false
  const rows = wire.skillCarry.rows
  const keys = ['skillId', 'skillLv', 'slot']
  const matches = list => Array.isArray(list) && list.length === rows.length &&
    rows.every((r, i) => list[i] && keys.every(k => Object.is(r[k], list[i][k])))
  if (rows.some(r => !Number.isSafeInteger(r.skillId) || r.skillId <= 0 ||
      !Number.isSafeInteger(r.skillLv) || r.skillLv <= 0 || !Number.isSafeInteger(r.slot) || r.slot < 0) ||
      new Set(rows.map(r => r.skillId)).size !== rows.length || new Set(rows.map(r => r.slot)).size !== rows.length ||
      ![raw.skills, sideHero.skills, originalUnit.skills].every(matches)) return false
  const top = rows.filter(r => tacticIds.has(r.skillId))
  return top.length === 1 && top[0].skillId === SKILL &&
    top[0].skillLv === carry.skillLv && top[0].slot === carry.slot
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
  if (!wire && ordinarySide && originalReport && plainExplicitZero(raw, unit, carry, originalReport, originalSide, sideHero, originalUnit)) return true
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
