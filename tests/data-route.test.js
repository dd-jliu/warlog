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

// Load the built Worker once; create genuinely independent route state for each test.
let fresh
beforeAll(async () => {
  const { createWorker } = await loadBuiltWorker()
  // The public route is switched off by default; these route tests enable the switch
  // explicitly so every existing fetch, pause, limit and CDN assertion stays intact.
  fresh = () => createWorker({ fetch: true })
})

// Stands in for the game CDN and for Postgres, and records every URL that was asked for.
const stub = handler => {
  const calls = []
  vi.stubGlobal('fetch', async (url, init = {}) => {
    const u = String(url)
    calls.push(u)
    return handler(u, init)
  })
  return calls
}
const isCdn = u => u.startsWith('https://lastwar-fight-report-s3')
afterEach(() => vi.unstubAllGlobals())

describe.sequential('report fetch route', () => {
  it('reports that fetching is open', async () => {
    const calls = stub(() => new Response('nope', { status: 500 }))
    const res = await fresh().fetch(get('/data/status'))
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ v: 1, paused: false })
    expect(calls).toEqual([])
  })

  it('downloads a report and answers the second request from memory', async () => {
    const id = ids[0]
    const calls = stub(u => (u === cdn(id) ? new Response(bin(id)) : new Response('nope', { status: 500 })))
    const worker = fresh()
    const first = await worker.fetch(get('/data/' + id))
    expect(first.status).toBe(200)
    expect(first.headers.get('x-warlog-source')).toBe('cdn')
    expect(new Uint8Array(await first.arrayBuffer())).toEqual(bin(id))
    const second = await worker.fetch(get('/data/' + id))
    expect(second.headers.get('x-warlog-source')).toBe('cache')
    expect(calls).toEqual([cdn(id)])
  })

  it('refuses an id that is not 19 digits', async () => {
    const calls = stub(() => new Response('nope', { status: 500 }))
    const res = await fresh().fetch(get('/data/123'))
    expect(res.status).toBe(404)
    expect(calls).toEqual([])
  })

  it('answers 422 when the bytes are not a report', async () => {
    const id = ids[1]
    stub(u => (u === cdn(id) ? new Response(new Uint8Array([1, 2, 3])) : new Response('nope', { status: 500 })))
    const res = await fresh().fetch(get('/data/' + id))
    expect(res.status).toBe(422)
    expect((await res.json()).source).toBe('parse')
  })

  it('passes the CDN status on when the report is missing', async () => {
    const id = ids[2]
    stub(u => (u === cdn(id) ? new Response('missing', { status: 404 }) : new Response('nope', { status: 500 })))
    const res = await fresh().fetch(get('/data/' + id))
    expect(res.status).toBe(404)
    expect(await res.json()).toMatchObject({ source: 'cdn', status: 404 })
  })

  it('pauses every browser after one throttled answer', async () => {
    const worker = fresh()
    const first = ids[3], second = ids[4]
    const calls = stub(u => (u === cdn(first) ? new Response('slow down', { status: 429 }) : new Response('nope', { status: 500 })))
    const tripped = await worker.fetch(get('/data/' + first))
    expect(tripped.status).toBe(503)
    expect(await tripped.json()).toMatchObject({ source: 'cdn', status: 429, paused: true })
    expect(calls).toEqual([cdn(first)])
    // The next user must not reach the CDN at all.
    const next = await worker.fetch(get('/data/' + second))
    expect(next.status).toBe(503)
    expect(await next.json()).toMatchObject({ source: 'paused', paused: true })
    expect(calls).toEqual([cdn(first)])
    expect((await (await worker.fetch(get('/data/status'))).json()).paused).toBe(true)
  })

  it('keeps its own budget without pausing anyone', async () => {
    const worker = fresh()
    const many = [...ids, '1'.repeat(19), '2'.repeat(19), '3'.repeat(19)].slice(0, 9)
    stub(u => (isCdn(u) ? new Response(bin(ids[0])) : new Response('nope', { status: 500 })))
    let last
    for (const id of many) last = await worker.fetch(get('/data/' + id))
    expect(last.status).toBe(429)
    expect(await last.json()).toMatchObject({ source: 'limit' })
    expect((await (await worker.fetch(get('/data/status'))).json()).paused).toBe(false)
  })

  it('serves nothing when the host switched fetching off', async () => {
    const worker = fresh()
    const calls = stub(() => new Response('nope', { status: 500 }))
    const res = await worker.fetch(get('/data/' + ids[5]), { WARLOG_FETCH: 'off' })
    expect(res.status).toBe(503)
    expect(await res.json()).toMatchObject({ source: 'paused' })
    expect((await (await worker.fetch(get('/data/status'), { WARLOG_FETCH: 'off' })).json()).paused).toBe(true)
    expect(calls).toEqual([])
  })

  it('writes the pause to Cloudflare KV and reads it back in another isolate', async () => {
    const store = new Map()
    const kv = {
      get: async key => (store.has(key) ? JSON.parse(store.get(key)) : null),
      put: async (key, value, options) => { store.set(key, value); expect(options.expirationTtl).toBeGreaterThan(60) }
    }
    const calls = stub(u => (isCdn(u) ? new Response('slow down', { status: 429 }) : new Response('nope', { status: 500 })))
    const tripped = await fresh().fetch(get('/data/' + ids[0]), { WARLOG_KV: kv })
    expect(tripped.status).toBe(503)
    expect(await tripped.json()).toMatchObject({ source: 'cdn', paused: true })
    expect(store.size).toBe(1)
    const before = calls.length
    const next = await fresh().fetch(get('/data/' + ids[1]), { WARLOG_KV: kv })
    expect(next.status).toBe(503)
    expect(await next.json()).toMatchObject({ source: 'paused' })
    expect(calls.length).toBe(before)
  })

  it('keeps a pause local when independent isolates do not share a binding', async () => {
    const [first, second] = ids
    const calls = stub(u => (u === cdn(first)
      ? new Response('slow down', { status: 429 })
      : new Response(bin(second))))
    const tripped = fresh(), unaffected = fresh()
    const firstResponse = await tripped.fetch(get('/data/' + first))
    expect(await firstResponse.json()).toMatchObject({ source: 'cdn', paused: true })
    expect((await (await tripped.fetch(get('/data/status'))).json()).paused).toBe(true)
    expect((await (await unaffected.fetch(get('/data/status'))).json()).paused).toBe(false)
    const secondResponse = await unaffected.fetch(get('/data/' + second))
    expect(secondResponse.status).toBe(200)
    expect(secondResponse.headers.get('x-warlog-source')).toBe('cdn')
    expect(calls).toEqual([cdn(first), cdn(second)])
  })

  it('takes the pause from the shared row in Postgres', async () => {
    const blockedUntil = Date.now() + 3600e3
    const calls = stub(u => (u.includes('/rest/v1/libraries')
      ? new Response(JSON.stringify([{ blob: JSON.stringify({ v: 1, blockedUntil, trips: 1, reason: 'the game CDN answered 429' }) }]), { headers: { 'content-type': 'application/json' } })
      : new Response('nope', { status: 500 })))
    const env = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_KEY: 'anon-key' }
    const res = await fresh().fetch(get('/data/' + ids[0]), env)
    expect(res.status).toBe(503)
    expect(await res.json()).toMatchObject({ source: 'paused' })
    expect(calls.some(u => u.includes('id=eq.fetch-guard'))).toBe(true)
    expect(calls.some(isCdn)).toBe(false)
  })
})