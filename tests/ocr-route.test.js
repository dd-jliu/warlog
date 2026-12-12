import { describe, it, expect, beforeAll } from 'vitest'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

let worker

beforeAll(async () => {
  worker = (await import(pathToFileURL(resolve('dist/server/index.js')).href)).default
})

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
