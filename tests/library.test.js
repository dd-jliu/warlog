import { describe, it, expect, afterEach, vi } from 'vitest'
import { readLibrary, writeLibrary, cleanPlayers } from '../src/library.js'
import { seal, open, rowId } from '../src/cloud.js'

const player = { v: 1, reportId: '1447880402030460991', side: 0, name: 'J3ndou', power: 57810000, heroes: [1, 2, 3, 4, 5].map(id => ({ id, name: 'H' + id })) }
const junk = { name: 'not a player' }
const env = { SUPABASE_URL: 'https://x.supabase.co/', SUPABASE_KEY: 'anon-key' }

// Stands in for PostgREST and records what the module asked for.
const stub = (reply, status = 200) => {
  const calls = []
  vi.stubGlobal('fetch', async (url, init = {}) => {
    calls.push({ url: String(url), init })
    return new Response(JSON.stringify(reply), { status, headers: { 'content-type': 'application/json' } })
  })
  return calls
}
afterEach(() => vi.unstubAllGlobals())

describe('server library', () => {
  it('reads the plain JSON row and drops anything that is not a player', async () => {
    const calls = stub([{ blob: JSON.stringify({ v: 1, players: [player, junk] }) }])
    const list = await readLibrary(env)
    expect(list).toHaveLength(1)
    expect(list[0].name).toBe('J3ndou')
    expect(calls[0].url).toBe('https://x.supabase.co/rest/v1/libraries?id=eq.default&select=blob')
    expect(calls[0].init.headers.apikey).toBe('anon-key')
  })

  it('returns an empty library when the row does not exist yet', async () => {
    stub([])
    expect(await readLibrary(env)).toEqual([])
  })

  it('writes the whole library as one upsert on the row id', async () => {
    const calls = stub([])
    expect(await writeLibrary(env, [player, junk])).toBe(1)
    expect(calls[0].url).toBe('https://x.supabase.co/rest/v1/libraries?on_conflict=id')
    expect(calls[0].init.method).toBe('POST')
    expect(calls[0].init.headers.Prefer).toContain('merge-duplicates')
    const row = JSON.parse(calls[0].init.body)[0]
    expect(row.id).toBe('default')
    expect(JSON.parse(row.blob).players).toHaveLength(1)
    expect(row.updated_at).toBeTruthy()
  })

  it('keeps the encrypted format when WARLOG_PASS is set', async () => {
    const pass = 'hunter2'
    const calls = stub([{ blob: await seal(pass, { v: 1, players: [player] }) }])
    expect(await readLibrary({ ...env, WARLOG_PASS: pass })).toHaveLength(1)
    expect(calls[0].url).toContain('id=eq.' + (await rowId(pass)))

    const out = stub([])
    await writeLibrary({ ...env, WARLOG_PASS: pass }, [player])
    const row = JSON.parse(out[0].init.body)[0]
    expect(row.id).toBe(await rowId(pass))
    expect(await open(pass, row.blob)).toEqual({ v: 1, players: cleanPlayers([player]) })
  })

  it('refuses a row it cannot read', async () => {
    stub([{ blob: 'not json' }])
    await expect(readLibrary(env)).rejects.toThrow()
  })
})
