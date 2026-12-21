// Evidence-only: no engine, browser, or scheduling caller.
import { originalOpeningWire } from './opening-wire.js'
import { weaponSkillCaps } from './dict/weaponcaps.js'

const TESLA = 50016, BASE_TACTIC = 501615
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

export function openedTeslaTacticEvidence(report, player, slot) {
  const side = player?.side
  if (typeof report?.id !== 'string' || report.id !== player?.reportId ||
      report.type !== 8 || report.version !== 8 || (side !== 0 && side !== 1) ||
      !Number.isInteger(slot) || slot < 1 || slot > 5 || player.heroes?.length !== 5 ||
      report.sides?.length !== 2 ||
      !report.sides.every(s => s?.npc === false && s.monster === 0 && s.heroes?.length === 5)) return null
  const receipt = originalOpeningWire(report, { reportId: player.reportId, side, slot, heroId: TESLA })
  if (!receipt || !equalsTyped(receipt.rank, 26) || !equalsTyped(receipt.summon, 0) ||
      !equalsTyped(receipt.awakening, 0) || !equalsTyped(receipt.tacticSpeed, Math.fround(.1)) ||
      receipt.weapon.status !== 'present' || receipt.skillCarry.status !== 'present') return null
  const weapon = receipt.weapon.value, cap = weaponSkillCaps[weapon]
  if (!Number.isInteger(weapon) || weapon < 1 || weapon > 9 || !Number.isInteger(cap)) return null
  const start = player.heroes[slot - 1], source = report.sides[side].heroes[slot - 1]
  const index = side * 5 + slot
  const owners = report.units?.filter(u => u.index === index) ?? []
  const unit = owners[0], original = receipt.projection
  const contradictsZero = h => ['awakenLv', 'summonId'].some(key =>
    key in h && !Object.is(h[key], 0))
  if (owners.length !== 1 || unit.unitType !== 1 || unit.heroId !== TESLA || start?.id !== TESLA ||
      source?.id !== TESLA || (start.unitIndex !== undefined && start.unitIndex !== index) ||
      source.unitIndex !== index || player.heroes.filter(h => h?.id === TESLA).length !== 1 ||
      report.sides[side].heroes.filter(h => h?.id === TESLA).length !== 1 ||
      start.star !== 26 || source.star !== 26 || unit.rankLv !== 26 ||
      [start, source, unit].some(h => h.weapon !== weapon) ||
      contradictsZero(start) || contradictsZero(source) || contradictsZero(unit) ||
      !original || !Number.isSafeInteger(original.hp) || original.hp <= 0 ||
      [start, source, unit].some(h => !Object.is(h.hp, original.hp) || !sameRows(h.effects, original.effects, effectKeys)) ||
      !sameRows(start.gear, original.gear, gearKeys) || !sameRows(source.gear, original.gear, gearKeys) ||
      !sameRows(start.skills, receipt.skillCarry.rows, skillKeys) ||
      !sameRows(source.skills, receipt.skillCarry.rows, skillKeys) ||
      !sameRows(unit.skills, receipt.skillCarry.rows, skillKeys)) return null
  const allowed = [501645, BASE_TACTIC, 501625, 501635]
  const slots = new Set()
  let tactic
  for (const row of receipt.skillCarry.rows) {
    if (allowed[row.slot - 1] !== row.skillId || slots.has(row.slot) || row.skillLv < 1 ||
        row.skillLv > (row.slot === 4 ? 1 : cap)) return null
    if (row.slot === 2) tactic = row
    slots.add(row.slot)
  }
  if (!tactic) return null
  return Object.freeze({ reportId: report.id, side, slot, heroId: TESLA, weaponLevel: weapon,
    rank: 26, skillId: tactic.skillId, skillLevel: tactic.skillLv, cooldownSpeed: receipt.tacticSpeed.value })
}
