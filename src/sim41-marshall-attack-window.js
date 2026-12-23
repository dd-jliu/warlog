// V4.1 Alpha: nominal lifetime of the existing EW30 Marshall attack
// marker only. Pinned 1.0.328: 5008620 -> 500832, type 1, 75151;0.1;0,
// buff_time[8] -> [3000, 0]. The six archived attack grants corroborate
// the nominal grant-relative interval, not a selection or trigger rule.
// Keep the first projected grant's own application clock; no reset, crit,
// new grant, recipient or dispatch change.
import { heroSkills } from './dict/heroskills.js'
import { castIntervalOf } from './castinterval.js'
import { skillOf } from './skillmodel.js'

const HERO = 50008, SKILL = 500862, MARKER = 500832, STAT = 75151
const FIRST = 25350, REPEAT = 90000, STOCK = 28614
export const MARSHALL_ATTACK_WINDOW_MS = 3000
const defs = new Map((heroSkills[HERO]?.skills ?? []).map(s => [s.id, s]))
const def = defs.get(SKILL), learned = skillOf(SKILL), interval = castIntervalOf(SKILL)
const sourceOK = def?.g === SKILL && def.ml === 1 && def.tt === 6 && def.tp === 500850 &&
  def.at === 2 && def.iv === REPEAT && interval?.ms === REPEAT && interval.from === 'table' &&
  learned?.heroes?.length === 1 && learned.heroes[0] === HERO &&
  learned.firstCastMs === FIRST && learned.intervalMs === FIRST &&
  learned.buffs?.[MARKER]?.durationMs === STOCK && learned.buffs[MARKER].effects?.[STAT]?.value === 0.1

const integer = n => Number.isSafeInteger(n) && n > 0
const exactMarker = b => b?.id === MARKER && b.onEnemy === false && b.count === 1 &&
  b.every === STOCK && b.selfWeight === 0 && b.effects instanceof Map &&
  b.effects.size === 1 && b.effects.get(STAT) === 0.1
const exactSkill = x => x?.id === SKILL && x.at === FIRST && x.every === REPEAT &&
  x.ratio === 0 && x.enemyCount === 0 && x.shield === null &&
  Array.isArray(x.buffs) && x.buffs.length === 2 &&
  x.buffs.filter(exactMarker).length === 1 &&
  x.buffs.filter(b => b?.id === 5008320 && b.onEnemy === false).length === 1

// ordinarySides has already matched the host-provided ordinary v8 originals,
// their skills/effects/gear and slot order. No replay events are inspected.
export function openedMarshallAttackWindows(sides, reports, lineups, ordinarySides) {
  return [0, 1].map(side => {
    if (!sourceOK || ordinarySides?.[side] !== true) return null
    const input = sides[side], report = reports[side], originals = report.sides[input.side].heroes
    const lineup = lineups[side]
    const wire = lineup.map((_, i) => report.units.filter(u => u.index === input.side * 5 + i + 1))
    if (wire.some(row => row.length !== 1 || row[0].unitType !== 1 || row[0].summonId !== 0)) return null
    const i = input.heroes.findIndex(h => h.id === HERO)
    if (i < 0) return null
    const h = input.heroes[i], caster = lineup[i]
    if (h.weapon !== 30 || originals[i].weapon !== 30 || wire[i][0].weapon !== 30) return null
    const carry = h.skills.filter(s => s.skillId === SKILL), parents = h.skills.filter(s => defs.get(s.skillId)?.g === 500850)
    if (carry.length !== 1 || carry[0].skillLv !== 1 || !integer(carry[0].slot) ||
        h.skills.filter(s => s.slot === carry[0].slot).length !== 1 ||
        parents.length !== 1 || parents[0].skillId !== 500855) return null
    const children = caster.skills.filter(s => s.id === SKILL)
    if (children.length !== 1 || !exactSkill(children[0])) return null

    // Only the observed nonself original / unique opening-ATK case. A lost
    // incumbent draw, self, tie or unsupported roster is not a new selector.
    const top = Math.max(...lineup.map(u => u.attack))
    const targets = lineup.filter(u => u.attack === top)
    if (!(top > 0) || targets.length !== 1 || targets[0].slot === caster.slot) return null
    return { casterSlot: caster.slot, recipientSlot: targets[0].slot, recipientId: targets[0].id }
  })
}

export function usesMarshallAttackWindow(scope, caster, recipient, skill, buff, at) {
  return scope != null && caster.id === HERO && caster.slot === scope.casterSlot &&
    recipient.slot === scope.recipientSlot && recipient.id === scope.recipientId &&
    recipient.slot !== caster.slot && exactSkill(skill) && exactMarker(buff) && at === FIRST
}

// Receipt for the runtime counter marshallAttackWindowsShortened. The core
// tallies shortened windows without a side, so the receipt stays side-less.
export const MARSHALL_ATTACK_WINDOW_KIND = 'marshall-attack-window-shortened'
export function marshallAttackWindowReceipt(count) {
  return Number.isSafeInteger(count) && count > 0
    ? { kind: MARSHALL_ATTACK_WINDOW_KIND, heroId: HERO, skillId: SKILL, markerId: MARKER, shortenedWindows: count }
    : null
}
export function isMarshallAttackWindowReceipt(row) {
  return row?.kind === MARSHALL_ATTACK_WINDOW_KIND && row.heroId === HERO && row.skillId === SKILL &&
    row.markerId === MARKER && Number.isSafeInteger(row.shortenedWindows) && row.shortenedWindows > 0
}
