import test from 'node:test'
import assert from 'node:assert/strict'
import {make,carry,identity,scalar,speed,float} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {builtinModel4,simulate4,lineUp4} from '../src/sim4.js'
import {simulationScheduleStatus} from '../src/sim41-basic-star-output.js'
import {armMurphyDeclaration,isMurphyDeclaration,murphyDeclarationLink,murphyDeclarationNotes,murphyTacticReport} from '../src/sim41-murphy-tactic-declaration.js'
import {MURPHY_DECLARATION} from './wl519-r3-copy-control.mjs'
const H=50006,P=500655,C=500663,OTHER=500662,ids=[50009,50022,50021,50014,50012,50010,50016,50017,50014,50012]
const model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,cap:25}
const defaults={engineVersion:'v4.1',taken:true,support:true,trace:true,bucketMs:3000}
function opening(side=0,kind='valid',lv=40,slot=1) {
  const rows=[[500645,Math.min(lv,32),1],[P,lv,2],[500625,32,3],[500635,1,4],[OTHER,1,5],[C,1,6],[500664,1,7]]
  if(kind==='absent')rows.splice(1,1)
  if(kind==='missing-child')rows.splice(5,1)
  if(kind==='missing-core')rows.splice(2,1)
  if(kind==='base-parent')rows[1][0]=500615
  if(kind==='duplicate')rows.push([C,1,7])
  if(kind==='wrong-slot')rows[5][2]=99
  if(kind==='wrong-lv')rows[5][1]=2
  if(kind==='reorder'){[rows[4][2],rows[5][2]]= [rows[5][2],rows[4][2]];rows.reverse()}
  const bytes=make({j:side*5+slot-1,heroId:H,unitIds:ids,mode:kind==='duel'?24:8,version:kind==='wrong-version'?7:8,
    rank:kind==='low-rank'?21:26,opening:kind==='partial-wire'?scalar(18,30):identity(kind==='ew29'?29:30,kind==='awaken'?1:0,kind==='summon'?2:0),
    fields:scalar(2,kind==='low-hero-level'?30:150),carries:rows.flatMap(s=>carry(...s)),effect:speed(float(2,800),50015)})
  const r=read(bytes,{openingWire:true}),p=r.sides.map((_,j)=>toPlayer(r,j))
  return {r,p,bytes,side,slot}
}
const run=(f,seed=1,runs=1,opt={},m=model)=>simulate4WithEngine(...f.p,{...m,seed},runs,{...defaults,openedReports:[f.r,f.r],...opt})
const notes=o=>o.engineExperiment?.applied?.filter(isMurphyDeclaration)??[]
const actor=(o,f)=>o.trace.filter(e=>e.heroId===H&&e.side===f.side&&e.slot===f.slot)
function healthView(out,side,slot){
  const o=structuredClone(out);delete o.engineExperiment
  if(o.engineRules){delete o.engineRules.murphyTacticDeclarationsBySide;if(!Object.keys(o.engineRules).length)delete o.engineRules}
  o.trace=o.trace.filter(e=>!(e.side===side&&e.slot===slot&&e.heroId===H&&e.skillId===C))
  for(const a of o.series.buckets)delete a.casts
  return o
}
for(const side of [0,1])test('proof on side '+side+': own friendly grant → one declaration, not one per recipient; all actual modeled hits/parity stay equal',()=>{
  let dealt=0
  for(const slot of [1,3,5])for(const kind of ['valid','reorder','absent'])for(const lv of [1,30,40]){
    const f=opening(side,kind,lv,slot),enemy=f.p[1-side].heroes[0];enemy.id=50020;enemy.skills=[{skillId:502005,skillLv:30,slot:1}];enemy.effects=[{effectId:50015,value:500}]
    for(const seed of [1,13,27]){
      const after=run(f,seed),before=run(f,seed,1,{murphyTacticReports:[null,null]})
      const a=actor(after,f),parents=a.filter(e=>e.skillId===P),child=a.filter(e=>e.skillId===C)
      assert.equal(notes(after).length,1);assert.equal(notes(after)[0].parentScheduled,kind!=='absent')
      if(kind==='absent')assert.ok(actor(before,f).some(e=>e.skillId===C))
      assert.equal(child.length,parents.length);assert.equal(child.length,kind==='absent'?0:2)
      for(const row of child){
        const i=after.trace.indexOf(row),pr=after.trace[i-1]
        assert.equal(pr.skillId,P);assert.equal(pr.heroId,H);assert.equal(pr.side,side);assert.equal(pr.slot,slot);assert.equal(pr.t,row.t)
        assert.equal(row.modeledParentSkillId,P);assert.equal(row.modeledTrigger,'own-ally-grant');assert.deepEqual(row.hits,[]);assert.deepEqual(pr.hits,[]);assert.deepEqual(row.hp,pr.hp)
      }
      assert.equal(after.engineRules?.murphyTacticDeclarationsBySide?.[side]??0,child.length)
      assert.deepEqual(healthView(after,side,slot),healthView(before,side,slot))
      // Compare bucket counts separately. Only the missing parent's phantom
      // casts can disappear; a lawful coincident parent preserves each bucket.
      assert.ok(before.series.buckets.length>0);for(let j=0;j<before.series.buckets.length;j++){
        assert.equal(after.series.buckets[j].casts[1-side],before.series.buckets[j].casts[1-side])
        const phantom=kind==='absent'?actor(before,f).filter(e=>e.skillId===C&&Math.floor(e.t/3000)*3000===before.series.buckets[j].t).length:0
        assert.equal(before.series.buckets[j].casts[side]-after.series.buckets[j].casts[side],phantom)
      }
      const ordinary=run(f,seed,1,{engineVersion:'v4'})
      assert.deepEqual(ordinary,simulate4(...f.p,{...model,seed},1,{taken:true,support:true,trace:true,bucketMs:3000}))
      dealt+=after.trace.flatMap(e=>e.hits).filter(h=>h.damage>0).length
      assert.equal(simulationScheduleStatus(f.p,after.engineExperiment)[side][slot-1].omitted.includes(C),kind==='absent')
    }
  }
  assert.ok(dealt>0)
})
test('unproven or contradicted carries, parent variants, EW stage, level and source remain stock',()=>{
  for(const k of ['missing-child','missing-core','base-parent','duplicate','wrong-slot','wrong-lv','duel','wrong-version','low-rank','partial-wire','ew29','awaken','summon','low-hero-level','overcap'])for(const side of [0,1]){
    const f=opening(side,k,k==='overcap'?41:30)
    assert.deepEqual(notes(run(f)),[]);assert.deepEqual(run(f),run(f,1,1,{murphyTacticReports:[null,null]}),k+' '+side)
  }
  for(const side of [0,1]){
    const f=opening(side);assert.equal(notes(run(f,1,1,{}, {...model,buffs:0})).length,0)
    assert.deepEqual(run(f,1,1,{}, {...model,buffs:0}),run(f,1,1,{murphyTacticReports:[]},{...model,buffs:0}))
  }
})
test('another Murphy or a buff already present cannot trigger a parentless owner; no declarations before the first effective grant',()=>{
  for(const side of [0,1]) {
    const f=opening(side,'absent'),g=opening(1-side),reports=[null,null];f.p[1-side]=g.p[1-side];reports[side]=f.r;reports[1-side]=g.r
    let x=run(f,2,1,{openedReports:reports});assert.equal(notes(x).length,2)
    assert.equal(x.trace.filter(e=>e.skillId===C&&e.side===side).length,0);assert.equal(x.trace.filter(e=>e.skillId===C&&e.side===1-side).length,2)
    assert.deepEqual(x.engineRules.murphyTacticDeclarationsBySide,side===0?[0,2]:[2,0])
    x=run(g,2,1,{}, {...model,cap:9});assert.equal(notes(x).length,1);assert.ok(!x.trace.some(e=>e.skillId===C))
    for(const h of g.p[side].heroes)h.hp=0
    x=run(g);assert.equal(x.trace.length,0);assert.equal(x.engineRules?.murphyTacticDeclarationsBySide,undefined)
  }
})
test('genuine death before/after a successful first grant cannot issue another follow-up',()=>{
  const f=opening(),enemy=f.p[1].heroes[0];enemy.id=50020;enemy.skills=[{skillId:502005,skillLv:30,slot:1}];enemy.effects=[{effectId:50015,value:1}]
  for(const h of f.p[0].heroes.slice(1))h.hp=1e9
  let before=false,after=false
  for(const atk of [500000,53000,24000,17000,13000,10000]){
    enemy.effects[0].value=atk
    for(let seed=1;seed<=35&&!(before&&after);seed++){
      const o=run(f,seed),dead=o.trace.find(e=>e.side===1&&e.hits.some(h=>h.slot===1&&h.hpAfter===0))
      if(!dead)continue
      assert.equal(notes(o).length,1);assert.ok(!o.trace.slice(o.trace.indexOf(dead)+1).some(e=>e.side===0&&e.heroId===H&&[P,C].includes(e.skillId)))
      const n=actor(o,f).filter(e=>e.skillId===C).length
      before||=dead.t<9090&&n===0;after||=dead.t>9090&&dead.t<18180&&n===1
    }
  }
  assert.ok(before&&after)
})
test('strict ordinary and enriched original authorization: both restored/fresh and display/selected chronology, no forged receipt grant',()=>{
  for(const side of [0,1])for(const mode of [false,true]){
    const f=opening(side),shown=read(f.bytes,{openingWire:mode}),saved=structuredClone(f.p[side]),restored=structuredClone(f.p[side])
    const h=murphyTacticReport(restored,shown,f.bytes,saved);assert.ok(h);f.p[side]=restored
    const opt=handle=>({murphyTacticReports:side===0?[handle,null]:[null,handle]})
    assert.equal(notes(run(f,3,1,opt({}))).length,0);assert.equal(notes(run(f,3,1,opt(h))).length,1)
    saved.heroes[f.slot-1].skills[0].skillLv--;assert.equal(notes(run(f,3,1,opt(h))).length,0)
    const g=opening(side);assert.equal(murphyTacticReport(g.p[side],read(opening(side,'ew29').bytes,{openingWire:true}),g.bytes,g.p[side]),null)
    assert.equal(murphyTacticReport(g.p[side],shown,g.bytes,g.p[1-side]),null)
  }
})
test('no state-reader invention, no grant if lineup ceases to be the exact original pure no-op projection',()=>{
  const f=opening(),team=lineUp4(f.p[0]),get=()=>armMurphyDeclaration(f.p[0],f.r,team)
  assert.ok(get());const target=team[0],info=murphyDeclarationLink(target);assert.ok(info)
  assert.equal(info.child.ratio,0);assert.equal(info.child.buffs.length,0);assert.equal(info.child.shield,null)
  info.child.ratio=1;assert.equal(murphyDeclarationLink(target),null);info.child.ratio=0
  for(const [key,value] of [['id',50007],['army','air'],['gorilla',true],['slot',2],['target',false],['hp',target.hp+1],['skills',null],['skills',Array(5)]]) {
    const old=target[key];target[key]=value;assert.equal(murphyDeclarationLink(target),null,key);target[key]=old;assert.ok(murphyDeclarationLink(target))
  }
  assert.ok(get());target.skills=target.skills.filter(s=>s.id!==P);assert.equal(murphyDeclarationLink(target),null);assert.equal(get(),null)
  assert.deepEqual(murphyDeclarationNotes([], 'en'),[]);assert.deepEqual(murphyDeclarationNotes([{kind:'murphy-tactic-declaration'}],'en'),[])
  const row=notes(run(f))[0],absent=notes(run(opening(0,'absent')))[0];assert.ok(row.parentScheduled&&!absent.parentScheduled)
  for(const l of ['en','zh','de'])for(const x of [row,absent]){
   const line=murphyDeclarationNotes([x],l)[0];assert.ok(line.endsWith(MURPHY_DECLARATION[l][x.parentScheduled?0:1]));assert.doesNotMatch(line,/<\/?color\b|\b5006(?:41|63|55)\b/i)
   for(const bad of [{evidence:'report-verified'},{reportVerified:true},{sourceVersion:'unknown'},{parentScheduled:'true'},{parentScheduled:undefined}])assert.deepEqual(murphyDeclarationNotes([{...x,...bad}],l),[])
  }
})
test('batch declaration count is per real parent, independent of trace retention; async and sync exactly agree',async()=>{
  for(const side of [0,1]){
    const f=opening(side),opts={...defaults,openedReports:[f.r,f.r]};const a=run(f,5,12)
    assert.equal(a.engineRules.murphyTacticDeclarationsBySide[side],24);assert.equal(actor(a,f).filter(e=>e.skillId===C).length,2)
    assert.deepEqual(a,await simulate4AsyncWithEngine(...f.p,{...model,seed:5},12,opts))
    const b=run(f,5,12,{trace:false,bucketMs:0});assert.equal(b.engineRules.murphyTacticDeclarationsBySide[side],24);assert.equal(b.trace,undefined)
  }
})
