import { inspectGearBoundary } from './audit-v41-gear-levels.mjs'

const SLOTS = ['1', '2', '3', '4']
const TUPLE = ['equipId', 'equipLv', 'promote']
const CONTEXT_TAGS = ['gameBuild', 'mode', 'wearerKey', 'lineupKey', 'modifiersKey', 'statPrecision']
const CONTEXT_INTS = ['heroId', 'side', 'slot', 'level', 'rank', 'awakening', 'exclusiveLevel', 'troops']
const CONTEXT_KEYS = [...CONTEXT_TAGS, ...CONTEXT_INTS]
const COMMON = ['hp', '50015', '50017']
const REQUIRED = {
  1: ['50011', '50012', '50151'],
  2: ['76058', '50153', '50154'],
  3: ['50011', '76057', '50152'],
  4: ['76059', '50153', '50154']
}
const FINAL_FIELDS = [...new Set([...COMMON, ...Object.values(REQUIRED).flat(), '76050', '76150'])]
const record = x => x !== null && typeof x === 'object' &&
  (Object.getPrototypeOf(x) === Object.prototype || Object.getPrototypeOf(x) === null)
const exactKeys = (x, keys) => record(x) && Object.keys(x).length === keys.length && keys.every(k => Object.hasOwn(x, k))
const tag = x => typeof x === 'string' && x.length > 0 && x.length <= 192 && x.trim() === x && !/^(unknown|unverified|n\/a|\?)$/i.test(x)
const nonnegativeInt = x => Number.isSafeInteger(x) && x >= 0
const hold = (reason, field) => ({ status: 'hold', reason, ...(field === undefined ? {} : { field }) })
const isContext = c => exactKeys(c, CONTEXT_KEYS) && CONTEXT_TAGS.every(k => tag(c[k])) &&
  CONTEXT_INTS.every(k => nonnegativeInt(c[k])) && c.heroId > 0 && c.level > 0 &&
  c.side <= 1 && c.slot >= 1 && c.slot <= 5
const sameGear = (a, b) => a && b ? TUPLE.every(k => a[k] === b[k]) : a === b

function knownGear(piece, slot) {
  if (piece === null) return true
  return exactKeys(piece, TUPLE) && TUPLE.every(k => nonnegativeInt(piece[k])) &&
    Math.floor(piece.equipId / 100) % 10 === Number(slot) &&
    inspectGearBoundary(piece.equipId, 'level', piece.equipLv).status === 'source-axis-only' &&
    inspectGearBoundary(piece.equipId, 'promotion', piece.promote).status === 'source-axis-only'
}

/**
 * Compare independently supplied opening-final observations only. The caller
 * owns the evidence for capture authenticity and completeness of the context.
 * No table effect values, stats donor, game simulation or model are used.
 */
export function validateGearPairedSnapshots(pair) {
  if (!exactKeys(pair, ['before', 'after', 'restored'])) return hold('expected-three-captures')
  const { before, after, restored } = pair
  for (const shot of [before, after, restored]) {
    if (!exactKeys(shot, ['captureKey', 'kind', 'context', 'gear', 'stats']) ||
        !tag(shot.captureKey) || shot.kind !== 'opening-final' || !isContext(shot.context) ||
        !exactKeys(shot.gear, SLOTS) || !record(shot.stats)) return hold('invalid-capture')
    for (const slot of SLOTS) {
      if (!knownGear(shot.gear[slot], slot)) return hold('unsupported-gear-state', slot)
    }
    if (Object.keys(shot.stats).some(key => !FINAL_FIELDS.includes(key))) return hold('unsupported-final-field')
  }
  if (new Set([before.captureKey, after.captureKey, restored.captureKey]).size !== 3) return hold('reused-capture')
  for (const key of CONTEXT_KEYS) {
    if (before.context[key] !== after.context[key] || before.context[key] !== restored.context[key]) {
      return hold('changed-context', key)
    }
  }

  const changed = SLOTS.filter(slot => !sameGear(before.gear[slot], after.gear[slot]))
  if (changed.length !== 1) return hold(changed.length ? 'multiple-changed-slots' : 'no-changed-slot')
  const [slot] = changed
  if (before.gear[slot] === null || after.gear[slot] === null) return hold('expected-two-exact-items', slot)
  if (SLOTS.some(key => !sameGear(before.gear[key], restored.gear[key]))) return hold('gear-not-restored')

  const required = new Set([...COMMON, ...REQUIRED[slot],
    ...Object.keys(before.stats), ...Object.keys(after.stats), ...Object.keys(restored.stats)])
  const delta = {}
  for (const key of FINAL_FIELDS.filter(k => required.has(k))) {
    for (const shot of [before, after, restored]) {
      if (!Object.hasOwn(shot.stats, key) || !Number.isFinite(shot.stats[key])) return hold('unobserved-final-field', key)
    }
    if (restored.stats[key] !== before.stats[key]) return hold('stat-not-restored', key)
    const change = after.stats[key] - before.stats[key]
    if (!Number.isFinite(change)) return hold('invalid-final-delta', key)
    delta[key] = change
  }
  return {
    status: 'observed-final-stat-delta',
    slot: Number(slot),
    changedTupleFields: TUPLE.filter(k => before.gear[slot][k] !== after.gear[slot][k]),
    delta
  }
}
