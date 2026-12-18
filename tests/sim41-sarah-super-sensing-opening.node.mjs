import test from 'node:test'
import assert from 'node:assert/strict'
import { read } from '../src/read.js'
import { toPlayer, parsePlayers, restoreSimulationInputs } from '../src/players.js'
import { heroSkills } from '../src/dict/heroskills.js'
import { skillOf } from '../src/skillmodel.js'
import { castIntervalOf } from '../src/castinterval.js'
import { builtinModel4, lineUp4, loadoutOf } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'

const HERO=50027, FAMILY=502730, TACTIC=502715, NORMAL=502705, HASTE=75750
const REP=1333333333333333301n
const total={hp:4_000_000, maxHp:6_000_000, afterHp:17, attack:14800, def:6200}
const u=n=>{const out=[];let x=BigInt(n);while(x>=128n){out.push(Number(x&127n)|128);x>>=7n};return Buffer.from([...out,Number(x)])}
const v=(f,n)=>Buffer.concat([u(f*8),u(n)])
const l=(f,parts)=>{const bytes=Buffer.concat(parts);return Buffer.concat([u(f*8+2),u(bytes.length),bytes])}
const f=(i,x)=>{const bytes=Buffer.alloc(4);bytes.writeFloatLE(x);return Buffer.concat([u(i*8+5),bytes])}
const effect=(id,ratio)=>l(6,[v(1,id),...(ratio===undefined?[]:[f(2,ratio)])])
const carry=(id,slot,level)=>l(5,[v(1,id),v(2,level),v(3,slot)])
const user=name=>l(6,[l(1,[l(2,[Buffer.from(name)])]),v(6,1_000_000)])
const sources=[
 [50006,[500645]],[50018,[]],[HERO,[NORMAL,TACTIC]],[50017,[]],[50021,[]],
 [50007,[500705]],[50020,[502005]],[50016,[501645]],[50009,[500905]],[50019,[501905]]
]
const allRows=heroSkills[HERO].skills.filter(s=>s.g===FAMILY)
const sideHero=r=>r.heroes[2]
const opening=c=>({hp:c.hp,attack:c.attack,def:c.def,slot:c.slot})
const sameOpening={hp:total.hp,attack:total.attack,def:total.def,slot:3}
const speeds=h=>h.effects.filter(e=>e.effectId===HASTE)

function fromWire({sense=null,speed=[],sourceProperties=false,totals=total}={}){
 const heroes=sources.map(([id,ids],index)=>{
   const isSarah=id===HERO, s=isSarah?totals:total
   return l(8,[v(1,id),v(3,index+1),v(16,1),v(2,150),v(10,6),
     v(7,s.maxHp),v(8,s.afterHp),v(9,s.hp),effect(50015,s.attack),effect(50017,s.def),
     ...ids.map((skill,i)=>carry(skill,i+1,30)),
     ...(isSarah&&sense!==null?[carry(sense,4,1)]:[]),
     ...(isSarah?speed.map(x=>effect(HASTE,x)):[]),
     ...(isSarah&&sourceProperties?[75050,75150,75250].map(x=>effect(x,.2)):[])
   ])
 })
 const bytes=Buffer.concat([v(1,REP),v(2,8),v(20,8),user('Synthetic A'),user('Synthetic B'),...heroes])
 const report=read(bytes)
 const players=parsePlayers(JSON.stringify({players:[toPlayer(report,0),toPlayer(report,1)]}),{snapshots:true})
 assert.equal(players.length,2)
 return {report,pair:players.map(p=>restoreSimulationInputs(p,report))}
}

test('all six exact gold Super Sensing entries are opening-property-only in the compiled engine',()=>{
  assert.deepEqual(allRows.map(r=>r.id),Array.from({length:6},(_,s)=>FAMILY+s))
  for(const [star,entry] of allRows.entries()){
    assert.equal(entry.s??0,star)
    assert.equal(entry.ob,499)
    assert.equal(entry.tt,2)
    assert.equal(entry.at,3)
    assert.equal(entry.iv,90000)
    assert.equal(entry.cd,undefined)
    assert.equal(entry.bf,undefined)
    assert.equal(skillOf(entry.id),null)
    assert.equal(castIntervalOf(entry.id),null)
    assert.deepEqual(loadoutOf({id:HERO,skills:[{skillId:entry.id,skillLv:1,slot:4}]}),[])
  }
  assert.equal(skillOf(TACTIC).firstCastMs,9090)
  assert.equal(skillOf(TACTIC).intervalMs,9090)
  assert.deepEqual(castIntervalOf(TACTIC),{ms:9090,from:'log'})
})

test('normal import and saved-player round trip retain HP, final attack/defense, and an explicit opening speed exactly once',()=>{
  const {report,pair:[a]}=fromWire({sense:502735,speed:[.1],sourceProperties:true})
  const original=sideHero(report.sides[0]), saved=sideHero(a)
  assert.equal(original.hp,total.hp)
  assert.equal(original.maxHp,total.maxHp)
  assert.equal(original.hpAfter,total.afterHp)
  assert.equal(saved.hp,total.hp)
  assert.equal(saved.hpAfter,undefined)
  assert.equal(saved.maxHp,undefined)
  assert.deepEqual(saved.effects,original.effects)
  assert.notEqual(saved.effects,original.effects)
  assert.deepEqual(speeds(saved),[{effectId:HASTE,value:Math.fround(.1)}])
  assert.deepEqual(opening(lineUp4(a)[2]),sameOpening)
  assert.deepEqual(lineUp4(a)[2].skills.map(s=>[s.id,s.at,s.every]),[[NORMAL,1000,1000],[TACTIC,9090,9090]])
})

test('neither a missing nor conflicting saved speed is zero-filled, summed, or overwritten from the same report',()=>{
  const withOriginal=fromWire({sense:502735,speed:[.1]}).report
  for(const sample of [[],[0],[undefined],[.1,.2]]){
    const imported=fromWire({sense:502735,speed:sample}).pair[0]
    const before=structuredClone(imported)
    const result=restoreSimulationInputs(imported,withOriginal)
    assert.deepEqual(imported,before)
    const want=sample.map(value=>value===undefined?{effectId:HASTE}:{effectId:HASTE,value:Math.fround(value)})
    assert.deepEqual(speeds(sideHero(result)),want)
    assert.deepEqual(opening(lineUp4(result)[2]),sameOpening)
    assert.deepEqual(lineUp4(result)[2].skills.map(s=>[s.id,s.at,s.every]),[[NORMAL,1000,1000],[TACTIC,9090,9090]])
  }
})

test('actual engine selections preserve the calibrated tempo and prebattle totals without double application',()=>{
  const testCases=[
    {},
    ...allRows.map(r=>({sense:r.id,speed:[.1],sourceProperties:true})),
    {sense:502735},
    {sense:502735,speed:[0]},
    {sense:502735,speed:[.2]},
    {sense:502735,speed:[undefined]},
    {sense:502735,speed:[.1,.2]}
  ].map(c=>fromWire(c).pair)
  for(const engineVersion of ['v4','v4.1']) for(const seed of [1397,2137,3929,7907]){
    const run=pair=>simulate4WithEngine(...pair,{...builtinModel4,seed,cap:28},1,{engineVersion,trace:true})
    const baseline=run(testCases[0])
    const timeline=(r,skill)=>r.trace.filter(e=>e.side===0&&e.heroId===HERO&&e.skillId===skill).map(e=>e.t)
    assert.deepEqual(timeline(baseline,TACTIC),[9090,18180,27270])
    assert.deepEqual(timeline(baseline,NORMAL),Array.from({length:28},(_,i)=>(i+1)*1000))
    for(const pair of testCases.slice(1)){
      const snapshot=structuredClone(pair)
      assert.deepEqual(opening(lineUp4(pair[0])[2]),sameOpening)
      assert.equal(JSON.stringify(run(pair)),JSON.stringify(baseline))
      assert.deepEqual(pair,snapshot)
    }
  }
})

test('compiled totals are real readers; changing an already supplied final attack changes the same hit',()=>{
  const base=fromWire({sense:502735,speed:[.1]})
  const altered=fromWire({sense:502735,speed:[.1],totals:{...total,hp:3_200_000,attack:20000,def:7000}})
  assert.deepEqual(opening(lineUp4(altered.pair[0])[2]),{hp:3_200_000,attack:20000,def:7000,slot:3})
  for(const engineVersion of ['v4','v4.1']){
    const hit=x=>simulate4WithEngine(...x.pair,{...builtinModel4,cap:2},1,{engineVersion,trace:true})
      .trace.find(e=>e.side===0&&e.skillId===NORMAL&&e.t===1000).hits[0]
    assert.equal(hit(base).slot,hit(altered).slot)
    assert.ok(hit(base).damage<hit(altered).damage)
  }
})
