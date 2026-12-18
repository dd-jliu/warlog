import test from 'node:test'
import assert from 'node:assert/strict'
import { toPlayer,parsePlayers } from '../src/players.js'
import { heroSkills } from '../src/dict/heroskills.js'
import { skillOf } from '../src/skillmodel.js'
import { castIntervalOf } from '../src/castinterval.js'
import { builtinModel4,lineUp4,loadoutOf } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'

const HERO=50018, FAMILY=501820, FINAL_ATK=50015, OPENING_ATK_PROPERTY=75150
const BASE_HIT=501803, BASE_TACTIC=501815, EW_HIT=501845, EW_TACTIC=501855
const SHARED_MARKER=501820
const steps=[.11,.15,.19,.23,.27,.31]
const ranks=heroSkills[HERO].skills.filter(s=>s.g===FAMILY)
const carry=(skillId,slot=1,skillLv=30)=>({skillId,slot,skillLv})
const hero=(id,skills=[],fields={})=>({
  id,name:'Synthetic '+id,weapon:0,skills,hp:3_000_000,soldiers:100,gear:[],
  effects:[{effectId:FINAL_ATK,value:12500},{effectId:50017,value:29000}],...fields
})
const a={name:'Synthetic A',power:1e7,heroes:[
  hero(50006),
  hero(50007),
  hero(HERO,[carry(BASE_HIT,1,10),carry(BASE_TACTIC,2)]),
  hero(50016),
  hero(50009)
]}
// The frozen 501803 template has positive weight on support slot 6 only.
const b={name:'Synthetic B',power:1e7,gorilla:{id:1100000,hp:3_000_000,soldiers:100},heroes:[
  hero(50020,[carry(502005)]),
  hero(50017),
  hero(50019),
  hero(50021),
  hero(50022)
]}
const summaryWith=(weapon,tranche=null,effectValue=null,attack=12500)=>{
  const report={id:'1333333333333333302',sides:[{
    ...a,heroes:a.heroes.map(h=>h.id!==HERO?h:{
      ...h,weapon,
      skills:weapon>0?[carry(EW_HIT),carry(EW_TACTIC,2)]:h.skills,
      effects:[
        ...(attack===null?[]:[{effectId:FINAL_ATK,value:attack}]),
        {effectId:50017,value:29000},
        ...(effectValue===null?[]:[{effectId:OPENING_ATK_PROPERTY,value:effectValue}])
      ]
    })
  },b],units:[]}
  const owner=report.sides[0].heroes[2]
  if(tranche!==null)owner.skills.push(carry(tranche.id,3,tranche.ml))
  const pair=parsePlayers(JSON.stringify({players:[toPlayer(report,0),toPlayer(report,1)]}),{snapshots:true})
  assert.equal(pair.length,2)
  return {pair,owner}
}
const opts={trace:true,taken:true,troops:true}
const engines=['v4','v4.1']
const seeds=[1397,2137,3929,7907]
const run=(pair,engineVersion,seed,cap=10.2)=>simulate4WithEngine(
  ...pair,{...builtinModel4,cap,seed},1,{...opts,engineVersion}
)
const ownTrace=r=>r.trace.filter(e=>e.side===0&&e.heroId===HERO)
const firstShot=r=>ownTrace(r).find(e=>e.t===1000).hits[0]
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8, x+' != '+y)

test('six exact gold Antimatter Armor properties are distinct from the numerical EW marker ID',()=>{
  assert.deepEqual(ranks.map(s=>s.id),Array.from({length:6},(_,i)=>FAMILY+i))
  for(const [tier,s] of ranks.entries()){
    assert.equal(s.at,3)
    assert.equal(s.tt,3)
    assert.equal(s.iv,90000)
    assert.equal(s.cd,undefined)
    assert.equal(s.bf,undefined)
    assert.deepEqual(s.pp,[[OPENING_ATK_PROPERTY,steps[tier],.003]])
    assert.equal(skillOf(s.id),null)
    assert.equal(castIntervalOf(s.id),null)
    assert.deepEqual(loadoutOf(hero(HERO,[carry(s.id,3,s.ml)])),[])
  }
  assert.equal(SHARED_MARKER,ranks[0].id)
  const native=loadoutOf(hero(HERO,[carry(EW_HIT)],{weapon:1}))[0]
  assert.equal(native.id,EW_HIT)
  assert.equal(native.at,1000)
  assert.equal(native.every,1000)
  assert.deepEqual(native.buffs,[])
})

test('normal saved-player input preserves the supplied final attack separately from any raw opening bonus',()=>{
  const rank=ranks[5], bonus=.31+30*.003
  const {pair,owner}=summaryWith(0,rank,bonus)
  const saved=pair[0].heroes[2]
  assert.deepEqual(saved.effects,owner.effects)
  assert.notEqual(saved.effects,owner.effects)
  assert.equal(lineUp4(pair[0])[2].attack,12500)
  const missing=summaryWith(0,rank,bonus,null)
  assert.equal(lineUp4(missing.pair[0])[2].attack,0)
  const r=run(missing.pair,'v4.1',1397,1.1)
  assert.equal(firstShot(r).damage,0,'a percentage does not synthesize a missing final attack')
})

test('carry alone, raw property alone, and both preserve actual V4 and V4.1 results in base and EW builds',()=>{
 for(const weapon of [0,10]){
  const stock=summaryWith(weapon).pair
  const controls=ranks.flatMap((s,i)=>[summaryWith(weapon,s).pair,
    summaryWith(weapon,null,steps[i]+s.ml*.003).pair,
    summaryWith(weapon,s,steps[i]+s.ml*.003).pair])
  assert.deepEqual(lineUp4(stock[0])[2].skills.map(s=>s.id),
    weapon?[EW_HIT,EW_TACTIC]:[BASE_HIT,BASE_TACTIC])
  for(const pair of controls) assert.deepEqual(lineUp4(pair[0]),lineUp4(stock[0]))
  for(const engine of engines) for(const seed of seeds){
    const baseline=run(stock,engine,seed)
    assert.ok(firstShot(baseline).damage>0)
    if(!weapon)assert.equal(firstShot(baseline).slot,6)
    assert.deepEqual(ownTrace(baseline).filter(e=>e.t===9090).map(e=>e.skillId),[weapon?EW_TACTIC:BASE_TACTIC])
    for(const input of controls) {
      const before=structuredClone(input)
      assert.equal(JSON.stringify(run(input,engine,seed)),JSON.stringify(baseline))
      assert.deepEqual(input,before)
    }
  }
 }
})

test('changing the actual final 50015 changes the same positive hit; the raw percentage does not',()=>{
 const rank=ranks[5], bonus=.31+30*.003
 const stock=summaryWith(10,rank,bonus,12500)
 const inflated=summaryWith(10,rank,bonus,12500*(1+bonus))
 assert.equal(lineUp4(inflated.pair[0])[2].attack,17500)
 for(const engine of engines){
   const b=firstShot(run(stock.pair,engine,1397,1.1))
   const a=firstShot(run(inflated.pair,engine,1397,1.1))
   assert.equal(a.slot,b.slot)
   near(a.damage,b.damage*1.4)
 }
})
