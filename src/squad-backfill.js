// A squad record saved before the unique-weapon strengthen data was read carries no
// weaponStrengthen on some heroes and no weaponStrengTotalLv on the side. The report it came
// from still has them, so the missing fields are filled from that report when it is on this
// device.
//
// Only those two fields are ever filled, and only when absent. The older repair path
// (fillSquadFromReport in src/players.js) also recovers battle inputs such as soldiers,
// battleTime, droneSkin and the Overlord training, which must not start changing the saved
// simulation inputs of legacy records; that refill stays a silent no-op here.

// True only when a hero genuinely lacks an array weaponStrengthen.
export const lacksWeaponStrengthen = p =>
  Array.isArray(p?.heroes) && p.heroes.some(h => !Array.isArray(h?.weaponStrengthen))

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
// fetched, logged or thrown; a record without missing strengthen fields, a report without
// them or a missing report leaves the record untouched.
export async function fillFromReport(player, ensureReport) {
  if (!player || !lacksWeaponStrengthen(player)) return player
  try {
    const filled = fillWeaponStrengthen(player, await ensureReport(player.reportId))
    return lacksWeaponStrengthen(filled) ? player : filled
  } catch {
    return player
  }
}
