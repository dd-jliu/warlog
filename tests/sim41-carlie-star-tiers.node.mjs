import test from 'node:test'
import assert from 'node:assert/strict'
import {make,carry,identity,scalar,speed,float} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {builtinModel4,simulate4,loadoutOf,lineUp4} from '../src/sim4.js'
import {isCarlieLowStarReceipt,carlieLowStarNotes,carlieLowStarFactor,projectV41CarlieLowStar} from '../src/sim41-carlie-low-star.js'
import {carlieFollowupNotes} from '../src/sim41-carlie-followup.js'
import {simulationScheduleStatus} from '../src/sim41-basic-star-output.js'

const HERO=50019,FIVE=501905,FOUR=501904
const ids=[50006,50009,50022,50021,50014,50010,50016,50017,50014,50012]
const model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,seed:11,cap:78}
// Declared 1.0.328 source tiers (rows 501900-501903): dr 1/1.3/1.7/2.2 against
// the five-star dr 3.7. Tiers replace, never sum; 501904 is fitted noise (n=7).
const TIERS={
 0:{rank:1,parent:501900,lv:1,dr:1},
 1:{rank:6,parent:501901,lv:1,dr:1.3},
 2:{rank:11,parent:501902,lv:5,dr:1.7},
 3:{rank:16,parent:501903,lv:10,dr:2.2},
 // Non-projected rows: 4★ 501904 (declared rank 21, max skill level 20) is
 // fitted noise (n=7); 5★ 501905 (rank 26, max level 30) is the fitted donor.
 4:{rank:21,parent:FOUR,lv:20},
 5:{rank:26,parent:FIVE,lv:30},
}
const FIVE_DR=3.7,FIVE_RATIO=0.6819178847484825
const factor=dr=>dr/FIVE_DR
function fixture({side=0,star=0,level=null,rank=null,rows=null,slot=3,heroLevel=150}={}) {
 const t=TIERS[star]
 if(!t)throw new RangeError('fixture: unknown star '+star)
 const j=side*5+slot-1, lv=level??t.lv
 const list=rows??[[t.parent,lv,1]]
 const bytes=make({j,heroId:HERO,unitIds:ids,mode:8,rank:rank??t.rank,opening:identity(0,0,0),
  hpOffset:10000000,fields:scalar(2,heroLevel),carries:list.flatMap(s=>carry(...s)),effect:speed(float(2,1000),50015)})
 const r=read(bytes,{openingWire:true}),p=r.sides.map((_,k)=>toPlayer(r,k))
 return {r,p,side,slot}
}
const run=(f,opts={},m=model,n=1)=>simulate4WithEngine(...f.p,m,n,
 {engineVersion:'v4.1',trace:true,openedReports:[f.r,f.r],...opts})
const receipt=(x,side=0)=>x.engineExperiment?.applied?.find(t=>t.kind==='carlie-low-star-normal'&&t.side===side)
const relative=(actual,expected)=>assert.ok(Math.abs(actual-expected)<=Math.max(1,Math.abs(expected))*1e-10,actual+' vs '+expected)
const near=(a,b)=>Math.abs(a-b)<=1e-12
const parentHits=(res,skillId,side=0)=>res.trace.filter(e=>e.side===side&&e.heroId===HERO&&e.skillId===skillId&&e.hits.length)

let cachedDonor
function donorFirst() {
 if(cachedDonor!==undefined)return cachedDonor
 const hit=parentHits(run(fixture({star:5})),FIVE)[0].hits[0].damage
 cachedDonor=hit
 return hit
}

test('five-star 501905 is the fitted donor; 501904 noise is never a donor or projected',()=>{
 const donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 assert.equal(donor.id,FIVE);assert.equal(donor.ratio,FIVE_RATIO)
 assert.equal(donor.at,1000);assert.equal(donor.every,1000);assert.equal(donor.enemyCount,1)
 assert.equal(donor.rule,null);assert.equal(donor.shield,null);assert.deepEqual(donor.buffs,[])
 assert.deepEqual(donor.slots,{1:831,2:535,3:42,4:29,5:33});assert.equal(donor.gorilla,35)
 assert.equal(donor.state.dealt,1.1235);assert.equal(donor.state.taken,0.3708)
 assert.equal(donor.state.staticDealt,1.2685);assert.equal(donor.state.countered,0.0692)
 assert.equal(carlieLowStarFactor(FIVE),null)
 assert.equal(carlieLowStarFactor(FOUR),null)
 for(const [id,t] of Object.entries(TIERS)) {
  if(t.dr===undefined)continue
  assert.ok(near(carlieLowStarFactor(t.parent),factor(t.dr)),id)
 }
 // The fitted 501904 model row is untouched: same ratio and same V4/V4.1 trace.
 const four=loadoutOf({id:HERO,skills:[{skillId:FOUR,skillLv:20}]})[0]
 assert.equal(four.ratio,0.1043)
 const f=fixture({star:4})
 // The 4★ roster really carries 501904 at its declared rank/max level, not the 5★ 501905 template.
 const rawFour=f.p[0].heroes[2]
 assert.equal(rawFour.star,21)
 assert.deepEqual(rawFour.skills,[{skillId:FOUR,skillLv:20,slot:1}])
 const v41=run(f),v4=run(f,{engineVersion:'v4'})
 assert.equal(receipt(v41,0),undefined)
 assert.equal(v41.engineExperiment.applied.some(isCarlieLowStarReceipt),false)
 assert.deepEqual(v41.trace,v4.trace)
 assert.ok(parentHits(v41,FOUR).length>0,'4-star 501904 casts must remain in the stock trace')
 assert.equal(v41.trace.filter(e=>e.heroId===HERO).every(e=>e.skillId===FOUR),true)
})

test('five-star 501905 is untouched: fitted ratio is final, no low-star receipt, V4.1 equals V4',()=>{
 const f=fixture({star:5}),v41=run(f),v4=run(f,{engineVersion:'v4'})
 assert.equal(receipt(v41,0),undefined)
 assert.equal(v41.engineExperiment.applied.some(isCarlieLowStarReceipt),false)
 assert.deepEqual(v41.trace,v4.trace)
 const a=parentHits(v41,FIVE)[0],b=parentHits(v4,FIVE)[0]
 assert.equal(a.t,1000);assert.equal(b.t,1000)
 assert.equal(a.hits[0].damage,b.hits[0].damage,'five-star fitted ratio must not receive a tier factor')
 assert.ok(a.hits[0].damage>0)
 assert.ok(donorFirst()>0)
})

for (const star of [0,1,2,3]) test('tier '+star+': declared 1000 ms normal clock, tier-replaced damage ratio, no child',()=>{
 const t=TIERS[star],f=fixture({star}),res=run(f),rc=receipt(res,0)
 assert.ok(rc,'expected low-star receipt');assert.equal(isCarlieLowStarReceipt(rc),true)
 assert.equal(rc.skillId,t.parent);assert.equal(rc.star,star);assert.equal(rc.skillLv,t.lv)
 assert.equal(rc.slot,3);assert.equal(rc.donorRatio,FIVE_RATIO);assert.equal(rc.clockMs,1000)
 assert.equal(rc.parentScheduled,true)
 assert.equal(rc.evidence,'skill-table-estimate');assert.equal(rc.reportVerified,false)
 assert.equal(rc.sourceVersion,'1.0.328')
 assert.match(rc.sourceNote,/fitted 5-star 501905 ratio 0\.6819178847484825/)
 assert.match(rc.sourceNote,/Skill-table estimate, not report-confirmed/)
 assert.ok(near(rc.damageRatioFactor,t.dr/FIVE_DR),'tier factor '+rc.damageRatioFactor)
 relative(rc.damageRatio,FIVE_RATIO*t.dr/FIVE_DR)
 // Explicitly not an accumulated tier.
 if(star===3)assert.ok(rc.damageRatioFactor<(1+1.3+1.7)/FIVE_DR)
 const parents=parentHits(res,t.parent)
 assert.ok(parents.length>=6)
 assert.deepEqual(parents.slice(0,6).map(e=>e.t),[1000,2000,3000,4000,5000,6000])
 for(const e of parents.slice(0,6)){assert.equal(e.hits.length,1);assert.ok(e.hits.every(h=>h.hpAfter>0))}
 assert.equal(res.trace.filter(e=>e.heroId===HERO).every(e=>e.skillId===t.parent),true,
  'no buff, marker or child event may be projected')
 relative(parents[0].hits[0].damage,donorFirst()*t.dr/FIVE_DR)
})

test('projection adds exactly one normal skill with donor slots/state and no buffs or shield',()=>{
 const f=fixture({star:2})
 const rawHero=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
 assert.equal(unit.skills.length,0)
 const out=projectV41CarlieLowStar(rawHero,unit,2)
 assert.ok(out.receipt);assert.equal(out.reason,null)
 assert.equal(out.unit.skills.length,1)
 const ps=out.unit.skills[0],donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 assert.equal(ps.id,501902);assert.equal(ps.at,1000);assert.equal(ps.every,1000)
 relative(ps.ratio,FIVE_RATIO*1.7/FIVE_DR)
 assert.equal(ps.enemyCount,1);assert.equal(ps.rule,null);assert.equal(ps.shield,null)
 assert.deepEqual(ps.buffs,[]);assert.deepEqual(ps.slots,donor.slots);assert.equal(ps.gorilla,donor.gorilla)
 assert.deepEqual(ps.state,donor.state)
 // A second call on the already-projected unit abstains (parent already scheduled).
 const again=projectV41CarlieLowStar(rawHero,out.unit,2)
 assert.equal(again.receipt,null);assert.equal(again.reason,'carlie-low-star-parent-already-scheduled')
})

test('two different low-star parents abstain even when rank matches one band',()=>{
 const t2=TIERS[2],t3=TIERS[3]
 const plan=(first,fl,second,sl)=>[[first,fl,1],[second,sl,2],[501910,1,3]]
 const single=fixture({star:2,rows:[[t2.parent,t2.lv,1]]})
 assert.ok(receipt(run(single),0),'single low-star parent control must still project')
 for(const [name,rows] of [
  ['matching-first',plan(t2.parent,t2.lv,t3.parent,t3.lv)],
  ['matching-second',plan(t3.parent,t3.lv,t2.parent,t2.lv)],
 ]){
  const f=fixture({star:2,rank:t2.rank,rows}),res=run(f)
  assert.equal(receipt(res,0),undefined,name)
  assert.equal(res.engineExperiment.applied.some(isCarlieLowStarReceipt),false,name)
  const stock=simulate4(...f.p,model,1,{trace:true})
  assert.deepEqual(res.trace,stock.trace,name)
 }
})

test('unverified low-star casts abstain to the stock forecast',()=>{
 const cases=[
  ['too-high-level',{star:2,level:6}],
  ['too-high-level-1star',{star:1,level:2}],
  ['wrong-rank-low',{star:2,rank:6}],
  ['wrong-rank-high',{star:3,rank:21}],
  ['zero-star-rank-low',{star:0,rank:0}],
  ['no-parent',{star:2,rows:[[501910,1,1]]}],
  ['both-parents',{star:2,rows:[[501902,5,1],[501903,10,2]]}],
  ['low-plus-five',{star:2,rows:[[501902,5,1],[FIVE,30,2]]}],
  ['low-plus-four',{star:2,rows:[[501902,5,1],[FOUR,20,2]]}],
  ['unknown-carry',{star:2,rows:[[501902,5,1],[999999,1,2]]}],
  ['duplicate-skill',{star:2,rows:[[501902,5,1],[501902,5,2]]}],
  ['duplicate-slot',{star:2,rows:[[501902,5,1],[501910,1,1]]}],
  ['zero-skill-level',{star:2,rows:[[501902,0,1]]}],
 ]
 for(const [name,opts] of cases){
  const f=fixture(opts),res=run(f)
  assert.equal(receipt(res,0),undefined,name)
  assert.equal(res.engineExperiment.applied.some(isCarlieLowStarReceipt),false,name)
  const stock=simulate4(...f.p,model,1,{trace:true})
  assert.deepEqual(res.trace,stock.trace,name)
  // Stock keeps the low-star parent out of the compiled schedule.
  const status=simulationScheduleStatus([f.p[0],f.p[1]],res.engineExperiment)
  const carried=f.p[0].heroes[f.slot-1].skills.find(s=>s.skillId>=501900&&s.skillId<=501905)?.skillId
  if(carried)assert.equal(status[0][f.slot-1].omitted.includes(carried),true,name)
 }
})

test('schedule status includes the projected low-star normal; omitted without it',()=>{
 const f=fixture({star:2})
 const admitted=run(f)
 const sched=simulationScheduleStatus([f.p[0],f.p[1]],admitted.engineExperiment)
 assert.equal(sched[0][2].scheduled,true)
 assert.equal(sched[0][2].omitted.includes(501902),false)
 const g=fixture({star:2,rank:6})
 const abstain=run(g)
 const sched2=simulationScheduleStatus([g.p[0],g.p[1]],abstain.engineExperiment)
 assert.equal(sched2[0][2].omitted.includes(501902),true)
})

for (const lang of ['en','de','zh']) test('notes are complete for low tiers: '+lang,()=>{
 const cases=[
  {star:0,re:{en:/27\.03% of the five-star damage ratio; star tiers replace, never add \(skill-table estimate\)/,
   de:/27\.03 % des 5-Sterne-Schadensverhältnisses; Sternstufen ersetzen, addieren nie/,
   zh:/27\.03%.*星级层级替换而不累加.*技能表估算/}},
  {star:2,re:{en:/Star 2 normal \(skill Lv\.5\): 45\.95% of the five-star damage ratio/,
   de:/Standardangriff mit 2 Sternen \(Skill-Stufe 5\): 45\.95 %/,
   zh:/2星普攻（技能等级5）：五星伤害系数的45\.95%/}},
  {star:3,re:{en:/59\.46% of the five-star damage ratio/,
   de:/59\.46 % des 5-Sterne-Schadensverhältnisses/,
   zh:/59\.46%.*星级层级替换而不累加/}},
 ]
 for(const {star,re} of cases){
  const res=run(fixture({star})),applied=res.engineExperiment.applied
  const lines=carlieFollowupNotes(applied,lang)
  assert.ok(lines.length>0)
  assert.equal(carlieLowStarNotes(applied,lang).length,lines.length)
  assert.match(lines.find(s=>re[lang].test(s))??'',re[lang])
 }
})

test('receipt validator rejects tampered shapes',()=>{
 const rc=receipt(run(fixture({star:2})),0)
 assert.equal(isCarlieLowStarReceipt(rc),true)
 for(const tamper of [
  {kind:'carlie-followup-parent'},
  {skillId:501904,star:4,skillLv:20},
  {skillId:501905,star:5,skillLv:30},
  {star:3},
  {skillLv:6},
  {slot:0},
  {slot:6},
  {heroId:50015},
  {side:2},
  {donorRatio:3},
  {clockMs:9090},
  {parentScheduled:false},
  {evidence:'measured'},
  {reportVerified:true},
  {damageRatioFactor:0},
  {damageRatio:0},
  {sourceVersion:'1.0.301'},
  {sourceNote:''},
  {sourceNote:'measured-from-battle-reports'},
  {sourceNote:undefined},
 ]) assert.equal(isCarlieLowStarReceipt({...rc,...tamper}),false,JSON.stringify(tamper))
})

test('both sides and mixed five-star keep isolated receipts',()=>{
 const low=fixture({star:0,side:0}),high=fixture({star:3,side:1})
 const pair={p:[low.p[0],high.p[1]],r:[low.r,high.r]}
 const res=run({...low,p:pair.p},{openedReports:pair.r})
 assert.equal(receipt(res,0)?.skillId,501900);assert.equal(receipt(res,0)?.star,0)
 assert.equal(receipt(res,1)?.skillId,501903);assert.equal(receipt(res,1)?.star,3)
 assert.deepEqual(parentHits(res,501900,0).slice(0,2).map(e=>e.t),[1000,2000])
 assert.deepEqual(parentHits(res,501903,1).slice(0,2).map(e=>e.t),[1000,2000])
 const five=fixture({star:5,side:1})
 const mixed={p:[low.p[0],five.p[1]],r:[low.r,five.r]}
 const out=run({...low,p:mixed.p},{openedReports:mixed.r})
 assert.equal(receipt(out,0)?.skillId,501900)
 assert.equal(receipt(out,1),undefined)
 assert.equal(out.engineExperiment.applied.some(r=>r.kind==='carlie-low-star-normal'&&r.side===1),false)
 assert.equal(parentHits(out,FIVE,1)[0].t,1000)
 assert.ok(parentHits(out,FIVE,1)[0].hits[0].damage>0)
 assert.equal(parentHits(out,501900,0)[0].t,1000)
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
 assert.ok(run(f).trace.some(e=>e.skillId===TIERS[3].parent&&e.t===1000))
})

test('low-star guard: Lv0 original actor abstains to stock',()=>{
 const f=fixture({star:2,heroLevel:0})
 const res=run(f)
 assert.equal(receipt(res,0),undefined)
 assert.equal(res.engineExperiment.applied.some(isCarlieLowStarReceipt),false)
 const stock=simulate4(...f.p,model,1,{trace:true})
 assert.deepEqual(res.trace,stock.trace)
})

test('low-star guard: carry slot99 abstains; canonical slot1 still projects',()=>{
 const f=fixture({star:2,rows:[[501902,5,99]]})
 const res=run(f)
 assert.equal(receipt(res,0),undefined)
 assert.equal(res.engineExperiment.applied.some(isCarlieLowStarReceipt),false)
 const stock=simulate4(...f.p,model,1,{trace:true})
 assert.deepEqual(res.trace,stock.trace)
 assert.ok(receipt(run(fixture({star:2})),0),'legal slot1 control must project')
})

test('low-star guard: tampered factor 99 fails receipt math and never displays 9900%',()=>{
 const rc=receipt(run(fixture({star:2})),0)
 assert.ok(rc)
 const tampered={...rc,damageRatioFactor:99,damageRatio:rc.donorRatio*99}
 assert.equal(isCarlieLowStarReceipt(tampered),false)
 for(const lang of ['en','de','zh'])assert.equal(carlieLowStarNotes([tampered],lang).length,0)
 assert.equal(carlieFollowupNotes([tampered],'en').some(s=>/9900/.test(s)),false)
})

test('low-star guard: notes disclose a fixed reference rather than level coverage',()=>{
 for(const lang of ['en','de','zh']){
  const lines=carlieLowStarNotes(run(fixture({star:3})).engineExperiment.applied,lang)
  assert.ok(lines.length>0)
  const re={en:/fixed star-tier reference value/i,de:/fester Sternen-Referenzwert/i,zh:/固定星级参考值/}[lang]
  assert.match(lines[0],re)
 }
})
