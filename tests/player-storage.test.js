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

  it('refreshes legacy keys in IndexedDB snapshots without losing rows or sync metadata', async () => {
    const { loadPlayers, parsePlayers, savePlayers, playerKey } = await import('../src/players.js')
    const old = {
      reportId: '1447880402030460991', side: 0, name: 'J3ndou', server: 1664, power: 57710000,
      heroes: ['Adam', 'Swift', 'McGregor', 'Lucius', 'Tesla'].map((name, i) => ({ id: i + 1, name })),
      gorilla: { id: 100 }, key: 'j3ndou_ASMLT_57.71', cloudSnapshot: true
    }
    const without = { ...old, side: 1, gorilla: null }
    await storage.writePlayerCache([old, without], parsePlayers)
    const oldDb = indexedDB.open('warlog.players')
    const loaded = await loadPlayers()
    expect(loaded).toEqual([{ ...old, key: playerKey(old) }, { ...without, key: playerKey(without) }])
    expect(loaded[0].key).not.toBe(loaded[1].key)
    expect(await storage.readPlayerCache(parsePlayers)).toEqual([old, without])
    expect(await savePlayers(loaded)).toBe(true)
    expect(await storage.readPlayerCache(parsePlayers)).toEqual(loaded)
    expect(oldDb.result.version).toBe(1)
    oldDb.result.close()
  })

  it('retains explicit and fallback-only report HP in the same version-1 cache', async () => {
    const { loadPlayers, parsePlayers, savePlayers } = await import('../src/players.js')
    const data = {
      reportId: '1111111111111111111', side: 0, name: 'Synthetic',
      heroes: [1, 2, 3, 4, 5].map(id => ({ id, name: 'H' + id, hp: 100 }))
    }
    data.heroes[0].reportHp = { opening: '100', max: '100' }
    data.heroes[1].reportHp = { max: '100' }
    const players = parsePlayers(JSON.stringify({ v: 1, players: [data] }))
    expect(await savePlayers(players)).toBe(true)
    expect(await loadPlayers()).toEqual(players)
    const db = indexedDB.open('warlog.players')
    await new Promise((resolve, reject) => { db.onsuccess = resolve; db.onerror = reject })
    expect(db.result.version).toBe(1)
    db.result.close()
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
