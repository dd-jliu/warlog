import test from 'node:test'
import assert from 'node:assert/strict'
import {make,carry,identity,scalar,speed,float} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer,fillSquadFromReport,withPlayerKey} from '../src/players.js'
import {skillOf} from '../src/skillmodel.js'
import {builtinModel4,simulate4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {swiftPursuitReport,swiftPursuitNotes} from '../src/sim41-swift-pursuit.js'
import {TAKEN_STATE_EXPONENT} from '../src/buffmodel.js'
import {damageTypeOf} from '../src/scalemodel.js'

const HERO=50015,PARENT=501555,SELF=501562,stat=(id,value)=>speed(float(2,value),id)
const ids=[50006,50009,50022,50021,50014,50010,50016,50017,50014,50012]
const model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,seed:11,cap:78}
const writer=skillOf(SELF).buffs[501521].effects[76050]
const opening={
 zero:stat(76050,0),missing:[],positive:stat(76050,.05),negativeZero:stat(76050,-0),
 duplicateValue:speed([...float(2,.05),...float(2,0)],76050),duplicateRow:[...stat(76050,0),...stat(76050,0)],
 duplicateID:speed([...scalar(1,76050),...float(2,0)],76050),noValue:speed([],76050),
 wrongValue:speed(scalar(2,0),76050),unknownID:[...stat(76050,0),...speed([...scalar(1,75151),...float(2,0)],76050)],
 overlongValueTag:speed([149,0,0,0,0,0],76050),wrappedID:speed(float(2,0),BigInt(76050)+2n**32n)
}
const clone=o=>JSON.parse(JSON.stringify(o))
function bytes(side,{ew=30,op='zero',parent=true,state=true,mode=8,staticResist=false}={}){
 const lv=30+Math.floor(ew/3)
 const rows=[[501545,lv,1],...(parent?[[PARENT,lv,2]]:[]),[501525,lv,3],
 [501535,1,4],...(ew>=20?[[501560,1,5]]:[]),...(ew===30?[[501561,1,6]]:[]),...(state?[[SELF,1,7]]:[])]
 return make({j:side*5+2,heroId:HERO,unitIds:ids,mode,rank:26,opening:identity(ew,0,0),
  hpOffset:10000000,fields:scalar(2,150),carries:rows.flatMap(s=>carry(...s)),effect:[...stat(50015,1000),...opening[op],...(staticResist?[...stat(76057,.09),...stat(76058,.22),...stat(76059,.14),...stat(50016,1750)]:[])]})
}
function fixture(side,opts={}){
 const bs=bytes(side,opts),r=read(bs,{openingWire:true}), p=r.sides.map((_,k)=>toPlayer(r,k))
 for(const [i,id,sk] of [[0,50014,501415],[1,50010,501015],[2,50020,502005]]){
  const u=p[1-side].heroes[i];u.id=id;u.skills=[{skillId:sk,skillLv:30,slot:1}]
  u.effects=[{effectId:50015,value:1000},{effectId:50011,value:.6},{effectId:50012,value:2.1}]
 }
 function peer(j,i,id,sk,atk){const h=p[j].heroes[i];h.id=id;h.skills=[{skillId:sk,skillLv:30,slot:2}];h.effects=[{effectId:50015,value:atk}]}
 // Lucius supplies a real shield and a *different* mitigation stat (76052).
 if(opts.shield)peer(side,0,50021,502155,opts.shield)
 if(opts.peer==='ally')peer(side,1,50008,500825,300)
 if(opts.peer==='enemy-ally')peer(1-side,4,50008,500825,300)
 if(opts.peer==='other-self')peer(side,1,50013,501362,300)
 if(opts.peer==='drone')p[side].droneUnit={id:1000,attack:100,skills:[{skillId:714122,skillLv:1,slot:1}]}
 if(opts.dead)for(let k=0;k<5;k++)peer(1-side,k,50020,502005,1e9)
 if(opts.noEnemy)p[1-side].heroes.forEach(h=>h.hp=0)
 return {p,r,bs,side}
}
const run=(f,m={},o={})=>simulate4WithEngine(...f.p,{...model,...m},1,{engineVersion:'v4.1',trace:true,openedReports:[f.r,f.r],...o})
const receipt=(x,j)=>x.engineExperiment?.applied?.find(t=>t.kind==='swift-pursuit-parent'&&t.side===j)
const close=(a,b)=>assert.ok(Math.abs(a-b)<=Math.max(1,Math.abs(b))*1e-9,a+' vs '+b)
function compare(f,expected,m={},o={}){
 // The private test worker changes only the empirical marker strength in memory.
 // All RNG, casts, recipients, other states and the fitted attack table stay fixed.
 const strength=writer.value;assert.equal(strength,.05)
 let on,zero;try{on=run(f,m,o);writer.value=0;zero=run(f,m,o)}finally{writer.value=strength}
 assert.equal(on.trace.length,zero.trace.length)
 let grants=0,isolated=0,unaffected=0,priorSelfHits=0;const covered=new Set(),types=new Set(),crit=new Set(),shields=new Set(),ratios=new Map(),l=[new Map(),new Map()]
 for(const [i,e] of on.trace.entries()){
  const z=zero.trace[i];assert.deepEqual([e.t,e.side,e.slot,e.skillId,e.hits.map(h=>[h.slot,h.crit])],
    [z.t,z.side,z.slot,z.skillId,z.hits.map(h=>[h.slot,h.crit])])
  for(const [k,h] of e.hits.entries()){
   const n=z.hits[k],target=(1-e.side)*7+h.slot,active=e.side!==f.side&&h.slot===3&&grants>0
   assert.ok(h.hpAfter>0&&n.hpAfter>0&&h.damage>0&&n.damage>0)
   if(active){
    const ratio=typeof expected==='function'?expected(e):expected
    close(h.damage,n.damage*ratio);covered.add(grants);types.add(damageTypeOf(e.heroId));crit.add(h.crit);isolated++
    shields.add(h.absorbed===0?'none':Math.abs(h.absorbed-h.damage)<1e-6?'full':'partial')
    ratios.set(e.skillId,h.damage/n.damage)
   }else{assert.equal(h.damage,n.damage);unaffected++;if(e.side!==f.side&&h.slot===3&&!grants)priorSelfHits++}
   for(const [j,hit] of [h,n].entries()){if(l[j].has(target))close(l[j].get(target)-hit.hpAfter,hit.damage-hit.absorbed);l[j].set(target,hit.hpAfter)}
  }
  if(e.side===f.side&&e.heroId===HERO&&e.skillId===SELF)grants++
 }
 return {on,zero,grants,isolated,unaffected,priorSelfHits,covered,types,crit,shields,ratios}
}
const stock=.95**TAKEN_STATE_EXPONENT
for(const side of [0,1])for(const ew of [10,20,29,30])test('one isolated -5% Swift self grant, both hit types and criticals, side '+side+' EW'+ew,()=>{
 const f=fixture(side,{ew}),a=compare(f,.95)
 assert.equal(receipt(a.on,side).selfMitigationPct,.05)
 assert.equal(receipt(a.on,side).attackStackStep,.10)
 assert.equal(receipt(a.zero,side).selfMitigationPct,undefined)
 // RNG may never address slot three after the eighth grant in an individual
 // fight; require all eight actual post-grant windows across fixed seeds.
 const seen=new Set(a.covered)
 for(const seed of [23,101,239]){const other=compare(fixture(side,{ew}),.95,{seed});assert.equal(other.grants,8);for(const n of other.covered)seen.add(n)}
 assert.deepEqual([...seen].sort(),[1,2,3,4,5,6,7,8]);assert.deepEqual([...a.types].sort(),[0,1])
 assert.equal(a.crit.size,2);assert.ok(a.unaffected>100&&a.isolated>8)
})
for(const side of [0,1])test('new marginal is before the unmodified Lucius shield and coexists with independent 76052, side '+side,()=>{
 const per=new Set()
 for(const shield of [500,7000])for(const seed of [11,23]){
  const a=compare(fixture(side,{shield}),.95,{shields:1,seed})
  for(const x of a.shields)per.add(x)
 }
 assert.deepEqual([...per].sort(),['full','none','partial'])
})
for(const op of Object.keys(opening).filter(k=>k!=='zero'))test('unproven opening 76050: retain old fitted reader, '+op,()=>{
 for(const side of [0,1]){
  const f=fixture(side,{op}),a=compare(f,stock);assert.equal(receipt(a.on,side)?.selfMitigationPct,undefined);assert.ok(a.isolated>0)
 }
})
for(const peer of ['drone','ally'])test('possible different owner of the same received stat: '+peer,()=>{
 for(const side of [0,1]){
  const p=run(fixture(side,{peer})),q=run(fixture(side,{op:'duplicateValue',peer}))
  assert.equal(receipt(p,side)?.selfMitigationPct,undefined);assert.deepEqual(p.trace,q.trace)
  assert.ok(p.trace.some(t=>t.skillId===(peer==='ally'?500825:714122)))
 }
})
for(const peer of ['enemy-ally','other-self'])test('another writer physically cannot reach this Swift: '+peer,()=>{
 for(const side of [0,1]){
  const a=compare(fixture(side,{peer}),.95)
  assert.equal(receipt(a.on,side).selfMitigationPct,.05);assert.ok(a.on.trace.some(t=>t.skillId===(peer==='other-self'?501362:500825)))
 }
})
for(const side of [0,1])test('fresh/restored and ordinary/enhanced displayed raw opening must agree with independent cache, side '+side,()=>{
 for(const enhanced of [false,true])for(const restored of [false,true])for(const [display,cache,match] of
  [['zero','zero',true],['duplicateValue','zero',false],['zero','duplicateValue',false],['wrongValue','zero',false],['zero','wrongValue',false]]){
  const f=fixture(side),view=read(bytes(side,{op:display}),{openingWire:enhanced}),fresh=toPlayer(view,side)
  const selected=restored?clone(fresh):fresh;f.p[side]=selected
  const token=swiftPursuitReport(selected,view,bytes(side,{op:cache}),selected)
  const sources=[];sources[side]=token;sources[1-side]=null
  const a=compare(f,match?.95:stock,{}, {swiftPursuitReports:sources})
  assert.equal(receipt(a.on,side)?.selfMitigationPct,match?.05:undefined)
 }
})
test('unbound bare restored/manual selection cannot enable the new rule; opaque legitimate restore tested above',()=>{
 for(const side of [0,1]){
  const f=fixture(side);f.p[side]=clone(f.p[side])
  const a=compare(f,stock);assert.equal(receipt(a.on,side)?.selfMitigationPct,undefined)
  delete f.p[side].reportId;assert.equal(receipt(run(f),side)?.selfMitigationPct,undefined)
 }
})
test('no parent, no state, wrong mode, disabled buffs, death or no eligible opponent never pays an invented award',()=>{
 for(const side of [0,1]){
  for(const opts of [{parent:false},{state:false},{mode:24}]){
   const f=fixture(side,opts),a=run(f);assert.equal(receipt(a,side)?.selfMitigationPct,undefined)
   if(opts.parent===false||opts.state===false)assert.ok(!a.trace.some(e=>e.heroId===HERO&&e.skillId===SELF))
  }
  for(const opts of [{dead:true},{noEnemy:true}]){
   const a=run(fixture(side,opts)),b=run(fixture(side,{...opts,op:'duplicateValue'}))
   assert.ok(!a.trace.some(e=>e.heroId===HERO&&e.skillId===SELF));assert.deepEqual(a.trace,b.trace)
  }
  const f=fixture(side),a=run(f,{buffs:0});assert.equal(receipt(a,side)?.selfMitigationPct,undefined)
  assert.deepEqual(a.trace,run(fixture(side,{op:'duplicateValue'}),{buffs:0}).trace)
 }
})
test('the first hit before any grant is stock; existing static fit and distinct opening resistances remain active',()=>{
 for(const side of [0,1]){
  const f=fixture(side,{staticResist:true,shield:500})
  f.p[side].power=60000000;f.p[1-side].power=53000000
  const settings={scale:1,defScale:20000,counter:.8,seed:23,shields:1}
  const a=compare(f,.95,settings).on,n=compare(f,.95,{...settings,scale:0}).on
  const own=r=>r.trace.flatMap(t=>t.side===side?[]:t.hits.filter(h=>h.slot===3))
  assert.ok(own(a).some((h,k)=>Math.abs(h.damage-own(n)[k].damage)>1))
  assert.ok([11,23,101,239].some(seed=>compare(f,.95,{...settings,seed}).priorSelfHits>0))
 }
})
test('missing empirical state is not the compiled default of one',()=>{
 const fit=skillOf(501415).buffState,old=fit.taken
 try{
  fit.taken=null
  for(const side of [0,1]){
   const f=fixture(side),a=compare(f,e=>e.skillId===501415?stock:.95, {seed:23})
   close(a.ratios.get(501415),stock);close(a.ratios.get(502005),.95)
  }
 }finally{fit.taken=old}
})
test('same keyed opening-zero controls do not change V4; three languages label the estimate only on an admitted receipt',()=>{
 for(const side of [0,1]){
  const f=fixture(side),q=run(f,{}, {engineVersion:'v4'})
  const stock4=simulate4(...f.p,model,1,{trace:true})
  assert.deepEqual(q.trace,stock4.trace);assert.deepEqual(q.trace,run(fixture(side,{op:'duplicateValue'}),{},{engineVersion:'v4'}).trace)
  const good=run(f),bad=run(fixture(side,{op:'missing'}))
  for(const [lang,re] of [['en',/5%.*before shields.*does not stack/],['de',/5 %.*vor Schilden.*Nicht stapelbar/],['zh',/护盾吸收前减少5%.*不叠加/]]){
   assert.ok(swiftPursuitNotes(good.engineExperiment.applied,lang).some(n=>re.test(n)))
   assert.ok(!swiftPursuitNotes(bad.engineExperiment.applied,lang).some(n=>re.test(n)))
  }
 }
})
for(const side of [0,1])for(const enhanced of [false,true])test(
 'a third bound original corroborates each issuing, selected and consuming Swift, side '+side+' enhanced '+enhanced,()=>{
  for(const op of ['zero','duplicateValue','wrongValue'])for(const role of ['issuer','selected','consumer','all','restore']){
   const view=read(bytes(side),{openingWire:enhanced}),fresh=toPlayer(view,side)
   const other=toPlayer(read(bytes(side,{op}),{openingWire:enhanced}),side)
   assert.deepEqual(other.heroes[2].effects,fresh.heroes[2].effects) // normalized zero, including both malformed controls
   const player=k=>role==='restore'?clone(fresh):k===role||role==='all'?other:fresh
   const f=fixture(side);f.p[side]=player('consumer')
   const token=swiftPursuitReport(player('issuer'),view,bytes(side),player('selected'))
   assert.ok(token,'the independent parent linkage is not this optional mitigation proof')
   const sources=[null,null];sources[side]=token
   const confirmed=op==='zero'||role==='restore',x=compare(f,confirmed?.95:stock,{}, {swiftPursuitReports:sources})
   const accepted=receipt(x.on,side)
   assert.equal(accepted?.selfMitigationPct,confirmed?.05:undefined)
   assert.equal(accepted?.attackStackStep,.10)
   assert.ok(x.grants>2&&x.isolated>3)
  }
 })
for(const side of [0,1])test('copying a known player inside the app cannot repair its raw Swift stat, side '+side,()=>{
 const view=read(bytes(side)),fresh=toPlayer(view,side)
 for(const op of ['zero','duplicateValue','wrongValue'])for(const route of ['key','fill-saved','fill-source']){
  const third=toPlayer(read(bytes(side,{op})),side);let derived
  if(route==='key'){
   third.key='old-derived-key';derived=withPlayerKey(third);assert.notEqual(derived,third)
  }else{
   const saved=route==='fill-saved'?third:clone(fresh),original=route==='fill-saved'?toPlayer(view,side):third
   delete saved.battleTime;original.battleTime=170;derived=fillSquadFromReport(saved,original)
   assert.notEqual(derived,saved);assert.equal(derived.battleTime,170)
  }
  const f=fixture(side);f.p[side]=derived
  const token=swiftPursuitReport(derived,view,bytes(side),fresh),sources=[null,null];sources[side]=token
  const ok=op==='zero',x=compare(f,ok?.95:stock,{}, {swiftPursuitReports:sources})
  assert.equal(receipt(x.on,side)?.selfMitigationPct,ok?.05:undefined);assert.equal(receipt(x.on,side)?.attackStackStep,.10);assert.ok(x.isolated)
 }
})
for(const side of [0,1])test('one enhanced view is not independent cached bytes for a browser handle; strict direct own original still qualifies, side '+side,()=>{
 for(const enhanced of [false,true])for(const who of ['own','other','unbound']){
  const view=read(bytes(side),{openingWire:enhanced}),fresh=toPlayer(view,side)
  const p=who==='own'?fresh:who==='other'?toPlayer(read(bytes(side),{openingWire:true}),side):clone(fresh)
  for(const path of ['browser-without-cache','browser-with-cache','direct']){
   const f=fixture(side);f.p[side]=p;const sources=[null,null]
   sources[side]=path==='direct'?view:swiftPursuitReport(p,view,path==='browser-with-cache'?bytes(side):undefined,p)
   const ok=path==='browser-with-cache'||(path==='direct'&&enhanced&&who==='own')
   const x=compare(f,ok?.95:stock,{},path==='direct'?{openedReports:sources}:{swiftPursuitReports:sources})
   assert.equal(receipt(x.on,side)?.selfMitigationPct,ok?.05:undefined)
   if(enhanced&&path==='browser-without-cache')assert.equal(receipt(x.on,side)?.attackStackStep,.10)
   assert.ok(x.isolated)
  }
 }
})
for(const side of [0,1])test('altering the shown Swift opening after browser issuance cannot leave the optional grant authorized, side '+side,()=>{
 const f=fixture(side),view=read(bytes(side),{openingWire:true}),p=toPlayer(view,side),sources=[null,null]
 f.p[side]=p;sources[side]=swiftPursuitReport(p,view,bytes(side),p);assert.ok(sources[side])
 const before=compare(f,.95,{}, {swiftPursuitReports:sources});assert.equal(receipt(before.on,side)?.selfMitigationPct,.05)
 view.sides[side].heroes[2].effects.find(e=>e.effectId===76050).value=.25
 const after=compare(f,stock,{}, {swiftPursuitReports:sources});assert.equal(receipt(after.on,side)?.selfMitigationPct,undefined);assert.ok(after.isolated)
})
