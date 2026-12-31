// The two fixtures the Gorilla counter tests lacked (WL-GORILLA-STEP3-REVIEW, MEDIUM M10/M12) and
// what each one makes visible. Both are read off the trace of one run, and both say first that
// the situation they need actually occurred, so an assertion cannot pass on a fixture that no
// longer reaches it.
//
// - M10: every fixture the Step 3 file runs is single-hit, so "one pending counter per responder
//   per triggering cast" held vacuously. Here one Kimberly volley cast lands four hits on the
//   Gorilla and must still be answered by exactly one counter.
// - M12: no Step 3 fixture has Adam's counter and the Gorilla's counter in one battle, so the
//   isolation between them had only code-level evidence. Here they share a battle: the Gorilla's
//   counter hit on Adam must reach neither Adam's attacker memory nor his pending list, and an
//   Adam counter hit on the Gorilla must not arm a Gorilla counter.
import test from 'node:test'
import assert from 'node:assert/strict'
import { simulate4 as runCore } from '../src/sim41-core.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { measuredGorillaRiotCastRatios, projectGorillaRiotCastRatios } from '../src/sim41-gorilla-riot-cast.js'
import { GORILLA_COUNTER_ARMING_OWN_CASTS } from '../src/sim41-gorilla-riot-counter.js'
import {
  KIMBERLY, BARRAGE, BARRAGE_FIRST_MS, ADAM, TRIGGER_MS, ANSWER_MS, SECOND_MS,
  longModel, runOpts, mixedModel, volleyPair, mixedLineups,
} from '../scripts/fixtures/gorilla-riot-counter-mixed.mjs'

const registered = () => {
  const p = projectGorillaRiotCastRatios(measuredGorillaRiotCastRatios())
  assert.equal(p.reason, null)
  return p.ratios
}
const BOTH = () => ({ gorillaCast: true, gorillaRatios: registered(), gorillaCounter: true })
const isGorillaCounter = e => e.modeledTrigger === 'gorilla-riot-counter'
const isAdamCounter = e => e.modeledTrigger === 'adam-counter-defense'
const isPlainCast = e => !isGorillaCounter(e) && !isAdamCounter(e)

// Every armed triggering cast is answered by exactly one Gorilla counter, the event right after
// it, and no counter stands without one. Returns the two counts.
const gorillaCountersAnswerCasts = (r, label) => {
  const counters = r.trace.filter(isGorillaCounter)
  const own = [0, 0]
  let owed = 0
  for (let i = 0; i < r.trace.length; i++) {
    const e = r.trace[i]
    // A counter of either family is not a cast and triggers nothing here.
    if (!isPlainCast(e)) continue
    if (e.slot === 6) own[e.side]++
    if (!e.hits.some(h => h.slot === 6 && h.damage > 0)) continue
    const responder = 1 - e.side
    if (own[responder] < GORILLA_COUNTER_ARMING_OWN_CASTS || e.slot === 7) continue
    owed++
    const next = r.trace[i + 1]
    assert.ok(next && isGorillaCounter(next), label + ': no counter follows the cast at ' + e.t)
    assert.equal(next.t, e.t, label + ': the counter is not at the triggering cast\'s timestamp')
    assert.equal(next.side, responder, label + ': the responder is not the Gorilla that was hit')
  }
  assert.equal(counters.length, owed, label + ': a counter without a triggering cast, or a triggering cast without its counter')
  return { counters: counters.length, owed }
}
// Every Adam counter answers a plain cast that damaged its responder at the same moment.
const adamCountersAnswerCasts = (r, adamSlot, label) => {
  const counters = r.trace.filter(isAdamCounter)
  for (const e of counters) {
    const before = r.trace[r.trace.indexOf(e) - 1]
    assert.ok(before && isPlainCast(before), label + ': the Adam counter at ' + e.t + ' follows no plain cast')
    assert.equal(before.t, e.t, label + ': the Adam counter at ' + e.t + ' is not at its cast\'s timestamp')
    assert.ok(before.hits.some(h => h.slot === adamSlot && h.damage > 0), label + ': the Adam counter at ' + e.t + ' answers a cast that did not hit him')
  }
  return counters
}

test('a volley that lands several hits on one Gorilla arms exactly one counter', () => {
  const pair = volleyPair()
  const r = simulate4WithEngine(pair.a, pair.b, longModel, 1, { ...runOpts, engineVersion: 'v4.1', ...BOTH() })
  assert.ok(r.engineExperiment.applied.some(x => x.kind === 'kimberly-barrage-volley'), 'the volley projection was not applied')
  const volley = r.trace.filter(e => e.skillId === BARRAGE)
  assert.equal(volley.length, 1, 'the fight holds one volley')
  assert.equal(volley[0].t, BARRAGE_FIRST_MS)
  assert.equal(volley[0].hits.length, 16, 'the volley did not expand into its entries')
  const onGorilla = volley[0].hits.filter(h => h.slot === 6 && h.damage > 0)
  // Not vacuous: the one cast hit the Gorilla more than once.
  assert.equal(onGorilla.length, 4, 'the volley hit the Gorilla ' + onGorilla.length + ' times')
  const answered = r.trace.filter(e => isGorillaCounter(e) && e.t === BARRAGE_FIRST_MS)
  assert.equal(answered.length, 1, 'the four hits armed ' + answered.length + ' counters')
  assert.equal(answered[0].side, 1, 'the responder is the Gorilla that was hit')
  assert.equal(answered[0].counterTargetHeroId, KIMBERLY, 'the counter answers the caster of the volley')
  const { counters } = gorillaCountersAnswerCasts(r, 'volley')
  const rc = r.engineRules.gorillaCounter
  assert.equal(rc.counterHitsBySide[0] + rc.counterHitsBySide[1], counters, 'the receipt counts another number of hits')
  assert.equal(rc.noTarget, 0)
  assert.equal(rc.castGateRefused, 0)
})

test('a Gorilla counter hit on an Adam responder reaches neither his attacker memory nor his pending list', () => {
  // Adam in slot 5, where the Gorilla's own casts never touch him: every entry of his attacker
  // memory is a plain cast or one of his own counters, and nothing else.
  const { a, b, lineups } = mixedLineups({ adamSlot: 5, answerSlot: 5 })
  const r = runCore(a, b, mixedModel, 1, { trace: true, taken: true, support: true, demoLineups: lineups, ...BOTH() })
  const gorillaCounters = r.trace.filter(isGorillaCounter)
  // Not vacuous: the Gorilla countered Adam, and Adam countered afterwards.
  assert.deepEqual(gorillaCounters.map(e => e.t), [TRIGGER_MS], 'the Gorilla did not counter the cast that hit it')
  assert.equal(gorillaCounters[0].counterTargetHeroId, ADAM)
  assert.equal(gorillaCounters[0].hits[0].slot, 5)
  assert.ok(gorillaCounters[0].hits[0].damage > 0, 'the Gorilla counter dealt nothing')
  const adamCounters = adamCountersAnswerCasts(r, 5, 'back row')
  assert.deepEqual(adamCounters.map(e => e.t), [ANSWER_MS, SECOND_MS], 'the Gorilla counter hit armed an Adam counter')
  // Adam answers the caster that hit him, by the earliest attacker inside his window. The
  // Gorilla's counter hit on him 400 ms earlier is not in that memory: were it fed there it
  // would be the earliest attacker in the window and he would answer the Gorilla instead.
  assert.equal(adamCounters[0].counterTargetRule, 'earliest-attacker-in-window')
  assert.equal(adamCounters[0].counterTargetHeroId, 50006, 'Adam answered the Gorilla, not the caster that hit him')
  assert.equal(adamCounters[0].hits[0].slot, 1)
  assert.equal(adamCounters[1].counterTargetHeroId, 50007)
  assert.deepEqual(r.engineRules.adamCounterDefense.counterHitsBySide, [2, 0])
  assert.equal(r.engineRules.gorillaCounter.counterHitsBySide[1], 1)
  gorillaCountersAnswerCasts(r, 'back row')
})

test('an Adam counter hit on a Gorilla never arms a Gorilla counter', () => {
  // Adam in slot 3, where the Gorilla's own casts hit him, so his counters land on the Gorilla.
  const { a, b, lineups } = mixedLineups({ adamSlot: 3, answerSlot: 1 })
  const r = runCore(a, b, mixedModel, 1, { trace: true, taken: true, support: true, demoLineups: lineups, ...BOTH() })
  const gorillaCounters = r.trace.filter(isGorillaCounter)
  const adamCounters = adamCountersAnswerCasts(r, 3, 'front row')
  const onGorilla = adamCounters.filter(e => e.hits[0].slot === 6)
  // Not vacuous: Adam's counters hit the Gorilla, more than once.
  assert.equal(onGorilla.length, 6, 'Adam hit the Gorilla with ' + onGorilla.length + ' counters')
  // The only Gorilla counter is the answer to Adam's own normal attack on it. No Adam counter hit
  // is answered by one.
  assert.deepEqual(gorillaCounters.map(e => e.t), [TRIGGER_MS], 'a Gorilla counter answered an Adam counter')
  for (const e of onGorilla) {
    assert.ok(!gorillaCounters.some(c => c.t === e.t), 'a Gorilla counter at ' + e.t + ' answers an Adam counter')
    const next = r.trace[r.trace.indexOf(e) + 1]
    assert.ok(!next || !isGorillaCounter(next), 'a Gorilla counter follows the Adam counter at ' + e.t)
  }
  assert.equal(r.engineRules.gorillaCounter.counterHitsBySide[1], 1)
  gorillaCountersAnswerCasts(r, 'front row')
})
