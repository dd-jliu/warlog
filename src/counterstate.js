import { counterState } from './dict/counterstate.js'
import { counterOf } from './sim.js'

const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : 0)

// The hits a skill's ratio was measured on, and the share of them whose caster was countered by
// the troop type of its target. Null for a skill the generator did not cover.
export const counterStateOf = id => {
  const entry = counterState[id]
  return entry ? { hits: entry[0], countered: entry[1] } : null
}

// What a hit lands for against the state its ratio was measured in: the counter of this caster
// against this target over the mean counter the ratio already carries. The ratio is a median over
// real hits, and real hits are already countered, so multiplying by the plain counter counts it
// twice - the same reason src/buffmodel.js divides by the buff state the ratio was measured in.
// The mean over a skill's own hits stays 1 whatever the counter is set to, so the rate keeps its
// meaning; a skill whose hits were never countered is left exactly as it was.
export const relativeCounter = (attacker, defender, m, skillId) => {
  const state = counterStateOf(skillId)
  return counterOver(attacker, defender, m, state ? state.countered : 0)
}

// The same against a share the caller measured itself: the engine passes the share of the skill's
// own hits that were countered, which is what src/dict/counterstate.js holds.
export const counterOver = (attacker, defender, m, measuredShare) => {
  const live = counterOf(attacker, defender, m)
  const cut = Math.min(Math.max(num(m?.counter), 0), 1)
  const measured = 1 - cut * Math.min(Math.max(num(measuredShare), 0), 1)
  // A cut of 1 on hits that were all countered leaves nothing to divide by: the ratio already
  // carries the whole cut, so the hit lands as the ratio says and the mean stays 1.
  return measured > 0 ? live / measured : 1
}
