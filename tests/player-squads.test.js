import { afterEach, describe, expect, it, vi } from 'vitest'
import { addSquads, deleteSquad, importSquads, listSquads } from '../src/player-squads.js'
import { isFullSquad, playerKey } from '../src/players.js'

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

  it('reads legacy payload keys using Gorilla presence without changing Postgres row identity', async () => {
    const saved = { ...player(), server: 1664, gorilla: { id: 100 }, key: 'test_HHHHH_0.00' }
    const calls = stub([[{ payload: saved }, { payload: { ...saved, side: 1, gorilla: null } }], {}])
    const rows = await listSquads(env)
    expect(rows.map(p => p.key)).toEqual([playerKey(saved), playerKey({ ...saved, gorilla: null })])
    expect(new Set(rows.map(p => p.key)).size).toBe(2)
    expect(rows.map(p => [p.reportId, p.side])).toEqual([[saved.reportId, 0], [saved.reportId, 1]])
    expect(calls[0].init.method).toBeUndefined()
    await addSquads(env, [saved])
    expect(calls[1].params.get('on_conflict')).toBe('library_id,report_id,side')
    expect(JSON.parse(calls[1].init.body)[0].payload.key).toBe(playerKey(saved))
  })

  it('repairs only the selected legacy side and preserves known fields', async () => {
    const original = {
      ...player(), battleTime: '1796983200',
      gorilla: { id: 100, hp: 1000, effects: [], soldiers: 90 },
      droneUnit: { id: 101, skills: [{ skillId: 700105 }] }
    }
    original.heroes[0].soldiers = 240
    const saved = player()
    saved.name = 'Saved name'
    saved.heroes.reverse()
    saved.heroes[0].gear = [{ equipId: 420100 }]
    saved.gorilla = { id: 100, hp: '1000', soldiers: 81 }
    const created_at = '2026-12-10T10:00:00Z'
    const calls = []
    vi.stubGlobal('fetch', async (url, init) => {
      calls.push({ params: new URL(url).searchParams, init })
      if (init.method === 'POST') return new Response(null, { status: 201 })
      if (init.method === 'PATCH') return Response.json([{ payload: JSON.parse(init.body).payload, created_at }])
      return Response.json([{ payload: saved, created_at }])
    })

    const [result] = await importSquads(env, [original])
    expect(result.gorilla).toEqual({ id: 100, hp: 1000, effects: [], soldiers: 81 })
    expect(result.droneUnit).toEqual(original.droneUnit)
    expect(result.battleTime).toBe(original.battleTime)
    expect(result.importedAt).toBe(created_at)
    expect(result.name).toBe(saved.name)
    expect(result.heroes.map(hero => hero.id)).toEqual([5, 4, 3, 2, 1])
    expect(result.heroes[0].gear).toEqual(saved.heroes[0].gear)
    expect(result.heroes[4].soldiers).toBe(240)
    expect(result._repairRevision).toBeUndefined()
    const { params } = calls[2]
    expect(params.get('report_id')).toBe('eq.' + original.reportId)
    expect(params.get('side')).toBe('eq.0')
    expect(params.get('library_id')).toBe('eq.alliance')
    expect(params.get('created_at')).toBe('eq.' + created_at)
    expect(params.get('payload->>_repairRevision')).toBe('is.null')
  })

  it('keeps the result of a concurrent repair when its conditional update loses', async () => {
    const old = { ...player(), gorilla: { id: 100, hp: '1000' } }
    const original = { ...player(), gorilla: { id: 100, hp: 1000, soldiers: 90 } }
    const repaired = { ...original, _repairRevision: 'other-writer' }
    const created_at = '2026-12-10T10:00:00Z'
    const calls = stub([{}, [{ payload: old, created_at }], [], [{ payload: repaired, created_at }]])
    const [result] = await importSquads(env, [original])
    expect(result.gorilla).toEqual(original.gorilla)
    expect(calls.map(c => c.init.method ?? 'GET')).toEqual(['POST', 'GET', 'PATCH', 'GET'])
  })

  it('reads past the first page without grouping snapshots by lineup', async () => {
    const first = Array.from({ length: 200 }, (_, i) => ({ payload: player(String(i).padStart(19, '0')) }))
    const calls = stub([first, [{ payload: player() }]])
    expect(await listSquads(env)).toHaveLength(201)
    expect(calls.map(c => c.params.get('offset'))).toEqual(['0', '200'])
    expect(calls[0].params.get('library_id')).toBe('eq.alliance')
  })

  it('leaves out a side that entered the fight below its full squad', async () => {
    const calls = stub([{}])
    const full = { ...player(), soldiers: 3000, maxSoldierCount: 3000 }
    const depleted = { ...player('1447880402030460993'), soldiers: 1303, maxSoldierCount: 3037 }
    expect(await addSquads(env, [full, depleted])).toBe(1)
    expect(JSON.parse(calls[0].init.body).map(r => r.report_id)).toEqual([full.reportId])
  })

  it('deletes only the selected report side in its library', async () => {
    const calls = stub([{}])
    const id = player().reportId
    await deleteSquad(env, id, '1')
    expect(calls[0].init.method).toBe('DELETE')
    expect(Object.fromEntries(calls[0].params)).toEqual({ library_id: 'eq.alliance', report_id: 'eq.'+id, side: 'eq.1' })
  })
})

describe('a full squad', () => {
  it('is a side that brought every soldier it can field', () => {
    expect(isFullSquad({ soldiers: 3037, maxSoldierCount: 3037 })).toBe(true)
    expect(isFullSquad({ soldiers: 3038, maxSoldierCount: 3037 })).toBe(true)
    expect(isFullSquad({ soldiers: 1303, maxSoldierCount: 3037 })).toBe(false)
    expect(isFullSquad({ soldiers: 0, maxSoldierCount: 3037 })).toBe(false)
  })

  it('cannot be judged when a side does not say how many soldiers it can field', () => {
    expect(isFullSquad({ soldiers: 1303 })).toBe(true)
    expect(isFullSquad({ maxSoldierCount: 3037 })).toBe(true)
    expect(isFullSquad({ soldiers: 1303, maxSoldierCount: 0 })).toBe(true)
    expect(isFullSquad(undefined)).toBe(true)
  })
})
