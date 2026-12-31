// Per-instance stacks for the buff ids that a removal declaration declares as stacking.
//
// The engine's carried entry is one buff id -> { until, effects }. An entry may also carry
// `instances: [{ until, effects }]`; absent means today's single instance. Nothing in this module
// runs unless the caller has already decided the id is declared (see
// src/sim41-removal-declarations.js) and `dispelInstances` is not explicitly false (it is on by
// default), so an undeclared id keeps the stock entry shape and the stock reader.
//
// Every function here takes `at` and refuses an instance whose `until <= at`. The wire never
// removes an expired instance (0 of 4,811 corpus rows), and the skill dict's lifetimes are
// inflated (docs/V41-REMOVAL-CENSUS.md), so without that check a removal would delete buffs that
// in the real fight had already run out.

// The instances of an entry that are live at `at`. A plain entry is its own single instance.
export const liveInstancesOf = (entry, at) => {
  if (!entry) return []
  if (Array.isArray(entry.instances)) return entry.instances.filter(inst => inst.until > at)
  return entry.until > at ? [entry] : []
}

// The summed effects of the live instances, for a declared additive id only: two live instances
// of 501740 (75952 +0.03 each) read as 75952 +0.06, not as one overwritten +0.03.
export const summedEffectsOf = (entry, at) => {
  const out = new Map()
  for (const inst of liveInstancesOf(entry, at)) {
    for (const [effectId, value] of inst.effects) out.set(effectId, (out.get(effectId) ?? 0) + value)
  }
  return out
}

// A new entry for a grant of `count` instances of the same buff, capped at `cap` live instances.
// ASSUMPTION (cap): a grant that arrives at the cap adds nothing and leaves the live instances
// as they are; the alternative reading is that it refreshes them (extends their expiry) or
// replaces the oldest. The corpus cannot tell the two apart, because DVA's instances all share
// the sentinel expiry 99,999,999.
// `every` is the lifetime of the new instances; `effects` is shared by reference, never copied.
export const grantInstances = (prev, { at, every, effects, count, cap }) => {
  const live = liveInstancesOf(prev, at).map(inst => ({ until: inst.until, effects: inst.effects }))
  const added = Math.max(0, Math.min(count, cap - live.length))
  for (let n = 0; n < added; n++) live.push({ until: at + every, effects })
  // The top-level fields keep the stock readers working: they describe one instance.
  return { until: live.length ? Math.max(...live.map(inst => inst.until)) : at + every, effects, instances: live }
}

// Remove the oldest live instance in place. Returns true when one was removed; the caller
// deletes the Map entry when the instance list is empty.
// ASSUMPTION (order): the oldest live instance goes first (FIFO). For DVA's pair the selector is
// vacuous on the wire, because every instance carries the same expiry; it only matters if
// instances of one id can differ in level. ASSUMPTION (nothing found): a removal that finds no
// live instance changes nothing and emits nothing.
export const removeOldestInstance = (entry, at) => {
  const idx = entry.instances.findIndex(inst => inst.until > at)
  if (idx < 0) return false
  entry.instances.splice(idx, 1)
  return true
}
