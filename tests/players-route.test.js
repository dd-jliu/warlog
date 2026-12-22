import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'
import { createRequire } from 'node:module'
import { gunzipSync } from 'node:zlib'
import { backup } from '../src/backup.js'

const loadBuiltWorker = createRequire(import.meta.url)('./helpers/built-worker.cjs')

let fresh, worker
beforeAll(async () => {
  fresh = (await loadBuiltWorker()).createWorker
})
beforeEach(() => { worker = fresh() })

const env = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_KEY: 'anon-key' }
const player = { v: 1, reportId: '1447880402030460991', side: 0, name: 'J3ndou', power: 57810000, heroes: [1, 2, 3, 4, 5].map(id => ({ id, name: 'H' + id })) }

const stub = (reply, status = 200) => {
  const calls = []
  vi.stubGlobal('fetch', async (url, init = {}) => {
    calls.push({ url: String(url), init })
    return new Response(JSON.stringify(reply), { status, headers: { 'content-type': 'application/json' } })
  })
  return calls
}
afterEach(() => vi.unstubAllGlobals())

const put = (body, token) => new Request('https://warlog.test/players', {
  method: 'PUT',
  headers: token ? { authorization: 'Bearer ' + token, 'content-type': 'application/json' } : { 'content-type': 'application/json' },
  body: JSON.stringify(body)
})

describe('player library route', () => {
  it('answers 503 until the host is configured', async () => {
    const res = await worker.fetch(new Request('https://warlog.test/players'))
    expect(res.status).toBe(503)
  })

  it('serves the library without a token', async () => {
    stub([{ blob: JSON.stringify({ v: 1, players: [player] }) }])
    const res = await worker.fetch(new Request('https://warlog.test/players'), env)
    expect(res.status).toBe(200)
    expect((await res.json()).players).toHaveLength(1)
  })

  it('stores the library without any credential', async () => {
    const calls = stub([])
    const res = await worker.fetch(put({ players: [player] }), env)
    expect(res.status).toBe(200)
    expect(calls[0].init.method).toBe('POST')
    expect(JSON.parse(calls[0].init.body)[0].id).toBe('default')
    // The worker talks to PostgREST with its own key; the browser sent no authorization header.
    expect(calls[0].init.headers.Authorization).toBe('Bearer anon-key')
  })

  it('answers 400 for a body that is not JSON', async () => {
    stub([])
    const res = await worker.fetch(new Request('https://warlog.test/players', { method: 'PUT', body: 'not json' }), env)
    expect(res.status).toBe(400)
  })

  it('imports only the selected side of a BIN into the shared squad library', async () => {
    const id = '1447880376000610520'
    const created_at = '2026-12-10T10:00:00Z'
    let inserted
    vi.stubGlobal('fetch', async (url, init = {}) => {
      if (init.method === 'POST') {
        inserted = JSON.parse(init.body)[0]
        return new Response(null, { status: 201 })
      }
      return Response.json([{ payload: inserted.payload, created_at }])
    })
    const response = await worker.fetch(new Request('https://warlog.test/players?side=1', {
      method: 'POST',
      headers: { 'content-type': 'application/octet-stream' },
      body: gunzipSync(Buffer.from(backup[id], 'base64'))
    }), { ...env, WARLOG_PLAYERS_MODE: 'rows', SUPABASE_SERVICE_KEY: 'service-key' })
    expect(response.status).toBe(200)
    expect(inserted.report_id).toBe(id)
    expect(inserted.side).toBe(1)
    const result = await response.json()
    expect(result.saved).toBe(1)
    expect(result.players[0].droneUnit.skills.length).toBeGreaterThan(0)
  })

  it('answers 405 for other methods', async () => {
    const res = await worker.fetch(new Request('https://warlog.test/players', { method: 'POST' }), env)
    expect(res.status).toBe(405)
  })
})
