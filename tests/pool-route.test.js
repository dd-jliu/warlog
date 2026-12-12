import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { backup } from '../src/backup.js'

let worker
beforeAll(async () => {
  worker = (await import(pathToFileURL(resolve('dist/server/index.js')).href)).default
})

const env = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_KEY: 'anon-key' }
const firstId = Object.keys(backup)[0]
const bin = () => new Uint8Array(gunzipSync(Buffer.from(backup[firstId], 'base64')))
const post = body => new Request('https://warlog.test/reports', { method: 'POST', body })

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
    expect((await worker.fetch(post(bin()))).status).toBe(503)
    expect((await worker.fetch(new Request('https://warlog.test/model'))).status).toBe(503)
  })

  it('stores an uploaded report without its identity fields', async () => {
    const calls = stub([])
    const res = await worker.fetch(post(bin()), env)
    expect(res.status).toBe(200)
    expect((await res.json()).id).toBe(firstId)
    expect(calls[0].url).toContain('/rest/v1/reports')
    // Insert only: an upsert would need an UPDATE policy the anon role does not have.
    expect(calls[0].init.headers.Prefer).toContain('ignore-duplicates')
    const stored = JSON.parse(JSON.parse(calls[0].init.body)[0].payload)
    expect(stored.sides[0].name).toBeUndefined()
    expect(stored.sides[0].server).toBeUndefined()
    expect(stored.actions.length).toBeGreaterThan(0)
    expect(stored.sides[0].heroes).toHaveLength(5)
  })

  it('refuses a body that is not a report', async () => {
    stub([])
    expect((await worker.fetch(post(new Uint8Array([1, 2, 3])), env)).status).toBe(400)
  })

  it('answers 405 for a GET on /reports', async () => {
    stub([])
    expect((await worker.fetch(new Request('https://warlog.test/reports'), env)).status).toBe(405)
  })

  it('serves the active model', async () => {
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
