import test from 'node:test'
import assert from 'node:assert/strict'
import {make,carry,identity,scalar,speed,float} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {builtinModel4,simulate4,loadoutOf} from '../src/sim4.js'
import {swiftPursuitNotes,swiftLowStarNotes,isSwiftLowStarReceipt,isSwiftPursuitReceipt,swiftLowStarFactor} from '../src/sim41-swift-pursuit.js'
import {simulationScheduleStatus} from '../src/sim41-basic-star-output.js'
import {DEALT_STATE_EXPONENT} from '../src/buffmodel.js'

const HERO=50015,BASIC=501545,ATTACK=501561,SELF=501562,FIVE=501555
// Hypothetical low-star carry fixtures. The projected parent rows 501550-501554 are
// stage-matched to the actor rank (need_rank 1/6/11/16/21). The basic and passive slots
// keep the five-star rows 501545 and 501525 on purpose: the runtime dictionaries
// (castinterval, counterstate, skillmodel, skilllevels, staticstate) admit only the
// five-star row of groups 501540 and 501520, so a lower-star row there is not a modelled
// cast and would silently remove the actor's own attacks from the fight. These fixtures
// exercise the projection math only; they are not a claim that the game permits any
// low-star EW behaviour, nor that this carry is stage-legal in those two slots.
const ids=[50006,50009,50022,50021,50014,50010,50016,50017,50014,50012]
const model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,seed:11,cap:78}
const stat=(key,value)=>speed(float(2,value),key)
// Declared source tiers (1.0.328): (intercept + 0.05*level) * dr, with dr
// 1/1.3/1.3/1.7/1.7/2.2. Tiers replace, never sum to +220%.
const TIERS={
 0:{rank:2,parent:501550,lv:1,step:null,factor:0.3363257048931597,dr:1,intercept:1.546},
 1:{rank:7,parent:501551,lv:1,step:null,factor:0.4372234163611076,dr:1.3,intercept:1.546},
 2:{rank:12,parent:501552,lv:5,step:.05,factor:0.46605854900296984,dr:1.3,intercept:1.609},
 3:{rank:17,parent:501553,lv:10,step:.05,factor:0.6251176901349512,dr:1.7,intercept:1.609},
 4:{rank:22,parent:501554,lv:20,step:.10,factor:0.7727272727272727,dr:1.7,intercept:2.107},
}
const FIVE_RANK=26
function fixture({side=0,star=0,ew=30,level=null,rank=null,marker=false,duplicateAttack=false,rows=null,heroLevel=150}={}) {
 const t=TIERS[star]??{rank:FIVE_RANK,parent:FIVE,lv:30}, j=side*5+2, lv=level??t.lv
 // 501560 is the EW20 Missile Specialist and must not be carried below EW20.
 const ewRow=ew>=20?[[501560,1,5]]:[]
 const list=rows??[[BASIC,Math.min(30,lv),1],[t.parent,lv,2],[501525,Math.min(30,lv),3],
  [501535,1,4],...ewRow,[ATTACK,1,6],[SELF,1,7]]
 const effects=[...stat(50015,1000),...(marker?[...stat(75151,0)]:[]),
  ...(duplicateAttack?[...stat(50015,1000)]:[])]
 const bytes=make({j,heroId:HERO,unitIds:ids,mode:8,rank:rank??t.rank,opening:identity(ew,0,0),
  hpOffset:10000000,fields:scalar(2,heroLevel),carries:list.flatMap(s=>carry(...s)),effect:effects})
 const r=read(bytes,{openingWire:true}),p=r.sides.map((_,k)=>toPlayer(r,k))
 if(duplicateAttack)p[side].heroes[2].effects=[...p[side].heroes[2].effects,...stat(50015,1000)]
 return {r,p,side}
}
const run=(f,opts={},m=model,n=1)=>simulate4WithEngine(...f.p,m,n,
 {engineVersion:'v4.1',trace:true,openedReports:[f.r,f.r],...opts})
const receipt=(x,side=0)=>x.engineExperiment?.applied?.find(t=>t.kind==='swift-low-star-parent'&&t.side===side)
const relative=(actual,expected)=>assert.ok(Math.abs(actual-expected)<=Math.max(1,Math.abs(expected))*1e-10,actual+' vs '+expected)
const near=(a,b)=>Math.abs(a-b)<=1e-12
const parentHits=(res,skillId,side=0)=>res.trace.filter(e=>e.side===side&&e.heroId===HERO&&e.skillId===skillId&&e.hits.length)

// The five-star row stays untouched: its fitted median 3.2037 already carries
// the +120% tier, so V4.1 must not multiply 2.2 again.
function fiveStar() {
 return fixture({star:5,rank:FIVE_RANK,lv:30})
}
function donorFirst() {
 const f=fiveStar(),v41=run(f),v4=run(f,{engineVersion:'v4'})
 const hit=e=>e.hits[0].damage
 const a=parentHits(v41,FIVE)[0],b=parentHits(v4,FIVE)[0]
 assert.equal(a.t,9090);assert.equal(b.t,9090)
 assert.equal(hit(a),hit(b),'five-star fitted ratio must not receive a second +120% multiplier')
 const rc=v41.engineExperiment.applied.find(r=>r.kind==='swift-pursuit-parent')
 assert.ok(isSwiftPursuitReceipt(rc))
 assert.equal('damageRatioFactor' in rc,false,'five-star measured ratio is already final')
 assert.equal('damageRatio' in rc,false)
 assert.equal(rc.attackStackStep,.10)
 assert.equal(receipt(v41,0),undefined)
 return hit(a)
}

test('five-star 903.54% already includes +120%: declared identity, no reapplication, no low-star receipt',()=>{
 // (2.107 + 0.05*40) * 2.2 == 4.6354 + 0.11*40 == 9.0354 (903.54% of ATK).
 assert.ok(near((2.107+.05*40)*2.2,9.0354))
 assert.ok(near(4.6354+.11*40,9.0354))
 assert.ok(near(2.107*2.2,4.6354));assert.ok(near(.05*2.2,.11))
 const donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 assert.equal(donor.id,FIVE);assert.equal(donor.ratio,3.2037);assert.equal(donor.enemyCount,3)
 assert.equal(swiftLowStarFactor(FIVE,30),null)
 assert.ok(donorFirst()>0)
})

for (const star of [0,1,2,3,4]) test('tier '+star+': declared 10 s tactic clock, tier-replaced damage ratio, one linked state per dispatch',()=>{
 const t=TIERS[star],f=fixture({star}),res=run(f)
 const rc=receipt(res,0)
 assert.ok(rc,'expected low-star receipt');assert.equal(isSwiftLowStarReceipt(rc),true)
 assert.equal(rc.skillId,t.parent);assert.equal(rc.star,star);assert.equal(rc.skillLv,t.lv)
 assert.equal(rc.weapon,30);assert.equal(rc.donorRatio,3.2037);assert.equal(rc.clockMs,10000)
 assert.equal(rc.parentScheduled,true);assert.deepEqual(rc.children,[SELF,ATTACK])
 assert.equal(rc.evidence,'skill-table-estimate');assert.equal(rc.reportVerified,false)
 assert.equal(rc.sourceVersion,'1.0.328')
 assert.ok(near(rc.damageRatioFactor,t.factor),'tier factor '+rc.damageRatioFactor)
 relative(rc.damageRatio,3.2037*t.factor)
 assert.ok(near(swiftLowStarFactor(t.parent,t.lv),t.factor))
 // Explicitly not an accumulated tier: 3-star is 1.7x, not (1+0.3+0.7)x.
 if(star===3)assert.ok(rc.damageRatioFactor<(1+.3+.7)/2.2)
 if(star===4)assert.ok(near(rc.damageRatioFactor,1.7/2.2))
 const parents=parentHits(res,t.parent)
 assert.ok(parents.length>=6)
 assert.deepEqual(parents.map(e=>e.t),[10000,20000,30000,40000,50000].concat(parents.slice(5).map(e=>e.t)))
 for(const e of parents.slice(0,6)){assert.equal(e.hits.length,3);assert.ok(e.hits.every(h=>h.hpAfter>0))}
 for(const child of [SELF,ATTACK]) {
  const cs=res.trace.filter(e=>e.side===0&&e.heroId===HERO&&e.skillId===child)
  assert.deepEqual(cs.slice(0,parents.length).map(e=>e.t),parents.map(e=>e.t),'child follows the parent dispatch')
 }
 // First parent hit is stock state; ratio versus the five-star donor is the tier factor.
 relative(parents[0].hits[0].damage,donorFirst()*t.factor)
})

for (const star of [2,3,4]) for (const side of [0,1]) test('star '+star+' side '+side+': additive uncapped self ATK, non-compound, beyond four stacks',()=>{
 const t=TIERS[star],step=t.step
 for(const seed of [11,101]) {
  const m={...model,seed}
  const a=run(fixture({star,side}),{},m),b=run(fixture({star,side,marker:true}),{},m)
  const ra=receipt(a,side),rb=receipt(b,side)
  assert.equal(ra.attackStackStep,step);assert.equal(rb.attackStackStep,undefined)
  assert.equal(isSwiftLowStarReceipt(ra),true)
  let n=0,priorParents=0,hits=0;const covered=new Set()
  assert.equal(a.trace.length,b.trace.length)
  for(const [i,e] of a.trace.entries()){
   const x=b.trace[i],own=e.side===side&&e.heroId===HERO
   assert.deepEqual([e.t,e.side,e.slot,e.skillId,e.hits.map(h=>[h.slot,h.crit])],
    [x.t,x.side,x.slot,x.skillId,x.hits.map(h=>[h.slot,h.crit])])
   if(own&&e.skillId===t.parent){assert.equal(n,priorParents);priorParents++}
   for(const [k,h] of e.hits.entries()){
    assert.ok(h.hpAfter>0&&x.hits[k].hpAfter>0,'contrast must not change availability')
    if(own){
     // Additive ATK state, not a second raw hit multiplier. Five-star uses the
     // same path at 10%; two/three-star use +5% through the same write.
     const expected=Math.pow((1+n*step)/(n===0?1:1+step),DEALT_STATE_EXPONENT)
     relative(h.damage,x.hits[k].damage*expected);covered.add(n);hits++
     if(n<=1)assert.equal(h.damage,x.hits[k].damage,'zero/one grant must be exactly stock')
    }else assert.equal(h.damage,x.hits[k].damage)
   }
   if(own&&e.skillId===SELF){assert.equal(priorParents,n+1,'cannot grow on another actor or bonus shot');n++}
  }
  assert.equal(n,7);assert.deepEqual([...covered].sort((x,y)=>x-y),[0,1,2,3,4,5,6,7])
  // Coverage floor on the mixed-rank fixture: the companion slots carry the five-star rows
  // because only those are modelled, so this asserts damage math only, not stage legality.
  assert.ok(hits>50)
 }
})

for (const star of [2,4]) test('star '+star+': fight length bounds the grants; linear state at every grant',()=>{
 const t=TIERS[star],step=t.step,m={...model,cap:25}
 const a=run(fixture({star}),{},m),b=run(fixture({star,marker:true}),{},m)
 assert.equal(receipt(a,0).attackStackStep,step)
 let n=0
 for(const [i,e] of a.trace.entries()){
  const x=b.trace[i],own=e.side===0&&e.heroId===HERO
  for(const [k,h] of e.hits.entries()){
   if(!own)continue
   const expected=Math.pow((1+n*step)/(n===0?1:1+step),DEALT_STATE_EXPONENT)
   relative(h.damage,x.hits[k].damage*expected)
  }
  if(own&&e.skillId===SELF)n++
 }
 assert.equal(n,2)
})

for (const star of [0,1]) test('star '+star+': below two stars no self ATK grant is scheduled',()=>{
 const t=TIERS[star],f=fixture({star}),a=run(f),b=run(fixture({star,marker:true}))
 const rc=receipt(a,0)
 assert.ok(rc);assert.equal(rc.attackStackStep,undefined);assert.equal(isSwiftLowStarReceipt(rc),true)
 // An opening 75151 changes nothing because no 501515 write exists here.
 assert.deepEqual(a,b)
 const parents=parentHits(a,t.parent)
 assert.ok(parents.length>=6)
 for(const e of parents)relative(e.hits[0].damage,parents[0].hits[0].damage)
 assert.equal(parents[1].hits[0].damage,parents[0].hits[0].damage,'no stock +10% write may remain')
 relative(parents[0].hits[0].damage,donorFirst()*t.factor)
})

for (const lang of ['en','de','zh']) test('notes are complete for low tiers: '+lang,()=>{
 const cases=[
  {star:0,re:{en:/Below two stars no self ATK grant is scheduled/,de:/Unter zwei Sternen wird keine eigene ANG-Gabe eingeplant/,zh:/低于两星时不会产生自身攻击加成/}},
  {star:2,re:{en:/46\.61% of the five-star damage ratio; star tiers replace, never add.*adds 5% ATK until battle end\. Uncapped per the tooltip; more than four stacks are unverified/,
   de:/46\.61 % des 5-Sterne-Schadensverhältnisses.*ANG.*weitere 5 %.*mehr als vier Stapel/,
   zh:/46\.61%.*层级替换而不累加.*增加5%.*不设上限；超过四层未经实战验证/}},
  {star:4,re:{en:/77\.27% of the five-star damage ratio.*adds 10% ATK until battle end/,
   de:/77\.27 %.*ANG.*weitere 10 %/,zh:/77\.27%.*增加10%/}},
 ]
 for(const {star,re} of cases){
  const res=run(fixture({star})),applied=res.engineExperiment.applied
  const lines=swiftPursuitNotes(applied,lang)
  assert.ok(lines.length>0)
  assert.equal(swiftLowStarNotes(applied,lang).length,lines.length)
  assert.match(lines.find(s=>re[lang].test(s))??'',re[lang])
 }
 const blocked=run(fixture({star:2,marker:true}))
 const tail={en:/stock single grant remains/,de:/die einfache Gabe bleibt/,zh:/保留单次加成/}[lang]
 assert.match(swiftLowStarNotes(blocked.engineExperiment.applied,lang).find(s=>tail.test(s))??'',tail)
})

test('opening 75151 or duplicate 50015 abstains from stacking only; parent still dispatches',()=>{
 for(const opts of [{marker:true},{duplicateAttack:true}]){
  const f=fixture({star:2,...opts}),res=run(f),rc=receipt(res,0)
  assert.ok(rc);assert.equal(rc.attackStackStep,undefined);assert.equal(isSwiftLowStarReceipt(rc),true)
  const parents=parentHits(res,TIERS[2].parent)
  assert.ok(parents.length>=6);assert.equal(parents[0].hits.length,3)
  assert.ok(parents.some(e=>e.t===10000))
 }
})

test('unverified low-star casts abstain to the stock forecast',()=>{
 const t2=TIERS[2],t3=TIERS[3],t4=TIERS[4]
 // Abstention fixtures. The basic and passive slots carry the five-star rows 501545 and
 // 501525, which need_rank 26, while the actor rank here is 12 or lower: this carry is
 // deliberately mixed-rank and proves only the asserted abstention, never a stage-consistent
 // positive. The competing parents are the other deliberate contradiction.
 const rows={
  'no-children':[[BASIC,5,1],[t2.parent,5,2],[501525,5,3],[501535,1,4]],
  'state-only':[[BASIC,5,1],[t2.parent,5,2],[501525,5,3],[501535,1,4],[SELF,1,7]],
  'shot-only':[[BASIC,5,1],[t2.parent,5,2],[501525,5,3],[501535,1,4],[ATTACK,1,6]],
  'both-parents':[[BASIC,20,1],[t4.parent,20,2],[FIVE,20,8],[501525,20,3],[501535,1,4],[501560,1,5],[ATTACK,1,6],[SELF,1,7]],
  'duplicate-parent':[[BASIC,5,1],[t2.parent,5,2],[t2.parent,5,8],[501525,5,3],[501535,1,4],[501560,1,5],[ATTACK,1,6],[SELF,1,7]],
  'unknown-carry':[[BASIC,5,1],[t2.parent,5,2],[999999,5,3],[501535,1,4],[ATTACK,1,6],[SELF,1,7]],
  'duplicate-skill':[[BASIC,5,1],[t2.parent,5,2],[t2.parent,5,3],[501535,1,4],[ATTACK,1,6],[SELF,1,7]],
  'duplicate-slot':[[BASIC,5,1],[t2.parent,5,2],[501525,5,2],[501535,1,4],[ATTACK,1,6],[SELF,1,7]],
  'zero-skill-level':[[BASIC,5,1],[t2.parent,0,2],[501525,5,3],[501535,1,4],[ATTACK,1,6],[SELF,1,7]],
  'zero-level-zero-star':[[BASIC,1,1],[TIERS[0].parent,2,2],[501525,1,3],[501535,1,4],[ATTACK,1,6],[SELF,1,7]],
 }
 const cases=[
  ['too-high-level',{star:4,level:30}],
  ['too-high-level-2star',{star:2,level:6}],
  ['wrong-rank-low',{star:3,rank:12}],
  ['wrong-rank-high',{star:3,rank:22}],
  ['zero-star-rank-low',{star:0,rank:0}],
  ['weapon-0',{star:2,ew:0}],
  ['weapon-5',{star:2,ew:5}],
  ['weapon-31',{star:2,ew:31}],
  ['no-children',{star:2,rows:rows['no-children']}],
  ['both-parents',{star:4,rows:rows['both-parents']}],
  ['duplicate-parent',{star:2,rows:rows['duplicate-parent']}],
  ['unknown-carry',{star:2,rows:rows['unknown-carry']}],
  ['duplicate-skill',{star:2,rows:rows['duplicate-skill']}],
  ['duplicate-slot',{star:2,rows:rows['duplicate-slot']}],
  ['zero-skill-level',{star:2,rows:rows['zero-skill-level']}],
  ['zero-level-zero-star',{star:0,rows:rows['zero-level-zero-star']}],
 ]
 for(const [name,opts] of cases){
  const f=fixture(opts),res=run(f)
  assert.equal(receipt(res,0),undefined,name)
  assert.equal(res.engineExperiment.applied.some(isSwiftLowStarReceipt),false,name)
  const stock=simulate4(...f.p,model,1,{trace:true})
  assert.deepEqual(res.trace,stock.trace,name)
  // Stock keeps the low-star parent out of the compiled schedule.
  const status=simulationScheduleStatus([f.p[0],f.p[1]],res.engineExperiment)
  const carriedParent=f.p[0].heroes[2].skills.find(s=>s.skillId>=501550&&s.skillId<=501554).skillId
  assert.equal(status[0][2].omitted.includes(carriedParent),true,name)
 }
 // A state-only EW10 carry is still admitted: one linked 501562, no shot.
 const stateOnly=fixture({star:2,ew:10,rows:rows['state-only']})
 const so=run(stateOnly),soReceipt=receipt(so,0)
 assert.ok(soReceipt,stateOnly.ew)
 assert.deepEqual(soReceipt.children,[SELF]);assert.equal(soReceipt.attackStackStep,.05)
 assert.equal(so.trace.some(e=>e.skillId===ATTACK),false)
 assert.ok(parentHits(so,t2.parent).length>=6)
 assert.equal(parentHits(so,t2.parent)[0].t,10000)
 const sched=simulationScheduleStatus([stateOnly.p[0],stateOnly.p[1]],so.engineExperiment)
 assert.equal(sched[0][2].omitted.includes(t2.parent),false)
 assert.equal(sched[0][2].scheduled,true)
})

test('schedule status includes the projected low-star parent; empty without it',()=>{
 const t2=TIERS[2]
 const f=fixture({star:2})
 const admitted=run(f)
 const sched=simulationScheduleStatus([f.p[0],f.p[1]],admitted.engineExperiment)
 assert.equal(sched[0][2].scheduled,true)
 assert.equal(sched[0][2].omitted.includes(t2.parent),false)
 const g=fixture({star:2,ew:5})
 const abstain=run(g)
 const sched2=simulationScheduleStatus([g.p[0],g.p[1]],abstain.engineExperiment)
 assert.equal(sched2[0][2].omitted.includes(t2.parent),true)
})

test('two different low-star parents abstain even when rank matches one band',()=>{
 const t2=TIERS[2],t3=TIERS[3]
 const plan=(first,fl,second,sl)=>[[BASIC,5,1],[first,fl,2],[second,sl,8],
  [501525,5,3],[501535,1,4],[501560,1,5],[ATTACK,1,6],[SELF,1,7]]
 // Control: the exact same rows with only one low-star parent do project.
 const single=fixture({star:2,rows:[[BASIC,5,1],[t2.parent,t2.lv,2],[501525,5,3],
  [501535,1,4],[501560,1,5],[ATTACK,1,6],[SELF,1,7]]})
 assert.ok(receipt(run(single),0),'single low-star parent control must still project')
 for(const [name,rows] of [
  ['matching-first',plan(t2.parent,t2.lv,t3.parent,t3.lv)],
  ['matching-second',plan(t3.parent,t3.lv,t2.parent,t2.lv)],
 ]){
  const f=fixture({star:2,rank:t2.rank,rows}),res=run(f)
  assert.equal(receipt(res,0),undefined,name)
  assert.equal(res.engineExperiment.applied.some(isSwiftLowStarReceipt),false,name)
  const stock=simulate4(...f.p,model,1,{trace:true})
  assert.deepEqual(res.trace,stock.trace,name)
 }
})

test('receipt validator rejects tampered shapes',()=>{
 const rc=receipt(run(fixture({star:2})),0)
 assert.equal(isSwiftLowStarReceipt(rc),true)
 assert.match(rc.sourceNote,/WL-385 Dot board block note 2026-12-23T10:05:26\+00:00/)
 assert.match(rc.sourceNote,/source formula 0\/1 star intercept1\.546,2\/3 1\.609,4\/5 2\.107/)
 assert.match(rc.sourceNote,/Not independently cross-checked against the 1\.0\.328 tables_lua bullet_damage_rate/)
 for(const tamper of [
  {kind:'swift-low-star-parent',star:3},
  {skillId:501555},
  {skillLv:6},
  {weapon:9},
  {donorRatio:3},
  {clockMs:9090},
  {attackStackStep:.10,star:1,skillId:501551},
  {attackStackStep:.05,star:0,skillId:501550},
  {children:[]},
  {children:[501562,501561,501545]},
  {evidence:'measured'},
  {reportVerified:true},
  {damageRatioFactor:0},
  {sourceNote:''},
  {sourceNote:'measured-from-battle-reports'},
  {sourceNote:undefined},
 ]) assert.equal(isSwiftLowStarReceipt({...rc,...tamper}),false,JSON.stringify(tamper))
 assert.equal(isSwiftLowStarReceipt({...rc,attackStackStep:undefined,star:2}),true)
})

test('both sides and mixed five-star keep isolated receipts and steps',()=>{
 const low=fixture({star:2,side:0}),high=fixture({star:4,side:1})
 const pair={p:[low.p[0],high.p[1]],r:[low.r,high.r]}
 const res=run({...low,p:pair.p}, {openedReports:pair.r})
 assert.equal(receipt(res,0)?.attackStackStep,.05)
 assert.equal(receipt(res,1)?.attackStackStep,.10)
 assert.deepEqual(parentHits(res,TIERS[2].parent,0).slice(0,2).map(e=>e.t),[10000,20000])
 assert.deepEqual(parentHits(res,TIERS[4].parent,1).slice(0,2).map(e=>e.t),[10000,20000])
 const five=fixture({star:5,side:1})
 const mixed={p:[low.p[0],five.p[1]],r:[low.r,five.r]}
 const out=run({...low,p:mixed.p},{openedReports:mixed.r})
 assert.equal(receipt(out,0)?.attackStackStep,.05)
 const fiveReceipt=out.engineExperiment.applied.find(r=>r.kind==='swift-pursuit-parent'&&r.side===1)
 assert.equal(fiveReceipt?.attackStackStep,.10)
 assert.equal(parentHits(out,FIVE,1)[0].t,9090)
})

test('sync/async parity, per-run isolation and V4 fallback for low-star carries',async()=>{
 const f=fixture({star:3,side:0})
 const opts={engineVersion:'v4.1',openedReports:[f.r,f.r],trace:true}
 const sync=run(f,{},model,6),async=await simulate4AsyncWithEngine(...f.p,model,6,opts)
 assert.deepEqual(sync,async)
 const first=run(f,{},model,1),again=run(f,{},model,1)
 assert.deepEqual(first.trace,again.trace)
 const v4=run(f,{engineVersion:'v4'},model,2)
 const stock=simulate4(...f.p,model,2,{trace:true})
 assert.deepEqual(v4,stock)
 assert.equal(v4.trace.some(e=>e.skillId===TIERS[3].parent),false,'V4 does not schedule the low-star parent')
})

test('low-star guard: old 501515 and new 501552 competing replacement parents abstain',()=>{
 const t=TIERS[2]
 // 501515 is the deliberately contradictory old competing parent. The basic and passive
 // slots stay the five-star rows, so this fixture is mixed-rank and proves only the
 // competing-parent abstention.
 const rows=[[BASIC,5,1],[t.parent,t.lv,2],[501515,30,8],[501525,5,3],[501535,1,4],[501560,1,5],[SELF,1,7]]
 const f=fixture({star:2,ew:29,rows})
 const res=run(f)
 assert.equal(receipt(res,0),undefined)
 assert.equal(res.engineExperiment.applied.some(isSwiftLowStarReceipt),false)
 const stock=simulate4(...f.p,model,1,{trace:true})
 assert.deepEqual(res.trace,stock.trace)
})

test('low-star guard: EW10-29 501561 stage contradiction abstains; EW30 and state-only EW10 still project on the mixed-rank fixture',()=>{
 for(const ew of [10,20,29]){
  const f=fixture({star:2,ew})
  const res=run(f)
  assert.equal(receipt(res,0),undefined,'EW'+ew)
  assert.equal(res.engineExperiment.applied.some(isSwiftLowStarReceipt),false,'EW'+ew)
  const stock=simulate4(...f.p,model,1,{trace:true})
  assert.deepEqual(res.trace,stock.trace,'EW'+ew)
 }
 assert.ok(receipt(run(fixture({star:2,ew:30})),0),'EW30 shot projects on the mixed-rank fixture')
 // EW10 state-only carry without the EW20 501560 and without a 501561 shot. The companion
 // slots are still the five-star rows, so this is a mixed-rank damage-math fixture and not a
 // stage-consistent admission claim; the matched hypothetical test below carries that claim.
 const stateRows=[[BASIC,5,1],[TIERS[2].parent,TIERS[2].lv,2],[501525,5,3],[501535,1,4],[SELF,1,7]]
 assert.ok(receipt(run(fixture({star:2,ew:10,rows:stateRows})),0),'EW10 state-only projects on the mixed-rank fixture')
})

test('low-star guard: Lv0 original actor abstains to stock',()=>{
 const f=fixture({star:2,heroLevel:0})
 const res=run(f)
 assert.equal(receipt(res,0),undefined)
 assert.equal(res.engineExperiment.applied.some(isSwiftLowStarReceipt),false)
 const stock=simulate4(...f.p,model,1,{trace:true})
 assert.deepEqual(res.trace,stock.trace)
})

test('low-star guard: carry slot99 abstains; canonical slots still project',()=>{
 const f=fixture({star:2,rows:[[BASIC,5,1],[TIERS[2].parent,TIERS[2].lv,99],[501525,5,3],[501535,1,4],[501560,1,5],[ATTACK,1,6],[SELF,1,7]]})
 const res=run(f)
 assert.equal(receipt(res,0),undefined)
 assert.equal(res.engineExperiment.applied.some(isSwiftLowStarReceipt),false)
 const stock=simulate4(...f.p,model,1,{trace:true})
 assert.deepEqual(res.trace,stock.trace)
 assert.ok(receipt(run(fixture({star:2})),0),'canonical slots control must project on the mixed-rank fixture')
})

test('low-star guard: tampered factor 99 fails receipt math and never displays 9900%',()=>{
 const rc=receipt(run(fixture({star:2})),0)
 assert.ok(rc)
 const tampered={...rc,damageRatioFactor:99,damageRatio:rc.donorRatio*99}
 assert.equal(isSwiftLowStarReceipt(tampered),false)
 assert.equal(isSwiftLowStarReceipt({...rc,damageRatio:rc.damageRatio*1.5}),false)
 for(const lang of ['en','de','zh'])assert.equal(swiftLowStarNotes([tampered],lang).length,0)
})

test('low-star guard: four-star estimate is disclosed as a fixed reference, not level coverage',()=>{
 const factors=[]
 for(const level of [1,5,10,20]){
  const res=run(fixture({star:4,level})),rc=receipt(res,0)
  assert.ok(rc,'star 4 Lv.'+level)
  factors.push(rc.damageRatioFactor)
  for(const lang of ['en','de','zh']){
   const lines=swiftLowStarNotes(res.engineExperiment.applied,lang)
   assert.ok(lines.length>0)
   const re={en:/fixed star-tier reference value/i,de:/fester Sternen-Referenzwert/i,zh:/固定星级参考值/}[lang]
   assert.match(lines[0],re)
  }
 }
 assert.equal(new Set(factors).size,1)
})

// Correctly matched hypothetical carry: rank 12 actor at EW10 with every companion row on
// the same star tier as the parent, basic 501542, parent 501552, passive 501522, 501532,
// plus the 501562 state child and no EW20 501560 and no 501561 shot. This is the separate
// stage-consistent admission assertion; it stays hypothetical and claims no game eligibility.
test('matched hypothetical rank12 EW10 carry is admitted on both sides',()=>{
 const t=TIERS[2]
 const rows=[[501542,5,1],[t.parent,t.lv,2],[501522,5,3],[501532,1,4],[SELF,1,7]]
 for(const side of [0,1]){
  const f=fixture({star:2,side,ew:10,rank:t.rank,rows})
  const res=run(f),rc=receipt(res,side)
  assert.ok(rc,'side '+side+' matched hypothetical must be admitted')
  assert.equal(isSwiftLowStarReceipt(rc),true)
  assert.deepEqual(rc.children,[SELF])
  const casts=parentHits(res,t.parent,side)
  assert.equal(casts.length,7,'side '+side+' parent casts')
  assert.equal(casts.reduce((a,e)=>a+e.hits.length,0),21,'side '+side+' parent hits')
  const states=res.trace.filter(e=>e.side===side&&e.heroId===HERO&&e.skillId===SELF)
  assert.equal(states.length,7,'side '+side+' state grants')
  assert.equal(res.trace.some(e=>e.side===side&&e.skillId===ATTACK),false,'side '+side+' no 501561 child at EW10')
 }
})
