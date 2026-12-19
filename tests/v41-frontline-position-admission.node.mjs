import assert from 'node:assert/strict'
import test from 'node:test'
import { run } from '../scripts/v41-frontline-position-admission-probe.mjs'

// Bounded synthetic check only. No engine run, no report file, no player
// identity, no Fit or runtime change.
const result = run()
const asAuthored = result['as-authored']
const exchanged = result['slot-exchange']
const gearEdited = result['gear-edit']
const rows = (arm, gate) => arm.withOpenedOriginal[gate]

test('no opened original admits nothing in any arm, so neither edit can change admission there', () => {
  for (const arm of [asAuthored, exchanged, gearEdited]) {
    assert.deepEqual(arm.noContext.openedClockCandidates, [])
    assert.deepEqual(arm.noContext.openedMurphyBarrierScopes, [])
    assert.deepEqual(arm.noContext.openedLuciusAirOnlyScopes, [])
    assert.deepEqual(arm.noContext.openedKimberlyTriggerScopes, [])
    assert.deepEqual(arm.noContext.marshallRapidStartSides, [false, false])
  }
})

test('the authored original admits every scope before either edit', () => {
  assert.equal(rows(asAuthored, 'openedMurphyBarrierScopes').length, 1)
  assert.equal(rows(asAuthored, 'openedMurphyBarrierScopes')[0].slot, 1)
  assert.equal(rows(asAuthored, 'openedLuciusAirOnlyScopes').length, 2)
  assert.deepEqual(rows(asAuthored, 'marshallRapidStartSides'), [true, true])
  assert.equal(rows(asAuthored, 'openedClockCandidates').length, 1)
  assert.equal(rows(asAuthored, 'openedClockCandidates')[0].hero, 'dva')
})

test('a pure slot-2/slot-3 exchange drops all three position-bound scopes on the edited side', () => {
  assert.deepEqual(rows(exchanged, 'openedMurphyBarrierScopes'), [])
  const lucius = rows(exchanged, 'openedLuciusAirOnlyScopes')
  assert.equal(lucius.length, 1)
  assert.equal(lucius[0].side, 1, 'only the unedited side keeps its Lucius scope')
  assert.deepEqual(rows(exchanged, 'marshallRapidStartSides'), [false, true])
})

test('a pure gear edit drops the gear-bound scopes but keeps the Lucius scope', () => {
  assert.deepEqual(rows(gearEdited, 'openedMurphyBarrierScopes'), [])
  assert.deepEqual(rows(gearEdited, 'marshallRapidStartSides'), [false, true])
  assert.equal(rows(gearEdited, 'openedLuciusAirOnlyScopes').length, 2,
    'the Lucius scope does not compare gear, so it survives a gear edit')
})

test('the id-keyed Kimberly trigger scope survives both edits and follows the new slot', () => {
  for (const arm of [asAuthored, exchanged, gearEdited]) {
    assert.equal(rows(arm, 'openedKimberlyTriggerScopes').length, 1)
    assert.equal(rows(arm, 'openedKimberlyTriggerScopes')[0].weaponLevel, 30)
  }
  assert.equal(rows(asAuthored, 'openedKimberlyTriggerScopes')[0].slot, 2)
  assert.equal(rows(exchanged, 'openedKimberlyTriggerScopes')[0].slot, 3)
  assert.equal(rows(gearEdited, 'openedKimberlyTriggerScopes')[0].slot, 2)
})

test('a scope on the unedited side is untouched by either edit', () => {
  assert.deepEqual(rows(exchanged, 'openedClockCandidates'), rows(asAuthored, 'openedClockCandidates'))
  assert.deepEqual(rows(gearEdited, 'openedClockCandidates'), rows(asAuthored, 'openedClockCandidates'))
})