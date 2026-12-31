import test from 'node:test'
import assert from 'node:assert/strict'
import {make,carry,scalar,identity,float,speed} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {originalOpeningWire} from '../src/opening-wire.js'
import {toPlayer,restoreSimulationInputs} from '../src/players.js'
import {lineUp4,builtinModel4,simulate4} from '../src/sim4.js'
import {simulate4 as native} from '../src/sim41-core.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {openedMarshallBase,marshallBaseScopes,marshallBaseNotes,isMarshallBaseReceipt} from '../src/sim41-marshall-base-window.js'
import {v41BrowserMarshallBaseReport} from '../src/sim41-browser-opening.js'
const CAST=500815,model={...builtinModel4,buffs:1,shields:0,cap:30,rate:1,scale:0,spread:0,counter:0,defScale:0,seed:1397}
const opt={engineVersion:'v4.1',trace:true,support:true}
function sample(config={},append=[]){
 const bytes=Uint8Array.from([...make({heroId:50008,rank:26,hpOffset:10000000,effect:[],carries:carry(CAST,30),...config}),...append])
 const plain=read(bytes),original=read(bytes,{openingWire:true})
 const pair=[0,1].map(s=>restoreSimulationInputs(toPlayer(plain,s),plain))
 return {pair,plain,original,bytes}
}
const opts=(report,side)=>({marshallBaseReports:side===0?[report,null]:[null,report]})
const run=(p,m,o,n=1)=>simulate4WithEngine(...p,m,n,{...opt,...o})
const grants=r=>r.engineExperiment.applied.filter(isMarshallBaseReceipt)
const times=r=>r.trace.filter(e=>e.heroId===50008&&e.skillId===CAST).map(e=>e.t)
test('ordinary five-star base carries use an estimate only for real grants; both orientations, V4 parity and async parity',async()=>{
 for(const a of [0,1])for(const side of [0,1]){
  const {pair,plain,original,bytes}=sample({j:a*5+2})
  if(a!==side)pair.reverse()
  assert.ok(openedMarshallBase(pair[side],original))
  assert.equal(v41BrowserMarshallBaseReport(pair[side],original),original)
  const verified=v41BrowserMarshallBaseReport(pair[side],plain,bytes);assert.ok(verified)
  assert.equal(v41BrowserMarshallBaseReport(pair[side],plain),null)
  const o=opts(verified,side), stock=run(pair,model,{},8),out=run(pair,model,o,8)
  assert.deepEqual(times(out),[8571,20571]);assert.deepEqual(times(stock),times(out))
  assert.deepEqual(grants(out),[{kind:'marshall-base-attack-window',side,slot:3,heroId:50008,skillId:CAST,
   effectId:5008150,markerId:CAST,statId:75151,stockMs:8000,nominalMs:8000,grants:32,
   evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328'}])
  assert.deepEqual(out.engineExperiment.applied.filter(r=>!isMarshallBaseReceipt(r)),stock.engineExperiment.applied)
  assert.deepEqual(await simulate4AsyncWithEngine(...pair,model,8,{...opt,...o},{pause:async()=>{}}),out)
  for(const version of [undefined,'v4'])assert.deepEqual(run(pair,model,{...o,engineVersion:version}),simulate4(...pair,model,1,opt))
  for(const [lang,p] of [['zh',/8 秒.*实战时长尚未验证/],['en',/8 seconds.*unverified/],['de',/8 Sekunden.*nicht bestätigt/]]){
   const lines=marshallBaseNotes([...grants(out),{...grants(out)[0],grants:0}],lang)
   assert.equal(lines.length,1);assert.equal(lines[0][0],'AB'[side]);assert.match(lines[0],p)
  }
  for(const m of [{...model,cap:8.57},{...model,buffs:0},{...model,buffs:0,shields:1}])assert.deepEqual(run(pair,m,o),run(pair,m,{}))
 }
})
test('typed opening, independent original slots, unique legal non-EW carry, exact stage, unobserved tactic speed',()=>{
 const field=value=>speed(value,75750), val=n=>field(float(2,n))
 for(const side of [0,1]){
  const j=side*5+2
  for(const effect of [val(0),val(.4),val(.1),[...val(.4),...val(.4)],[...val(0),...val(.4)],
   field([...float(2,0),...float(2,0)]),field([]),field(scalar(2,1)),field(float(2,NaN)),[50,5,...float(2,.1)]]){
   const {pair,original,plain,bytes}=sample({j,effect})
   assert.equal(openedMarshallBase(pair[side],original),null)
   assert.equal(v41BrowserMarshallBaseReport(pair[side],plain,bytes),null)
   assert.deepEqual(run(pair,model,opts(original,side)),run(pair,model,{}))
  }
  for(const effect of [[],speed(float(2,.4),75650)]){
   const x=sample({j,effect});assert.ok(openedMarshallBase(x.pair[side],x.original))
  }
 }
 for(const [cfg,extra] of [
  [{rank:25}],[{rank:27}],[{opening:[]}],[{opening:identity(10,0,0)}],[{opening:identity(0,1,0)}],
  [{opening:identity(0,0,3)}],[{fields:[...scalar(2,150),...scalar(18,0)]}],[{mode:24}],[{version:7}],
  [{carries:carry(CAST,29)}],[{carries:carry(CAST,30,1)}],[{carries:[...carry(CAST,30),...carry(CAST,30)]}],
  [{carries:[...carry(CAST,30),...carry(500855,30,3)]}],[{},scalar(23,1)],[{},[...scalar(23,0),...scalar(23,0)]]
 ]){
  const x=sample(cfg,extra);assert.equal(openedMarshallBase(x.pair[0],x.original),null,JSON.stringify(cfg))
  assert.deepEqual(run(x.pair,model,opts(x.original,0)),run(x.pair,model,{}))
 }
 for(const change of [
  (p,r)=>p.heroes.reverse(),(p,r)=>{p.heroes[2].id=p.heroes[3].id},(p,r)=>{p.heroes[1].weapon=1},
  (p,r)=>{p.heroes[0].unitIndex=3},(p,r)=>{p.heroes[0].skills[0].skillLv=29},
  (p,r)=>{p.heroes[2].gear.push({equipId:1})},(p,r)=>{r.units.push({...r.units[0]})},
  (p,r)=>{for(const h of [p.heroes[0],r.sides[0].heroes[0],r.units[0]])h.hp++},
  (p,r)=>{r.sides[1].npc=true},(p,r)=>{p.heroes[0].awakenLv=1}
 ]){
  const x=sample();change(x.pair[0],x.original);assert.equal(openedMarshallBase(x.pair[0],x.original),null)
 }
 const x=sample();assert.equal(openedMarshallBase(x.pair[0],{...x.original}),null)
 assert.deepEqual(run(x.pair,model,{marshallBaseScopes:[{side:0,slot:1},null]}),run(x.pair,model,{}))
})
// Exercise actual outgoing damage from every possible recipient, on the two
// expiry boundaries. Synthetic clocks, attacks and competing grants only.
const observeAt=[8570,8572,16570,16571,20570,20572,28570,28571]
const shot=(id,at,dmg=1)=>({id,at,every:Infinity,ratio:dmg,enemyCount:dmg?1:0,slots:{1:1},gorilla:0,
 rule:null,state:{dealt:1,taken:1,staticDealt:1,countered:0},buffs:[],shield:null})
function nativeCase(side,{compete=0,kill=false,drift,seed=1397}={}){
 const x=sample({j:side*5+2}), compiled=x.pair.map(lineUp4), caster=compiled[side][2]
 for(const [k,u] of compiled[side].entries()){
  u.attack=1000;u.critRate=0
  u.skills.push(...observeAt.map(at=>shot(900000+at,at)))
 }
 if(compete){
  const grant=shot(991001,10000,0)
  grant.buffs=[{id:compete,every:30000,count:5,onEnemy:false,slots:new Map([1,2,3,4,5].map(k=>[k,1])),
   selfWeight:0,effects:new Map([[75151,compete===CAST?.1755:.4]])}]
  compiled[side][3].skills.push(grant)
 }
 if(kill){
  const e=compiled[1-side][0];e.attack=99999999;e.critRate=0
  e.skills=[{...shot(990001,1),slots:{3:1}}]
 }
 if(drift)drift(caster,caster.skills.find(s=>s.id===CAST))
 const scopes=marshallBaseScopes(x.pair,opts(x.original,side).marshallBaseReports,compiled)
 const trial=scopes=>native(...x.pair,{...model,seed},1,{...opt,demoLineups:compiled,marshallBaseScopes:scopes})
 return {stock:trial([null,null]),out:trial(scopes),scopes,trial}
}
const dmg=(r,side,t)=>r.trace.filter(e=>e.t===t&&e.side===side&&e.skillId===900000+t)
 .sort((a,b)=>a.slot-b.slot).map(e=>e.hits[0].damage)
const order=r=>r.trace.map(e=>[e.t,e.side,e.slot,e.skillId,e.hits.map(h=>[h.slot,h.crit])])
test('self/ally actual 16,570/16,571 and 28,570/28,571 boundaries, regrant, competing writer and native ordering',()=>{
 let sawSelf=false,sawAlly=false,sawOrderedRegrant=false
 for(const side of [0,1])for(const seed of [1,17,1397,8641])for(const compete of [0,99001,CAST]){
  const {out,stock,scopes}=nativeCase(side,{seed,compete});assert.ok(scopes[side])
  assert.deepEqual(times(out),[8571,20571]);assert.deepEqual(order(out),order(stock))
  const initial=dmg(out,side,8570),first=dmg(out,side,8572)
  const recipients=first.map((v,k)=>v>initial[k]?k:-1).filter(k=>k>=0)
  assert.equal(recipients.length,2)
  sawSelf||=recipients.includes(2);sawAlly||=recipients.some(k=>k!==2)
  for(const t of observeAt.slice(0,3))assert.deepEqual(dmg(out,side,t),dmg(stock,side,t))
  if(compete===99001){
   for(const t of [16571,20570,20572,28570])assert.deepEqual(dmg(out,side,t),dmg(stock,side,t))
   const competing=dmg(out,side,16570)
   assert.ok(competing.every((v,k)=>v>first[k]))
   // The order key is the stock lifetime, now 8000 ms, so the 8571 entry is cleaned up before
   // the 20571 regrant: the regrant is a fresh insertion after the competing writer and wins
   // while it is live (20572, 28570); the competing writer wins again once it has expired.
   // Where the regrant lands it is a fresh insertion and displaces the competing writer; where
   // it does not, the competing writer still stands.
   const renewed=dmg(out,side,20572)
   const regranted=recipients.filter(k=>renewed[k]===first[k])
   for(const k of recipients)assert.ok(renewed[k]===first[k]||renewed[k]===competing[k],k)
   assert.ok(regranted.length>=1)
   assert.deepEqual(dmg(out,side,28570),renewed)
   assert.deepEqual(dmg(out,side,28571),competing)
   sawOrderedRegrant||=regranted.length>=1
  }else if(compete===CAST){
   const competing=dmg(out,side,16570)
   assert.ok(competing.every((v,k)=>v>first[k]))
   for(const t of [16571,20570])assert.deepEqual(dmg(out,side,t),competing)
   const renewed=dmg(out,side,20572), again=renewed.map((v,k)=>v<competing[k]?k:-1).filter(k=>k>=0)
   assert.equal(again.length,2)
   assert.deepEqual(dmg(out,side,28570),renewed)
   assert.deepEqual(dmg(out,side,28571),competing.map((v,k)=>again.includes(k)?initial[k]:v))
  }else{
   assert.deepEqual(dmg(out,side,16570),first)
   for(const t of [16571,20570,28571])assert.deepEqual(dmg(out,side,t),initial)
   // The fitted marker is the 8000 ms window itself, so the stock run expires at 16571 too.
   assert.deepEqual(dmg(stock,side,16571),initial)
   const renewed=dmg(out,side,20572);assert.equal(renewed.filter((v,k)=>v>initial[k]).length,2)
   assert.deepEqual(dmg(out,side,28570),renewed)
  }
 }
 assert.ok(sawSelf&&sawAlly&&sawOrderedRegrant)
})
test('dead caster, forged scopes and stock shape drift do not take the estimate',()=>{
 for(const side of [0,1]){
  const dead=nativeCase(side,{kill:true});assert.deepEqual(dead.stock,dead.out);assert.deepEqual(times(dead.out),[])
  const x=nativeCase(side);assert.ok(x.scopes[side]);assert.deepEqual(x.trial(x.scopes.map(s=>s&&{...s})),x.stock)
  // 8000 ms is the fitted lifetime of both markers, so a different lifetime is drift.
  for(const drift of [(u,c)=>c.buffs.reverse(),(u,c)=>c.buffs[0].every=8001,(u,c)=>c.buffs[0].every=16971,
    (u,c)=>c.buffs[0].effects.set(75151,.1755),
    (u,c)=>c.buffs[1].every=8001,(u,c)=>c.buffs[1].every=16771,(u,c)=>c.buffs[0].slots.set(1,2),(u,c)=>c.at=8572,
    (u,c)=>u.skills.push({...c}),(u,c)=>u.skills.push({...c,id:500855})]){
   const y=nativeCase(side,{drift});assert.deepEqual(y.scopes,[null,null]);assert.deepEqual(y.out,y.stock)
  }
 }
})
test('inspect actual booked sibling grants: same draw, amount, 8000 ms crit lifetime, independent of attack scope',async()=>{
 const {readFile}=await import('node:fs/promises')
 const url=new URL('../src/sim41-core.js',import.meta.url), source=await readFile(url,'utf8')
 const anchor='            pool.splice(i, 1)\n          }\n        }\n      }\n      if (useShields'
 assert.equal(source.split(anchor).length,2)
 const probe=source.replace(anchor,`            if (me.id===50008 && sk.id===500815) {
              const booked=carried[side][k].get(buff.id)
              opts.observe?.push([at,side,k,buff.id,booked.until-at,[...booked.effects]])
            }
`+anchor).replace(/from '(\.[^']+)'/g,(_match,path)=>'from '+JSON.stringify(new URL(path,url).href))
 const {simulate4:inspect}=await import('data:text/javascript;base64,'+Buffer.from(probe).toString('base64'))
 for(const side of [0,1])for(const seed of [1,17,1397]){
  const x=sample({j:side*5+2}),compiled=x.pair.map(lineUp4),observed=[],stock=[]
  for(const [enabled,observe] of [[false,stock],[true,observed]]){
   const scopes=enabled?marshallBaseScopes(x.pair,opts(x.original,side).marshallBaseReports,compiled):[null,null]
   inspect(...x.pair,{...model,seed,shields:1},1,{...opt,demoLineups:compiled,marshallBaseScopes:scopes,observe})
  }
  assert.equal(stock.length,8);assert.equal(observed.length,8)
  for(const [k,row] of observed.entries()){
   const [at,s,slot,marker,ms,effects]=row;assert.ok([8571,20571].includes(at)&&s===side&&slot>=0&&slot<5)
   assert.deepEqual(effects,marker===CAST?[[75151,.165]]:[[50011,.10]])
   assert.equal(ms,8000)
   assert.deepEqual(stock[k],[at,side,slot,marker,8000,effects])
  }
 }
})

// Unlike Williams top defense, Marshall base accepts genuinely absent
// awakening metadata as zero, not ambiguous or nonzero. Real enhanced and
// cached original routes, both sides, unchanged casts and receipt.
test('Marshall base admits absent or explicit zero awakening, rejects ambiguous/nonzero',()=>{
 for(const side of [0,1])for(const [opening,expected,status] of [
  [[...scalar(18,0),...scalar(20,0)],true,'absent'],[identity(0,0,0),true,'present'],[identity(0,1,0),false,'present'],[[...identity(0,0,0),...scalar(25,0)],false,null]]){
  const x=sample({j:side*5+2,opening}),p=x.pair[side]
  const wire=originalOpeningWire(x.original,{reportId:x.original.id,side,slot:3,heroId:50008});assert.ok(wire)
  if(status)assert.equal(wire.awakening.status,status);else assert.notEqual(wire.awakening.status,'present')
  const opened=openedMarshallBase(p,x.original),cached=v41BrowserMarshallBaseReport(p,x.plain,x.bytes)
  assert.equal(!!opened,expected);assert.equal(!!cached,expected)
  const a=run(x.pair,model,opts(x.original,side)),b=run(x.pair,model,{})
  assert.deepEqual(times(a),times(b));assert.equal(grants(a).length,Number(expected));if(expected){assert.equal(grants(a)[0].grants,4);assert.deepEqual(a,run(x.pair,model,opts(cached,side)))}else assert.deepEqual(a,b)
 }
})
