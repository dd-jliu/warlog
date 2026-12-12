import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { backup } from '../src/backup.js'
import { isPvP, saveReport, readReports } from '../src/pool.js'

let worker
beforeAll(async () => {
  worker = (await import(pathToFileURL(resolve('dist/server/index.js')).href)).default
})

// A configured pool without any write token: the route must stay closed.
const open = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_KEY: 'anon-key' }
const env = { ...open, WARLOG_TOKEN: 'write-token' }
const firstId = Object.keys(backup)[0]
const bin = () => new Uint8Array(gunzipSync(Buffer.from(backup[firstId], 'base64')))
const post = (body, auth) => new Request('https://warlog.test/reports', {
  method: 'POST',
  body,
  headers: auth === undefined ? {} : { authorization: auth }
})

// Stands in for PostgREST and records what the worker asked for.
const stub = (reply, status = 200) => {
  const calls = []
  vi.stubGlobal('fetch', async (url, init = {}) => {
    calls.push({ url: String(url), init })
    return new Response(JSON.stringify(reply), { status, headers: { 'content-type': 'application/json' } })
  })
  return calls
}
afterEach(() => vi.unstubAllGlobals())

describe('sample pool route', () => {
  it('answers 503 until the host is configured', async () => {
    expect((await worker.fetch(post(bin(), 'Bearer write-token'))).status).toBe(503)
    expect((await worker.fetch(new Request('https://warlog.test/model'))).status).toBe(503)
  })

  it('answers 503 while no write token is set on the host', async () => {
    const calls = stub([])
    const res = await worker.fetch(post(bin(), 'Bearer anything'), open)
    expect(res.status).toBe(503)
    expect((await res.json()).error).toContain('WARLOG_POOL_TOKEN')
    // Nothing may reach the database without a token to check.
    expect(calls).toHaveLength(0)
  })

  it('answers 401 without the write token', async () => {
    const calls = stub([])
    expect((await worker.fetch(post(bin()), env)).status).toBe(401)
    expect((await worker.fetch(post(bin(), 'Bearer wrong-token'), env)).status).toBe(401)
    expect((await worker.fetch(post(bin(), 'write-token'), env)).status).toBe(401)
    expect(calls).toHaveLength(0)
  })

  it('takes WARLOG_POOL_TOKEN over WARLOG_TOKEN', async () => {
    stub([])
    const both = { ...env, WARLOG_POOL_TOKEN: 'pool-token' }
    expect((await worker.fetch(post(bin(), 'Bearer write-token'), both)).status).toBe(401)
    expect((await worker.fetch(post(bin(), 'Bearer pool-token'), both)).status).toBe(200)
  })

  it('stores an uploaded report without its identity fields', async () => {
    const calls = stub([])
    const res = await worker.fetch(post(bin(), 'Bearer write-token'), env)
    expect(res.status).toBe(200)
    expect((await res.json()).id).toBe(firstId)
    expect(calls[0].url).toContain('/rest/v1/reports')
    // Insert only: an upsert would need an UPDATE policy the anon role does not have.
    expect(calls[0].init.headers.Prefer).toContain('ignore-duplicates')
    expect(calls[0].init.headers.apikey).toBe('anon-key')
    const stored = JSON.parse(JSON.parse(calls[0].init.body)[0].payload)
    expect(stored.sides[0].name).toBeUndefined()
    expect(stored.sides[0].server).toBeUndefined()
    expect(stored.actions.length).toBeGreaterThan(0)
    expect(stored.sides[0].heroes).toHaveLength(5)
    // No identity field may survive anywhere in the stored copy.
    const keys = new Set()
    const walk = o => { if (o && typeof o === 'object') for (const k of Object.keys(o)) { keys.add(k); walk(o[k]) } }
    walk(stored)
    for (const k of ['uid', 'allianceInfo', 'srcServerId', 'pointId']) expect(keys.has(k)).toBe(false)
  })

  it('writes with the service key when the host has one', async () => {
    const calls = stub([])
    const res = await worker.fetch(post(bin(), 'Bearer write-token'), { ...env, SUPABASE_SERVICE_KEY: 'service-key' })
    expect(res.status).toBe(200)
    expect(calls[0].init.headers.apikey).toBe('service-key')
    expect(calls[0].init.headers.Authorization).toBe('Bearer service-key')
  })

  it('refuses a body that is not a report', async () => {
    stub([])
    expect((await worker.fetch(post(new Uint8Array([1, 2, 3]), 'Bearer write-token'), env)).status).toBe(400)
  })

  it('answers 405 for a GET on /reports', async () => {
    stub([])
    expect((await worker.fetch(new Request('https://warlog.test/reports'), env)).status).toBe(405)
  })

  it('serves the active model without a token', async () => {
    stub([{ id: 'fit-1', payload: JSON.stringify({ id: 'fit-1', critRate: 0.3 }), metrics: '{}' }])
    const res = await worker.fetch(new Request('https://warlog.test/model'), env)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.id).toBe('fit-1')
    expect(body.model.critRate).toBe(0.3)
  })

  it('serves no model when none is active', async () => {
    stub([])
    expect((await (await worker.fetch(new Request('https://warlog.test/model'), env)).json()).model).toBe(null)
  })
})

describe('player-versus-player rule', () => {
  const player = { monster: 0, npc: false }
  const report = (a, b) => ({ id: 'x', sides: [a, b] })

  it('recognises a report of two players', () => {
    expect(isPvP(report(player, player))).toBe(true)
    expect(isPvP(report(player, { monster: 1001, npc: false }))).toBe(false)
    expect(isPvP(report(player, { monster: 0, npc: true }))).toBe(false)
    expect(isPvP({ id: 'x' })).toBe(false)
  })

  it('writes nothing for a report against a monster', async () => {
    const calls = stub([])
    expect(await saveReport(env, report(player, { monster: 1001, npc: false }))).toBe(null)
    expect(calls).toHaveLength(0)
  })

  it('drops stored rows that are not player versus player', async () => {
    stub([
      { payload: JSON.stringify(report(player, player)) },
      { payload: JSON.stringify(report(player, { monster: 1001, npc: false })) },
      { payload: 'not json' }
    ])
    const rows = await readReports(env)
    expect(rows).toHaveLength(1)
    expect(rows[0].id).toBe('x')
  })
})
