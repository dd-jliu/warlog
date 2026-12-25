// V4.1 Alpha candidate: nominal lifetime of the Marshall Full Assault
// attack marker only. Exact chain 50008 / cast 500855 / effect 5008550 /
// marker 500815 / ATK stat 75151. Stock dictionary duration is 25148 ms;
// 42 qualifying regular-ally rows span four owner lineups and ten observed
// cast packets (four first, four second, one third and one fourth). Every
// recorded nominal expiry stamp is grant + 8000 ms. The 22 same-owner,
// same-regular-recipient repeat pairs are at least 8234 ms apart; the rows
// do not identify actual removals or overlapping refresh behavior. Shorten
// just the first cast's grants in Alpha and leave later applications stock.
// The separate team crit marker and EW30 child are not governed by this rule.
//
// Eligibility is decided by the immutable opening receipt taken while the
// original packet was decoded, never by mutually consistent caller, parsed
// side and wire views. A fabricated parsed object has no receipt, and edits
// to any view cannot change a frozen receipt row.
import { heroSkills } from './dict/heroskills.js'
import { skillModel } from './dict/skillmodel.js'
import { hasNoncombinedOpening } from './read.js'
import { originalOpeningWire } from './opening-wire.js'

const HERO = 50008, SKILL = 500855, MARKER = 500815, STAT = 75151
const STOCK = 25148, VALUE = 0.1755
export const MARSHALL_TEAM_ATTACK_WINDOW_MS = 8000
// Only the two exact weapon-level / skill-level pairs seen in the reviewed
// evidence. Never an unrestricted cross product.
const STAGES = new Set(['20:36', '30:40'])
const skillKeys = ['skillId', 'skillLv', 'slot']
const effectKeys = ['effectId', 'value']
const gearKeys = ['equipId', 'equipLv', 'promote']

const def = (heroSkills[HERO]?.skills ?? []).find(s => s.id === SKILL)
const source = skillModel[SKILL]
const sourceOK = def?.g === 500850 && def?.iv === 12000 && def?.cd === 12000 &&
  source?.heroes?.length === 1 && source.heroes[0] === HERO &&
  source.buffs?.[MARKER]?.durationMs === STOCK && source.buffs[MARKER].removes === 0 &&
  source.buffs[MARKER].effects?.[STAT]?.value === VALUE

function sameRows(a, b, keys) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (!a[i] || !b[i] || !keys.every(k => Object.is(a[i][k], b[i][k]))) return false
  }
  return true
}
const typed = (field, value) => field?.status === 'present' && Object.is(field.value, value)

// The compiled slot weights must stay on the five regular hero slots, so a
// nonregular recipient is structurally impossible and the grant pool already
// excludes dead units. Fail closed if a later dictionary widens this. The
// compiled marker must still carry the stock lifetime: this rule never edits
// a compiled buff.
const slotWeights = [124, 125, 91, 87, 61]
const exactMarker = b => b?.id === MARKER && b.onEnemy === false && b.count === 5 &&
  b.selfWeight === 130 && b.every === STOCK &&
  b.effects instanceof Map && b.effects.size === 1 && b.effects.get(STAT) === VALUE &&
  b.slots instanceof Map && b.slots.size === slotWeights.length &&
  slotWeights.every((w, index) => b.slots.get(index + 1) === w)
const exactSkill = x => x?.id === SKILL && Number.isSafeInteger(x.at) && x.at > 0 && x.at === x.every &&
  Array.isArray(x.buffs) && x.buffs.length === 2 &&
  x.buffs.filter(exactMarker).length === 1 &&
  x.buffs.filter(b => b?.id === 5008105 && b.onEnemy === false).length === 1

// ordinarySides has already matched the host-provided ordinary v8 originals,
// their skills, effects and gear and the slot order. No replay events are read.
export function openedMarshallTeamAttackWindows(sides, reports, lineups, ordinarySides) {
  return [0, 1].map(side => {
    if (!sourceOK || ordinarySides?.[side] !== true) return null
    const input = sides?.[side], report = reports?.[side], lineup = lineups?.[side]
    if (!input || !hasNoncombinedOpening(report) || typeof report.id !== 'string' || report.id !== input.reportId ||
        report.type !== 8 || report.version !== 8 || (input.side !== 0 && input.side !== 1) ||
        !Array.isArray(input.heroes) || input.heroes.length !== 5 ||
        !Array.isArray(lineup) || lineup.length !== 5 ||
        !Array.isArray(report.sides) || report.sides.length !== 2 ||
        !report.sides.every(s => s?.npc === false && s.monster === 0 && Array.isArray(s.heroes) && s.heroes.length === 5) ||
        !Array.isArray(report.units)) return null
    const originals = report.sides[input.side].heroes
    const i = input.heroes.findIndex(h => h?.id === HERO)
    if (i < 0 || input.heroes.filter(h => h?.id === HERO).length !== 1 ||
        originals.filter(h => h?.id === HERO).length !== 1) return null
    const index = input.side * 5 + i + 1
    const owners = report.units.filter(u => u.index === index)
    if (owners.length !== 1) return null
    const unit = owners[0], start = input.heroes[i], source0 = originals[i], caster = lineup[i]
    if (unit.unitType !== 1 || unit.heroId !== HERO || unit.summonId !== 0 ||
        start.id !== HERO || source0.id !== HERO || caster?.id !== HERO || caster.slot !== i + 1) return null

    // The immutable receipt is the only authority for actor, stage and carry.
    const receipt = originalOpeningWire(report, { reportId: input.reportId, side: input.side, slot: i + 1, heroId: HERO })
    if (!receipt || receipt.rank.status !== 'present' || !typed(receipt.summon, 0) ||
        receipt.weapon.status !== 'present' || receipt.skillCarry.status !== 'present') return null
    const rank = receipt.rank.value, weapon = receipt.weapon.value, rows = receipt.skillCarry.rows
    // The top EW tactic requires the original hero's fifth star. A lower
    // rank carrying its stored EW row is not a playable top tactic.
    if (rank !== 26 || !Number.isSafeInteger(weapon) || !Array.isArray(rows)) return null
    if (start.star !== rank || source0.star !== rank || unit.rankLv !== rank) return null
    if ([start, source0, unit].some(h => h.weapon !== weapon)) return null
    if (!sameRows(start.skills, rows, skillKeys) || !sameRows(source0.skills, rows, skillKeys) ||
        !sameRows(unit.skills, rows, skillKeys)) return null
    const projection = receipt.projection
    if (!projection || !Number.isSafeInteger(projection.hp) || projection.hp <= 0) return null
    if ([start, source0, unit].some(h => !Object.is(h.hp, projection.hp) ||
        !sameRows(h.effects, projection.effects, effectKeys))) return null
    if (!sameRows(start.gear, projection.gear, gearKeys) || !sameRows(source0.gear, projection.gear, gearKeys)) return null

    // Carry rules read the frozen rows, so no view edit can add, drop or
    // re-level a skill.
    const carry = rows.filter(r => r.skillId === SKILL)
    const siblings = rows.filter(r => r.skillId !== SKILL &&
      ((r.skillId >= 500810 && r.skillId <= 500815) || (r.skillId >= 500850 && r.skillId <= 500854)))
    if (carry.length !== 1 || carry[0].slot !== 2 ||
        rows.filter(r => r.slot === carry[0].slot).length !== 1 || siblings.length) return null
    const stage = `${weapon}:${carry[0].skillLv}`
    if (!STAGES.has(stage)) return null

    const children = caster.skills.filter(s => s.id === SKILL)
    if (children.length !== 1 || !exactSkill(children[0])) return null
    return Object.freeze({ casterSlot: caster.slot, stage, weaponLevel: weapon,
      skillLevel: carry[0].skillLv, carrySlot: carry[0].slot, rank })
  })
}

// The engine asks at every application of this marker. Only the first cast of
// the admitted caster is shortened; a later application keeps the stock
// lifetime: the observed repeat pairs do not establish overlap semantics.
export function usesMarshallTeamAttackWindow(scope, caster, skill, buff, at) {
  return scope != null && caster?.id === HERO && caster.slot === scope.casterSlot &&
    exactSkill(skill) && exactMarker(buff) && at === skill.at
}