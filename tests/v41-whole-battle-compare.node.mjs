// Focused test for the offline whole-battle A/B runner. Synthetic and demo pairs only.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { builtinModel4 } from '../src/sim4.js'
import { makeV41DemoPair } from '../src/sim41.js'
import {
  compareArms,
  deltaOf,
  effectiveOf,
  parseEnvelope,
  stockV4,
  summarize,
  unevaluableReason
} from '../scripts/compare-v41-whole-battle.mjs'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const SCRIPT = 'scripts/compare-v41-whole-battle.mjs'
const pair = makeV41DemoPair({ hero: 'dva' })
const envelope = { pair, runs: 3, seed: 1397, cap: 27, options: { taken: true } }
const emptyRoster = [{ name: 'A', power: 1, heroes: [] }, { name: 'B', power: 1, heroes: [] }]
const runCli = (args, input) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd: ROOT, input, encoding: 'utf8' })
const goodResult = {
  runs: 1,
  wins: [1, 0, 0],
  seconds: 10,
  damage: [[1], [2]],
  taken: [[3], [4]],
  trace: [{ t: 5, side: 0, slot: 1, heroId: 7, skillId: 8, hits: [{}] }]
}

test('parseEnvelope requires an in-range seed and defaults cap and options', () => {
  const env = parseEnvelope(JSON.stringify({ pair: [{}, {}], runs: 2, seed: 1 }))
  assert.equal(env.pair.length, 2)
  assert.equal(env.runs, 2)
  assert.equal(env.seed, 1)
  assert.equal(env.cap, undefined)
  assert.deepEqual(env.options, {})
  assert.deepEqual(effectiveOf(env), { runs: 2, seed: 1, cap: builtinModel4.cap })
})

test('parseEnvelope accepts the seed and cap boundaries', () => {
  for (const seed of [1, 4294967295]) {
    assert.equal(parseEnvelope(JSON.stringify({ pair: [{}, {}], runs: 1, seed })).seed, seed)
  }
  assert.equal(parseEnvelope(JSON.stringify({ pair: [{}, {}], runs: 1, seed: 1, cap: 3600 })).cap, 3600)
})

test('parseEnvelope rejects malformed, unknown and out-of-range envelopes', () => {
  const base = { pair: [{}, {}], runs: 1, seed: 1397 }
  const cases = [
    ['not json', '{'],
    ['empty', ''],
    ['array', '[]'],
    ['unknown key', JSON.stringify({ ...base, extra: 1 })],
    ['pair of one', JSON.stringify({ pair: [{}], runs: 1, seed: 1397 })],
    ['pair entry not an object', JSON.stringify({ pair: [null, {}], runs: 1, seed: 1397 })],
    ['zero runs', JSON.stringify({ ...base, runs: 0 })],
    ['fractional runs', JSON.stringify({ ...base, runs: 1.5 })],
    ['runs above the cap', JSON.stringify({ ...base, runs: 1001 })],
    ['missing seed', JSON.stringify({ pair: [{}, {}], runs: 1 })],
    ['seed zero', JSON.stringify({ ...base, seed: 0 })],
    ['negative seed', JSON.stringify({ ...base, seed: -1 })],
    ['fractional seed', JSON.stringify({ ...base, seed: 1.5 })],
    ['seed above uint32', JSON.stringify({ ...base, seed: 4294967296 })],
    ['non-positive cap', JSON.stringify({ ...base, cap: 0 })],
    ['cap above the bound', JSON.stringify({ ...base, cap: 3601 })],
    ['unknown option', JSON.stringify({ ...base, options: { nope: true } })],
    ['non-boolean option', JSON.stringify({ ...base, options: { taken: 1 } })],
    ['non-array report option', JSON.stringify({ ...base, options: { openedReports: {} } })],
    ['oversized input', '{"pair":[' + ' '.repeat(1 << 20) + ']}']
  ]
  for (const [label, text] of cases) assert.throws(() => parseEnvelope(text), /invalid-input/, label)
})

test('summarize separates the opening actor from the first-run totals', () => {
  const s = summarize(goodResult)
  assert.equal(s.opening.firstActionMs, 5)
  assert.deepEqual(s.opening.firstAction, { side: 0, slot: 1, heroId: 7, skillId: 8 })
  assert.equal(s.firstRun.actions, 1)
  assert.equal(s.firstRun.hits, 1)
  assert.deepEqual(s.grossDamage, [[1], [2]])
  assert.deepEqual(s.grossTaken, [[3], [4]])
  assert.equal(unevaluableReason(s), null)
  const noClock = summarize({ ...goodResult, trace: [{ side: 0, hits: [] }] })
  assert.equal(noClock.opening.firstActionMs, null)
  assert.equal(unevaluableReason(noClock), 'no-opening-time')
  const noHits = summarize({ ...goodResult, trace: [{ t: 5, side: 0, slot: 1, heroId: 7, skillId: 8 }] })
  assert.equal(noHits.firstRun.hits, null)
  assert.equal(unevaluableReason(noHits), 'no-first-run-hits')
  const noActor = summarize({ ...goodResult, trace: [{ t: 5, hits: [] }] })
  assert.equal(noActor.opening.firstAction, null)
  assert.equal(unevaluableReason(noActor), 'no-opening-actor')
})

test('unevaluableReason names each missing piece instead of reading as an unchanged arm', () => {
  const ok = summarize(goodResult)
  assert.equal(unevaluableReason(ok), null)
  assert.equal(unevaluableReason(null), 'no-summary')
  assert.equal(unevaluableReason({ ...ok, runs: 0 }), 'no-run-count')
  assert.equal(unevaluableReason({ ...ok, wins: null }), 'no-win-counters')
  assert.equal(unevaluableReason({ ...ok, seconds: null }), 'no-duration')
  assert.equal(unevaluableReason({ ...ok, grossDamage: [[], []] }), 'no-hero-damage')
  assert.equal(unevaluableReason({ ...ok, firstRun: { ...ok.firstRun, actions: 0 } }), 'no-simulated-actions')
  assert.equal(unevaluableReason({ ...ok, opening: { ...ok.opening, firstAction: null } }), 'no-opening-actor')
})

test('compareArms reports both arms, the effective input and a delta that reconstructs the V4.1 arm', () => {
  const out = compareArms(envelope)
  assert.equal(out.reason, null)
  assert.equal(out.arms.v4.ok, true)
  assert.equal(out.arms['v4.1'].ok, true)
  assert.equal(out.status, out.changed ? 'changed' : 'same')
  // The DVA demo pair exercises the DVA first-attack rule, so the arms must differ at this pin.
  assert.equal(out.changed, true)
  assert.deepEqual(out.effective, { runs: 3, seed: 1397, cap: 27 })
  assert.deepEqual(out.notCompared, ['opening-hp'])
  const v4 = out.arms.v4.summary
  const v41 = out.arms['v4.1'].summary
  assert.equal(v4.runs, 3)
  assert.equal(v41.runs, 3)
  assert.ok(v4.opening.firstActionMs > 0)
  assert.ok(v41.opening.firstAction !== null)
  assert.equal(out.roster.length, 2)
  assert.ok(out.roster.every(side => side.length > 0 && side.every(Number.isSafeInteger)))
  assert.equal(out.delta.wins.side0, v41.wins.side0 - v4.wins.side0)
  assert.equal(out.delta.wins.side1, v41.wins.side1 - v4.wins.side1)
  assert.equal(out.delta.wins.draw, v41.wins.draw - v4.wins.draw)
  assert.equal(out.delta.seconds, v41.seconds - v4.seconds)
  assert.equal(out.delta.opening.firstActionMs, v41.opening.firstActionMs - v4.opening.firstActionMs)
  assert.equal(out.delta.firstRun.actions, v41.firstRun.actions - v4.firstRun.actions)
  assert.equal(out.delta.firstRun.hits, v41.firstRun.hits - v4.firstRun.hits)
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < v4.grossDamage[i].length; j++) {
      assert.ok(Math.abs(v4.grossDamage[i][j] + out.delta.grossDamage[i][j] - v41.grossDamage[i][j]) < 1e-6, `damage ${i}:${j}`)
      assert.ok(Math.abs(v4.grossTaken[i][j] + out.delta.grossTaken[i][j] - v41.grossTaken[i][j]) < 1e-6, `taken ${i}:${j}`)
    }
  }
  assert.equal(out.arms.v4.engine, null)
  assert.equal(out.arms['v4.1'].engine.requested, 'v4.1')
  assert.ok(Array.isArray(out.arms['v4.1'].engine.applied))
})

test('the V4 arm is exactly the stock simulate4 call', () => {
  assert.deepEqual(stockV4(envelope), compareArms(envelope).arms.v4.summary)
})

test('compareArms fails closed when an arm simulates nothing', () => {
  const out = compareArms({ pair: emptyRoster, runs: 1, seed: 1397, options: {} })
  assert.equal(out.status, 'incomplete')
  assert.equal(out.reason, 'arm-not-evaluable')
  assert.equal(out.changed, null)
  assert.equal(out.delta, null)
  assert.equal(out.arms.v4.ok, false)
  assert.equal(out.arms.v4.reason, 'no-hero-damage')
  assert.equal(out.arms['v4.1'].ok, false)
  assert.deepEqual(out.effective, { runs: 1, seed: 1397, cap: builtinModel4.cap })
})

test('deltaOf is zero for identical arms, flags a different opening actor and refuses a shape mismatch', () => {
  const s = summarize(goodResult)
  const same = deltaOf(s, s)
  assert.deepEqual(same.grossDamage, [[0], [0]])
  assert.deepEqual(same.grossTaken, [[0], [0]])
  assert.equal(same.seconds, 0)
  assert.equal(same.opening.firstActionSame, true)
  assert.equal(same.firstRun.actions, 0)
  const otherActor = summarize({ ...goodResult, trace: [{ t: 5, side: 1, slot: 1, heroId: 7, skillId: 8, hits: [{}] }] })
  assert.equal(deltaOf(s, otherActor).opening.firstActionSame, false)
  const otherShape = summarize({ ...goodResult, damage: [[1, 2], [3]] })
  assert.equal(deltaOf(s, otherShape).grossDamage, null)
})

test('the CLI prints one JSON object and exits 0, 2, 3 or 4', () => {
  const evaluated = runCli(['--stdin'], JSON.stringify(envelope))
  assert.equal(evaluated.stderr, '')
  assert.ok(evaluated.status === 0 || evaluated.status === 3)
  const out = JSON.parse(evaluated.stdout)
  assert.equal(out.status, evaluated.status === 3 ? 'changed' : 'same')
  assert.ok(out.arms.v4.summary.grossDamage)
  assert.ok(out.delta)
  assert.deepEqual(out.notCompared, ['opening-hp'])
  const invalid = runCli(['--stdin'], '{')
  assert.equal(invalid.status, 2)
  assert.equal(invalid.stdout, '')
  assert.equal(invalid.stderr, 'invalid-input\n')
  const noSeed = runCli(['--stdin'], JSON.stringify({ pair: emptyRoster, runs: 1 }))
  assert.equal(noSeed.status, 2)
  assert.equal(noSeed.stderr, 'invalid-input\n')
  const usage = runCli([], '')
  assert.equal(usage.status, 2)
  assert.match(usage.stderr, /Usage: node scripts\/compare-v41-whole-battle\.mjs --stdin/)
  const oversized = runCli(['--stdin'], '{"pair":[' + ' '.repeat(1 << 20) + ']}')
  assert.equal(oversized.status, 2)
  assert.equal(oversized.stderr, 'invalid-input\n')
  const incomplete = runCli(['--stdin'], JSON.stringify({ pair: emptyRoster, runs: 1, seed: 1397 }))
  assert.equal(incomplete.status, 4)
  assert.equal(JSON.parse(incomplete.stdout).status, 'incomplete')
})

test('the runner opens no file and the three files carry no report id', () => {
  const source = readFileSync(new URL('../scripts/compare-v41-whole-battle.mjs', import.meta.url), 'utf8')
  assert.ok(!/from\s+['"]node:fs['"]/.test(source))
  assert.ok(!/require\(['"]fs['"]\)/.test(source))
  for (const file of ['../scripts/compare-v41-whole-battle.mjs', '../tests/v41-whole-battle-compare.node.mjs', '../docs/V41-WHOLE-BATTLE-COMPARISON.md']) {
    const text = readFileSync(new URL(file, import.meta.url), 'utf8')
    assert.ok(!/\b\d{19}\b/.test(text), file)
  }
})
