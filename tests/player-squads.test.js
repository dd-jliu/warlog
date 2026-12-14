import { afterEach, describe, expect, it, vi } from 'vitest'
import { addSquads, deleteSquad, listSquads } from '../src/player-squads.js'

const env = { SUPABASE_URL: 'https://x.supabase.co/', SUPABASE_SERVICE_KEY: 'test-key', WARLOG_ROW: 'alliance' }
const player = (id = '1447880402030460991', side = 0) => ({
  reportId: id, side, name: 'Test', power: 12, heroes: [1, 2, 3, 4, 5].map(id => ({ id, name: 'Hero' + id }))
})

function stub(replies) {
  const calls = []
  vi.stubGlobal('fetch', async (url, init) => {
    calls.push({ params: new URL(url).searchParams, init })
    return new Response(JSON.stringify(replies.shift()))
  })
  return calls
}
afterEach(() => vi.unstubAllGlobals())

describe('per-squad Postgres API', () => {
  it('inserts exact report sides and leaves duplicate snapshots intact', async () => {
    const calls = stub([{}])
    const old = player(), other = player('1447880402030460992'), defending = player(old.reportId, 1)
    expect(await addSquads(env, [old, other, defending, old])).toBe(3)
    const [{ params, init }] = calls
    expect(init.method).toBe('POST')
    expect(init.headers.apikey).toBe('test-key')
    expect(init.headers.Prefer).toContain('ignore-duplicates')
    expect(params.get('on_conflict')).toBe('library_id,report_id,side')
    expect(JSON.parse(init.body).map(r => [r.library_id, r.report_id, r.side])).toEqual([
      ['alliance', old.reportId, 0], ['alliance', other.reportId, 0], ['alliance', old.reportId, 1]
    ])
  })

  it('reads past the first page without grouping snapshots by lineup', async () => {
    const first = Array.from({ length: 200 }, (_, i) => ({ payload: player(String(i).padStart(19, '0')) }))
    const calls = stub([first, [{ payload: player() }]])
    expect(await listSquads(env)).toHaveLength(201)
    expect(calls.map(c => c.params.get('offset'))).toEqual(['0', '200'])
    expect(calls[0].params.get('library_id')).toBe('eq.alliance')
  })

  it('deletes only the selected report side in its library', async () => {
    const calls = stub([{}])
    const id = player().reportId
    await deleteSquad(env, id, '1')
    expect(calls[0].init.method).toBe('DELETE')
    expect(Object.fromEntries(calls[0].params)).toEqual({ library_id: 'eq.alliance', report_id: 'eq.'+id, side: 'eq.1' })
  })
})
