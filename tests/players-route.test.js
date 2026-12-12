import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

let worker
beforeAll(async () => {
  worker = (await import(pathToFileURL(resolve('dist/server/index.js')).href)).default
})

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

  it('answers 405 for other methods', async () => {
    const res = await worker.fetch(new Request('https://warlog.test/players', { method: 'POST' }), env)
    expect(res.status).toBe(405)
  })
})
