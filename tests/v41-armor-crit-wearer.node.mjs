import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { swapGear } from '../src/gear.js'
import { baseLogScale, damageTypeOf, gearOf, scaleOf } from '../src/scalemodel.js'
import { builtinModel4, lineUp4, supportOf } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { skillModel } from '../src/dict/skillmodel.js'
import { CRIT_CHANCE_CUT, CRIT_DAMAGE_COEFFICIENT } from '../src/critmodel.js'

const { rows, globalPromotionInputs } = JSON.parse(readFileSync(new URL('../docs/v41-gear-audit/armor.json', import.meta.url)))
const sourceAxis = JSON.parse(readFileSync(new URL('../docs/v41-gear-audit/armor-base-effects.json', import.meta.url)))
const sourcePins = JSON.parse(readFileSync(new URL('../docs/v41-gear-audit/armor.json', import.meta.url))).sourcePins
const CHANCE = 50153, DAMAGE = 50154, PHYSICAL = 50015, ENERGY = 50016
const KIM = 50009, WILLIAMS = 50007, DVA = 50017, GORILLA = 1000000
const V4 = 'v4', ALPHA = 'v4.1', versions = [V4, ALPHA]
const POW = 20e6
const m = { ...builtinModel4, buffs: 0, cap: 1.35, shields: 0, scale: 0, defScale: 0, drone: 0, counter: 0, spread: 0 }
const near = (a,b) => assert(Math.abs(a - b) < 1e-10, `${a} vs ${b}`)
const armor = { equipId: 510200, equipLv: 40, promote: 25 }
const radar = { equipId: 510400, equipLv: 40, promote: 25 }
const blue = [{ equipId: 210200, equipLv: 15, promote: 0 }, { equipId: 210400, equipLv: 15, promote: 0 }]
const hero = (id, opts = {}) => ({
  id, hp: 5e7, soldiers: 500, gear: opts.gear ?? [],
  effects: Object.entries({ 50015: 45000, 50017: 2500, 50011: opts.rate ?? .5,
    ...(opts.mult === null ? {} : { 50012: opts.mult ?? 2.2 }), ...opts.effect
  }).map(([effectId, value]) => ({ effectId: Number(effectId), value })),
  skills: opts.skill ? [{ skillId: opts.skill, skillLv: 30, slot: 1 }] : []
})
const caster = (id = PHYSICAL, rate, mult, effect) => hero(id,
  { rate, mult, effect, skill: id === PHYSICAL ? 501545 : 501645 })
const side = heroes => ({ power: POW, heroes })
const stock = (ver, attacker, defenders, changes = {}) =>
  simulate4WithEngine(side([attacker]), side(defenders), { ...m, ...changes }, 1,
    { engineVersion: ver, trace: true, taken: true })
const shot = output => output.trace.find(x => x.side === 0)
const first = output => shot(output).hits[0]
const bySlot = (output, slot) => shot(output).hits.find(x => x.slot === slot)
const uniform = (start, nth) => {
  for (let i = 0; i < nth; i++) start = (Math.imul(1664525, start) + 1013904223) >>> 0
  return start / 4294967296
}
const seeds = Array.from({ length: 2048 }, (_, i) => (Math.imul(i + 1, 0x9e3779b1) + 1397) >>> 0)
const singleton = seeds.find(seed => uniform(seed, 3) > .27 && uniform(seed, 3) < .41)

test('each configured Armor base and promotion-base reference resolves to the pinned numeric leaves', () => {
  const values = sourceAxis.attributeValues
  assert.equal(sourceAxis.sourceRevision, '1.0.328')
  assert.equal(sourceAxis.attributeTableLuaSha256, sourcePins.lw_equip_attribute.luaSha256)
  const seen = new Set()
  const scope = [[],[],[50005,50010],[50005,50010],[50005,50010,76053],
    [50005,50010,75050,75250],[50005,50010,75050,75250]]
  const verify = (r, ref) => {
    const leaf = values[ref.attributeId]
    seen.add(ref.attributeId)
    assert.deepEqual(Object.keys(leaf).map(Number), scope[r.quality])
    assert(Object.values(leaf).every(x => Number.isFinite(x) && x > 0))
  }
  for(const r of rows) {
    for(const ref of [...r.base,...r.promotionBase]) verify(r, ref)
    if(r.quality===6) {
      const shared = rows.find(x => x.id === 410200)
      const sameSuffix = rows.find(x => x.id === r.id - 100000)
      assert.deepEqual(r.base, shared.base)
      assert.deepEqual(r.promotionBase, shared.promotionBase)
      assert.deepEqual(r.base.map(x => values[x.attributeId]), sameSuffix.base.map(x => values[x.attributeId]))
      if (r.id !== 510200) assert.notDeepEqual(r.base, sameSuffix.base)
    }
  }
  assert.equal(seen.size, 292)
  assert.deepEqual(Object.keys(values).map(Number).sort((a,b)=>a-b), [...seen].sort((a,b)=>a-b))
  assert.deepEqual(values[410240], {50005:94065.57,50010:179.18,75050:.075,75250:.075})
  assert.deepEqual(values[510225], {50005:282179.9,50010:537.49,75050:.075,75250:.075})
})

test('every configured armor level-axis position and every independent promotion input remain metadata only', t => {
  const identities = new Map(), spans = { 2: 1, 3: 16, 4: 31, 5: 41, 6: 41 }
  const total = { levelOrdinals: 0, promotionOrdinals: 0, levelEdits: 0, promotionEdits: 0 }
  assert.equal(rows.length, 21)
  assert.deepEqual(globalPromotionInputs, Array.from({ length: 26 }, (_, i) => i))
  // Deliberately keep both final aggregates across every metadata alternative.
  const final = hero(KIM, { effect: { [CHANCE]: .224, [DAMAGE]: .4, 76058: .4 } })
  const attacker = caster()
  const frozen = Object.fromEntries(versions.map(v => [v, stock(v, attacker, [final])]))
  const observe = gear => {
    const target = { ...final, gear: [gear] }, compiled = lineUp4([target])[0]
    assert.deepEqual([...compiled.critTaken], [[CHANCE, .224], [DAMAGE, .4]])
    assert.deepEqual([compiled.hp, compiled.def, compiled.res[76058]], [final.hp, 2500, .4])
    assert.deepEqual([compiled.gearLevel, compiled.gearPromote, compiled.gearTier],
      [gear.equipLv, gear.promote, Number(String(gear.equipId).startsWith('51'))])
    for (const v of versions) assert.deepEqual(stock(v, attacker, [target]), frozen[v])
  }
  for (const row of rows) {
    identities.set(row.quality, (identities.get(row.quality) ?? 0) + 1)
    assert.equal(row.slot, 2)
    assert.deepEqual(row.base.map(x => x.tableIndex), Array.from({ length: spans[row.quality] }, (_, i) => i + 1))
    total.levelOrdinals += row.base.length
    total.promotionOrdinals += row.promotionBase.length
    assert.deepEqual(row.promotionBase.map(x => x.code),
      Array.from({ length: row.quality >= 5 ? 25 : 0 }, (_, i) => i + 1))
    for (let i = 0; i < row.base.length; i++) {
      // Numeric runtime probes across 0..cap; not an assertion that wire
      // equipLv i selects source row i+1 or that every pair is legal.
      observe({ equipId: row.id, equipLv: i, promote: 0 })
      total.levelEdits++
    }
    for (const code of globalPromotionInputs) {
      observe({ equipId: row.id, equipLv: 0, promote: code })
      total.promotionEdits++
    }
    const p25 = row.promotionMilestones.find(x => x.code === 25)
    assert.deepEqual(p25?.effects, row.quality >= 5 ? { [CHANCE]: .15 } : undefined)
    assert(![...row.levelMilestones,...row.promotionMilestones].some(x => Object.hasOwn(x.effects, DAMAGE)))
  }
  assert.deepEqual([...identities], [[2,3],[3,3],[4,6],[5,6],[6,3]])
  assert.deepEqual(total, { levelOrdinals: 606, promotionOrdinals: 225, levelEdits: 606, promotionEdits: 546 })
  const missing = hero(KIM, { gear: [armor] })
  const zero = hero(KIM, { gear: [armor], effect: { [CHANCE]: 0, [DAMAGE]: 0 } })
  assert(!lineUp4([missing])[0].critTaken.has(CHANCE))
  assert(lineUp4([zero])[0].critTaken.has(CHANCE))
  for (const v of versions) assert.deepEqual(stock(v, attacker, [missing]), stock(v, attacker, [zero]))
  t.diagnostic(JSON.stringify({ ...total, nativeSimulations: (total.levelEdits + total.promotionEdits) * versions.length }))
})

test('fixed draws prove positive versus negative incoming effects, on bearer only, in both damage types', () => {
  assert(singleton)
  const r = uniform(singleton, 3) // Arbitration, singleton weighted target, crit, then spread.
  const target = effect => hero(KIM, { effect })
  const go = (v, id, rate, mult, effect, attackerEffects) =>
    first(stock(v, caster(id, rate, mult, attackerEffects), [target(effect)], { seed: singleton }))
  assert.deepEqual([damageTypeOf(PHYSICAL), damageTypeOf(ENERGY)], [0,1])
  for (const version of versions) for (const family of [PHYSICAL, ENERGY]) {
    const crit = go(version, family, r + .08), quiet = go(version, family, r - .08)
    assert.equal(crit.crit, true)
    assert.equal(quiet.crit, false)
    const guard = go(version, family, r + .08, 2.2, { [CHANCE]: .15 })
    const debuff = go(version, family, r - .08, 2.2, { [CHANCE]: -.15 })
    assert.deepEqual(guard, quiet)
    assert.deepEqual(debuff, crit)
    const low = go(version, family, r + .08, 2.2, { [DAMAGE]: .3 })
    const high = go(version, family, r + .08, 2.2, { [DAMAGE]: -.3 })
    assert(low.crit && high.crit)
    near(low.damage / crit.damage, .91753)
    near(high.damage / crit.damage, 1.08247)
    assert.deepEqual(go(version, family, r - .08, 2.2, { [DAMAGE]: .3 }), quiet)
    assert.deepEqual(go(version, family, r + .08, 2.2, {}, { [CHANCE]: .15, [DAMAGE]: .3 }), crit)
  }
})

test('two actual same-slot swaps move the scale covariate but not the crit effect; moving the hero follows the bearer', t => {
  const protect = hero(KIM, { gear: [armor, radar], effect: { [CHANCE]: .15, [DAMAGE]: .3 } })
  const other = hero(WILLIAMS, { gear: blue })
  const a = hero(DVA, { skill: 501765, rate: .8 })
  const pair = [protect, other], changed = structuredClone(pair)
  assert.equal(swapGear(changed, { k: 0, m: 0 }, { k: 0, m: 0 }), 'same')
  assert.equal(swapGear(changed, { k: 0, m: 0 }, { k: 1, m: 1 }), 'type')
  assert.deepEqual(changed, pair)
  for (const slot of [0,1]) assert.equal(swapGear(changed, { k: 0, m: slot }, { k: 1, m: slot }), 'swapped')
  assert.deepEqual(changed.map(gearOf), [{ level: 30, promote: 0, tier: 0 }, { level: 80, promote: 50, tier: 2 }])
  assert.deepEqual(lineUp4(changed).map(x => x.critTaken), lineUp4(pair).map(x => x.critTaken))
  const subset = seeds.slice(0, 128)
  let examples = null
  for (const version of versions) {
    let both = 0, chance = 0, matchedReorders = 0
    const cap = 9.1
    const [orig, edited] = [lineUp4(pair), lineUp4(changed)]
    const factor = u => scaleOf(baseLogScale(u, damageTypeOf(DVA), POW, POW))
    for (const seed of subset) {
      const o = stock(version, a, pair, { cap, seed })
      const change = stock(version, a, changed, { cap, seed })
      const clean = stock(version, a, [hero(KIM, { gear: [armor, radar] }), other], { cap, seed })
      assert.deepEqual(o, change)
      const H = slot => bySlot(o, slot)
      const H2 = slot => bySlot(clean, slot)
      if (!H(1).crit && H2(1).crit) chance++
      if (H(1).crit && H(2).crit) {
        both++
        const reordered = stock(version, a, [other, protect], { cap, seed })
        near(H(1).damage / H(2).damage, .91753)
        const attackOrder = shot(o).hits.map(x => x.slot)
        assert.deepEqual(shot(reordered).hits.map(x => x.slot), attackOrder)
        for (const [i, h] of shot(reordered).hits.entries()) {
          // Cast arbitration, both target draws, then each crit/spread pair.
          const chance = .8 - (h.slot === 2 ? .15 * CRIT_CHANCE_CUT : 0)
          assert.equal(h.crit, uniform(seed, 4 + 2 * i) < chance)
        }
        if (bySlot(reordered, 2).crit && bySlot(reordered, 1).crit) {
          matchedReorders++
          near(bySlot(reordered, 2).damage / bySlot(reordered, 1).damage, .91753)
        }
      }
      const scaled = stock(version, a, pair, { cap, seed, scale: 1 })
      const scaledSwap = stock(version, a, changed, { cap, seed, scale: 1 })
      for (const slot of [1,2]) {
        const i = slot - 1
        assert.equal(bySlot(scaled, slot).crit, bySlot(scaledSwap, slot).crit)
        near(bySlot(scaledSwap, slot).damage / bySlot(scaled, slot).damage, factor(edited[i]) / factor(orig[i]))
      }
    }
    assert(both > 0 && chance > 0 && matchedReorders > 0)
    const witness = { both, chance, matchedReorders, scaleSwapRatios: orig.map((u,i) => factor(edited[i]) / factor(u)) }
    if (examples) assert.deepEqual(witness, examples)
    examples = witness
  }
  for (const slot of [0,1]) assert.equal(swapGear(changed, { k: 0, m: slot }, { k: 1, m: slot }), 'swapped')
  assert.deepEqual(changed, pair)
  t.diagnostic(JSON.stringify(examples))
})

// Observe the actual native hit pipeline. A test-only lineup with an existing
// ally cast replaced by a signed marker distinguishes static/active layers.
// Neither engine's public entry or production sources are modified.
async function detached(version) {
  const path = new URL(version === V4 ? '../src/sim4.js' : '../src/sim41-core.js', import.meta.url)
  let code = readFileSync(path, 'utf8').replace(/from '(\.\/[^']+)'/g, (_, rel) => "from '" + new URL(rel, path).href + "'")
  const repl = (anchor, to) => {
    assert.equal(code.split(anchor).length, 2)
    code = code.replace(anchor, to)
  }
  const base = version === V4 ? 'const base = [lineUp4(a), lineUp4(b)]'
    : 'const base = opts.demoLineups ?? [lineUp41(a), lineUp41(b)]'
  repl(base, base.replace('const base = ', 'const base = opts.critShadowLineups ?? '))
  repl('const crit = rand() < critChance ? critDamage : 1', `
          const roll = rand(), rolled = roll < critChance
          const crit = rolled ? critDamage : 1
          opts.observeCrit?.({ at, roll, critChance, critDamage, rolled,
            staticState:[...foe.critTaken], activeState:live && [...live] })`.trimStart())
  return (await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))).simulate4
}

test('signed static and live layers differ; the trace indicator is multiplier > 1, not necessarily a crit roll', async t => {
  const weapons = Object.entries(skillModel).flatMap(([s,row]) => Object.values(row.buffs ?? {})
    .filter(b => b.effects?.[CHANCE] || b.effects?.[DAMAGE])
    .map(b => [Number(s), row.heroes, b.effects[DAMAGE]?.value]))
  assert.deepEqual(weapons, [[800023,[GORILLA],-.06],[800024,[GORILLA],-.065],[800025,[GORILLA],-.068],[800026,[GORILLA],-.074]])
  assert.deepEqual(supportOf({ gorilla: { id: GORILLA, hp: 1e7, skills: [{ skillId: 800023 }] } })[0].skills, [])
  const samples = []
  for (const version of versions) {
    const testEngine = await detached(version)
    const go = (baseCrit, incoming, active, buffs = 1) => {
      const a = side([caster(PHYSICAL, 1, baseCrit)]), b = side([hero(WILLIAMS, { skill: 500715, effect: incoming })])
      const [x,y] = [a,b].map(lineUp4)
      x[0].skills[0].at = 9091
      y[0].skills[0].buffs[0].effects = new Map(Object.entries(active).map(([k,v]) => [+k,v]))
      const observed = []
      const sim = testEngine(a, b, { ...m, buffs, cap: 9.1 }, 1, {
        trace: true, critShadowLineups: [x,y], observeCrit: e => observed.push(e)
      })
      assert.equal(observed.length, 1)
      assert.equal(observed[0].at, 9091)
      return [observed[0], first(sim)]
    }
    const s = { [CHANCE]: .15, [DAMAGE]: .3 }, b = { [CHANCE]: -.04, [DAMAGE]: -.06 }
    const [yes] = go(2.2, s, b)
    const [no] = go(2.2, s, b, 0)
    near(yes.critChance, 1 - CRIT_CHANCE_CUT * (.15 - .04))
    near(no.critChance, 1 - CRIT_CHANCE_CUT * .15)
    near(yes.critDamage, 2.2 * (1 - CRIT_DAMAGE_COEFFICIENT * .3) * (1 + CRIT_DAMAGE_COEFFICIENT * .06))
    near(no.critDamage, 2.2 * (1 - CRIT_DAMAGE_COEFFICIENT * .3))
    const [atZero] = go(2.2, s, { [CHANCE]: 0, [DAMAGE]: 0 })
    assert.equal(yes.roll, atZero.roll) // same writes, altered values only
    assert.equal(atZero.critChance, no.critChance)
    assert.equal(atZero.critDamage, no.critDamage)
    const [badRoll, flagged] = go(null, { [DAMAGE]: .3, [CHANCE]: -.15 }, { [CHANCE]: 0 })
    assert(badRoll.critChance > 1 && badRoll.rolled && !flagged.crit)
    near(badRoll.critDamage, .91753)
    assert.equal(go(2.2, { [CHANCE]: 1 }, { [CHANCE]: 0 })[0].critChance, 0)
    samples.push({ version, combinedChance: yes.critChance, combinedDamage: yes.critDamage, thresholdAbove1: badRoll.critChance })
  }
  t.diagnostic(JSON.stringify(samples))
})
