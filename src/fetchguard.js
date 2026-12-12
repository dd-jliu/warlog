// Server-side report fetching is a shared resource. Every request leaves from the same host
// address, and the game CDN throttles by address, so one throttled answer has to stop the next
// user from asking again: the pause is global, and it is mirrored in Postgres so that it also
// reaches the other isolates of the same deployment.

// How long fetching stays paused after each throttled answer, in order. A trip more than a day
// after the previous one starts again at the first step.
export const COOLDOWNS = [30 * 60e3, 2 * 3600e3, 12 * 3600e3, 24 * 3600e3]
const DAY = 24 * 3600e3

// read(env) and write(env, state) mirror the state in the shared store. Both are best effort:
// the pause in this isolate holds even when the mirror cannot be reached.
export function createGuard({ now = () => Date.now(), read = async () => null, write = async () => {} } = {}) {
  let blockedUntil = 0, trips = 0, reason = '', trippedAt = 0, synced = false

  const view = () => {
    const left = blockedUntil - now()
    return {
      paused: left > 0,
      blockedUntil: left > 0 ? blockedUntil : 0,
      retryIn: left > 0 ? Math.ceil(left / 1000) : 0,
      trips,
      reason
    }
  }

  return {
    status: view,

    // The shared row is read once, and again before a trip so that a longer pause set by
    // another isolate is never shortened by this one.
    async sync(env, force = false) {
      if (synced && !force) return view()
      synced = true
      try {
        const shared = await read(env)
        if (shared && Number(shared.blockedUntil) > 0) {
          blockedUntil = Math.max(blockedUntil, Number(shared.blockedUntil) || 0)
          trips = Math.max(trips, Number(shared.trips) || 0)
          trippedAt = Math.max(trippedAt, Number(shared.trippedAt) || 0)
          if (shared.reason) reason = String(shared.reason)
        }
      } catch { /* the mirror is best effort */ }
      return view()
    },

    async trip(env, why) {
      await this.sync(env, true)
      const t = now()
      trips = t - trippedAt > DAY ? 1 : trips + 1
      trippedAt = t
      blockedUntil = t + COOLDOWNS[Math.min(trips - 1, COOLDOWNS.length - 1)]
      reason = why
      try { await write(env, { blockedUntil, trips, reason, trippedAt }) } catch { /* best effort */ }
      return view()
    }
  }
}