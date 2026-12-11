// Optional cloud sync for the player library: one row per library, encrypted in the browser.
// The row id is a hash of the passphrase and the payload is AES-GCM ciphertext, so the
// database only stores data it cannot read. URL, key and passphrase stay in localStorage,
// so nothing has to be baked into the published page.

const CFG = 'warlog.cloud.v1'
const enc = new TextEncoder()

export function loadConfig() {
  try {
    const c = JSON.parse(localStorage.getItem(CFG) || 'null')
    return c && c.url && c.key && c.pass ? c : null
  } catch { return null }
}

export function saveConfig(c) {
  try { localStorage.setItem(CFG, JSON.stringify(c)); return true } catch { return false }
}

const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('')
const b64 = buf => { let s = ''; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s) }
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0))

// The row id is stable for a passphrase, so every browser finds the same row.
export async function rowId(pass) {
  return hex(await crypto.subtle.digest('SHA-256', enc.encode('warlog:' + pass)))
}

async function keyFor(pass, salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}

// blob = base64(salt || iv || ciphertext)
export async function seal(pass, data) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFor(pass, salt), enc.encode(JSON.stringify(data)))
  const out = new Uint8Array(salt.length + iv.length + ct.byteLength)
  out.set(salt, 0); out.set(iv, salt.length); out.set(new Uint8Array(ct), salt.length + iv.length)
  return b64(out)
}

export async function open(pass, blob) {
  const raw = unb64(blob)
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(16, 28) }, await keyFor(pass, raw.slice(0, 16)), raw.slice(28))
  return JSON.parse(new TextDecoder().decode(pt))
}

const headers = (key, extra = {}) => ({ apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', ...extra })
const endpoint = (url, query) => url.replace(/\/+$/, '') + '/rest/v1/libraries' + (query ? '?' + query : '')

// Returns null when the passphrase has no row yet.
export async function pull(cfg) {
  const id = await rowId(cfg.pass)
  const res = await fetch(endpoint(cfg.url, 'id=eq.' + id + '&select=blob'), { headers: headers(cfg.key) })
  if (!res.ok) throw Error('云端读取失败 ' + res.status)
  const rows = await res.json()
  if (!rows.length) return null
  const data = await open(cfg.pass, rows[0].blob)
  return Array.isArray(data?.players) ? data.players : null
}

export async function push(cfg, players) {
  const id = await rowId(cfg.pass)
  const body = { id, blob: await seal(cfg.pass, { v: 1, players }), updated_at: new Date().toISOString() }
  const res = await fetch(endpoint(cfg.url, 'on_conflict=id'), {
    method: 'POST',
    headers: headers(cfg.key, { Prefer: 'resolution=merge-duplicates,return=minimal' }),
    body: JSON.stringify(body)
  })
  if (!res.ok) throw Error('云端写入失败 ' + res.status)
}
