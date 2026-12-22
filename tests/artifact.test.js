import { describe, it, expect, beforeAll } from 'vitest'
import { createRequire } from 'node:module'

const loadBuiltWorker = createRequire(import.meta.url)('./helpers/built-worker.cjs')

let worker

beforeAll(async () => {
  const mod = await loadBuiltWorker()
  worker = mod.default
})

describe('worker artifact', () => {
  it('exports a fetch handler', () => {
    expect(typeof worker.fetch).toBe('function')
  })

  it('serves the page on /, /report, /analysis and /squad', async () => {
    for (const path of ['/', '/report', '/analysis', '/squad']) {
      const res = await worker.fetch(new Request('https://warlog.test' + path))
      expect(res.status).toBe(200)
      expect(res.headers.get('content-type')).toContain('text/html')
      expect(await res.text()).toContain('WARLOG')
    }
  })

  it('serves the client bundle on /app.js', async () => {
    const res = await worker.fetch(new Request('https://warlog.test/app.js'))
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('javascript')
    const body = await res.text()
    expect(body.length).toBeGreaterThan(100000)
    expect(body).toContain('globalThis')
  })

  it('rejects non-GET requests', async () => {
    const res = await worker.fetch(new Request('https://warlog.test/', { method: 'POST' }))
    expect(res.status).toBe(405)
  })

  it('returns 404 for unknown paths', async () => {
    const res = await worker.fetch(new Request('https://warlog.test/nope'))
    expect(res.status).toBe(404)
  })
})
