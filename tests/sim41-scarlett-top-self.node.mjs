import test from 'node:test'
import assert from 'node:assert/strict'
import {make,carry,scalar,identity,float,speed,cd} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer,restoreSimulationInputs} from '../src/players.js'
import {lineUp4,builtinModel4,simulate4} from '../src/sim4.js'
import {simulate4 as native} from '../src/sim41-core.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {openedScarlettTopSelf,openedScarlettFlameBarrierEvidence} from '../src/sim41-scarlett-opening-evidence.js'
import {v41BrowserOpenedReport,v41BrowserScarlettTopReport} from '../src/sim41-browser-opening.js'
import {scarlettTopScopes,scarlettTopNotes,isScarlettTopReceipt} from '../src/sim41-scarlett-top-self.js'

const C=502615, model={...builtinModel4,buffs:1,shields:0,cap:28,rate:1,scale:0,spread:0,counter:0,defScale:0,seed:1397}
const opt={engineVersion:'v4.1',trace:true,support:true}
function sample(config={},append=[]){
  const bytes=Uint8Array.from([...make({rank:26,hpOffset:1_000_000,carries:carry(C,30),...config}),...append])
  const plain=read(bytes), original=read(bytes,{openingWire:true})
  const pair=[0,1].map(side=>restoreSimulationInputs(toPlayer(plain,side),plain))
  return {bytes,plain,original,pair}
}
const run=(p,m,opts,n=1)=>simulate4WithEngine(...p,m,n,{...opt,...opts})
const no=()=>[null,null]
const opts=(report,side)=>({scarlettTopReports:side===0?[report,null]:[null,report]})
const rows=r=>r.engineExperiment.applied.filter(isScarlettTopReceipt)
const times=r=>r.trace.filter(e=>e.heroId===50026&&e.skillId===C).map(e=>e.t)
test('selected V4.1 uses only the actual top-rank self grant, both original and selected orientations; default V4 untouched',async()=>{
 for(const originalSide of [0,1])for(const selectedSide of [0,1]){
  const {pair,bytes,plain,original}=sample({j:originalSide*5+2})
  if(originalSide!==selectedSide)pair.reverse()
  const actor=pair[selectedSide],verified=v41BrowserScarlettTopReport(actor,plain,bytes)
  assert.ok(verified);assert.equal(v41BrowserScarlettTopReport(actor,original),original)
  assert.equal(v41BrowserOpenedReport(actor,plain,bytes),plain)
  assert.equal(openedScarlettFlameBarrierEvidence(original,actor,3),null)
  assert.equal(openedScarlettTopSelf(verified,actor).skillLevel,30)
  const o=opts(verified,selectedSide), m={...model,shields:1}
  const out=run(pair,m,o,9), stock=run(pair,m,{},9)
  assert.deepEqual(times(out),[9090,18180,27270]);assert.deepEqual(times(stock),times(out))
  assert.deepEqual(rows(out),[{kind:'scarlett-top-self-window',side:selectedSide,slot:3,heroId:50026,
   skillId:C,effectId:5026150,markerId:C,statId:76050,stockMs:9000,nominalMs:9000,grants:27,
   evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328'}])
  assert.deepEqual(out.engineExperiment.applied.filter(r=>!isScarlettTopReceipt(r)),stock.engineExperiment.applied)
  // The fitted 502600 shield is already the 9000 ms window, so that rule applies nothing.
  assert.equal(stock.engineExperiment.applied.some(r=>r.kind==='scarlett-shield-window'),false)
  assert.deepEqual(await simulate4AsyncWithEngine(...pair,m,9,{...opt,...o},{pause:async()=>{}}),out)
  for(const version of [undefined,'v4'])assert.deepEqual(run(pair,m,{...o,engineVersion:version}),simulate4(...pair,m,1,opt))
  for(const [lang,p] of [['zh',/9 秒.*实战时长尚未验证/],['en',/9 seconds.*unverified/],['de',/9 Sekunden.*nicht bestätigt/]]){
   const lines=scarlettTopNotes([...rows(out),{...rows(out)[0],grants:0}],lang)
   assert.equal(lines.length,1);assert.equal(lines[0][0],'AB'[selectedSide]);assert.match(lines[0],p)
  }
 }
})
test('unproven original/stage/carry/formation, saved edits and a forged internal scope never admit the rule',()=>{
 for(const [cfg,extra] of [
  [{rank:25}], [{rank:27}], [{opening:[]}], [{opening:identity(10,0,0)}], [{opening:identity(0,1,0)}],
  [{opening:identity(0,0,4)}], [{fields:[...scalar(2,150),...scalar(18,0)]}], [{mode:24}], [{version:7}],
  [{carries:carry(C,29)}],[{carries:carry(C,30,1)}],[{carries:[...carry(C,30),...carry(C,30)]}],
  [{carries:[...carry(C,30),...carry(502614,20,3)]}], [{},scalar(23,1)], [{},[...scalar(23,0),...scalar(23,0)]]
 ]){
  const {pair,original}=sample(cfg,extra)
  assert.equal(openedScarlettTopSelf(original,pair[0]),null,JSON.stringify(cfg))
  assert.deepEqual(run(pair,model,opts(original,0)),run(pair,model,{}))
 }
 for(const change of [
  (p,r)=>p.heroes.reverse(),(p,r)=>{p.heroes[1].id=p.heroes[2].id},(p,r)=>{p.heroes[1].weapon=1},
  (p,r)=>{p.heroes[0].unitIndex=3},(p,r)=>{p.heroes[0].skills[0].skillLv=29},
  (p,r)=>{p.heroes[1].gear.push({equipId:1})},(p,r)=>{r.units.push({...r.units[0]})},
  (p,r)=>{for(const x of [p.heroes[0],r.sides[0].heroes[0],r.units[0]])x.hp++},
  (p,r)=>{r.sides[1].npc=true}
 ]){
  const {pair,original}=sample();change(pair[0],original)
  assert.equal(openedScarlettTopSelf(original,pair[0]),null)
 }
 const noSpeed=sample({effect:[]})
 assert.equal(openedScarlettTopSelf(noSpeed.original,noSpeed.pair[0]).rank,26,'a lifetime-only change does not invent a cooldown-speed prerequisite')
 const {pair,bytes,plain,original}=sample()
 assert.equal(v41BrowserScarlettTopReport(pair[0],plain),null)
 assert.equal(v41BrowserScarlettTopReport(pair[0],{...plain,id:'x'},bytes),null)
 assert.equal(openedScarlettTopSelf({...original},pair[0]),null)
 assert.deepEqual(run(pair,model,{scarlettTopScopes:[{side:0,slot:1},null]}),run(pair,model,{}))
})
test('an absent speed row is not a malformed present row; observed speed must agree with the retained clock',()=>{
 const field=value=>speed(value,75750)
 const invalid=[
  ['other canonical value',field(float(2,.2))],['explicit zero',field(float(2,0))],
  ['conflicting rows',[...cd,...field(float(2,.2))]],['equal duplicate rows',[...cd,...cd]],
  ['duplicate value in row',field([...float(2,.1),...float(2,.1)])],
  ['existing row lacks value',field([])],['wrong value wire',field(scalar(2,1))],
  ['nonfinite value',field(float(2,NaN))],['indeterminate: missing effect id',[50,5,...float(2,.1)]],
 ]
 for(const j of [0,5]){
  const side=j/5
  for(const [name,effect] of invalid){
   const {pair,bytes,plain,original}=sample({j,effect})
   assert.equal(openedScarlettTopSelf(original,pair[side]),null,name)
   assert.equal(v41BrowserScarlettTopReport(pair[side],plain,bytes),null,name)
   assert.deepEqual(run(pair,model,opts(original,side)),run(pair,model,{}),name)
  }
  for(const effect of [[],speed(float(2,.05),75650),cd]){
   const {pair,bytes,plain,original}=sample({j,effect}), selected=pair[side]
   assert.ok(openedScarlettTopSelf(original,selected))
   assert.ok(v41BrowserScarlettTopReport(selected,plain,bytes))
   assert.deepEqual(times(run(pair,model,opts(original,side))),[9090,18180,27270])
  }
 }
})
test('no grant before cap or with dynamic buffs disabled; no independent shield or outcome claims',()=>{
 const {pair,original}=sample()
 for(const m of [{...model,cap:9},{...model,buffs:0},{...model,buffs:0,shields:1}]){
  const out=run(pair,m,opts(original,0));assert.deepEqual(out,run(pair,m,{}))
  assert.deepEqual(scarlettTopNotes(out.engineExperiment.applied,'en'),[])
 }
})
const timeline=[9089,9091,18089,18090,18179,18181,27179,27180,27269,27271]
const oneShot=(at,ratio,targets)=>({id:990000+at,at,every:Infinity,ratio,enemyCount:targets.length,slots:Object.fromEntries(targets.map(x=>[x,1])),
 gorilla:0,rule:null,state:{dealt:1,taken:1,staticDealt:1,countered:0},buffs:[],shield:null})
function nativeCase(side,{collide=false,kill=false,drift=null,seed=1397,heroLevel=150}={}){
 const {pair,original}=sample({j:side*5,fields:scalar(2,heroLevel)})
 const compiled=pair.map(lineUp4), caster=compiled[side][0], enemy=compiled[1-side][0]
 enemy.attack=10000;enemy.critRate=0
 enemy.skills=(kill?[1,...timeline]:timeline).map(at=>oneShot(at,at===1?150:1,at===1?[1]:[1,2,3,4,5]))
 if(collide){
  const support=compiled[side][1]
  support.skills=[{...oneShot(10000,0,[]),buffs:[{id:99001,every:30000,count:1,onEnemy:false,
   slots:new Map([[1,1]]),selfWeight:0,effects:new Map([[76050,.40]])}]}]
 }
 if(drift)drift(caster.skills.find(s=>s.id===C),caster)
 const scopes=scarlettTopScopes(pair,opts(original,side).scarlettTopReports,compiled)
 const trial=scopes=>native(...pair,{...model,seed},1,{...opt,demoLineups:compiled,scarlettTopScopes:scopes})
 return {stock:trial(no()),out:trial(scopes),scopes,trial}
}
const hit=(r,t,k)=>r.trace.find(e=>e.t===t)?.hits.find(h=>h.slot===k)
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,x+' != '+y)
test('the fitted 9 s self window leaves the caster unprotected only across the two 90 ms refresh gaps; no RNG/ally drift',()=>{
 for(const side of [0,1])for(const seed of [1,17,1397,8641]){
  const {stock,out,scopes}=nativeCase(side,{seed})
  assert.ok(scopes[side]);assert.deepEqual(times(out),[9090,18180,27270])
  const order=r=>r.trace.map(e=>[e.t,e.side,e.slot,e.skillId,e.hits.map(h=>h.slot)])
  assert.deepEqual(order(out),order(stock))
  const normal=hit(stock,9089,1).damage,protectedHit=normal*Math.pow(.76,.098)
  near(normal,10000)
  for(const t of timeline){
   // 9090 + 9000 = 18090 and 18180 + 9000 = 27180 are the two expiries.
   const expected=[9089,18090,18179,27180,27269].includes(t)?normal:protectedHit
   near(hit(stock,t,1).damage,expected)
   near(hit(out,t,1).damage,expected)
   for(let k=2;k<=5;k++)assert.deepEqual(hit(out,t,k),hit(stock,t,k))
  }
 }
})
test('later competing taken-stat writer retains precedence after refresh, pre-grant death stays stock, drift fails closed',()=>{
 for(const side of [0,1]){
  const {stock,out}=nativeCase(side,{collide:true})
  for(const at of timeline){near(hit(out,at,1).damage,hit(stock,at,1).damage)
   // The order key is the stock lifetime, now 9000 ms, so the 9090 entry is cleaned up before
   // the 18180 and 27270 refreshes and each refresh is inserted after the .40 writer: the
   // marker wins while it is live after a refresh, the .40 writer everywhere else.
   if(at>=10000)near(hit(out,at,1).damage,10000*Math.pow([18181,27179,27271].includes(at)?.76:.6,.098))}
  const dead=nativeCase(side,{kill:true})
  assert.equal(hit(dead.out,1,1).hpAfter,0);assert.deepEqual(dead.out,dead.stock)
  for(const drift of [(s)=>s.buffs[0].every=9001,(s)=>s.buffs[0].every=27180,(s)=>s.buffs[0].effects.set(76050,.25),(s)=>s.buffs.reverse(),
   (s)=>s.buffs[1].every=9000,(s)=>s.buffs[0].slots.set(1,1),(s)=>s.at=9100,(s,c)=>c.skills.push({...s})]){
   const x=nativeCase(side,{drift})
   assert.deepEqual(x.scopes,no());assert.deepEqual(x.stock,x.out)
  }
  const genuine=nativeCase(side);assert.ok(genuine.scopes[side])
  assert.deepEqual(genuine.trial(genuine.scopes.map(x=>x&&{...x})),genuine.stock)
 }
})

test('unlocked-only self duration leaves stock protection intact for a locked caster during each refresh gap',()=>{
 for(const side of [0,1]){
  const locked=nativeCase(side,{heroLevel:4}),valid=nativeCase(side,{heroLevel:5})
  assert.equal(locked.scopes[side],null);assert.ok(valid.scopes[side]);assert.deepEqual(locked.out,locked.stock)
  assert.deepEqual(times(locked.out),times(valid.out));near(hit(valid.out,18090,1).damage,10000)
  // The locked caster gets no scope, and the scope only writes the lifetime the compiled marker
  // already has, so both fights are the same fight.
  near(hit(locked.out,18090,1).damage,10000)
  assert.deepEqual(locked.out.trace,valid.out.trace)
 }
})
