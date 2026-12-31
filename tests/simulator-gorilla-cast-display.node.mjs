// WL-GORILLA-DISPLAY: the Simulator page's Gorilla cast switch, the additive `result.damageGorilla`
// it reports, and the damage-table row that shows it.
//
// What these tests hold. Off - which is every page load - the switch contributes no engine option
// at all, so both engines return the result they returned at cf81689 and the damage table is the
// table it was, byte for byte. On, the measured table goes through the projection, the engine
// gains exactly one result key, and that key is what the slot-6 casts on the trace dealt. A
// projection that refuses leaves the engine options empty and names its reason.
//
// The definition of `damageGorilla[j]` this file pins: the damage of the hits the slot-6 unit of
// side j landed, summed over the runs and divided by their number - the same `dmg` the support
// accumulator takes, so a part of a hit a shield took counts, as it does there. The trace keeps
// the first run only, so with one run it is the whole fight and the identity is exact; with more
// runs the result is the mean of the same sum. Since Step 3 (ruling A of 2026-12-31) the Gorilla's
// counter hits count as well: the row is everything the Gorilla dealt, and the counter receipt
// keeps that part apart.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { simulate4WithEngine } from '../src/sim41.js'
import { short, simStats } from '../src/stats.js'
import { skillModel } from '../src/dict/skillmodel.js'
import {
  GORILLA_RIOT_CAST_IDS, GORILLA_RIOT_CAST_RATIOS, REASON, projectGorillaRiotCastRatios,
  gorillaRatioRegistrationIds, gorillaRatioRegistrationReason,
} from '../src/sim41-gorilla-riot-cast.js'
import { resolveGorillaCast, simulatorGorillaCastCopy, simulatorGorillaCastHtml } from '../src/simulator-gorilla-cast.js'
import { pairs, model, runs, runOpts } from '../scripts/fixtures/gorilla-riot-cast-step2.mjs'

const sha256 = v => createHash('sha256').update(v).digest('hex')
const sum = (arr, f) => arr.reduce((t, v) => t + f(v), 0)
const engines = ['v4', 'v4.1']
const run = (pair, engineVersion, extra, runsN = runs) =>
  simulate4WithEngine(pair.a, pair.b, model, runsN, { ...runOpts, engineVersion, ...extra })
const withoutGorillaDamage = (k, v) => (k === 'damageGorilla' ? undefined : v)
// The fixture's records carry no names; the damage table titles each row with its unit's name.
const named = pair => [pair.a, pair.b].map((side, j) => ({
  ...side, name: j ? 'Right' : 'Left', gorilla: side.gorilla ? { ...side.gorilla, name: (j ? 'Right' : 'Left') + ' Gorilla' } : undefined,
}))
const sideOf = pair => (pair.name === 'gorilla-defends' ? 1 : 0)
const closeTo = (a, b, label) => assert.ok(Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b)), label + ': ' + a + ' vs ' + b)
// Each unit is listed in the damage and damage-taken columns, in that order.
const values = (html, side, name) => html.split('<div class="gs-cell ' + side + '" title="' + name + '">')
  .slice(1).map(cell => cell.match(/<div class=gs-body><b>([^<]*)<\/b>/)?.[1])

const KEYS_V4 = 'wins,runs,seconds,damage,damageSupport,taken,takenSupport,troops,troopsStart,trace,series'
const KEYS_V41 = KEYS_V4 + ',engineExperiment'
const KEYS_ON_V4 = KEYS_V4.replace('damageSupport,', 'damageSupport,damageGorilla,')
const KEYS_ON_V41 = KEYS_ON_V4 + ',engineExperiment'

// The whole result both engines returned at cf81689 with the switch off, with trace, taken,
// support, troops and bucketMs all on. The same fixture and the same numbers
// tests/sim41-gorilla-riot-cast-step2.node.mjs pins; a moved result is a moved random stream.
const OFF = {
  'gorilla-defends/v4': '40d4188307489da2c54c8beedfaaad83c97238724b30b85cfb9825e23ae281d7',
  'gorilla-defends/v4.1': '6ddae4faa1c9fcbfede35cb799ac2a44d71a4a865227c3c0a24d2aa5de6b84d7',
  'gorilla-attacks/v4': '68362be834f06c7ac44cd9a8854d7fba8c779dce86ecea5478de584d6d3f331f',
  'gorilla-attacks/v4.1': '096f143fc890a2a52f088178e1ded0a071aa1d3c5db553106a8a22f744656fca',
}
// The same fixture with the flag on and the measured table registered, as cf81689 returned it:
// what every field but `damageGorilla` must still be.
const ON_BEFORE = {
  'gorilla-defends/v4': 'dd298ec29fee26d32406fbee0181cabc1336f704a8010a18db8bdfd9c3066d87',
  'gorilla-defends/v4.1': '6d344ffab88208add4944891a2169af319574b291d899ce65e099061983306e4',
  'gorilla-attacks/v4': '243e892889b00430d95b267bcb9127b6fb1164a934aefe4a8c773ee97542a2a5',
  'gorilla-attacks/v4.1': 'd03d5700fecbd54412761855138bae7e28667c19734dd0fb75b7470d01a3deda',
}
// The damage table the page drew at cf81689 for the off result, per fixture (the same in both
// engines).
const PAGE_OFF = {
  'gorilla-defends': '7ff47c893402081445c9a99baaa57df81feab6795eb50d3071d1bc1f79bde2e5',
  'gorilla-attacks': '54147bb15371d76555dbce4e926a3fe5059ad3834cb091aaed90d561c8991991',
}

test('the switch is off unless it is exactly on, and off leaves result and damage table byte-identical to cf81689', () => {
  for (const value of [undefined, null, false, 0, 1, 'true', {}]) {
    assert.deepEqual(resolveGorillaCast(value), { opts: {}, reason: null }, String(value))
  }
  // Off, the projection is not even asked.
  let asked = 0
  const off = resolveGorillaCast(false, () => { asked++; return { ratios: null, reason: 'asked' } })
  assert.deepEqual(off, { opts: {}, reason: null })
  assert.equal(asked, 0)
  for (const pair of pairs) {
    for (const engine of engines) {
      const key = `${pair.name}/${engine}`
      const r = run(pair, engine, off.opts)
      assert.equal(sha256(JSON.stringify(r)), OFF[key], key)
      assert.equal(Object.hasOwn(r, 'damageGorilla'), false, key + ' grew a key')
      assert.equal(Object.keys(r).join(','), engine === 'v4' ? KEYS_V4 : KEYS_V41, key)
      assert.equal(sha256(simStats(named(pair), r)), PAGE_OFF[pair.name], key + ' damage table')
    }
  }
})

test('the switch on registers the measured table and reports damageGorilla, which is what the slot-6 casts on the trace dealt', () => {
  const { opts, reason } = resolveGorillaCast(true)
  assert.equal(reason, null)
  assert.equal(opts.gorillaCast, true)
  // The counter opt-in travels with the switch; Step 3's engine reads it, and the counter arm is
  // what the next test pins.
  assert.equal(opts.gorillaCounter, true)
  assert.deepEqual(gorillaRatioRegistrationIds(opts.gorillaRatios), GORILLA_RIOT_CAST_IDS)
  assert.equal(gorillaRatioRegistrationReason(opts.gorillaRatios), null)
  assert.deepEqual(JSON.parse(JSON.stringify(opts.gorillaRatios)), GORILLA_RIOT_CAST_RATIOS)
  // What these runs pin is the cast arm: the switch's options without the counter opt-in, so
  // nothing here depends on a counter the engine may or may not read.
  const cast = { gorillaCast: opts.gorillaCast, gorillaRatios: opts.gorillaRatios }
  for (const pair of pairs) {
    const side = sideOf(pair)
    for (const engine of engines) {
      const key = `${pair.name}/${engine}`
      const r = run(pair, engine, cast)
      // Nothing but the new key moved.
      assert.equal(sha256(JSON.stringify(r, withoutGorillaDamage)), ON_BEFORE[key], key + ' without damageGorilla')
      assert.equal(Object.keys(r).join(','), engine === 'v4' ? KEYS_ON_V4 : KEYS_ON_V41, key)
      assert.deepEqual(r.damage.map(row => row.length), [5, 5], key + ' damage rows')
      assert.deepEqual(r.damageGorilla.map(Number.isFinite), [true, true], key + ' two finite numbers')
      assert.equal(r.damageGorilla[1 - side], 0, key + ' the side without a Gorilla')
      // One run: the trace is the whole fight, so the mean is the sum on it.
      const one = run(pair, engine, cast, 1)
      const hits = one.trace.filter(e => e.slot === 6 && e.side === side).flatMap(e => e.hits)
      assert.ok(hits.length > 0, key + ' no slot-6 hit on the trace')
      assert.equal(one.damageGorilla[side], sum(hits, h => h.damage), key + ' damageGorilla against the trace')
      // This fixture has no drone, so the support accumulator carries the same hits and nothing else.
      assert.equal(one.damageSupport[side], one.damageGorilla[side], key + ' damageSupport')
      assert.ok(r.damageGorilla[side] > 0 && r.damageGorilla[side] <= r.damageSupport[side], key + ' over the runs')
      // The damage table shows the number in the Gorilla's row, where it showed the unknown dash.
      const html = simStats(named(pair), r)
      const name = (side ? 'Right' : 'Left') + ' Gorilla'
      assert.deepEqual(values(html, side ? 'b' : 'a', name), [short(r.damageGorilla[side]), short(r.takenSupport[side])], key + ' row')
      assert.doesNotMatch(html, new RegExp('title="' + name + '">\\s*<div class=gs-face>[^]*?<b>—</b>'), key + ' row still unknown')
    }
  }
})

test('the switch carries the counter opt-in: the Gorilla row is casts and counters together, and the receipt keeps the counter part', () => {
  const { opts, reason } = resolveGorillaCast(true)
  assert.equal(reason, null)
  assert.equal(opts.gorillaCounter, true)
  const cast = { gorillaCast: opts.gorillaCast, gorillaRatios: opts.gorillaRatios }
  for (const pair of pairs) {
    const side = sideOf(pair)
    // V4 has no counter mechanism, so there the option leaves the cast arm exactly where it was.
    assert.equal(JSON.stringify(run(pair, 'v4', opts)), JSON.stringify(run(pair, 'v4', cast)), pair.name + '/v4')
    // V4.1, one run: the trace is the whole fight. Every slot-6 hit of the Gorilla's side is in
    // the row, and what the casts do not account for is what the receipt calls counter damage.
    const one = run(pair, 'v4.1', opts, 1)
    const isCounter = e => e.modeledTrigger === 'gorilla-riot-counter'
    const all = one.trace.filter(e => e.slot === 6 && e.side === side).flatMap(e => e.hits)
    const casts = one.trace.filter(e => e.slot === 6 && e.side === side && !isCounter(e)).flatMap(e => e.hits)
    const counters = one.trace.filter(e => e.slot === 6 && e.side === side && isCounter(e)).flatMap(e => e.hits)
    assert.ok(counters.length > 0, pair.name + ' no counter on the trace')
    assert.equal(one.damageGorilla[side], sum(all, h => h.damage), pair.name + ' damageGorilla, casts and counters')
    assert.equal(one.damageGorilla[1 - side], 0, pair.name + ' the side without a Gorilla')
    const receipt = one.engineRules.gorillaCounter
    closeTo(one.damageGorilla[side] - sum(casts, h => h.damage), receipt.counterDamageBySide[side], pair.name + ' counter part')
    closeTo(sum(counters, h => h.damage), receipt.counterDamageBySide[side], pair.name + ' counter hits against the receipt')
    assert.equal(receipt.counterHitsBySide[side], counters.length, pair.name + ' counter hit count')
    // Five runs: the row is a mean and the receipt a total, so the receipt's part is never more
    // than what the row sums to.
    const five = run(pair, 'v4.1', opts)
    assert.ok(five.damageGorilla[side] * runs >= five.engineRules.gorillaCounter.counterDamageBySide[side], pair.name + ' counter part exceeds the row')
    // The damage table shows the total.
    const name = (side ? 'Right' : 'Left') + ' Gorilla'
    assert.deepEqual(values(simStats(named(pair), five), side ? 'b' : 'a', name), [short(five.damageGorilla[side]), short(five.takenSupport[side])], pair.name + ' row')
  }
})

test('damageGorilla is the Gorilla alone: the drone keeps its own share of damageSupport', () => {
  const { opts } = resolveGorillaCast(true)
  const cast = { gorillaCast: opts.gorillaCast, gorillaRatios: opts.gorillaRatios }
  // Side A carries the drone, side B the Gorilla, and the drone's first cast is at 9,000 ms, so
  // this fight is longer than the fixture's six seconds.
  const pair = { name: 'gorilla-defends-with-drone', a: { ...pairs[0].a, droneUnit: { id: 1000, level: 100, attack: 70000, skills: [{ slot: 1, skillId: 700105, skillLv: 34 }] } }, b: pairs[0].b }
  for (const engine of engines) {
    const one = simulate4WithEngine(pair.a, pair.b, { ...model, cap: 12 }, 1, { ...runOpts, engineVersion: engine, ...cast })
    const gorillaHits = one.trace.filter(e => e.slot === 6).flatMap(e => e.hits)
    const droneHits = one.trace.filter(e => e.slot === 7).flatMap(e => e.hits)
    assert.ok(gorillaHits.length > 0, engine + ' the Gorilla dealt nothing')
    assert.ok(droneHits.length > 0 && sum(droneHits, h => h.damage) > 0, engine + ' the drone dealt nothing')
    // Each side's support accumulator carries its own unit and nothing else.
    assert.equal(one.damageGorilla[1], sum(gorillaHits, h => h.damage), engine + ' damageGorilla')
    assert.equal(one.damageGorilla[0], 0, engine + ' the drone counted as a Gorilla')
    closeTo(one.damageSupport[0], sum(droneHits, h => h.damage), engine + ' damageSupport, drone side')
    closeTo(one.damageSupport[1], one.damageGorilla[1], engine + ' damageSupport, Gorilla side')
  }
})

// A shown cell back to a number, so a row can be checked against the engine's own arithmetic.
const shown = text => (text === '—' ? null : /M$/.test(text) ? parseFloat(text) * 1e6 : Number(text.replace(/,/g, '')))

test('a side that carries both the Gorilla and a drone shows each of them alone, and the rows sum to the total', () => {
  const { opts } = resolveGorillaCast(true)
  const side = 1
  // The Gorilla and the drone on the same side, which a real lineup can do. The drone's first cast
  // is at 9,000 ms, so the fight has to run past the fixture's six seconds for both to land.
  const droneUnit = { id: 1000, level: 100, attack: 70000, skills: [{ slot: 1, skillId: 700105, skillLv: 34 }] }
  const pair = { name: 'gorilla-defends-same-side-drone', a: pairs[0].a, b: { ...pairs[0].b, droneUnit } }
  const gorillaName = 'Right Gorilla'
  for (const engine of engines) {
    const one = simulate4WithEngine(pair.a, pair.b, { ...model, cap: 12 }, 1, { ...runOpts, engineVersion: engine, ...opts })
    assert.ok(one.damageGorilla[side] > 0, engine + ' the Gorilla dealt nothing')
    const droneHits = one.trace.filter(e => e.side === side && e.slot === 7).flatMap(e => e.hits)
    const droneOnly = sum(droneHits, h => h.damage)
    assert.ok(droneHits.length > 0 && droneOnly > 0, engine + ' the drone dealt nothing')
    // The engine itself puts both units in one support accumulator, which is what the row must split.
    closeTo(one.damageSupport[side], one.damageGorilla[side] + droneOnly, engine + ' damageSupport is the two units together')

    const heroes = (pair.b.heroes || []).map((h, k) => 'Hero' + k)
    const sides = named(pair).map((s, j) => (j ? { ...s, heroes: (s.heroes || []).map((h, k) => ({ ...h, name: heroes[k] })) } : s))
    const html = simStats(sides, one)
    const [gorillaShown] = values(html, 'b', gorillaName)
    const [droneShown] = values(html, 'b', '无人机')
    assert.ok(gorillaShown && droneShown, engine + ' a row is missing: ' + gorillaShown + ' / ' + droneShown)
    assert.ok(Math.abs(shown(gorillaShown) - one.damageGorilla[side]) <= 1, engine + ' Gorilla row: ' + gorillaShown)
    assert.ok(Math.abs(shown(droneShown) - droneOnly) <= 1, engine + ' drone row must be the drone alone: ' + droneShown + ' vs ' + droneOnly)
    // Nothing counted twice, nothing dropped: the two bands together are the side's support damage.
    assert.ok(Math.abs(shown(gorillaShown) + shown(droneShown) - one.damageSupport[side]) <= 2, engine + ' rows against damageSupport')
    // And the whole table: every hero row plus the Gorilla plus the drone is everything the side
    // dealt. The fixture's heroes are unnamed, so name them for the row lookup.
    const shownHeroes = heroes.map(n => shown(values(html, 'b', n)[0]))
    const heroTotal = (pair.b.heroes || []).reduce((t, _h, k) => t + one.damage[side][k], 0)
    assert.ok(shownHeroes.every(Number.isFinite), engine + ' a hero row is unknown')
    assert.ok(Math.abs(shownHeroes.reduce((t, v) => t + v, 0) - heroTotal) <= heroes.length, engine + ' hero rows against the engine')
    assert.ok(Math.abs(shownHeroes.reduce((t, v) => t + v, 0) + shown(gorillaShown) + shown(droneShown) - (heroTotal + one.damageSupport[side])) <= heroes.length + 2, engine + ' the side total is not the sum of its rows')
  }
})

test('a refused projection leaves the switch without effect, and the page copy names the reason', () => {
  // What the page does with a refusal: no engine option, and the reason the projection gave.
  const named1 = REASON.casts + ':800005'
  assert.deepEqual(resolveGorillaCast(true, () => ({ ratios: null, reason: named1 })), { opts: {}, reason: named1 })
  // A projection that hands back no registration at all is not a reason to pass the flag either,
  // whatever it says its reason is.
  assert.deepEqual(resolveGorillaCast(true, () => ({ ratios: null, reason: null })), { opts: {}, reason: REASON.unvalidated })
  assert.deepEqual(resolveGorillaCast(true, () => null), { opts: {}, reason: REASON.unvalidated })
  // The real projection, refusing a table it does not validate and a dictionary row that moved.
  const extra = resolveGorillaCast(true, projectGorillaRiotCastRatios, { ...GORILLA_RIOT_CAST_RATIOS, 800023: 1 })
  assert.deepEqual(extra, { opts: {}, reason: REASON.unregistered + ':800023' })
  const row = skillModel['800005'], casts = row.casts
  try {
    row.casts = casts + 1
    assert.deepEqual(resolveGorillaCast(true), { opts: {}, reason: REASON.casts + ':800005' })
  } finally {
    row.casts = casts
  }
  assert.equal(resolveGorillaCast(true).reason, null, 'the table is back where it was')
  // A refused switch runs the engine the way an off switch does, and so does a caller that
  // ignored the refusal and passed the flag with the nothing the projection handed back.
  const refused = resolveGorillaCast(true, () => ({ ratios: null, reason: named1 }))
  for (const pair of pairs) {
    for (const engine of engines) {
      const key = `${pair.name}/${engine}`
      for (const [label, extra] of [['refused', refused.opts], ['flag with no registration', { gorillaCast: true, gorillaRatios: null }]]) {
        const r = run(pair, engine, extra)
        assert.equal(sha256(JSON.stringify(r)), OFF[key], key + ' ' + label)
        assert.equal(Object.hasOwn(r, 'damageGorilla'), false, key + ' ' + label)
        assert.equal(sha256(simStats(named(pair), r)), PAGE_OFF[pair.name], key + ' ' + label + ' damage table')
      }
    }
  }
  // The page never shows the internal key. `named1` is a build-level validation slug with a
  // dictionary row id appended, and no language may leak it, its slug, or anything shaped like one.
  const internalKey = /[a-z]+(?:-[a-z]+)+(?::\d+)?/
  const reasons = [...Object.values(REASON), ...Object.values(REASON).map(r => r + ':800005')]
  for (const language of ['zh', 'en', 'de']) {
    const line = simulatorGorillaCastCopy(language).refused(named1)
    assert.ok(!line.includes(named1), language + ' leaks the refusal key: ' + line)
    assert.ok(!line.includes(REASON.casts), language + ' leaks the slug: ' + line)
    assert.ok(!/\d{6}/.test(line), language + ' leaks a numeric id: ' + line)
    assert.ok(line.length > 8, language + ' empty copy: ' + line)
    for (const reason of reasons) {
      const text = simulatorGorillaCastCopy(language).refused(reason)
      assert.ok(!internalKey.test(text), language + ' ' + reason + ' -> ' + text)
      assert.ok(!text.includes(String(reason).split(':')[0]), language + ' ' + reason + ' -> ' + text)
    }
  }
  // Every slug the projection can name maps to a line of its own, so none of them falls through to
  // the raw key, and the three languages are three separate strings.
  const kinds = new Set(Object.values(REASON).map(r => simulatorGorillaCastCopy('en').refused(r)))
  assert.equal(kinds.size, 4, 'refusal copy collapses to one line per kind: ' + [...kinds].join(' | '))
  assert.equal(new Set(['zh', 'en', 'de'].map(l => simulatorGorillaCastCopy(l).refused(REASON.casts))).size, 3)
  // An unknown reason is still readable copy, not the key.
  const unknown = simulatorGorillaCastCopy('en').refused('gorilla-riot-cast-some-future-drift:42')
  assert.ok(!unknown.includes('gorilla-riot-cast'), unknown)
  // The raw key survives where it belongs: the receipt the caller reads.
  assert.equal(resolveGorillaCast(true, () => ({ ratios: null, reason: named1 })).reason, named1)
})

test('the control is off by default and carries its copy in three languages', () => {
  const html = simulatorGorillaCastHtml()
  assert.match(html, /<input type=checkbox id=simGorillaCast>/)
  assert.doesNotMatch(html, /checked/)
  assert.match(html, /<small id=simGorillaCastReason hidden>/)
  const labels = ['zh', 'en', 'de'].map(language => simulatorGorillaCastCopy(language).label)
  assert.equal(new Set(labels).size, 3)
  for (const label of labels) assert.ok(label.length > 0)
  assert.equal(simulatorGorillaCastCopy('fr').label, simulatorGorillaCastCopy('en').label, 'an unknown language falls back')
  assert.match(simulatorGorillaCastCopy('zh').label, /实验/)
  assert.match(simulatorGorillaCastCopy('en').label, /experimental/)
  assert.match(simulatorGorillaCastCopy('de').label, /experimentell/)
  // The control is a labelled row, not a text field: the global `input{flex:1}` must not stretch the
  // checkbox, and the label carries the 44px touch target the neighbouring controls have.
  const page = readFileSync(new URL('../src/page.html', import.meta.url), 'utf8')
  assert.match(page, /\.sim-gorilla-cast input\[type=checkbox\]\s*\{[^}]*flex:\s*none/, 'the checkbox still inherits input{flex:1}')
  assert.match(page, /\.sim-gorilla-cast label\s*\{[^}]*min-height:\s*44px/, 'the switch has no 44px touch target')
})
