// What the drone carries that comes from a skill chip, read as it is carried.
//
// A chip-shaped skill id is six digits: 7, a family digit (1-4), 4, a variant digit (0/1), a
// branch digit and a last digit. The branch digit is the branch the chip is worn on, and the
// families are the four chip slots. The table rows for these ids carry no damage in the sample
// pool, so nothing here turns a chip into a hit; this module only says which ids are chips.
//
// The id is registered as it stands: the worn chip list is not used to derive an id, because the
// decoded report cannot bind one worn chip to one carried id. See docs/DRONE-CHIP-SKILL-ID-RULE.md
// for the id shape, the branch histogram and the star-10 displacement, and for why the last digit
// is not a chip's star read off the id alone.
const CHIP_SKILL = /^7[1-4]4\d\d\d$/
// cfgId % 10 -> the branch digit the carried ids use for that branch (Tank / Aircraft / Missile).
export const CHIP_BRANCH_DIGIT = { 1: 6, 2: 4, 3: 2 }

export const isChipSkillId = id => CHIP_SKILL.test(String(id))

// The branch digit one worn chip shows at a given star: a star of ten or more carries one into the
// branch digit and leaves the remainder in the last digit, which is what the table's own rows do.
const chipDigit = (cfgId, star) => {
  const base = CHIP_BRANCH_DIGIT[cfgId % 10]
  return base === undefined || !Number.isFinite(star) ? null : base + (star >= 10 ? 1 : 0)
}

// The chip skills one drone carries, plus what the side's worn-chip list says about them.
// `unit` is the projected drone unit (its `skills` are {skillId, skillLv}), `chips` the worn list.
export function chipSkillsOf(unit, chips) {
  const skillIds = [...new Set((unit?.skills || []).map(s => s?.skillId).filter(isChipSkillId))].sort((x, y) => x - y)
  const cfgIds = [...new Set((chips || []).map(c => c?.cfgId).filter(Number.isFinite))].sort((x, y) => x - y)
  const branches = new Set(cfgIds.map(c => c % 10))
  const branch = branches.size === 1 ? [...branches][0] : null
  const lv = (chips || []).map(c => c?.lv ?? null)
  const stars = (chips || []).map(c => c?.star ?? null)
  // A star of ten or more moves into the branch digit, so those sides only ever get the branch.
  const branchOnly = branch === null || stars.some(s => Number(s) >= 10)
  // Verified is the claim this module is willing to make: the ids and the worn chips agree on the
  // branch, and every id carries that branch's digit.
  const digit = CHIP_BRANCH_DIGIT[branch]
  const verified = !branchOnly && skillIds.length > 0 && skillIds.every(id => Number(String(id)[4]) === digit)
  // An orphan is a carried id no worn chip can account for, read with the star-10 displacement. This
  // is the per-id check. The family check that was here is gone: every side in the sample wears one
  // chip per slot, so the set of family digits is always complete and the ratio is 1 by construction,
  // and the id's family digit is not the cfgId's leading digit anyway. See the doc above.
  const worn = (chips || []).filter(c => Number.isFinite(c?.cfgId))
  const orphans = skillIds.filter(id => !worn.some(c => {
    // A chip row with no star field is the table's own first row: a star of zero.
    const star = Number(c.star ?? 0)
    const at = chipDigit(c.cfgId, star)
    return at !== null && at === Number(String(id)[4]) && star % 10 === Number(String(id)[5])
  }))
  return { skillIds, cfgIds, branch, lv, stars, verified, branchOnly, orphans }
}
