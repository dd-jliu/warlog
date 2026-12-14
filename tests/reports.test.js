import { IDBFactory, IDBObjectStore } from 'fake-indexeddb'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const legacyKey = 'warlog.reports.v1'
const store = new Map()
const entry = (n, side = 0) => ({ id: String(n).padStart(19, '0'), side, at: n, bin: btoa('report '+n), names: ['A', 'B'] })
let reports

beforeEach(async () => {
  vi.resetModules()
  vi.stubGlobal('indexedDB', new IDBFactory())
  vi.stubGlobal('localStorage', {
    getItem: key => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
    removeItem: key => store.delete(key)
  })
  store.clear()
  reports = await import('../src/reports.js')
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('report store', () => {
  it('accepts only a 19-digit id and round-trips large payloads', () => {
    expect(reports.isReportId(entry(1).id)).toBe(true)
    expect(reports.isReportId('123')).toBe(false)
    expect(reports.isReportId(null)).toBe(false)
    const bytes = Uint8Array.from({ length: 70000 }, (_, i) => (i * 37) % 256)
    expect(reports.fromBase64(reports.toBase64(bytes))).toEqual(bytes)
  })

  it('keeps only the latest five reports when writes overlap', async () => {
    expect(await Promise.all([1, 2, 3, 4, 5, 6].map(n => reports.saveReport(entry(n))))).not.toContain(false)
    expect((await reports.loadReports()).map(e => e.id)).toEqual([6, 5, 4, 3, 2].map(n => entry(n).id))
    expect(await reports.loadReportBin(entry(1).id)).toBeUndefined()
    expect(await reports.loadReportBin(entry(6).id)).toBe(entry(6).bin)
  })

  it('touches an existing report and lists metadata without loading its BIN', async () => {
    await reports.saveReport(entry(1))
    await reports.saveReport(entry(2))
    await reports.saveReport({ ...entry(1, 1), bin: btoa('replacement') })
    const rows = await reports.loadReports()
    expect(rows.map(e => e.id)).toEqual([entry(1).id, entry(2).id])
    expect(rows[0]).toMatchObject({ side: 1, names: ['A', 'B'] })
    expect(rows[0]).not.toHaveProperty('bin')
    expect(await reports.loadReportBin(entry(1).id)).toBe(btoa('replacement'))
  })

  it('migrates only five valid distinct entries and preserves the player store', async () => {
    localStorage.setItem(legacyKey, JSON.stringify({ reports: [
      ...[7, 6, 5, 4, 3, 2, 1].map(n => entry(n)), entry(7), { id: 'bad' }
    ] }))
    localStorage.setItem('players', 'unchanged')
    expect((await reports.loadReports()).map(e => e.id)).toEqual([7, 6, 5, 4, 3].map(n => entry(n).id))
    expect(await reports.loadReportBin(entry(7).id)).toBe(entry(7).bin)
    expect(localStorage.getItem(legacyKey)).toBeNull()
    expect(localStorage.getItem('players')).toBe('unchanged')
    vi.resetModules()
    const reopened = await import('../src/reports.js')
    expect(await reopened.loadReportBin(entry(5).id)).toBe(entry(5).bin)
  })

  it('preserves the five existing reports after a quota failure during put', async () => {
    for (let n = 1; n <= 5; n++) await reports.saveReport(entry(n))
    const put = IDBObjectStore.prototype.put
    const spy = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (...args) {
      if (this.name === 'bins') throw new DOMException('Full', 'QuotaExceededError')
      return put.apply(this, args)
    })
    expect(await reports.saveReport(entry(6))).toBe(false)
    spy.mockRestore()
    expect((await reports.loadReports()).map(e => e.id)).toEqual([5, 4, 3, 2, 1].map(n => entry(n).id))
    expect(await reports.loadReportBin(entry(1).id)).toBe(entry(1).bin)
    expect(await reports.loadReportBin(entry(6).id)).toBeUndefined()
  })

  it('retains the legacy data when IndexedDB is unavailable', async () => {
    localStorage.setItem(legacyKey, JSON.stringify({ reports: [entry(1)] }))
    vi.stubGlobal('indexedDB', undefined)
    expect(await reports.saveReport(entry(2))).toBe(false)
    expect(await reports.loadReportBin(entry(1).id)).toBe(entry(1).bin)
    expect(localStorage.getItem(legacyKey)).not.toBeNull()
  })

  it('deletes metadata and BIN for one report', async () => {
    await reports.saveReport(entry(1))
    await reports.saveReport(entry(2))
    expect(await reports.dropReport(entry(1).id)).toBe(true)
    expect((await reports.loadReports()).map(e => e.id)).toEqual([entry(2).id])
    expect(await reports.loadReportBin(entry(1).id)).toBeUndefined()
  })
})
