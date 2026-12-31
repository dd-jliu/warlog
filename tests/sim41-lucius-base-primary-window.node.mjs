import test from 'node:test'
import assert from 'node:assert/strict'
import { schema } from '../src/schema.js'
import { read } from '../src/read.js'
import { originalOpeningWire } from '../src/opening-wire.js'
import { toPlayer, restoreSimulationInputs } from '../src/players.js'
import { simulate4 as nativeAlpha } from '../src/sim41-core.js'
import { builtinModel4, lineUp4, simulate4 } from '../src/sim4.js'
import { simulate4WithEngine, simulate4AsyncWithEngine } from '../src/sim41.js'
import { v41BrowserOpenedReport, v41BrowserLuciusBasePrimaryReport } from '../src/sim41-browser-opening.js'
import { isLuciusBasePrimaryWindow, luciusBasePrimaryScopes, luciusBasePrimaryWindowNotes,
  openedLuciusBasePrimary, excludesLuciusBaseRecipient, isLuciusBaseRecipient, luciusBaseRecipientNotes } from '../src/sim41-lucius-base-primary-window.js'
const HERO=50021, CARRY=502115, EXTRA=502119
const rows=[[502105,25,1],[CARRY,30,2],[502125,28,3],[502135,1,4]]
const enemyRows=[[501005,30,1]]
const v=n=>{let b=BigInt(n);const a=[];while(b>127n){a.push(Number(b&127n)|128);b>>=7n};return [...a,Number(b)]}
const msg=(name,entries)=>entries.flatMap(([field,x,override])=>{
 const [key,[,type,nested]]=Object.entries(schema['.protobuf.'+name]).find(([,s])=>s[0]===field)
 const tag=Number(key)*8
 if(override===0)return [...v(tag),...v(x)]
 if(override===5)return [...v(tag+5),x,0,0,0]
 if(type===11){const data=msg(nested.slice('.protobuf.'.length),x);return [...v(tag+2),...v(data.length),...data]}
 if(type===2){const f=new Uint8Array(4);new DataView(f.buffer).setFloat32(0,x,true);return [...v(tag+5),...f]}
 assert.ok(type===3||type===5||type===8)
 return [...v(tag),...v(x)]
})
function packet({ side=0,formation=3,rank=26,weapon=0,skills=rows,combine=[],mode=8,version=8,
  awaken=null,summon=null,uuid=1000000000000000002n,extra=[],enemyAttack=10000,luciusHp=30_000_000 }={}) {
 const team=[50006,50009,50022,50027], rivals=[50007,50010,50016,50017,50014]
 team.splice(formation-1,0,HERO)
 const teams=side===0?[team,rivals]:[rivals,team]
 const units=teams.flatMap((ids,j)=>ids.map((id,k)=>{
  const exact=j===side&&id===HERO, i=j*5+k+1, enemy=id===50010
  const carries=exact?skills:enemy?enemyRows:[], hp=exact?luciusHp:30_000_000
  return ['units',[
   ['heroId',id],['heroLevel',150],['index',i],['unitType',1],['hpBeforeStart',hp],['maxHp',hp],
   ['rankLv',exact?rank:26],['effects',[['effectId',50015],['value',enemy?enemyAttack:10000]]],
   ...carries.map(([skillId,skillLv,slot])=>['skillInfos',[['skillId',skillId],['skillLv',skillLv],['slot',slot]]]),
   ...(exact?[
    ...(weapon==null?[]:[['weaponLevel',weapon]]),...(awaken==null?[]:[['awakenLv',awaken]]),
    ...(summon==null?[]:[['summonId',summon]]), ...extra
   ]:[])
  ]]
 }))
 const person=[['user',[]]]
 return Uint8Array.from(msg('LwBattleReport',[['uuid',uuid],['type',mode],['version',version],
   ['player',person],['player',person],...units,...combine.map(row=>
     ['isCombineReport',...(Array.isArray(row)?row:[row])])]))
}
const select=(r,side)=>restoreSimulationInputs(toPlayer(r,side),r)
const scenario=(args={})=>{
 const bytes=packet(args), plain=read(bytes), original=read(bytes,{openingWire:true})
 const side=args.side??0
 const pair=[select(plain,side),select(plain,1-side)]
 return {bytes,plain,original,pair,side}
}
const opts={engineVersion:'v4.1',trace:true,support:true}
const model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,cap:28,seed:1397}
const clocks=r=>(r.trace??[]).filter(e=>e.skillId===CARRY).map(e=>[e.slot,e.t])
const approved=r=>r.engineExperiment.applied.filter(isLuciusBasePrimaryWindow)
const run=(pair,extra={},params=model,count=1)=>simulate4WithEngine(...pair,params,count,{...opts,...extra})
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' != '+y)
function openingOptions(report,side=0){return {luciusBasePrimaryReports:side===0?[report,null]:[null,report]}}
function slotAttack(r,t,slot){
 const row=r.trace.find(e=>e.side===1&&e.t===t)?.hits.find(h=>h.slot===slot)
 assert.ok(row,'absent probe at '+t+' slot '+slot)
 return row
}
test('public real-byte fixture accepts exact EW0 base only; first/repeat clocks, other rules and V4 stay stock',async()=>{
 for(const side of [0,1])for(const selectedSide of [0,1]){
  const {pair,plain,bytes}=scenario({side,combine:[0],formation:4})
  if(selectedSide===1)pair.reverse()
  const p=pair[selectedSide]
  const genuine=v41BrowserLuciusBasePrimaryReport(p,plain,bytes)
  assert.ok(genuine)
  assert.equal(v41BrowserOpenedReport(p,plain,bytes),plain)
  assert.equal(v41BrowserLuciusBasePrimaryReport(p,genuine),genuine)
  assert.equal(v41BrowserLuciusBasePrimaryReport(p,plain),null)
  for(const field of ['actions','fightResult'])
   Object.defineProperty(genuine,field,{get(){throw Error('replay/outcome is not input to this estimate')}})
  assert.equal(originalOpeningWire(genuine,{reportId:p.reportId,side,slot:4,heroId:HERO}).weapon.value,0)
  assert.deepEqual(openedLuciusBasePrimary(p,genuine),{slot:4})
  const options=openingOptions(genuine,selectedSide), base=run(pair), after=run(pair,options,model,3)
  assert.deepEqual(clocks(base),[[4,9090],[4,19090]])
  assert.deepEqual(clocks(after),clocks(base))
  assert.deepEqual(approved(after),[{kind:'lucius-base-primary-window',side:selectedSide,slot:4,
    heroId:HERO,skillId:CARRY,effectId:5021150,markerId:CARRY,statId:76052,stockMs:8000,nominalMs:8000,
    grants:30,evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328'}])
  assert.deepEqual(after.engineRules.luciusBasePrimaryGrantsBySide,selectedSide===0?[30,0]:[0,30])
  assert.ok(after.engineExperiment.applied.every(x=>isLuciusBasePrimaryWindow(x)||isLuciusBaseRecipient(x)))
  assert.deepEqual(after.engineExperiment.applied.filter(isLuciusBaseRecipient).map(x=>[x.side,x.slot]),[[selectedSide,4]])
  assert.deepEqual(simulate4WithEngine(...pair,model,1,{...opts,engineVersion:'v4',...options}),
    simulate4(...pair,model,1,opts))
  const async=await simulate4AsyncWithEngine(...pair,model,3,{...opts,...options},{pause:async()=>{}})
  assert.deepEqual(async,after)
 }
})
test('unverified provenance, combined/malformed/duplicate wire, and nonbase stage refuse the lifetime',()=>{
 for(const config of [
  {weapon:null},{weapon:1},{weapon:9},{weapon:10},{weapon:30},{rank:25},{rank:27},
  {mode:24},{mode:9},{version:7},{awaken:1},{summon:4},
  {extra:[['weaponLevel',0]]},{extra:[['weaponLevel',0],['weaponLevel',1]]},
  {weapon:null,extra:[['weaponLevel',0,5]]},
  {combine:[1]},{combine:[0,0]},{combine:[0,1]},{combine:[[2,0]]},{combine:[[0,5]]},
  {skills:[[CARRY,29,2]]},{skills:[[CARRY,30,1]]},{skills:[[CARRY,30,2],[CARRY,30,2]]},
  {skills:[[CARRY,30,2],[502155,30,3]]},{skills:[[CARRY,30,2],[502114,20,3]]},
  {skills:[[CARRY,30,2],[502145,30,1]]},{skills:[[CARRY,30,2],[502125,40,3]]}
 ]){
  const {pair,original}=scenario(config)
  assert.equal(openedLuciusBasePrimary(pair[0],original),null,JSON.stringify(config))
  assert.deepEqual(run(pair,openingOptions(original)),run(pair),JSON.stringify(config))
 }
 const {pair,original,plain,bytes}=scenario()
 assert.equal(v41BrowserLuciusBasePrimaryReport(pair[0],null,bytes),null)
 assert.equal(v41BrowserLuciusBasePrimaryReport(pair[0],{...plain,id:'wrong'},bytes),null)
 assert.equal(v41BrowserLuciusBasePrimaryReport(pair[0],plain,new Uint8Array(2)),null)
 assert.equal(openedLuciusBasePrimary(pair[0],plain),null)
 assert.equal(openedLuciusBasePrimary(pair[0],structuredClone(original)),null)
 assert.deepEqual(run(pair,{...openingOptions(null),luciusBasePrimaryScopes:[{side:0,slot:3}]}),run(pair))
 assert.deepEqual(run(pair,{...openingOptions(null),allowSavedOpeningAssumption:true}),run(pair))
})
test('saved edits and internally consistent co-edits of the parsed opening cannot replace frozen source',()=>{
 for(const mutate of [
  p=>p.heroes.reverse(),
  p=>{p.heroes[2].hp++},
  p=>{p.heroes[2].gear=[{equipId:1,equipLv:1,promote:0}]},
  p=>{p.heroes[0].effects[0].value++},
  p=>{p.heroes[0].skills=[{skillId:500645,skillLv:30,slot:1}]},
  p=>{p.heroes[2].star=25},
  p=>{p.heroes[1].weapon=1},
  p=>{p.heroes[2].skills.find(s=>s.skillId===CARRY).skillLv=29},
  p=>{p.heroes[2].unitIndex=1}
 ]){
  const {pair,original}=scenario()
  mutate(pair[0])
  assert.equal(openedLuciusBasePrimary(pair[0],original),null)
  assert.deepEqual(run(pair,openingOptions(original)),run(pair))
 }
 const {pair,original}=scenario()
 const hero=pair[0].heroes[2], source=original.sides[0].heroes[2], unit=original.units.find(u=>u.index===3)
 for(const h of [hero,source,unit])h.hp+=10
 assert.equal(openedLuciusBasePrimary(pair[0],original),null)
 assert.deepEqual(run(pair,openingOptions(original)),run(pair))
})
test('actual grant receipt only; early cap, buffs off, and dead caster emit no note',()=>{
 for(const config of [{params:{cap:9}},{params:{buffs:0}},
   {args:{formation:1,luciusHp:1,enemyAttack:100000},params:{}}]){
  const {pair,original}=scenario(config.args)
  const p={...model,...config.params}
  const out=run(pair,openingOptions(original),p)
  assert.deepEqual(out,run(pair,{},p))
  assert.deepEqual(approved(out),[])
  assert.deepEqual(luciusBasePrimaryWindowNotes(out.engineExperiment.applied,'en'),[])
  if(config.args)assert.equal(out.trace.find(e=>e.side===1)?.hits.find(h=>h.slot===1)?.hpAfter,0)
 }
 const {pair,original}=scenario()
 const [row]=approved(run(pair,openingOptions(original)))
 for(const [lang,p] of [['zh',/^A 卢修斯 · 骑士精神.*若施加主减伤.*技能表估算.*8 秒.*未确认实际移除时间/],
  ['en',/^A Lucius · Knight's Spirit.*when granted.*8 seconds.*skill table.*not verified by reports/],
  ['de',/^A Lucius · Ritterlichkeit.*Bei Anwendung.*nach Schätzung.*8 Sekunden.*nicht durch Berichte bestätigt/]]){
  const notes=luciusBasePrimaryWindowNotes([row,{...row,grants:0},{...row,markerId:EXTRA}],lang)
  assert.equal(notes.length,1);assert.match(notes[0],p)
 }
})
const fired=(right,at,attack,targetSlots,compiled=right[1].skills[0])=>({...compiled,at,every:Infinity,
  ratio:attack/right[1].attack,enemyCount:targetSlots.length,rule:null,slots:Object.fromEntries(targetSlots.map(s=>[s,1])),
  gorilla:0,state:{dealt:1,taken:1,staticDealt:1,countered:0}})
const asNative=(pair,compiled,scopes,params=model)=>nativeAlpha(...pair,params,1,
  {...opts,demoLineups:compiled,luciusBasePrimaryScopes:scopes})
test('native primary expiry and same-clock stock regrant preserve secondary overwrite and fixed-seed draws',()=>{
 const {pair,original}=scenario()
 const compiled=pair.map(lineUp4), [left,right]=compiled
 const fixedTimes=[9000,9091,17089,17090,19089,19091,27089,27090,27500]
 right[1].skills=fixedTimes.map(at=>fired(right,at,400,[1,2,3,4,5]))
 const scopes=luciusBasePrimaryScopes(pair,[original,null],compiled)
 const stock=asNative(pair,compiled,[null,null])
 const trial=asNative(pair,compiled,scopes)
 assert.deepEqual(clocks(trial),[[3,9090],[3,19090]])
 assert.deepEqual(trial.engineRules.luciusBasePrimaryGrantsBySide,[10,0])
 assert.deepEqual(trial.trace.map(x=>[x.side,x.slot,x.skillId,x.t,x.hits.map(h=>h.slot)]),
  stock.trace.map(x=>[x.side,x.slot,x.skillId,x.t,x.hits.map(h=>h.slot)]))
 const factor=v=>Math.pow(1-v,.098)
 // The fitted markers are 8000 ms, the nominal window the scopes write, so the scoped run and
 // the stock run are the same fight: what the test checks is the expiry itself - a grant at
 // 9090 is live at 17089 and gone at 17090, its 19090 regrant is live at 27089 and gone at
 // 27090 - and that the secondary marker still masks the primary on the slots it lands on.
 const kind=(d,normal)=>Math.abs(d-normal*factor(.15))<1e-8?'masked':
  Math.abs(d-normal*factor(.1561))<1e-8?'primary':null
 let maskedFirst=0, primaryFirst=0, maskedSecond=0, primarySecond=0
 for(let slot=1;slot<=5;slot++){
  for(const t of [9000,9091,17089,17090,19089,19091,27089,27090,27500])
   near(slotAttack(stock,t,slot).damage,slotAttack(trial,t,slot).damage)
  const normal=slotAttack(stock,9000,slot).damage
  const first=kind(slotAttack(stock,17089,slot).damage,normal)
  const second=kind(slotAttack(stock,27089,slot).damage,normal)
  assert.ok(first&&second)
  if(first==='masked')maskedFirst++;else primaryFirst++
  if(second==='masked')maskedSecond++;else primarySecond++
  for(const t of [17090,19089,27090,27500])near(slotAttack(stock,t,slot).damage,normal)
 }
 assert.deepEqual([primaryFirst,maskedFirst,primarySecond,maskedSecond],[3,2,3,2])
 // Stock secondary remains a working writer even when the primary is removed.
 const tactic=left[2].skills.find(s=>s.id===CARRY)
 left[2].skills=left[2].skills.map(s=>s===tactic?{...s,buffs:[s.buffs[1]]}:s)
 const secondary=asNative(pair,compiled,luciusBasePrimaryScopes(pair,[original,null],compiled))
 assert.deepEqual(secondary,asNative(pair,compiled,[null,null]))
 assert.equal(secondary.engineRules,undefined)
 let secondaryCount=0
 for(let slot=1;slot<=5;slot++){
  const normal=slotAttack(secondary,9000,slot).damage, active=slotAttack(secondary,17089,slot).damage
  if(active!==normal){secondaryCount++;near(active,normal*factor(.15))}
  near(slotAttack(secondary,17090,slot).damage,normal)
 }
 assert.equal(secondaryCount,2)
})
test('final compiled drift or a forged core scope cannot switch an already edited marker',()=>{
 const {pair,original}=scenario(), fresh=()=>pair.map(lineUp4)
 // 8000 ms is the fitted lifetime of both markers, so a different lifetime is drift.
 for(const change of [
  b=>{b.every=8001}, b=>{b.every=17490}, b=>{b.effects=new Map([[76052,.15]])},
  b=>{b.count=4}, b=>{b.slots=new Map([[1,1],[2,1],[3,1],[4,1],[5,1]])},
  (_b,s)=>{s.buffs[1].every=8001}, (_b,s)=>{s.buffs[1].effects=new Map([[76052,.1561]])},
  (_b,s)=>{s.buffs.reverse()}, (_b,s)=>{s.every=9090}, (_b,s)=>{s.at=10000},
  (_b,s)=>{s.shield={}}, (_b,s)=>{s.id=502155}
 ]){
  const u=fresh(), cast=u[0][2].skills.find(s=>s.id===CARRY)
  change(cast.buffs[0],cast)
  assert.deepEqual(luciusBasePrimaryScopes(pair,[original,null],u),[null,null])
 }
 const compile=fresh()
 const actual=luciusBasePrimaryScopes(pair,[original,null],compile)
 assert.ok(actual[0])
 const stock=asNative(pair,compile,[null,null])
 // The scope writes the lifetime the compiled marker already has: same fight, plus the tally.
 assert.deepEqual(asNative(pair,compile,actual).trace,stock.trace)
 assert.deepEqual(asNative(pair,compile,[{...actual[0]},null]),stock)
})
test('unrefreshed order state is invisible after caster death and cleans up on the stock boundary',()=>{
 const {pair,original}=scenario(), compiled=pair.map(lineUp4), right=compiled[1]
 const times=[9000,17089,17090,19089,19091,26567,26579,26580,26581]
 right[1].skills=[fired(right,12000,500_000_000,[3]),...times.map(at=>fired(right,at,400,[1,2,4,5]))]
 const scopes=luciusBasePrimaryScopes(pair,[original,null],compiled)
 const stock=asNative(pair,compiled,[null,null]), trial=asNative(pair,compiled,scopes)
 assert.deepEqual(clocks(trial),[[3,9090]])
 assert.deepEqual(trial.engineRules.luciusBasePrimaryGrantsBySide,[5,0])
 assert.equal(slotAttack(trial,12000,3).hpAfter,0)
 for(const t of [9000,...times])for(const slot of [1,2,4,5])
  near(slotAttack(stock,t,slot).damage,slotAttack(trial,t,slot).damage)
 // The single grant at 9090 is live at 17089 and gone from 17090 on, also after the caster died.
 for(const slot of [1,2,4,5]){
  const normal=slotAttack(trial,9000,slot).damage
  assert.ok(slotAttack(trial,17089,slot).damage<normal)
  for(const t of [17090,19089,19091,26567,26579,26580,26581])
   near(slotAttack(trial,t,slot).damage,normal)
 }
})
test('independent shield amount and Gorilla intake are unchanged; absorption can follow changed primary mitigation',()=>{
 const {pair,original}=scenario(), compiled=pair.map(lineUp4), [left,right]=compiled
 pair[0].gorilla={id:800004,hp:3e7,skills:[],effects:[]}
 const all=[1,2,3,4,5], shots=[17090,18000]
 right[1].skills=shots.map(at=>({...fired(right,at,400,all),enemyCount:6,gorilla:1}))
 const peer=left[1]
 const donor=right[1].skills[0]
 peer.skills=[{...donor,id:999999,at:16000,every:Infinity,ratio:0,enemyCount:0,buffs:[],gorilla:0,
   shield:{every:5000,perAttack:null,perCast:3000,slots:new Map(all.map(k=>[k,1])),total:5}}]
 const scopes=luciusBasePrimaryScopes(pair,[original,null],compiled)
 const shields={...model,shields:1}
 const stock=asNative(pair,compiled,[null,null],shields), trial=asNative(pair,compiled,scopes,shields)
 assert.deepEqual(clocks(trial),clocks(stock))
 let greater=0
 for(const slot of all){
  const before=shots.map(t=>slotAttack(stock,t,slot)), after=shots.map(t=>slotAttack(trial,t,slot))
  near(before.reduce((x,h)=>x+h.absorbed,0),600)
  near(after.reduce((x,h)=>x+h.absorbed,0),600)
  if(after[0].absorbed>before[0].absorbed)greater++
 }
 // The stock primary marker is the 8000 ms one the scope writes, so absorption no longer
 // differs between the two runs.
 assert.equal(greater,0)
 for(const t of shots){
  const a=slotAttack(stock,t,6), b=slotAttack(trial,t,6)
  assert.equal(b.absorbed,0); assert.deepEqual(a,b)
 }
 assert.deepEqual(stock.damageSupport,trial.damageSupport)
})
const writeOrdinary=(template,{id,at,mark,value,duration,target=1})=>({...template,id,at,every:Infinity,
 ratio:0,enemyCount:0,gorilla:0,shield:null,buffs:[{id:mark,onEnemy:false,count:1,selfWeight:0,
 slots:new Map([[target,1]]),effects:new Map([[76052,value]]),every:duration}]})
test('order metadata follows stock cleanup laziness: no read leaves its position; a read exactly at expiry does not',()=>{
 const factor=x=>Math.pow(1-x,.098)
 // The fitted 502115 marker is granted at 9090 and expires at 17090, so the reads that probe
 // the lazy cleanup sit on that boundary: 17089 (before), 17090 (exactly at) and 17091 (after).
 for(const lookup of [null,17089,17090,17091]){
  const {pair,original}=scenario(), compiled=pair.map(lineUp4), [left,right]=compiled
  const shot=right[1].skills[0]
  right[1].skills=[fired(right,9000,400,[1]),fired(right,12000,500_000_000,[3]),
   ...(lookup===null?[]:[fired(right,lookup,400,[1],shot)]),fired(right,28001,400,[1],shot)]
  left[1].skills=[writeOrdinary(shot,{id:999910,at:24000,mark:990001,value:.21,duration:15000}),
   writeOrdinary(shot,{id:999911,at:28000,mark:CARRY,value:.28,duration:12000})]
  const throughProbe={...model,cap:29}
  const stock=asNative(pair,compiled,[null,null],throughProbe)
  const trial=asNative(pair,compiled,luciusBasePrimaryScopes(pair,[original,null],compiled),throughProbe)
  assert.deepEqual(clocks(trial),[[3,9090]])
  assert.equal(slotAttack(trial,12000,3).hpAfter,0)
  const expected=slotAttack(stock,9000,1).damage*factor(lookup===null||lookup<17090?.21:.28)
  near(slotAttack(stock,28001,1).damage,expected)
  near(slotAttack(trial,28001,1).damage,expected)
 }
})
test('ordinary same-ID application clears old order-only lifetime instead of inheriting it',()=>{
 const {pair,original}=scenario(), compiled=pair.map(lineUp4), [left,right]=compiled
 const shot=right[1].skills[0]
 right[1].skills=[fired(right,9000,400,[1]),fired(right,12000,500_000_000,[3]),
  ...[16999,17000,17501].map(at=>fired(right,at,400,[1],shot))]
 left[1].skills=[
  writeOrdinary(shot,{id:999920,at:16000,mark:CARRY,value:.28,duration:1000}),
  writeOrdinary(shot,{id:999921,at:16500,mark:990002,value:.21,duration:10000}),
  writeOrdinary(shot,{id:999922,at:17500,mark:CARRY,value:.28,duration:9000})
 ]
 const stock=asNative(pair,compiled,[null,null])
 const trial=asNative(pair,compiled,luciusBasePrimaryScopes(pair,[original,null],compiled))
 for(const t of [9000,16999,17000,17501])near(slotAttack(stock,t,1).damage,slotAttack(trial,t,1).damage)
 near(slotAttack(trial,17501,1).damage,slotAttack(trial,9000,1).damage*Math.pow(1-.28,.098))
})
test('separate originally typed sides retain distinct actual counts and localized ownership',()=>{
 const a=scenario({formation:3}),b=scenario({formation:5,side:1,uuid:1000000000000000029n})
 const pair=[a.pair[0],b.pair[0]]
 const out=run(pair,{luciusBasePrimaryReports:[a.original,b.original]},model,2)
 assert.deepEqual(approved(out).map(r=>[r.side,r.slot,r.grants]),[[0,3,20],[1,5,20]])
 assert.deepEqual(luciusBasePrimaryWindowNotes(out.engineExperiment.applied,'zh').map(s=>s.slice(0,6)),
  ['A 卢修斯 ','B 卢修斯 '])
 assert.deepEqual(out.engineRules.luciusBasePrimaryGrantsBySide,[20,20])
})
test('a permanently bound original scope cannot be moved to the other native simulation side',()=>{
 const a=scenario({formation:3}),b=scenario({formation:3,side:1,uuid:1000000000000000099n})
 const pair=[a.pair[0],b.pair[0]], lineup=pair.map(lineUp4)
 const [left,right]=luciusBasePrimaryScopes(pair,[a.original,b.original],lineup)
 assert.ok(left&&right)
 const use=scopes=>asNative(pair,lineup,scopes)
 assert.deepEqual(use([left,null]).engineRules.luciusBasePrimaryGrantsBySide,[10,0])
 assert.deepEqual(use([null,right]).engineRules.luciusBasePrimaryGrantsBySide,[0,10])
 const stock=use([null,null])
 for(const swapped of [[null,left],[right,null],[right,left]]){
  const misplaced=use(swapped)
  assert.equal(misplaced.engineRules?.luciusBasePrimaryGrantsBySide,undefined)
  assert.deepEqual(misplaced,stock)
 }
})

test('exact mixed roster: only proven non-Aircraft secondary draws lose residual protection; valid draws remain',()=>{
 // Six assertions per chosen slot per seed cover the exact first grant, not projected whole-battle wins.
 const {pair,original}=scenario(), compiled=pair.map(lineUp4), right=compiled[1]
 const times=[9000,9091,17089,17090,19089,19091,27089,27090,27500]
 right[1].skills=times.map(at=>fired(right,at,400,[1,2,3,4,5]))
 const scopes=luciusBasePrimaryScopes(pair,[original,null],compiled)
 for(const [seed,drawn] of [[1397,[1,3]],[2137,[2,4]],[12,[3,5]]]){
  const params={...model,seed,cap:18}
  const before=asNative(pair,compiled,scopes,params)
  const after=nativeAlpha(...pair,params,1,{...opts,demoLineups:compiled,luciusBasePrimaryScopes:scopes,luciusBaseRecipientScopes:scopes})
  assert.deepEqual(clocks(after),[[3,9090]])
  assert.deepEqual(before.engineRules.luciusBasePrimaryGrantsBySide,after.engineRules.luciusBasePrimaryGrantsBySide)
  assert.deepEqual(after.trace.map(e=>[e.slot,e.t,e.hits.map(h=>h.slot)]),before.trace.map(e=>[e.slot,e.t,e.hits.map(h=>h.slot)]))
  const rejected=drawn.filter(k=>[1,2,4].includes(k)).length
  assert.deepEqual(after.engineRules.luciusBaseExclusionsBySide,rejected?[rejected,0]:undefined)
  for(let k=1;k<=5;k++){
   const normal=slotAttack(before,9000,k).damage
   const drew=drawn.includes(k), air=[3,5].includes(k)
   // Both fitted markers are 8000 ms and are gone at 17090; the exclusion shows at 9091 and
   // 17089, where the secondary still masks the primary on a drawn slot.
   near(slotAttack(before,17090,k).damage,normal)
   near(slotAttack(after,17090,k).damage,normal)
   for(const at of [9091,17089])
    near(slotAttack(after,at,k).damage,normal*Math.pow(drew&&air?.85:1-.1561,.098))
  }
  if(!rejected)assert.deepEqual(before,after)
 }
})
test('secondary proof resists forged/moved scopes, mismatched regular slots/types, drift, and unseen support',()=>{
 const {pair,original}=scenario()
 const compiled=pair.map(lineUp4), [scope]=luciusBasePrimaryScopes(pair,[original,null],compiled)
 const [k,h]=[1,compiled[0][0]], owner=compiled[0][2], tactic=owner.skills.find(s=>s.id===CARRY), buff=tactic.buffs[1]
 const rejects=(s=scope,o=owner,t=tactic,b=buff,r=h,i=k,side=0)=>excludesLuciusBaseRecipient(s,side,o,t,b,r,i)
 assert.equal(rejects(),true)
 for(const s of [null,{...scope}])assert.equal(rejects(s),false)
 assert.equal(rejects(scope,owner,tactic,buff,h,k,1),false)
 for(const r of [{...h,slot:2},{...h,id:50009},{...h,army:'missile'},{...h,army:null},
  {...h,id:999999},{...h,gorilla:true},{...h,target:false},compiled[0][4]])
  assert.equal(rejects(scope,owner,tactic,buff,r,k),false)
 for(const i of [0,2,6,7,NaN])assert.equal(rejects(scope,owner,tactic,buff,h,i),false)
 const wrongCast={...tactic,id:502155}
 assert.equal(rejects(scope,owner,wrongCast,buff,h,k),false)
 assert.equal(rejects(scope,owner,tactic,tactic.buffs[0],h,k),false)
 assert.equal(rejects(scope,{...owner,slot:4},tactic,buff,h,k),false)
 for(const apply of [b=>{b.every=17478},b=>{b.effects=new Map([[76052,.1561]])},
  b=>{b.onEnemy=true},b=>{b.count++},b=>{b.id=CARRY}]){
  const u=pair.map(lineUp4),o=u[0][2],t=o.skills.find(s=>s.id===CARRY),b=t.buffs[1]
  apply(b)
  assert.equal(rejects(scope,o,t,b,u[0][0],1),false)
 }
})
test('secondary estimate in public wrapper is separately localized, counts only exclusions and refuses edited or untyped sides',async()=>{
 const {pair,original}=scenario()
 const full=run(pair,openingOptions(original))
 const entries=full.engineExperiment.applied.filter(isLuciusBaseRecipient)
 assert.equal(entries.length,1)
 assert.deepEqual(entries[0],{kind:'lucius-base-aircraft-only',side:0,slot:3,heroId:HERO,skillId:CARRY,
  effectId:5021150,markerId:EXTRA,exclusions:full.engineRules.luciusBaseExclusionsBySide[0],evidence:'skill-table-estimate',
  reportVerified:false,sourceVersion:'1.0.328'})
 assert.ok(entries[0].exclusions>0)
 for(const [language,term] of [['zh','没有改选目标'],['de','ohne Ersatz'],['en','without choosing a replacement']])
  assert.ok(luciusBaseRecipientNotes(full.engineExperiment.applied,language)[0].includes(term))
 assert.deepEqual(luciusBaseRecipientNotes([{...entries[0],exclusions:0},{...entries[0],markerId:CARRY}],'en'),[])
 for(const config of [{rank:25},{weapon:null},{mode:24},{combine:[1]},{weapon:9},{weapon:30},
  {extra:[['weaponLevel',0]]},{skills:[[CARRY,29,2]]}]){
  const s=scenario(config)
  assert.deepEqual(run(s.pair,openingOptions(s.original)),run(s.pair))
 }
 const edited=structuredClone(pair); edited[0].heroes.reverse()
 assert.deepEqual(run(edited,openingOptions(original)),run(edited))
 assert.deepEqual(run(pair,{luciusBaseRecipientScopes:[{side:0,slot:3},null]}),run(pair))
 for(const m of [{...model,cap:9},{...model,buffs:0}])
  assert.deepEqual(run(pair,openingOptions(original),m),run(pair,{},m))
 assert.deepEqual(simulate4WithEngine(...pair,model,1,{...opts,...openingOptions(original),engineVersion:'v4'}),simulate4(...pair,model,1,opts))
 const async=await simulate4AsyncWithEngine(...pair,model,1,{...opts,...openingOptions(original)},{pause:async()=>{}})
 assert.deepEqual(full,async)
})
