// Battle-report view only. Not a Player, fit feature, or prediction.
// Counts belong to each typed loss row: injured=Hospital, wounded=Light injury.
const categories = { killed: 'dead', hospital: 'injured', light: 'wounded' }
const keys = Object.keys(categories)
const count = x => Number.isSafeInteger(x) && x >= 0
const asCount = x => count(x) ? x : null
const invalid = x => x != null && !count(x)
const readSum = values => {
  if (!values.length || values.some(x => !count(x))) return null
  const total = values.reduce((n, x) => n + x, 0)
  return asCount(total)
}
const observed = value => ({ state: 'observed', value })
const derived = value => ({ state: 'derived', value })
const unknown = () => ({ state: 'unknown', value: null })

export function soldierSettlement(side = null) {
  const issues = new Set()
  // Use recorded entry #14, never side max/loaded or a simulator estimate.
  const entry = asCount(side?.soldiers)
  const reported = asCount(side?.soldierCount)
  if (invalid(side?.soldiers) || invalid(side?.soldierCount)) issues.add('invalid-count')
  const detail = side?.lostDetail
  let rows = Array.isArray(detail) ? Array.from(detail) : []
  if ((detail != null && !Array.isArray(detail))
    || rows.some(r => !r || !count(r.soldierId) || r.soldierId === 0)
    || new Set(rows.map(r => r.soldierId)).size !== rows.length) {
    issues.add('invalid-rows')
    rows = []
  }
  const records = rows.map(row => {
    if (['total', 'lost', ...Object.values(categories)].some(k => invalid(row[k]))) issues.add('invalid-count')
    if (row.degrade != null && !Number.isSafeInteger(row.degrade)) issues.add('invalid-adjustment')
    const total = asCount(row.total), lost = asCount(row.lost)
    const parts = Object.fromEntries(keys.map(k => [k, asCount(row[categories[k]])]))
    const missing = keys.filter(k => parts[k] === null)
    // Zero here is only the empty subtotal for a bound, never a displayed value for a missing count.
    const known = readSum(keys.map(k => parts[k] ?? 0))
    const residual = lost !== null && known !== null ? lost - known : null
    if ((total !== null && (known > total || lost > total)) || known === null
        || (residual !== null && (residual < 0 || (!missing.length && residual !== 0)))) issues.add('loss-partition')
    return { total, lost, parts, missing, residual }
  })
  // The separate wire adjustment is signed (including negative integers in real reports).
  // Its meaning is not the missing bucket, even when entry and total loss reconcile.
  const adjusted = rows.some(r => Number.isSafeInteger(r.degrade) && r.degrade !== 0) ||
    Boolean(side?.woundedToRemainDetail?.length || side?.seasonPvpDeadReduce?.length)
  const rowEntry = readSum(records.map(r => r.total))
  const totalLoss = readSum(records.map(r => r.lost))
  const sameScope = entry !== null && rowEntry === entry
  if (entry !== null && rowEntry !== null && !sameScope) issues.add('entry-scope')
  const fromLoss = sameScope && !adjusted && totalLoss !== null && totalLoss <= entry &&
    records.every(r => r.lost !== null && r.lost <= r.total) ? entry - totalLoss : null
  const conflictingSurvivors = reported !== null &&
    ((entry !== null && reported > entry) || (fromLoss !== null && reported !== fromLoss))
  if (conflictingSurvivors) issues.add('survivors')
  const deriveHere = sameScope && !adjusted && !issues.size
  const units = Object.fromEntries(keys.map(k => {
    const raw = readSum(records.map(r => r.parts[k]))
    if (raw !== null) return [k, observed(raw)]
    if (!deriveHere) return [k, unknown()]
    const inferred = readSum(records.map(r => {
      if (r.parts[k] !== null) return r.parts[k]
      if (r.residual === 0) return 0
      if (r.residual !== null && r.missing.length === 1) return r.residual
      return null
    }))
    return [k, inferred === null ? unknown() : derived(inferred)]
  }))
  units.survive = conflictingSurvivors
    ? { state: 'conflict', value: null, reported, fromLoss }
    : reported !== null ? observed(reported)
      : deriveHere && fromLoss !== null ? derived(fromLoss) : unknown()
  return { entry, units, issues: [...issues], adjusted }
}
