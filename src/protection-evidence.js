import { TAKEN_EFFECTS } from './buffmodel.js'

// Attribute coverage only to timed, ally-applied effects understood by the model.
// Logged damage during coverage is exposure, not the amount prevented by the buff.
export function protectionEvidence(report, windows, sideOfIndex) {
  const active = new Map()
  const coverage = windows.map(() => new Map())
  const actions = (report.actions || []).filter(a => Number.isFinite(a.time ?? 0))
    .sort((a, b) => (a.time ?? 0) - (b.time ?? 0) || (a.order ?? 0) - (b.order ?? 0))

  for (const action of actions) {
    const time = action.time ?? 0
    const second = time / 1000
    const sourceSide = sideOfIndex(action.casterIndex)
    const windowIndex = windows.findIndex(w => second >= w.start && second < w.end)
    const rows = coverage[windowIndex]
    for (const target of action.targets || []) {
      const targetSide = sideOfIndex(target.index)
      let buffs = active.get(target.index)
      if (!buffs && target.buffChanges?.length) {
        buffs = new Map()
        active.set(target.index, buffs)
      }
      if (!buffs) continue

      for (const [id, buff] of buffs) if (buff.until <= time) buffs.delete(id)
      if (rows && targetSide >= 0 && sourceSide === 1 - targetSide
        && Number.isFinite(target.damage) && target.damage > 0) {
        const seen = new Set()
        for (const buff of buffs.values()) {
          // A grant at the same timestamp may resolve after the hit.
          if (buff.from >= time) continue
          const key = [target.index, buff.caster, buff.skillId].join(':')
          if (seen.has(key)) continue
          seen.add(key)
          const row = rows.get(key) || { ...buff, target: target.index, side: targetSide, hits: 0, loggedDamage: 0 }
          row.hits++
          row.loggedDamage += target.damage
          rows.set(key, row)
        }
      }

      for (const change of target.buffChanges || []) {
        const id = change.buffId
        if (!id) continue
        // A refresh replaces the previous application, even if its effects are unknown.
        buffs.delete(id)
        if (change.remove || targetSide < 0 || targetSide !== sourceSide || !action.skillId) continue
        const duration = Number(change.buffDuration)
        const reducesDamage = (change.effectChanges || []).some(effect =>
          TAKEN_EFFECTS.has(effect.effectId ?? effect.id) && Number(effect.value ?? effect.val) > 0)
        if (reducesDamage && Number.isFinite(duration) && duration > 0) {
          buffs.set(id, { from: time, until: time + duration, caster: action.casterIndex, skillId: action.skillId })
        }
      }
    }
  }

  return coverage.flatMap((rows, i) => [...rows.values()].map(row => ({
    ...row, start: windows[i].start, end: windows[i].end
  }))).sort((a, b) => b.loggedDamage - a.loggedDamage || b.hits - a.hits)
}
