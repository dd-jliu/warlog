import test from 'node:test'
import assert from 'node:assert/strict'
import {skillModel} from '../src/dict/skillmodel.js'
import {marshallLowNotes} from '../src/sim41-marshall-low-output.js'
import {v41BrowserMarshallLowReport,marshallLowSourceInput} from '../src/sim41-browser-opening.js'
import {simulationScheduleStatus} from '../src/sim41-basic-star-output.js'
import {skillName} from '../src/dict/skillnames.js'
import {make,carry,speed,float,scalar,identity} from '../scripts/fixtures/gold17-support-opening.mjs';import {read} from '../src/read.js';import {toPlayer,restoreSimulationInputs} from '../src/players.js';import {builtinModel4,lineUp4} from '../src/sim4.js';import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js';import {simulate4 as native} from '../src/sim41-core.js';import {isMarshallLowCarry,openedMarshallLow,safeMarshallLowBattle,applyMarshallLow} from '../src/sim41-marshall-low-command.js';
const ids=[50006,50009,50022,50021,50014,50010,50016,50017,50014,50012],zero=speed(float(2,0),75750);
function fx(star=0,side=0,cfg={},extra=[]){const id=500810+star,j=5*side+2,bytes=Uint8Array.from([...make({heroId:50008,j,unitIds:ids,rank:1+5*star,carries:carry(id,1,2),effect:zero,fields:scalar(2,150),...cfg}),...extra]);const r=read(bytes,{openingWire:true}),pair=r.sides.map((_,k)=>toPlayer(r,k));return {id,j,side,star,bytes,r,pair,caster:pair[side].heroes[j%5]}}
const m={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,cap:25,seed:19};
const opt={trace:true,support:true}, engine=(x,ver='v4.1',r=x.r,model=m)=>simulate4WithEngine(...x.pair,model,1,{...opt,engineVersion:ver,marshallLowReports:[r,r]});

const casts=(out,id,side)=>out.trace.filter(e=>e.side===side&&e.skillId===id)
const receipts=out=>out.engineExperiment.applied.filter(e=>e.kind==='marshall-low-team-command')
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b)
test('two exact lawful variants add independent, non-damaging Alpha casts; sync, async, UI and default agree',async()=>{
 for(const star of [0,1])for(const side of [0,1])for(const offset of [0,4]){
  const id=500810+star,x=fx(star,side,{rank:star*5+1+offset,carries:[...carry(500800+star,1,1),...carry(id,1)],fields:scalar(2,5)})
  const out=engine(x),a=receipts(out);assert.equal(a.length,1);const row=a[0]
  assert.deepEqual([row.skillId,row.skillLv,row.side,row.slot,row.markerId,row.windowMs,row.clockMs,row.attackBps,row.reportVerified],[id,1,side,3,id,6000+1000*star,12000,615,false])
  assert.deepEqual(casts(out,id,side).map(e=>[e.t,e.hits]),[[12000,[]],[24000,[]]])
  assert.deepEqual(casts(engine(x,'v4'),id,side),[])
  const options={...opt,marshallLowReports:[x.r,x.r]}
  assert.deepEqual(engine(x,'v4'),simulate4WithEngine(...x.pair,m,1,options))
  assert.deepEqual(out,await simulate4AsyncWithEngine(...x.pair,m,1,{...options,engineVersion:'v4.1'}))
  assert.ok(v41BrowserMarshallLowReport(x.pair[side],read(x.bytes),x.bytes))
  assert.equal(v41BrowserMarshallLowReport(x.pair[side],read(x.bytes)),null)
  const entry=simulationScheduleStatus(x.pair,out.engineExperiment)[side][2];assert.ok(entry.scheduled&&!entry.omitted.includes(id))
  for(const [lang,re]of [['en',/6\.15% attack/],['zh',/6\.15% 攻击/],['de',/6,15\s*% Angriff/]])assert.match(marshallLowNotes(a,lang,skillName)[0],re)
 }
})
const state={dealt:1,taken:1,staticDealt:1,countered:0}
const hit=(id,at,slot=1)=>({id,at,every:Infinity,ratio:1,enemyCount:1,slots:{[slot]:1},gorilla:0,rule:null,state,shield:null,buffs:[]})
function battle(star,side,depleted,killed,seed){
 const x=fx(star,side),base=x.pair.map(lineUp4), caster=base[side][2]
 assert.ok(safeMarshallLowBattle(x.pair,base,[[],[]]));const p=applyMarshallLow(x.pair[side],x.r,caster,true)
 assert.ok(p);assert.equal(applyMarshallLow(x.pair[side],x.r,p.unit,true),null)
 const grant=p.unit.skills.find(s=>s.id===x.id);assert.deepEqual([...grant.buffs[0].effects],[[75151,.0615]])
 const times=[11997,12001,17999+star*1000,18000+star*1000,24001]
 for(const k of [0,1])for(let i=0;i<5;i++){const u=base[k][i];u.hp=1e9;u.attack=10000;u.critRate=0;u.skills=times.map((at,n)=>hit(990000+i*10+n,at))}
 if(depleted||killed){const corpse=killed?2:1;base[side][corpse].hp=4000;base[1-side][0].skills.push(hit(991234,11998,corpse+1))}
 const act=on=>native(...x.pair,{...m,seed},1,{...opt,demoLineups:base.map(ts=>ts.map(u=>u===caster&&on?{...u,skills:[...u.skills,grant]}:u))})
 const before=act(false),after=act(true);if(killed){assert.deepEqual(casts(after,x.id,side),[]);assert.deepEqual(after.trace,before.trace);return}
 assert.deepEqual(casts(after,x.id,side).map(e=>e.t),[12000,24000])
 const seq=o=>o.trace.filter(e=>e.hits.length).map(e=>[e.side,e.slot,e.t,e.hits[0].damage,e.hits[0].hpAfter]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2])
 const a=seq(before),b=seq(after);assert.equal(b.length,a.length);const slots=new Set()
 for(let n=0;n<a.length;n++){const [s,slot,t,d]=b[n];assert.deepEqual(a[n].slice(0,3),b[n].slice(0,3));const active=s===side&&[times[1],times[2],times[4]].includes(t)
  if(active)slots.add(slot);close(d,active?10000*1.0615**.653:a[n][3]);if(s===1-side&&t===11998)assert.equal(b[n][4],0)}
 assert.deepEqual([...slots].sort(),depleted?[1,3,4,5]:[1,2,3,4,5])
}
test('all live friendly recipients including caster; ordinary payout changes, expiry is exclusive, fallen slots never replaced',()=>{
 for(const s of [0,1])for(const side of [0,1])for(const seed of [1,19,23])for(const [d,k]of [[false,false],[true,false],[false,true]])battle(s,side,d,k,seed)
})
test('unproven carrying, level, mode, timing, support topology and changed inputs abstain without changing trace',()=>{
 for(const star of [0,1]){
  const id=500810+star,r=1+star*5
  for(const cfg of [{rank:r-1},{rank:r+5},{mode:24},{version:7},{opening:[]},{opening:identity(10,0,0)},{opening:identity(0,1,0)},{opening:identity(0,0,1)},
   {fields:[]},{fields:scalar(2,4)},{fields:[...scalar(2,6),...scalar(2,6)]},{fields:[...scalar(2,150),...scalar(18,0)]},
   {carries:carry(id,2)},{carries:carry(id,1,1)},{carries:[...carry(id,1),...carry(id,1)]},{carries:[...carry(id,1),...carry(500820+star,1,3)]},{carries:[...carry(id,1),...carry(500801-star,1,1)]},
   {effect:[]},{effect:speed([],75750)},{effect:[...zero,...zero]},{effect:speed(float(2,.1),75750)},{effect:speed(float(2,0),75650)}]){
   const x=fx(star,0,cfg);assert.equal(openedMarshallLow(x.pair[0],x.r),null,JSON.stringify(cfg));assert.deepEqual(engine(x),engine(x,'v4.1',null))
  }
  for(const change of [x=>x.pair[0].heroes.reverse(),x=>x.caster.hp++,x=>x.pair[0].heroes[0].gear.push({equipId:1}),x=>x.caster.level++,x=>x.caster.effects[0].value=.2,
    x=>x.pair[1].heroes.pop(),x=>x.pair[1].heroes[1].id=x.pair[1].heroes[0].id,x=>{x.pair[1].droneUnit={id:1000,skills:[]}},
    x=>{x.pair[1].gorilla={id:1000000,hp:10000,effects:[]}},x=>{x.pair[1].heroes[2]=structuredClone(x.caster)}]){
   const x=fx(star);change(x);assert.deepEqual(engine(x),engine(x,'v4.1',null))
  }
  const x=fx(star);assert.equal(openedMarshallLow(x.pair[0],{...x.r}),null);assert.deepEqual(receipts(engine(x,'v4.1',x.r,{...m,buffs:0})),[])
  // Removing the extra unit from mutable projections cannot erase its immutable original event.
  const body=[...scalar(1,1000),...scalar(3,11),...scalar(16,2)],y=fx(star,0,{},[66,body.length,...body])
  y.r.units=y.r.units.filter(u=>u.unitType===1);for(const s of [...y.r.sides,...y.pair]){s.droneUnit=null;s.gorilla=null;s.drone=0;s.ape=0}
  assert.equal(openedMarshallLow(y.pair[0],y.r),null)
 }
})
test('a compiled attack or speed writer on either team vetoes the entire proposal; overlapping modifiers are not silently replaced',()=>{
 for(const effectId of [75151,75750])for(const casterSide of [0,1])for(const writerSide of [0,1]){
  const x=fx(0,casterSide),writer=x.pair[writerSide].heroes[0]
  writer.id=50010;writer.skills=[{skillId:501015,skillLv:30,slot:2}]
  // Altering the original caster-side roster itself would independently invalidate provenance.
  const model=skillModel[501015],saved=model.buffs
  try {model.buffs={...saved,900001:{effects:{[effectId]:{value:.25}},on:{self:1},durationMs:14000,perCast:1,n:1,allySlots:{1:1},enemySlots:{}}}
   const teams=x.pair.map(lineUp4);assert.ok(teams[writerSide][0].skills.some(s=>s.buffs.some(b=>b.effects.has(effectId))))
   assert.equal(safeMarshallLowBattle(x.pair,teams,[[],[]]),false);assert.deepEqual(engine(x),engine(x,'v4.1',null))
  }finally{model.buffs=saved}
 }
})

test('a live 25% attack grant is not replaced by 6.15%; stacking is not inferred',()=>{
 const x=fx(),lines=x.pair.map(lineUp4),u=lines[0][2],candidate=applyMarshallLow(x.pair[0],x.r,u,true).unit.skills.find(s=>s.id===x.id)
 for(const row of lines)for(const h of row){h.hp=1e8;h.critRate=0;h.attack=10000;h.skills=[]}
 lines[0][0].skills=[hit(991777,12001)]
 lines[0][3].skills=[{...candidate,id:995001,at:11000,every:Infinity,buffs:[{...candidate.buffs[0],id:995001,every:14000,effects:new Map([[75151,.25]])}]}]
 const safe=safeMarshallLowBattle(x.pair,lines,[[],[]]);assert.equal(safe,false)
 const damage=enabled=>native(...x.pair,m,1,{...opt,demoLineups:lines.map(team=>team.map(h=>h===u&&enabled?{...h,skills:[candidate]}:h))}).trace.find(e=>e.skillId===991777).hits[0].damage
 close(damage(safe),10000*1.25**.653);close(damage(true),10000*1.0615**.653)
})

test('different-report opponents require their own intact ten-regular wire proof, not a held historical peer or edited copy',()=>{
 const x=fx(0),y=fx(1,0)
 const external=b=>{const bytes=b.slice();bytes[1]^=1;return read(bytes,{openingWire:true})}
 const second=external(y.bytes);assert.notEqual(second.id,x.r.id);x.pair[1]=toPlayer(second,1)
 const run=peer=>simulate4WithEngine(...x.pair,m,1,{...opt,engineVersion:'v4.1',marshallLowReports:[x.r,peer]}).trace.filter(e=>e.side===0&&e.skillId===x.id).map(e=>e.t)
 assert.deepEqual(run(second),[12000,24000]);assert.deepEqual(run(null),[]);assert.deepEqual(run({...second}),[])
 const body=[...scalar(1,1000),...scalar(3,11),...scalar(16,2)]
 const sup=external(Uint8Array.from([...y.bytes,66,body.length,...body]));x.pair[1]=toPlayer(sup,1)
 sup.units=sup.units.filter(u=>u.unitType===1)
 for(const s of [...sup.sides,x.pair[1]]){s.droneUnit=null;s.gorilla=null;s.drone=0;s.ape=0}
 assert.deepEqual(run(sup),[])
})


test('different-report ordinary type alone cannot launder a summoned actor or inconsistent selected slot',()=>{
 const x=fx(0)
 const external=(field,j=7)=>{
   const bytes=make({j,heroId:50019,unitIds:ids,rank:3,opening:[...scalar(18,0),...scalar(25,0),...field],effect:[],carries:[],fields:scalar(2,150)})
   bytes[1]^=1;return read(bytes,{openingWire:true})
 }
 function check(r,mutate,accept){
   assert.notEqual(x.r.id,r.id);const other=toPlayer(r,1);if(mutate)mutate(other,r)
   x.pair[1]=other
   const cfg={...opt,engineVersion:'v4.1'}
   const result=simulate4WithEngine(...x.pair,m,1,{...cfg,marshallLowReports:[x.r,r]})
   if(accept)assert.deepEqual(casts(result,x.id,0).map(e=>e.t),[12000,24000])
   else assert.deepEqual(result,simulate4WithEngine(...x.pair,m,1,cfg))
 }
 for(const v of [[],scalar(20,0)])check(external(v),null,true)
 for(const v of [scalar(20,20),[...scalar(20,0),...scalar(20,0)],float(20,0),scalar(20,2147483648)]){
  check(external(v),null,false)
  check(external(v),(_,r)=>{r.units[7].summonId=0},false)
  // Even the other source battle's unselected half must satisfy the ten-originals gate.
  check(external(v,2),null,false)
 }
 for(const mutate of [(p)=>{p.heroes[2].summonId=20},(p)=>{p.heroes[2].unitIndex=9},(p)=>{p.heroes[2].unitType=2},
   (_,r)=>{r.sides[1].heroes[2].unitIndex=9},(_,r)=>{r.sides[1].heroes[2].summonId=20},(_,r)=>{r.units[7].index=9},
   (_,r)=>{r.units[7].heroId=50018},(_,r)=>{r.units[7].summonId=20}])check(external(scalar(20,0)),mutate,false)
})

test('ordinary-only Command Strategy: bound Duel players cannot borrow same-ID ordinary source on either side',()=>{
 for(const star of [0,1])for(const side of [0,1]){
  const a=fx(star,side),b=fx(star,side,{mode:24}),peer=1-side
  const run=(pair,src,ver='v4.1')=>simulate4WithEngine(...pair,m,1,{...opt,engineVersion:ver,marshallLowReports:src})
  const list=(owner,other)=>side===0?[owner,other]:[other,owner],ok=[12000,24000]
  const times=o=>casts(o,a.id,side).map(e=>e.t)
  assert.equal(a.r.id,b.r.id)
  assert.deepEqual(times(run(a.pair,list(a.r,a.r))),ok)
  // Genuine original with available evidence on only one side still works.
  for(const other of [null,undefined,read(a.bytes)])assert.deepEqual(times(run(a.pair,list(a.r,other))),ok)
  // Saved players lose private mode; a matching real opened ordinary source still works.
  assert.deepEqual(times(run(structuredClone(a.pair),list(a.r,a.r))),ok)
  for(const [pair,src] of [
   [b.pair,list(b.r,b.r)], [b.pair,list(a.r,a.r)],
   [list(b.pair[side],a.pair[peer]),list(a.r,a.r)],
   [list(a.pair[side],b.pair[peer]),list(a.r,a.r)],
   [a.pair,list(a.r,b.r)], [a.pair,list(a.r,false)],
   [a.pair,list(a.r,{...a.r})], [a.pair,list(b.r,a.r)],
   [list(a.pair[side],b.pair[peer]),list(a.r,null)],
  ]){
   assert.deepEqual(times(run(pair,src)),[])
   assert.deepEqual(run(pair,src),run(pair,[null,null]))
   assert.deepEqual(run(pair,src,'v4'),run(pair,[null,null],'v4'))
  }
 }
})

test('ordinary-only Command Strategy: current original, bytes and original selection cannot mask a conflicting mode',()=>{
 for(const star of [0,1])for(const side of [0,1]){
  const a=fx(star,side),b=fx(star,side,{mode:24})
  for(const i of [side,1-side]){
   const pa=a.pair[i],pb=b.pair[i],restored=structuredClone(pa)
   assert.ok(marshallLowSourceInput(restored,read(a.bytes),a.bytes,pa))
   assert.ok(marshallLowSourceInput(restored,a.r,null,pa))
   assert.equal(marshallLowSourceInput(restored,read(a.bytes),null,pa),null)
   assert.equal(marshallLowSourceInput(restored,null,null,pa),null)
   assert.equal(marshallLowSourceInput(restored,null,a.bytes,pa),null)
   for(const [p,display,bytes,selected] of [[pb,a.r,a.bytes,pb],[restored,a.r,a.bytes,pb],
     [restored,b.r,a.bytes,pa],[restored,a.r,b.bytes,pa],[restored,read(a.bytes),b.bytes,pa],
     [pb,a.r,null,pb],[restored,null,b.bytes,pa],[restored,{...a.r},a.bytes,pa],
     [restored,read(a.bytes),Uint8Array.of(255),pa],[restored,a.r,a.bytes,a.pair[1-i]]]){
    assert.equal(marshallLowSourceInput(p,display,bytes,selected),false)
    assert.equal(v41BrowserMarshallLowReport(p,display,bytes,selected),false)
   }
   const forged=fx(star,side,{mode:24});forged.r.type=8
   assert.equal(marshallLowSourceInput(restored,forged.r,a.bytes,pa),false)
  }
 }
})

test('no local bytes/view: an original selection still vetoes a contradictory peer after normal UI spread/restore',()=>{
 for(const star of [0,1])for(const side of [0,1]){
  const other=1-side,a=fx(star,side),b=fx(star,side,{mode:24})
  const invalid=read(Uint8Array.from([...a.bytes,...scalar(2,8)]),{openingWire:true})
  const genuine=a.pair[other],foreign=fx(star,side);foreign.bytes[1]^=1
  const foreignPlayer=toPlayer(read(foreign.bytes),other)
  // UI supplies the selected record separately from the stripped/restored runtime copy.
  const runtime=restoreSimulationInputs({...genuine,heroes:genuine.heroes.slice()},null)
  for(const [selected,shouldRun] of [
    [genuine,true],[structuredClone(genuine),true],
    [b.pair[other],false],[a.pair[side],false],[foreignPlayer,false],
    [{...genuine,reportId:foreignPlayer.reportId},false],[toPlayer(invalid,other),false],
  ]){
   const proof=marshallLowSourceInput(runtime,null,null,selected)
   assert.equal(proof,shouldRun?null:false)
   assert.equal(v41BrowserMarshallLowReport(runtime,null,null,selected),proof)
   const pair=[...a.pair];pair[other]=runtime
   const reports=side===0?[a.r,proof]:[proof,a.r]
   const cfg={...opt,engineVersion:'v4.1'}
   const result=simulate4WithEngine(...pair,m,1,{...cfg,marshallLowReports:reports})
   assert.deepEqual(casts(result,a.id,side).map(e=>e.t),shouldRun?[12000,24000]:[])
   if(!shouldRun)assert.deepEqual(result,simulate4WithEngine(...pair,m,1,cfg))
  }
  // An altered ID on a genuine original is not repaired by making the unbound view match.
  const edited=toPlayer(a.r,other);edited.reportId=foreignPlayer.reportId
  assert.equal(marshallLowSourceInput({...runtime,reportId:edited.reportId},null,null,edited),false)
 }
})
