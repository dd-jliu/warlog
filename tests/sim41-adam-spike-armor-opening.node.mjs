import test from 'node:test'
import assert from 'node:assert/strict'
import { heroSkills } from '../src/dict/heroskills.js'
import { skillOf } from '../src/skillmodel.js'
import { castIntervalOf } from '../src/castinterval.js'
import { builtinModel4, lineUp4, loadoutOf } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { baseLogScale,damageTypeOf,scaleOf } from '../src/scalemodel.js'
import { TAKEN_STATE_EXPONENT } from '../src/buffmodel.js'

const HERO=50022, BASE=502220, STAT=76050, FOIL=50010, NORMAL=501005
const ranks=heroSkills[HERO].skills.filter(s=>s.g===BASE)
const startValues=[.025,.04,.055,.07,.085,.10]
const carry=(skillId,slot=1,skillLv=30)=>({skillId,slot,skillLv})
const hero=(id,skills=[],resistance=undefined,weapon=0)=>({
  id,weapon,skills,hp:3_000_000,soldiers:100,gear:[],effects:[
    {effectId:50015,value:10000},{effectId:50017,value:29000},
    ...(resistance===undefined?[]:[{effectId:STAT,value:resistance}])
  ]
})
const squad=(...heroes)=>({power:1e7,heroes})
const foe=squad(hero(FOIL,[carry(NORMAL)]))
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8, x+' != '+y)
const engines=['v4','v4.1']
const seeds=[1397,2137,3929,7907]
const run=(defenders,engineVersion,seed,{flip=false,buffs=1,cap=2}={})=>simulate4WithEngine(
  ...(flip?[foe,defenders]:[defenders,foe]),
  {...builtinModel4,buffs,shields:0,cap,seed,spread:0},
  1,{engineVersion,trace:true,taken:true}
)
const hit=(r,t=1450)=>r.trace.find(x=>x.heroId===FOIL&&x.skillId===NORMAL&&x.t===t).hits[0]

test('all six exact base Spike Armor ranks are opening properties without another scheduled cast',()=>{
  assert.deepEqual(ranks.map(r=>r.id),Array.from({length:6},(_,i)=>BASE+i))
  for(const [star,s] of ranks.entries()){
    assert.equal(s.at,3)
    assert.equal(s.tt,3)
    assert.equal(s.pc,'7')
    assert.equal(s.pn,'2')
    assert.equal(s.cd,undefined)
    assert.equal(s.iv,90000)
    assert.equal(s.bf,undefined)
    assert.deepEqual(s.pp,[[STAT,startValues[star],.001]])
    assert.equal(skillOf(s.id),null)
    assert.equal(castIntervalOf(s.id),null)
    assert.deepEqual(loadoutOf(hero(HERO,[carry(s.id,3,s.ml)])),[])
  }
})

test('in actual V4 and V4.1 predictions a base carry does not recreate or increase a supplied opening total',()=>{
  for(const engine of engines) for(const seed of seeds) for(const flip of [false,true]) for(const value of [undefined,.569]){
    const bare=squad(hero(HERO,[],value)), stock=run(bare,engine,seed,{flip})
    assert.ok(hit(stock).damage>0)
    for(const s of ranks){
      const exact=squad(hero(HERO,[carry(s.id,3,s.ml)],value))
      const snapshot=structuredClone(exact)
      assert.deepEqual(lineUp4(exact),lineUp4(bare))
      assert.equal(JSON.stringify(run(exact,engine,seed,{flip})),JSON.stringify(stock))
      assert.deepEqual(exact,snapshot)
    }
  }
})

test('the opening 76050 reader is active and the supplied total is used exactly once',()=>{
  const move=squad(hero(HERO,[carry(502225,3)],.569))
  const natural=squad(hero(HERO,[carry(502225,3)]))
  const excess=squad(hero(HERO,[carry(502225,3)],.569+.13))
  const scale=p=>scaleOf(baseLogScale(lineUp4(p)[0],damageTypeOf(FOIL),p.power,foe.power))
  for(const engine of engines){
    const no=hit(run(natural,engine,1397)).damage
    const base=hit(run(move,engine,1397)).damage
    const inflated=hit(run(excess,engine,1397)).damage
    assert.ok(0<inflated&&inflated<base&&base<no)
    near(base/no,scale(move)/scale(natural))
    near(inflated/base,scale(excess)/scale(move))
  }
})

test('the current input keeps the supplied opening total on its saved hero; a slot edit cannot authorize a new attribution',()=>{
  const first=hero(HERO,[carry(502225,3)],.569)
  const rear=hero(50016,[],.2)
  const other=[hero(50006),hero(50007)]
  const before=lineUp4(squad(first,...other,rear))
  const after=lineUp4(squad(rear,...other,first))
  assert.deepEqual([before[0].id,before[0].slot,before[0].res[STAT]],[HERO,1,.569])
  assert.deepEqual([after[3].id,after[3].slot,after[3].res[STAT]],[HERO,4,.569])
  assert.deepEqual([after[0].id,after[0].slot,after[0].res[STAT]],[50016,1,.2])
})

test('the existing exclusive-weapon 502225 marker and 502272 can still act dynamically, independently of base carry protection',()=>{
  const passive=squad(hero(HERO,[],.569))
  // Use only the exact EW tactic here, not a simultaneous base passive carry.
  const ew=squad(hero(HERO,[carry(502255,2,37)],.569,10))
  assert.equal(lineUp4(ew)[0].res[STAT],.569)
  const marker=lineUp4(ew)[0].skills[0].buffs.find(x=>x.id===502225)
  assert.equal(marker.effects.get(STAT),.137)
  const dynamicShares=(1-.137)*(1-.1)
  for(const engine of engines){
    const no=run(passive,engine,1397,{buffs:1,cap:10.2})
    const yes=run(ew,engine,1397,{buffs:1,cap:10.2})
    near(hit(no).damage,hit(yes).damage)
    assert.deepEqual(yes.trace.filter(e=>e.heroId===HERO).map(e=>[e.skillId,e.t]),[[502255,9090]])
    near(hit(yes,10150).damage,hit(no,10150).damage*Math.pow(dynamicShares,TAKEN_STATE_EXPONENT))
  }
})
