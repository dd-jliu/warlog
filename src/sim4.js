// The v4 trial simulator. A hero no longer deals a flat output every second: it casts the skills
// the sample pool has seen it cast, each on the interval the action log shows, and a hit uses the
// damage per point of attack that skill was measured with. The shape of the result is the shape
// v3 returns, so the same evaluator scores both.
//
// Not yet in the engine: the buffs a skill applies. The table records them, but no attribute
// changes from a buff here. The drones and the Gorillas are not part of a player record, so they
// do not act either, exactly as in v3.
import { skillOf } from './skillmodel.js'
import { targetRules, pickTarget } from './targetrules.js'
import { attackOf, counterOf, critMultOf, critRateOf, defenseOf, heroFactor, heroesOf } from './sim.js'
import { heroArmy } from './lookup.js'

export const builtinModel4 = {
  id: 'builtin-v4',
  version: 4,
  hero: {},      // hero id -> output factor; 1 when the hero is not listed
  rate: 1,        // scale on the measured damage per point of attack
  defScale: 0,    // 0 leaves the defence cut out: the measured ratio already contains it
  counter: 0.2,   // damage a hero does not deal to the troop type it is countered by
  spread: 0.2,    // every hit varies by +/- this share
  cap: 120,       // seconds after which a fight is a draw
  seed: 1397
}

export const isV4 = m => !!m && m.version === 4

const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : 0)

// The count that appears most often in a histogram of counts.
const mode = hist => {
  let best = 0, most = -1
  for (const [k, n] of Object.entries(hist || {})) {
    const value = Number(k)
    if (Number.isFinite(value) && n > most) { best = value; most = n }
  }
  return best
}

// The skills a hero casts: the ones it carries that the pool has seen this hero cast. A skill the
// table does not know, one only other heroes cast, or one without a measured interval is left out.
export function loadoutOf(u) {
  return (u.skills || [])
    .map(s => s.skillId)
    .filter(id => {
      const s = skillOf(id)
      return !!s && s.heroes.includes(u.id) && s.intervalMs > 0
    })
    .map(id => {
      const s = skillOf(id)
      return {
        id,
        every: s.intervalMs,
        ratio: s.damageOverAttack.median ?? 0,
        enemyCount: mode(s.enemyTargets),
        // Only the five hero slots are simulated; the drone and the Gorilla are not in a record.
        slots: Object.fromEntries(Object.entries(s.enemySlots || {}).filter(([k]) => /^[1-5]$/.test(k)).map(([k, n]) => [Number(k), n])),
        rule: s.targetRule && s.targetRule.accuracy >= 0.9 ? targetRules[s.targetRule.name] || null : null
      }
    })
}

// What one side brings to the fight, with the skill list each hero acts through.
export function lineUp4(side) {
  return heroesOf(side).map((u, k) => ({
    id: u.id,
    hp: num(u.hp),
    attack: attackOf(u),
    def: defenseOf(u),
    critRate: critRateOf(u),
    critMult: critMultOf(u),
    army: heroArmy(u.id),
    slot: k + 1,
    skills: loadoutOf(u)
  }))
}

// Monte Carlo over the skill timeline: win counts, average duration and average damage per hero.
export function simulate4(a, b, m = builtinModel4, runs = 1000, opts = {}) {
  const base = [lineUp4(a), lineUp4(b)]
  const n = Math.max(base[0].length, base[1].length)
  const slots = Array.from({ length: n }, (_, k) => k)
  const rate = m.rate > 0 ? m.rate : 1
  const spread = num(m.spread)
  const cap = (m.cap > 0 ? m.cap : 120) * 1000
  let seed = (m.seed || 1) >>> 0
  const rand = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
  const wins = [0, 0, 0]
  const dealt = [base[0].map(() => 0), base[1].map(() => 0)]
  let seconds = 0

  // Recording is off unless it is asked for, so a plain call stays as cheap and as shaped as
  // before. `trace` keeps the cast list of the first run; `bucketMs` averages every run into
  // buckets of the timeline, and a bucket only counts the runs that reached it.
  const wantTrace = !!opts.trace
  const bucketMs = opts.bucketMs > 0 ? Math.floor(opts.bucketMs) : 0
  const nb = bucketMs ? Math.ceil(cap / bucketMs) + 1 : 0
  const hpSum = bucketMs ? [0, 1].map(() => Array.from({ length: nb }, () => new Array(n).fill(0))) : null
  const dmgSum = bucketMs ? [new Array(nb).fill(0), new Array(nb).fill(0)] : null
  const castSum = bucketMs ? [new Array(nb).fill(0), new Array(nb).fill(0)] : null
  const aliveSum = bucketMs ? [new Array(nb).fill(0), new Array(nb).fill(0)] : null
  const samples = bucketMs ? new Array(nb).fill(0) : null
  let trace = null

  for (let run = 0; run < runs; run++) {
    const hp = base.map(s => s.map(u => u.hp))
    const next = base.map(s => s.map(u => u.skills.map(sk => sk.every)))
    let t = cap
    // A bucket the fight has left behind is settled with the state it ended in.
    let lastBucket = 0
    const settle = x => {
      samples[x]++
      for (const j of [0, 1]) {
        let alive = 0
        for (const k of slots) {
          const left = Math.max(0, num(hp[j][k]))
          hpSum[j][x][k] += left
          if (left > 0) alive++
        }
        aliveSum[j][x] += alive
      }
    }
    const events = wantTrace && run === 0 ? [] : null
    for (;;) {
      if (!hp[0].some(v => v > 0) || !hp[1].some(v => v > 0)) break
      // The next cast anywhere in the fight.
      let at = Infinity, aj = -1, ak = -1, as = -1
      for (const j of [0, 1]) {
        for (const k of slots) {
          if (!(hp[j][k] > 0)) continue
          const times = next[j][k]
          for (let s = 0; s < times.length; s++) {
            if (times[s] < at) { at = times[s]; aj = j; ak = k; as = s }
          }
        }
      }
      if (aj < 0 || at > cap) break
      t = at
      const me = base[aj][ak]
      const sk = me.skills[as]
      next[aj][ak][as] = at + sk.every

      let bucket = -1
      if (bucketMs) {
        bucket = Math.min(Math.floor(at / bucketMs), nb - 1)
        for (let x = lastBucket; x < bucket; x++) settle(x)
        lastBucket = bucket
        castSum[aj][bucket]++
      }
      const note = hits => {
        if (!events) return
        events.push({
          t: at,
          side: aj,
          slot: me.slot,
          heroId: me.id,
          skillId: sk.id,
          hits,
          hp: [hp[0].map(v => Math.max(0, num(v))), hp[1].map(v => Math.max(0, num(v)))]
        })
      }

      const foeSide = 1 - aj
      const live = slots.filter(k => hp[foeSide][k] > 0)
      const hits = []
      if (!(sk.ratio > 0) || !(sk.enemyCount > 0) || !live.length) { note(hits); continue }

      const ctx = { alive: live.map(k => k + 1), attack: {}, hp: {} }
      for (const k of live) {
        ctx.attack[k + 1] = base[foeSide][k].attack
        ctx.hp[k + 1] = hp[foeSide][k]
      }
      let targets = []
      if (sk.rule && sk.enemyCount === 1) {
        const pick = pickTarget(sk.rule, me.slot, ctx)
        if (pick !== undefined) targets = [pick - 1]
      }
      if (!targets.length) {
        // Otherwise the target is drawn from the slots the log shows this skill hitting.
        const pool = live.map(k => ({ k, w: sk.slots[k + 1] || 0 }))
        for (let n = 0; n < sk.enemyCount && pool.length; n++) {
          const total = pool.reduce((x, p) => x + p.w, 0)
          if (!(total > 0)) break
          let r = rand() * total
          let i = 0
          while (i < pool.length - 1 && (r -= pool[i].w) > 0) i++
          targets.push(pool[i].k)
          pool.splice(i, 1)
        }
      }

      for (const k of targets) {
        const foe = base[foeSide][k]
        const crit = rand() < me.critRate ? me.critMult : 1
        const cut = m.defScale > 0 ? m.defScale / (m.defScale + foe.def) : 1
        const dmg = me.attack * sk.ratio * rate * heroFactor(me.id, m) * (1 - spread + 2 * spread * rand()) * crit * cut * counterOf(me.army, foe.army, m)
        hp[foeSide][k] -= dmg
        dealt[aj][ak] += dmg
        if (bucketMs) dmgSum[aj][bucket] += dmg
        hits.push({ slot: k + 1, damage: dmg, crit: crit > 1, hpAfter: Math.max(0, hp[foeSide][k]) })
      }
      note(hits)
    }

    if (bucketMs) {
      const end = Math.min(Math.min(Math.floor(t / bucketMs), nb - 1) + 1, nb)
      for (let x = lastBucket; x < end; x++) settle(x)
    }
    if (events) trace = events

    const [x, y] = hp.map(s => s.some(v => v > 0))
    wins[x === y ? 2 : x ? 0 : 1]++
    seconds += t / 1000
  }

  const result = { wins, runs, seconds: seconds / runs, damage: dealt.map(s => s.map(v => v / runs)) }
  if (trace) result.trace = trace
  if (bucketMs) {
    const buckets = []
    for (let b = 0; b < nb; b++) {
      if (!samples[b]) continue
      buckets.push({
        t: b * bucketMs,
        samples: samples[b],
        hp: [hpSum[0][b].map(v => v / samples[b]), hpSum[1][b].map(v => v / samples[b])],
        damage: [dmgSum[0][b] / samples[b], dmgSum[1][b] / samples[b]],
        casts: [castSum[0][b] / samples[b], castSum[1][b] / samples[b]],
        alive: [aliveSum[0][b] / samples[b], aliveSum[1][b] / samples[b]]
      })
    }
    result.series = { bucketMs, buckets }
  }
  return result
}
