// The trial simulator as a pure function: two sides and a model in, a distribution out.
// The page, the evaluator and the fitter all run this same code, and a model is a flat object
// of numbers, so a fitted model can be stored as JSON and shipped without redeploying the site.
import { gearSlot } from './gear.js'

// v2. Hit points decide who survives and nothing else; output comes from the hero's own factor,
// its weapon, its odd-slot gear and its skill count. `rate` is the scale of the whole model and
// is what the fit derives in closed form.
export const builtinModel = {
  id: 'builtin',
  version: 2,
  rate: 105664,     // damage per second of a hero with factor 1, no weapon, no gear and no skill;
                    // the closed-form rate on the six embedded reports, so the default page
                    // ends its fights instead of drawing every one of them
  hero: {},         // hero id -> output factor; 1 when the hero is not listed
  weapon: 0.01,     // output bonus per exclusive weapon level
  gear: 0.005,      // output bonus per gear score point on slots 1 and 3
  skills: 0.01,     // output bonus per skill the hero carries
  gearHp: 0.005,    // hp bonus per gear score point on slots 2 and 4
  critRate: 0.2,    // chance that one hit crits
  critMult: 1.6,    // damage multiplier of a crit
  spread: 0.2,      // every hit varies by +/- this share
  frontBias: 0.85,  // chance that a hero picks a living front-row target
  cap: 150,         // seconds after which a fight is a draw; the smallest limit at which this
                    // model still resolves the sample pool and the embedded reports. A fitted model
                    // derives its own cap with deriveCap in src/fit.js.
  seed: 1397
}

// The page and the fitter accept a model only when it is v2: an older model has no hero factors
// and no rate, and would silently simulate something else.
export const isV2 = m => !!m && m.version === 2

const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
const gearScore = g => num(g.equipLv) + num(g.promote) + Math.floor(num(g.equipId) / 100000) * 5
const score = (u, k) => (u.gear || []).filter(g => gearSlot(g) % 2 === k).reduce((s, g) => s + gearScore(g), 0)

// A side is a player record: anything carrying a heroes array. A bare array of heroes works too.
export const heroesOf = side => (Array.isArray(side) ? side : side?.heroes || [])

// The hero's output factor. A factor the fit never wrote, or one that is not a positive number,
// counts as 1, so a broken model entry cannot zero a hero out.
export const heroFactor = (id, m = builtinModel) => {
  const f = num(m.hero?.[id])
  return f > 0 ? f : 1
}

// Everything that multiplies a hero's output except the model rate and the hero factor.
export function strength(u, m = builtinModel) {
  return (1 + m.weapon * num(u.weapon)) * (1 + m.gear * score(u, 1)) * (1 + m.skills * (u.skills || []).length)
}

// [hp, damage per second] for every hero of one side. A missing or invalid hp counts as 0: the
// report does not send hit points for some heroes, and such a hero is dead from the first
// second, deals nothing and is never targeted.
export function lineUp(side, m = builtinModel) {
  return heroesOf(side).map(u => [num(u.hp) * (1 + m.gearHp * score(u, 0)), m.rate * heroFactor(u.id, m) * strength(u, m)])
}

// Monte Carlo: win counts, average duration and average damage per hero.
// Both sides act every second; a hero that dies stops dealing damage and stops being targeted.
export function simulate(a, b, m = builtinModel, runs = 1000) {
  const base = [lineUp(a, m), lineUp(b, m)]
  const n = Math.max(base[0].length, base[1].length)
  const slots = Array.from({ length: n }, (_, k) => k)
  let seed = (m.seed || 1) >>> 0
  const rand = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
  const wins = [0, 0, 0]
  const dealt = [base[0].map(() => 0), base[1].map(() => 0)]
  let seconds = 0
  for (let run = 0; run < runs; run++) {
    const hp = base.map(s => s.map(u => u[0]))
    let t = 0
    for (; t < m.cap && hp.every(s => s.some(v => v > 0)); t++) {
      const delta = [slots.map(() => 0), slots.map(() => 0)]
      for (const j of [0, 1]) {
        const live = slots.filter(k => hp[1 - j][k] > 0)
        if (!live.length) continue
        const front = live.filter(k => k < 2)
        for (const k of slots) {
          if (!(hp[j][k] > 0)) continue
          const pool = front.length && rand() < m.frontBias ? front : live
          const dmg = base[j][k][1] * (1 - m.spread + 2 * m.spread * rand()) * (rand() < m.critRate ? m.critMult : 1)
          const target = pool[Math.floor(rand() * pool.length)]
          delta[1 - j][target] += dmg
          dealt[j][k] += dmg
        }
      }
      for (const j of [0, 1]) for (const k of slots) hp[j][k] -= delta[j][k]
    }
    const [x, y] = hp.map(s => s.some(v => v > 0))
    wins[x === y ? 2 : x ? 0 : 1]++
    seconds += t
  }
  return { wins, runs, seconds: seconds / runs, damage: dealt.map(s => s.map(v => v / runs)) }
}
