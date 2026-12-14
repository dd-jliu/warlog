import { castInterval } from './dict/castinterval.js'

// The interval a skill repeats on, and where it came from: 'table' for the interval the skill
// table declares, 'log' for the one the action log shows in every report. Null for a skill the
// generator did not cover, which leaves the engine on the interval the log measured.
export const castIntervalOf = id => {
  const entry = castInterval[id]
  return entry ? { ms: entry[0], from: entry[1] } : null
}
