import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'

function checkedReceipt(file, expected) {
  const b = readFileSync(new URL('../docs/' + file, import.meta.url))
  assert.equal(createHash('sha256').update(b).digest('hex'), expected)
  return JSON.parse(b)
}

test('the two sanitized receipts agree on clocks, five regular targets and gross, not recipient amounts', () => {
  const opening = checkedReceipt('V41-OPENING-EXCESS-RECEIPT.json',
    '001e36b61e3861c2f3c65ae460affcb5b3f03cc4adf6282a4dedbe183a4d350c')
  const timing = checkedReceipt('V41-DVA-9986-RECEIPT.json',
    '5a8d5790fec4dfec67e22294622bf2f8935bcbf2fd271dd032b18be992084037')
  assert.deepEqual(opening.windowMs, [5000, 10000])
  assert.equal(opening.observed.timesMs.DVA, timing.observedPrefix.clockMs)
  assert.deepEqual([timing.observedPrefix.openingIssueMs, timing.observedPrefix.clockMs], [9090, 9986])
  assert.deepEqual([opening.observed.matchedFirstDvaHitCount, opening.observed.matchedFirstDvaGrossM], [5, 2.144])
  for (const [summary, timed, gross, excess, issueShields, arrivalShields] of [
    ['recent-saved', 'saved-alpha', 4.187, 2.043, 1959.5, 560.431],
    ['recent-cached', 'cached-alpha', 4.287, 2.143, 1439.215, 856.722]
  ]) {
    const arm = opening.arms[summary], shadow = timing.outputs[timed]
    assert.equal(arm.targetComparison.dvaOriginalFiveSetMatches, 4)
    assert.deepEqual(arm.amounts.DVA, { grossM: gross, hitCount: 5 })
    assert.deepEqual(arm.buckets.sameDvaRecipients, { grossExcessM: excess, hitsExcess: 0 })
    assert.equal(shadow.avgGrossMRescheduled, gross)
    assert.equal(shadow.base.hits, shadow.shadow.hits)
    assert.equal(shadow.base.grossM, shadow.shadow.grossM)
    assert.deepEqual([shadow.avgAbsorbedByShieldsKAtIssue, shadow.avgAbsorbedByShieldsKAtArrival],
      [issueShields, arrivalShields]) // model aggregate only
    assert.deepEqual(shadow.samples.map(s => s.seed), opening.seeds)
    for (const sample of shadow.samples) {
      assert.deepEqual([...sample.locked].sort((a, b) => a - b), [1, 2, 3, 4, 5])
      assert.deepEqual(sample.retainedImmediateSupportSlots, [6])
      assert.deepEqual([sample.firstIssueMs, sample.paidMs, sample.liveAtLanding], [9090, 9986, 5])
      assert.equal(sample.otherNativeGrossOrRecipientChanges, 0)
      for (const field of ['gross', 'crit', 'activeProtection', 'shieldDebit', 'beforeImpact']) {
        assert.equal(Object.hasOwn(sample, field), false)
      }
    }
  }
})

// Authored admission checks only. The summaries above cannot populate these
// proof fields; this function is neither a report decoder nor a runtime gate.
const owns = (row, field) => Object.hasOwn(row ?? {}, field)
const witnessFields = ['lineage', 'caster', 'recipient', 'skillId', 'effectId', 'castOrdinal']
const exactPaymentFields = [...witnessFields, 'action', 'timeMs', 'order']
function readiness(observed, modeled) {
  const a = observed.packet, b = modeled.packet
  if (!witnessFields.every(key => owns(a, key) && owns(b, key) && a[key] === b[key])) {
    return 'unmatched-original-packet'
  }
  for (const { packet, before } of [observed, modeled]) {
    const has = (key, valid) => owns(packet, key) && valid(packet[key])
    if (!has('gross', value => Number.isFinite(value) && value > 0) ||
        !has('crit', value => value === 0 || value === 1) ||
        !has('shieldDebit', value => Number.isFinite(value) && value >= 0)) {
      return 'unknown-packet-fields'
    }
    if (!Number.isSafeInteger(packet.timeMs) || packet.timeMs < 0 ||
        !Number.isSafeInteger(packet.order) || packet.order < 0 ||
        before?.position !== 'immediately-before-payment' || before.orderKnown !== true ||
        before.complete !== true || before.conflict !== false ||
        !exactPaymentFields.every(key => owns(packet, key) && owns(before, key) && before[key] === packet[key])) {
      return 'unmatched-pre-impact-state'
    }
    if (!owns(before, 'protection') || !Array.isArray(before.protection) ||
        !owns(before, 'shieldBalance') || !Number.isFinite(before.shieldBalance) || before.shieldBalance < 0 ||
        packet.shieldDebit > Math.min(packet.gross, before.shieldBalance)) return 'unknown-protection-or-debit'
  }
  return 'admissible-for-recipient-comparison'
}

function authored() {
  const order = 42 // synthetic wire/event order, not a claim about the exposed case
  const p = { lineage: 'authored-A', caster: 'fixture-dva', recipient: 'fixture-target', skillId: 501765, effectId: 5017650,
    castOrdinal: 1, action: 'obs-key', timeMs: 9986, order, gross: 110, crit: 0, shieldDebit: 0 }
  const lane = packet => ({ packet, before: {
    ...Object.fromEntries(exactPaymentFields.map(k => [k, packet[k]])),
    position: 'immediately-before-payment', orderKnown: true, complete: true, conflict: false,
    protection: [], shieldBalance: 0
  } })
  return [lane(p), lane({ ...p, action: 'model-key', gross: 133, order: 18 })]
}

test('explicit noncritical and zero debit with independently bound pre-impact snapshots are admissible', () => {
  assert.equal(readiness(...authored()), 'admissible-for-recipient-comparison')
})

test('omission is not explicit zero or an empty protection set', () => {
  for (const key of ['gross', 'crit', 'shieldDebit']) {
    const [a, b] = authored()
    delete a.packet[key]
    assert.equal(readiness(a, b), 'unknown-packet-fields')
  }
  for (const key of ['shieldBalance', 'protection']) {
    const [a, b] = authored()
    delete b.before[key]
    assert.equal(readiness(a, b), 'unknown-protection-or-debit')
  }
})

test('issue state, a same-time unordered change, and a different party cannot stand in for the pre-impact state', () => {
  for (const drift of [{ timeMs: 9090 }, { orderKnown: false }, { order: 41 },
    { conflict: true }, { complete: false }, { recipient: 'fixture-replacement' }]) {
    const [a, b] = authored()
    Object.assign(a.before, drift)
    assert.equal(readiness(a, b), 'unmatched-pre-impact-state')
  }
  const [x, y] = authored()
  y.packet.order = y.before.order = null
  assert.equal(readiness(x, y), 'unmatched-pre-impact-state')
  const [a, b] = authored()
  b.packet.recipient = 'fixture-replacement'
  b.before.recipient = b.packet.recipient
  assert.equal(readiness(a, b), 'unmatched-original-packet')
})
