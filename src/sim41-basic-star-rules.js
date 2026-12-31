// V4.1-only table projection. Admit one missing, carried basic attack
// via a same-owner/same-group measured direct-hit template. This is a
// skill-table estimate, not a rule confirmed by battle reports.
import { heroSkills } from './dict/heroskills.js'
import { v41BasicStarSource } from './dict/v41-basic-star-source.js'
import { loadoutOf } from './sim4.js'
import { skillOf } from './skillmodel.js'

const basis = 'table-projected-basic-star'
// Exact hand-audited 1.0.328 source family; not part of the generated
// signature list whose admitted donors use identical source/compiled clocks.
const scarlettBasic = [50026, 502600, true, [], 1000, 4000, ['3', null, 0],
  [[502600, 5026000, 0, 1, 1], [502601, 5026010, 1, 1.3, 1], [502602, 5026020, 2, 1.7, 5],
    [502603, 5026030, 3, 2.2, 10], [502604, 5026040, 4, 2.85, 20], [502605, 5026050, 5, 3.7, 30]]]

const own = (o,k) => o && typeof o === 'object' ? Object.getOwnPropertyDescriptor(o,k)?.value : undefined
const positive = n => Number.isSafeInteger(n) && n > 0
const unchanged = (unit, reason) => ({ unit, applied: null, reason })

const anchored = ([heroId, groupId, native, weaponLevels, firstMs, repeatMs, selector, sourceRows]) => {
  const cat = heroSkills[heroId]?.skills ?? []
  const scarlett = heroId === 50026 && groupId === 502600
  const exact = sourceRows.map(([skillId, effectId, star, damageRatio, maxSkillLv]) => {
    const row = cat.find(s => s.id === skillId)
    return row?.id === skillId && row?.g === groupId && (row.s ?? 0) === star &&
      row.na === 1 && row.at === 1 && row.cd === firstMs && row.iv === repeatMs &&
      (!scarlett || (row.dt === 1 && !row.dp && row.nr === star * 5 + 1)) &&
      row.dr === damageRatio && row.ml === maxSkillLv && Number.isFinite(damageRatio) && damageRatio > 0 &&
      !row.bf && !row.bc && !row.bp && !row.pp && !row.ob && !row.tt && !row.pv && !row.tp && !row.tg
      ? { skillId, effectId, star, damageRatio, maxSkillLv } : null
  })
  // Source drift in the compact dictionary invalidates the entire matched signature.
  if (exact.some(row => row === null)) return []
  const anchors = exact.flatMap(entry => {
    const measured = skillOf(entry.skillId)
    if (measured?.heroes?.length !== 1 || measured.heroes[0] !== heroId ||
        !(measured.damageOverAttack?.n > 0) || !(measured.castsWithDamage > 0) ||
        Object.keys(measured.buffs || {}).length || measured.shields != null ||
        Object.keys(measured.enemyTargets || {}).some(k => k !== '0' && k !== '1') ||
        Object.keys(measured.allyTargets || {}).some(k => k !== '0')) return []
    // Use the existing measured median at its native reference, not a sibling's
    // level estimate extrapolated into an unobserved skill. This is rank-only.
    const modeled = loadoutOf({ id: heroId, skills: [{ skillId:entry.skillId }] })[0]
    // Every donor opens at the declared first cast and repeats on the declared interval; the
    // exact Scarlett donor is no exception. Its dictionary row has to show the clock the source
    // declares: firstCastMs = firstMs and intervalMs = repeatMs.
    if (modeled?.id !== entry.skillId || modeled.at !== firstMs || modeled.every !== repeatMs ||
        (scarlett && (entry.skillId !== 502605 || modeled.rule !== null ||
          measured.firstCastMs !== firstMs || measured.intervalMs !== repeatMs)) ||
        !Number.isFinite(modeled.ratio) || !(modeled.ratio > 0) || modeled.enemyCount !== 1 ||
        modeled.shield || modeled.buffs.length || !Object.values(modeled.slots).some(v => v > 0)) return []
    return [{ ...entry, modeled, samples: measured.damageOverAttack.n }]
  })
  return exact.flatMap(entry => {
    if (skillOf(entry.skillId)) return [] // never overwrite even an incompatible model row
    const peers = anchors.filter(t => t.star !== entry.star).sort((a,b) =>
      Math.abs(a.star-entry.star)-Math.abs(b.star-entry.star) || b.samples-a.samples || a.skillId-b.skillId)
    if (!peers.length) return []
    const donor = peers[0], rankFactor = entry.damageRatio / donor.damageRatio
    if (!Number.isFinite(rankFactor) || !(rankFactor > 0)) return []
    return [[entry.skillId, { ...entry, heroId, groupId, native, weaponLevels: [...weaponLevels],
      firstMs, repeatMs, selector: [...selector], donor, rankFactor }]]
  })
}
const candidateById = new Map([...v41BasicStarSource, scarlettBasic].flatMap(anchored))

export function v41BasicStarCandidates() {
  return [...candidateById.values()].map(({ heroId, groupId, skillId, effectId, native, weaponLevels,
    firstMs, repeatMs, selector, maxSkillLv, donor, rankFactor }) => ({
    heroId, groupId, skillId, effectId, native, weaponLevels: [...weaponLevels],
    firstMs, repeatMs, selector: [...selector], maxSkillLv, donorSkillId: donor.skillId, rankFactor, basis
  }))
}

// The pinned 1.0.328 unlock requires a five-star hero. These exact enhanced
// Adam rows encode a *lower* star tier: neither a stored positive EW level nor
// an edited five-star rank makes the carry a playable five-star row. Retain all
// 38 source candidates for historical/offline math, but do not append these
// five to a real lineup (before slot/RNG, origin checks, or an applied receipt).
const ordinaryCandidates = new Map([...candidateById].filter(([id, c]) =>
  !(c.heroId === 50022 && c.groupId === 502240 && id >= 502240 && id <= 502244)))

export function applyV41BasicStar(rawHero, unit) {
  return projectBasicStar(rawHero, unit, ordinaryCandidates)
}

// Diagnostic source calculation only; no selected-engine option uses this map.
export function projectV41BasicStarForDiagnostics(rawHero, unit) {
  return projectBasicStar(rawHero, unit, candidateById)
}

function projectBasicStar(rawHero, unit, candidates) {
  const rawId = own(rawHero, 'id'), hp = own(rawHero, 'hp'), unitType = own(rawHero,'unitType')
  if (!positive(rawId) || unit?.id !== rawId || (unitType !== undefined && unitType !== 1) ||
      unit.target === false || !Number.isFinite(hp) || hp <= 0 || hp !== unit.hp ||
      !Number.isFinite(unit.attack) || unit.attack <= 0 || !positive(unit.slot) || unit.slot > 5)
    return unchanged(unit, 'unverified-basic-star-actor')
  const known = new Map((heroSkills[rawId]?.skills ?? []).map(s => [s.id,s]))
  const carried = own(rawHero, 'skills')
  if (!Array.isArray(carried) || !carried.length || carried.length > 64 ||
      Array.from({length:carried.length}, (_,i) => own(carried,i)).some(s => !known.has(own(s,'skillId'))))
    return unchanged(unit, 'unverified-basic-star-carry')
  const normals = carried.filter(s => known.get(own(s,'skillId'))?.na === 1)
  const carry = normals[0], skillId = own(carry,'skillId'), slot = own(carry,'slot')
  if (normals.length !== 1) return unchanged(unit,'missing-or-competing-basic-star-carry')
  const candidate = candidates.get(skillId)
  if (candidate?.heroId !== rawId) return unchanged(unit,'no-admitted-basic-star-variant')
  if (!Number.isSafeInteger(slot) || slot < 0 || carried.filter(s=>own(s,'slot')===slot).length !== 1 ||
      !positive(own(carry,'skillLv')) || own(carry,'skillLv') > candidate.maxSkillLv)
    return unchanged(unit,'unverified-basic-star-skill-level-or-slot')
  const weapon = own(rawHero, 'weapon')
  if (candidate.groupId === 502600 && (weapon !== 0 || slot !== 1 ||
      !Number.isSafeInteger(own(rawHero, 'star')) || own(rawHero, 'star') < candidate.star * 5 + 1 ||
      own(rawHero, 'star') > candidate.star * 5 + 5))
    return unchanged(unit, 'unverified-scarlett-basic-star-rank')
  // An explicitly equipped weapon must list the same exact group. Missing
  // weapon data cannot qualify a weapon-only carry; exact native is separate.
  if (weapon == null || weapon === 0 ? !candidate.native :
      !positive(weapon) || !candidate.weaponLevels.includes(weapon))
    return unchanged(unit, 'unverified-basic-star-weapon-group')
  if (!Array.isArray(unit.skills) || unit.skills.some(s => s?.id === skillId || known.get(s?.id)?.na === 1))
    return unchanged(unit, 'basic-star-already-scheduled')

  const { donor, rankFactor, groupId, effectId, firstMs, repeatMs } = candidate
  const ratio = donor.modeled.ratio * rankFactor
  if (!(ratio > 0) || !Number.isFinite(ratio)) return unchanged(unit,'invalid-basic-star-ratio')
  const template = donor.modeled
  const skill = { ...template, id: skillId, at: firstMs, every: repeatMs, ratio, slots: { ...template.slots }, state: { ...template.state }, buffs: [] }
  return {
    unit: { ...unit, skills: [...unit.skills, skill] },
    applied: { heroId: rawId, groupId, skillId, effectId, donorSkillId: donor.skillId,
      donorEffectId: donor.effectId, firstMs, repeatMs, rankFactor, basis },
    reason: null
  }
}
