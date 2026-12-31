import test from 'node:test'
import assert from 'node:assert/strict'
import {carry,scalar,identity,speed,float} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer,restoreSimulationInputs} from '../src/players.js'
import {lineUp4,builtinModel4,simulate4} from '../src/sim4.js'
import {simulate4 as native} from '../src/sim41-core.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {openedAdamBase,adamBaseScopes,adamBaseNotes,isAdamBaseReceipt,isAdamBaseAmountReceipt,isAdamBaseWindowReceipt} from '../src/sim41-adam-base-affinity.js'
import {v41BrowserAdamBaseReport} from '../src/sim41-browser-opening.js'

const CAST=502215, MARKER=502225
const allyIds=[50006,50017,50022,50015,50016], foeIds=[50008,50009,50010,50011,50012]
const m={...builtinModel4,buffs:1,shields:0,cap:12,rate:1,scale:0,spread:0,counter:0,defScale:0,seed:1397}
const opt={engineVersion:'v4.1',trace:true,support:true}
const msg=(tag,bytes)=>[...varint(tag*8+2),...varint(bytes.length),...bytes]
function varint(value){const out=[];while(value>=128){out.push(128+(value%128));value=Math.floor(value/128)}return [...out,value]}
function sample({ids=allyIds,side=0,mode=8,version=8,combined=[],rank=26,opening=identity(0,0,0),
  carries=carry(CAST,30),effect=[],extra=[]}={}){
 const order=side?[...foeIds,...ids]:[...ids,...foeIds]
 const bytes=Uint8Array.from([...scalar(1,1234567890123456789n),...scalar(2,mode),...scalar(20,version),...combined,
  ...msg(6,msg(1,[])),...msg(6,msg(1,[])),
  ...order.flatMap((id,k)=>msg(8,[...scalar(1,id),...scalar(2,150),...scalar(3,k+1),...scalar(16,1),...scalar(7,30000000),...scalar(9,30000000),
   ...id===50022?[...opening,...scalar(10,rank),...carries,...effect,...extra]:[]]))])
 const p=read(bytes),original=read(bytes,{openingWire:true})
 return {bytes,p,original,pair:[0,1].map(s=>restoreSimulationInputs(toPlayer(p,s),p))}
}
const args=(report,side=0)=>({adamBaseReports:side?[null,report]:[report,null]})
const run=(p,model,opts,n=1)=>simulate4WithEngine(...p,model,n,{...opt,...opts})
const receipts=o=>o.engineExperiment.applied.filter(isAdamBaseReceipt)
const shot=(t,amount=1,weights={1:1,2:1,3:1,4:1,5:1})=>({id:990000+t,at:t,every:Infinity,ratio:amount,
 enemyCount:amount?Object.keys(weights).length:0,slots:weights,gorilla:0,rule:null,
 state:{dealt:1,taken:1,staticDealt:1,countered:0},buffs:[],shield:null})
const hit=(result,t,slot)=>result.trace.find(x=>x.t===t)?.hits?.find(h=>h.slot===slot)?.damage
const order=result=>result.trace.map(x=>[x.side,x.slot,x.skillId,x.t,x.hits.map(y=>y.slot)])
function frames(config={},control={}){
 const side=config.side??0,x=sample(config),teams=x.pair.map(lineUp4), caster=teams[side][2],e=teams[1-side][0]
 if(control.power)for(const p of x.pair)p.power=control.power
 e.attack=10000;e.critRate=0;e.skills=(control.probes??[9089,9091,11000]).map(t=>shot(t))
 if(control.prior){
  const before=shot(100,0); before.buffs=[{id:MARKER,every:20000,onEnemy:false,count:5,slots:new Map([1,2,3,4,5].map(k=>[k,1])),selfWeight:0,effects:new Map([[76050,.40]])}]
  teams[side][4].skills.push(before)
 }
 if(control.later){
  const next=shot(10000,0)
  next.buffs=[{id:MARKER,every:30000,onEnemy:false,count:5,slots:new Map([1,2,3,4,5].map(k=>[k,1])),selfWeight:0,effects:new Map([[76050,.40]])}]
  teams[side][4].skills.push(next)
 }
 if(control.deathAt)e.skills.push(shot(control.deathAt,99999,{3:1}))
 if(control.death)e.skills.unshift(shot(100,99999,{3:1}))
 if(control.mutate)control.mutate(caster,teams)
 const proof=adamBaseScopes(x.pair,args(x.original,side).adamBaseReports,teams)
 if(control.after)control.after(caster,teams)
 const trial=scopes=>native(...x.pair,{...m,...control.model},1,{...opt,demoLineups:teams,adamBaseScopes:scopes})
 const result={proof,stock:trial([null,null]),out:trial(proof),trial,side,teams}
 // Independent fixed-amount/old-duration reference; only requested with an all-Missile draw pool.
 if(control.nominalStock){
  const copy=structuredClone(teams), marker=copy[side][2].skills.find(s=>s.id===CAST).buffs[0]
  assert.equal(marker.every,7600);assert.equal(marker.effects.get(76050),.11);marker.effects.set(76050,.13)
  result.nominalStock=native(...x.pair,{...m,...control.model},1,{...opt,demoLineups:copy})
 }
 return result
}
test('real Alpha selector, actual exclusions, both orientations, pre-grant/buffs disabled, default V4 parity',async()=>{
 for(const originalSide of [0,1])for(const selectedSide of [0,1]){
  const x=sample({side:originalSide})
  if(originalSide!==selectedSide)x.pair.reverse()
  const actor=x.pair[selectedSide], report=v41BrowserAdamBaseReport(actor,x.p,x.bytes)
  assert.ok(report);assert.deepEqual(openedAdamBase(actor,report),{slot:3})
  assert.equal(v41BrowserAdamBaseReport(actor,x.original),x.original)
  assert.equal(v41BrowserAdamBaseReport(actor,x.p),null)
  const opts=args(report,selectedSide),after=run(x.pair,m,opts,12),prior=run(x.pair,m,{},12)
  assert.equal(receipts(after).length,1);const [row]=receipts(after)
  assert.equal(row.side,selectedSide);assert.equal(row.slot,3);assert.ok(row.exclusions>=12&&row.exclusions<=24)
  assert.equal(row.exclusions,after.engineRules.adamBaseExclusionsBySide[selectedSide])
  assert.equal(row.reportVerified,false);assert.equal(row.evidence,'skill-table-estimate')
  assert.deepEqual(order(after),order(prior));assert.equal(receipts(prior).length,0)
  assert.deepEqual(await simulate4AsyncWithEngine(...x.pair,m,12,{...opt,...opts}),after)
  for(const v of [undefined,'v4'])assert.deepEqual(run(x.pair,m,{...opts,engineVersion:v}),simulate4(...x.pair,m,1,opt))
  for(const ctl of [{...m,cap:9},{...m,buffs:0}])assert.deepEqual(run(x.pair,ctl,opts),run(x.pair,ctl,{}))
  for(const [lang,re]of [['zh',/导弹专属减伤/],['en',/Missile-only damage reduction/],['de',/Raketen-Schadensreduktion/]])
   assert.match(adamBaseNotes([row,{...row,exclusions:0}],lang).join(''),re)
 }
})
test('unverified original, carry, slot, edits and internal scope cannot enable the exception',()=>{
 for(const config of [{rank:25},{rank:27},{opening:[]},{opening:[...scalar(18,0),...scalar(20,0)]},
  {opening:identity(10,0,0)},{opening:identity(0,1,0)},{opening:identity(0,0,1)},{extra:scalar(18,0)},
  {carries:carry(CAST,29)},{carries:carry(CAST,30,1)},{carries:[...carry(CAST,30),...carry(CAST,30)]},
  {carries:[...carry(CAST,30),...carry(502255,30,3)]},{mode:24},{version:7},{combined:scalar(23,1)},
  {combined:[...scalar(23,0),...scalar(23,0)]},{effect:speed([],75750)},{effect:speed(float(2,0),75750)}]){
  const x=sample(config);assert.equal(v41BrowserAdamBaseReport(x.pair[0],x.p,x.bytes),null,JSON.stringify(config))
  assert.deepEqual(run(x.pair,m,args(x.original)),run(x.pair,m,{}))
 }
 const ok=sample({carries:[...carry(502205,30,1),...carry(CAST,30,2),...carry(502225,30,3),...carry(502235,1,4)]})
 assert.ok(openedAdamBase(ok.pair[0],ok.original))
 for(const change of [(p,r)=>p.heroes.reverse(),(p,r)=>{p.heroes[0].id=50013},(p,r)=>{p.heroes[0].unitIndex=2},
  (p,r)=>{p.heroes[0].gear.push({equipId:1})},(p,r)=>{r.sides[1].npc=true},(p,r)=>{r.units.push({...r.units[0]})},
  (p,r)=>{for(const u of [p.heroes[0],r.units[0],r.sides[0].heroes[0]])u.hp++}]){
  const x=sample();change(x.pair[0],x.original);assert.equal(openedAdamBase(x.pair[0],x.original),null)
 }
 const x=sample();assert.equal(openedAdamBase(x.pair[0],{...x.original}),null)
 assert.deepEqual(run(x.pair,m,{adamBaseScopes:[{side:0,slot:3},null]}),run(x.pair,m,{}))
})
test('only an otherwise-written other Tank/Air loses the numeric modifier; same draw/hit tape, not new damage formula',()=>{
 for(const side of [0,1])for(const seed of [1,17,1397,8641,190291]){
  const {out,stock,proof}=frames({side},{model:{seed}})
  assert.ok(proof[side]);assert.deepEqual(order(out),order(stock));assert.deepEqual(order(out).filter(x=>x[2]===CAST).map(x=>x[3]),[9090])
  const old=10000*Math.pow(.89,.098),close=(x,y)=>Math.abs(x-y)<1e-8
  const wrong=[1,2].filter(slot=>close(hit(stock,9091,slot),old))
  assert.equal(wrong.length,out.engineRules.adamBaseExclusionsBySide[side]);assert.ok(wrong.length>0)
  for(let k=1;k<=5;k++){assert.equal(hit(stock,9089,k),hit(out,9089,k))
   for(const t of [9091,11000]) if(wrong.includes(k))assert.ok(close(hit(out,t,k),10000));else assert.equal(hit(stock,t,k),hit(out,t,k))}
  const missiles=frames({side,ids:[50013,50014,50022,50017,50018]},{model:{seed}});assert.deepEqual(missiles.out,missiles.stock)
  const castDead=frames({side},{death:true});assert.deepEqual(castDead.out,castDead.stock)
 }
})
test('a denied regrant does not erase another earlier grant of the same marker ID',()=>{
 for(const side of [0,1]){
  const {out,stock}=frames({side},{prior:true})
  const old=10000*Math.pow(.89,.098),prior=10000*Math.pow(.60,.098)
  const changed=[1,2].filter(k=>Math.abs(hit(stock,9091,k)-old)<1e-8)
  assert.ok(changed.length>0)
  for(const k of changed){assert.ok(Math.abs(hit(out,9091,k)-prior)<1e-8);assert.ok(Math.abs(hit(out,9089,k)-prior)<1e-8)}
  assert.equal(hit(out,9091,3),hit(stock,9091,3))
 }
})
test('unknown/Gorilla/mutated target IDs and drift in the compiler envelope are not eligible',()=>{
 const untyped=frames({}, {after:(c,teams)=>{teams[0][0].army=null;teams[0][1].army='unknown'}})
 assert.deepEqual(untyped.out,untyped.stock)
 for(const after of [(c,t)=>{t[0][0].gorilla=t[0][1].gorilla=true},(c,t)=>{t[0][0].slot=6;t[0][1].slot=7},
  (c,t)=>{t[0][0].id=50010;t[0][1].id=50018},(c,t)=>{t[0][0].army='air';t[0][1].army='tank'}]){
  const x=frames({}, {after});assert.deepEqual(x.out,x.stock)
 }
 for(const change of [s=>s.at=10000,s=>s.every=9090,s=>s.buffs[0].count=3,s=>s.buffs[0].every=9000,
  s=>s.buffs[0].effects.set(76050,.13),s=>s.buffs[0].slots.set(1,4),s=>s.shield={},s=>s.ratio=.1]){
  const x=frames({},{mutate:c=>{const s=c.skills.find(s=>s.id===CAST);change(s);if(s.shield)s.shield={perCast:0,slots:new Map(),every:9000}}})
  assert.deepEqual(x.proof,[null,null]);assert.deepEqual(x.out,x.stock)
 }
 const x=frames();assert.deepEqual(x.trial(x.proof.map(p=>p&&{...p})),x.stock)
})

const dual=[...carry(CAST,30,2),...carry(MARKER,30,3)]
const nominal=10000*Math.pow(.87,.098), fitted=10000*Math.pow(.89,.098), other=10000*Math.pow(.60,.098)
const close=(a,b)=>Math.abs(a-b)<1e-8
const numGrants=(r,s)=>r.engineRules?.adamBaseAmountGrantsBySide?.[s]??0
test('dual original levels: only a retained grant on self/Missile changes downstream damage, with exactly the old draws',()=>{
 let self=0,allies=0,denied=0
 for(const side of [0,1])for(const ids of [[50013,50014,50022,50017,50018],allyIds])for(let seed=1;seed<=32;seed++){
  const prev=frames({side,ids},{model:{seed}}), curr=frames({side,ids,carries:dual},{model:{seed}})
  assert.deepEqual(order(prev.out),order(curr.out))
  assert.deepEqual(prev.out.engineRules?.adamBaseExclusionsBySide,curr.out.engineRules?.adamBaseExclusionsBySide)
  const b=curr.teams[side][2].skills.find(s=>s.id===CAST).buffs[0]
  assert.equal(b.effects.get(76050),.11);assert.equal(b.every,7600)
  let changed=0
  for(let k=1;k<=5;k++){
   assert.equal(hit(prev.out,9089,k),hit(curr.out,9089,k))
   const a=hit(prev.out,9091,k), z=hit(curr.out,9091,k)
   if(close(a,fitted)){
    assert.equal(curr.teams[side][k-1].army,'missile');assert.ok(close(z,nominal))
    if(k===3)self++;else allies++;changed++
   }else{assert.equal(z,a);if(k<=2&&ids===allyIds)denied++}
  }
  assert.equal(numGrants(curr.out,side),changed)
  assert.deepEqual(prev.out.trace.filter(e=>e.t===9090),curr.out.trace.filter(e=>e.t===9090))
  assert.equal(numGrants(curr.out,1-side),0)
 }
 assert.ok(self>0&&allies>0&&denied>0)
})
test('same-ID writers, lifetime and a dead caster: never scale pre-buff, later overwrite or an expired grant',()=>{
 const ids=[50013,50014,50022,50017,50018],cfg={ids,carries:dual}
 const events={probes:[9089,9091,10001,16689,16690,16691,17889,17890,17891,26043,26044,26045],deathAt:12000,model:{cap:27,seed:1}}
 const prev=frames({ids},events),curr=frames(cfg,events),prior=frames({...cfg},{...events,prior:true}),
  later=frames(cfg,{...events,later:true})
 assert.deepEqual(order(curr.out),order(prev.out))
 let n=0
 for(const k of [1,2]){
  assert.equal(hit(prev.out,9089,k),10000);assert.equal(hit(curr.out,9089,k),10000)
  assert.ok(close(hit(prior.out,9089,k),other))
  if(!close(hit(curr.out,9091,k),nominal))continue
  n++
  assert.ok(close(hit(prev.out,9091,k),fitted))
  assert.ok(close(hit(prior.out,9091,k),nominal),'same-ID earlier grant is replaced, not stacked')
  assert.ok(close(hit(later.out,10001,k),other),'another writer after the cast keeps its .40')
  assert.ok(close(hit(curr.out,17889,k),nominal));assert.equal(hit(curr.out,17890,k),10000);assert.equal(hit(curr.out,17891,k),10000)
  // The unqualified stock fit (7600 ms) is gone by 16690; the corrected 8800 ms window by 17890.
  assert.ok(close(hit(prev.out,16689,k),fitted),'the old unqualified fit retains its original lifetime')
  assert.equal(hit(prev.out,16690,k),10000);assert.equal(hit(prev.out,16691,k),10000)
  assert.ok(close(hit(curr.out,16689,k),nominal))
  for(const time of [26043,26044,26045])assert.equal(hit(curr.out,time,k),10000)
  assert.equal(hit(prev.out,26044,k),10000);assert.equal(hit(prev.out,26045,k),10000)
  assert.ok(close(hit(later.out,26045,k),other),'later writer keeps its own duration')
 }
 assert.ok(n>0)
 const dead=frames(cfg,{death:true})
 assert.deepEqual(dead.out,dead.stock)
 const off=frames(cfg,{model:{buffs:0}})
 assert.deepEqual(off.out,off.stock)
})
test('need distinct original slot-2 and slot-3 level 30; existing affinity remains enabled for other legal passive levels',()=>{
 const ids=[50013,50014,50022,50017,50018]
 for(const carries of [carry(CAST,30),[...carry(CAST,30),...carry(MARKER,29,3)],[...carry(CAST,29),...carry(MARKER,30,3)],
  [...dual,...carry(MARKER,30,3)],[...carry(CAST,30),...carry(MARKER,30,1)],[...carry(502255,30,2),...carry(MARKER,30,3)]]){
  const x=sample({ids,carries});const a=run(x.pair,m,args(x.original),5)
  assert.equal(a.engineExperiment.applied.filter(isAdamBaseAmountReceipt).length,0);assert.equal(numGrants(a,0),0)
 }
 for(const config of [{rank:25},{opening:identity(10,0,0)},{opening:identity(0,1,0)},{effect:speed([],75750)},
  {effect:speed(float(2,0),75750)},{version:7},{mode:24},{combined:scalar(23,1)}]){
  const x=sample({ids,carries:dual,...config});assert.deepEqual(run(x.pair,m,args(x.original)),run(x.pair,m,{}))
 }
 const mixed=sample({carries:[...carry(CAST,30),...carry(MARKER,29,3)]}),old=run(mixed.pair,m,args(mixed.original),12)
 assert.ok(receipts(old).length);assert.equal(numGrants(old,0),0)
 for(const after of [(c,t)=>{t[0][0].army='tank';t[0][1].id=50016},(c,t)=>{t[0][0].slot=6;t[0][1].gorilla=true}]){
  const x=frames({ids,carries:dual},{after,model:{seed:1}})
  for(const k of [1,2])assert.equal(hit(x.out,9091,k),hit(x.stock,9091,k))
 }
 const x=sample({ids,carries:dual});x.pair[0].heroes[2].skills[1].skillLv=29
 assert.deepEqual(run(x.pair,m,args(x.original)),run(x.pair,m,{}))
 const modelDrift=frames({ids,carries:dual},{mutate:c=>c.skills.find(s=>s.id===CAST).buffs[0].effects.set(76050,.12)})
 assert.deepEqual(modelDrift.proof,[null,null]);assert.deepEqual(modelDrift.out,modelDrift.stock)
})
test('positive amount receipts in both orientations even without any exclusion; sync/async and default V4 parity',async()=>{
 for(const a of [0,1])for(const side of [0,1])for(const ids of [[50013,50014,50022,50017,50018],allyIds]){
  const x=sample({side:a,ids,carries:dual});if(a!==side)x.pair.reverse()
  const o=args(x.original,side), after=run(x.pair,m,o,36), rows=after.engineExperiment.applied.filter(isAdamBaseAmountReceipt)
  assert.equal(rows.length,1);const [row]=rows
  assert.equal(row.side,side);assert.equal(row.grants,numGrants(after,side));assert.ok(row.grants>0)
  assert.equal(row.stockBps,1100);assert.equal(row.nominalBps,1300);assert.equal(row.reportVerified,false)
  const old=receipts(after);assert.equal(old.length,ids===allyIds?1:0)
  for(const [lang,re]of [['zh',/13% 而非 11%/],['en',/13% mitigation modifier instead of 11%/],['de',/13 % statt 11 %/]]){
   const lines=adamBaseNotes([...old,row,{...row,grants:0}],lang)
   assert.equal(lines.length,old.length+1);assert.match(lines.at(-1),re)
   assert.ok(!lines.join(' ').includes('Adam’s own effect is unchanged'))
  }
  assert.deepEqual(await simulate4AsyncWithEngine(...x.pair,m,36,{...opt,...o},{pause:async()=>{}}),after)
  for(const v of [undefined,'v4'])assert.deepEqual(run(x.pair,m,{...o,engineVersion:v}),simulate4(...x.pair,m,1,opt))
  for(const model of [{...m,cap:9},{...m,buffs:0}])assert.deepEqual(run(x.pair,model,o),run(x.pair,model,{}))
 }
})

test('base opening resistance remains the independent stock input, not another grant or a replacement for it',()=>{
 const ids=[50013,50014,50022,50017,50018],defense=speed(float(2,1000),50017)
 // Keep the fitted static scale away from its minimum so the independent opening contribution is observable.
 const cfg={ids,effect:[...defense,...speed(float(2,.25),76050)]}
 let self=0
 for(let seed=1;seed<=12;seed++){
  const ctl={power:8000000,model:{scale:1,seed}}
  const prev=frames(cfg,ctl), curr=frames({...cfg,carries:dual},ctl), empty=frames({ids,carries:dual,effect:defense},ctl)
  assert.equal(prev.teams[0][2].res[76050],.25);assert.equal(curr.teams[0][2].res[76050],.25)
  const prior=hit(prev.out,9089,3)
  assert.equal(prior,hit(curr.out,9089,3));assert.notEqual(prior,hit(empty.out,9089,3))
  const a=hit(prev.out,9091,3)/prior, b=hit(curr.out,9091,3)/prior
  if(close(a,Math.pow(.89,.098))){assert.ok(close(b,Math.pow(.87,.098)));self++}else assert.ok(close(a,b))
 }assert.ok(self>0)
})

const windowPool=[50013,50014,50022,50017,50018] // stock can draw only slots 1/2 or self, all verified Missile
const probeAt=(r,t,k)=>r.trace.find(e=>e.t===t&&e.skillId===990000+t)?.hits.find(h=>h.slot===k)?.damage
const signature=r=>r.trace.map(e=>[e.t,e.side,e.slot,e.skillId,e.hits.map(h=>[h.slot,h.crit])])
test('base duration: true 1.2-second gap even with a living caster; exact boundaries, draws and equal-time arbitration',()=>{
 let regrants=0,misses=0,gaps=0,early=0,late=0
 const probes=[9089,9091,16689,16690,16691,17889,17890,17891,19089,19090,19091,26043,26044,27889,27890]
 for(const side of [0,1])for(let seed=1;seed<=32;seed++)for(const dies of [false,true]){
  const x=frames({side,ids:windowPool,carries:dual},{nominalStock:true,probes,
   deathAt:dies?12000:null,model:{cap:28,seed}})
  assert.deepEqual(signature(x.out),signature(x.nominalStock))
  assert.deepEqual(x.out.trace.filter(e=>e.skillId===CAST).map(e=>e.t),dies?[9090]:[9090,19090])
  const same=x.out.trace.filter(e=>e.t===19090)
  const before=!dies&&same[0].skillId!==CAST
  for(const k of [1,2,3]){
   if(dies&&k===3)continue
   const first=close(probeAt(x.out,9091,k),nominal)
   assert.equal(probeAt(x.out,9089,k),10000)
   // The fixed-amount reference now carries the fitted 7600 ms lifetime, so it is gone by 16690
   // while the corrected 8800 ms window lasts to 17890.
   for(const at of [16689,16690]){
    assert.ok(close(probeAt(x.out,at,k),first?nominal:10000))
    assert.ok(close(probeAt(x.nominalStock,16689,k),first?nominal:10000))
    assert.equal(probeAt(x.nominalStock,16690,k),10000)
   }
   assert.ok(close(probeAt(x.out,17889,k),first?nominal:10000))
   assert.equal(probeAt(x.nominalStock,17889,k),10000)
   for(const at of [17890,17891,19089]){
    assert.equal(probeAt(x.out,at,k),10000);assert.equal(probeAt(x.nominalStock,at,k),10000)
   }
   if(first)gaps++
   const next=close(probeAt(x.out,19091,k),nominal)
   if(next){assert.ok(!dies);regrants++}else if(first&&!dies){misses++}
   if(!dies&&next){if(before)early++;else late++}
   assert.ok(close(probeAt(x.out,19090,k),!dies&&!before&&next?nominal:10000))
   assert.ok(close(probeAt(x.out,27889,k),next?nominal:10000))
   assert.equal(probeAt(x.out,27890,k),10000)
   assert.ok(close(probeAt(x.nominalStock,26044,k),next?nominal:10000))
   if(dies&&first){assert.equal(probeAt(x.nominalStock,26043,k),10000);assert.equal(probeAt(x.out,26043,k),10000)}
  }
 }
 assert.ok(regrants&&misses&&gaps&&early&&late,'exercise non-reselected survivors and both stock event orders')
})
test('overlap: never reorder a rewritten marker, erase another owner, or change the same-stat winner after regrant',()=>{
 const probes=[9091,17889,17890,19089,19091,26043,26044]
 let witnesses=0
 for(const side of [0,1])for(let seed=1;seed<=32;seed++)for(const writer of ['earlier-id','later-id','prior-same','later-same']){
  const competitor=(caster,teams)=>{
   if(!writer.endsWith('-id'))return
   const b=shot(writer==='earlier-id'?100:11000,0)
   b.buffs=[{id:980077,every:30000,count:5,onEnemy:false,selfWeight:0,
    slots:new Map([1,2,3,4,5].map(k=>[k,1])),effects:new Map([[76050,.40]])}]
   teams[side][4].skills.push(b)
  }
  const opts={nominalStock:true,probes,prior:writer==='prior-same',later:writer==='later-same',
   mutate:competitor,model:{cap:27,seed}}
  const x=frames({side,ids:windowPool,carries:dual},opts)
  assert.deepEqual(signature(x.out),signature(x.nominalStock))
  for(const k of [1,2,3]){
   const first=close(probeAt(x.out,9091,k),nominal)
   for(const t of [9091,26044])assert.equal(probeAt(x.out,t,k),probeAt(x.nominalStock,t,k))
   if(!first)continue
   if(writer==='later-id'){
    for(const t of [17889,17890,19089])assert.ok(close(probeAt(x.out,t,k),other))
    // The order key is the stock lifetime, now 7600 ms, so the old Adam entry is cleaned up
    // before the 19090 regrant and the regrant is inserted after the .40 writer: from 19091 on
    // the Adam marker is the one read last.
    // Whether the regrant reached this slot depends on the draw: where it did, the Adam marker
    // is the one read last from 19091 on; where it did not, the .40 writer stands alone.
    for(const t of [19091,26043])assert.ok(close(probeAt(x.out,t,k),other)||close(probeAt(x.out,t,k),nominal))
    if(close(probeAt(x.out,19091,k),nominal))witnesses++
   }else if(writer==='earlier-id'){
    assert.ok(close(probeAt(x.out,17890,k),other));assert.ok(close(probeAt(x.nominalStock,17890,k),other))
   }else if(writer==='prior-same'){
    // Replacing an earlier .40 grant does not let it reappear at early expiry.
    assert.equal(probeAt(x.out,17890,k),10000)
   }else{
    assert.ok(close(probeAt(x.out,17890,k),other));assert.ok(close(probeAt(x.nominalStock,17890,k),other))
   }
  }
 }
 assert.ok(witnesses>0)
})
test('duration receipt is distinct, only counts actual qualified writes, and shares one localized amount/window line',()=>{
 for(const side of [0,1]){
  const x=sample({side,ids:windowPool,carries:dual})
  const selected=run(x.pair,m,args(x.original,side),10)
  const rows=selected.engineExperiment.applied
  const windows=rows.filter(isAdamBaseWindowReceipt),amount=rows.filter(isAdamBaseAmountReceipt)
  assert.equal(windows.length,1);assert.equal(amount.length,1)
  const [w]=windows;assert.equal(w.side,side);assert.equal(w.grants,numGrants(selected,side));assert.equal(w.grants,amount[0].grants)
  assert.equal(w.stockMs,7600);assert.equal(w.nominalMs,8800);assert.equal(w.reportVerified,false)
  for(const [lang,re]of [['zh',/减伤持续 8\.8 秒/],['en',/window at 8\.8 seconds/],['de',/8,8 statt der angepassten Mitte von 7,6 Sekunden/]]){
   const lines=adamBaseNotes(rows,lang);assert.equal(lines.length,1);assert.match(lines[0],re)
   assert.match(adamBaseNotes([w],lang)[0],re)
  }
  for(const bad of [{...w,nominalMs:8801},{...w,stockMs:8800},{...w,grants:0},{...w,reportVerified:true}])assert.equal(isAdamBaseWindowReceipt(bad),false)
  for(const model of [{...m,cap:9},{...m,buffs:0}])assert.equal(run(x.pair,model,args(x.original,side)).engineExperiment.applied.filter(isAdamBaseWindowReceipt).length,0)
  for(const cfg of [{carries:carry(CAST,30)},{carries:[...carry(CAST,30),...carry(MARKER,29,3)]},{rank:25},{opening:identity(10,0,0)},
   {opening:identity(0,1,0)},{effect:speed(float(2,0),75750)},{mode:24}]){
   const bad=sample({side,ids:windowPool,carries:dual,...cfg});assert.equal(run(bad.pair,m,args(bad.original,side)).engineExperiment.applied.filter(isAdamBaseWindowReceipt).length,0)
  }
 }
})
