// Player records: one side of a report with every battle outcome field removed.
// A record keeps the army as it entered the fight, so it can be saved, shared and
// reloaded without carrying duration, troops lost or damage.

const KEY = 'warlog.players.v1'
const SEEDED = 'warlog.players.seeded'
const SIDE_FIELDS = ['name', 'server', 'power', 'tech', 'science', 'scienceEffects', 'buffs', 'powers', 'decor', 'form', 'chip', 'drone', 'chips', 'components', 'ape', 'gorilla', 'soldiers']
const HERO_FIELDS = ['id', 'name', 'level', 'star', 'hp', 'weapon', 'wp', 'gear', 'skills', 'effects']

// The three parts of a player key: the lower-cased name, the first letter of each
// hero in position order, and the power in millions with two decimals.
export function playerParts(p) {
  return {
    name: String(p.name || '').toLowerCase(),
    heroes: (p.heroes || []).map(h => (String(h.name || '').trim()[0] || '?').toUpperCase()).join(''),
    power: ((Number(p.power) || 0) / 1e6).toFixed(2)
  }
}

// One army is one player whichever report it came from, so the same name, line-up
// initials and power collapse into a single library entry.
export function playerKey(p) {
  const k = playerParts(p)
  return k.name + '_' + k.heroes + '_' + k.power
}

// The report side minus the outcome: no lost, no damage, no crit, no duration.
export function toPlayer(report, side) {
  const x = report.sides[side]
  const p = { v: 1, reportId: report.id, side }
  for (const f of SIDE_FIELDS) if (x[f] !== undefined) p[f] = structuredClone(x[f])
  if (p.gorilla) delete p.gorilla.damage
  p.heroes = x.heroes.map(h => {
    const o = {}
    for (const f of HERO_FIELDS) if (h[f] !== undefined) o[f] = structuredClone(h[f])
    return o
  })
  p.key = playerKey(p)
  return p
}

export function isPlayer(p) {
  return !!p && typeof p === 'object'
    && /^\d{19}$/.test(String(p.reportId || ''))
    && (p.side === 0 || p.side === 1)
    && Array.isArray(p.heroes) && p.heroes.length === 5
    && p.heroes.every(h => h && typeof h === 'object' && typeof h.id === 'number')
}

function normalize(p) {
  const q = structuredClone(p)
  q.heroes = q.heroes.map(h => ({ ...h, gear: Array.isArray(h.gear) ? h.gear : [], skills: Array.isArray(h.skills) ? h.skills : [] }))
  q.key = playerKey(q)
  return q
}

// Accepts { players: [...] } or a bare array; anything that is not a player is
// dropped and the same army listed twice counts once.
export function parsePlayers(text) {
  let data
  try { data = JSON.parse(text) } catch { throw Error('文件不是有效的 JSON') }
  const list = Array.isArray(data) ? data : Array.isArray(data?.players) ? data.players : null
  if (!list) throw Error('文件里没有玩家列表')
  return mergePlayers([], list.filter(isPlayer).map(normalize))
}

export function loadPlayers() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(list) ? mergePlayers([], list.filter(isPlayer).map(normalize)) : []
  } catch { return [] }
}

export function savePlayers(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); return true } catch { return false }
}

// The key is always recomputed, so records saved under an older key still collapse.
export function mergePlayers(list, incoming) {
  const by = new Map(list.map(p => [playerKey(p), p]))
  for (const p of incoming) by.set(playerKey(p), p)
  return [...by.values()]
}

export function dropPlayer(list, key) {
  return list.filter(p => playerKey(p) !== key)
}

export function isSeeded() {
  try { return localStorage.getItem(SEEDED) === '1' } catch { return false }
}

export function markSeeded() {
  try { localStorage.setItem(SEEDED, '1') } catch {}
}

// The dropdown shows the player name and zone, then the hero and power parts of the key.
export function playerLabel(p) {
  const k = playerParts(p)
  return (p.name || '#' + p.reportId) + ' #' + (p.server ?? '—') + ' · ' + k.heroes + ' · ' + k.power
}
