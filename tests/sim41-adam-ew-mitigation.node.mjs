import test from 'node:test'
import assert from 'node:assert/strict'
import {make,carry,identity,scalar,speed,float} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {builtinModel4,simulate4} from '../src/sim4.js'
import {lineUp41} from '../src/sim41-lucius-aid-shield-window.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {adamEwMitigationScopes,adamEwMitigationGrant,adamEwMitigationReport,adamEwMitigationNotes} from '../src/sim41-adam-ew-mitigation.js'
import {heroSkills} from '../src/dict/heroskills.js'
import {takenModifier} from '../src/buffmodel.js'
import {progressEngineHtml} from '../src/simulator-progress.js'
import {adamEwGrantCeiling,validAdamEwMitigationReceipt,adamEwDisplayRows,bindAdamEwPresentation,adamEwPresentationBatch} from '../src/sim41-adam-ew-mitigation.js'
import {simulationRulePresentation,renderSimulatorEngineResult} from '../src/simulator-rule-notes.js'
import {simulationScheduleStatus,simulationOmissionDetails} from '../src/sim41-basic-star-output.js'
import {simulatorResultHtml} from '../src/simulator-result.js'
import {skillName} from '../src/dict/skillnames.js'


function fixture(side,ew,lv,{rank=26,mode=8,twin=lv,extra=[],plain=false}={}){
 const own=[50013,50015,50022,50017,50016],opp=[50006,50007,50008,50009,50010]
 const bytes=make({j:side*5+2,heroId:50022,unitIds:side?[...opp,...own]:[...own,...opp],mode,rank,
  opening:identity(ew,0,0),hpOffset:10000000,fields:scalar(2,150),
  carries:[...carry(502255,lv,2),...(twin===null?[]:carry(502265,twin,3)),...extra],effect:speed(float(2,0),75750)})
 const original=read(bytes,{openingWire:!plain}),p=original.sides.map((_,k)=>toPlayer(original,k))
 return {p,original,bytes}
}
const m={...builtinModel4,buffs:1,shields:0,defScale:0,scale:0,spread:0,seed:1397,cap:18.3}
const opts=f=>({trace:true,engineVersion:'v4.1',openedReports:[f.original,f.original]})
const receipts=o=>o.engineExperiment.applied.filter(x=>x.kind.startsWith('adam-ew-mitigation-'))
const run=(f,o=opts(f),model=m)=>simulate4WithEngine(...f.p,model,1,o)
const old=(f,o=opts(f),model=m)=>run(f,{...o,adamEwMitigationReports:[null,null]},model)
const plan=f=>{const compiled=f.p.map(lineUp41);const scopes=adamEwMitigationScopes(f.p,[f.original,f.original],compiled);return{compiled,scopes}}
const maker=(f,side=0)=>{const {compiled,scopes}=plan(f),c=compiled[side][2],s=c.skills.find(s=>s.id===502255);return{scope:scopes[side],caster:c,cast:s,marker:s.buffs[0],target:compiled[side][0],team:compiled[side]}}
const grant=(x,live=new Map(),at=9090)=>adamEwMitigationGrant(x.scope,0,x.caster,x.cast,x.marker,x.target,0,live,at)

test('WL497 exact legal matrix: only 66 of 105 EW/level pairs per side can correct an actual retained grant',()=>{
 let positives=0,negatives=0
 for(let ew=10;ew<=30;ew++)for(const lv of [26,33,36,37,40])for(const side of [0,1]){
  const f=fixture(side,ew,lv),out=run(f),stock=old(f),allowed=lv<=30+Math.floor(ew/3),r=receipts(out)
  if(!allowed){negatives++;assert.deepEqual(out,stock,`${side}/${ew}/${lv}`);continue}
  positives++
  if(lv===37){
   // The fitted stock is already the level-37 nominal window (9220 ms) and amount (13.7%), so
   // there is nothing to correct and the module abstains.
   assert.deepEqual(r,[],`${side}/${ew}/${lv}`);assert.deepEqual(out,stock,`${side}/${ew}/${lv}`);continue
  }
  const a=r.find(x=>x.kind==='adam-ew-mitigation-amount'),w=r.find(x=>x.kind==='adam-ew-mitigation-window')
  assert.ok(w?.grants>0,`${side}/${ew}/${lv}`);assert.equal(w.nominalMs,7000+60*lv);assert.equal(w.stockMs,9220)
  assert.equal(a.grants,w.grants);assert.equal(a.stockBps,1370);assert.equal(a.nominalBps,1000+10*lv)
  assert.deepEqual(out.engineExperiment.applied.filter(x=>x.kind==='adam-team-defense-window'),stock.engineExperiment.applied.filter(x=>x.kind==='adam-team-defense-window'))
  assert.deepEqual(out.trace,stock.trace,'fixture has no damage; the native declarations and draws must stay unchanged')
  assert.equal(out.engineRules.adamExcludedRecipients,stock.engineRules.adamExcludedRecipients)
 }
 assert.deepEqual([positives,negatives],[132,78])
})

test('WL497 actual grant objects keep stock map, expiry/order, existing reader, and same-owner refresh',()=>{
 for(const [ew,lv] of [[10,26],[10,33],[18,36],[21,37],[30,40]]){
  const x=maker(fixture(0,ew,lv)),live=new Map(),g=grant(x,live)
  if(lv===37){assert.equal(x.scope,null);assert.equal(g,null);assert.equal(x.marker.every,9220);continue}
  assert.ok(g);assert.equal(g.entry.effects.get(76050),(1000+10*lv)/10000)
  assert.equal(g.entry.until,9090+7000+60*lv);assert.equal(g.entry.primaryStockOrderUntil,9090+9220)
  assert.equal(g.amount,true);assert.equal(g.window,true);assert.equal(x.marker.effects.get(76050),.137);assert.equal(x.marker.every,9220)
  assert.notEqual(g.entry.effects,x.marker.effects);assert.notEqual(takenModifier(g.entry.effects),takenModifier(x.marker.effects))
  live.set(502225,g.entry);const refreshed=grant(x,live,18180)
  assert.ok(refreshed);assert.equal(refreshed.entry.until,18180+7000+60*lv)
  assert.equal(g.entry.until,9090+7000+60*lv,'no mutation of earlier grant')
 }
})

test('WL497 independent amount and expiry source fields; unknown overlap falls back to native assignment',()=>{
 const rows=heroSkills[50022].skills,passive=rows.find(x=>x.id===502265),cast=rows.find(x=>x.id===502255)
 const amt=passive.pp[0][1],win=cast.dp[0][0]
 try{
  for(const [a,w] of [[true,false],[false,true],[false,false]]){
   passive.pp[0][1]=a?amt:.2;cast.dp[0][0]=w?win:8
   const x=maker(fixture(0,10,26)),g=grant(x)
   if(!a&&!w){assert.equal(g,null);continue}
   assert.deepEqual([g.amount,g.window],[a,w]);assert.equal(g.entry.effects.get(76050),a?.126:.137)
   assert.equal(g.entry.until,9090+(w?8560:9220));assert.equal(g.entry.primaryStockOrderUntil,w?9090+9220:undefined)
  }
 }finally{passive.pp[0][1]=amt;cast.dp[0][0]=win}
 const f=fixture(0,10,26),x=maker(f)
 for(const live of [new Map([[502225,{until:999999,effects:new Map([[76050,.137]])}]]),new Map([[1,{until:999999,effects:new Map([[76050,.05]])}]])])assert.equal(grant(x,live),null)
 assert.equal(grant({...x,target:x.team[3]}),null)
 assert.equal(grant({...x,marker:{...x.marker}}),null)
 const {compiled}=plan(f)
 compiled[0][1].skills.push({...x.cast,buffs:[{...x.marker,id:999}]})
 assert.equal(adamEwMitigationScopes(f.p,[f.original,f.original],compiled)[0],null)
})

test('WL497 strict source, rank, carry, and no-buff negatives preserve complete current Alpha result',()=>{
 for(const f of [fixture(0,9,26),fixture(0,31,26),fixture(0,10,30),fixture(0,30,38),fixture(0,10,26,{rank:25}),fixture(0,10,26,{twin:null}),fixture(0,10,26,{twin:25}),fixture(0,10,26,{extra:carry(502215,26,2)}),fixture(0,10,26,{mode:24})]){
  assert.deepEqual(run(f),old(f));assert.equal(receipts(run(f)).length,0)
 }
 for(const mutate of [p=>p[0].heroes.reverse(),p=>p[0].heroes[0].hp++,p=>p[0].heroes[2].star='26',p=>p[0].heroes[2].weapon=20,p=>p[0].heroes[2].skills[0].slot=1,p=>p[0].heroes[0].summonId=9]){
  const f=fixture(0,10,26);mutate(f.p);assert.deepEqual(run(f),old(f));assert.equal(receipts(run(f)).length,0)
 }
 const f=fixture(0,10,26),o=opts(f)
 assert.deepEqual(run(f,{...o,openedReports:undefined}),old(f,{...o,openedReports:undefined}))
 assert.deepEqual(run(f,o,{...m,buffs:0}),old(f,o,{...m,buffs:0}))
 assert.deepEqual(simulate4WithEngine(...f.p,m,1,{...o,engineVersion:'v4'}),simulate4(...f.p,m,1,{...o,engineVersion:'v4'}))
})

test('WL497 ordinary UI-shaped cached view, independent selection and prepared copies; batch and localization',async()=>{
 const f=fixture(0,10,26,{plain:true}),selected=structuredClone(f.p),prepared=structuredClone(f.p)
 const proof=adamEwMitigationReport(prepared[0],f.original,f.bytes,selected[0]);assert.ok(proof)
 const o={trace:true,engineVersion:'v4.1',openedReports:[f.original,f.original],adamEwMitigationReports:[proof,null]}
 const out=simulate4WithEngine(...prepared,m,3,o);assert.ok(receipts(out).every(r=>r.grants>0));assert.equal(receipts(out).length,2)
 assert.deepEqual(await simulate4AsyncWithEngine(...prepared,m,3,o),out)
 for(const locale of ['en','zh','de']){
  const text=adamEwMitigationNotes(receipts(out),locale);assert.equal(text.length,2);assert.ok(text.every(x=>x.startsWith('A ')))
  assert.ok(progressEngineHtml(locale).includes('data-progress-adam-ew-mitigation'))
 }
 selected[0].heroes[1].hp++
 assert.equal(receipts(simulate4WithEngine(...prepared,m,1,o)).length,0)
})

test('WL497 ordinary simulation consumes the adjusted existing marker on front Missile damage only',()=>{
 const f=fixture(0,10,26),enemy=f.p[1].heroes[0]
 // The opposing simulated player can be a selected custom lineup. All five
 // original allied actors, including Adam and the retained recipients, stay unchanged.
 enemy.effects=[{effectId:50015,value:1000}]
 enemy.skills=[{skillId:500645,skillLv:30,slot:1}]
 const model={...m,cap:25},o={...opts(f),taken:true},x=run(f,o,model),y=old(f,o,model)
 assert.ok(receipts(x).every(r=>r.grants>0))
 let changed=0,unchangedBefore=0,unchangedOther=0
 assert.equal(x.trace.length,y.trace.length)
 for(let i=0;i<x.trace.length;i++){
  const a=x.trace[i],b=y.trace[i]
  assert.deepEqual([a.t,a.side,a.slot,a.heroId,a.skillId],[b.t,b.side,b.slot,b.heroId,b.skillId])
  assert.deepEqual(a.hits.map(h=>[h.slot,h.crit]),b.hits.map(h=>[h.slot,h.crit]))
  for(let j=0;j<a.hits.length;j++){
   const h=a.hits[j],stock=b.hits[j]
   if(a.t<9090){assert.equal(h.damage,stock.damage);unchangedBefore++}
   else if(h.slot>2){assert.equal(h.damage,stock.damage);unchangedOther++}
   else if(h.damage!==stock.damage){assert.ok(h.damage>stock.damage);changed++}
  }
 }
 assert.ok(changed>0&&unchangedBefore>0&&unchangedOther>0)
})


test('WL497 a shared marker object in another scheduled cast is still a competing writer',()=>{
 for(const distinctCaster of [true,false]){
  const f=fixture(0,10,26),{compiled,scopes}=plan(f)
  assert.ok(scopes[0])
  const owner=compiled[0][2],cast=owner.skills.find(s=>s.id===502255),marker=cast.buffs[0]
  const second=distinctCaster?compiled[0][1]:owner
  const another={...cast,id:distinctCaster?501505:502245,buffs:[marker]}
  second.skills.push(another)
  assert.equal(another.buffs[0],marker,'separate scheduled action has the same marker object')
  assert.equal(adamEwMitigationScopes(f.p,[f.original,f.original],compiled)[0],null)
 }
})

const amountKind='adam-ew-mitigation-amount',windowKind='adam-ew-mitigation-window',locales=['zh','en','de']
const snapshot=(sim,schedule=[])=>({wins:sim.wins,seconds:sim.seconds,modelId:'fixture',seed:1397,statsHtml:'',schedule,engineEffective:sim.engineExperiment?.effective??'v4',engineApplied:sim.engineExperiment?.applied??[]})
const binding=sim=>{const last=snapshot(sim);assert.ok(bindAdamEwPresentation(last,sim));assert.ok(adamEwPresentationBatch(last));return last}
const stub=()=>{
 const ul=[{innerHTML:''},{innerHTML:''}],other={},group={querySelectorAll:()=>ul},scope={},warn={},assumption={},title={}
 const note={querySelector:k=>({'[data-sim-rule-groups]':group,'[data-sim-rules-other]':other,'[data-sim-rules-scope]':scope,'[data-sim-rules-empty]':warn,'[data-sim-rule-assumption]':assumption})[k]}
 const root={querySelector:k=>({'[data-sim-engine-result]':{querySelector:()=>title},'[data-sim-experimental-notes]':note})[k]}
 return {root,ul,other,group,scope,warn,assumption,title,note}
}
const onlyAdam=(last,rows,fn)=>{
 const source=last.engineApplied,saved=[...source]
 try{source.splice(0,source.length,...rows);return fn()}finally{source.splice(0,source.length,...saved)}
}
test('WL521 actual completed batch ceiling, 9089ms/9090ms boundary and canceled async result',async()=>{
 assert.equal(adamEwGrantCeiling(9089,[1,0,0],1),0)
 assert.equal(adamEwGrantCeiling(9090,[0,1,0],1),2)
 assert.equal(adamEwGrantCeiling(18180,[1,1,1],3),12)
 for(const [cap,wins,runs] of [[Infinity,[1,0,0],1],[NaN,[1,0,0],1],[0,[1,0,0],1],[9090,[1,0,0],500],[9090,[1,-1,1],1],[9090,[1,.5,0],1.5],[9090,[0,0,0],0],[9090,[Number.MAX_SAFE_INTEGER,1,0],Number.MAX_SAFE_INTEGER],[Number.MAX_VALUE,[1,0,0],1]])assert.equal(adamEwGrantCeiling(cap,wins,runs),null)
 for(const side of [0,1]){
  const f=fixture(side,10,26),p=f.p,o=opts(f)
  for(const [cap,want] of [[9.089,0],[9.09,2]]){
   const model={...m,cap},r=simulate4WithEngine(...p,model,1,o),rr=receipts(r)
   assert.equal(rr.length,want);assert.deepEqual(await simulate4AsyncWithEngine(...p,model,1,o,{pause:async()=>{}}),r)
   for(const row of rr)assert.ok(validAdamEwMitigationReceipt(row)&&row.grants<=adamEwGrantCeiling(cap*1000,r.wins,r.runs))
   if(want){const last=binding(r);assert.equal(adamEwPresentationBatch(last).capMs,9090);assert.equal(adamEwPresentationBatch(last).completed,1)}
  }
  const canceled=await simulate4AsyncWithEngine(...p,m,2,o,{pause:async()=>{},isCurrent:()=>false})
  assert.equal(canceled,null);assert.equal(bindAdamEwPresentation({},canceled),false)
 }
})
for(const side of [0,1])for(const [ew,lv] of [[10,26],[10,33],[20,36],[21,37],[30,40]])test(`WL521 exact stage ${ew}/${lv}, side ${side}: actual count-bound receipt and localized unchanged schedule`,async()=>{
 const f=fixture(side,ew,lv,{extra:[...carry(502245,lv,1),...carry(502235,1,4)]})
 const o=opts(f),p=f.p,runModel={...m,cap:18.18},sim=simulate4WithEngine(...p,runModel,3,o),stock=simulate4WithEngine(...p,runModel,3,{...o,adamEwMitigationReports:[null,null]})
 assert.deepEqual(await simulate4AsyncWithEngine(...p,runModel,3,o,{pause:async()=>{}}),sim)
 const v4=simulate4WithEngine(...p,runModel,3,{...o,engineVersion:'v4'});assert.deepEqual(v4,simulate4(...p,runModel,3,{...o,engineVersion:'v4'}))
 const rr=receipts(sim);assert.equal(rr.length,lv===37?0:2)
 const last=snapshot(sim,simulationScheduleStatus(p,sim.engineExperiment))
 if(lv===37){
  // Nothing to correct at level 37: no receipt, no presentation, and the schedule is the stock one.
  assert.equal(bindAdamEwPresentation(last,sim),false)
  assert.deepEqual(simulationScheduleStatus(p,sim.engineExperiment),simulationScheduleStatus(p,stock.engineExperiment))
  assert.deepEqual(sim.trace,stock.trace)
  return
 }
 assert.ok(bindAdamEwPresentation(last,sim))
 const batch=adamEwPresentationBatch(last);assert.equal(batch.capMs,18180);assert.equal(batch.completed,3);assert.equal(batch.limit,12)
 for(const r of rr){
  assert.ok(validAdamEwMitigationReceipt(r,batch)&&r.grants>0&&r.grants<=12);assert.equal(r.side,side);assert.equal(r.slot,3);assert.equal(r.weaponLevel,ew);assert.equal(r.skillLevel,lv)
  assert.equal('stockBps' in r,r.kind===amountKind);assert.equal('stockMs' in r,r.kind===windowKind)
 }
 const a=last.schedule,b=simulationScheduleStatus(p,stock.engineExperiment)
 assert.deepEqual(a,b);assert.deepEqual(a[side][2].omitted,[502235]);assert.ok(!simulationOmissionDetails(a)[side].some(r=>r.unit.id===50022&&r.omitted.length))
 const dom=stub();let first
 for(const lang of ['zh','en','de','zh']){
  const view=onlyAdam(last,rr,()=>simulationRulePresentation(last,lang)),notes=view.sides[side];assert.equal(notes.length,rr.length);assert.equal(view.sides[1-side].length,0);assert.equal(view.hasUnlisted,false)
  const terms={en:[`EW Lv. ${ew}`,`skill Lv. ${lv}`,'lineup slot 3','not battle-report-verified','front-row Missile allies','enemy lineup may differ','Lv. 37 needs no correction','No new cast'],zh:[`专武 ${ew} 级`,`技能 ${lv} 级`,'阵容位置 3','非实战战报验证','前排常规导弹友军','对方阵容可不同','37级无需调整','不新增施放'],de:[`Spezialwaffe Stufe ${ew}`,`Fertigkeitsstufe ${lv}`,'Aufstellungsplatz 3','nicht durch Kampfberichte bestätigt','Raketenverbündete in der ersten Reihe','gegnerische Aufstellung darf abweichen','Stufe 37 braucht keine Korrektur','Kein neuer Einsatz']}[lang]
  for(const text of notes){assert.ok(text.includes(skillName(502255,lang)));assert.ok(text.includes(skillName(502265,lang)));for(const term of terms)assert.ok(text.includes(term),lang+' '+term)}
  onlyAdam(last,rr,()=>renderSimulatorEngineResult(dom.root,last,lang));assert.equal(dom.note.hidden,false);assert.equal(dom.warn.hidden,true)
  const rendered=dom.ul[side].innerHTML;assert.ok(rendered.includes(skillName(502255,lang)));assert.equal(dom.ul[1-side].innerHTML,'')
  if(!first){first=rendered}else if(lang==='zh')assert.equal(first,rendered)
  assert.equal(simulatorResultHtml(last,lang),simulatorResultHtml({...last,schedule:b},lang))
  assert.doesNotMatch(simulatorResultHtml(last,lang),/data-skill="502235"|data-skill="502255"|data-skill="502265"/)
 }
 const hidden=snapshot(v4,simulationScheduleStatus(p,v4.engineExperiment));renderSimulatorEngineResult(dom.root,hidden,'en');assert.equal(dom.note.hidden,true);assert.equal(dom.title.textContent,'V4')
 assert.equal(adamEwPresentationBatch(last),batch);assert.equal(last.engineApplied,sim.engineExperiment.applied)
})
test('WL521 current result custody, reciprocal sides, invalid/cross-kind/stale/copied rows and branch-exclusive metadata',()=>{
 const a=fixture(0,10,26),b=fixture(1,30,40),p=[a.p[0],b.p[1]]
 const sim=simulate4WithEngine(...p,m,2,{trace:true,engineVersion:'v4.1',openedReports:[a.original,b.original]})
 const rr=receipts(sim);assert.equal(rr.length,4)
 const left=rr.filter(r=>r.side===0),right=rr.filter(r=>r.side===1),A=left.find(r=>r.kind===amountKind),W=left.find(r=>r.kind===windowKind)
 assert.ok(A&&W)
 const last=binding(sim),batch=adamEwPresentationBatch(last),stale=receipts(run(a))[0]
 assert.ok(validAdamEwMitigationReceipt(stale));assert.equal(validAdamEwMitigationReceipt(stale,batch),false)
 for(const lang of locales){
  const view=rows=>onlyAdam(last,rows,()=>simulationRulePresentation(last,lang))
  const expect=(rows,counts,unlisted)=>{const v=view(rows);assert.deepEqual(v.sides.map(x=>x.length),counts);assert.equal(v.hasUnlisted,unlisted)}
  expect(rr,[2,2],false);expect([W,A,...right],[2,2],false);expect([A],[1,0],false);expect([W],[1,0],false)
  expect([A,A,W,...right],[0,2],true);expect([A,W,W,...right],[0,2],true)
  expect([A,W,stale,...right],[2,2],true)
  for(const patch of [{heroId:50006},{skillId:502245},{effectId:999},{markerId:502272},{statId:75251},{side:2},{side:'0'},{slot:0},{slot:6},{weaponLevel:9},{weaponLevel:31},{skillLevel:99},{grants:Number.MAX_SAFE_INTEGER},{grants:0},{grants:2.5},{stockBps:0},{nominalBps:1370},{nominalBps:1234},{stockMs:27604},{nominalMs:8560},{reportVerified:true},{sourceVersion:'unknown'},{evidence:'report-verified'},{kind:windowKind}]){
   const bad={...A,...patch};assert.equal(validAdamEwMitigationReceipt(bad),false)
   expect([bad,W,...right],[1,2],true)
  }
  expect([{...W,stockBps:1370,nominalBps:1260},A,...right],[1,2],true)
  expect([{...A},W,...right],[1,2],true)
  const mutated=A.grants;A.grants=Number.MAX_SAFE_INTEGER
  try{assert.equal(validAdamEwMitigationReceipt(A),false);expect([A,W,...right],[1,2],true)}finally{A.grants=mutated}
  expect([A,W,...right],[2,2],false)
  assert.deepEqual(adamEwDisplayRows([A,stale]),[])
  const copied={...last},v=onlyAdam(last,rr,()=>simulationRulePresentation(copied,lang))
  assert.deepEqual(v.sides,[[],[]]);assert.equal(v.hasUnlisted,true);assert.equal(bindAdamEwPresentation(copied,structuredClone(sim)),false)
 }
 const unrelated=binding(run(a));assert.notEqual(adamEwPresentationBatch(unrelated),batch)
 const wrongRows=last.engineApplied;last.engineApplied=[...wrongRows];assert.equal(adamEwPresentationBatch(last),null);last.engineApplied=wrongRows
 const wrongWins=last.wins;last.wins=[...wrongWins];assert.equal(adamEwPresentationBatch(last),null);last.wins=wrongWins;assert.equal(adamEwPresentationBatch(last),batch)
})
