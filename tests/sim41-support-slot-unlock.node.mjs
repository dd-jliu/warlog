import test from 'node:test'
import assert from 'node:assert/strict'
import {make,carry,speed,float,identity,scalar} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {builtinModel4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'

const ids=[50006,50009,50022,50021,50014,50010,50016,50017,50014,50012]
const cases=[[50007,0],[50007,1],[50007,2],...[0,1,2,3,4].map(rank=>[50026,rank])]
const model={...builtinModel4,cap:21,seed:9,scale:0,spread:0,counter:0,buffs:1,shields:1}
function fixture(hero,star,side,field,slots=[],edit=null,tail=[],overrideCarry=null){
 const base=hero===50007?500700:502600,j=side*5+2,id=base+10+star
 const effect=speed(float(2,hero===50007&&star<2?0:.1),75750)
 const carries=[...carry(id,1,2),...slots.flatMap(s=>carry(base+10*(s-1)+star,1,s))]
 const bytes=Uint8Array.from([...make({heroId:hero,j,rank:5*star+1,unitIds:ids,
   opening:identity(0,0,0),carries:overrideCarry??carries,effect,fields:field}),...tail])
 const r=read(bytes,{openingWire:true}),p=r.sides.map((_,k)=>toPlayer(r,k))
 const actor=p[side].heroes[j%5],original=r.sides[side].heroes[j%5],unit=r.units.find(u=>u.index===j+1)
 if(edit)edit({actor,original,unit,p,r})
 const run=(version,allow=true)=>{
   const refs=allow?[r,r]:[],out=simulate4WithEngine(...p,model,1,{engineVersion:version,trace:true,
     support:true,openedReports:refs,williamsLowReports:refs})
   return {times:out.trace.filter(e=>e.heroId===hero&&e.skillId===id).map(e=>e.t),out}
 }
 return {id,run,actor}
}
const lev=n=>scalar(2,n),clock=(h,s)=>h===50007&&s<2?[10000,20000]:[9090,18180]
// The 2026-12-29 fixed-formula ruling removed the report and slot-unlock
// gates: the table-only projections read the selected actor alone and only
// require a real positive actor level.
const positiveLevel=n=>Number.isSafeInteger(n)&&n>0
for(const [hero,star] of cases){
 test('the table-only projection depends only on the selected actor level: '+hero+'/'+star,()=>{
  for(const side of [0,1]){
   const check=(field,slots,edit=null,tail=[])=>{
    const f=fixture(hero,star,side,field,slots,edit,tail),a=f.run('v4.1')
    assert.deepEqual(a.times,positiveLevel(f.actor.level)?clock(hero,star):[],JSON.stringify({side,field,slots}))
    assert.deepEqual(f.run('v4').times,[])
    // No opened report is read.
    assert.deepEqual(a.out,f.run('v4.1',false).out)
   }
   for(const [level,slots] of [[4,[]],[5,[]],[20,[1,3]],[21,[1,3]],[30,[3,4]],[31,[3,4]],[150,[1,3,4]]])check(lev(level),slots)
   for(const field of [[],lev(0),[...lev(4),...lev(150)],[...lev(150),...lev(150)],float(2,150)])check(field,[])
   for(const key of ['actor','original','unit'])check(lev(150),[],records=>{records[key].level=21})
   check(lev(4),[],({actor,original,unit})=>{actor.level=original.level=unit.level=150})
  }
 })
}
test('the table-only projection reads the selected actor level, not the report wire',()=>{
 const f=fixture(50007,2,0,[],[],({actor,original,unit})=>{actor.level=original.level=unit.level=150;actor.awakenLv=0})
 assert.deepEqual(f.run('v4.1').times,clock(50007,2))
 assert.deepEqual(f.run('v4.1').out,f.run('v4.1',false).out)
})
test('unrelated original Gorilla, unchanged clocks on both sides; no regular-ten gate for this proof',()=>{
 const payload=[...scalar(1,1000000),...scalar(2,1),...scalar(3,11),...scalar(16,4),...scalar(7,9000),...scalar(9,9000)]
 for(const [hero,star] of cases)for(const side of [0,1]){
  const f=fixture(hero,star,side,lev(5),[],null,[66,payload.length,...payload])
  assert.deepEqual(f.run('v4.1').times,clock(hero,star))
 }
})
test('table-only Williams path: a real positive actor level projects; missing, ambiguous or swapped slots abstain',()=>{
 for(const level of ['omitted',4,5,20,21,30,31,undefined,'31',NaN]) {
  const x=fixture(50007,2,0,lev(150),[1,3,4],({actor,p})=>{
   delete p[0].reportId;actor.awakenLv=0
   if(level==='omitted')delete actor.level;else actor.level=level
  })
  assert.deepEqual(x.run('v4.1',false).times,positiveLevel(level)?[9090,18180]:[])
 }
 for(const change of [h=>{h.skills[0].slot=1},h=>{const [a,b]=h.skills;[a.slot,b.slot]=[b.slot,a.slot]}]){
  const x=fixture(50007,2,0,lev(31),[1,3,4],({actor,p})=>{delete p[0].reportId;actor.awakenLv=0;change(actor)})
  assert.deepEqual(x.run('v4.1',false).times,[])
 }
})

test('two-star Williams: original typed slot zero, swapped families, duplicate or wrong-numbered slot cannot borrow a legal level',()=>{
 for(const side of [0,1])for(const rows of [carry(500712,1,0),carry(500712,1,3),
   [...carry(500712,1,1),...carry(500702,1,2)],[...carry(500712,1,2),...carry(500722,1,2)]]){
  const f=fixture(50007,2,side,lev(150),[],null,[],rows)
  assert.deepEqual(f.run('v4.1').times,[])
  assert.deepEqual(f.run('v4').times,[])
 }
 // The immutable wire records a basic ID in slot 2 while the selected roster
 // carries the tactic. The table-only projection reads the selected roster
 // alone, so it schedules; it never reads the wire.
 for(const side of [0,1]){
  const f=fixture(50007,2,side,lev(150),[],({actor,original,unit})=>{
   for(const h of [actor,original,unit])h.skills=[{skillId:500712,skillLv:1,slot:2}]
  },[],carry(500702,1,2))
  assert.deepEqual(f.run('v4.1').times,clock(50007,2))
  assert.deepEqual(f.run('v4.1').out,f.run('v4.1',false).out)
 }
})
