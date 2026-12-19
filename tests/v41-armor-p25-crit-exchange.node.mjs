import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { isDeepStrictEqual as equal } from 'node:util'
import { gearSlot, swapGear } from '../src/gear.js'
import { builtinModel4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'

const SWIFT = 50015, MCGREGOR = 50013, CHANCE = 50153, PHYSICAL_RESISTANCE = 76058
const values = new Map([
  [410200, { promote: 24, chance: .074 }],
  [510200, { promote: 25, chance: .224 }]
])
const armor = id => ({ equipId: id, equipLv: 40, promote: values.get(id).promote })
const attrs = (u, id) => u.effects?.filter(e => e?.effectId === id) ?? []
const only = (u, id) => attrs(u,id).length === 1 ? attrs(u,id)[0].value : undefined
const indexOfArmor = u => u?.gear?.findIndex(x => gearSlot(x) === 2) ?? -1
const near = (a,b) => assert(Math.abs(a - b) < 1e-10, `${a} vs ${b}`)

// This private test helper can only compare authored, held-fixed snapshots.
// It is not a loader, not a simulator option, and not an item-stat recomposer.
function critOnlyShadow(before, edited) {
  const hold = { status: 'hold', squad: edited }
  if (equal(before, edited)) return { status: 'unchanged', squad: edited }
  if (before.fixture !== 'two-wearer-armor-p25' || !Array.isArray(before.heroes) || before.heroes.length !== 5 ||
      !before.heroes.every((h,i) => h?.unitType === 1 && h.originalSlot === i + 1) ||
      new Set(before.heroes.map(h => h.id)).size !== 5) return hold
  const indices = [SWIFT, MCGREGOR].map(id => before.heroes.map((h,i) => h.id === id ? i : -1).filter(i => i >= 0))
  if (indices.some(x => x.length !== 1)) return hold
  const [a,b] = indices.map(x => x[0])
  const wearers = [before.heroes[a], before.heroes[b]]
  if (!wearers.every((h,i) => h.unitType === 1 && h.originalSlot === indices[i][0] + 1 &&
      Array.isArray(h.gear) && h.gear.filter(x => gearSlot(x) === 2).length === 1 &&
      only(h, PHYSICAL_RESISTANCE) === .4)) return hold
  const [x,y] = wearers.map(indexOfArmor)
  const items = [wearers[0].gear[x], wearers[1].gear[y]]
  if (new Set(items.map(g => g.equipId)).size !== 2 ||
      !items.every((g,i) => values.has(g.equipId) && equal(armor(g.equipId), g) &&
        only(wearers[i], CHANCE) === values.get(g.equipId).chance)) return hold

  const expected = structuredClone(before)
  if (swapGear(expected.heroes, { k:a, m:x }, { k:b, m:y }) !== 'swapped' || !equal(expected, edited))
    return hold
  // Set from the measured pair of field endpoints in this fixture exactly once.
  // Never sum a source value on top of a newly imported or already edited value.
  for (const [i,j] of [[a,x],[b,y]]) {
    const h = expected.heroes[i]
    attrs(h, CHANCE)[0].value = values.get(h.gear[j].equipId).chance
  }
  return { status: 'synthetic-crit-only', squad: expected }
}

function fixture({ reversed = false } = {}) {
  const make = (id, opts = {}) => ({ id, unitType:1, hp:50e6, soldiers:500, gear:opts.gear ?? [],
    effects: Object.entries({ 50015:1e4, 50017:2500, 50154:.3, 76058:.4, ...opts.effect })
      .map(([effectId,value]) => ({ effectId:+effectId, value })) })
  const swift = make(SWIFT, { gear:[{equipId:410100,equipLv:40,promote:24}, armor(410200)], effect:{ [CHANCE]:.074 } })
  const mcgregor = make(MCGREGOR, { gear:[{equipId:410100,equipLv:40,promote:24}, armor(510200)], effect:{ [CHANCE]:.224 } })
  return { fixture:'two-wearer-armor-p25', power:20e6,
    heroes:[...(reversed ? [mcgregor,swift] : [swift,mcgregor]), make(50006),make(50008),make(50009)]
      .map((h,i) => ({ ...h, originalSlot:i+1 })) }
}
function exchange(a) {
  const edited = structuredClone(a)
  const [x,y] = [SWIFT,MCGREGOR].map(id => edited.heroes.findIndex(h => h.id === id))
  swapGear(edited.heroes, {k:x,m:indexOfArmor(edited.heroes[x])}, {k:y,m:indexOfArmor(edited.heroes[y])})
  return edited
}
const withoutChance = a => ({ ...a, heroes:a.heroes.map(h => ({...h, effects:h.effects.filter(e => e.effectId !== CHANCE)})) })

test('source-bound endpoints are reciprocal, reversible, and never appended to a saved effect', () => {
  const { rows } = JSON.parse(readFileSync(new URL('../docs/v41-gear-audit/armor.json',import.meta.url)))
  const [gold, red] = [410200,510200].map(id => rows.find(x => x.id === id))
  assert.deepEqual(gold.replacement, [25,510200])
  assert.deepEqual(gold.base, red.base)
  assert.deepEqual(red.promotionMilestones.find(x => x.code === 25), { code:25, attributeId:20017, effects:{ [CHANCE]:.15 } })
  for (const reversed of [false,true]) {
    const original = fixture({reversed}), unchanged = structuredClone(original)
    const edited = exchange(original), result = critOnlyShadow(original,edited)
    assert.equal(result.status, 'synthetic-crit-only')
    assert.deepEqual(withoutChance(result.squad), withoutChance(edited))
    const after = Object.fromEntries(result.squad.heroes.slice(0,2).map(h => [h.id,only(h,CHANCE)]))
    assert.deepEqual(after, { [SWIFT]:.224, [MCGREGOR]:.074 })
    assert.deepEqual(original, unchanged)
    assert.equal(critOnlyShadow(original,original).status, 'unchanged')
    assert.equal(critOnlyShadow(result.squad,result.squad).status, 'unchanged')
    assert.equal(critOnlyShadow(original,result.squad).status, 'hold') // already replaced the aggregate
    assert.deepEqual(critOnlyShadow(result.squad,exchange(result.squad)).squad, original)
  }
})

test('there is no admission outside the exact pair, unchanged context, and single metadata exchange', () => {
  for (const mutate of [
    p => {p.heroes[0].gear[1].equipLv=39},
    p => {p.heroes[0].gear[1].promote=23},
    p => {p.heroes[1].gear[1].equipId=520200},
    p => {p.heroes[1].gear[1].equipId=510400},
    p => {p.heroes[0].gear.push(armor(410200))},
    p => {p.heroes[0].id=50016},
    p => {p.heroes[0].unitType=4},
    p => {p.heroes[0].effects.push({effectId:CHANCE,value:.074})},
    p => {p.heroes[0].effects=p.heroes[0].effects.filter(e=>e.effectId!==CHANCE)},
    p => {p.heroes[0].effects.find(e=>e.effectId===CHANCE).value=.224},
    p => {p.heroes[0].effects.find(e=>e.effectId===PHYSICAL_RESISTANCE).value=.41}
  ]) {
    const before = fixture()
    mutate(before)
    assert.equal(critOnlyShadow(before,exchange(before)).status === 'synthetic-crit-only', false)
  }
  for (const mutate of [
    p => {p.heroes[0].hp++},
    p => {p.heroes[1].effects.find(e=>e.effectId===50017).value++},
    p => {p.heroes[0].gear[0].equipLv--},
    p => {p.heroes[2].soldiers--},
    p => {p.heroes.reverse()},
    p => {p.power++}
  ]) {
    const before = fixture(), edited = exchange(before)
    mutate(edited)
    assert.equal(critOnlyShadow(before,edited).status, 'hold')
  }
})

const critRoll = (seed, ordinal) => {
  // One dispatch, five weighted draws (all original slots), then a crit/spread pair per hit.
  for (let i=0; i<7+2*ordinal; i++) seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed / 4294967296
}
const run = (version, attacker, defenders, seed, scale) => simulate4WithEngine(attacker, defenders, {
  ...builtinModel4, cap:9.1, seed, scale, buffs:0, shields:0, defScale:0, counter:0, spread:0
}, 1, { engineVersion:version, trace:true }).trace

test('stock metadata and a one-field transfer have different effects, with the same hit and RNG order', t => {
  const original = fixture(), edited = exchange(original)
  const candidate = critOnlyShadow(original,edited).squad
  const attacker = (id, skill, rate=.55) => ({ power:20e6, heroes:[{id,hp:1e8,soldiers:500,
    skills:[{skillId:skill,skillLv:30,slot:1}],
    effects:[{effectId:50015,value:1000},{effectId:50011,value:rate},{effectId:50012,value:2.2}]}] })
  const fitGearRatio = Math.exp(.034497741683701115-.006971686127449061)
  for (const version of ['v4','v4.1']) for (const [owner,skill] of [[50017,501765],[50027,502715]]) {
    let fewer = 0, more = 0
    const a=attacker(owner,skill)
    for (let i=0;i<96;i++) {
      const seed=(Math.imul(i+1,0x9e3779b1)+1397)>>>0
      const base = run(version,a,original,seed,0)
      const metadata = run(version,a,edited,seed,0)
      const transferred = run(version,a,candidate,seed,0)
      assert.deepEqual(metadata,base)
      assert.equal(base.length,1)
      assert.equal(base[0].t,9090)
      assert.equal(base[0].skillId,skill)
      assert.equal(base[0].hits.length,5)
      assert.deepEqual(transferred[0].hits.map(h=>h.slot),base[0].hits.map(h=>h.slot))
      for (const [j, hit] of base[0].hits.entries()) {
        const shadow=transferred[0].hits[j], r=critRoll(seed,j)
        const b=only(original.heroes[hit.slot-1],CHANCE)??0
        const c=only(candidate.heroes[hit.slot-1],CHANCE)??0
        assert.equal(hit.crit, r<Math.max(0,.55-1.133*b))
        assert.equal(shadow.crit, r<Math.max(0,.55-1.133*c))
        if (hit.crit&&!shadow.crit) { assert.equal(hit.slot,1); fewer++ }
        if (!hit.crit&&shadow.crit) { assert.equal(hit.slot,2); more++ }
        const wearerCritMultiplier = 2.2*(1-.2749*.3)
        near(shadow.damage/hit.damage, shadow.crit===hit.crit ? 1 :
          shadow.crit ? wearerCritMultiplier : 1/wearerCritMultiplier)
      }
      const scaleOld=run(version,a,original,seed,1), scaleOnly=run(version,a,edited,seed,1)
      for (const [j,h] of scaleOld[0].hits.entries()) {
        const current=scaleOnly[0].hits[j]
        assert.equal(current.crit,h.crit)
        near(current.damage/h.damage,h.slot===1?fitGearRatio:h.slot===2?1/fitGearRatio:1)
      }
    }
    assert(fewer>0 && more>0)
    const low=attacker(owner,skill,0)
    assert.deepEqual(run(version,low,edited,1397,0),run(version,low,candidate,1397,0))
    t.diagnostic(JSON.stringify({version,skill,runs:96,swiftFewer:fewer,mcgregorMore:more,fitGearRatio}))
  }
})
