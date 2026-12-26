import html from './page.html'
import js from './.build/client.txt'
import seededHtml from './seeded-sim.html'
import seededJs from './.build/seeded-sim.txt'
import ocrAssets from './.build/ocr-assets.js'
import { prefix } from './prefix.js'
import { configured, readLibrary, writeLibrary, cleanPlayers, readState, writeState } from './library.js'
import { isPlayer, toPlayer } from './players.js'
import { addSquads, deleteSquad, importSquads, listSquads } from './player-squads.js'
import { createGuard } from './fetchguard.js'
import { read } from './read.js'
import { configured as poolConfigured, saveReport, activeModel } from './pool.js'

const bin = (bytes, source) => new Response(bytes, { headers: { 'content-type': 'application/octet-stream', 'cache-control': 'private, max-age=3600', 'x-warlog-source': source } })
// ── Report auto-fetch switch ────────────────────────────────────────────────
// The public /data/<id> route is switched OFF. While off, every /data/<id> request returns
// the paused 503 contract and no upstream request leaves the host, and /data/status reports
// paused. This module-level switch is deliberate: wrangler.toml keeps dashboard variables
// (keep_vars), so no host variable can be trusted to turn the route off or on. To re-enable
// the route, change the single constant below to true and deploy. Tests that exercise the
// upstream path pass createWorker({ fetch: true }) in their own harness.
export const REPORT_FETCH_ENABLED = false
const pausedByHost = (env, enabled) => !enabled || env.WARLOG_FETCH === 'off'
const json = (data, status = 200) => Response.json(data, { status, headers: { 'cache-control': 'no-store' } })
// The /data/<id> route is public: an upstream failure reports one of six fixed public
// reasons and never echoes a code, message, host, path, URL or token from the error.
const upstreamReason = {
  UPSTREAM_TIMEOUT: 'upstream timeout',
  UPSTREAM_DNS: 'upstream DNS failure',
  UPSTREAM_CONNECTION: 'upstream connection failed',
  UPSTREAM_TLS: 'upstream TLS failure',
  UPSTREAM_REDIRECT: 'upstream redirect refused',
  UPSTREAM_ERROR: 'upstream fetch failed'
}
const upstreamByCause = {
  ETIMEDOUT: 'UPSTREAM_TIMEOUT', ESOCKETTIMEDOUT: 'UPSTREAM_TIMEOUT',
  UND_ERR_CONNECT_TIMEOUT: 'UPSTREAM_TIMEOUT', UND_ERR_HEADERS_TIMEOUT: 'UPSTREAM_TIMEOUT', UND_ERR_BODY_TIMEOUT: 'UPSTREAM_TIMEOUT',
  ENOTFOUND: 'UPSTREAM_DNS', EAI_AGAIN: 'UPSTREAM_DNS', ENODATA: 'UPSTREAM_DNS',
  ECONNREFUSED: 'UPSTREAM_CONNECTION', ECONNRESET: 'UPSTREAM_CONNECTION', EHOSTUNREACH: 'UPSTREAM_CONNECTION', ENETUNREACH: 'UPSTREAM_CONNECTION',
  ECONNABORTED: 'UPSTREAM_CONNECTION', EPIPE: 'UPSTREAM_CONNECTION', UND_ERR_SOCKET: 'UPSTREAM_CONNECTION', UND_ERR_CLOSED: 'UPSTREAM_CONNECTION',
  CERT_HAS_EXPIRED: 'UPSTREAM_TLS', DEPTH_ZERO_SELF_SIGNED_CERT: 'UPSTREAM_TLS', SELF_SIGNED_CERT_IN_CHAIN: 'UPSTREAM_TLS',
  UNABLE_TO_VERIFY_LEAF_SIGNATURE: 'UPSTREAM_TLS', ERR_TLS_CERT_ALTNAME_INVALID: 'UPSTREAM_TLS', ERR_SSL_WRONG_VERSION_NUMBER: 'UPSTREAM_TLS',
  ERR_TOO_MANY_REDIRECTS: 'UPSTREAM_REDIRECT', UND_ERR_REDIRECT: 'UPSTREAM_REDIRECT'
}
const upstreamFailure = e => {
  // Reading a field of the thrown error can itself throw through a hostile accessor, so the
  // whole classification is total: any throw falls back to the fixed generic code.
  try {
    const code = e?.cause?.code ?? e?.code
    if (typeof code === 'string' && Object.hasOwn(upstreamByCause, code)) return upstreamByCause[code]
    const text = (typeof e?.message === 'string' ? e.message : '') + ' ' + (typeof e?.cause?.message === 'string' ? e.cause.message : '')
    if (/redirect/i.test(text)) return 'UPSTREAM_REDIRECT'
    if (/timeout|timed out/i.test(text)) return 'UPSTREAM_TIMEOUT'
    if (/\bdns\b|getaddrinfo|enotfound|eai_again/i.test(text)) return 'UPSTREAM_DNS'
    if (/\b(?:ECONNREFUSED|ECONNRESET|EHOSTUNREACH|ENETUNREACH|EPIPE|ECONNABORTED|UND_ERR_SOCKET|UND_ERR_CLOSED)\b/.test(text)) return 'UPSTREAM_CONNECTION'
    if (/\btls\b|\bssl\b|certificate/i.test(text)) return 'UPSTREAM_TLS'
    return 'UPSTREAM_ERROR'
  } catch {
    return 'UPSTREAM_ERROR'
  }
}
// GET and PUT are both public: the library is shared, so no browser needs a credential to read it
// or to add a player to it. Anyone can replace it, so an empty library is refused instead of
// wiping what everyone else saved.
async function players(req, env) {
  if (env.WARLOG_PLAYERS_MODE === 'rows') return playerRows(req, env)
  if (env.WARLOG_PLAYERS_MODE === 'paused' && req.method !== 'GET') {
    return json({ error: 'Player library writes are paused for migration.' }, 409)
  }
  if (!configured(env)) return json({ error: 'The player library is not configured on this host.' }, 503)
  if (req.method === 'GET') {
    try { return json({ v: 1, players: await readLibrary(env) }) }
    catch (e) { return json({ error: e.message }, 502) }
  }
  if (req.method !== 'PUT') return new Response(null, { status: 405 })
  const body = await req.text()
  if (body.length > 8e6) return json({ error: 'The library is too large.' }, 413)
  let data
  try { data = JSON.parse(body) } catch { return json({ error: 'The body is not valid JSON.' }, 400) }
  const list = cleanPlayers(data)
  try { return json({ v: 1, players: list.length, saved: await writeLibrary(env, list) }) }
  catch (e) { return json({ error: e.message }, 502) }
}

async function playerRows(req, env) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_KEY || env.WARLOG_PASS) {
    return json({ error: 'Squad storage requires a Supabase service key and an unencrypted library.' }, 503)
  }
  if (req.method === 'PUT') return json({ error: 'Reload Warlog to use per-squad writes.' }, 409)
  try {
    if (req.method === 'GET') return json({ v: 1, mode: 'rows', players: await listSquads(env) })
    if (req.method === 'POST') {
      if (req.headers.get('content-type')?.split(';')[0] === 'application/octet-stream') {
        const side = new URL(req.url).searchParams.get('side')
        if (!['0', '1', 'both'].includes(side)) return json({ error: 'Expected a report side.' }, 400)
        const bytes = new Uint8Array(await req.arrayBuffer())
        if (bytes.length > 8e6) return json({ error: 'The squad upload is too large.' }, 413)
        let report
        try { report = read(bytes) } catch (e) { return json({ error: e.message }, 400) }
        const players = (side === 'both' ? [0, 1] : [Number(side)])
          .filter(index => !report.sides[index].monster && !report.sides[index].npc)
          .map(index => toPlayer(report, index))
        if (!players.length || !players.every(isPlayer)) return json({ error: 'Expected a player in the selected report side.' }, 400)
        const saved = await importSquads(env, players)
        return json({ v: 1, saved: saved.length, players: saved })
      }
      const body = await req.text()
      if (body.length > 8e6) return json({ error: 'The squad upload is too large.' }, 413)
      let data
      try { data = JSON.parse(body) } catch { return json({ error: 'The body is not valid JSON.' }, 400) }
      if (!Array.isArray(data?.players) || !data.players.every(p => isPlayer(p) && typeof p.reportId === 'string')) {
        return json({ error: 'Expected valid player snapshots.' }, 400)
      }
      return json({ v: 1, saved: await addSquads(env, data.players) })
    }
    if (req.method === 'DELETE') {
      const params = new URL(req.url).searchParams
      const id = params.get('id'), side = params.get('side')
      if (!/^\d{19}$/.test(id ?? '') || !['0', '1'].includes(side)) {
        return json({ error: 'Expected a report ID and side.' }, 400)
      }
      await deleteSquad(env, id, side)
      return json({ v: 1, deleted: true })
    }
    return new Response(null, { status: 405 })
  } catch (e) {
    return json({ error: e.message }, 502)
  }
}

// The sample pool: an uploaded report is parsed here, de-identified here and stored here.
// Anyone may upload: a shared sample pool is the point, so the page needs no credential.
async function pool(req, env) {
  if (!poolConfigured(env)) return json({ error: 'The sample pool is not configured on this host.' }, 503)
  if (req.method !== 'POST') return new Response(null, { status: 405 })
  const bytes = new Uint8Array(await req.arrayBuffer())
  if (bytes.length > 8e6) return json({ error: 'The report is too large.' }, 413)
  let report
  try { report = read(bytes) } catch (e) { return json({ error: e.message }, 400) }
  try {
    const id = await saveReport(env, report)
    // A report against a monster or an NPC is parsed and then dropped: nothing is stored.
    return json(id ? { v: 1, id } : { v: 1, id: null, skipped: 'not a player-versus-player report' })
  } catch (e) { return json({ error: e.message }, 502) }
}
// The model the page simulates with; null until a fitted model is active.
async function model(req, env) {
  if (!poolConfigured(env)) return json({ error: 'The sample pool is not configured on this host.' }, 503)
  try {
    const active = await activeModel(env)
    return json({ v: 1, model: active?.model ?? null, id: active?.id ?? null, metrics: active?.metrics ?? null })
  } catch (e) { return json({ error: e.message }, 502) }
}

// The scanner runs in the player's browser; the host only serves the engine files it needs.
const ocrTypes = { 'worker.min.js': 'application/javascript; charset=utf-8', 'tesseract-core-simd-lstm.wasm.js': 'application/javascript; charset=utf-8', 'eng.traineddata.gz': 'application/octet-stream' }
function ocr(path){
 const name=path.slice(5),b64=ocrAssets[name]
 if(!b64)return new Response(null,{status:404})
 const bin=atob(b64),bytes=new Uint8Array(bin.length)
 for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i)
 return new Response(bytes,{headers:{'content-type':ocrTypes[name],'cache-control':'private, max-age=86400'}})
}

// One factory instance owns one isolate's cache, budget and pause. Tests can create
// another isolate without parsing a second copy of the bundled application and OCR assets.
export function createWorker(options = {}) {
  // The production default export calls createWorker() and follows REPORT_FETCH_ENABLED;
  // only a test harness passes { fetch: true } to exercise the upstream path.
  const fetchEnabled = options.fetch ?? REPORT_FETCH_ENABLED
  // Report downloads. Both builds serve /data: the page asks the host to fetch a .bin, and the
  // pause in fetchguard.js is what keeps the host address inside the CDN's limits. A report the
  // host already fetched is answered from memory, so the same ID never reaches the CDN twice.
  const recent = new Map()
  const fetched = new Map()
  let fetchedBytes = 0
  const FETCHED_BUDGET = 24e6
  const remember = (id, bytes) => {
    fetched.set(id, bytes)
    fetchedBytes += bytes.length
    while (fetchedBytes > FETCHED_BUDGET && fetched.size > 1) {
      const [key, value] = fetched.entries().next().value
      fetched.delete(key)
      fetchedBytes -= value.length
    }
  }

  // The pause is global: Cloudflare KV when the deployment binds WARLOG_KV, otherwise a reserved
  // row of the Postgres table the player library uses, otherwise this isolate only.
  const GUARD_KEY = 'report-fetch-pause'
  const GUARD_ROW = 'fetch-guard'
  const guard = createGuard({
    read: env => (env.WARLOG_KV ? env.WARLOG_KV.get(GUARD_KEY, 'json') : configured(env) ? readState(env, GUARD_ROW) : null),
    write: async (env, state) => {
      const value = { v: 1, ...state }
      if (env.WARLOG_KV) {
        // The key expires with the pause, so nothing has to clean it up.
        const ttl = Math.ceil((state.blockedUntil - Date.now()) / 1000)
        await env.WARLOG_KV.put(GUARD_KEY, JSON.stringify(value), ttl > 60 ? { expirationTtl: ttl } : undefined)
        return
      }
      if (configured(env)) await writeState(env, GUARD_ROW, value)
    }
  })
  return {async fetch(req,env={}){
 const path=new URL(req.url).pathname
 if(path==='/players')return players(req,env)
 if(path==='/reports')return pool(req,env)
 if(path==='/model')return model(req,env)
 if(req.method!=='GET')return new Response(null,{status:405})
 // A direct-only synthetic lab. Its page never boots the player app or requests data.
 if(path==='/lab/seeded-sim')return new Response(seededHtml,{headers:{
  'content-type':'text/html; charset=utf-8','cache-control':'private,no-store','x-robots-tag':'noindex, nofollow',
  'content-security-policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'none'; worker-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'x-content-type-options':'nosniff','referrer-policy':'no-referrer'
 }})
 if(path==='/lab/seeded-sim/app.js')return new Response(seededJs,{headers:{
  'content-type':'application/javascript; charset=utf-8','cache-control':'private,no-store','x-robots-tag':'noindex, nofollow','x-content-type-options':'nosniff'
 }})
 if(path.startsWith('/ocr/'))return ocr(path)
 if(path==='/app.js'||path==='/'||path==='/report'||path==='/analysis'||path==='/squad'||path==='/progress')return new Response(path==='/app.js'?js:html,{headers:{'content-type':path==='/app.js'?'application/javascript; charset=utf-8':'text/html; charset=utf-8','cache-control':'private,no-store'}})
 // The pause, so a browser can offer the manual download instead of asking for a fetch.
 if(path==='/data/status'){
  if(pausedByHost(env,fetchEnabled))return json({v:1,paused:true,blockedUntil:0,retryIn:0,trips:0,reason:'switched off by the host'})
  return json({v:1,...(await guard.sync(env))})
 }
 const id=path.match(/^\/data\/(\d{19})$/)?.[1]
 if(!id)return new Response(null,{status:404})
 const cached=fetched.get(id)
 if(cached)return bin(cached,'cache')
 if(pausedByHost(env,fetchEnabled))return json({source:'paused',paused:true,retryIn:0,reason:'switched off by the host'},503)
 // A pause set by any browser stops this one before a request leaves the host.
 const state=await guard.sync(env)
 if(state.paused)return json({source:'paused',...state},503)
 const now=Date.now(); for(const [k,t] of recent)if(now-t>60000)recent.delete(k)
 if(recent.size>=8||recent.has(id))return json({source:'limit',retryIn:60},429)
 recent.set(id,now)
 try{
 const res=await fetch('https://lastwar-fight-report-s3.akamaized.net/report/'+prefix(id)+'/'+id+'.bin',{redirect:'error'})
 // A throttled answer pauses fetching for everyone, not only for this request.
 if(res.status===429||res.status===503)return json({source:'cdn',status:res.status,...(await guard.trip(env,'the game CDN answered '+res.status))},503)
 if(!res.ok)return json({source:'cdn',status:res.status},res.status)
 const bytes=new Uint8Array(await res.arrayBuffer())
 let report
 try{report=read(bytes)}catch(e){return json({source:'parse',error:e.message},422)}
 if(report.id!==id)return json({source:'parse',error:'战报编号校验失败'},422)
 remember(id,bytes)
 return bin(bytes,'cdn')
 }catch(e){const code=upstreamFailure(e);return json({source:'network',code,error:upstreamReason[code]},502)}
}}
}

export default createWorker()
