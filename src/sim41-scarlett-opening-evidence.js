// Verify a selected Scarlett carry against an immutable ordinary-PvP opening.
import {admitsSupportUnlock} from './sim41-support-slot-unlock.js'
import { hasNoncombinedOpening } from './read.js'
import { originalOpeningWire } from './opening-wire.js'

const SCARLETT = 50026, BASE_TACTIC = 502610
function sameRows(a, b, keys) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (!a[i] || !b[i] || !keys.every(k => Object.is(a[i][k], b[i][k]))) return false
  }
  return true
}
const skillKeys = ['skillId', 'skillLv', 'slot']
const effectKeys = ['effectId', 'value']
const gearKeys = ['equipId', 'equipLv', 'promote']
const equalsTyped = (field, value) => field?.status === 'present' && Object.is(field.value, value)

function openingEvidence(report, player, slot, top) {
  const side = player?.side
  if (typeof report?.id !== 'string' || report.id !== player?.reportId ||
      report.type !== 8 || report.version !== 8 || (side !== 0 && side !== 1) ||
      !Number.isInteger(slot) || slot < 1 || slot > 5 || player.heroes?.length !== 5 ||
      report.sides?.length !== 2 ||
      !report.sides.every(s => s?.npc === false && s.monster === 0 && s.heroes?.length === 5)) return null
  const receipt = originalOpeningWire(report, { reportId: player.reportId, side, slot, heroId: SCARLETT })
  // Only an actually absent 75750 row is unobserved. A matching row with
  // a missing value is 'absent', not unobserved. Top rank reuses the fitted
  // clock without requiring a speed row; contradictory evidence must abstain.
  const speedMatches = equalsTyped(receipt?.tacticSpeed, Math.fround(.1)) ||
    (top && receipt?.tacticSpeed?.status === 'unobserved')
  const zero = field => equalsTyped(field, 0) || (top && field?.status === 'absent')
  if (!receipt || receipt.rank.status !== 'present' || !zero(receipt.summon) ||
      !zero(receipt.awakening) || !speedMatches ||
      !equalsTyped(receipt.weapon, 0) || receipt.skillCarry.status !== 'present') return null
  const weapon = 0, rank = receipt.rank.value
  if (top ? rank !== 26 : !Number.isInteger(rank) || rank < 1 || rank > 25) return null
  const star = Math.floor((rank - 1) / 5)
  const cap = [1, 1, 5, 10, 20, 30][star]
  const start = player.heroes[slot - 1], source = report.sides[side].heroes[slot - 1]
  const index = side * 5 + slot
  const owners = report.units?.filter(u => u.index === index) ?? []
  const unit = owners[0], original = receipt.projection
  const contradictsZero = h => ['awakenLv', 'summonId'].some(key =>
    key in h && !Object.is(h[key], 0))
  if (owners.length !== 1 || unit.unitType !== 1 || unit.heroId !== SCARLETT || start?.id !== SCARLETT ||
      source?.id !== SCARLETT || (start.unitIndex !== undefined && start.unitIndex !== index) ||
      source.unitIndex !== index || player.heroes.filter(h => h?.id === SCARLETT).length !== 1 ||
      report.sides[side].heroes.filter(h => h?.id === SCARLETT).length !== 1 ||
      start.star !== rank || source.star !== rank || unit.rankLv !== rank ||
      [start, source, unit].some(h => h.weapon !== weapon) ||
      contradictsZero(start) || contradictsZero(source) || contradictsZero(unit) ||
      !original || !Number.isSafeInteger(original.hp) || original.hp <= 0 ||
      [start, source, unit].some(h => !Object.is(h.hp, original.hp) || !sameRows(top ? h.effects ?? [] : h.effects, top ? original.effects ?? [] : original.effects, effectKeys)) ||
      !sameRows(start.gear, original.gear, gearKeys) || !sameRows(source.gear, original.gear, gearKeys) ||
      !sameRows(start.skills, receipt.skillCarry.rows, skillKeys) ||
      !sameRows(source.skills, receipt.skillCarry.rows, skillKeys) ||
      !sameRows(unit.skills, receipt.skillCarry.rows, skillKeys)) return null
  // The slot and exact rank must come from the original carry. This also
  // excludes a second tactic, an EW replacement, and an unknown extra skill.
  const allowed = [502600 + star, BASE_TACTIC + star, 502620 + star, 502630 + star]
  const slots = new Set()
  let tactic
  for (const row of receipt.skillCarry.rows) {
    if (allowed[row.slot - 1] !== row.skillId || slots.has(row.slot) || row.skillLv < 1 ||
        row.skillLv > (row.slot === 4 ? 1 : cap)) return null
    if (row.slot === 2) tactic = row
    slots.add(row.slot)
  }
  if (!tactic || (top && tactic.skillLv !== 30)) return null
  return Object.freeze({ reportId: report.id, side, slot, heroId: SCARLETT, weaponLevel: weapon,
    rank, skillId: tactic.skillId, skillLevel: tactic.skillLv, cooldownSpeed: receipt.tacticSpeed.value })
}

export function openedScarlettFlameBarrierEvidence(report, player, slot) {
  const proof=openingEvidence(report, player, slot, false)
  return proof&&admitsSupportUnlock(player.heroes[slot-1],player,report)?proof:null
}

// The top rank already casts; unlike the low-star projection it does not
// need a speed assumption. Require the exact carried top tactic, including
// an explicit zero weapon, and an unedited five-unit original formation.
export function openedScarlettTopSelf(report, player) {
  if (!hasNoncombinedOpening(report) || !Array.isArray(player?.heroes) ||
      player.heroes.length !== 5 || new Set(player.heroes.map(h => h?.id)).size !== 5 ||
      !Array.isArray(report.units)) return null
  const slot = player.heroes.findIndex(h => h?.id === SCARLETT) + 1
  const proof = openingEvidence(report, player, slot, true)
  if (!proof || !admitsSupportUnlock(player.heroes[slot-1],player,report) || !player.heroes.every((hero, k) => {
    const index = player.side * 5 + k + 1, raw = report.sides[player.side].heroes[k]
    const rows = report.units.filter(u => u?.index === index), u = rows[0]
    const original = originalOpeningWire(report, { reportId: player.reportId, side: player.side, slot:k+1, heroId:hero?.id })
    const p = original?.projection
    if (!p || rows.length !== 1 || raw?.id !== hero.id || u.heroId !== hero.id ||
        raw.unitIndex !== index || (hero.unitIndex !== undefined && hero.unitIndex !== index) ||
        u.unitType !== 1 || u.summonId !== 0 || (hero.unitType !== undefined && hero.unitType !== 1)) return false
    const skills = original.skillCarry.status === 'present' ? original.skillCarry.rows :
      original.skillCarry.status === 'unobserved' ? [] : null
    const rank = original.rank, weapon = original.weapon
    return skills && [hero,raw,u].every(h => h.hp === p.hp && sameRows(h.effects ?? [],p.effects ?? [],effectKeys) &&
      sameRows(h.skills ?? [], skills,skillKeys)) && [hero,raw].every(h => sameRows(h.gear ?? [],p.gear ?? [],gearKeys)) &&
      hero.star === raw.star && raw.star === u.rankLv &&
      (equalsTyped(rank, hero.star) || (rank.status === 'absent' && hero.star == null)) &&
      hero.weapon === raw.weapon && raw.weapon === u.weapon &&
      (equalsTyped(weapon, hero.weapon) || (weapon.status === 'absent' && hero.weapon === 0))
  })) return null
  return proof
}
