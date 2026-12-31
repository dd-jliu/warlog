// The Gorilla cast seam (Step 1): supportOf(side, opts) compiles the Gorilla's own rows only when
// a caller sets opts.gorillaCast and a projection has registered a ratio for the row. These tests
// hold the four things that make that step reviewable: the flag-off output is byte-identical to the
// engine before the change (captured from 7761696 with the seam absent), the flag alone changes
// nothing while no projection is registered, a registered projection puts slot-6 casts on the trace
// with the opening at exactly 1,500 ms, and a dict row that no longer matches the learned table is
// refused by name rather than compiled. The hashes are the behavioural pin the moved core hash in
// tests/v41-swift-interval-order.node.mjs cannot be: a broken core that still matches a hash would
// fail here.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { skillModel } from '../src/dict/skillmodel.js'
import { castInterval } from '../src/dict/castinterval.js'
import { supportOf } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import {
  GORILLA_RIOT_CAST_IDS, GORILLA_RIOT_CAST_LEARNED, REASON,
  gorillaRiotCastDriftReason, gorillaRiotCastRowReason, projectGorillaRiotCastRatios,
} from '../src/sim41-gorilla-riot-cast.js'
import { pairs, model, runs, runOpts, RIOT_SKILLS, NON_RIOT_SKILLS } from '../scripts/fixtures/gorilla-riot-cast-step1.mjs'

const sha256 = v => createHash('sha256').update(v).digest('hex')
const engines = ['v4', 'v4.1']
const run = (pair, engineVersion, extra) =>
  simulate4WithEngine(pair.a, pair.b, model, runs, { ...runOpts, engineVersion, ...extra })
// The result keys a report reads, so a new option cannot slip a field into the shape.
const KEYS_V4 = 'wins,runs,seconds,damage,damageSupport,taken,takenSupport,troops,troopsStart,trace,series'
const KEYS_V41 = KEYS_V4 + ',engineExperiment'

// The whole result of every arm, as it came out of the engine at 7761696 (src/sim4.js
// f0fe2c8a0b8290eca3264e78a4c7a91b9776ee413adf3e55a3956d697d0768c8, src/sim41-core.js
// d41eba04c7ec614ac7d2189e6a1d75482795a588d669e799dea3f54368824d82) with trace, taken, support,
// troops and bucketMs all on. Byte-identical output is the same random stream, so this covers the
// "no extra draws while the flag is off" claim as well. These are also the numbers the same fixture
// produced at dd98713, before WL-DISPEL-2A-DEFAULT-ON made `dispelInstances` the default: this
// Gorilla carries no declared removal clause, so the path the flip opened never runs here.
const PRE = {
  'gorilla-defends/v4': '40d4188307489da2c54c8beedfaaad83c97238724b30b85cfb9825e23ae281d7',
  'gorilla-defends/v4.1': '6ddae4faa1c9fcbfede35cb799ac2a44d71a4a865227c3c0a24d2aa5de6b84d7',
  'gorilla-attacks/v4': '68362be834f06c7ac44cd9a8854d7fba8c779dce86ecea5478de584d6d3f331f',
  'gorilla-attacks/v4.1': '096f143fc890a2a52f088178e1ded0a071aa1d3c5db553106a8a22f744656fca',
}
const PRE_TRACE = {
  'gorilla-defends/v4': '17096339468fa0085948ca33bb4d10cd6a28659fc6f451ada6dd0bac0caabf5e',
  'gorilla-defends/v4.1': '17096339468fa0085948ca33bb4d10cd6a28659fc6f451ada6dd0bac0caabf5e',
  'gorilla-attacks/v4': 'f77a011b164a6a615cf7ffa0591bb5dfd468df3f199ade8a2ac52765278cfb08',
  'gorilla-attacks/v4.1': 'f77a011b164a6a615cf7ffa0591bb5dfd468df3f199ade8a2ac52765278cfb08',
}
// The same arms with the flag on and the projection registered. The trace is the same in both
// engines, which is the claim that the two schedulers were wired the same way.
const PROJ = {
  'gorilla-defends/v4': '00718b5842c727de18ce9f5e8a845c71933b10f43160445280ff0d9996c19f3a',
  'gorilla-defends/v4.1': 'c524cdfbf0bc02742f8d47b85d7257c8157d3b24bbe5e5d54bf06001364e9a72',
  'gorilla-attacks/v4': '085ec8b38673f0f3b23ec872036daa8e0fffac4c101620e4959ef7f615a70d68',
  'gorilla-attacks/v4.1': 'cf043b5fa8f8983f81eaf7445f469c3388d7b3a8426b8d62ce8d4cb7bd388323',
}
const PROJ_TRACE = {
  'gorilla-defends/v4': 'd5b7703f04feba3c6c9e9a200a22bb9deeeeb8b05930ef9518c53eb8c836b9f1',
  'gorilla-defends/v4.1': 'd5b7703f04feba3c6c9e9a200a22bb9deeeeb8b05930ef9518c53eb8c836b9f1',
  'gorilla-attacks/v4': '30570b910d74cf80cb0964cec24f42af845307bc07d36bb34bedac2ad8e07fb0',
  'gorilla-attacks/v4.1': '30570b910d74cf80cb0964cec24f42af845307bc07d36bb34bedac2ad8e07fb0',
}
const PRE_OUTCOME = {
  'gorilla-defends': { wins: [0, 5, 0], seconds: 6, traceLen: 45 },
  'gorilla-attacks': { wins: [5, 0, 0], seconds: 6, traceLen: 45 },
}
// A registration is a ratio per Riot Shot row. Step 1 wires the cast, so no calibrated ratio exists
// yet: while the Gorilla's attack stays 0 the value cannot reach a damage term, and 1 is used to
// make that visible rather than to hide it behind a plausible number.
const ratios = () => Object.fromEntries(GORILLA_RIOT_CAST_IDS.map(id => [id, 1]))
const registered = () => {
  const p = projectGorillaRiotCastRatios(ratios())
  assert.equal(p.reason, null)
  return p.ratios
}
const castEvents = r => r.trace.filter(e => e.slot === 6)
const gorillaOf = (side, opts) => supportOf(side, opts).find(u => u.slot === 6) || null

test('the seam is off by default: every arm is byte-identical to the engine before the change', () => {
  assert.equal(gorillaRiotCastDriftReason(), null, 'the learned table must match the dict to run these pins')
  for (const pair of pairs) {
    for (const engine of engines) {
      const r = run(pair, engine)
      assert.equal(sha256(JSON.stringify(r)), PRE[`${pair.name}/${engine}`], pair.name + ' ' + engine)
      assert.equal(sha256(JSON.stringify(r.trace)), PRE_TRACE[`${pair.name}/${engine}`])
      assert.equal(castEvents(r).length, 0)
      assert.equal(Object.keys(r).join(','), engine === 'v4' ? KEYS_V4 : KEYS_V41)
    }
    for (const side of [pair.a, pair.b]) {
      const g = gorillaOf(side)
      if (g) assert.deepEqual([g.attack, g.critRate, g.critMult, g.skills], [0, 0, 1, []])
    }
  }
})

test('the flag alone, with no projection registered, is byte-identical on both engines', () => {
  for (const pair of pairs) {
    for (const engine of engines) {
      const r = run(pair, engine, { gorillaCast: true })
      assert.equal(sha256(JSON.stringify(r)), PRE[`${pair.name}/${engine}`], pair.name + ' ' + engine)
      assert.equal(castEvents(r).length, 0, 'no ratio means no row, so no candidate and no draw')
      // The rows this Gorilla carries stay out of the unit while nothing registers a ratio.
      for (const side of [pair.a, pair.b]) {
        assert.deepEqual(gorillaOf(side, { gorillaCast: true })?.skills ?? [], [])
      }
    }
  }
})

test('a registered projection without the flag is still a no-op, so the flag is what opens the seam', () => {
  const map = registered()
  for (const pair of pairs) {
    for (const engine of engines) {
      const r = run(pair, engine, { gorillaRatios: map })
      assert.equal(sha256(JSON.stringify(r)), PRE[`${pair.name}/${engine}`], pair.name + ' ' + engine)
      assert.equal(castEvents(r).length, 0)
    }
    for (const side of [pair.a, pair.b]) {
      assert.deepEqual(gorillaOf(side, { gorillaRatios: map })?.skills ?? [], [], 'a ratio without the flag compiles nothing')
      // The flag is a strict true: anything else leaves the unit as it was.
      for (const value of [undefined, null, false, 0, 1, 'true', {}]) {
        assert.deepEqual(gorillaOf(side, { gorillaCast: value, gorillaRatios: map })?.skills ?? [], [], String(value))
      }
    }
  }
})

test('the flag with a projection puts slot-6 casts on the trace, opening at exactly 1,500 ms', () => {
  const map = registered()
  for (const pair of pairs) {
    const perEngine = engines.map(engine => {
      const r = run(pair, engine, { gorillaCast: true, gorillaRatios: map })
      const key = `${pair.name}/${engine}`
      assert.equal(sha256(JSON.stringify(r)), PROJ[key], key)
      assert.equal(sha256(JSON.stringify(r.trace)), PROJ_TRACE[key], key)
      assert.equal(Object.keys(r).join(','), engine === 'v4' ? KEYS_V4 : KEYS_V41, 'no new result field')
      const before = PRE_OUTCOME[pair.name]
      assert.deepEqual(r.wins, before.wins, 'the cast does not move the outcome of this fixture')
      assert.equal(r.seconds, before.seconds)
      const events = castEvents(r)
      assert.equal(events.length, 16, 'four rows on a 1,500 ms cadence over a six second fight')
      assert.equal(r.trace.length, before.traceLen + 16)
      for (const id of GORILLA_RIOT_CAST_IDS) {
        const at = events.filter(e => e.skillId === id).map(e => e.t)
        assert.ok(at.length > 0, 'skill ' + id + ' never cast')
        assert.equal(Math.min(...at), 1500, 'first cast of ' + id)
        assert.deepEqual(at, [1500, 3000, 4500, 6000], 'cadence of ' + id)
      }
      assert.deepEqual([...new Set(events.map(e => e.side))], [pair.name === 'gorilla-defends' ? 1 : 0])
      // Step 1 wires the cast and nothing else: no Gorilla hit, no support damage, same fields.
      assert.deepEqual(events.map(e => e.hits.length), events.map(() => 0))
      assert.deepEqual(r.damageSupport, [0, 0])
      assert.equal(Object.keys(r).join(','), engine === 'v4' ? KEYS_V4 : KEYS_V41, 'no new result field')
      return sha256(JSON.stringify(r.trace))
    })
    assert.equal(perEngine[0], perEngine[1], 'both engines cast the same rows at the same times')
  }
})

test('the compiled rows are the learned rows: opening from the log, cadence from the table, ratio from the registration', () => {
  const map = registered()
  const side = pairs.find(p => p.name === 'gorilla-defends').b
  const rows = supportOf(side, { gorillaCast: true, gorillaRatios: map })[0].skills
  assert.deepEqual(rows.map(r => [r.id, r.at, r.every, r.ratio]), [
    [800003, 1500, 1500, 1], [800004, 1500, 1500, 1], [800005, 1500, 1500, 1], [800006, 1500, 1500, 1],
  ])
  // The target weights the engine reads come straight from the learned enemy slots.
  assert.deepEqual(rows.map(r => [r.enemyCount, r.gorilla, JSON.stringify(r.slots)]), [
    [1, 15, '{"1":6,"2":1,"3":3,"4":4,"5":2}'],
    [1, 796, '{"1":271,"2":76,"3":97,"4":34,"5":4}'],
    [1, 311, '{"1":96,"2":25,"3":32,"4":5,"5":1}'],
    [1, 11, '{"1":1,"3":4}'],
  ])
  assert.deepEqual(rows.map(r => [r.buffs.length, r.shield, r.rule]), [[0, null, null], [0, null, null], [0, null, null], [0, null, null]])
  // The three rows the same Gorilla carries are absent: no registered ratio, and none fitted.
  assert.deepEqual(rows.map(r => r.id), RIOT_SKILLS.map(s => s.skillId))
  assert.deepEqual(NON_RIOT_SKILLS.map(s => skillModel[String(s.skillId)].damageOverAttack.median), [null, null, null])
})

test('the opening is the learned first cast, not the fitted interval: 1,415 ms and 1,294 ms stay out', () => {
  const map = registered()
  // The values the fit carried before WL-FIT-CLOCK refitted these rows. The table now agrees with
  // the opening, which is exactly why this arm has to move the interval to say anything: without the
  // override the engine would open 800006 at 1,415 ms and 800003 at 1,294 ms.
  const drift = [['800006', 1415], ['800003', 1294]]
  const saved = drift.map(([id]) => skillModel[id].intervalMs)
  try {
    drift.forEach(([id, ms]) => { skillModel[id].intervalMs = ms })
    drift.forEach(([id]) => {
      const reason = gorillaRiotCastRowReason(Number(id))
      assert.equal(reason, REASON.intervalMs + ':' + id)
    })
    assert.ok(String(gorillaRiotCastDriftReason()).startsWith(REASON.intervalMs + ':'))
    for (const pair of pairs) {
      for (const engine of engines) {
        // Registered by hand here: the projection refuses this dict, and this arm is about the
        // clock, not about the refusal.
        const r = run(pair, engine, { gorillaCast: true, gorillaRatios: map })
        const events = castEvents(r)
        for (const id of GORILLA_RIOT_CAST_IDS) {
          const at = events.filter(e => e.skillId === id).map(e => e.t)
          assert.equal(Math.min(...at), 1500, pair.name + ' ' + engine + ' ' + id + ' opened at ' + Math.min(...at))
          assert.deepEqual(at, [1500, 3000, 4500, 6000], 'cadence stays 1,500 ms when the fit moves')
        }
      }
    }
  } finally {
    drift.forEach(([id], k) => { skillModel[id].intervalMs = saved[k] })
  }
  assert.equal(gorillaRiotCastDriftReason(), null)
})

test('a drifted learned row is refused by name, and the engine compiles nothing behind it', () => {
  const row = id => skillModel[String(id)]
  const drift = (label, obj, key, value, throughEngine = true) => {
    const had = Object.hasOwn(obj, key)
    const saved = obj[key]
    try {
      obj[key] = value
      const reason = gorillaRiotCastDriftReason()
      assert.ok(reason, 'no reason for ' + label)
      assert.ok(GORILLA_RIOT_CAST_IDS.some(id => String(reason).endsWith(':' + id)), 'reason names no row: ' + reason)
      const p = projectGorillaRiotCastRatios(ratios())
      assert.equal(p.ratios, null, 'a refused row must not hand back a ratio map: ' + label)
      assert.equal(p.reason, reason)
      // A caller that keeps its option from a refused registration changes nothing at all. Run
      // only when the row still exists: a missing row makes the engine's source lookup fall back to
      // a measured skill of the same group, and that lookup caches for the rest of the process.
      if (throughEngine) {
        for (const pair of pairs) {
          for (const engine of engines) {
            const r = run(pair, engine, { gorillaCast: true, gorillaRatios: p.ratios })
            assert.equal(sha256(JSON.stringify(r)), PRE[`${pair.name}/${engine}`], 'silently compiled under ' + label)
            assert.equal(castEvents(r).length, 0)
          }
        }
      }
    } finally {
      if (had) obj[key] = saved
      else delete obj[key]
    }
    assert.equal(gorillaRiotCastDriftReason(), null, 'restored: ' + label)
  }
  for (const id of GORILLA_RIOT_CAST_IDS) {
    const s = row(id)
    const fields = {
      [REASON.casts]: ['casts', s.casts + 1],
      [REASON.castsWithDamage]: ['castsWithDamage', s.castsWithDamage - 1],
      [REASON.intervalMs]: ['intervalMs', s.intervalMs + 1],
      [REASON.firstCastMs]: ['firstCastMs', s.firstCastMs + 1],
    }
    for (const [reasonName, [key, value]] of Object.entries(fields)) {
      const saved = s[key]
      try { s[key] = value; assert.equal(gorillaRiotCastRowReason(id), reasonName + ':' + id) } finally { s[key] = saved }
      assert.equal(gorillaRiotCastRowReason(id), null)
    }
    // Each of the five learned fields the projection is built to check, end to end.
    drift(id + ' casts', s, 'casts', s.casts + 1)
    drift(id + ' castsWithDamage', s, 'castsWithDamage', s.castsWithDamage + 1)
    drift(id + ' intervalMs', s, 'intervalMs', s.intervalMs + 100)
    drift(id + ' firstCastMs', s, 'firstCastMs', 0)
    drift(id + ' enemy slot weight', s.enemySlots, 'gorilla', (s.enemySlots.gorilla ?? 0) + 1)
    drift(id + ' enemy slot added', s.enemySlots, '7', 1)
    drift(id + ' row gone', skillModel, String(id), null, false)
    const cadence = castInterval[String(id)]
    try { castInterval[String(id)] = [cadence[0] + 50, cadence[1]]; assert.equal(gorillaRiotCastRowReason(id), REASON.cadence + ':' + id) } finally { castInterval[String(id)] = cadence }
    assert.equal(gorillaRiotCastRowReason(id), null)
  }
})

test('a registration is all four rows or nothing', () => {
  assert.deepEqual(projectGorillaRiotCastRatios(ratios()), { ratios: ratios(), reason: null })
  for (const bad of [null, undefined, 1, 'x', []]) {
    const p = projectGorillaRiotCastRatios(bad)
    assert.ok(String(p.reason).startsWith(REASON.ratioMissing), String(bad) + ' -> ' + p.reason)
    assert.equal(p.ratios, null)
  }
  const partial = { 800003: 1, 800004: 1 }
  assert.match(String(projectGorillaRiotCastRatios(partial).reason), new RegExp('^' + REASON.ratioMissing + ':800005,800006$'))
  for (const value of [0, -1, NaN, Infinity, 'x', null]) {
    const reason = projectGorillaRiotCastRatios({ ...ratios(), 800005: value }).reason
    assert.match(String(reason), new RegExp('^' + REASON.ratioInvalid + ':800005$'), String(value))
  }
  const numbers = projectGorillaRiotCastRatios(Object.fromEntries(GORILLA_RIOT_CAST_IDS.map((id, k) => [id, String(0.5 + k)])))
  assert.equal(numbers.reason, null)
  assert.deepEqual(numbers.ratios, { 800003: 0.5, 800004: 1.5, 800005: 2.5, 800006: 3.5 })
})

test('the learned table is the table the engine reads', () => {
  assert.deepEqual(GORILLA_RIOT_CAST_IDS, [800003, 800004, 800005, 800006])
  for (const id of GORILLA_RIOT_CAST_IDS) {
    const want = GORILLA_RIOT_CAST_LEARNED[id]
    const got = skillModel[String(id)]
    assert.equal(gorillaRiotCastRowReason(id), null, String(id))
    assert.equal(got.damageOverAttack.n, 0, String(id) + ' carries a fitted ratio: Step 2 owns that number')
    assert.deepEqual(got.buffs, {}, String(id))
    assert.equal(want.firstCastMs, want.intervalMs, String(id))
    assert.equal(GORILLA_RIOT_CAST_LEARNED[id].cadenceMs, castInterval[String(id)][0], String(id))
  }
})
