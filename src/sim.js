// The trial simulator as a pure function: two line-ups and a model in, a distribution out.
// The page, the evaluator and the fitter all run this same code, and a model is a flat object
// of numbers, so a fitted model can be stored as JSON and shipped without redeploying the site.
import { gearSlot } from './gear.js'

// The hand-written model the site shipped with. A fitted model has the same shape.
export const builtinModel = {
  id: 'builtin',
  critRate: 0.2,     // chance that one hit crits
  critMult: 1.6,     // damage multiplier of a crit
  spread: 0.2,       // every hit varies by +/- this share
  frontBias: 0.85,   // chance that a hero picks a living front-row target
  tempo: 60,         // seconds the base output is divided by
  weapon: 0.01,      // output bonus per exclusive weapon level
  gearDamage: 0.005, // output bonus per gear score point on slots 1 and 3
  gearHp: 0.005,     // hp bonus per gear score point on slots 2 and 4
  blend: 0.3,        // share of the team average mixed into each hero's output
  cap: 120,          // seconds after which a fight is a draw
  seed: 1397
}

const gearScore = g => (g.equipLv || 0) + (g.promote || 0) + Math.floor((g.equipId || 0) / 100000) * 5
const score = (u, k) => (u.gear || []).filter(g => gearSlot(g) % 2 === k).reduce((s, g) => s + gearScore(g), 0)

// [hp, damage per second] for every hero of one side.
export function lineUp(heroes, m = builtinModel) {
  const atk = u => (u.hp || 0) * (1 + (u.weapon || 0) * m.weapon) * (1 + m.gearDamage * score(u, 1))
  const avg = heroes.reduce((a, h) => a + atk(h), 0) / (heroes.length || 1)
  return heroes.map(u => [(u.hp || 0) * (1 + m.gearHp * score(u, 0)), ((1 - m.blend) * atk(u) + m.blend * avg) / m.tempo])
}

// Monte Carlo: win counts, average duration and average damage per hero.
// Both sides act every second; a hero that dies stops dealing damage and stops being targeted.
export function simulate(a, b, m = builtinModel, runs = 1000) {
  const base = [lineUp(a, m), lineUp(b, m)]
  const n = base[0].length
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
        const front = live.filter(k => k < 2)
        for (const k of slots) {
          if (hp[j][k] <= 0) continue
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
