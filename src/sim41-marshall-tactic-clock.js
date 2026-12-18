// First and consecutive native 500855 clocks, isolated from other tactics.
// Ordinary old replay evidence: four first casts, six adjacent exact gaps,
// only at explicit +41.2% or +42% 75750, with no dynamic 75750 observed.
import { heroSkills } from './dict/heroskills.js'
const HERO = 50008, SKILL = 500855, BUFF = 75750, CD = 12000, INCUMBENT = 8474
const def = heroSkills[HERO]?.skills?.find(s => s.id === SKILL)
const tacticIds = new Set((heroSkills[HERO]?.skills ?? []).filter(s => [500810,500850].includes(s.g)).map(s => s.id))
const kind = 'marshall-observed-tactic-clock'

export function isV41MarshallTacticClock(value) {
  return value?.kind === kind && value.heroId === HERO && value.skillId === SKILL
}

export function applyV41MarshallTacticClock(raw, unit, { originalOrdinary = false, stableTacticSpeed = false } = {}) {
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
