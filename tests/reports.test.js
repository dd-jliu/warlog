import { describe, it, expect, beforeEach } from 'vitest'
import { loadReports, saveReport, dropReport, toBase64, fromBase64, isReportId } from '../src/reports.js'

const store = new Map()
let full = false
globalThis.localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => { if (full) throw Error('QuotaExceededError'); store.set(k, String(v)) },
  removeItem: k => store.delete(k)
}

const bytes = n => Uint8Array.from({ length: n }, (_, i) => (i * 37) % 256)
const entry = (id, side = 0) => ({ id, side, at: 1, bin: toBase64(bytes(5000)), names: ['A', 'B'] })

beforeEach(() => { store.clear(); full = false })

describe('report store', () => {
  it('accepts only a 19-digit id', () => {
    expect(isReportId('1447880376000610520')).toBe(true)
    expect(isReportId(' 1447880376000610520 ')).toBe(true)
    expect(isReportId('144788037600061052')).toBe(false)
    expect(isReportId('144788037600061052a')).toBe(false)
    expect(isReportId(null)).toBe(false)
  })

  it('round-trips the report bytes', () => {
    const b = bytes(70000)
    expect([...fromBase64(toBase64(b))]).toEqual([...b])
  })

  it('keeps the newest first and replaces the same report', () => {
    saveReport(entry('1447880376000610520'))
    saveReport(entry('1447880376000610445', 1))
    saveReport({ ...entry('1447880376000610520'), side: 1 })
    const list = loadReports()
    expect(list.map(e => e.id)).toEqual(['1447880376000610520', '1447880376000610445'])
    expect(list[0].side).toBe(1)
    expect(list[1].side).toBe(1)
  })

  it('ignores a broken store and entries that are not reports', () => {
    expect(loadReports()).toEqual([])
    store.set('warlog.reports.v1', 'not json')
    expect(loadReports()).toEqual([])
    store.set('warlog.reports.v1', JSON.stringify({ v: 1, reports: [{ id: '1', bin: 'x' }, { id: '1447880376000610520' }, entry('1447880376000610520'), entry('1447880376000610520')] }))
    expect(loadReports().map(e => e.id)).toEqual(['1447880376000610520'])
  })

  it('drops one report and leaves the rest', () => {
    saveReport(entry('1447880376000610520'))
    saveReport(entry('1447880376000610445'))
    expect(dropReport('1447880376000610520')).toBe(true)
    expect(loadReports().map(e => e.id)).toEqual(['1447880376000610445'])
  })

  it('reports a full browser storage instead of throwing', () => {
    full = true
    expect(saveReport(entry('1447880376000610520'))).toBe(false)
  })
})
