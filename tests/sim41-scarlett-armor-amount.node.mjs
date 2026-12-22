import test from 'node:test'
import assert from 'node:assert/strict'
import {make,carry,speed,float,identity,scalar} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {builtinModel4,lineUp4,simulate4} from '../src/sim4.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {simulate4 as native} from '../src/sim41-core.js'
import {scarlettArmorScopes,openedScarlettArmor,usesScarlettArmor,scarlettArmorReceipt,isScarlettArmorReceipt,scarlettArmorNotes} from '../src/sim41-scarlett-armor-amount.js'
import {v41BrowserScarlettArmorReport} from '../src/sim41-browser-opening.js'
const HERO=50026,S=502625,A=75251,ids=[50006,50009,50022,50021,50014,50010,50016,50017,50014,50012]
const flags={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,spread:0,scale:0,cap:2,seed:9}
function input(L=1,j=2,cfg={},tail=[]){
 const bytes=Uint8Array.from([...make({heroId:HERO,j,unitIds:ids,rank:26,carries:carry(S,L,3),
  effect:speed(float(2,0),75750),fields:scalar(2,150),...cfg}),...tail])
 const plain=read(bytes),r=read(bytes,{openingWire:true}),pair=r.sides.map((_,k)=>toPlayer(plain,k)),side=Math.floor(j/5)
 return {bytes,r,plain,pair,side,j,rs:side?[null,r]:[r,null]}
}
const run=(x,version='v4.1',opt={},m=flags)=>simulate4WithEngine(...x.pair,m,1,
 {engineVersion:version,trace:true,scarlettArmorReports:x.rs,...opt})
const rows=r=>(r.engineExperiment?.applied??[]).filter(isScarlettArmorReceipt)
function box(x){
 const lines=x.pair.map(lineUp4),scopes=scarlettArmorScopes(x.pair,x.rs,lines),scope=scopes[x.side]
 const c=lines[x.side][x.j%5],s=c.skills.find(sk=>sk.id===S),b=s?.buffs[0]
 return {lines,scopes,scope,c,s,b}
}
test('all 29 submax source levels; max retains fitted 37.5%; side and original selector are independent',async()=>{
 for(let L=1;L<=30;L++)for(const j of [2,7]){
  const x=input(L,j),{scope,lines,b}=box(x),r=run(x),rr=rows(r)
  assert.deepEqual(r.trace.filter(e=>e.heroId===HERO&&e.skillId===S).map(e=>[e.t,e.hits]),[[264,[]]])
  assert.equal(b.effects.get(A),.375)
  if(L===30){assert.equal(scope,null);assert.deepEqual(rr,[]);continue}
  assert.deepEqual(rr,[{kind:'scarlett-ally-armor-amount',side:x.side,slot:j%5+1,heroId:HERO,skillId:S,
    effectId:5026250,markerId:S,statId:A,level:L,stockBps:3750,amountBps:3000+L*25,grants:1,
    evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328'}])
  assert.equal(lines[x.side][x.j%5].skills[0].buffs[0].effects.get(A),.375)
 }
 const x=input(20);const opt={engineVersion:'v4.1',trace:true,scarlettArmorReports:x.rs}
 const sync=simulate4WithEngine(...x.pair,flags,31,opt),asyncResult=await simulate4AsyncWithEngine(...x.pair,flags,31,opt)
 assert.deepEqual(sync,asyncResult);assert.equal(rows(sync)[0].grants,31)
 assert.deepEqual(run(x,'v4'),simulate4(...x.pair,flags,1,{trace:true}))
 assert.equal(rows(run(x,'v4.1',{}, {...flags,buffs:0})).length,0)
 const reverse={...x,pair:x.pair.toReversed(),rs:x.rs.toReversed()}
 assert.equal(rows(run(reverse))[0].side,1)
})
test('real selected support only: per-side cache fallback, omitted or contradictory original and edited carries do not qualify',()=>{
 const x=input(),p=x.pair[0]
 assert.equal(v41BrowserScarlettArmorReport(p,x.r),x.r)
 assert.ok(v41BrowserScarlettArmorReport(p,x.plain,x.bytes))
 for(const wrong of [null,structuredClone(x.r),x.plain])assert.equal(openedScarlettArmor(p,wrong),null)
 assert.equal(v41BrowserScarlettArmorReport(p,x.plain),null)
 assert.equal(v41BrowserScarlettArmorReport(p,x.plain,new Uint8Array([0])),null)
 for(const cfg of [{mode:24},{version:7},{heroId:40006},{rank:25},{rank:27},{opening:identity(1,0,0)},
  {opening:identity(0,1,0)},{opening:identity(0,0,1)},{opening:[...scalar(18,0),...scalar(20,0)]},
  {opening:[...scalar(25,0),...scalar(20,0)]},{opening:[...identity(0,0,0),...scalar(25,0)]},
  {carries:carry(S,0,3)},{carries:carry(S,31,3)},{carries:carry(S,1,2)},
  {carries:[...carry(S,1,3),...carry(S,1,3)]},{carries:[...carry(S,1,3),...carry(502624,1,3)]},
  {carries:[...carry(S,1,3),...carry(502635,2,4)]},
  {effect:speed(scalar(2,1),75750)},{effect:[...speed(float(2,0),75750),...speed(float(2,0),75750)]}]){
   const f=input(1,2,cfg);assert.equal(box(f).scope,null,JSON.stringify(cfg))
   assert.deepEqual(rows(run(f)),[]);assert.deepEqual(run(f),run(f,'v4.1',{scarlettArmorReports:[null,null]}))
 }
 for(const src of [[],speed(float(2,0),75750),speed(float(2,.1),75750)])assert.ok(box(input(1,2,{effect:src})).scope)
 assert.equal(box(input(1,2,{},scalar(23,1))).scope,null)
 for(const mutate of [p=>p.heroes[2].skills[0].skillLv=25,p=>p.heroes[2].star=25,
  p=>p.heroes[2].weapon=1,p=>p.heroes[1].hp++,p=>p.heroes[2].summonId=9,p=>p.heroes.reverse(),
  p=>p.heroes[3].unitIndex=2,p=>p.heroes[2].gear=[{equipId:9}]]){
   const f=input();mutate(f.pair[0]);assert.equal(box(f).scope,null)
 }
 const legal=input(20,2,{carries:[...carry(502605,25,1),...carry(502615,28,2),...carry(S,20,3),...carry(502635,1,4)]})
 assert.ok(box(legal).scope)
 assert.deepEqual(rows(run(x,'v4.1',{scarlettArmorReports:[null,x.r],scarlettArmorScopes:[{},{}]})),[])
})
test('actor-local typed hero level proves every carried slot unlock without demanding an all-regular field',()=>{
 const record=(field,slot4=false,tail=[])=>input(1,2,{fields:field,
  carries:[...carry(S,1,3),...(slot4?[...carry(502615,1,2),...carry(502635,1,4)]:[])]},tail)
 for(const [fields,want,full] of [
  [scalar(2,1),false],[scalar(2,20),false],[scalar(2,21),true],[scalar(2,30),true],
  [scalar(2,21),false,true],[scalar(2,30),false,true],[scalar(2,31),true,true],[scalar(2,150),true,true],
  [[],false],[[...scalar(2,20),...scalar(2,150)],false],[[...scalar(2,150),...scalar(2,150)],false],
  [float(2,150),false],[scalar(2,0),false],[scalar(2,2147483648),false]
 ]){
  const x=record(fields,full),p=x.pair[0]
  assert.equal(!!openedScarlettArmor(p,x.r),want,JSON.stringify([fields,full]))
  assert.equal(rows(run(x)).length,want?1:0)
  assert.equal(!!v41BrowserScarlettArmorReport(p,x.plain,x.bytes),want)
 }
 for(const change of [x=>x.pair[0].heroes[2].level=21,x=>x.r.sides[0].heroes[2].level=21,
   x=>x.r.units[2].level=21,x=>{x.pair[0].heroes[2].level=21;x.r.sides[0].heroes[2].level=21;x.r.units[2].level=21}]){
  const x=record(scalar(2,150));change(x);assert.equal(box(x).scope,null);assert.deepEqual(rows(run(x)),[])
 }
 const invalid=record(scalar(2,20));invalid.pair[0].heroes[2].level=150;invalid.r.sides[0].heroes[2].level=150
 invalid.r.units[2].level=150;assert.deepEqual(rows(run(invalid)),[])
 const payload=[...scalar(1,1000000),...scalar(2,1),...scalar(3,11),...scalar(16,4),...scalar(7,9000),...scalar(9,9000)]
 const plus=record(scalar(2,21),false,[66,payload.length,...payload])
 assert.equal(plus.r.units.length,11);assert.ok(openedScarlettArmor(plus.pair[0],plus.r));assert.equal(rows(run(plus)).length,1)
})
test('exact compiled marker, issuer, side and selected non-self regular target; corrupted or forged scope abstains',()=>{
 const x=input(),{lines,c,s,b,scope}=box(x),target=lines[0][3]
 const ok=(p,u,sk,bf,v,k,side=0)=>usesScarlettArmor(p,side,u,sk,bf,v,k)
 assert.ok(ok(scope,c,s,b,target,3));assert.equal(ok({...scope},c,s,b,target,3),false)
 assert.equal(ok(scope,c,s,b,c,2),false);assert.equal(ok(scope,c,s,b,target,3,1),false)
 assert.equal(ok(scope,c,s,b,{...target},3),false);assert.equal(ok(scope,c,{...s},b,target,3),false)
 assert.equal(ok(scope,c,s,{...b},target,3),false)
 for(const mutate of [({s})=>s.at++,({s})=>s.every=90000,({s})=>s.ratio=.1,({s})=>s.enemyCount=1,({s})=>s.shield={},
  ({s})=>s.slots={1:1},({s})=>s.buffs.push({}),({b})=>b.every=90000,({b})=>b.slots.set(3,1),
  ({b})=>b.count=2,({b})=>b.selfWeight=1,({b})=>b.onEnemy=true,({b})=>b.effects.set(A,.37),
  ({b})=>b.effects.set(76050,.1),({lines})=>lines[0][3].slot=1,({lines})=>lines[0][3].gorilla=true,
  ({lines})=>lines[0][3].target=false,({lines})=>lines[0][3].id=111,({c})=>c.army='air',
  ({s,c})=>c.skills.push({...s})]){
  const q=box(x);mutate(q);assert.equal(ok(q.scope,q.c,q.s,q.b,q.lines[0][3],3),false)
 }
 for(const count of [0,-1,'1',NaN])assert.equal(scarlettArmorReceipt(scope,count),null)
 assert.equal(scarlettArmorReceipt({...scope},1),null)
 const row=scarlettArmorReceipt(scope,1)
 for(const edit of [{level:30},{amountBps:3000},{reportVerified:true},{grants:0},{skillId:502615}])
  assert.equal(isScarlettArmorReceipt({...row,...edit}),false)
 for(const lang of ['en','zh','de'])assert.equal(scarlettArmorNotes([row],lang).length,1)
})
const damageSkill=(id,at,slot)=>({id,at,every:Infinity,ratio:1,enemyCount:1,
 slots:{[slot]:1},gorilla:0,rule:null,state:{dealt:1,taken:1,staticDealt:1,countered:0},shield:null,buffs:[]})
function fight(x,enabled,seed,competitor,dead=[]){
 const {lines,scopes,c,s,b}=box(x),side=x.side
 for(const team of lines)for(const h of team){h.attack=10000;h.critRate=0}
 const foe=lines[1-side][0]
 foe.skills=[263,301,302,501,502].map((t,i)=>damageSkill(990000+t,t,i%2===0&&i!==0?5:4))
 if(competitor){
  // Synthetic independent caster; preserve ability identity and the exact stock source.
  const key=competitor==='other'?180000:S
  lines[side][0].skills=[{...s,id:880000,at:400,buffs:[{...b,id:key,slots:new Map([[4,1]]),effects:new Map([[A,.2]])}]}]
 }
 for(const k of dead)lines[side][k].hp=0
 const r=native(...x.pair,{...flags,seed},1,{trace:true,taken:true,demoLineups:lines,scarlettArmorScopes:enabled?scopes:[null,null]})
 assert.equal(b.effects.get(A),.375)
 return r
}
const sig=r=>r.trace.map(e=>[e.t,e.skillId,e.hits.map(j=>[j.slot,j.crit])])
const damages=r=>r.trace.flatMap(e=>e.hits.map(h=>h.damage))
test('matching native stream: retained ally takes more damage at Lv1–29, exactly one target; other ally and pre-grant hit unchanged',()=>{
 for(const L of [1,10,20,29,30])for(const side of [0,1]){
  const f=input(L,2+5*side),picks=new Set()
  for(let seed=1;seed<=48;seed++){
   const a=fight(f,0,seed),b=fight(f,1,seed),v=damages(a),w=damages(b)
   assert.deepEqual(sig(a),sig(b));assert.equal(v[0],10000);assert.equal(w[0],v[0])
   const k=v[1]===10000?2:1,other=3-k;picks.add(k)
   assert.equal(v[other],10000);assert.equal(w[other],v[other])
   assert.ok(Math.abs(v[k]-10000*(1-.375)**.098)<1e-8)
   assert.ok(Math.abs(w[k]-10000*(1-(3000+25*L)/10000)**.098)<1e-8)
   assert.equal(w[k]>v[k],L<30)
   assert.equal(b.engineRules?.scarlettArmorGrantsBySide?.[side]??0,L<30?1:0)
  }
  assert.deepEqual([...picks].sort(),[1,2])
 }
})
test('same key overwrites normally, distinct key retains incumbent precedence; no reselection after self draw or if eligible pool empty',()=>{
 const f=input(1)
 for(const key of ['same','other']){
  const a=fight(f,0,9,key),b=fight(f,1,9,key)
  assert.deepEqual(sig(a),sig(b));assert.ok(damages(b)[1]>damages(a)[1])
  // Current live state is last-write-per-stat; no new marker, delayed rewrite or clone of other writer.
  assert.equal(damages(a)[3],damages(b)[3]);assert.equal(damages(a)[4],damages(b)[4])
 }
 const e=fight(f,1,9,null,[3,4]);assert.equal(e.engineRules?.scarlettArmorGrantsBySide,undefined)
 const self=input(1,3)
 let suppressed=0,applied=0
 for(let seed=1;seed<=32;seed++){
  const a=fight(self,0,seed),b=fight(self,1,seed);assert.deepEqual(sig(a),sig(b))
  if(b.engineRules?.scarlettExcludedRecipients){suppressed++;assert.deepEqual(damages(b),damages(a));assert.equal(b.engineRules?.scarlettArmorGrantsBySide,undefined)}
  else applied++
 }
 assert.ok(suppressed&&applied)
})
