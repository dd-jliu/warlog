// What the drone carries that comes from a skill chip, read as it is carried.
//
// A chip-shaped skill id is six digits: 7, a family digit (1-4), 4, a variant digit (0/1), a
// branch digit and a last digit. The branch digit is the branch the chip is worn on, and the
// families are the four chip slots. The table rows for these ids carry no damage in the sample
// pool, so nothing here turns a chip into a hit; this module only says which ids are chips.
//
// The id is registered as it stands: the worn chip list is not used to derive an id, because the
// decoded report cannot bind one worn chip to one carried id (see the chip research report).
const CHIP_SKILL = /^7[1-4]4\d\d\d$/
// cfgId % 10 -> the branch digit the carried ids use for that branch (Tank / Aircraft / Missile).
export const CHIP_BRANCH_DIGIT = { 1: 6, 2: 4, 3: 2 }

export const isChipSkillId = id => CHIP_SKILL.test(String(id))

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
  // branch, and every id carries that branch's digit. The family digit is reported separately.
  const digit = CHIP_BRANCH_DIGIT[branch]
  const verified = !branchOnly && skillIds.length > 0 && skillIds.every(id => Number(String(id)[4]) === digit)
  const families = new Set(cfgIds.map(c => String(c)[0]))
  const familyAgreement = skillIds.length > 0
    ? skillIds.filter(id => families.has(String(id)[1])).length / skillIds.length
    : null
  return { skillIds, cfgIds, branch, lv, stars, verified, branchOnly, familyAgreement }
}
