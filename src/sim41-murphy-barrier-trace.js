// Optional inspection of the first retained Alpha trace only, never a battle modifier.
// A writer is admitted by the same compiled row AND buff object that passed the
// opened-original amount gate. Do not admit a nominal clock or a value match alone.
import { isV41MurphyBarrierAmount } from './sim41-murphy-barrier-window.js'
import { takenModifier } from './buffmodel.js'

const MARKER = 500615, STAT = 76051
export function murphyTraceWriters(lineups, applied) {
  const writers = new WeakMap()
  let count = 0
  for (const row of applied.filter(isV41MurphyBarrierAmount)) {
    const unit = lineups?.[row.side]?.[row.slot - 1]
    if (unit?.id !== row.heroId || unit.slot !== row.slot) continue
    const skills = unit.skills.filter(s => s.id === row.skillId)
    if (skills.length !== 1 || skills[0].buffs.length !== 1) continue
    const skill = skills[0], buff = skill.buffs[0]
    if (buff.id !== MARKER || buff.onEnemy !== false || buff.every !== row.toMs ||
        buff.effects.size !== 1 || buff.effects.get(STAT) !== row.toValue) continue
    writers.set(buff, { side: row.side, slot: row.slot, heroId: row.heroId,
      skillId: row.skillId, effectId: row.effectId, weaponLevel: row.weaponLevel,
      skillLevel: row.skillLevel, carrySlot: row.carrySlot, value: row.toValue, unit, skill })
    count++
  }
  return count ? writers : null
}

// Per run, not shared between trials or async calls. Never writes to a carried
// map, live effects, hit, RNG or shield ledger.
export function murphyTraceObserver(writers) {
  const byRecipient = new WeakMap()
  return {
    wrote(carried, side, me, skill, buff, at) {
      const current = carried.get(MARKER)
      if (!current || buff.id !== MARKER) return
      const previous = byRecipient.get(carried), original = writers.get(buff)
      const admitted = original && original.side === side && original.unit === me &&
        original.skill === skill ? original : null
      // An active, distinct writer of the same ID was displaced. The engine
      // legitimately has only the last write; abstain for the overlap.
      const collision = previous && (previous.me !== me || previous.skill !== skill || previous.buff !== buff)
      const refuseUntil = Math.max(previous?.refuseUntil ?? -Infinity,
        collision ? previous.record.until : -Infinity)
      byRecipient.set(carried, { record: current, me, skill, buff, at, admitted, refuseUntil })
    },
    inspect(carried, live, at, source, skill, hit) {
      // Only a modeled regular Tesla direct payout of the pinned exact variant.
      // No hero-wide classification, or inference about the accompanying status.
      if (source.id !== 50016 || skill.id !== 501645 || !(hit.damage > 0) || !Number.isFinite(hit.damage)) return null
      const g = byRecipient.get(carried), w = g?.admitted
      if (!w || g.record !== carried.get(MARKER) || !(g.at <= at && at < g.record.until) ||
          at < g.refuseUntil || g.record.effects.get(STAT) !== w.value || live?.get(STAT) !== w.value) return null
      // If any other live marker supplies the same stat, flattening hid an
      // alternative owner; simply deleting 76051 would not be justified.
      for (const [id, record] of carried) {
        if (id !== MARKER && record.until > at && record.effects.has(STAT)) return null
      }
      const filtered = new Map(live)
      filtered.delete(STAT)
      return {
        interpretation: 'counterfactual-live-numerator-only',
        source: { heroId: source.id, slot: source.slot, skillId: skill.id,
          effectId: 5016450, actionType: 1, damageType: 1, tableVersion: '1.0.328' },
        writer: { side: w.side, slot: w.slot, heroId: w.heroId, skillId: w.skillId,
          effectId: w.effectId, weaponLevel: w.weaponLevel, skillLevel: w.skillLevel,
          carrySlot: w.carrySlot, markerId: MARKER, statId: STAT, value: w.value,
          grantedAt: g.at, expiresAt: g.record.until },
        legacyLiveNumerator: takenModifier(live),
        counterfactualLiveNumerator: takenModifier(filtered)
      }
    }
  }
}
