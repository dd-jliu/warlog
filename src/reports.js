// Uploaded reports are kept in localStorage as the original .bin bytes (base64), so the
// analysis can re-read a report on the next visit without downloading it again. The entry
// also remembers which side was imported, which is the side the advice is written for.

const KEY = 'warlog.reports.v1'

export const isReportId = v => /^\d{19}$/.test(String(v ?? '').trim())

// btoa needs a binary string; the bytes are chunked so a large file does not blow the argument limit.
export const toBase64 = bytes => {
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000))
  return btoa(s)
}
export const fromBase64 = bin => Uint8Array.from(atob(bin), c => c.charCodeAt(0))

const isEntry = e => !!e && isReportId(e.id) && typeof e.bin === 'string' && e.bin.length > 0
  && (e.side === 0 || e.side === 1 || e.side === null)

// Newest first, one entry per report id. A broken or foreign value is ignored, never thrown.
export function loadReports() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || '{"v":1,"reports":[]}')
    const list = Array.isArray(data?.reports) ? data.reports : []
    const seen = new Set()
    return list.filter(e => isEntry(e) && !seen.has(e.id) && seen.add(e.id))
  } catch { return [] }
}

// Uploading the same report again replaces the old entry. False means the browser refused
// the write, which in practice is a full localStorage.
export function saveReport(entry) {
  const rest = loadReports().filter(e => e.id !== entry.id)
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: 1, reports: [{ ...entry }, ...rest] }))
    return true
  } catch { return false }
}

export function dropReport(id) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: 1, reports: loadReports().filter(e => e.id !== id) }))
    return true
  } catch { return false }
}
