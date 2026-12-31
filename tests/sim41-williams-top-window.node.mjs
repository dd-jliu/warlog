import test from 'node:test'
import assert from 'node:assert/strict'
import {make,carry,scalar,identity,float,speed} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer,restoreSimulationInputs} from '../src/players.js'
import {lineUp4,builtinModel4,simulate4} from '../src/sim4.js'
import {simulate4 as native} from '../src/sim41-core.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {openedWilliamsTop,williamsTopScopes,williamsTopNotes,isWilliamsTopReceipt} from '../src/sim41-williams-top-window.js'
import {v41BrowserWilliamsTopReport} from '../src/sim41-browser-opening.js'
const cast=500715,model={...builtinModel4,buffs:1,shields:0,cap:30,rate:1,scale:0,spread:0,counter:0,defScale:0,seed:1397}
const opt={engineVersion:'v4.1',trace:true,support:true}
function sample(config={},append=[]){
 const bytes=Uint8Array.from([...make({heroId:50007,rank:26,hpOffset:10000000,effect:[],carries:carry(cast,30),...config}),...append])
 const plain=read(bytes),original=read(bytes,{openingWire:true})
 const pair=[0,1].map(s=>restoreSimulationInputs(toPlayer(plain,s),plain))
 return {pair,plain,original,bytes}
}
const opts=(report,side)=>({williamsTopReports:side===0?[report,null]:[null,report]})
const run=(p,m,o,n=1)=>simulate4WithEngine(...p,m,n,{...opt,...o})
const grants=r=>r.engineExperiment.applied.filter(isWilliamsTopReceipt)
const times=r=>r.trace.filter(e=>e.heroId===50007&&e.skillId===cast).map(e=>e.t)
test('actual grants only; both original sides and battle orientations, localized receipts, V4/async parity',async()=>{
 for(const a of [0,1])for(const side of [0,1]){
  const j=a===0?2:6, {pair,plain,original,bytes}=sample({j});if(a!==side)pair.reverse()
  assert.ok(openedWilliamsTop(pair[side],original))
  assert.equal(v41BrowserWilliamsTopReport(pair[side],original),original)
  const verified=v41BrowserWilliamsTopReport(pair[side],plain,bytes);assert.ok(verified)
  assert.equal(v41BrowserWilliamsTopReport(pair[side],plain),null)
  const o=opts(verified,side), stock=run(pair,model,{},8),out=run(pair,model,o,8)
  assert.deepEqual(times(out),[9090,19090,29090]);assert.deepEqual(times(stock),times(out))
  assert.deepEqual(grants(out),[{kind:'williams-top-defense-window',side,slot:j%5+1,heroId:50007,skillId:cast,
   effectId:5007150,markerId:cast,statId:75251,stockMs:10000,nominalMs:10000,grants:120,
   evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328'}])
  assert.deepEqual(out.engineExperiment.applied.filter(r=>!isWilliamsTopReceipt(r)),stock.engineExperiment.applied)
  assert.deepEqual(await simulate4AsyncWithEngine(...pair,model,8,{...opt,...o},{pause:async()=>{}}),out)
  for(const version of [undefined,'v4'])assert.deepEqual(run(pair,model,{...o,engineVersion:version}),simulate4(...pair,model,1,opt))
  for(const [lang,p] of [['zh',/10 秒.*实战时长尚未验证/],['en',/10 seconds.*unverified/],['de',/10 Sekunden.*nicht bestätigt/]]){
   const lines=williamsTopNotes([...grants(out),{...grants(out)[0],grants:0}],lang)
   assert.equal(lines.length,1);assert.equal(lines[0][0],'AB'[side]);assert.match(lines[0],p)
  }
  for(const m of [{...model,cap:9.089},{...model,buffs:0}])assert.deepEqual(run(pair,m,o),run(pair,m,{}))
 }
})
test('only exact original rank, weapon, explicit-zero awakening, unobserved (not empty) speed, and level qualify',()=>{
 const field=value=>speed(value,75750)
 for(const cfg of [{rank:25},{rank:27},{opening:[]},{opening:[...scalar(18,0),...scalar(20,0)]},
  {opening:identity(10,0,0)},{opening:identity(0,1,0)},{opening:identity(0,0,3)},{fields:[...scalar(2,150),...scalar(25,0)]},
  {effect:field(float(2,.1))},{effect:field(float(2,0))},{effect:field([])},{effect:field(scalar(2,1))},
  {effect:[...field(float(2,0)),...field(float(2,0))]},{mode:24},{version:7},{carries:carry(cast,29)},
  {carries:carry(cast,31)},{carries:carry(cast,30,1)},{carries:[...carry(cast,30),...carry(cast,30)]},
  {carries:carry(500714,20)},{carries:[...carry(cast,30),...carry(500755,30,3)]}]){
  const x=sample(cfg);assert.equal(openedWilliamsTop(x.pair[0],x.original),null,JSON.stringify(cfg))
  assert.equal(v41BrowserWilliamsTopReport(x.pair[0],x.plain,x.bytes),null)
  assert.deepEqual(run(x.pair,model,opts(x.original,0)),run(x.pair,model,{}))
 }
 for(const change of [p=>p.heroes.reverse(),p=>{p.heroes[2].id=p.heroes[3].id},p=>{p.heroes[0].hp++},
  p=>{p.heroes[0].skills[0].skillLv=29},p=>{p.heroes[1].gear.push({equipId:1})}]){
  const x=sample();change(x.pair[0]);assert.equal(openedWilliamsTop(x.pair[0],x.original),null)
 }
 const x=sample();assert.equal(openedWilliamsTop(x.pair[0],{...x.original}),null)
 const fromCombined=sample({},scalar(23,1));assert.equal(openedWilliamsTop(fromCombined.pair[0],fromCombined.original),null)
 const speedOther=sample({effect:speed(float(2,.1),75650)});assert.ok(openedWilliamsTop(speedOther.pair[0],speedOther.original))
 assert.deepEqual(run(x.pair,model,{williamsTopScopes:[{side:0,slot:1},null]}),run(x.pair,model,{}))
})
const shot=(id,at,slot,ratio=1)=>({id,at,every:Infinity,ratio,enemyCount:ratio?1:0,slots:{[slot]:1},gorilla:0,
 rule:null,state:{dealt:1,taken:1,staticDealt:1,countered:0},buffs:[],shield:null})
function nativeCase({dead=false,compete=false,drift,seed=1,heroLevel=150}={}){
 const x=sample({fields:scalar(2,heroLevel)}), units=x.pair.map(lineUp4), caster=units[0][0], enemy=units[1][0], probes=[18000,19089,19090,19091,21000,28479,28480,29091]
 enemy.attack=1000;enemy.critRate=0
 enemy.skills=[...(dead?[shot(901001,12000,1,1e9)]:[]),...probes.map((t,i)=>shot(901010+i,t,2))]
 if(compete){const sk=shot(901002,11000,2,0);sk.buffs=[{id:901003,every:30000,count:5,onEnemy:false,selfWeight:0,
  slots:new Map([1,2,3,4,5].map(k=>[k,1])),effects:new Map([[75251,.8]])}];units[0][3].skills.push(sk)}
 if(drift)drift(caster,caster.skills.find(s=>s.id===cast))
 const scopes=williamsTopScopes(x.pair,opts(x.original,0).williamsTopReports,units)
 const trial=scopes=>native(...x.pair,{...model,seed},1,{...opt,demoLineups:units,williamsTopScopes:scopes})
 return {stock:trial([null,null]),out:trial(scopes),scopes}
}
const hit=(r,t)=>r.trace.find(e=>e.side===1&&e.t===t).hits[0]
const order=r=>r.trace.map(e=>[e.t,e.side,e.slot,e.skillId,e.hits.map(h=>[h.slot,h.crit])])
test('caster dies before refresh: a living ally loses native defense precisely at first grant + 10 seconds',()=>{
 for(const seed of [1,19,351,917]){
  const {stock,out,scopes}=nativeCase({seed,dead:true});assert.ok(scopes[0])
  assert.deepEqual(times(out),[9090]); assert.equal(hit(stock,12000).hpAfter,0);assert.deepEqual(hit(out,12000),hit(stock,12000))
  assert.deepEqual(order(out),order(stock));assert.deepEqual(out.engineRules.williamsTopGrantsBySide,[5,0])
  // The fitted marker is the 10000 ms window itself, so the stock run expires at 19090 too.
  const active=hit(out,18000).damage;assert.ok(active>0&&active<1000)
  for(const t of [18000,19089,28480,29091])assert.equal(hit(stock,t).damage,hit(out,t).damage)
  assert.equal(hit(out,19089).damage,active)
  for(const t of [19090,19091,21000,28479]){
   assert.equal(hit(out,t).slot,2);assert.ok(hit(out,t).hpAfter>0)
   assert.equal(hit(stock,t).damage,1000);assert.equal(hit(out,t).damage,1000)
  }
 }
})
test('surviving caster refreshes without a new target or clock; competing same-stat grant keeps original insertion priority',()=>{
 let before=false,after=false
 for(const seed of [1,19,351,917,7,103,183,321,462,827])for(const compete of [false,true]){
  const {stock,out}=nativeCase({seed,compete});assert.deepEqual(times(out),[9090,19090,29090])
  assert.deepEqual(order(out),order(stock));assert.deepEqual(out.engineRules.williamsTopGrantsBySide,[15,0])
  for(const t of [18000,19089,19091,21000,28479,28480,29091])assert.equal(hit(out,t).damage,hit(stock,t).damage)
  const sameTime=out.trace.filter(e=>e.t===19090)
  if(sameTime[0].skillId===cast){after=true;assert.equal(hit(out,19090).damage,hit(stock,19090).damage)}
  else{before=true;assert.equal(hit(out,19090).damage,compete?hit(stock,19090).damage:1000)}
  if(compete){
   // At 19089 the older competing writer still wins. The order key is the stock expiry, which
   // is now the real 19090, so the 19090 regrant is a fresh insertion and wins from 19091 on.
   const alone=nativeCase({seed}).out
   assert.ok(hit(out,19089).damage<hit(alone,19089).damage)
   assert.equal(hit(out,19090).damage,hit(out,19089).damage)
   if(sameTime[0].skillId===cast)assert.equal(hit(out,19091).damage,hit(out,19089).damage)
   else assert.equal(hit(out,19091).damage,hit(alone,19091).damage)
  }
 }
 assert.ok(before&&after,'exercise stock tie arbitration both ways')
})
test('compiled guard drift or a forged scope never rewrites an existing grant',()=>{
 for(const drift of [(u,c)=>c.buffs[0].effects.set(75251,.49),(u,c)=>{c.buffs[0].every=19389},(u,c)=>{c.every=9090},
  (u,c)=>c.buffs[0].slots.set(1,4),(u,c)=>{c.buffs[0].selfWeight=3},(u,c)=>{c.buffs[0].count=4},(u,c)=>{c.at=10000}]){
  const {stock,out,scopes}=nativeCase({drift});assert.deepEqual(scopes,[null,null]);assert.deepEqual(out,stock)
 }
})

test('locked source slot cannot shorten an existing grant after its caster dies; eligible slot still can',()=>{
 const locked=nativeCase({seed:19,dead:true,heroLevel:4}),valid=nativeCase({seed:19,dead:true,heroLevel:5})
 assert.equal(locked.scopes[0],null);assert.ok(valid.scopes[0]);assert.deepEqual(locked.out,locked.stock)
 assert.deepEqual(times(locked.out),times(valid.out));assert.equal(hit(locked.out,12000).hpAfter,0)
 // The locked slot gets no scope; the eligible one gets a scope that writes the lifetime the
 // compiled marker already has, so the two fights are the same fight.
 assert.equal(hit(locked.out,21000).damage,1000);assert.equal(hit(valid.out,21000).damage,1000)
 assert.deepEqual(locked.out.trace,valid.out.trace)
})
