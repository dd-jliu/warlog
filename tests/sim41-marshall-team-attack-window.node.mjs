import assert from 'node:assert/strict'
import test from 'node:test'
import { builtinModel4, lineUp4, simulate4 } from '../src/sim4.js'
import { simulate4AsyncWithEngine, simulate4WithEngine } from '../src/sim41.js'
import { marshallRapidStartSides } from '../src/v41-marshall-rapid-start.js'
import { simulate4 as nativeAlpha } from '../src/sim41-core.js'
import { marshallTeamAttackWindowNotes, isMarshallTeamAttackWindow } from '../src/sim41-marshall-team-attack-window-output.js'
import { read } from '../src/read.js'
import { toPlayer } from '../src/players.js'
import { originalOpeningWire } from '../src/opening-wire.js'
import { v41BrowserOpenedReport } from '../src/sim41-browser-opening.js'
import {
  MARSHALL_TEAM_ATTACK_WINDOW_MS, openedMarshallTeamAttackWindows, usesMarshallTeamAttackWindow
} from '../src/sim41-marshall-team-attack-window.js'

const MARSHALL = 50008, FIRST_CAST = 8474, REPORT_ID = 1234567890123456789n
const model = { ...builtinModel4, cap: 31, spread: 0, scale: 0, shields: 0, counter: 0 }
const alpha = { engineVersion: 'v4.1', trace: true, taken: true, troops: true, bucketMs: 2000 }

// Minimal protobuf writer for a complete ordinary v8 PvP packet.
const v = value => { let n = BigInt(value); const out = []; while (n > 127n) { out.push(Number(n & 127n) | 128); n >>= 7n } return [...out, Number(n)] }
const s = (k, x) => [...v(k * 8), ...v(x)]
const m = (k, b) => [...v(k * 8 + 2), ...v(b.length), ...b]
const f = (k, x) => { const a = new Uint8Array(4); new DataView(a.buffer).setFloat32(0, x, true); return [...v(k * 8 + 5), ...a] }

const ROSTER_A = [50009, 50006, 50008, 50021, 50013, 50017, 50018, 50019, 50020, 50027]
const ROSTER_B = [50009, 50006, 50008, 50021, 50013, 50017, 50018, 50008, 50020, 50027]

// The opening grant runs out at FIRST_CAST + 8000 and the same skill regrants at 16948, so a
// fixture can only show the shortened window when some allied cast lands in that 474 ms gap.
// 50017 carrying 501755 is the one dictionary skill of these heroes that does.
const GAP_ROSTER = [50017, 50006, 50008, 50021, 50013, 50018, 50019, 50020, 50027, 50009]
const GAP_OTHERS = { 0: { skillId: 501755, level: 1, slot: 1, weapon:1 }, 3: { skillId: 502105, level: 1, slot: 1 } }
const gapFixture = () => {
  const report = typedReport({ roster: GAP_ROSTER, carries: { 2: { weapon: 30, level: 40 } }, others: GAP_OTHERS })
  return { report, players: playersOf(report) }
}
const differingHits = (a, b) => {
  const out = []
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const ha = (a[i].hits ?? []).map(h => h.damage), hb = (b[i].hits ?? []).map(h => h.damage)
    if (JSON.stringify(ha) !== JSON.stringify(hb)) out.push(a[i].t)
  }
  return out
}

// Every unit carries at least one skill row, because a unit without the
// repeated field has no skills array at all. Only the first unit carries a
// real damaging skill; an unknown filler id is dropped by the compiler.
function bytes({ roster = ROSTER_A, carries = { 2: { weapon: 20, level: 36 } },
  others = { 0: { skillId: 500945, level: 40, slot: 1 }, 3: { skillId: 502105, level: 1, slot: 1 } },
  ranks = {}, type = 8, version = 8, reportId = REPORT_ID } = {}) {
  const units = roster.flatMap((id, k) => {
    const spec = carries[k]
    const other = others[k]
    const skills = spec
      ? [...m(5, [...s(1, 500855), ...s(2, spec.level), ...s(3, spec.slot ?? 2)]), ...(spec.extra ?? []).map(row => m(5, row))]
      : [...m(5, other ? [...s(1, other.skillId), ...s(2, other.level), ...s(3, other.slot ?? 1)]
        : [...s(1, 595900 + k), ...s(2, 1), ...s(3, 1)])]
    return m(8, [
      ...s(1, id), ...s(3, k + 1), ...s(7, 10000000), ...s(9, 10000000), ...(ranks[k] === null ? [] : s(10, ranks[k] ?? 26)), ...s(16, 1),
      ...s(18, spec?.weapon ?? other?.weapon ?? 0), ...s(20, 0), ...s(25, 0),
      ...m(6, [...s(1, 50015), ...f(2, 100000 + k)]),
      ...(spec?.speed == null ? [] : m(6, [...s(1, 75750), ...f(2, spec.speed)])),
      ...m(24, [...s(1, 1), ...m(2, [...s(1, 500001), ...s(6, 500)])]),
      ...skills
    ])
  })
  return Uint8Array.from([...s(1, reportId), ...s(2, version), ...s(20, type),
    ...m(6, m(1, [])), ...m(6, m(1, [])), ...units])
}

const typedReport = opts => read(bytes(opts), { openingWire: true })
const plainReport = opts => read(bytes(opts))
const playersOf = report => [toPlayer(report, 0), toPlayer(report, 1)]
const scopesOf = (players, reports, lineups = players.map(lineUp4)) =>
  openedMarshallTeamAttackWindows(players, reports, lineups,
    marshallRapidStartSides(players, reports, lineups))
const buffOf = (lineups, side, slot, id) =>
  lineups[side][slot - 1].skills.find(s => s.id === 500855).buffs.find(b => b.id === id)
const scopeOf = (weapon, level, opts = {}) => {
  const report = typedReport({ ...opts, carries: { 2: { weapon, level } } })
  return { report, players: playersOf(report) }
}

test('the two exact stage pairs admit from true bytes and the compiled marker keeps its stock lifetime', () => {
  assert.equal(MARSHALL_TEAM_ATTACK_WINDOW_MS, 8000)
  for (const [weapon, level] of [[20, 36], [30, 40]]) {
    const { report, players } = scopeOf(weapon, level)
    const lineups = players.map(lineUp4), snapshot = JSON.stringify(lineups)
    const scopes = scopesOf(players, [report, null], lineups)
    assert.deepEqual(scopes, [{ casterSlot: 3, stage: `${weapon}:${level}`, weaponLevel: weapon,
      skillLevel: level, carrySlot: 2, rank: 26 }, null])

    // The compiled buff is never edited: the engine shortens the opening grant only.
    const caster = lineups[0][2], sk = caster.skills.find(s => s.id === 500855)
    const marker = buffOf(lineups, 0, 3, 500815)
    assert.equal(marker.every, 8000, 'the compiled lifetime is the fitted one, which is the window itself')
    assert.equal(JSON.stringify(lineups), snapshot, 'admission must not mutate the lineups')
    assert.equal(usesMarshallTeamAttackWindow(scopes[0], caster, sk, marker, sk.at), true)
    assert.equal(usesMarshallTeamAttackWindow(scopes[0], caster, sk, marker, sk.at + sk.every), false,
      'a later application of the same skill keeps the stock lifetime')
    assert.equal(usesMarshallTeamAttackWindow(null, caster, sk, marker, sk.at), false)
    assert.equal(usesMarshallTeamAttackWindow(scopes[0], lineups[0][0], sk, marker, sk.at), false,
      'only the admitted caster slot qualifies')
    // The team crit sibling 5008105 is a different marker of the same cast and the rule refuses it,
    // so the sibling keeps its own lifetime whatever the admitted stage is.
    const sibling = buffOf(lineups, 0, 3, 5008105)
    assert.equal(sibling.id, 5008105)
    assert.equal(usesMarshallTeamAttackWindow(scopes[0], caster, sk, sibling, sk.at), false,
      'the rule never shortens the team crit sibling')
  }
})

test('a report without an immutable opening receipt cannot qualify', () => {
  const untyped = plainReport(), players = playersOf(untyped)
  assert.equal(originalOpeningWire(untyped, { reportId: untyped.id, side: 0, slot: 3, heroId: MARSHALL }), null)
  assert.deepEqual(scopesOf(players, [untyped, null]), [null, null])

  // A fabricated parsed object whose views agree with each other.
  const fabricated = { id: String(REPORT_ID), version: 8, type: 8, sides: [
    { npc: false, monster: 0, heroes: [0, 1, 2, 3, 4].map(() => ({ id: 50008, hp: 1e7, weapon: 30, gear: [],
      skills: [{ skillId: 500855, skillLv: 40, slot: 2 }], effects: [{ effectId: 50015, value: 100000 }], unitIndex: 1 })) },
    { npc: false, monster: 0, heroes: [0, 1, 2, 3, 4].map(() => ({ id: 50019, hp: 1e7, weapon: 0, gear: [],
      skills: [], effects: [{ effectId: 50015, value: 100000 }], unitIndex: 6 })) }],
    units: [] }
  assert.deepEqual(scopesOf([{ reportId: fabricated.id, side: 0, heroes: fabricated.sides[0].heroes },
    { reportId: fabricated.id, side: 1, heroes: fabricated.sides[1].heroes }], [fabricated, null]), [null, null])
})

test('coordinated edits to caller, parsed side and unit cannot override the frozen carry', () => {
  const report = typedReport({ carries: { 2: { weapon: 20, level: 35 } } }), players = playersOf(report)
  const args = { reportId: report.id, side: 0, slot: 3, heroId: MARSHALL }
  assert.equal(originalOpeningWire(report, args)?.skillCarry.rows[0].skillLv, 35)
  assert.deepEqual(scopesOf(players, [report, null]), [null, null])
  for (const view of [players[0].heroes[2], report.sides[0].heroes[2], report.units[2]]) {
    view.skills = view.skills.map(row => ({ ...row, skillLv: 36 }))
  }
  assert.equal(originalOpeningWire(report, args)?.skillCarry.rows[0].skillLv, 35)
  assert.deepEqual(scopesOf(players, [report, null]), [null, null])
})

test('wrong modes, report ids and sides refuse', () => {
  for (const opts of [{ type: 7 }, { version: 7 }]) {
    const report = typedReport(opts), players = playersOf(report)
    assert.deepEqual(scopesOf(players, [report, null]), [null, null], JSON.stringify(opts))
  }
  const report = typedReport(), players = playersOf(report)
  const renamed = players.map(p => ({ ...p, reportId: '9999999999999999999' }))
  assert.deepEqual(scopesOf(renamed, [report, null]), [null, null])
  const swapped = scopesOf([players[1], players[0]], [report, report])
  assert.equal(swapped[0], null)
  assert.deepEqual(scopesOf(players, [null, null]), [null, null])
})

test('every other stage pair refuses, so no cross product is admitted', () => {
  for (let weapon = 10; weapon <= 30; weapon++) for (const level of [1, 5, 20, 35, 36, 37, 40, 41]) {
    if ((weapon === 30 && level === 40) || (weapon === 20 && level === 36)) continue
    const { report, players } = scopeOf(weapon, level)
    assert.deepEqual(scopesOf(players, [report, null]), [null, null], `${weapon}:${level}`)
  }
})

test('sibling tactics and a duplicate carry refuse', () => {
  for (const extra of [
    [[...s(1, 500854), ...s(2, 30), ...s(3, 3)]],
    [[...s(1, 500850), ...s(2, 30), ...s(3, 3)]],
    [[...s(1, 500812), ...s(2, 30), ...s(3, 3)]],
    [[...s(1, 500855), ...s(2, 40), ...s(3, 3)]],
    [[...s(1, 500861), ...s(2, 1), ...s(3, 2)]]
  ]) {
    const report = typedReport({ carries: { 2: { weapon: 30, level: 40, extra } } }), players = playersOf(report)
    assert.deepEqual(scopesOf(players, [report, null]), [null, null], JSON.stringify(extra))
  }
})

test('a widened recipient set fails closed', () => {
  const { report, players } = scopeOf(30, 40)
  const lineups = players.map(lineUp4)
  assert.deepEqual([...buffOf(lineups, 0, 3, 500815).slots.keys()].sort(), [1, 2, 3, 4, 5])
  const widened = structuredClone(lineups)
  buffOf(widened, 0, 3, 500815).slots.set(6, 40)
  assert.deepEqual(scopesOf(players, [report, null], widened), [null, null])
})

test('both sides are admitted independently and neither compiled marker is edited', () => {
  const report = typedReport({ roster: ROSTER_B, carries: { 2: { weapon: 30, level: 40 }, 7: { weapon: 20, level: 36 } } })
  const players = playersOf(report), lineups = players.map(lineUp4), snapshot = JSON.stringify(lineups)
  const both = [report, report]
  const scopes = scopesOf(players, both, lineups)
  assert.deepEqual(scopes.map(x => x && [x.casterSlot, x.stage]), [[3, '30:40'], [3, '20:36']])
  assert.equal(JSON.stringify(lineups), snapshot, 'admission must not mutate the lineups')
  for (const side of [0, 1]) {
    const caster = lineups[side][2], sk = caster.skills.find(s => s.id === 500855)
    const marker = buffOf(lineups, side, 3, 500815)
    assert.equal(marker.every, 8000)
    assert.equal(usesMarshallTeamAttackWindow(scopes[side], caster, sk, marker, sk.at), true)
    assert.equal(usesMarshallTeamAttackWindow(scopes[side], caster, sk, marker, sk.at + sk.every), false)
  }
  const onlySecond = scopesOf(players, [null, report], lineups)
  assert.deepEqual(onlySecond.map(x => x && x.stage), [null, '20:36'])
})

test('same seed: nothing moves through the first grant, and the fitted opening window needs no shortening', () => {
  const { report, players } = gapFixture()
  const long = { ...model, cap: 120, seed: 328 }
  const withRule = simulate4WithEngine(players[0], players[1], long, 4, { ...alpha, marshallOpenedReports: [report, null] })
  const without = simulate4WithEngine(players[0], players[1], long, 4, { ...alpha })
  const throughGrant = r => (r.trace ?? []).filter(e => e.t <= FIRST_CAST)
  assert.deepEqual(throughGrant(withRule), throughGrant(without))
  const grant = (withRule.trace ?? []).find(e => e.t === FIRST_CAST && e.skillId === 500855)
  assert.equal(grant?.side, 0)
  assert.equal(grant?.slot, 3)
  assert.equal(grant?.heroId, MARSHALL)
  // The fitted 500815 lifetime is 8000 ms, the nominal window, so the estimate changes nothing.
  assert.deepEqual(withRule.damage, without.damage)
})

test('the default V4 path stays byte identical and the async engine matches the sync engine', async () => {
  const { report, players } = scopeOf(30, 40)
  const plain = simulate4(players[0], players[1], { ...model, seed: 328 }, 4, { ...alpha, engineVersion: undefined })
  const viaEngine = simulate4WithEngine(players[0], players[1], { ...model, seed: 328 }, 4, { ...alpha, engineVersion: 'v4' })
  assert.deepEqual(viaEngine, plain)
  const opts = { ...alpha, marshallOpenedReports: [report, null] }
  const sync = simulate4WithEngine(players[0], players[1], { ...model, seed: 328 }, 1, opts)
  const async = await simulate4AsyncWithEngine(players[0], players[1], { ...model, seed: 328 }, 1, opts, { pause: async () => {} })
  assert.deepEqual(async, sync)
})

test('the cached browser entry wires exact bytes and refuses without them', () => {
  const raw = bytes({ carries: { 2: { weapon: 20, level: 36 } } })
  const plain = read(raw), players = playersOf(plain)
  assert.deepEqual(scopesOf(players, [plain, null]), [null, null], 'an untyped report must not activate runtime')

  const wired = v41BrowserOpenedReport(players[0], plain, raw)
  assert.notEqual(wired, plain)
  assert.equal(wired.id, plain.id)
  assert.equal(originalOpeningWire(wired, { reportId: wired.id, side: 0, slot: 3, heroId: MARSHALL })?.weapon.value, 20)
  assert.deepEqual(scopesOf(players, [wired, null]).map(x => x && x.stage), ['20:36', null])

  assert.equal(v41BrowserOpenedReport(players[0], plain, null), plain, 'no bytes, no re-read')
  assert.equal(v41BrowserOpenedReport(players[0], null, raw), null)

  // The Williams and Scarlett entry points keep their own behaviour.
  const williamsRaw = bytes({ roster: [50007, 50006, 50008, 50021, 50013, 50017, 50018, 50019, 50020, 50027],
    carries: {}, others: {}, ranks: { 0: 12 } })
  const williamsPlain = read(williamsRaw), williamsPlayers = playersOf(williamsPlain)
  assert.notEqual(v41BrowserOpenedReport(williamsPlayers[0], williamsPlain, williamsRaw), williamsPlain,
    'a Williams base rank still wires the cached bytes')

  const scarlettRaw = bytes({ roster: [50026, 50006, 50008, 50021, 50013, 50017, 50018, 50019, 50020, 50027],
    carries: {}, others: { 0: { skillId: 502610, level: 1, slot: 2 } } })
  const scarlettPlain = read(scarlettRaw), scarlettPlayers = playersOf(scarlettPlain)
  assert.equal(v41BrowserOpenedReport(scarlettPlayers[0], scarlettPlain, scarlettRaw), scarlettPlain,
    'a Scarlett carry without byte-backed evidence still keeps the plain report')

  // A Marshall carry outside the two reviewed pairs is not wired at all.
  const other = bytes({ carries: { 2: { weapon: 20, level: 35 } } })
  const otherPlain = read(other), otherPlayers = playersOf(otherPlain)
  assert.equal(v41BrowserOpenedReport(otherPlayers[0], otherPlain, other), otherPlain)
})
test('only the opening cast is shortened; a later cast of the same skill keeps the stock lifetime', () => {
  const { report, players } = gapFixture()
  assert.deepEqual(scopesOf(players, [report, null]).map(x => x && x.stage), ['30:40', null])
  const long = { ...model, cap: 120, seed: 328 }
  const withRule = simulate4WithEngine(players[0], players[1], long, 1,
    { ...alpha, marshallOpenedReports: [report, null] })
  const without = simulate4WithEngine(players[0], players[1], long, 1, { ...alpha })

  const casts = (withRule.trace ?? []).filter(e => e.skillId === 500855 && e.side === 0 && e.slot === 3)
  assert.equal(casts[0].t, FIRST_CAST)
  assert.ok(casts.length >= 2, `a regrant must be observed, saw ${casts.length} cast(s)`)
  assert.equal(withRule.engineRules?.marshallTeamAttackWindowsShortened, 5,
    'only the five allied grants of the opening cast take the estimate')
  assert.equal(without.engineRules?.marshallTeamAttackWindowsShortened, undefined)

  // The fitted marker is the 8000 ms window itself: the opening grant expires at FIRST_CAST +
  // 8000 with or without the estimate, so no hit differs and every later application is the
  // same stock write.
  const diff = differingHits(withRule.trace ?? [], without.trace ?? [])
  assert.equal(diff.length, 0)
  assert.deepEqual(withRule.damage, without.damage)
})

test('a view that disagrees with the frozen receipt closes admission, and the caster slot is checked', () => {
  // The receipt alone would admit 30:40. One disagreeing view must close it, so the
  // view-to-receipt comparison is load bearing and not only defence in depth.
  // A coordinated edit keeps the three views consistent with each other, so the roster and
  // ordinary-side guards still pass and the view-to-receipt comparison is the guard left.
  const tamper = mutate => {
    const report = typedReport({ carries: { 2: { weapon: 30, level: 40 } } })
    const players = playersOf(report)
    for (const view of [players[0].heroes[2], report.sides[0].heroes[2], report.units[2]]) mutate(view)
    return scopesOf(players, [report, null])
  }
  assert.deepEqual(tamper(() => {}).map(x => x && x.stage), ['30:40', null], 'the untampered control admits')

  const cases = [
    ['hp', h => { h.hp = 999 }],
    ['effects', h => { h.effects = [] }],
    ['gear', h => { h.gear = [{ equipId: 1, equipLv: 1, promote: 0 }] }]
  ]
  for (const [name, mutate] of cases) {
    assert.deepEqual(tamper(mutate), [null, null], name)
  }

  // The predicate refuses a caster whose slot is not the admitted one, even with the
  // right hero id, the exact compiled skill and the exact marker at the first cast.
  const report = typedReport({ carries: { 2: { weapon: 30, level: 40 } } })
  const players = playersOf(report), lineups = players.map(lineUp4)
  const scope = scopesOf(players, [report, null])[0]
  const sk = lineups[0][2].skills.find(s => s.id === 500855)
  const marker = buffOf(lineups, 0, 3, 500815)
  assert.equal(usesMarshallTeamAttackWindow(scope, { id: MARSHALL, slot: 4 }, sk, marker, sk.at), false)
  assert.equal(usesMarshallTeamAttackWindow(scope, { id: MARSHALL, slot: 3 }, sk, marker, sk.at), true)
})


test('the browser entry refuses a tampered cached view', () => {
  const raw = bytes({ carries: { 2: { weapon: 30, level: 40 } } })
  const plain = read(raw), players = playersOf(plain)
  const wired = v41BrowserOpenedReport(players[0], plain, raw)
  const wiredPlayers = playersOf(wired)
  assert.deepEqual(scopesOf(wiredPlayers, [wired, null]).map(x => x && x.stage), ['30:40', null])
  for (const view of [wiredPlayers[0].heroes[2], wired.sides[0].heroes[2], wired.units[2]]) view.hp = 999
  assert.deepEqual(scopesOf(wiredPlayers, [wired, null]), [null, null],
    'a cached view that disagrees with its own receipt must not activate the runtime')
})

test('the original noncombined envelope is required at cache and simulation boundaries', () => {
  const pure = bytes({ roster: GAP_ROSTER, carries: { 2: { weapon: 30, level: 40 } }, others: GAP_OTHERS })
  for (const [label, tail, allowed] of [
    ['absent', [], true], ['explicit false', s(23, 0), true], ['true', s(23, 1), false],
    ['false twice', [...s(23, 0), ...s(23, 0)], false], ['false then true', [...s(23, 0), ...s(23, 1)], false],
    ['true then false', [...s(23, 1), ...s(23, 0)], false], ['invalid numeric flag', s(23, 2), false],
    ['int32 wrap-to-zero', s(23, 0x100000000n), false], ['length-delimited', m(23, []), false],
    ['fixed32', f(23, 0), false], ['fixed64', [...v(23 * 8 + 1), ...new Array(8).fill(0)], false],
    ['noncanonical zero', [...v(23 * 8), 128, 0], false], ['noncanonical tag', [184, 129, 0, 0], false]
  ]) {
    const raw = Uint8Array.from([...pure, ...tail]), plain = read(raw), players = playersOf(plain)
    const wired = v41BrowserOpenedReport(players[0], plain, raw)
    assert.equal(wired !== plain, allowed, label + ': cached-byte path')
    const typed = read(raw, { openingWire: true })
    typed.isCombineReport = false
    assert.ok(originalOpeningWire(typed, { reportId: typed.id, side: 0, slot: 3, heroId: MARSHALL }), label)
    for (const r of [wired, typed]) {
      assert.equal(scopesOf(players, [r, null])[0]?.stage ?? null, allowed ? '30:40' : null, label)
      const off = simulate4WithEngine(...players, model, 1, alpha)
      const result = simulate4WithEngine(...players, model, 1, { ...alpha, marshallOpenedReports: [r, null] })
      // The fitted window is already the nominal one, so an admitted estimate changes no damage.
      if (allowed) assert.deepEqual(result.damage, off.damage, label)
      else assert.deepEqual(result, off, label)
    }
  }
})

test('Marshall envelope rejection does not revoke a Williams cached opening', () => {
  const ordinary = bytes({ roster: [50007, ...ROSTER_A.slice(1)], ranks: { 0: 12 } })
  const raw = Uint8Array.from([...ordinary, ...s(23, 1)])
  const plain = read(raw), players = playersOf(plain)
  const wired = v41BrowserOpenedReport(players[0], plain, raw)
  assert.notEqual(wired, plain)
  assert.ok(originalOpeningWire(wired, { reportId: wired.id, side: 0, slot: 3, heroId: MARSHALL }))
  assert.equal(scopesOf(players, [wired, null])[0], null)
})

test('only the exact distribution admits and still qualifies at the write', () => {
  const { report, players } = gapFixture()
  const fresh = players.map(lineUp4), scope = scopesOf(players, [report, null], fresh)[0]
  assert.deepEqual([...buffOf(fresh, 0, 3, 500815).slots], [[1,124],[2,125],[3,91],[4,87],[5,61]])
  for (const [label, mutate, allowed] of [
    ['remove', m => m.delete(2), false], ['extra', m => m.set(6, 40), false],
    ['zero', m => m.set(1, 0), false], ['drift', m => m.set(3, 90), false],
    ['swap', m => { m.set(1,125); m.set(2,124) }, false],
    ['different insertion order', m => { m.delete(1); m.set(1,124) }, true]
  ]) {
    const lineup = structuredClone(fresh), caster = lineup[0][2], sk = caster.skills.find(x => x.id === 500855)
    const buff = buffOf(lineup, 0, 3, 500815)
    mutate(buff.slots)
    assert.equal(scopesOf(players, [report, null], lineup)[0] !== null, allowed, label + ': admission')
    assert.equal(usesMarshallTeamAttackWindow(scope, caster, sk, buff, sk.at), allowed, label + ': write')
  }
})

test('measured user-visible notice follows actual grants, is localized and never counts later casts', async () => {
  const { players, report } = gapFixture()
  const opts = { ...alpha, marshallOpenedReports: [report, null] }
  const run = (m, n = 1, options = opts) => simulate4WithEngine(...players, m, n, options)
  const result = run(model, 3)
  const rows = result.engineExperiment.applied.filter(isMarshallTeamAttackWindow)
  assert.deepEqual(rows, [{ kind: 'marshall-first-team-attack-window', side: 0, slot: 3,
    heroId: 50008, skillId: 500855, markerId: 500815, statId: 75151, nominalMs: 8000, grants: 15 }])
  assert.equal(result.engineExperiment.reason, null)
  for (const [lang, words] of [['en', '8 seconds'], ['zh', '8 秒'], ['de', '8 Sekunden']]) {
    const notes = marshallTeamAttackWindowNotes(result.engineExperiment.applied, lang)
    assert.equal(notes.length, 1)
    assert.ok(notes[0].startsWith('A ')); assert.ok(notes[0].includes(words), notes[0])
    assert.doesNotMatch(notes[0], /500815|500855|500832/)
  }
  for (const r of [run({ ...model, cap: 1 }), run({ ...model, buffs: 0 }), run(model, 3, { ...alpha,
    marshallTeamAttackScopes: [{ casterSlot: 3 }, null], marshallTeamGrantsBySide: [15, 0] })]) {
    assert.equal(r.engineRules?.marshallTeamAttackWindowsShortened, undefined)
    assert.deepEqual(marshallTeamAttackWindowNotes(r.engineExperiment.applied, 'en'), [])
  }
  assert.deepEqual(await simulate4AsyncWithEngine(...players, model, 3, opts, { pause: async () => {} }), result)
  assert.equal(await simulate4AsyncWithEngine(...players, model, 3, opts, { isCurrent: () => false, pause: async () => {} }), null)
})

test('measured output identifies only the side that actually received a team grant', () => {
  const report = typedReport({ roster: ROSTER_B, carries: { 2: { weapon: 30, level: 40 }, 7: { weapon: 20, level: 36 } } })
  const players = playersOf(report)
  for (const [reports, expected] of [[[null, report], [1]], [[report, report], [0,1]]]) {
    const result = simulate4WithEngine(...players, model, 1, { ...alpha, marshallOpenedReports: reports })
    const rows = result.engineExperiment.applied.filter(isMarshallTeamAttackWindow)
    assert.deepEqual(rows.map(x => x.side), expected)
    assert.deepEqual(rows.map(x => x.grants), expected.map(() => 5))
  }
})

test('a dead regular ally leaves four opening grants; a living Gorilla cannot replace it', () => {
  const { players, report } = gapFixture(), compiled = players.map(lineUp4)
  const scopes = scopesOf(players, [report, null], compiled)
  assert.ok(scopes[0])
  compiled[0][0].hp = 0
  const support = { ...players[0], gorilla: { hp: 10000000, id: 88001, skills: [], effects: [] } }
  const result = nativeAlpha(support, players[1], { ...model, cap: 10 }, 1,
    { ...alpha, demoLineups: compiled, marshallTeamAttackScopes: scopes })
  assert.equal(result.engineRules?.marshallTeamAttackWindowsShortened, 4)
  assert.deepEqual(result.engineRules.marshallTeamGrantsBySide, [4,0])
})


// Ordinary authored source rows only: a valid top carry remains legal at its
// two observed marker stages; an explicitly contradictory rank/stage/slot
// cannot introduce either Alpha adjustment. Missing original rank retains
// the pre-existing ordinary clock estimate, not the typed marker window.
test('WL493 typed ordinary Full Assault rank, stage and source slot controls', () => {
  const cases = [
    { rank: 26, weapon: 20, level: 36, slot: 2, window: true, clock: true },
    { rank: 26, weapon: 30, level: 40, slot: 2, window: true, clock: true },
    { rank: 25, weapon: 20, level: 36, slot: 2, window: false, clock: false },
    { rank: 26, weapon: 0, level: 30, slot: 2, window: false, clock: false },
    { rank: 26, weapon: 9, level: 33, slot: 2, window: false, clock: false },
    { rank: 26, weapon: 20, level: 37, slot: 2, window: false, clock: false },
    { rank: 26, weapon: 20, level: 36, slot: 1, window: false, clock: false },
    { rank: null, weapon: 20, level: 36, slot: 2, window: false, clock: true }
  ]
  for (const side of [0, 1]) for (const c of cases) {
    const k = side * 5 + 2
    const roster = side === 0 ? ROSTER_A : ROSTER_B.map((id, i) => i === 2 ? 50019 : id)
    const report = typedReport({ roster, ranks: { [k]: c.rank }, carries: { [k]: { ...c, speed: .42 } } })
    const players = playersOf(report), reports = side === 0 ? [report, null] : [null, report]
    const before = JSON.stringify(players), tiny = { ...model, cap: 9 }
    const result = simulate4WithEngine(...players, tiny, 1, { ...alpha, marshallOpenedReports: reports })
    const stock = simulate4(...players, tiny, 1, alpha)
    const label = JSON.stringify([side, c.rank, c.weapon, c.level, c.slot])
    const notices = result.engineExperiment.applied
    assert.equal(notices.filter(x => isMarshallTeamAttackWindow(x) && x.side === side).length, Number(c.window), label + ' window')
    assert.equal(notices.filter(x => x.kind === 'marshall-observed-tactic-clock' && x.side === side).length, Number(c.clock), label + ' clock')
    for (const [run, expected] of [[stock, 8474], [result, c.clock ? 8450 : 8474]]) {
      const first = run.trace.find(e => e.side === side && e.heroId === MARSHALL && e.skillId === 500855)
      assert.equal(first?.t, expected, label)
    }
    assert.equal(JSON.stringify(players), before, label)
  }
})

test('the existing first team-window grant includes the selected caster himself, with the same own-side regular recipients',()=>{
 const report=typedReport({roster:ROSTER_B,carries:{2:{weapon:20,level:36},7:{weapon:30,level:40}},others:{}}),players=playersOf(report),compiled=players.map(lineUp4)
 const scopes=scopesOf(players,[report,report],compiled);assert.ok(scopes.every(Boolean))
 const observeAt=[16473,16474];const probe=at=>({id:900000+at,at,every:Infinity,ratio:1,enemyCount:1,slots:{1:1},gorilla:0,rule:null,state:{dealt:1,taken:1,staticDealt:1,countered:0},buffs:[],shield:null})
 for(const side of [0,1]){
  const caster=compiled[side][2],marker=buffOf(compiled,side,3,500815)
  assert.equal(marker.selfWeight,130);assert.equal(marker.count,5)
  caster.attack=1000;caster.critRate=0;caster.skills.push(...observeAt.map(probe))
 }
 const trial=scope=>nativeAlpha(...players,{...model,cap:16.5,seed:1397},1,{...alpha,demoLineups:compiled,marshallTeamAttackScopes:scope})
 const active=trial(scopes),stock=trial([null,null]);assert.deepEqual(active.engineRules.marshallTeamGrantsBySide,[5,5])
 const attack=(out,side,at)=>out.trace.find(e=>e.side===side&&e.slot===3&&e.skillId===900000+at).hits[0].damage
 // The fitted marker expires at 16474 in both runs: the estimate writes the lifetime the
 // compiled marker already has.
 for(const side of [0,1]){assert.equal(attack(active,side,16473),attack(stock,side,16473));assert.equal(attack(active,side,16474),attack(stock,side,16474))}
 const notes=simulate4WithEngine(...players,{...model,cap:10},1,{...alpha,marshallOpenedReports:[report,report]}).engineExperiment.applied
 for(const [lang,clause] of [['zh','包括被选中的马歇尔自己'],['en','including Marshall himself if selected'],['de','einschließlich Marshall selbst, falls ausgewählt']]){
  const rendered=marshallTeamAttackWindowNotes(notes,lang);assert.equal(rendered.length,2);assert.ok(rendered.every(note=>note.includes(clause)))
 }
})
