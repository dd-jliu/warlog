// Per-snapshot storage for the shared player library. Credentials stay on the Worker.
import { fillSquadFromReport, isFullSquad, isPlayer, playerKey } from './players.js'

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

function publicSnapshot({ payload, created_at }) {
  const { _repairRevision, ...player } = payload
  return { ...player, importedAt: player.importedAt ?? created_at, key: playerKey(player) }
}

export async function listSquads(env) {
  const players = []
  for (let offset = 0;; offset += PAGE_SIZE) {
    const response = await request(env, {
      library_id: 'eq.' + scopeOf(env), select: 'payload,created_at',
      order: 'created_at.asc,report_id.asc,side.asc', limit: PAGE_SIZE, offset
    })
    const rows = await response.json()
    if (!Array.isArray(rows)) throw Error('invalid squad database response')
    for (const row of rows) {
      if (isPlayer(row.payload)) players.push(publicSnapshot(row))
    }
    if (rows.length < PAGE_SIZE) return players
  }
}

export async function addSquads(env, players) {
  // A side that entered the fight below its full squad is not a line-up worth keeping, whatever
  // the client sent.
  const unique = new Map(players.filter(isFullSquad).map(p => [snapshotId(p), p]))
  const rows = [...unique.values()].map(({ _repairRevision, ...p }) => ({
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

// Read and fill only the row for this report side. The revision condition makes
// concurrent imports retry the merge instead of overwriting one another.
async function repairSquad(env, original) {
  const query = {
    library_id: 'eq.' + scopeOf(env), report_id: 'eq.' + original.reportId,
    side: 'eq.' + original.side, select: 'payload,created_at'
  }
  for (let attempt = 0; attempt < 3; attempt++) {
    const [row] = await (await request(env, query)).json()
    if (!row) throw Error('squad was removed during the import')
    const payload = fillSquadFromReport(row.payload, original)
    if (payload === row.payload) return publicSnapshot(row)

    const revision = row.payload._repairRevision
    const [updated] = await (await request(env, {
      ...query, created_at: 'eq.' + row.created_at,
      'payload->>_repairRevision': revision == null ? 'is.null' : 'eq.' + revision
    }, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ payload: { ...payload, _repairRevision: crypto.randomUUID() } })
    })).json()
    if (updated) return publicSnapshot(updated)
  }
  throw Error('squad changed during the import; retry the import')
}

export async function importSquads(env, players) {
  await addSquads(env, players)
  return Promise.all(players.map(player => repairSquad(env, player)))
}

export async function deleteSquad(env, id, side) {
  await request(env, {
    library_id: 'eq.' + scopeOf(env), report_id: 'eq.' + id, side: 'eq.' + side
  }, { method: 'DELETE', headers: { Prefer: 'return=minimal' } })
}
