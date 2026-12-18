import test from 'node:test'
import assert from 'node:assert/strict'
import { toPlayer,parsePlayers } from '../src/players.js'
import { heroSkills } from '../src/dict/heroskills.js'
import { skillOf } from '../src/skillmodel.js'
import { castIntervalOf } from '../src/castinterval.js'
import { builtinModel4,lineUp4,loadoutOf } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'

const HERO=50019, SPECIALIST=501962, DVA=50017, BASIC=501905, TACTIC=501955
const rawProps=[75050,75150,75250], nominal=.075, power=1e7
const attrs={hp:4_000_000,attack:12000,def:20000}
const air=new Set([50019,50017,50018])
const carry=(skillId,slot=1,skillLv=30)=>({skillId,slot,skillLv})
const hero=(id,skills=[],fields={})=>({
  id,name:'Synthetic '+id,weapon:0,skills,hp:attrs.hp,maxHp:5_000_000,hpAfter:19,
  soldiers:100,gear:[],effects:[{effectId:50015,value:attrs.attack},{effectId:50017,value:attrs.def}],
  ...fields
})
const a={name:'Synthetic A',power,heroes:[
  hero(50006),hero(50022),hero(HERO,[carry(BASIC),carry(TACTIC,2)]),
  hero(DVA,[carry(501755)]),hero(50018)
]}
const b={name:'Synthetic B',power,heroes:[
  hero(50007,[carry(500705)]),hero(50020),hero(50016,[carry(501645)]),hero(50021),hero(50009)
]}
const scalar=(heroId,mode)=>mode==='all'||mode==='air'&&air.has(heroId)||mode==='nonair'&&!air.has(heroId)
const open=x=>({hp:x.hp,attack:x.attack,def:x.def})
const engines=['v4','v4.1']
const seeds=[1397,2137,3929,7907]
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8, x+' != '+y)

function squadAt({weapon=19,property='none',grow=false}={}){
  const report={id:'1333333333333333303',sides:[{
    ...a,heroes:a.heroes.map(h=>{
      const active=scalar(h.id,property), n=grow&&h.id===DVA?1+nominal:1
      return {
        ...h,weapon:h.id===HERO?weapon:h.weapon,
        skills:h.id===HERO&&weapon>=20?[...h.skills,carry(SPECIALIST,7,1)]:h.skills,
        hp:h.hp*n,effects:[
          ...h.effects.map(e=>({...e,value:e.value*n})),
          ...(active?rawProps.map(effectId=>({effectId,value:nominal})):[])
        ]
      }
    })
  },b],units:[]}
  const pair=parsePlayers(JSON.stringify({players:[toPlayer(report,0),toPlayer(report,1)]}),{snapshots:true})
  assert.equal(pair.length,2)
  return {pair,report}
}
const run=(pair,engineVersion,seed,cap=10.2)=>simulate4WithEngine(
  ...pair,{...builtinModel4,cap,seed},1,{engineVersion,trace:true,taken:true,troops:true}
)
const firstDva=r=>r.trace.find(e=>e.side===0&&e.heroId===DVA&&e.skillId===501755).hits[0]

test('exact Carlie Aircraft Specialist carry is an opening property, not an engine cast',()=>{
  const row=heroSkills[HERO].skills.find(s=>s.id===SPECIALIST)
  assert.equal(row.g,SPECIALIST)
  assert.equal(row.ml,1)
  assert.equal(row.at,3)
  assert.equal(row.tt,2)
  assert.equal(row.iv,90000)
  assert.equal(row.tc,'3','this is the compact skill row, not the PvP effect selector')
  assert.deepEqual(row.pp,rawProps.map(id=>[id,nominal,0]))
  assert.equal(row.bf,undefined)
  assert.equal(skillOf(SPECIALIST),null)
  assert.equal(castIntervalOf(SPECIALIST),null)
  assert.deepEqual(loadoutOf(hero(HERO,[carry(SPECIALIST,7,1)],{weapon:20})),[])
})

test('normal saved-player import retains the supplied finals and raw properties without reallocating between troops',()=>{
  const {pair,report}=squadAt({weapon:20,property:'air'})
  const saved=pair[0], compiled=lineUp4(saved)
  assert.deepEqual(compiled.map(x=>x.army),['tank','missile','air','air','air'])
  assert.deepEqual(compiled.map(open),Array.from({length:5},()=>attrs))
  assert.equal(saved.heroes[2].weapon,20)
  assert.equal(saved.heroes[2].skills.find(s=>s.skillId===SPECIALIST).skillLv,1)
  assert.equal(saved.heroes[2].hpAfter,undefined)
  for(const [i,h] of saved.heroes.entries()){
    assert.deepEqual(h.effects,report.sides[0].heroes[i].effects)
    assert.notEqual(h.effects,report.sides[0].heroes[i].effects)
    assert.deepEqual(h.effects.filter(e=>rawProps.includes(e.effectId)).map(e=>e.effectId),air.has(h.id)?rawProps:[])
  }
})

test('both engine selections leave supplied mixed-squad totals and complete results intact across EW20',()=>{
  const baseline=squadAt().pair, expected=lineUp4(baseline[0])
  assert.deepEqual(expected[2].skills.map(s=>s.id),[BASIC,TACTIC])
  const comparisons=[
    ...['air','nonair','all'].map(property=>squadAt({weapon:19,property}).pair),
    ...[20,30].flatMap(weapon=>['none','air','nonair','all'].map(property=>squadAt({weapon,property}).pair))
  ]
  for(const pair of comparisons)assert.deepEqual(lineUp4(pair[0]),expected)
  for(const engine of engines)for(const seed of seeds){
    const original=run(baseline,engine,seed)
    assert.ok(firstDva(original).damage>0)
    assert.ok(original.trace.some(e=>e.heroId===HERO&&e.skillId===BASIC&&e.hits.length))
    assert.ok(original.trace.some(e=>e.heroId===HERO&&e.skillId===TACTIC&&e.t===9090))
    assert.ok(!original.trace.some(e=>e.skillId===SPECIALIST))
    for(const input of comparisons){
      const snapshot=structuredClone(input)
      assert.equal(JSON.stringify(run(input,engine,seed)),JSON.stringify(original))
      assert.deepEqual(input,snapshot)
    }
  }
})

test('a change in supplied final attributes is consumed; a carry is not a second +7.5 percent',()=>{
  const base=squadAt({weapon:20,property:'air'}).pair
  const adjusted=squadAt({weapon:20,property:'air',grow:true}).pair
  const x=lineUp4(adjusted[0])[3]
  assert.equal(x.id,DVA)
  assert.deepEqual(open(x),Object.fromEntries(Object.entries(attrs).map(([k,v])=>[k,v*(1+nominal)])))
  for(const engine of engines){
    const g=firstDva(run(adjusted,engine,1397,2))
    const b=firstDva(run(base,engine,1397,2))
    assert.equal(g.slot,b.slot)
    near(g.damage,b.damage*(1+nominal))
  }
})
