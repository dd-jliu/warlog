export const isReportId = v => /^\d{19}$/.test(String(v ?? '').trim())

// btoa needs a binary string; the bytes are chunked so a large file does not blow the argument limit.
export const toBase64 = bytes => {
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000))
  return btoa(s)
}
export const fromBase64 = bin => Uint8Array.from(atob(bin), c => c.charCodeAt(0))

const LEGACY_KEY = 'warlog.reports.v1'
const LIMIT = 5
let opening

function result(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function transaction(db, mode, run) {
  const tx = db.transaction(['metadata', 'bins'], mode)
  const done = new Promise((resolve, reject) => {
    tx.oncomplete = resolve
    tx.onabort = () => reject(tx.error || Error('Report storage transaction aborted'))
  })
  const operation = Promise.resolve().then(() => run(tx.objectStore('metadata'), tx.objectStore('bins'))).catch(error => {
    try { tx.abort() } catch {}
    throw error
  })
  const [value] = await Promise.all([operation, done])
  return value
}

const newestFirst = (a, b) => b.at - a.at || b.id.localeCompare(a.id)

function legacyEntries(raw) {
  try {
    const reports = JSON.parse(raw)?.reports
    if (!Array.isArray(reports)) return []
    const seen = new Set()
    return reports.filter(e => e && isReportId(e.id) && typeof e.bin === 'string' && e.bin.length
      && (e.side === 0 || e.side === 1 || e.side === null)
      && !seen.has(e.id) && seen.add(e.id))
      .map(e => ({ ...e, at: Number.isFinite(e.at) ? e.at : 0 }))
      .sort(newestFirst).slice(0, LIMIT)
  } catch { return [] }
}

function put(metadata, bins, { bin, ...entry }) {
  metadata.put(entry)
  bins.put(bin, entry.id)
}

function trim(metadata, bins, ordered) {
  for (const { id } of ordered.slice(LIMIT)) {
    metadata.delete(id)
    bins.delete(id)
  }
}

async function migrate(db) {
  let old
  try { old = localStorage.getItem(LEGACY_KEY) } catch { return }
  if (old === null) return
  const legacy = legacyEntries(old)
  await transaction(db, 'readwrite', async (metadata, bins) => {
    const current = await result(metadata.getAll())
    const entries = [...current, ...legacy.filter(e => !current.some(row => row.id === e.id))]
      .sort(newestFirst)
    for (const entry of entries.slice(0, LIMIT)) {
      if ('bin' in entry) put(metadata, bins, entry)
    }
    trim(metadata, bins, entries)
  })
  try {
    if (localStorage.getItem(LEGACY_KEY) === old) localStorage.removeItem(LEGACY_KEY)
  } catch {}
}

function database() {
  if (!opening) {
    opening = (async () => {
      const request = indexedDB.open('warlog.reports', 1)
      request.onupgradeneeded = () => {
        request.result.createObjectStore('metadata', { keyPath: 'id' })
        request.result.createObjectStore('bins')
      }
      const db = await result(request)
      db.onversionchange = () => { db.close(); opening = undefined }
      try {
        await migrate(db)
        return db
      } catch (error) {
        db.close()
        throw error
      }
    })().catch(error => { opening = undefined; throw error })
  }
  return opening
}

export async function loadReports() {
  try {
    return await transaction(await database(), 'readonly', async metadata =>
      (await result(metadata.getAll())).sort(newestFirst))
  } catch {
    // If migration could not commit, the original reports are still readable.
    try { return legacyEntries(localStorage.getItem(LEGACY_KEY)).map(({ bin, ...entry }) => entry) }
    catch { return [] }
  }
}

export async function loadReportBin(id) {
  try {
    return await transaction(await database(), 'readonly', (_, bins) => result(bins.get(id)))
  } catch {
    try { return legacyEntries(localStorage.getItem(LEGACY_KEY)).find(entry => entry.id === id)?.bin }
    catch { return undefined }
  }
}

export async function saveReport(entry) {
  try {
    await transaction(await database(), 'readwrite', async (metadata, bins) => {
      const current = (await result(metadata.getAll())).sort(newestFirst)
      const ordered = [entry, ...current.filter(row => row.id !== entry.id)]
      // Delete and insert in one transaction so a failed insert restores evicted reports.
      trim(metadata, bins, ordered)
      put(metadata, bins, { ...entry, at: Math.max(entry.at, (current[0]?.at ?? 0) + 1) })
    })
    return true
  } catch { return false }
}

export async function dropReport(id) {
  try {
    await transaction(await database(), 'readwrite', (metadata, bins) => {
      metadata.delete(id)
      bins.delete(id)
    })
    return true
  } catch { return false }
}
