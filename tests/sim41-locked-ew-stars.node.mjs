import assert from 'node:assert/strict'
import {make,carry,identity,scalar,speed,float} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read,hasNoncombinedOpening} from '../src/read.js'
import {originalOpeningWire,originalOpeningActorLevel} from '../src/opening-wire.js'
import {toPlayer} from '../src/players.js'
import {browserBasicStarOrigin} from '../src/sim41-basic-star-origin.js'
import test from 'node:test'
import { simulate4WithEngine } from '../src/sim41.js'
import { builtinModel4, simulate4 } from '../src/sim4.js'
import {heroSkills} from '../src/dict/heroskills.js'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
const model={...builtinModel4,buffs:1,shields:0,cap:25,seed:322,scale:0,spread:0,counter:0}
const specs=[{id:50022,group:502240,kind:'basic-star-addition',slot:1},
 {id:50007,group:500740,kind:'williams-low-star-normal',slot:1},
 {id:50021,group:502140,kind:'lucius-low-star-normal',slot:1},
 {id:50015,group:501550,kind:'swift-low-star-parent',slot:2}]
const shapes=['manual','saved','opened','cached-ui']
const idsFor=(id,side)=>{const rest=[50006,50009,50022,50021,50014,50010,50016,50017,50018,50012,50013,50019].filter(h=>h!==id);const arr=rest.slice(0,10);arr[side*5+2]=id;return arr}
function fixture(id,rank,ew,rows,{side=0}={}) {
 const j=side*5+2,bytes=make({j,heroId:id,unitIds:idsFor(id,side),mode:8,rank,opening:identity(ew,0,0),hpOffset:10000000,
  fields:scalar(2,150),carries:rows.flatMap(r=>carry(...r)),effect:speed(float(2,1000),50015)})
 const r=read(bytes,{openingWire:true}),v=read(bytes)
 assert.ok(hasNoncombinedOpening(r));const proof=originalOpeningWire(r,{reportId:r.id,side,slot:3,heroId:id})
 assert.equal(proof.rank.value,rank);assert.equal(proof.weapon.value,ew);assert.equal(originalOpeningActorLevel(r,proof),150)
 assert.deepEqual(proof.skillCarry.rows.map(s=>[s.skillId,s.skillLv,s.slot]),rows)
 const p=[toPlayer(r,0),toPlayer(r,1)],visible=[toPlayer(v,0),toPlayer(v,1)]
 assert.equal(p[side].heroes[2].star,rank);assert.equal(p[side].heroes[2].weapon,ew)
 return {p,visible,r,v,bytes,side,id,rows,rank,ew}
}
function inputs(f,shape,rankEdit='none'){
 let p,opts={}
 if(shape==='opened'){p=f.p.map(x=>structuredClone(x));opts.openedReports=[f.r,f.r]}
 else if(shape==='cached-ui'){
  p=f.visible.map(x=>structuredClone(x));opts.openedReports=[f.v,f.v];opts.basicStarOriginViews=[f.v,f.v]
  opts.basicStarOriginReports=p.map(x=>browserBasicStarOrigin(x,f.v,f.bytes))
 }else if(shape==='saved'){p=f.p.map(x=>JSON.parse(JSON.stringify(x)))}
 else {p=f.p.map(x=>structuredClone(x));p.forEach(x=>{delete x.reportId;delete x.side;x.heroes.forEach(h=>delete h.unitIndex)})}
 if(rankEdit==='missing') delete p[f.side].heroes[2].star
 if(rankEdit==='rank26')p[f.side].heroes[2].star=26
 return {p,opts}
}

const known = (hero,id) => heroSkills[hero].skills.find(x=>x.id===id)
const hash = x => createHash('sha256').update(JSON.stringify(x)).digest('hex')
const events = (o,side,id,skill) => o.trace.filter(e=>e.side===side&&e.heroId===id&&e.skillId===skill)
const minEW = s => s.id===50015?10:1
const extraRows = (s,ew) => s.id===50015?[[501562,1,5],...(ew===30?[[501561,1,7]]:[])]:[]
for(const s of specs.filter(row=>row.id===50022)) test('five-star gate: '+s.group+' excludes only five Alpha projections, on both sides and all four input shapes',()=>{
  let cells=0, children=0
  for(let star=0;star<5;star++) for(const ew of [minEW(s),30]) for(const side of [0,1]){
    const sk=s.group+star,d=known(s.id,sk),xs=extraRows(s,ew)
    assert.equal(d.nr,1+5*star)
    const f=fixture(s.id,d.nr,ew,[[sk,d.ml,s.slot],...xs],{side})
    for(const shape of shapes) for(const rankEdit of ['none','missing','rank26']){
      const {p,opts}=inputs(f,shape,rankEdit), flags={...opts,trace:true,engineVersion:'v4.1'}
      const old=hash(p); const active=simulate4WithEngine(...p,model,1,flags)
      // Dropping the hypothetical row from this isolated counterfactual must not change any field
      // (including damage, all other actors, RNG stream, traces, statistics and applied rules).
      const without=structuredClone(p); without[side].heroes[2].skills=without[side].heroes[2].skills.filter(x=>x.skillId!==sk)
      assert.equal(hash(active),hash(simulate4WithEngine(...without,model,1,flags)),[sk,ew,side,shape,rankEdit].join(':'))
      assert.equal(events(active,side,s.id,sk).length,0)
      assert.ok(!active.engineExperiment.applied.some(x=>x.kind===s.kind&&x.skillId===sk&&x.side===side))
      for(const [child] of xs) {assert.deepEqual(events(active,side,s.id,child).map(e=>e.t),[9090,18180]);children++}
      assert.equal(hash(simulate4WithEngine(...p,model,1,{...opts,trace:true,engineVersion:'v4'})),hash(simulate4(...p,model,1,{trace:true})))
      assert.equal(hash(p),old); cells++
    }
  }
  assert.equal(cells,240); assert.equal(children,s.id===50015?360:0)
})

// Canonical e0450f79 retained these guarded estimates. The former blanket
// absence expectation applied to the historical 526 snapshot, not this build.
for(const s of [...specs.filter(row=>row.id!==50022),{id:50006,group:500640,kind:'murphy-low-star-normal',slot:1}]) test('canonical guarded family: '+s.group+' admits matching rank and denies edited/missing rank, both sides and all four input shapes',()=>{
 let positive=0,denied=0,children=0
 for(let star=0;star<5;star++)for(const ew of [minEW(s),30])for(const side of [0,1]){
  const sk=s.group+star,d=known(s.id,sk),xs=extraRows(s,ew)
  assert.equal(d.nr,1+5*star)
  const f=fixture(s.id,d.nr,ew,[[sk,d.ml,s.slot],...xs],{side})
  for(const shape of shapes)for(const rankEdit of ['none','missing','rank26']){
   const {p,opts}=inputs(f,shape,rankEdit),flags={...opts,trace:true,engineVersion:'v4.1'}
   const old=hash(p),active=simulate4WithEngine(...p,model,1,flags)
   const receipt=active.engineExperiment.applied.filter(x=>x.kind===s.kind&&x.skillId===sk&&x.side===side)
   if(rankEdit==='none'){
    assert.ok(events(active,side,s.id,sk).some(e=>e.hits.some(h=>h.damage>0)),[sk,ew,side,shape].join(':'))
    assert.equal(receipt.length,1);assert.equal(receipt[0].reportVerified,false);assert.equal(receipt[0].evidence,'skill-table-estimate');assert.equal(receipt[0].parentScheduled,true)
    positive++
   }else{
    const without=structuredClone(p);without[side].heroes[2].skills=without[side].heroes[2].skills.filter(x=>x.skillId!==sk)
    assert.equal(hash(active),hash(simulate4WithEngine(...without,model,1,flags)),[sk,ew,side,shape,rankEdit].join(':'))
    assert.equal(events(active,side,s.id,sk).length,0);assert.equal(receipt.length,0)
    for(const [child] of xs){assert.deepEqual(events(active,side,s.id,child).map(e=>e.t),[9090,18180]);children++}
    denied++
   }
   assert.equal(hash(simulate4WithEngine(...p,model,1,{...opts,trace:true,engineVersion:'v4'})),hash(simulate4(...p,model,1,{trace:true})))
   assert.equal(hash(p),old)
  }
 }
 assert.equal(positive,80);assert.equal(denied,160);assert.equal(children,s.id===50015?240:0)
})

test('five-star and native lower-star gameplay still cast; stored gear and carries survive',()=>{
  let legal=0,activeBase=0
  for(const s of specs)for(const ew of [minEW(s),30])for(const side of [0,1]){
    const sk=s.group+5,d=known(s.id,sk)
    const f=fixture(s.id,26,ew,[[sk,d.ml,s.slot],...extraRows(s,ew)],{side})
    for(const shape of shapes){
      const {p,opts}=inputs(f,shape); const before=hash(p)
      for(const engineVersion of ['v4','v4.1']){
        const out=simulate4WithEngine(...p,model,1,{...opts,trace:true,engineVersion})
        assert.ok(events(out,side,s.id,sk).some(e=>e.hits.some(h=>h.damage>0)))
        assert.ok(!out.engineExperiment?.applied?.some(x=>x.kind===s.kind&&x.skillId===sk))
      }
      assert.equal(hash(p),before); legal++
    }
  }
  for(const [id,sk] of [[50022,502204],[50021,502103],[50010,501004],[50020,502004],[50019,501904],[50027,502704],[50026,502604]]){
    const d=known(id,sk),f=fixture(id,d.nr,0,[[sk,d.ml,1]])
    for(const shape of ['saved','opened']){
      const {p,opts}=inputs(f,shape); const out=simulate4WithEngine(...p,model,1,{...opts,trace:true,engineVersion:'v4.1'})
      assert.ok(events(out,0,id,sk).some(e=>e.hits.some(h=>h.damage>0)),sk);activeBase++
    }
  }
  assert.equal(legal,64); assert.equal(activeBase,14)
})


// Canonical e0450f79 reintroduced guarded Carlie native estimates. Preserve
// V4 absence and all original shape/side/ID controls; Alpha admits only the
// valid typed carry/rank and rejects the same missing/edited rank variants.
test('canonical guarded Carlie native estimates retain positive and negative controls, both sides and all input shapes',()=>{
 let positive=0,denied=0
 for(const [sk,rank,lv] of [[501900,1,1],[501901,6,1],[501902,11,5],[501903,16,10]]){
  const d=known(50019,sk);assert.equal(d.g,501900);assert.equal(d.nr,rank);assert.equal(d.ml,lv)
  for(const side of [0,1]){
   const f=fixture(50019,rank,0,[[sk,lv,1]],{side})
   for(const shape of shapes)for(const rankEdit of ['none','missing','rank26']){
    const {p,opts}=inputs(f,shape,rankEdit),before=hash(p)
    const without=structuredClone(p);without[side].heroes[2].skills=[]
    for(const engineVersion of ['v4','v4.1']){
     const flags={...opts,trace:true,engineVersion},out=simulate4WithEngine(...p,model,1,flags)
     const receipt=out.engineExperiment?.applied?.filter(x=>x.kind==='carlie-low-star-normal'&&x.side===side&&x.skillId===sk)??[]
     if(engineVersion==='v4.1'&&rankEdit==='none'){
      assert.ok(events(out,side,50019,sk).some(e=>e.hits.some(h=>h.damage>0)));assert.equal(receipt.length,1)
      assert.equal(receipt[0].reportVerified,false);assert.equal(receipt[0].evidence,'skill-table-estimate');assert.equal(receipt[0].parentScheduled,true);positive++
     }else{
      assert.equal(events(out,side,50019,sk).length,0,[sk,side,shape,rankEdit,engineVersion].join(':'))
      assert.equal(receipt.length,0);assert.equal(hash(out),hash(simulate4WithEngine(...without,model,1,flags)),[sk,side,shape,rankEdit,engineVersion].join(':'));denied++
     }
     if(engineVersion==='v4')assert.equal(hash(out),hash(simulate4(...p,model,1,{trace:true})))
    }
    assert.equal(hash(p),before)
   }
  }
 }
 assert.equal(positive,32);assert.equal(denied,160)
})

test('published rollback preserves fitted Carlie rank21 and rank26 native normals on both sides and input shapes',()=>{
  let cells=0
  for(const [sk,rank,lv] of [[501904,21,20],[501905,26,30]]){
    const d=known(50019,sk)
    assert.equal(d.g,501900);assert.equal(d.nr,rank);assert.equal(d.ml,lv)
    for(const side of [0,1]){
      const f=fixture(50019,rank,0,[[sk,lv,1]],{side})
      for(const shape of shapes){
        const {p,opts}=inputs(f,shape),before=hash(p)
        const stock=simulate4WithEngine(...p,model,1,{...opts,trace:true,engineVersion:'v4'})
        const alpha=simulate4WithEngine(...p,model,1,{...opts,trace:true,engineVersion:'v4.1'})
        assert.ok(events(stock,side,50019,sk).some(e=>e.hits.some(h=>h.damage>0)))
        assert.ok(events(alpha,side,50019,sk).some(e=>e.hits.some(h=>h.damage>0)))
        assert.deepEqual(alpha.trace,stock.trace)
        assert.ok(!alpha.engineExperiment?.applied?.some(x=>x.kind==='carlie-low-star-normal'))
        assert.equal(hash(p),before)
        cells++
      }
    }
  }
  assert.equal(cells,16)
})

// The source contract and the simulator's intentionally retained estimate are
// distinct. Exact IDs, not inferred aliases or a newly counted game skill.
test('canonical modeled low-star estimates remain distinct from pinned EW eligibility, both sides',()=>{
 const census=JSON.parse(readFileSync(new URL('../docs/v41-alpha17/legal-carry-census.json',import.meta.url)))
 assert.equal(census.scope.runtimeCoverage,false);assert.equal(census.scope.currentServerVerified,false)
 const ewFamilies=[{id:50007,group:500740,kind:'williams-low-star-normal',slot:1},{id:50021,group:502140,kind:'lucius-low-star-normal',slot:1},{id:50015,group:501550,kind:'swift-low-star-parent',slot:2},{id:50006,group:500640,kind:'murphy-low-star-normal',slot:1}]
 const classified=ewFamilies.flatMap(s=>Array.from({length:5},(_,i)=>s.group+i))
 assert.equal(classified.length,20);assert.ok(classified.every(id=>census.bucketIds['inactive-sub-five-star-EW'].includes(id)))
 const carlie=[501900,501901,501902,501903];assert.ok(carlie.every(id=>census.bucketIds['residual-definition'].includes(id)&&!census.bucketIds['inactive-sub-five-star-EW'].includes(id)))
 let cells=0
 for(const s of [...ewFamilies,{id:50019,group:501900,kind:'carlie-low-star-normal',slot:1}])for(const side of [0,1]){
  const lower=s.group+2,d=known(s.id,lower),ew=s.id===50019?0:minEW(s),top=s.group+5,td=known(s.id,top)
  const lowF=fixture(s.id,d.nr,ew,[[lower,d.ml,s.slot],...extraRows(s,ew)],{side})
  const noEwF=fixture(s.id,d.nr,0,[[lower,d.ml,s.slot],...extraRows(s,0)],{side})
  const topF=fixture(s.id,26,ew,[[top,td.ml,s.slot],...extraRows(s,ew)],{side})
  const outcome=(f,engineVersion)=>{const {p,opts}=inputs(f,'opened');return simulate4WithEngine(...p,model,1,{...opts,trace:true,engineVersion})}
  const low=outcome(lowF,'v4.1'),noEw=outcome(noEwF,'v4.1'),v4=outcome(lowF,'v4'),full=outcome(topF,'v4.1'),fullV4=outcome(topF,'v4')
  const projected=x=>x.engineExperiment?.applied?.filter(r=>r.kind===s.kind&&r.skillId===lower&&r.side===side)??[]
  assert.equal(projected(low).length,1);assert.equal(projected(low)[0].reportVerified,false);assert.equal(projected(low)[0].evidence,'skill-table-estimate')
  assert.ok(events(low,side,s.id,lower).some(e=>e.hits.some(h=>h.damage>0)));assert.equal(events(v4,side,s.id,lower).length,0)
  assert.equal(projected(noEw).length,s.id===50019?1:0)
  assert.equal(events(noEw,side,s.id,lower).some(e=>e.hits.some(h=>h.damage>0)),s.id===50019)
  assert.ok(events(full,side,s.id,top).some(e=>e.hits.some(h=>h.damage>0)));assert.ok(events(fullV4,side,s.id,top).some(e=>e.hits.some(h=>h.damage>0)));assert.equal(full.engineExperiment.applied.some(r=>r.kind===s.kind&&r.side===side),false)
  if(s.id===50006)assert.ok(!low.trace.some(e=>e.side===side&&e.heroId===s.id&&e.skillId>=500660&&e.skillId<=500663),'Murphy parent projection does not add a charge child')
  cells++
 }
 assert.equal(cells,10)
})
