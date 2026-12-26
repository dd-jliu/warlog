import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import { createRequire } from 'node:module'
import { gunzipSync } from 'node:zlib'
import { backup } from '../src/backup.js'
import { prefix } from '../src/prefix.js'

const loadBuiltWorker = createRequire(import.meta.url)('./helpers/built-worker.cjs')

const ids = Object.keys(backup)
const bin = id => new Uint8Array(gunzipSync(Buffer.from(backup[id], 'base64')))
const cdn = id => 'https://lastwar-fight-report-s3.akamaized.net/report/' + prefix(id) + '/' + id + '.bin'
const get = path => new Request('https://warlog.test' + path)

const PAUSED_BODY = { source: 'paused', paused: true, retryIn: 0, reason: 'switched off by the host' }
const PAUSED_STATUS = { v: 1, paused: true, blockedUntil: 0, retryIn: 0, trips: 0, reason: 'switched off by the host' }

let mod, createWorker
beforeAll(async () => {
  mod = await loadBuiltWorker()
  createWorker = mod.createWorker
})

const stub = handler => {
  const calls = []
  vi.stubGlobal('fetch', async (url, init = {}) => {
    const u = String(url)
    calls.push(u)
    return handler(u, init)
  })
  return calls
}
afterEach(() => vi.unstubAllGlobals())

describe('the public /data auto-fetch route is switched off', () => {
  it('ships with the single module-level switch off', () => {
    expect(mod.REPORT_FETCH_ENABLED).toBe(false)
  })

  it('answers /data/<id> with the paused contract and makes zero upstream requests', async () => {
    const calls = stub(() => new Response('nope', { status: 500 }))
    for (const env of [{}, { WARLOG_FETCH: 'on' }, { WARLOG_FETCH: 'true' }, { WARLOG_FETCH: 'off' }]) {
      const res = await mod.default.fetch(get('/data/' + ids[0]), env)
      expect(res.status).toBe(503)
      expect(res.headers.get('cache-control')).toBe('no-store')
      expect(await res.json()).toEqual(PAUSED_BODY)
    }
    expect(calls).toEqual([])
  })

  it('stays off for a fresh worker even when host variables look enabling', async () => {
    const calls = stub(() => new Response('nope', { status: 500 }))
    const worker = createWorker()
    for (const env of [{}, { WARLOG_FETCH: 'on' }, { WARLOG_FETCH: '1' }, { WARLOG_FETCH: 'yes' }]) {
      const res = await worker.fetch(get('/data/' + ids[1]), env)
      expect(res.status).toBe(503)
      expect(await res.json()).toEqual(PAUSED_BODY)
    }
    expect(calls).toEqual([])
  })

  it('reports paused on /data/status and touches neither the CDN nor the pause store', async () => {
    const calls = stub(() => new Response('nope', { status: 500 }))
    for (const env of [{}, { WARLOG_FETCH: 'on' }, { WARLOG_FETCH: 'off' }]) {
      const res = await createWorker().fetch(get('/data/status'), env)
      expect(res.status).toBe(200)
      expect(res.headers.get('cache-control')).toBe('no-store')
      expect(await res.json()).toEqual(PAUSED_STATUS)
    }
    expect(calls).toEqual([])
  })

  it('keeps the 404 for an id that is not 19 digits while off', async () => {
    const calls = stub(() => new Response('nope', { status: 500 }))
    const res = await createWorker().fetch(get('/data/123'))
    expect(res.status).toBe(404)
    expect(calls).toEqual([])
  })

  it('keeps the existing success path when the switch is explicitly on', async () => {
    const id = ids[3]
    const calls = stub(u => (u === cdn(id) ? new Response(bin(id)) : new Response('nope', { status: 500 })))
    const worker = createWorker({ fetch: true })
    const status = await worker.fetch(get('/data/status'))
    expect(status.status).toBe(200)
    expect(await status.json()).toMatchObject({ v: 1, paused: false })
    const res = await worker.fetch(get('/data/' + id))
    expect(res.status).toBe(200)
    expect(res.headers.get('x-warlog-source')).toBe('cdn')
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(bin(id))
    expect(calls).toEqual([cdn(id)])
  })

  it('keeps the fixed diagnostic 502 contract when the switch is explicitly on', async () => {
    stub(() => { throw Object.assign(new Error('dial failed'), { code: 'ETIMEDOUT' }) })
    const res = await createWorker({ fetch: true }).fetch(get('/data/' + ids[0]))
    expect(res.status).toBe(502)
    expect(await res.json()).toEqual({ source: 'network', code: 'UPSTREAM_TIMEOUT', error: 'upstream timeout' })
  })

  it('still honours the host off value when the switch is explicitly on', async () => {
    const calls = stub(() => new Response('nope', { status: 500 }))
    const res = await createWorker({ fetch: true }).fetch(get('/data/' + ids[5]), { WARLOG_FETCH: 'off' })
    expect(res.status).toBe(503)
    expect(await res.json()).toEqual(PAUSED_BODY)
    expect((await (await createWorker({ fetch: true }).fetch(get('/data/status'), { WARLOG_FETCH: 'off' })).json()).paused).toBe(true)
    expect(calls).toEqual([])
  })

  it('keeps the in-memory cache ahead of the pause check', async () => {
    const id = ids[4]
    const calls = stub(u => (u === cdn(id) ? new Response(bin(id)) : new Response('nope', { status: 500 })))
    const worker = createWorker({ fetch: true })
    const first = await worker.fetch(get('/data/' + id))
    expect(first.status).toBe(200)
    const cached = await worker.fetch(get('/data/' + id), { WARLOG_FETCH: 'off' })
    expect(cached.status).toBe(200)
    expect(cached.headers.get('x-warlog-source')).toBe('cache')
    expect(new Uint8Array(await cached.arrayBuffer())).toEqual(bin(id))
    expect(calls).toEqual([cdn(id)])
  })
})
