import test from 'node:test'
import assert from 'node:assert/strict'
import { heroSkills } from '../src/dict/heroskills.js'
import { effects } from '../src/dict/effects.js'
import { skillOf } from '../src/skillmodel.js'
import { castIntervalOf } from '../src/castinterval.js'
import { builtinModel4, droppedOf, lineUp4, loadoutOf } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'

const SARAH=50027, FALCON=502720, MONSTER_DAMAGE=75953
const tiers=[.06,.09,.12,.15,.18,.21]
const variants=heroSkills[SARAH].skills.filter(s=>s.g===FALCON)
const carry=(skillId,slot=1,skillLv=30)=>({skillId,slot,skillLv})
const hero=(id,skills=[],fields={})=>({
  id,skills,hp:3_000_000,soldiers:100,gear:[],effects:[{effectId:50015,value:10000}],...fields
})
const a={
  power:1e6,
  heroes:[
    hero(50006),
    hero(50007),
    hero(50018,[carry(501845)]),
    hero(SARAH,[carry(502705),carry(502715,2),carry(502735,4,1)]),
    hero(50017,[carry(501755)])
  ]
}
const b={
  power:1e6,
  heroes:[
    hero(50006,[carry(500645)]),
    hero(50007,[carry(500705)]),
    hero(50016,[carry(501645)]),
    hero(50020,[carry(502005)]),
    hero(50019,[carry(501905)])
  ],
  gorilla:{id:1100000,hp:3_000_000,soldiers:100}
}
const opts={trace:true,taken:true,troops:true,bucketMs:1000}
const engines=['v4','v4.1']
const seeds=[1397,2137,3929,7907]
const challenge=(left,right,engineVersion,seed,flip=false)=>simulate4WithEngine(
  ...(flip?[right,left]:[left,right]),
  {...builtinModel4,cap:19.2,seed},1,{...opts,engineVersion}
)
function addVariant({id,ml},profile) {
  const ratio=tiers[id-FALCON]+ml*.0015
  return {
    ...a,heroes:a.heroes.map(h=>({
      ...h,
      skills:profile!=='opening-stat-only'&&h.id===SARAH?[...h.skills,carry(id,3,ml)]:h.skills,
      // Supply the already populated raw effect on each rear aircraft,
      // including Sarah. Do not have the engine derive it from a passive.
      effects:profile!=='carry-only'&&[50018,SARAH,50017].includes(h.id)?
        [...h.effects,{effectId:MONSTER_DAMAGE,value:ratio}]:h.effects
    }))
  }
}

test('the six exact gold Falcon Strike variants are static monster damage without a native cast',()=>{
  assert.equal(effects[MONSTER_DAMAGE].name,'Increase Damage to Monsters')
  assert.deepEqual(variants.map(s=>s.id),Array.from({length:6},(_,i)=>FALCON+i))
  for(const [tier,s] of variants.entries()){
    assert.equal(s.at,3)
    assert.equal(s.tt,3)
    assert.equal(s.iv,90000)
    assert.equal(s.cd,undefined)
    assert.equal(s.bf,undefined)
    assert.deepEqual(s.pp,[[MONSTER_DAMAGE,tiers[tier],.0015]])
    assert.equal(skillOf(s.id),null)
    assert.equal(castIntervalOf(s.id),null)
    const only=hero(SARAH,[carry(s.id,3,s.ml)])
    assert.deepEqual(loadoutOf(only),[])
    assert.deepEqual(droppedOf(only),[s.id])
  }
  // The purple owner has a separate source tree, not a donor for the gold passive.
  assert.deepEqual(loadoutOf(hero(40019,[carry(401925),carry(502725,2)])),[])
})

test('exact carry and raw monster stat independently preserve the whole compiled PvP lineup',()=>{
  const base=lineUp4(a)
  assert.deepEqual(base.slice(2).map(h=>h.army),['air','air','air'])
  for(const row of variants) for(const profile of ['carry-only','opening-stat-only','carry-and-opening-stat']){
    const candidate=addVariant(row,profile)
    assert.deepEqual(lineUp4(candidate),base,[row.id,profile].join('/'))
    assert.deepEqual(loadoutOf(candidate.heroes[3]).map(s=>s.id),[502705,502715])
  }
})

test('ordinary opponents and the active enemy Gorilla get identical Sarah damage in both public engines',()=>{
  for(const engine of engines) for(const seed of seeds) for(const flip of [false,true]){
    const base=challenge(a,b,engine,seed,flip), side=flip?1:0
    const casts=base.trace.filter(x=>x.t===9090&&x.side===side&&x.heroId===SARAH&&x.skillId===502715)
    assert.equal(casts.length,1)
    assert.deepEqual(casts[0].hits.map(h=>h.slot).sort((x,y)=>x-y),[1,2,3,4,5,6])
    assert.ok(casts[0].hits.every(h=>h.damage>0))
    for(const row of variants) for(const profile of ['carry-only','opening-stat-only','carry-and-opening-stat']){
      const candidate=addVariant(row,profile)
      assert.equal(JSON.stringify(challenge(candidate,b,engine,seed,flip)),JSON.stringify(base),
        [engine,seed,flip,row.id,profile].join('/'))
    }
  }
})

test('a different recognized Aircraft ATK stat changes the same hit, so the static negative control is not inert',()=>{
  const boosted={...a,heroes:a.heroes.map(h=>h.id!==SARAH?h:{
    ...h,effects:[...h.effects,{effectId:75155,value:.13}]
  })}
  assert.equal(lineUp4(boosted)[3].boost,.13)
  for(const engine of engines) {
    const report=x=>challenge(x,b,engine,1397).trace.find(e=>e.side===0&&e.skillId===502715&&e.t===9090)
    const stock=report(a), altered=report(boosted)
    assert.deepEqual(altered.hits.map(h=>h.slot),stock.hits.map(h=>h.slot))
    assert.ok(altered.hits.every((h,i)=>h.damage>stock.hits[i].damage))
  }
})
