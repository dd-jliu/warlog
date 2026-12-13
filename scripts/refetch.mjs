// Re-fetches the reports in the sample pool from the game CDN and rewrites their payloads, so a
// report stored by an older parser gains the fields a newer one keeps. Run it by hand:
//   SUPABASE_URL=... SUPABASE_SERVICE_KEY=... node scripts/refetch.mjs
//   SUPABASE_URL=... SUPABASE_KEY=...         node scripts/refetch.mjs --dry
// A dry run fetches and parses but writes nothing. The game CDN throttles, so the script keeps
// to the same budget as the worker: eight reports a minute.
import { read } from '../src/read.js'
import { prefix } from '../src/prefix.js'
import { readReports, refreshReport, configured } from '../src/pool.js'

const env = {
  SUPABASE_URL: process.env.SUPABASE_URL,
  SUPABASE_KEY: process.env.SUPABASE_KEY,
  SUPABASE_SERVICE_KEY: process.env.SUPABASE_SERVICE_KEY
}
const dry = process.argv.includes('--dry')
if (!configured(env)) { console.error('SUPABASE_URL and SUPABASE_KEY are required'); process.exit(1) }
if (!dry && !env.SUPABASE_SERVICE_KEY) { console.error('SUPABASE_SERVICE_KEY is required to rewrite a stored report'); process.exit(1) }

const CDN = 'https://lastwar-fight-report-s3.akamaized.net/report/'
const PER_MINUTE = 8
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))

// One report, with a pause when the CDN answers that it is throttling.
async function fetchReport(id) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(CDN + prefix(id) + '/' + id + '.bin', { redirect: 'error' })
    if (res.status === 429 || res.status === 503) { await wait(60000); continue }
    if (!res.ok) return { id, error: 'cdn ' + res.status }
    try { return { id, report: read(new Uint8Array(await res.arrayBuffer())) } } catch (e) { return { id, error: 'parse: ' + e.message } }
  }
  return { id, error: 'cdn kept throttling' }
}

const reports = await readReports(env)
const ids = reports.map(r => r.id)
console.log('reports in the pool', ids.length, dry ? '(dry run, nothing is written)' : '')

let done = 0, written = 0
const failed = []
for (const id of ids) {
  const got = await fetchReport(id)
  if (got.error) { failed.push(got); console.log('  ' + id + ' ' + got.error) }
  else if (dry) {
    const bytes = JSON.stringify(got.report).length
    console.log('  ' + id + ' units ' + got.report.units.length + ' actions ' + got.report.actions.length + ' payload ' + bytes + ' bytes')
  } else {
    await refreshReport(env, got.report)
    written++
  }
  done++
  if (done % PER_MINUTE === 0 && done < ids.length) await wait(60000)
}

console.log('fetched', done, 'written', written, 'failed', failed.length)
if (failed.length) {
  console.log('these ids could not be refreshed; their stored payload is unchanged:');
  for (const f of failed) console.log('  ' + f.id + ' ' + f.error)
}
