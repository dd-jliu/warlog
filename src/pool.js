// Sample pool: de-identified battle reports and fitted models, in Postgres over PostgREST.
// The worker parses and stores an uploaded report and serves the active model; the fitter
// reads the reports and writes a new model. Nothing here needs a redeploy to change.
const headers = (key, extra = {}) => ({ apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', ...extra })
const endpoint = (env, table, query) => env.SUPABASE_URL.replace(/\/+$/, '') + '/rest/v1/' + table + (query ? '?' + query : '')

// The identity fields of a report. Only these are removed: every battle result stays,
// because the calibration cannot run without the outcome, the damage and the action log.
const IDENTITY = ['uid', 'allianceInfo', 'srcServerId', 'pointId']

export function deidentify(report) {
  const r = structuredClone(report)
  for (const s of r.sides || []) {
    delete s.name; delete s.server
    // This optional receipt belongs to saved player inputs, not the Fit corpus.
    if (Array.isArray(s.heroes)) for (const h of s.heroes) if (h && typeof h === 'object') delete h.reportHp
  }
  const walk = o => {
    if (!o || typeof o !== 'object') return
    for (const k of Object.keys(o)) { if (IDENTITY.includes(k)) delete o[k]; else walk(o[k]) }
  }
  walk(r)
  return r
}

export function configured(env) {
  return !!(env && env.SUPABASE_URL && env.SUPABASE_KEY)
}

// A report of two players. A side that fights a monster or an NPC carries no second line-up,
// so such a report cannot calibrate the model and is not kept in the pool.
export function isPvP(report) {
  const sides = report?.sides
  return Array.isArray(sides) && sides.length === 2 && sides.every(s => !s.monster && !s.npc)
}

// One row per report id; the same report uploaded twice is stored once. Returns null when the
// report is not player versus player: nothing is written in that case.
export async function saveReport(env, report) {
  if (!isPvP(report)) return null
  const row = { id: report.id, version: report.version ?? null, payload: JSON.stringify(deidentify(report)), created_at: new Date().toISOString() }
  const res = await fetch(endpoint(env, 'reports', 'on_conflict=id'), {
    method: 'POST',
    // A report that is already stored is left alone, so no UPDATE policy is needed. A service
    // key bypasses RLS, which lets the anon INSERT policy be dropped as well.
    headers: headers(env.SUPABASE_SERVICE_KEY || env.SUPABASE_KEY, { Prefer: 'resolution=ignore-duplicates,return=minimal' }),
    body: JSON.stringify([row])
  })
  if (!res.ok) throw Error('database write failed with ' + res.status)
  return row.id
}

// Rewrites the payload of a report that is already in the pool. saveReport deliberately leaves
// an existing id alone, so a row can only be refreshed through here. The anon key has no UPDATE
// policy; a service key bypasses RLS, which is what a refresh needs.
export async function refreshReport(env, report) {
  if (!isPvP(report)) return null
  const res = await fetch(endpoint(env, 'reports', 'id=eq.' + encodeURIComponent(report.id)), {
    method: 'PATCH',
    headers: headers(env.SUPABASE_SERVICE_KEY || env.SUPABASE_KEY, { Prefer: 'return=minimal' }),
    body: JSON.stringify({ payload: JSON.stringify(deidentify(report)), version: report.version ?? null })
  })
  if (!res.ok) throw Error('database write failed with ' + res.status)
  return report.id
}

// Optional fitter transport owns retry, redaction and timeout for this job.
// Default callers retain the ordinary worker behavior and generic errors.
async function poolRequest(_operation, url, options, json) {
  const res = await fetch(url, options)
  if (!res.ok) throw Error('database ' + (json ? 'read' : 'write') + ' failed with ' + res.status)
  if (json) return res.json()
}

export async function readReports(env, request = poolRequest) {
  const rows = await request('read-reports', endpoint(env, 'reports', 'select=payload&order=created_at.asc'), { headers: headers(env.SUPABASE_KEY) }, true)
  // Rows stored before this rule existed stay out of the fitter as well.
  return rows.map(r => { try { return JSON.parse(r.payload) } catch { return null } }).filter(Boolean).filter(isPvP)
}

export async function activeModel(env, request = poolRequest) {
  const rows = await request('read-active-model', endpoint(env, 'models', 'active=eq.true&select=id,payload,metrics&limit=1'), { headers: headers(env.SUPABASE_KEY) }, true)
  if (!rows.length) return null
  try { return { id: rows[0].id, model: JSON.parse(rows[0].payload), metrics: JSON.parse(rows[0].metrics || 'null') } } catch { return null }
}

// Stores a fitted model and makes it the active one; older models stay for reference.
export async function saveModel(env, model, metrics, request = poolRequest) {
  const row = { id: model.id, payload: JSON.stringify(model), metrics: JSON.stringify(metrics), active: true, created_at: new Date().toISOString() }
  await request('write-active-candidate', endpoint(env, 'models', 'on_conflict=id'), {
    method: 'POST',
    headers: headers(env.SUPABASE_KEY, { Prefer: 'resolution=merge-duplicates,return=minimal' }),
    body: JSON.stringify([row])
  }, false)
  await request('retire-other-models', endpoint(env, 'models', 'active=eq.true&id=neq.' + encodeURIComponent(model.id)), {
    method: 'PATCH',
    headers: headers(env.SUPABASE_KEY, { Prefer: 'return=minimal' }),
    body: JSON.stringify({ active: false })
  }, false)
  return row.id
}
