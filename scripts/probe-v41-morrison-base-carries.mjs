// Read-only audit probe for the Morrison (50020) base skill families.
// Prints, per exact source id, what the pinned source table declares, what the
// measured V4 table holds, what the V4.1 lower-star projection admits, and what
// the stock loadout compiler schedules. It changes no engine behaviour, reads no
// battle report, and uses only synthetic heroes.
import { skillOf, castIntervalMs, damageOverAttack } from '../src/skillmodel.js'
import { heroSkills } from '../src/dict/heroskills.js'
import { lineUp4 } from '../src/sim4.js'
import { applyV41BasicStar, v41BasicStarCandidates } from '../src/sim41-basic-star-rules.js'

const HERO = 50020
const FAMILIES = { 502000: 'Full-Auto Machine Gun', 502010: 'Armor-Piercing Shot', 502020: 'Full Firepower', 502030: 'Super Sensing' }
const rows = heroSkills[HERO].skills
const candidates = new Map(v41BasicStarCandidates().filter(c => c.heroId === HERO).map(c => [c.skillId, c]))

const hero = (skills = []) => ({ id: HERO, unitType: 1, hp: 100_000_000, soldiers: 100, skills, gear: [], effects: [{ effectId: 50015, value: 1000 }] })
const carry = (skillId, slot, skillLv = 1) => ({ skillId, skillLv, slot })

const scheduled = (skills) => {
  const [unit] = lineUp4([hero(skills)])
  return (unit?.skills ?? []).map(s => s.id)
}

const out = []
for (const [groupId, name] of Object.entries(FAMILIES)) {
  const family = rows.filter(r => r.g === Number(groupId)).sort((a, b) => (a.s ?? 0) - (b.s ?? 0))
  for (const row of family) {
    const measured = skillOf(row.id)
    const candidate = candidates.get(row.id) ?? null
    out.push({
      family: name,
      id: row.id,
      star: row.s ?? 0,
      source: { needRank: row.nr, maxLevel: row.ml, damageRatio: row.dr, intervalMs: row.iv, cdMs: row.cd ?? null, normalAttack: row.na === 1, targetType: row.tt ?? null, actionType: row.at ?? null },
      measured: measured
        ? { firstCastMs: measured.firstCastMs, intervalMs: measured.intervalMs, casts: measured.casts, hits: measured.hits, damageOverAttackMedian: damageOverAttack(row.id) }
        : null,
      castIntervalMs: castIntervalMs(row.id),
      projected: candidate
        ? { donorSkillId: candidate.donorSkillId, rankFactor: candidate.rankFactor, firstMs: candidate.firstMs, repeatMs: candidate.repeatMs, selector: candidate.selector, native: candidate.native, weaponLevels: candidate.weaponLevels, maxSkillLv: candidate.maxSkillLv, basis: candidate.basis }
        : null,
      stockScheduled: scheduled([carry(row.id, 2)]).includes(row.id)
    })
  }
}

const guard = (skills, weapon) => {
  const raw = { ...hero(skills) }
  if (weapon !== undefined) raw.weapon = weapon
  const [unit] = lineUp4([raw])
  const trial = applyV41BasicStar(raw, unit)
  return { applied: trial.applied, reason: trial.reason }
}

const guards = {
  'projected-low-star-native': guard([carry(502002, 2, 1)]),
  'projected-low-star-skill-level-above-cap': guard([carry(502002, 2, 6)]),
  'projected-low-star-with-weapon-1': guard([carry(502002, 2, 1)], 1),
  'tactic-low-star': guard([carry(502012, 2, 1)]),
  'passive-full-firepower': guard([carry(502025, 2, 1)]),
  'super-sensing': guard([carry(502035, 2, 1)]),
  'two-normal-carries': guard([carry(502002, 1, 1), carry(502003, 2, 1)]),
  'projected-low-star-with-weapon-0': guard([carry(502002, 2, 1)], 0),
  'projected-low-star-alongside-measured-tactic': guard([carry(502002, 1, 1), carry(502015, 2, 30)])
}

console.log(JSON.stringify({ hero: HERO, families: Object.keys(FAMILIES).length, ids: out.length, rows: out, guards }, null, 1))
