import html from './page.html'
import js from './.build/client.txt'
import { prefix } from './prefix.js'
import { configured, readLibrary, writeLibrary, cleanPlayers } from './library.js'
import { read } from './read.js'
import { configured as poolConfigured, saveReport, activeModel } from './pool.js'

// The default build proxies report downloads. The worker build (--worker) does not, so the
// hosting IP never requests the game CDN: the player downloads the .bin and imports it.
const PROXY = typeof __WARLOG_PROXY__ === 'undefined' || __WARLOG_PROXY__
const recent = new Map()
const json = (data, status = 200) => Response.json(data, { status, headers: { 'cache-control': 'no-store' } })
// Compare without an early exit, so a wrong token cannot be found one character at a time.
const same = (a, b) => a.length === b.length && [...a].reduce((d, c, i) => d | (c.charCodeAt(0) ^ b.charCodeAt(i)), 0) === 0

// GET is public, PUT needs the WARLOG_TOKEN bearer token.
async function players(req, env) {
  if (!configured(env)) return json({ error: 'The player library is not configured on this host.' }, 503)
  if (req.method === 'GET') {
    try { return json({ v: 1, players: await readLibrary(env) }) }
    catch (e) { return json({ error: e.message }, 502) }
  }
  if (req.method !== 'PUT') return new Response(null, { status: 405 })
  if (!env.WARLOG_TOKEN || !same(req.headers.get('authorization') || '', 'Bearer ' + env.WARLOG_TOKEN)) return json({ error: 'A valid write token is required.' }, 401)
  const body = await req.text()
  if (body.length > 8e6) return json({ error: 'The library is too large.' }, 413)
  let data
  try { data = JSON.parse(body) } catch { return json({ error: 'The body is not valid JSON.' }, 400) }
  const list = cleanPlayers(data)
  try { return json({ v: 1, players: list.length, saved: await writeLibrary(env, list) }) }
  catch (e) { return json({ error: e.message }, 502) }
}

// The sample pool: an uploaded report is parsed here, de-identified here and stored here.
// The route stays closed unless a write token is configured, so strangers cannot fill the pool.
async function pool(req, env) {
  if (!poolConfigured(env)) return json({ error: 'The sample pool is not configured on this host.' }, 503)
  if (req.method !== 'POST') return new Response(null, { status: 405 })
  const expected = env.WARLOG_POOL_TOKEN || env.WARLOG_TOKEN || ''
  if (!expected) return json({ error: 'The sample pool needs WARLOG_POOL_TOKEN or WARLOG_TOKEN on this host.' }, 503)
  if (!same(req.headers.get('authorization') || '', 'Bearer ' + expected)) return json({ error: 'A valid write token is required.' }, 401)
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

export default {async fetch(req,env={}){
 const path=new URL(req.url).pathname
 if(path==='/players')return players(req,env)
 if(path==='/reports')return pool(req,env)
 if(path==='/model')return model(req,env)
 if(req.method!=='GET')return new Response(null,{status:405})
 if(path==='/app.js'||path==='/'||path==='/report'||path==='/analysis'||path==='/squad')return new Response(path==='/app.js'?js:html,{headers:{'content-type':path==='/app.js'?'application/javascript; charset=utf-8':'text/html; charset=utf-8','cache-control':'private,no-store'}})
 // The worker build returns here, so the bundle carries no request to the game CDN at all.
 if(!PROXY)return new Response(null,{status:404})
 const id=path.match(/^\/data\/(\d{19})$/)?.[1]
 if(!id)return new Response(null,{status:404})
 const now=Date.now(); for(const [k,t] of recent)if(now-t>60000)recent.delete(k)
 if(recent.size>=8||recent.has(id))return new Response(null,{status:429})
 recent.set(id,now)
 try{
 const res=await fetch('https://lastwar-fight-report-s3.akamaized.net/report/'+prefix(id)+'/'+id+'.bin',{redirect:'error'})
 if(!res.ok)return Response.json({source:'cdn',status:res.status},{status:res.status,headers:{'cache-control':'no-store'}})
 return new Response(res.body,{headers:{'content-type':'application/octet-stream','cache-control':'private, max-age=3600'}})
 }catch{return new Response(null,{status:502})}
}}
