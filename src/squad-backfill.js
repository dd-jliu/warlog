// A squad record saved before the unique-weapon strengthen data was read carries no
// weaponStrengthen on some heroes and no weaponStrengTotalLv on the side. The report it came
// from still has them, so the missing fields are filled from that report when it is on this
// device.
//
// The two weapon fields are recovered by fillWeaponStrengthen alone. The older repair path
// (fillSquadFromReport in src/players.js) also recovers the saved battle inputs a legacy
// record lacks: per-hero soldiers and reportHp, the Overlord's train, and the side's
// battleTime and droneSkin. The runtime refill now runs that path on top of the weapon
// fields, so a legacy record gains the same inputs a fresh import would carry. Neither path
// overwrites a value that is already present.

import { restoreSimulationInputs } from './players.js'

// True only when a hero genuinely lacks an array weaponStrengthen.
export const lacksWeaponStrengthen = p =>
  Array.isArray(p?.heroes) && p.heroes.some(h => !Array.isArray(h?.weaponStrengthen))

// True when the record lacks a legacy field fillSquadFromReport recovers and a modern record
// always carries: per-hero soldiers and reportHp, the Overlord's train, the side's droneSkin
// and weaponStrengTotalLv. A missing battleTime is deliberately not a trigger: a report may
// carry no timestamp, so a complete record can lack it; it is filled when the report is read
// for another missing field. The remaining fields fillSquadFromReport can recover (the
// Overlord's stats and the drone unit) are filled the same opportunistic way.
export function lacksLegacySquadData(p) {
  if (!p || !Array.isArray(p.heroes)) return false
  if (p.weaponStrengTotalLv == null) return true
  if (p.droneSkin == null && (p.droneUnit || p.drone > 0)) return true
  if (p.heroes.some(h => !h || h.soldiers == null || h.reportHp == null)) return true
  // A complete Overlord with no training list carries train: null; only an absent key is legacy.
  if (p.gorilla && p.gorilla.train === undefined) return true
  return false
}

// True when the record is missing something the runtime refill can recover: the two weapon
// fields or a legacy squad field. A record that lacks nothing never asks for its report.
export const lacksSquadData = p => lacksWeaponStrengthen(p) || lacksLegacySquadData(p)

// Copy the missing unique-weapon strengthen fields out of one parsed report object. Never
// overwrites an existing value or touches any other field. Returns the same record when
// nothing is filled, so a second pass does no work.
export function fillWeaponStrengthen(saved, report) {
  if (!saved || !report || report.id !== saved.reportId) return saved
  const side = report.sides?.[saved.side]
  if (!side || !Array.isArray(side.heroes) || !Array.isArray(saved.heroes)) return saved
  const source = new Map(side.heroes.map(hero => [hero?.id, hero]))
  let changed = false
  const heroes = saved.heroes.map(hero => {
    if (!hero || Array.isArray(hero.weaponStrengthen)) return hero
    const weaponStrengthen = source.get(hero.id)?.weaponStrengthen
    if (!Array.isArray(weaponStrengthen)) return hero
    changed = true
    return { ...hero, weaponStrengthen }
  })
  let next = changed ? { ...saved, heroes } : saved
  if (next.weaponStrengTotalLv == null && side.weaponStrengTotalLv != null) {
    next = { ...next, weaponStrengTotalLv: side.weaponStrengTotalLv }
  }
  return next
}

// The runtime entry point used by refreshSquadPlayer and pickPlayer. ensureReport resolves to
// a parsed report object, or rejects when the report is not on this device. Nothing is
// fetched, logged or thrown; a record without missing fields, a report without them or a
// missing report leaves the record untouched.
//
// The two weapon fields are filled first by fillWeaponStrengthen; restoreSimulationInputs
// (fillSquadFromReport) then fills only the legacy battle inputs still missing, so it never
// writes a weapon field a second time. Returns the same record when nothing is filled.
export async function fillFromReport(player, ensureReport) {
  if (!player || !lacksSquadData(player)) return player
  try {
    const report = await ensureReport(player.reportId)
    const withWeapons = fillWeaponStrengthen(player, report)
    return restoreSimulationInputs(withWeapons, report)
  } catch {
    return player
  }
}
