// Fit-only: verify a whole ordered cohort before any caller can see part of
// it. Plain pool/worker callers keep their previous read path. The current
// reports schema has no revision column (refresh can rewrite the same version),
// so two bounded passes observe payload stability without pretending to share
// one Postgres transaction. See docs/operations.md for concurrency limits.
import { createHash } from 'node:crypto'
import { isPvP } from '../src/pool.js'

export const FIT_COHORT_LIMITS = Object.freeze({ rows: 1000, pageRows: 8, payloadPages: 250, bytes: 256 * 1024 ** 2, deadlineMs: 180_000 })
const manifestOrder = 'created_at.asc,id.asc'
const idPattern = /^[1-9]\d{0,19}$/
const timestampPattern = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,6}))?(Z|[+-]\d{2}:\d{2})$/
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const sameMetadata = (a,b) => a.id === b.id && a.version === b.version && a.created_at === b.created_at
const digest = payload => createHash('sha256').update(payload).digest('hex')

export class FitCohortError extends Error {
  constructor(kind) {
    super('Fit report cohort rejected: ' + kind)
    this.name = 'FitCohortError'
    this.kind = kind
  }
}
const fail = kind => { throw new FitCohortError(kind) }
const within = (value,max) => Number.isSafeInteger(value) && value > 0 && value <= max
const timeKey = value => {
  const match = typeof value === 'string' && value.match(timestampPattern)
  if (!match) return NaN
  return Date.parse(match[1] + match[3]) * 1000 + Number((match[2] ?? '').padEnd(6, '0'))
}
const version = value => value === null || (Number.isSafeInteger(value) && value >= 0)
function checkManifest(result, maxRows) {
  const { rows, contentRange } = result ?? {}
  if (!Array.isArray(rows) || typeof contentRange !== 'string') fail('missing-exact-count')
  if (rows.length === 0 && contentRange === '*/0') return []
  const range = contentRange.match(/^0-(\d+)\/(\d+)$/)
  if (!range) fail('missing-exact-count')
  const last = Number(range[1]), total = Number(range[2])
  if (!within(total, maxRows)) fail('cohort-row-limit')
  if (rows.length !== total || last !== total-1) fail('incomplete-manifest')
  let previousTime = -Infinity, previousId = ''
  const seen = new Set()
  return rows.map(row => {
    if (!object(row) || typeof row.id !== 'string' || !idPattern.test(row.id) || !version(row.version)) fail('invalid-row-metadata')
    if (seen.has(row.id)) fail('duplicate-manifest-id')
    const time = timeKey(row.created_at)
    if (!Number.isSafeInteger(time)) fail('invalid-row-timestamp')
    if (time < previousTime || (time === previousTime && row.id <= previousId)) fail('nonchronological-manifest')
    seen.add(row.id); previousTime = time; previousId = row.id
    return { id: row.id, version: row.version, created_at: row.created_at }
  })
}
function checkedPage(rows, members) {
  if (!Array.isArray(rows) || rows.length !== members.length) fail('incomplete-payload-page')
  const expected = new Map(members.map(row => [row.id, row])), result = new Map()
  for (const row of rows) {
    if (!object(row) || !expected.has(row.id) || result.has(row.id)) fail('wrong-or-duplicate-payload-row')
    if (!sameMetadata(row, expected.get(row.id))) fail('payload-row-metadata-moved')
    if (typeof row.payload !== 'string') fail('invalid-payload-type')
    result.set(row.id, row.payload)
  }
  return members.map(row => result.get(row.id))
}
function checkedReport(payload, row) {
  let report
  try { report = JSON.parse(payload) } catch { fail('invalid-report-json') }
  if (!object(report) || report.id !== row.id || (report.version ?? null) !== row.version) fail('payload-identity-mismatch')
  if (!Array.isArray(report.sides) || report.sides.length !== 2 || !report.sides.every(object)) fail('invalid-report-sides')
  return report
}

/** No database state, credentials, payloads, or row IDs in failures/summaries.
 * Range verification needs the authenticated PostgREST Content-Range; a
 * present empty manifest is different from an absent/unknown range.
 */
export async function readFitReports(env, request, {
  pageRows = FIT_COHORT_LIMITS.pageRows, maxRows = FIT_COHORT_LIMITS.rows,
  maxBytes = FIT_COHORT_LIMITS.bytes, deadlineMs = FIT_COHORT_LIMITS.deadlineMs, signal: caller
} = {}) {
  if (!within(pageRows,FIT_COHORT_LIMITS.pageRows) || !within(maxRows,FIT_COHORT_LIMITS.rows) ||
      !within(maxBytes,FIT_COHORT_LIMITS.bytes) || !within(deadlineMs,FIT_COHORT_LIMITS.deadlineMs)) fail('invalid-read-limits')
  const budget = { used: 0, limit: maxBytes }
  const expiresAt = performance.now() + deadlineMs
  const clock = AbortSignal.timeout(deadlineMs)
  const signal = caller ? AbortSignal.any([clock, caller]) : clock
  const headers = { apikey: env.SUPABASE_KEY, Authorization: 'Bearer ' + env.SUPABASE_KEY, 'Content-Type': 'application/json' }
  const url = query => env.SUPABASE_URL.replace(/\/+$/, '') + '/rest/v1/reports?' + new URLSearchParams(query)
  const checkClock = () => { if (signal.aborted || performance.now() >= expiresAt) fail('cohort-read-deadline-or-cancelled') }
  const get = async (op, query, extra) => {
    checkClock()
    const value = await request(op,url(query),{headers:{...headers,...extra},signal},true,budget)
    checkClock()
    return value
  }
  const manifest = async () => checkManifest(await get('read-reports-manifest',
    { select:'id,version,created_at', order:manifestOrder, limit:String(maxRows) },
    { Prefer:'count=exact' }), maxRows)
  const readAll = async () => {
    const first = await manifest(), reports = [], hashes = []
    if (2 * Math.ceil(first.length/pageRows) > FIT_COHORT_LIMITS.payloadPages) fail('cohort-page-limit')
    let payloadPages = 0, excludedNonPvp = 0
    // Both passes fetch only the IDs in the original exact manifest. Server
    // row order on payload pages is immaterial: assemble in manifest order.
    for (const verify of [false,true]) {
      for (let i=0; i<first.length; i+=pageRows) {
        const chunk = first.slice(i,i+pageRows)
        const rows = await get('read-reports-page', {
          select:'id,version,created_at,payload', id:'in.(' + chunk.map(row=>row.id).join(',') + ')',
          limit:String(chunk.length)
        })
        payloadPages++
        checkedPage(rows,chunk).forEach((payload,j)=>{
          const sha = digest(payload)
          if (verify) {
            if (hashes[i+j] !== sha) fail('payload-changed-during-read')
            return
          }
          hashes.push(sha)
          const report = checkedReport(payload,chunk[j])
          // Preserve the existing exclusion of recognizable legacy monster or
          // NPC rows only. Malformed JSON or identities fail the whole scan.
          if (isPvP(report)) reports.push(report)
          else excludedNonPvp++
        })
      }
    }
    const last = await manifest()
    if (last.length !== first.length || last.some((row,i)=>!sameMetadata(row,first[i]))) fail('manifest-changed-during-read')
    checkClock()
    return { reports, sourceRows:first.length, excludedNonPvp, payloadPages, successfulResponseBytes:budget.used }
  }

  checkClock()
  let onAbort
  const watch = new Promise((_,reject)=>{
    onAbort=()=>reject(new FitCohortError('cohort-read-deadline-or-cancelled'))
    signal.addEventListener('abort',onAbort,{once:true})
  })
  try { return await Promise.race([readAll(),watch]) }
  finally { signal.removeEventListener('abort',onAbort) }
}
