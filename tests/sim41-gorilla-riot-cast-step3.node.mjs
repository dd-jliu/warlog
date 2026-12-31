// The Gorilla Riot Shot counter (Step 3). Steps 1-2 let a caller make the Gorilla cast and deal
// damage behind opts.gorillaCast and a registration; this step adds the retaliation behind a
// second, strict opt-in, opts.gorillaCounter. Every arm that existed at cf81689 is byte-identical
// here - flag off, flag alone, registration alone, and the flag with a registration - so the
// goldens below are the ones tests/sim41-gorilla-riot-cast-step2.node.mjs already pins, and that
// file is not touched. Only the arm that sets all three gets a counter and a receipt.
//
// What these tests hold, all on V4.1 (the archived V4 engine has no counter mechanism, which is
// itself pinned: the counter option leaves V4's result equal to its cast arm):
//
// - the matrix: the counter needs the flag, a registration and its own option; each missing one
//   is a no-op down to the result hash and the key list;
// - the mechanism, replayed off the trace: every counter answers exactly one triggering cast that
//   damaged the Gorilla, at that cast's own timestamp, against that cast's caster, and only once
//   the responder has made six Riot Shot casts of its own. A cast by a caster that cannot be hit
//   (the drone) is refused and counted, never redirected. A counter hit never triggers a counter;
// - the accounting: a counter's damage lands in damageSupport / takenSupport, result.damage keeps
//   five rows a side, and the stats conservation identity holds;
// - the isolation: a counter writes no scheduler slot (the Gorilla's own cast times are the cast
//   arm's) and draws only from the counter stream (a detached copy of the core hands back both
//   streams' final state: the main one is where the cast arm left it, the counter one has advanced
//   by exactly two draws per counter hit);
// - the behaviour pin: the whole result and trace of the counter arm, by hash.
//
// The level of a counter hit is the Step 2 level and is not calibrated per hit (see that report's
// MEDIUM-1); the wire acceptance is a corpus measurement, not a pin.
//
// WL-GORILLA-DISPLAY then added one key to every arm that casts with the Gorilla:
// `result.damageGorilla`, the Gorilla's own damage per side. Ruling A of 2026-12-31: a counter hit
// is the Gorilla's damage as much as a cast is, so it is counted there too, and the receipt keeps
// the counter hits and damage apart so the two can be told from each other. No other field moved:
// the goldens below that predate the key (PROJ, NO_ATTACK, COUNTER) are asserted on the result
// with `damageGorilla` dropped, and the goldens that include it (CAST_NOW, NO_ATTACK_NOW,
// COUNTER_NOW) were re-captured from the same fixtures, models, runs and options as the originals.
// Every off arm still has no key at all.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { supportOf } from '../src/sim4.js'
import { simulate4 } from '../src/sim41-core.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { GORILLA_RIOT_CAST_IDS, measuredGorillaRiotCastRatios, projectGorillaRiotCastRatios } from '../src/sim41-gorilla-riot-cast.js'
import {
  GORILLA_UNIT_ID, GORILLA_COUNTER_ARMING_OWN_CASTS, GORILLA_COUNTER_TARGET_RULE,
  gorillaCounterRegistrationIds, gorillaCounterNormalRowsOf, gorillaCounterArmed,
} from '../src/sim41-gorilla-riot-counter.js'
import {
  pairs, duel, singleRow, dronePair, pairWithoutAttack, model, longModel, runs, runOpts,
} from '../scripts/fixtures/gorilla-riot-cast-step3.mjs'

const sha256 = v => createHash('sha256').update(v).digest('hex')
const sum = (arr, f) => arr.reduce((t, v) => t + f(v), 0)
const engines = ['v4', 'v4.1']
const run = (pair, engineVersion, extra, { m = model, runsN = runs } = {}) =>
  simulate4WithEngine(pair.a, pair.b, m, runsN, { ...runOpts, engineVersion, ...extra })
const KEYS_V4 = 'wins,runs,seconds,damage,damageSupport,taken,takenSupport,troops,troopsStart,trace,series'
const KEYS_V41 = KEYS_V4 + ',engineExperiment'
// The arms that cast with the Gorilla, since WL-GORILLA-DISPLAY: the same keys with
// `damageGorilla` after `damageSupport`.
const KEYS_ON_V4 = KEYS_V4.replace('damageSupport,', 'damageSupport,damageGorilla,')
const KEYS_ON_V41 = KEYS_ON_V4 + ',engineExperiment'
const KEYS_V41_COUNTER = 'wins,runs,seconds,damage,engineRules,damageSupport,damageGorilla,taken,takenSupport,troops,troopsStart,trace,series,engineExperiment'
const withoutGorillaDamage = (k, v) => (k === 'damageGorilla' ? undefined : v)

// The cf81689 goldens of the Step 2 fixture, as tests/sim41-gorilla-riot-cast-step2.node.mjs pins
// them (its PRE and PROJ). They are repeated here rather than imported so that this file states
// what it compares against; if Step 2 ever re-captures them, this arm is meant to go red.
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
const PROJ = {
  'gorilla-defends/v4': 'dd298ec29fee26d32406fbee0181cabc1336f704a8010a18db8bdfd9c3066d87',
  'gorilla-defends/v4.1': '6d344ffab88208add4944891a2169af319574b291d899ce65e099061983306e4',
  'gorilla-attacks/v4': '243e892889b00430d95b267bcb9127b6fb1164a934aefe4a8c773ee97542a2a5',
  'gorilla-attacks/v4.1': 'd03d5700fecbd54412761855138bae7e28667c19734dd0fb75b7470d01a3deda',
}
const PROJ_TRACE = {
  'gorilla-defends/v4': '8eb0ac75cba17d42842a3471f0596066f458ac5d7d42c250f03242f3d3940a53',
  'gorilla-defends/v4.1': '8eb0ac75cba17d42842a3471f0596066f458ac5d7d42c250f03242f3d3940a53',
  'gorilla-attacks/v4': 'ef81854c660367ead5e30e03dde24f5797549e135e34e4143bab73341e655082',
  'gorilla-attacks/v4.1': 'ef81854c660367ead5e30e03dde24f5797549e135e34e4143bab73341e655082',
}
// The same for the pair whose Gorilla record carries no attack property: its off arms are the
// `gorilla-defends` ones (the record's effects are read by no path with the seam closed) and its
// cast arm is the Step 1 on-arm of the same lineup, as tests/sim41-gorilla-riot-cast-step1.node.mjs
// pins it (its PROJ).
const NO_ATTACK = { 'gorilla-without-attack/v4': '00718b5842c727de18ce9f5e8a845c71933b10f43160445280ff0d9996c19f3a', 'gorilla-without-attack/v4.1': 'c524cdfbf0bc02742f8d47b85d7257c8157d3b24bbe5e5d54bf06001364e9a72' }
// The same cast arms as whole results, with `damageGorilla`: run(pair, engine, ON()) on the
// merged tree, five runs, same fixtures and options as PROJ and NO_ATTACK above.
const CAST_NOW = {
  'gorilla-defends/v4': '494c6c6ac4e1b479997b4fc3a8bbc6cddfd9bb9e9e2c286f1981322609fb2ba6',
  'gorilla-defends/v4.1': 'e7289b5f23b5f9bd342c138c91e5f9fe54025510ef2a4c270e720d01ac859f66',
  'gorilla-attacks/v4': 'f66418682be84ee20fc4a1b611f82a9efac5980d34120a018b5cd995f145d37a',
  'gorilla-attacks/v4.1': '2ba092aaa1a0a333ec4539815379d7bae99c9637a33080ab75f65a37111d02e2',
}
const NO_ATTACK_NOW = { 'gorilla-without-attack/v4': '287cd6eec47964080b3b77b8359dc17502581c39725446375aa5f6345f87d1a7', 'gorilla-without-attack/v4.1': '0c7e2769a2cb2b052d2843aeca0ba463d18726f7a4609c1ea0391db1dcfe5834' }
const NO_ATTACK_TRACE = { 'gorilla-without-attack/v4': 'd5b7703f04feba3c6c9e9a200a22bb9deeeeb8b05930ef9518c53eb8c836b9f1', 'gorilla-without-attack/v4.1': 'd5b7703f04feba3c6c9e9a200a22bb9deeeeb8b05930ef9518c53eb8c836b9f1' }
const offGolden = key => [PRE[key] ?? (key.startsWith('gorilla-without-attack') ? PRE[key.replace('gorilla-without-attack', 'gorilla-defends')] : null), PRE_TRACE[key] ?? PRE_TRACE[key.replace('gorilla-without-attack', 'gorilla-defends')]]
const castGolden = key => [PROJ[key] ?? NO_ATTACK[key], PROJ_TRACE[key] ?? NO_ATTACK_TRACE[key]]
const castNow = key => CAST_NOW[key] ?? NO_ATTACK_NOW[key]

// The counter arm of every fixture pair on V4.1, five runs, with trace, taken, support, troops and
// bucketMs on: the behavioural pin the moved core hash cannot be. A core that matches a hash but
// changed what a counter pays, targets or counts would fail here.
const COUNTER = {
  'gorilla-defends': 'da080d771dec0fc9e3d0f8079c728ab1882c74c173e45b76244c20e1927effd2',
  'gorilla-attacks': '6add7fee2ea89a19c0b0601724e4527179d5623288683216cf06cfb49dcdff93',
  'duel': 'fa009c5b35f9a23091983a45cc769b8ef5f9dcef45c5a4275d16ea66457d015a',
  'single-row': 'd1d0953b44947062a871a59121565d8328d30ece486b8e73bd383b8cde3e3b69',
  'drone-hits-gorilla': 'b4ff60df62289c4ae2e7b16e6d8ee4852914629f292f82a63bec532bb29666dc',
  'gorilla-without-attack': '506ac98f0412ea6a8813ca54bf022825f8228fceeffbbb9b171516f2c7613c4b',
}
// The same counter arms as whole results, with `damageGorilla` (ruling A: the Gorilla's casts and
// counters both count): run(pair, 'v4.1', BOTH(), { m }) on the merged tree, five runs.
const COUNTER_NOW = {
  'gorilla-defends': 'c884c3fcd55907863f4c09b89643dc6c0ed8bd6837d97c13db2664ed2996e8a4',
  'gorilla-attacks': '36eb53040d6d1d68239d13926589c0c865b22f5b32efa59bd8009ffc4732b574',
  'duel': 'c84ea920d76bc2befcde305ba960f6ef9a48d168e6bb691acc77e748cd32aaee',
  'single-row': 'f7c03cd5ddee5457239d4fb7d151ad9f5679f74144d815087876ea0d8c2aac7a',
  'drone-hits-gorilla': '19209444b896395ff520861d44254a106e04fc1ddd8ee74de39ab652c1b37a31',
  'gorilla-without-attack': 'ab262b816730bd3e001dd8bd3a703028a6f11edf3f091fb57e2b0d80d53984db',
}
const COUNTER_TRACE = {
  'gorilla-defends': '026b9b0efd363beca22f7fcc1b38ffc59a2a21e7b3d5ae9e05d11583cff065a8',
  'gorilla-attacks': 'b04345a07ce1fc8327feb98819c4108137826eaceaf74fef98715f206c5d1369',
  'duel': '406bddd81d73d075e6536a8910f75ba1dbfffcfec105f50838e30d5e4ebd675a',
  'single-row': '005d185f98b1ca80921a6ab35d27154fe36c64154d4047e5107144439dcde3fa',
  'drone-hits-gorilla': '19b20daa8483b8db31d4c82a404825304bc00128816895c9338873f4b8c63f3b',
  'gorilla-without-attack': 'd5b7703f04feba3c6c9e9a200a22bb9deeeeb8b05930ef9518c53eb8c836b9f1',
}

const registered = () => {
  const p = projectGorillaRiotCastRatios(measuredGorillaRiotCastRatios())
  assert.equal(p.reason, null)
  return p.ratios
}
const ON = () => ({ gorillaCast: true, gorillaRatios: registered() })
const BOTH = () => ({ ...ON(), gorillaCounter: true })
const isCounter = e => e.modeledTrigger === 'gorilla-riot-counter'
const counterEvents = r => r.trace.filter(isCounter)
const ownCastEvents = r => r.trace.filter(e => e.slot === 6 && !isCounter(e))
const receipt = r => r.engineRules?.gorillaCounter ?? null
const closeTo = (a, b, label) => assert.ok(Math.abs(a - b) < 0.5, label + ': ' + a + ' vs ' + b)
const assertShapeAndConservation = (r, label) => {
  for (const key of ['damage', 'taken']) assert.deepEqual(r[key].map(row => row.length), [5, 5], label + ' ' + key)
  for (const key of ['damageSupport', 'takenSupport']) assert.equal(r[key].length, 2, label + ' ' + key)
  for (const j of [0, 1]) {
    const took = sum(r.taken[j], v => v) + r.takenSupport[j]
    const dealt = sum(r.damage[1 - j], v => v) + r.damageSupport[1 - j]
    closeTo(took, dealt, label + ' side ' + j + ' took against what side ' + (1 - j) + ' dealt')
  }
}

// Walk the trace of one run the way the engine produced it. A counter is settled at the end of the
// cast that triggered it, so it is the event right after that cast's own event; the walk therefore
// knows, for every plain cast that damaged the other side's Gorilla, whether a counter was owed.
// `own[side]` is that side's Gorilla's Riot Shot casts so far. A cast by a Gorilla is both an own
// cast and, when it damaged the enemy Gorilla, a possible trigger for the enemy.
// A detached copy of the core that hands back both random streams' final state. The committed
// source is not touched: the copy is the committed text plus one line before the generator returns.
const coreUrl = new URL('../src/sim41-core.js', import.meta.url)
const qaAnchor = '  return result\n}'
const qaCode = (() => {
  const source = readFileSync(coreUrl, 'utf8').replace(/from '(\.[^']+)'/g, (_, rel) => "from '" + new URL(rel, coreUrl).href + "'")
  assert.equal(source.split(qaAnchor).length, 2, 'the QA insertion point must be unique')
  return source.replace(qaAnchor, "  if (opts.gorillaCounterQa === true) result.gorillaCounterQa = { main: seed, counter: counterSeed }\n" + qaAnchor)
})()
const { simulate4: qaSimulate4 } = await import('data:text/javascript;base64,' + Buffer.from(qaCode).toString('base64'))

const replay = trace => {
  const own = [0, 0]
  const out = { owed: [], refused: [], beforeArming: 0, casters: [] }
  for (let i = 0; i < trace.length; i++) {
    const e = trace[i]
    if (isCounter(e)) continue
    if (e.slot === 6) own[e.side]++
    const hitGorilla = e.hits.some(h => h.slot === 6 && h.damage > 0)
    if (!hitGorilla) continue
    const responder = 1 - e.side
    out.casters.push({ e, own: own[responder] })
    if (!gorillaCounterArmed(own[responder])) { out.beforeArming++; continue }
    if (e.slot === 7) { out.refused.push(e); continue }
    out.owed.push({ e, responder, own: own[responder], next: trace[i + 1] })
  }
  return out
}
// The same walk, reduced to what the arming boundary test needs: the own-cast count at the first
// counter, and every (hit time, own-cast count) pair that produced no counter.
const armingView = trace => {
  const own = [0, 0]
  const view = { counters: [], unarmedHits: [] }
  for (const e of trace) {
    if (isCounter(e)) { view.counters.push({ t: e.t, side: e.side, own: own[e.side], evOwn: e.counterOwnCasts }); continue }
    if (e.slot === 6) own[e.side]++
    if (e.hits.some(h => h.slot === 6 && h.damage > 0) && !gorillaCounterArmed(own[1 - e.side])) view.unarmedHits.push({ t: e.t, own: own[1 - e.side] })
  }
  return view
}

test('the counter is a second strict opt-in: every arm that existed at cf81689 is byte-identical, and only the third option adds a counter', () => {
  const map = registered()
  const offArms = [
    ['flag off', {}],
    ['flag alone', { gorillaCast: true }],
    ['registration without the flag', { gorillaRatios: map }],
    ['counter alone', { gorillaCounter: true }],
    ['counter with the flag alone', { gorillaCounter: true, gorillaCast: true }],
    ['counter with a registration alone', { gorillaCounter: true, gorillaRatios: map }],
  ]
  for (const pair of [...pairs, pairWithoutAttack]) {
    for (const engine of engines) {
      const key = `${pair.name}/${engine}`
      const [off, offTrace] = offGolden(key)
      const [cast, castTrace] = castGolden(key)
      for (const [label, extra] of offArms) {
        const r = run(pair, engine, extra)
        assert.equal(sha256(JSON.stringify(r)), off, key + ' ' + label)
        assert.equal(sha256(JSON.stringify(r.trace)), offTrace, key + ' ' + label + ' trace')
        assert.equal(Object.keys(r).join(','), engine === 'v4' ? KEYS_V4 : KEYS_V41, key + ' ' + label + ' keys')
        assert.equal(receipt(r), null, key + ' ' + label + ' receipt')
        assert.equal(counterEvents(r).length, 0, key + ' ' + label)
      }
      // The Step 2 on-arm: the flag with a registration, and nothing else.
      const castOnly = run(pair, engine, { gorillaCast: true, gorillaRatios: map })
      assert.equal(sha256(JSON.stringify(castOnly, withoutGorillaDamage)), cast, key + ' cast arm')
      assert.equal(sha256(JSON.stringify(castOnly)), castNow(key), key + ' cast arm with damageGorilla')
      assert.equal(sha256(JSON.stringify(castOnly.trace)), castTrace, key + ' cast arm trace')
      assert.equal(Object.keys(castOnly).join(','), engine === 'v4' ? KEYS_ON_V4 : KEYS_ON_V41, key + ' cast arm keys')
      assert.equal(counterEvents(castOnly).length, 0, key + ' cast arm counters')
      // The counter option is a strict true as well.
      for (const value of [undefined, null, false, 0, 1, 'true', {}]) {
        const r = run(pair, engine, { gorillaCast: true, gorillaRatios: map, gorillaCounter: value })
        assert.equal(sha256(JSON.stringify(r, withoutGorillaDamage)), cast, key + ' counter=' + String(value))
        assert.equal(sha256(JSON.stringify(r)), castNow(key), key + ' counter=' + String(value) + ' with damageGorilla')
      }
      // With all three, V4.1 gets the counter and a receipt, and V4 is where its cast arm left it.
      const both = run(pair, engine, { gorillaCast: true, gorillaRatios: map, gorillaCounter: true })
      if (engine === 'v4') {
        assert.equal(sha256(JSON.stringify(both, withoutGorillaDamage)), cast, key + ' has no counter mechanism')
        assert.equal(sha256(JSON.stringify(both)), castNow(key), key + ' V4 both arms')
        assert.equal(receipt(both), null)
        continue
      }
      assert.equal(Object.keys(both).join(','), KEYS_V41_COUNTER, key + ' counter arm keys')
      const rc = receipt(both)
      assert.ok(rc, key + ' receipt')
      assert.equal(rc.targetRule, GORILLA_COUNTER_TARGET_RULE)
      assert.equal(rc.armingOwnCasts, GORILLA_COUNTER_ARMING_OWN_CASTS)
      assert.equal(rc.cooldownGate, false)
      assert.equal(rc.reportVerified, false)
      if (pair === pairWithoutAttack) {
        // A record without the attack property counters as little as it casts.
        assert.deepEqual(rc.counterHitsBySide, [0, 0])
        assert.equal(counterEvents(both).length, 0)
        assert.ok(rc.castGateRefused > 0, 'the cast gate refused nothing')
        assert.deepEqual(both.damageSupport, [0, 0])
      } else {
        // The trace is the first of five runs; the receipt counts all of them.
        assert.ok(counterEvents(both).length > 0, key + ' never countered')
        assert.ok(counterEvents(both).length <= rc.counterHitsBySide[0] + rc.counterHitsBySide[1])
        assert.equal(rc.castGateRefused, 0)
        assert.equal(rc.noTarget, 0)
      }
    }
  }
})

test('every counter answers one triggering cast, at its timestamp, against its caster, and never before the sixth own cast', () => {
  const cases = [...pairs.map(p => [p, model]), [duel, model], [singleRow, longModel], [dronePair, longModel], [pairWithoutAttack, model]]
  for (const [pair, m] of cases) {
    const r = run(pair, 'v4.1', BOTH(), { m, runsN: 1 })
    const rc = receipt(r)
    const walk = replay(r.trace)
    const counters = counterEvents(r)
    const label = pair.name
    if (pair === pairWithoutAttack) {
      // The Gorilla has no attack property: every armed trigger is refused by the cast gate, and
      // nothing is declared.
      assert.equal(counters.length, 0, label)
      assert.equal(rc.castGateRefused, walk.owed.length, label + ' cast-gate refusals')
      assert.ok(walk.owed.length > 0, label + ': nothing was ever triggered')
    } else {
      assert.equal(rc.castGateRefused, 0, label)
      assert.equal(counters.length, walk.owed.length, label + ': a counter without a triggering cast, or a triggering cast without its counter')
    }
    for (const { e, responder, own, next } of pair === pairWithoutAttack ? [] : walk.owed) {
      assert.ok(next && isCounter(next), label + ': no counter follows the cast at ' + e.t)
      assert.equal(next.t, e.t, label + ': the counter is declared at the triggering hit\'s own timestamp')
      assert.equal(next.side, responder, label + ': the responder is the Gorilla that was hit')
      assert.equal(next.heroId, GORILLA_UNIT_ID)
      assert.equal(next.slot, 6)
      assert.equal(next.counterTrigger, 'hit')
      assert.equal(next.counterTargetRule, GORILLA_COUNTER_TARGET_RULE)
      assert.equal(next.counterTargetSide, e.side, label + ': the target is on the triggering caster\'s side')
      assert.equal(next.counterTargetHeroId, e.heroId, label + ': the target is the caster of the triggering hit')
      assert.equal(next.counterTargetSlot, e.slot, label + ': the target is the caster\'s own slot')
      assert.ok(GORILLA_RIOT_CAST_IDS.includes(next.skillId), label + ': the counter carries a Riot Shot id')
      assert.equal(next.counterOwnCasts, own, label + ': the counter was declared with this many own casts made')
      assert.ok(gorillaCounterArmed(own), label + ': a counter before the sixth own cast')
      assert.equal(next.hits.length, 1, label + ': a counter hits exactly one target')
      assert.equal(next.hits[0].slot, e.slot)
      assert.ok(next.hits[0].damage > 0, label + ': a counter that dealt nothing')
      assert.equal(next.hits[0].crit, false, label + ': the modelled Gorilla never crits (assumption A2)')
    }
    // The receipts say the same thing as the walk.
    assert.deepEqual(rc.counterHitsBySide, [counters.filter(e => e.side === 0).length, counters.filter(e => e.side === 1).length], label + ' hits by side')
    assert.equal(rc.hitsBeforeArming, walk.beforeArming, label + ' hits before arming')
    assert.equal(rc.noTarget, walk.refused.length, label + ' refused triggers')
    for (const e of walk.refused) {
      assert.equal(e.slot, 7, label + ': only a caster that cannot be hit is refused here')
      assert.ok(!counters.some(c => c.t === e.t && c.counterTargetSide === e.side && c.counterTargetSlot === 7), label + ': a refused trigger was redirected to the drone')
    }
    assert.ok(!counters.some(c => c.counterTargetSlot === 7), label + ': a counter targeted the drone')
    // A cast that damaged the Gorilla while it was not armed never produced a counter: the
    // equality above already says no counter is unaccounted for, and this says such hits exist.
    const unarmed = armingView(r.trace).unarmedHits
    assert.ok(unarmed.length > 0, label + ': no hit ever found the Gorilla unarmed')
    for (const { own } of unarmed) assert.ok(!gorillaCounterArmed(own))
    // A counter hit on a Gorilla responder goes through the recorder and is refused there, so the
    // number of counter hits that landed on a Gorilla is the number the guard suppressed. No
    // counter in the trace is answered by another counter: every counter above was matched to a
    // plain cast, and a counter event is never a trigger in the walk.
    const onGorilla = counters.filter(c => c.hits[0].slot === 6).length
    assert.equal(rc.recursionSuppressed, onGorilla, label + ' suppressed counter hits')
  }
  // The arming boundary is exact where it can be seen: a single-row Gorilla's own casts are
  // 1, 2, 3 ... on a 1,500 ms clock, so a count that is off by one moves the first counter.
  const single = run(singleRow, 'v4.1', BOTH(), { m: longModel, runsN: 1 })
  const view = armingView(single.trace)
  assert.ok(view.counters.length > 0)
  assert.equal(view.counters[0].t, 9000, 'the first counter is declared with the sixth own cast made')
  assert.equal(view.counters[0].own, GORILLA_COUNTER_ARMING_OWN_CASTS)
  assert.equal(view.counters[0].evOwn, GORILLA_COUNTER_ARMING_OWN_CASTS)
  assert.deepEqual([...new Set(view.counters.map(c => c.own))].sort((a, b) => a - b).slice(0, 1), [GORILLA_COUNTER_ARMING_OWN_CASTS])
  const ownTimes = ownCastEvents(single).map(e => e.t)
  assert.deepEqual(ownTimes, [1500, 3000, 4500, 6000, 7500, 9000, 10500, 12000, 13500])
  // The hit at 8,000 ms found the Gorilla with five own casts and produced nothing; the one at
  // 9,000 ms found it with six.
  assert.ok(view.unarmedHits.some(h => h.t === 8000 && h.own === 5), 'the hit before the sixth own cast')
  assert.ok(!view.unarmedHits.some(h => h.t >= 9000), 'a hit after the sixth own cast was treated as unarmed')
  // A Gorilla carrying all four rows reaches six own casts with its second beat (4 + 4), so its
  // first counter is the first hit after 3,000 ms.
  assert.equal(counterEvents(run(pairs[1], 'v4.1', BOTH(), { runsN: 1 }))[0].t, 3000)
  assert.equal(counterEvents(run(pairs[0], 'v4.1', BOTH(), { runsN: 1 }))[0].t, 3200)
})

test('the counter\'s damage lands in the support accumulators and result.damage keeps five rows a side', () => {
  for (const [pair, m] of [...pairs.map(p => [p, model]), [duel, model], [singleRow, longModel]]) {
    const r = run(pair, 'v4.1', BOTH(), { m, runsN: 1 })
    const label = pair.name
    assertShapeAndConservation(r, label)
    assert.deepEqual(r.damage.map(row => row.length), [5, 5], label)
    assert.equal(Object.keys(r).join(','), KEYS_V41_COUNTER, label)
    // One run, no drone: what the Gorilla's casts and counters add up to is exactly what its
    // side's support accumulator carries. In the duel a counter can land on the enemy Gorilla, so
    // the other side's support term carries it too.
    const rc = receipt(r)
    for (const side of [0, 1]) {
      const mine = r.trace.filter(e => e.slot === 6 && e.side === side).flatMap(e => e.hits)
      closeTo(sum(mine, h => h.damage), r.damageSupport[side], label + ' Gorilla damage against damageSupport side ' + side)
      if (pair === duel) assert.ok(mine.some(h => h.slot === 6), 'the duel never hit the enemy Gorilla')
      // Ruling A: the Gorilla's row is everything the Gorilla dealt, its casts and its counters.
      // One run, so the trace is the whole fight and the sum is exact.
      assert.equal(r.damageGorilla[side], sum(mine, h => h.damage), label + ' damageGorilla side ' + side)
      // The receipt keeps the counter part apart: what is left of the row once the casts are taken
      // off is what the receipt reports as counter damage.
      const casts = r.trace.filter(e => e.slot === 6 && e.side === side && !isCounter(e)).flatMap(e => e.hits)
      closeTo(r.damageGorilla[side] - sum(casts, h => h.damage), rc.counterDamageBySide[side], label + ' counter part of damageGorilla side ' + side)
    }
    for (const side of [0, 1]) {
      const counters = counterEvents(r).filter(e => e.side === side)
      closeTo(sum(counters.flatMap(e => e.hits), h => h.damage), rc.counterDamageBySide[side], label + ' counter damage receipt side ' + side)
    }
    assert.equal(rc.counterHitsBySide[0] + rc.counterHitsBySide[1], counterEvents(r).length)
  }
  // The counter adds to the support term the cast arm already had, and to nothing else: a
  // five-run result differs from the cast arm in damageSupport / takenSupport and in the hp the
  // trace carries, and its hero rows keep their shape.
  const cast = run(duel, 'v4.1', ON())
  const both = run(duel, 'v4.1', BOTH())
  assert.deepEqual(both.damage.map(row => row.length), cast.damage.map(row => row.length))
  for (const j of [0, 1]) assert.ok(both.damageSupport[j] > cast.damageSupport[j], 'side ' + j + ' support damage did not grow')
  assertShapeAndConservation(both, 'duel five runs')
  // Over five runs the row is a mean and the receipt a total, so the receipt's counter damage is
  // a part of what the row sums to, never more than it.
  const rc = receipt(both)
  for (const j of [0, 1]) assert.ok(both.damageGorilla[j] * runs >= rc.counterDamageBySide[j], 'side ' + j + ' counter damage exceeds the Gorilla row')
  assert.ok(rc.counterDamageBySide[0] + rc.counterDamageBySide[1] > 0, 'the duel never countered in five runs')
})

test('a counter writes no scheduler slot and draws only from the counter stream', () => {
  // No scheduler slot: the Gorilla's own casts are where the cast arm put them, and a counter is
  // never a cast - it is the event after the cast that triggered it, at that cast's timestamp.
  for (const [pair, m] of [...pairs.map(p => [p, model]), [duel, model], [singleRow, longModel], [dronePair, longModel]]) {
    const cast = run(pair, 'v4.1', ON(), { m, runsN: 1 })
    const both = run(pair, 'v4.1', BOTH(), { m, runsN: 1 })
    const own = r => r.trace.filter(e => e.slot === 6 && !isCounter(e)).map(e => [e.t, e.skillId])
    assert.deepEqual(own(both), own(cast), pair.name + ': the counter moved the Gorilla\'s own casts')
    const plainTimes = new Set(both.trace.filter(e => !isCounter(e)).map(e => e.t))
    for (const c of counterEvents(both)) assert.ok(plainTimes.has(c.t), pair.name + ': a counter at a moment no cast happened')
    assert.equal(both.trace.filter(e => isCounter(e) && e.slot === 6).length, counterEvents(both).length)
  }
  // Only the counter stream: a detached copy of the core hands back both streams' final state.
  // The main one is where the cast arm left it (the counter drew nothing from it), and the
  // counter one has advanced by exactly two draws per counter hit - the crit roll and the spread
  // - while the cast arm left it at its seed.
  const step = s => (Math.imul(1664525, s) + 1013904223) >>> 0
  for (const [pair, m] of [...pairs.map(p => [p, model]), [duel, model], [singleRow, longModel], [dronePair, longModel], [pairWithoutAttack, model]]) {
    const initial = Math.imul(((m.seed || 1) >>> 0) ^ 0x9e3779b9, 0x85ebca6b) >>> 0
    const qa = extra => qaSimulate4(pair.a, pair.b, m, runs, { ...runOpts, gorillaCounterQa: true, ...extra })
    const cast = qa(ON())
    const both = qa(BOTH())
    assert.equal(cast.gorillaCounterQa.counter, initial, pair.name + ': the cast arm drew from the counter stream')
    assert.equal(both.gorillaCounterQa.main, cast.gorillaCounterQa.main, pair.name + ': the counter drew from the main stream')
    const rc = receipt(both)
    const draws = 2 * (rc.counterHitsBySide[0] + rc.counterHitsBySide[1])
    let s = initial
    for (let i = 0; i < draws; i++) s = step(s)
    assert.equal(both.gorillaCounterQa.counter, s, pair.name + ': the counter stream advanced by ' + draws + ' draws')
    // The QA line is the only difference, so the result is otherwise the committed core's.
    const { gorillaCounterQa, ...rest } = both
    assert.equal(JSON.stringify(rest), JSON.stringify(simulate4(pair.a, pair.b, m, runs, { ...runOpts, ...BOTH() })), pair.name + ' QA copy differs from the committed core')
  }
})

test('the family rules are the module\'s: the double gate, the normal row, the arming count', () => {
  const map = registered()
  const ids = GORILLA_RIOT_CAST_IDS
  assert.deepEqual(gorillaCounterRegistrationIds({ gorillaCast: true, gorillaRatios: map, gorillaCounter: true }), ids)
  // Every one of the three is required, and each is a strict true.
  assert.equal(gorillaCounterRegistrationIds({ gorillaRatios: map, gorillaCounter: true }), null)
  assert.equal(gorillaCounterRegistrationIds({ gorillaCast: true, gorillaCounter: true }), null)
  assert.equal(gorillaCounterRegistrationIds({ gorillaCast: true, gorillaRatios: map }), null)
  assert.equal(gorillaCounterRegistrationIds({ gorillaCast: true, gorillaRatios: measuredGorillaRiotCastRatios(), gorillaCounter: true }), null, 'a hand-written map is not a registration')
  for (const value of [undefined, null, false, 0, 1, 'true', {}]) {
    assert.equal(gorillaCounterRegistrationIds({ gorillaCast: value, gorillaRatios: map, gorillaCounter: true }), null, 'cast=' + String(value))
    assert.equal(gorillaCounterRegistrationIds({ gorillaCast: true, gorillaRatios: map, gorillaCounter: value }), null, 'counter=' + String(value))
  }
  // The normal row: a Gorilla's compiled Riot Shot rows, and nothing else. `heroSkills[1000000]`
  // does not exist, which is why the Adam mechanism's own lookup would skip this unit by name.
  const side = pairs[0].b
  const armed = supportOf(side, { gorillaCast: true, gorillaRatios: map }).find(u => u.slot === 6)
  const inert = supportOf(side).find(u => u.slot === 6)
  assert.deepEqual(gorillaCounterNormalRowsOf(armed, ids), [0, 1, 2, 3])
  assert.deepEqual(gorillaCounterNormalRowsOf(inert, ids), [], 'a Gorilla without compiled rows is not a responder')
  assert.deepEqual(gorillaCounterNormalRowsOf(armed, null), [])
  assert.deepEqual(gorillaCounterNormalRowsOf({ ...armed, id: 50006 }, ids), [], 'a hero in the Gorilla slot is not a responder')
  assert.deepEqual(gorillaCounterNormalRowsOf({ ...armed, slot: 7 }, ids), [])
  assert.deepEqual(gorillaCounterNormalRowsOf({ ...armed, skills: [{ id: 800004, ratio: 0, enemyCount: 1 }, { id: 800023, ratio: 2, enemyCount: 1 }] }, ids), [], 'a row without a ratio or outside the family')
  // The arming count, from the wire: six own casts.
  assert.equal(GORILLA_COUNTER_ARMING_OWN_CASTS, 6)
  assert.equal(gorillaCounterArmed(0), false)
  assert.equal(gorillaCounterArmed(5), false)
  assert.equal(gorillaCounterArmed(6), true)
  assert.equal(gorillaCounterArmed(12), true)
  assert.equal(GORILLA_UNIT_ID, 1000000)
  assert.equal(GORILLA_COUNTER_TARGET_RULE, 'triggering-caster')
  // Nothing under src/ turns the counter on: the option is the caller's, and the only reader of
  // the option in the engine is the gate above. One named file is exempt (ruling B of
  // 2026-12-31): src/simulator-gorilla-cast.js is the Simulator page's own switch, which the
  // owner asked to pass gorillaCast and gorillaCounter together behind one control. It is a
  // caller, not the engine - it passes the option only when the projection handed back a
  // registration, and tests/simulator-gorilla-cast-display.node.mjs pins that - and no engine
  // file is exempt.
  const SWITCH = 'simulator-gorilla-cast.js'
  const PASSES = /gorillaCounter\s*:\s*true/
  // Every source file under src/, not just the top level. src/.build is the bundler's output
  // directory - generated from the files walked here - so it is the one directory skipped.
  const BUILD_DIR = '.build'
  const sources = []
  const walk = (dir, rel) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) { if (entry.name !== BUILD_DIR) walk(new URL(entry.name + '/', dir), rel + entry.name + '/') }
      else if (entry.isFile() && /\.(js|mjs)$/.test(entry.name)) sources.push(rel + entry.name)
    }
  }
  walk(new URL('../src/', import.meta.url), '')
  // The reach is what the earlier version of this loop lacked, so pin it: src/dict's 29 files are
  // walked, and the count cannot quietly fall back to the top level.
  assert.ok(sources.some(p => p.startsWith('dict/')), 'the scan does not reach src/dict/')
  assert.ok(sources.length >= 222, 'the scan reached only ' + sources.length + ' files under src/')
  const passing = []
  for (const path of sources) {
    const text = readFileSync(new URL('../src/' + path, import.meta.url), 'utf8')
    if (PASSES.test(text)) passing.push(path)
    if (path === SWITCH) continue
    assert.ok(!PASSES.test(text), path + ' turns the counter on')
  }
  // The exemption is one file and no more: the switch is the only file under src/ that passes the
  // option, so a second file that started passing it would fail here whatever it is called.
  assert.deepEqual(passing, [SWITCH], 'the files under src/ that pass the counter option')
})

test('the counter arm is pinned: the whole result and trace of every fixture pair, by hash', () => {
  for (const [pair, m] of [...pairs.map(p => [p, model]), [duel, model], [singleRow, longModel], [dronePair, longModel], [pairWithoutAttack, model]]) {
    const r = run(pair, 'v4.1', BOTH(), { m })
    assert.equal(sha256(JSON.stringify(r)), COUNTER_NOW[pair.name], pair.name)
    assert.equal(sha256(JSON.stringify(r, withoutGorillaDamage)), COUNTER[pair.name], pair.name + ' without damageGorilla')
    assert.equal(sha256(JSON.stringify(r.trace)), COUNTER_TRACE[pair.name], pair.name + ' trace')
  }
})
