import { describe, it, expect, beforeAll, beforeEach } from 'vitest'
import { createRequire } from 'node:module'

const loadBuiltWorker = createRequire(import.meta.url)('./helpers/built-worker.cjs')

let fresh, worker

beforeAll(async () => {
  fresh = (await loadBuiltWorker()).createWorker
})
beforeEach(() => { worker = fresh() })

describe('ocr assets', () => {
  it('serves the worker script', async () => {
    const res = await worker.fetch(new Request('https://warlog.test/ocr/worker.min.js'))
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('javascript')
  })

  it('serves the engine core and the English model', async () => {
    const core = await worker.fetch(new Request('https://warlog.test/ocr/tesseract-core-simd-lstm.wasm.js'))
    expect(core.status).toBe(200)
    expect((await core.arrayBuffer()).byteLength).toBeGreaterThan(3e6)
    const model = await worker.fetch(new Request('https://warlog.test/ocr/eng.traineddata.gz'))
    expect(model.status).toBe(200)
    const bytes = new Uint8Array(await model.arrayBuffer())
    expect(bytes[0]).toBe(31)
    expect(bytes[1]).toBe(139)
  })

  it('returns 404 for an unknown asset', async () => {
    const res = await worker.fetch(new Request('https://warlog.test/ocr/nope.js'))
    expect(res.status).toBe(404)
  })
})
