import { gearRank, gearSlot } from './gear.js'
import { playerParts } from './players.js'

const snapshotKey = p => p.reportId + ':' + p.side

export function mergeSquadSnapshots(...lists) {
  const snapshots = new Map()
  for (const list of lists) {
    for (const p of list) {
      const key = snapshotKey(p)
      snapshots.set(key, { ...snapshots.get(key), ...p })
    }
  }
  return [...snapshots.values()]
}

export function squadIdentity(p) {
  const { name, heroes } = playerParts(p)
  if (!name.trim() || p.server == null || !String(p.server).trim() || heroes.includes('?')) {
    return snapshotKey(p)
  }
  return JSON.stringify([name.trim().normalize('NFC'), String(p.server).trim(), heroes])
}

export function battleTimeMs(value) {
  const n = Number(value)
  if (!Number.isSafeInteger(n)) return null
  const ms = n < 100_000_000_000 ? n * 1000 : n
  return ms >= Date.UTC(2000, 0, 1) && ms < Date.UTC(2100, 0, 1) ? ms : null
}

function timelineDate(p) {
  const battle = battleTimeMs(p.battleTime)
  if (battle !== null) return { at: battle, source: 'battle' }
  const imported = Date.parse(p.importedAt)
  return Number.isFinite(imported) ? { at: imported, source: 'import' } : { at: null, source: 'unknown' }
}

function changesBetween(before, after) {
  const changes = []
  function add(kind, label, from, to) {
    if (from != null && to != null && from !== to) changes.push({ kind, label, from, to })
  }
  add('drone', null, before.drone, after.drone)
  const research = new Map((before.science || []).map(t => [t.scienceTabId, t.progress]))
  for (const tech of after.science || []) {
    add('research', tech.scienceTabId, research.get(tech.scienceTabId), tech.progress)
  }
  const oldHeroes = new Map(before.heroes.map(h => [h.id, h]))
  for (const hero of after.heroes) {
    const old = oldHeroes.get(hero.id)
    if (!old) continue
    add('heroLevel', hero.name, old.level, hero.level)
    add('heroStars', hero.name, old.star, hero.star)
    add('exclusiveWeapon', hero.name, old.weapon, hero.weapon)
    const oldGear = new Map((old.gear || []).map(item => [gearSlot(item), item]))
    for (const item of hero.gear || []) {
      const prev = oldGear.get(gearSlot(item))
      if (!prev) continue
      const label = { hero: hero.name, gear: item.equipId }
      if (item.equipId !== prev.equipId) add('gearItem', label, prev.equipId, item.equipId)
      add('gearLevel', label, prev.equipLv, item.equipLv)
      if (prev.promote == null || item.promote == null) continue
      const from = gearRank(prev.promote), to = gearRank(item.promote)
      add('gearStars', label, from.stars, to.stars)
      add('gearTier', label, from.tier, to.tier)
    }
  }
  return changes
}

export function squadTimeline(selected, snapshots) {
  const identity = squadIdentity(selected)
  const entries = mergeSquadSnapshots([selected], snapshots)
    .filter(p => squadIdentity(p) === identity)
    .map(player => ({ player, ...timelineDate(player) }))
    .sort((a, b) => (a.at ?? Infinity) - (b.at ?? Infinity)
      || a.player.reportId.localeCompare(b.player.reportId) || a.player.side - b.player.side)
  return entries.map((entry, i) => {
    const previous = entries[i - 1]
    return {
      ...entry,
      changes: entry.at != null && previous?.at != null && previous.at < entry.at ? changesBetween(previous.player, entry.player) : []
    }
  })
}
