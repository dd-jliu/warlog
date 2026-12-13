// The trial simulator as a pure function: two sides and a model in, a distribution out.
// The page, the evaluator and the fitter all run this same code, and a model is a flat object
// of numbers, so a fitted model can be stored as JSON and shipped without redeploying the site.

// v3. The report already carries every hero's final attributes, so the model reads them instead
// of rebuilding them: attack, defence, crit rate and crit damage are effects on the unit, and the
// hit points are used as they are. Nothing is added on top, because the report's values already
// include gear, research and buffs.
import { heroArmy } from './lookup.js'

export const builtinModel = {
  id: 'builtin',
  version: 3,
  rate: 1.7001,       // damage per second per point of attack of a hero with factor 1
  hero: {},           // hero id -> output factor; 1 when the hero is not listed
  defScale: 100000,   // a target's defence halves the damage it takes when it equals this
  counter: 0.2,       // damage a hero does not deal to the troop type it is countered by
  spread: 0.2,        // every hit varies by +/- this share
  frontBias: 0.85,   // chance that a hero picks a living front-row target
  cap: 90,            // seconds after which a fight is a draw; a fitted model derives its own
  seed: 1397
}

// The page and the fitter accept a model only when it is v3: an older model has no defScale and
// rebuilds attributes the report already carries.
export const isV3 = m => !!m && m.version === 3

// The effect ids of a unit's final attributes.
export const ATTACK = 50015
export const DEFENSE = 50017
export const CRIT_RATE = 50011
export const CRIT_DAMAGE = 50012

const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
const effectOf = (u, id) => {
  const e = (u.effects || []).find(x => x.effectId === id)
  return e ? num(e.value) : 0
}

// A side is a player record: anything carrying a heroes array. A bare array of heroes works too.
export const heroesOf = side => (Array.isArray(side) ? side : side?.heroes || [])

export const attackOf = u => effectOf(u, ATTACK)
export const defenseOf = u => effectOf(u, DEFENSE)
export const critRateOf = u => Math.min(Math.max(effectOf(u, CRIT_RATE), 0), 1)
export const critMultOf = u => Math.max(effectOf(u, CRIT_DAMAGE), 1)
// The average multiplier a hero's hits get from its own crit numbers.
export const critFactorOf = u => 1 + critRateOf(u) * (critMultOf(u) - 1)

// Troop counters: a tank takes less from a missile, a missile takes less from an aircraft, an
// aircraft takes less from a tank. The key is the attacker, the value the defender that takes
// less from it. A hero the dictionary does not list has no troop type and counters nothing.
const COUNTERED = { missile: 'tank', air: 'missile', tank: 'air' }

// The share of a hit that lands when one hero of troop type `attacker` hits one of type `defender`.
export const counterOf = (attacker, defender, m = builtinModel) => {
  const cut = Math.min(Math.max(num(m.counter), 0), 1)
  return attacker && defender && COUNTERED[attacker] === defender ? 1 - cut : 1
}

// The hero's output factor. A factor the fit never wrote, or one that is not a positive number,
// counts as 1, so a broken model entry cannot zero a hero out.
export const heroFactor = (id, m = builtinModel) => {
  const f = num(m.hero?.[id])
  return f > 0 ? f : 1
}

// What one side brings to the fight. A missing or invalid hp counts as 0: the game sends no hit
// points for some heroes, and such a hero is dead from the first second, deals nothing and is
// never targeted. A hero without an attack effect deals nothing as well.
export function lineUp(side, m = builtinModel) {
  return heroesOf(side).map(u => ({
    hp: num(u.hp),
    out: m.rate * heroFactor(u.id, m) * attackOf(u),
    def: defenseOf(u),
    critRate: critRateOf(u),
    critMult: critMultOf(u),
    army: heroArmy(u.id)
  }))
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
    const hp = base.map(s => s.map(u => u.hp))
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
          const target = pool[Math.floor(rand() * pool.length)]
          const me = base[j][k]
          const foe = base[1 - j][target]
          const crit = rand() < me.critRate ? me.critMult : 1
          const dmg = me.out * (1 - m.spread + 2 * m.spread * rand()) * crit * (m.defScale / (m.defScale + foe.def)) * counterOf(me.army, foe.army, m)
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
