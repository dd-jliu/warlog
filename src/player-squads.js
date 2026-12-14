// Per-snapshot storage for the shared player library. Credentials stay on the Worker.
import { isPlayer, playerKey } from './players.js'

const PAGE_SIZE = 200
const scopeOf = env => env.WARLOG_ROW || 'default'
const endpoint = (env, fields) => env.SUPABASE_URL.replace(/\/+$/, '') +
  '/rest/v1/player_squads?' + new URLSearchParams(fields)

async function request(env, query, init = {}) {
  const key = env.SUPABASE_SERVICE_KEY
  const headers = { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', ...init.headers }
  const response = await fetch(endpoint(env, query), { ...init, headers })
  if (!response.ok) throw Error('squad database request failed with ' + response.status)
  return response
}

export const snapshotId = p => String(p.reportId) + ':' + p.side

export async function listSquads(env) {
  const players = []
  for (let offset = 0;; offset += PAGE_SIZE) {
    const response = await request(env, {
      library_id: 'eq.' + scopeOf(env), select: 'payload,created_at',
      order: 'created_at.asc,report_id.asc,side.asc', limit: PAGE_SIZE, offset
    })
    const rows = await response.json()
    if (!Array.isArray(rows)) throw Error('invalid squad database response')
    for (const { payload, created_at } of rows) {
      if (isPlayer(payload)) players.push({ ...payload, importedAt: payload.importedAt ?? created_at, key: playerKey(payload) })
    }
    if (rows.length < PAGE_SIZE) return players
  }
}

export async function addSquads(env, players) {
  const unique = new Map(players.map(p => [snapshotId(p), p]))
  const rows = [...unique.values()].map(p => ({
    library_id: scopeOf(env),
    report_id: String(p.reportId),
    side: p.side,
    member_name: typeof p.name === 'string' ? p.name : null,
    power: Number.isFinite(p.power) ? p.power : null,
    payload: { ...p, key: playerKey(p) }
  }))
  if (rows.length) await request(env, { on_conflict: 'library_id,report_id,side' }, {
    method: 'POST',
    headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
    body: JSON.stringify(rows)
  })
  return rows.length
}

export async function deleteSquad(env, id, side) {
  await request(env, {
    library_id: 'eq.' + scopeOf(env), report_id: 'eq.' + id, side: 'eq.' + side
  }, { method: 'DELETE', headers: { Prefer: 'return=minimal' } })
}
