import test from 'node:test'
import assert from 'node:assert/strict'
import { restoreSimulationInputs } from '../src/players.js'

test('a saved lineup without an original report never fails restoration', () => {
  const orphan = { side: 0, heroes: [{ id: 50006 }] }
  for (const original of [null, undefined, { sides: [{ heroes: orphan.heroes }] }]) {
    assert.equal(restoreSimulationInputs(orphan, original), orphan)
  }
  const saved = { ...orphan, reportId: '1111111111111111111' }
  assert.equal(restoreSimulationInputs(saved, null), saved)
})
