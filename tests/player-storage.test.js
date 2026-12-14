import { IDBFactory, IDBObjectStore } from 'fake-indexeddb'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const key = 'warlog.players.v1'
const legacy = new Map()
const list = Array.from({ length: 8 }, (_, id) => ({ id, heroes: [{ effects: [{ id: 5, val: 2 }] }] }))
let storage

beforeEach(async () => {
  vi.resetModules()
  vi.stubGlobal('indexedDB', new IDBFactory())
  vi.stubGlobal('localStorage', {
    getItem: name => legacy.get(name) ?? null,
    removeItem: name => legacy.delete(name)
  })
  legacy.clear()
  storage = await import('../src/player-storage.js')
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('player library IndexedDB storage', () => {
  it('migrates the whole player library and leaves other localStorage keys intact', async () => {
    legacy.set(key, JSON.stringify(list))
    legacy.set('warlog.reports.v1', 'unrelated')
    expect(await storage.readPlayerCache(JSON.parse)).toEqual(list)
    expect(legacy.has(key)).toBe(false)
    expect(legacy.get('warlog.reports.v1')).toBe('unrelated')
    vi.resetModules()
    const reopened = await import('../src/player-storage.js')
    expect(await reopened.readPlayerCache(JSON.parse)).toEqual(list)
  })

  it('preserves the original copy if the migration cannot commit', async () => {
    legacy.set(key, JSON.stringify(list))
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError')
    })
    expect(await storage.readPlayerCache(JSON.parse)).toEqual(list)
    expect(legacy.has(key)).toBe(true)
  })

  it('keeps the previous snapshot when a write fails', async () => {
    expect(await storage.writePlayerCache(list, JSON.parse)).toBe(true)
    const spy = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError')
    })
    expect(await storage.writePlayerCache([], JSON.parse)).toBe(false)
    spy.mockRestore()
    expect(await storage.readPlayerCache(JSON.parse)).toEqual(list)
  })

  it('persists an empty library and does not restore stale legacy data', async () => {
    expect(await storage.writePlayerCache([], JSON.parse)).toBe(true)
    legacy.set(key, JSON.stringify(list))
    vi.resetModules()
    const reopened = await import('../src/player-storage.js')
    expect(await reopened.readPlayerCache(JSON.parse)).toEqual([])
    expect(legacy.has(key)).toBe(false)
  })
})
