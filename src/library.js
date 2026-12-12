// Server-side player library: one row in a Supabase table, read and written over PostgREST.
// The worker holds the credentials, so the browser never sees a key. Reads are public, writes
// need the WARLOG_TOKEN bearer token.
//
// Row shape: libraries(id text primary key, blob text, updated_at timestamptz).
// blob holds {"v":1,"players":[...]} as plain JSON. Set WARLOG_PASS to keep the encrypted format
// that src/cloud.js writes for the static site (row id = sha256('warlog:' + pass), AES-GCM blob),
// so a row written there stays readable here.
import { rowId, seal, open } from './cloud.js'
import { isPlayer, mergePlayers } from './players.js'

const headers = (key, extra = {}) => ({ apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', ...extra })
const endpoint = (url, query) => url.replace(/\/+$/, '') + '/rest/v1/libraries' + (query ? '?' + query : '')

// A small piece of shared host state in the same table, under its own row id. The row is plain
// JSON, so it never goes through the encrypted library format.
export async function readState(env, id) {
  const res = await fetch(endpoint(env.SUPABASE_URL, 'id=eq.' + encodeURIComponent(id) + '&select=blob'), { headers: headers(env.SUPABASE_KEY) })
  if (!res.ok) throw Error('database read failed with ' + res.status)
  const rows = await res.json()
  if (!rows.length) return null
  try { return JSON.parse(rows[0].blob) } catch { return null }
}

export async function writeState(env, id, value) {
  const res = await fetch(endpoint(env.SUPABASE_URL, 'on_conflict=id'), {
    method: 'POST',
    headers: headers(env.SUPABASE_KEY, { Prefer: 'resolution=merge-duplicates,return=minimal' }),
    body: JSON.stringify([{ id, blob: JSON.stringify(value), updated_at: new Date().toISOString() }])
  })
  if (!res.ok) throw Error('database write failed with ' + res.status)
}

// One library per deployment: the encrypted format keys the row by passphrase, the plain one by WARLOG_ROW.
export async function libraryRow(env) {
  return env.WARLOG_PASS ? rowId(env.WARLOG_PASS) : (env.WARLOG_ROW || 'default')
}

export function configured(env) {
  return !!(env && env.SUPABASE_URL && env.SUPABASE_KEY)
}

// Accepts { players: [...] } or a bare array; anything that is not a player record is dropped.
export function cleanPlayers(data) {
  const list = Array.isArray(data) ? data : Array.isArray(data?.players) ? data.players : []
  return mergePlayers([], list.filter(isPlayer))
}

async function decode(env, blob) {
  try { return JSON.parse(blob) } catch { /* not plain JSON: fall through to the encrypted format */ }
  if (!env.WARLOG_PASS) throw Error('the stored library is not plain JSON')
  return open(env.WARLOG_PASS, blob)
}

export async function readLibrary(env) {
  const id = await libraryRow(env)
  const res = await fetch(endpoint(env.SUPABASE_URL, 'id=eq.' + id + '&select=blob'), { headers: headers(env.SUPABASE_KEY) })
  if (!res.ok) throw Error('database read failed with ' + res.status)
  const rows = await res.json()
  if (!rows.length) return []
  return cleanPlayers(await decode(env, rows[0].blob))
}

// Replaces the whole library: the page sends the union it already merged locally.
export async function writeLibrary(env, players) {
  const id = await libraryRow(env)
  const data = { v: 1, players: cleanPlayers(players) }
  const blob = env.WARLOG_PASS ? await seal(env.WARLOG_PASS, data) : JSON.stringify(data)
  const res = await fetch(endpoint(env.SUPABASE_URL, 'on_conflict=id'), {
    method: 'POST',
    headers: headers(env.SUPABASE_KEY, { Prefer: 'resolution=merge-duplicates,return=minimal' }),
    body: JSON.stringify([{ id, blob, updated_at: new Date().toISOString() }])
  })
  if (!res.ok) throw Error('database write failed with ' + res.status)
  return data.players.length
}
