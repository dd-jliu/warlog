import test from 'node:test'
import assert from 'node:assert/strict'
import { builtinModel4,simulate4 } from '../src/sim4.js'
import { simulate4WithEngine,simulate4AsyncWithEngine } from '../src/sim41.js'

const h=(id,skillId,effects=[])=>({id,hp:100_000_000,soldiers:100,gear:[],weapon:0,
  skills:[{skillId,skillLv:30,slot:2}],effects:[{effectId:50015,value:10000},...effects]})
const player=u=>({heroes:[u]})
const note={effectId:75750,value:.10000000149011612}
const a=player(h(50014,501415,[note])), b=player(h(50010,501015))
const clocks=(r,id=501415)=>r.trace.filter(e=>e.side===0&&e.skillId===id).map(e=>e.t)
const options={trace:true,taken:true}

test('selected-lineup entry points apply Fiona recurrence without report ID or special demo, V4 retains exact baseline',async()=>{
 for(const seed of [1397,2137,3929]){
  const m={...builtinModel4,seed,cap:40}, td={...options,engineVersion:'v4.1'}
  const old=simulate4(a,b,m,19,options)
  assert.deepEqual(simulate4WithEngine(a,b,m,19,{...options,engineVersion:'v4'}),old)
  const next=simulate4WithEngine(a,b,m,19,td)
  assert.deepEqual(clocks(old),[9090,19090,29090,39090])
  assert.deepEqual(clocks(next),[9090,18180,27270,36360])
  assert.deepEqual(next.trace.filter(e=>e.t<=9090),old.trace.filter(e=>e.t<=9090))
  assert.equal(next.engineExperiment.applied.length,1)
  assert.equal(next.engineExperiment.applied[0].kind,'fiona-tactic-recurrence')
  assert.equal(next.engineExperiment.effective,'v4.1')
  let progress
  const asyncRun=await simulate4AsyncWithEngine(a,b,m,19,td,{pause:async()=>{},onProgress:x=>{progress=x}})
  assert.equal(progress,19)
  assert.deepEqual(asyncRun,next)
 }
})

test('ineligible selected lineups retain V4 mechanics, and an unrelated Stetmann tactic is unchanged',async()=>{
 const m={...builtinModel4,seed:1397,cap:40}, td={...options,engineVersion:'v4.1'}
 for(const roster of [
  player(h(50014,501415,[{effectId:75750,value:.2}])),
  player(h(50014,501415,[{effectId:75650,value:.1}])),
  player(h(50014,501455,[note])),
  player(h(50010,501015,[note]))
 ]){
  const stock=simulate4(roster,b,m,8,options)
  const {engineExperiment,...next}=await simulate4AsyncWithEngine(roster,b,m,8,td,{pause:async()=>{}})
  assert.equal(engineExperiment.effective,'v4.1')
  assert.deepEqual(engineExperiment.applied,[])
  assert.deepEqual(next,stock)
 }
})

test('Fiona requires the final opening effect, not the carried passive or an adjacent binary32 value',async()=>{
 const bits=new DataView(new ArrayBuffer(4))
 bits.setFloat32(0,.1)
 const exactBits=bits.getUint32(0), exact=bits.getFloat32(0)
 const adjacent=[-1,1].map(delta=>{
  bits.setUint32(0,exactBits+delta)
  return bits.getFloat32(0)
 })
 const trials=[
  ['missing opening effect',undefined,false],['explicit zero',0,false],
  ['adjacent lower binary32',adjacent[0],false],['adjacent higher binary32',adjacent[1],false],
  ['exact binary32',exact,true]
 ]
 const m={...builtinModel4,seed:1397,cap:40}, td={...options,engineVersion:'v4.1'}
 for(const [label,value,eligible] of trials){
  const u=h(50014,501415,value===undefined?[]:[{effectId:75750,value}])
  u.skills.push({skillId:501430,skillLv:1,slot:4})
  const roster=player(u), stock=simulate4(roster,b,m,5,options)
  const result=simulate4WithEngine(roster,b,m,5,td), {engineExperiment,...next}=result
  assert.deepEqual(clocks(stock),[9090,19090,29090,39090],label)
  assert.deepEqual(await simulate4AsyncWithEngine(roster,b,m,5,td,{pause:async()=>{}}),result,label)
  if(eligible){
   assert.deepEqual(engineExperiment.applied.map(row=>row.kind),['fiona-tactic-recurrence'],label)
   assert.deepEqual(clocks(next),[9090,18180,27270,36360],label)
   assert.deepEqual(next.trace.filter(e=>e.t<=9090),stock.trace.filter(e=>e.t<=9090),label)
  }else{
   assert.deepEqual(engineExperiment.applied,[],label)
   assert.deepEqual(next,stock,label)
  }
 }
})


// Authored short-roster control: no reports, gear, critical hits or intervening casts.
for (const engineVersion of ['v4', 'v4.1']) {
  test(`${engineVersion}: EW0 Fiona Atomic Blast pays only living eligible slots and caps HP loss`, async () => {
    const hp = 1_000_000, attack = 10_000
    const idle = (id, startingHp = hp) => ({ id, hp: startingHp, soldiers: 100, gear: [], weapon: 0, skills: [], effects: [] })
    const caster = { ...idle(50014), skills: [{ skillId: 501415, skillLv: 30, slot: 2 }],
      effects: [{ effectId: 50015, value: attack }, note] }
    const a = { heroes: [caster, ...[50006, 50009, 50007, 50021].map(id => idle(id))] }
    const b = { heroes: [idle(50019), idle(50016, 0), idle(50005), idle(50010, 1), idle(50011)],
      gorilla: { id: 1000000, hp, soldiers: 100 }, droneUnit: { id: 1000001, attack: 0, skills: [] } }
    const model = { ...builtinModel4, seed: 1397, cap: 10, rate: 1, defScale: 0, spread: 0, counter: 0, buffs: 0, scale: 0 }
    const opts = { ...options, engineVersion, support: true }
    const result = await simulate4AsyncWithEngine(a, b, model, 1, opts, { pause: async () => {} })
    assert.deepEqual(result, simulate4WithEngine(a, b, model, 1, opts))
    assert.equal(result.engineExperiment?.effective, engineVersion === 'v4.1' ? 'v4.1' : undefined)

    assert.equal(result.trace.length, 1)
    const [cast] = result.trace
    assert.deepEqual([cast.side, cast.heroId, cast.skillId], [0, 50014, 501415])
    assert.deepEqual(cast.hp[0], a.heroes.map(unit => unit.hp))
    assert.equal(cast.hp[1].length, 7, 'the drone occupies a slot but cannot be hit')
    assert.deepEqual(cast.hits.map(hit => hit.slot).sort((x, y) => x - y), [1, 3, 4, 5, 6])

    const openingHp = [...b.heroes.map(unit => unit.hp), b.gorilla.hp]
    // Pinned fitted Lv. 30 ratio and static normalization in this neutral control, not a game constant.
    const expectedGross = attack * 2.2439 / 1.2463
    const near = (actual, expected, label) =>
      assert.ok(Math.abs(actual - expected) < 1e-8, `${label}: got ${actual}, expected ${expected}`)
    let gross = 0, hpLoss = 0
    for (const hit of cast.hits) {
      const i = hit.slot - 1
      near(hit.damage, expectedGross, `slot ${hit.slot} gross damage`)
      assert.equal(hit.crit, false)
      assert.equal(hit.absorbed, 0)
      assert.equal(hit.hpAfter, cast.hp[1][i])
      const debit = openingHp[i] - hit.hpAfter
      assert.ok(debit > 0)
      near(debit, Math.min(openingHp[i], hit.damage), `slot ${hit.slot} HP debit`)
      gross += hit.damage
      hpLoss += debit
    }
    assert.equal(cast.hp[1][1], 0, 'slot 2 started dead')
    assert.equal(cast.hp[1][3], 0, 'slot 4 was paid but had only 1 HP left')
    near(hpLoss, 4 * expectedGross + 1, 'total capped HP loss')
    near(gross - hpLoss, expectedGross - 1, 'overkill on slot 4')
    near(result.damage[0][0], gross, 'Fiona gross output')
    assert.equal(result.taken[1].length, b.heroes.length)
    for (const [i, value] of result.taken[1].entries())
      near(value, i === 1 ? 0 : expectedGross, `slot ${i + 1} gross intake`)
    near(result.takenSupport[1], expectedGross, 'Gorilla gross intake outside hero rows')
    assert.deepEqual(result.damageSupport, [0, 0])
  })
}

test('WL494 selected engine exact negative-only scope preserves stock and existing Alpha controls on both sides',async()=>{
 const m={...builtinModel4,seed:1397,cap:40},td={...options,engineVersion:'v4.1'}
 const cases=[
  ['rank25',25,0,30,false],['native Lv31',26,0,31,false],['known incompatible EW10',26,10,30,false],
  ['known incompatible EW31',26,31,30,false],['legal native',26,0,30,true],['omitted rank',undefined,0,30,true],
  ['unknown rank string','25',0,30,true],['omitted weapon',26,undefined,31,true],
  ['equipped cap EW3',26,3,31,true],['equipped cap EW9',26,9,33,true]
 ]
 for(const [label,rank,weapon,skillLv,eligible] of cases)for(const side of [0,1]){
  const actor=h(50014,501415,[note]);actor.skills[0].skillLv=skillLv
  if(rank!==undefined)actor.star=rank
  if(weapon===undefined)delete actor.weapon;else actor.weapon=weapon
  const pair=side?[b,player(actor)]:[player(actor),b],before=structuredClone(pair)
  const stock=simulate4(...pair,m,8,options)
  assert.deepEqual(simulate4WithEngine(...pair,m,8,{...options,engineVersion:'v4'}),stock,label)
  const full=simulate4WithEngine(...pair,m,8,td),{engineExperiment,...next}=full
  const times=z=>z.trace.filter(e=>e.side===side&&e.skillId===501415).map(e=>e.t)
  assert.deepEqual(times(stock),[9090,19090,29090,39090],label)
  if(eligible){
   assert.deepEqual(times(next),[9090,18180,27270,36360],label)
   assert.deepEqual(next.trace.filter(e=>e.t<=9090),stock.trace.filter(e=>e.t<=9090),label)
   assert.equal(engineExperiment.applied.length,1,label)
   assert.deepEqual([engineExperiment.applied[0].kind,engineExperiment.applied[0].side],['fiona-tactic-recurrence',side],label)
  }else{
   assert.deepEqual(engineExperiment.applied,[],label)
   assert.deepEqual(next,stock,label)
  }
  assert.deepEqual(await simulate4AsyncWithEngine(...pair,m,8,td,{pause:async()=>{}}),full,label)
  assert.deepEqual(pair,before,label)
 }
})
