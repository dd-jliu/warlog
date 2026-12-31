import test from 'node:test'
import assert from 'node:assert/strict'
import {scalar as u,carry,speed,float,identity} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {builtinModel4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'

const table=[
 [50007,500715,30,['williams-top-defense-window']],
 [50008,500815,30,['marshall-base-attack-window']],
 [50022,502215,30,['adam-base-missile-ally-exclusion','adam-base-mitigation-amount','adam-base-mitigation-window']],
 [50027,502715,20,['sarah-submax-amount']],
 [50026,502615,30,['scarlett-top-self-window']],
 [50021,502115,30,['lucius-base-primary-window','lucius-base-aircraft-only']]
]
const header=u(1,1234567890123456789n),level=n=>u(2,n),empty=n=>u(n,0).slice(0,-1)
function msg(n,bytes){const tag=empty(n);tag[tag.length-1]+=2;return [...tag,...u(1,bytes.length).slice(1),...bytes]}
const attack=speed(float(2,10000),50015),model={...builtinModel4,cap:25,
 seed:9,scale:0,spread:0,counter:0,buffs:1,shields:1}
function original(row,side,field,slots=[],edit=null,{gorilla=false,rawCarry=null,hits=false}={}){
 const [id,sk,lv]=row,j=side*5+2,base=sk-15
 const home=[id===50022?50015:50006,50009,50022,50021,50014],away=[50010,50016,50017,50014,50012]
 for(let k=0;k<5;k++)if(k!==2&&home[k]===id)home[k]=50027
 home[2]=id
 const ids=side?[...away,...home]:[...home,...away]
 const own=rawCarry??[...carry(sk,lv,2),...slots.flatMap(s=>carry(base+10*(s-1)+5,id===50022&&s===3?30:1,s))]
 const units=ids.flatMap((h,k)=>msg(8,[...u(1,h),...(k===j?field:level(150)),...u(3,k+1),
   ...u(7,30000000+k),...u(9,30000000+k),...u(10,26),...u(16,1),...identity(0,0,0),...attack,
   ...(k===j?own:hits?carry((h-45000)*100+5,30,1):[])]))
 if(gorilla) units.push(...msg(8,[...u(1,1000000),...level(1),...u(3,11),...u(16,4),...u(7,9000),...u(9,9000)]))
 const bytes=Uint8Array.from([...header,...u(2,8),...u(20,8),...u(23,0),...msg(6,msg(1,[])),...msg(6,msg(1,[])),...units])
 const r=read(bytes,{openingWire:true}),p=r.sides.map((_,k)=>toPlayer(r,k))
 const actor=p[side].heroes[j%5],source=r.sides[side].heroes[j%5],unit=r.units.find(u=>u.index===j+1)
 if(edit)edit({actor,source,unit})
 const run=(ver='v4.1',attest=true)=>simulate4WithEngine(...p,model,1,{engineVersion:ver,trace:true,
   support:true,openedReports:attest?[r,r]:[]})
 return {run}
}
const ownCasts=(r,id,sk)=>r.trace.filter(e=>e.heroId===id&&e.skillId===sk).map(e=>[e.t,e.side,e.slot])
const notes=(r,id)=>r.engineExperiment.applied.filter(e=>e.heroId===id)
const selected=(r,id,keys)=>notes(r,id).flatMap(e=>e.kind==='sarah-aircraft-buff-window'
  ?e.amount?['sarah-submax-amount']:[]:keys.includes(e.kind)?[e.kind]:[]).sort()
function check(row,side,field,slots,legal,edit=null,options){
 const [id,sk,,keys]=row,x=original(row,side,field,slots,edit,options)
 const alpha=x.run(),legacy=x.run('v4.1',false),v4=x.run('v4'),v4bare=x.run('v4',false)
 assert.deepEqual(v4,v4bare)
 const aTimes=ownCasts(alpha,id,sk)
 assert.equal(aTimes.length,2)
 assert.deepEqual(aTimes,ownCasts(legacy,id,sk))
 assert.deepEqual(aTimes,ownCasts(v4,id,sk))
 // Adam's amount and duration also require the distinct Lv30 passive in slot 3.
 const activeKeys=id===50022&&!slots.includes(3)?keys.slice(0,1):keys
 assert.deepEqual(selected(alpha,id,keys),legal?[...activeKeys].sort():[])
 assert.deepEqual(selected(legacy,id,keys),[])
 if(!legal)assert.deepEqual(alpha,legacy)
 // The Sarah window receipt exists only where the level-amount projection applies, and the
 // Scarlett shield window is already exact in the fitted dictionary; the Scarlett top-self
 // estimate still writes its receipt with the nominal 9000 ms.
 if(id===50027){const w=notes(alpha,id).find(x=>x.kind==='sarah-aircraft-buff-window');if(w)assert.equal(w.toMs,10000)}
 if(id===50026){const w=notes(alpha,id).find(x=>x.kind==='scarlett-top-self-window');if(w)assert.equal(w.nominalMs,9000)}
}
for(const row of table)test('only original-level-qualified optional effects: '+row[0]+'/'+row[1],()=>{
 const [id,sk,lv]=row
 for(const side of [0,1]){
  for(const [n,slots,on] of [[1,[],false],[5,[],true],[20,[1,3],false],[21,[1,3],true],[30,[4],false],[31,[4],true]])check(row,side,level(n),slots,on)
  for(const bytes of [[],[...level(1),...level(150)],[...level(150),...level(150)],float(2,150)])
   check(row,side,bytes,[],false)
  for(const key of ['actor','source','unit'])check(row,side,level(150),[],false,records=>{records[key].level=21})
  check(row,side,level(4),[],false,({actor,source,unit})=>{actor.level=source.level=unit.level=150})
  check(row,side,level(150),[],false,({actor,source,unit})=>{
   for(const h of [actor,source,unit])h.skills=[{skillId:sk,skillLv:lv,slot:2}]
  },{rawCarry:carry(sk-10,lv,2)})
  check(row,side,level(5),[],true,null,{gorilla:true})
 }
})
test('real damage debits differ only on independently allowed marker corrections, not via a second cast',()=>{
 // Marshall's base window is already exact (fitted 8000 ms = nominal), so an allowed carry
 // changes no hit there; the other three still do.
 for(const id of [50022,50027,50021]){
  const row=table.find(x=>x[0]===id),actual=(n,attest)=>{
   const out=original(row,0,level(n),id===50022?[3]:[],null,{hits:true}).run('v4.1',attest)
   return out.trace.flatMap(e=>e.hits.map(h=>[e.t,e.side,e.skillId,h.slot,h.damage,h.hpAfter]))
  }
  const rejected=actual(1,true),stock=actual(1,false),allowed=actual(150,true)
  assert.deepEqual(rejected,stock);assert.equal(stock.length,allowed.length)
  assert.ok(stock.some((r,i)=>r.slice(0,4).every((v,k)=>v===allowed[i][k])&&r[4]!==allowed[i][4]&&r[5]!==allowed[i][5]),String(id))
 }
})
