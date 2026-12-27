// WL-414: Carlie base Inferno Blaze 501910-501914 V4.1 table projection.
// Synthetic gold17-support-opening fixtures only; no real report is read.
import test from 'node:test'
import assert from 'node:assert/strict'
import {make,carry,identity,scalar,speed,float} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {builtinModel4,simulate4,loadoutOf,lineUp4} from '../src/sim4.js'
import {skillOf} from '../src/skillmodel.js'
import {heroSkills} from '../src/dict/heroskills.js'
import {isCarlieInfernoBlazeLowStarReceipt,carlieInfernoBlazeLowStarNotes,carlieInfernoBlazeLowStarFactor,projectV41CarlieInfernoBlazeLowStar,hasCarlieInfernoBlazeFittedDamageModel} from '../src/sim41-carlie-inferno-blaze-low-star.js'
import {isCarlieLowStarReceipt} from '../src/sim41-carlie-low-star.js'
import {v41CarlieInfernoBlazeLowStarNotes,simulationScheduleStatus} from '../src/sim41-basic-star-output.js'

const HERO=50019,FIVE=501915,KIND='carlie-inferno-blaze-low-star-tactic'
const ids=[50006,50009,50022,50021,50014,50010,50016,50017,50014,50012]
const model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,seed:11,cap:78}
// Declared 1.0.328 source tiers (rows 501910-501915): dr 1/1.3/1.3/1.7/1.7/2.2
// against the five-star dr 2.2. Tiers replace, never sum.
const TIERS={
 0:{rank:1,parent:501910,lv:1,dr:1},
 1:{rank:6,parent:501911,lv:1,dr:1.3},
 2:{rank:11,parent:501912,lv:5,dr:1.3},
 3:{rank:16,parent:501913,lv:10,dr:1.7},
 4:{rank:21,parent:501914,lv:20,dr:1.7},
 // Non-projected row: 5★ 501915 (declared rank 26, max skill level 30) is the
 // fitted donor.
 5:{rank:26,parent:FIVE,lv:30},
}
const FIVE_DR=2.2,FIVE_RATIO=0.746,CLOCK=10000
const factor=dr=>dr/FIVE_DR
function fixture({side=0,star=0,level=null,rank=null,rows=null,slot=3,heroLevel=150,weapon=0}={}) {
 const t=TIERS[star]
 if(!t)throw new RangeError('fixture: unknown star '+star)
 const j=side*5+slot-1, lv=level??t.lv
 const list=rows??[[t.parent,lv,2]]
 const bytes=make({j,heroId:HERO,unitIds:ids,mode:8,rank:rank??t.rank,opening:identity(weapon,0,0),
  hpOffset:10000000,fields:scalar(2,heroLevel),carries:list.flatMap(s=>carry(...s)),effect:speed(float(2,1000),50015)})
 const r=read(bytes,{openingWire:true}),p=r.sides.map((_,k)=>toPlayer(r,k))
 return {r,p,side,slot}
}
const run=(f,opts={},m=model,n=1)=>simulate4WithEngine(...f.p,m,n,
 {engineVersion:'v4.1',trace:true,openedReports:[f.r,f.r],...opts})
const stock=f=>simulate4(...f.p,model,1,{trace:true})
const receipt=(x,side=0)=>x.engineExperiment?.applied?.find(t=>t.kind===KIND&&t.side===side)
const relative=(actual,expected)=>assert.ok(Math.abs(actual-expected)<=Math.max(1,Math.abs(expected))*1e-10,actual+' vs '+expected)
const near=(a,b)=>Math.abs(a-b)<=1e-12
const parentHits=(res,skillId,side=0)=>res.trace.filter(e=>e.side===side&&e.heroId===HERO&&e.skillId===skillId&&e.hits.length)

let cachedDonor
function donorFirst() {
 if(cachedDonor!==undefined)return cachedDonor
 cachedDonor=parentHits(run(fixture({star:5})),FIVE)[0].hits[0].damage
 return cachedDonor
}
const rawOf=f=>f.p[f.side].heroes[f.slot-1]
const unitOf=f=>lineUp4(f.p[f.side])[f.slot-1]

test('source table: six declared tiers, a 10000 ms clock, no fitted lower-star model',()=>{
 const src=heroSkills[HERO].skills
 for(const [star,t] of Object.entries(TIERS)){
  const row=src.find(s=>s.id===t.parent)
  assert.ok(row,'row '+t.parent)
  assert.equal(row.g,501910);assert.equal(row.s??0,Number(star))
  assert.equal(row.nr,t.rank);assert.equal(row.ml,t.lv)
  assert.equal(row.at,1);assert.equal(row.iv,CLOCK);assert.equal(row.cd,CLOCK)
  assert.equal(row.rg,40);assert.equal(row.pr,2);assert.equal(row.dt,6);assert.equal(row.oc,'4')
  assert.equal(row.na,undefined,'a tactic, not a normal')
  // The declared same-rank enemy marker on every tier (not projected).
  assert.equal(row.bf,String(t.parent));assert.equal(row.bc,'1')
  if(t.dr!==undefined)assert.equal(row.dr,t.dr)
  assert.equal(hasCarlieInfernoBlazeFittedDamageModel(t.parent),star==='5',String(t.parent))
 }
 // The EW10 replacement family carries the same clock and dr ladder but its own
 // marker and description parameters; it is a separate family.
 const ew=src.find(s=>s.id===501955)
 assert.equal(ew.g,501950);assert.equal(ew.bf,'501920');assert.equal(ew.iv,CLOCK)
})

test('five-star 501915 is a small fitted sample with no measured repeat interval',()=>{
 const m=skillOf(FIVE)
 assert.equal(m.casts,3);assert.equal(m.casters,3);assert.equal(m.castsWithDamage,3)
 assert.equal(m.intervalMs,null);assert.equal(m.firstCastMs,9090);assert.equal(m.burst,1)
 assert.equal(m.damageOverAttack.n,13);assert.equal(m.damageOverAttack.median,FIVE_RATIO)
 const donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 assert.equal(donor.id,FIVE);assert.equal(donor.ratio,FIVE_RATIO)
 assert.equal(donor.at,9090);assert.equal(donor.every,Infinity,'no measured repeat interval')
 assert.equal(donor.enemyCount,6);assert.equal(donor.gorilla,3);assert.equal(donor.rule,null)
 assert.equal(donor.shield,null);assert.deepEqual(donor.buffs,[])
 assert.deepEqual(donor.slots,{1:3,2:3,3:3,4:3,5:2})
 assert.deepEqual(donor.state,{dealt:1.0923,taken:0.5842,staticDealt:1.1527,countered:0})
 for(const id of [501910,501911,501912,501913,501914,501915])assert.equal(carlieInfernoBlazeLowStarFactor(id),id===FIVE?null:factor(TIERS[Object.keys(TIERS).find(k=>TIERS[k].parent===id)].dr))
})

test('five-star 501915 is untouched: one fitted cast at 9090 ms, no receipt, V4.1 equals V4',()=>{
 const f=fixture({star:5}),v41=run(f),v4=run(f,{engineVersion:'v4'})
 assert.equal(receipt(v41,0),undefined)
 assert.equal(v41.engineExperiment.applied.some(isCarlieInfernoBlazeLowStarReceipt),false)
 assert.deepEqual(v41.trace,v4.trace)
 const casts=parentHits(v41,FIVE)
 assert.equal(casts.length,1,'the fitted donor has no repeat interval')
 assert.equal(casts[0].t,9090)
 assert.equal(casts[0].hits.length,5)
 assert.ok(casts[0].hits.every(h=>h.damage>0))
 assert.ok(donorFirst()>0)
})

test('V4 never schedules a lower tier',()=>{
 for(const star of [0,1,2,3,4]){
  const f=fixture({star}),v4=run(f,{engineVersion:'v4'})
  assert.equal(receipt(v4,0),undefined,String(star))
  assert.deepEqual(v4.trace,stock(f).trace,'star '+star)
  assert.equal(v4.trace.some(e=>e.skillId===TIERS[star].parent),false)
 }
})

for (const star of [0,1,2,3,4]) test('tier '+star+': declared 10000 ms clock, tier-replaced damage ratio, real damage, no child or marker',()=>{
 const t=TIERS[star],f=fixture({star}),res=run(f),rc=receipt(res,0)
 assert.ok(rc,'expected low-star receipt');assert.equal(isCarlieInfernoBlazeLowStarReceipt(rc),true)
 assert.equal(rc.skillId,t.parent);assert.equal(rc.star,star);assert.equal(rc.skillLv,t.lv)
 assert.equal(rc.slot,3);assert.equal(rc.weapon,0);assert.equal(rc.donorRatio,FIVE_RATIO);assert.equal(rc.clockMs,CLOCK)
 assert.equal(rc.parentScheduled,true)
 assert.equal(rc.evidence,'skill-table-estimate');assert.equal(rc.reportVerified,false)
 assert.equal(rc.sourceVersion,'1.0.328')
 assert.match(rc.sourceNote,/fitted 5-star 501915 ratio 0\.746/)
 assert.match(rc.sourceNote,/no measured repeat interval/)
 assert.match(rc.sourceNote,/Skill-table estimate, not report-confirmed/)
 assert.ok(near(rc.damageRatioFactor,t.dr/FIVE_DR),'tier factor '+rc.damageRatioFactor)
 relative(rc.damageRatio,FIVE_RATIO*t.dr/FIVE_DR)
 // Explicitly not an accumulated tier.
 assert.ok(rc.damageRatioFactor<(1+1.3+1.3+1.7+1.7)/FIVE_DR)
 const parents=parentHits(res,t.parent)
 assert.ok(parents.length>=6)
 assert.deepEqual(parents.slice(0,6).map(e=>e.t),[10000,20000,30000,40000,50000,60000])
 for(const e of parents.slice(0,6)){
  assert.equal(e.hits.length,5)
  assert.ok(e.hits.every(h=>h.damage>0&&h.hpAfter>0))
  // Real damage: the five-star first hit scaled by the declared tier factor.
  for(const h of e.hits)relative(h.damage,donorFirst()*t.dr/FIVE_DR)
 }
 assert.equal(res.trace.filter(e=>e.heroId===HERO).every(e=>e.skillId===t.parent),true,
  'no buff, marker or child event may be projected')
 // The projected clock is the source-table 10000 ms, not the fitted 9090 ms.
 assert.equal(parents.some(e=>e.t===9090),false)
})

test('projection adds exactly one tactic skill with donor slots/state and no buffs, shield or child',()=>{
 const f=fixture({star:2})
 const rawHero=rawOf(f),unit=unitOf(f)
 assert.equal(unit.skills.length,0)
 const out=projectV41CarlieInfernoBlazeLowStar(rawHero,unit,2)
 assert.ok(out.receipt);assert.equal(out.reason,null)
 assert.equal(out.unit.skills.length,1)
 const ps=out.unit.skills[0],donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 assert.equal(ps.id,501912);assert.equal(ps.at,CLOCK);assert.equal(ps.every,CLOCK)
 relative(ps.ratio,FIVE_RATIO*1.3/FIVE_DR)
 assert.equal(ps.enemyCount,6);assert.equal(ps.rule,null);assert.equal(ps.shield,null)
 assert.deepEqual(ps.buffs,[]);assert.deepEqual(ps.slots,donor.slots);assert.equal(ps.gorilla,donor.gorilla)
 assert.deepEqual(ps.state,donor.state)
 // A second call on the already-projected unit abstains (parent already scheduled).
 const again=projectV41CarlieInfernoBlazeLowStar(rawHero,out.unit,2)
 assert.equal(again.receipt,null);assert.equal(again.reason,'carlie-inferno-blaze-low-star-parent-already-scheduled')
})

test('weapon 0-9 is valid; EW10+ abstains to the stock forecast',()=>{
 const f=fixture({star:2}),raw=rawOf(f),unit=unitOf(f)
 for(const w of [0,1,5,9]){
  const r=projectV41CarlieInfernoBlazeLowStar({...raw,weapon:w},unit,2)
  assert.equal(r.reason,null,'weapon '+w)
 }
 for(const w of [10,20,30]){
  const r=projectV41CarlieInfernoBlazeLowStar({...raw,weapon:w},unit,2)
  assert.equal(r.reason,'unverified-carlie-inferno-blaze-low-star-weapon','weapon '+w)
  const g=fixture({star:2,weapon:w}),res=run(g)
  assert.equal(receipt(res,0),undefined,'weapon '+w)
  assert.deepEqual(res.trace,stock(g).trace,'weapon '+w)
 }
})

test('the base family and the EW10 replacement family are mutually exclusive',()=>{
 const f=fixture({star:2}),raw=rawOf(f),unit=unitOf(f)
 const competing='missing-or-competing-carlie-inferno-blaze-low-star-parent'
 // Carrying any 501950-family row alongside the base tactic contradicts the
 // replacement premise.
 for(const [name,rows] of [
  ['ew-parent',[[501912,5,2],[501955,30,3]]],
  ['ew-low-parent',[[501912,5,2],[501953,10,3]]],
  ['two-low-parents',[[501912,5,2],[501913,10,3]]],
  ['low-plus-five',[[501912,5,2],[FIVE,30,3]]],
 ]){
  const r=projectV41CarlieInfernoBlazeLowStar({...raw,skills:rows.map(([skillId,skillLv,slot])=>({skillId,skillLv,slot}))},unit,2)
  assert.equal(r.receipt,null,name)
  assert.equal(r.reason,competing,name)
  const g=fixture({star:2,rows}),res=run(g)
  assert.equal(receipt(res,0),undefined,name)
  assert.deepEqual(res.trace,stock(g).trace,name)
 }
 // An already scheduled five-star or EW replacement on the unit also abstains.
 for(const [name,skills] of [['five-scheduled',[{id:FIVE}]],['ew-scheduled',[{id:501955}]],['base-scheduled',[{id:501911}]]]){
  const r=projectV41CarlieInfernoBlazeLowStar(raw,{...unit,skills},2)
  assert.equal(r.reason,'carlie-inferno-blaze-low-star-parent-already-scheduled',name)
 }
})

test('the low-star tactic coexists with the low-star normal on the same hero',()=>{
 const f=fixture({star:2,rows:[[501902,5,1],[501912,5,2]]}),res=run(f)
 const tactic=receipt(res,0),normal=res.engineExperiment.applied.find(t=>t.kind==='carlie-low-star-normal'&&t.side===0)
 assert.equal(tactic?.skillId,501912);assert.equal(normal?.skillId,501902)
 assert.equal(isCarlieInfernoBlazeLowStarReceipt(tactic),true)
 assert.equal(isCarlieLowStarReceipt(normal),true)
 assert.deepEqual(parentHits(res,501912).slice(0,2).map(e=>e.t),[10000,20000])
 assert.deepEqual(parentHits(res,501902).slice(0,2).map(e=>e.t),[1000,2000])
})

test('unverified low-star carries abstain to the stock forecast',()=>{
 const cases=[
  ['too-high-level',{star:2,level:6}],
  ['too-high-level-1star',{star:1,level:2}],
  ['wrong-rank-low',{star:2,rank:6}],
  ['wrong-rank-high',{star:3,rank:21}],
  ['zero-star-rank-low',{star:0,rank:0}],
  ['five-star-rank',{star:4,rank:26}],
  ['no-parent',{star:2,rows:[[501905,30,2]]}],
  ['wrong-slot-1',{star:2,rows:[[501912,5,1]]}],
  ['wrong-slot-3',{star:2,rows:[[501912,5,3]]}],
  ['unknown-carry',{star:2,rows:[[501912,5,2],[999999,1,3]]}],
  ['duplicate-skill',{star:2,rows:[[501912,5,2],[501912,5,3]]}],
  ['duplicate-slot',{star:2,rows:[[501912,5,2],[501905,30,2]]}],
  ['zero-skill-level',{star:2,rows:[[501912,0,2]]}],
  ['slot99',{star:2,rows:[[501912,5,99]]}],
  ['hero-level-0',{star:2,heroLevel:0}],
 ]
 for(const [name,opts] of cases){
  const f=fixture(opts),res=run(f)
  assert.equal(receipt(res,0),undefined,name)
  assert.equal(res.engineExperiment.applied.some(isCarlieInfernoBlazeLowStarReceipt),false,name)
  assert.deepEqual(res.trace,stock(f).trace,name)
  const status=simulationScheduleStatus([f.p[0],f.p[1]],res.engineExperiment)
  // A carried lower tier stays out of the compiled stock schedule.
  const carried=opts.rows?.[0]?.[0]??TIERS[opts.star].parent
  if(carried>=501910&&carried<=501914)assert.equal(status[0][f.slot-1].omitted.includes(carried),true,name)
 }
})

test('schedule status includes the projected low-star tactic; omitted without it',()=>{
 const f=fixture({star:2})
 const admitted=run(f)
 const sched=simulationScheduleStatus([f.p[0],f.p[1]],admitted.engineExperiment)
 assert.equal(sched[0][f.slot-1].scheduled,true)
 assert.equal(sched[0][f.slot-1].omitted.includes(501912),false)
})

for (const lang of ['en','de','zh']) test('notes disclose the estimate, the unprojected marker and the small donor sample: '+lang,()=>{
 const cases=[
  {star:0,re:{en:/Star 0 tactic \(skill Lv\.1\): 45\.45% of the five-star damage ratio; star tiers replace, never add \(skill-table estimate\)\. Source-table enemy marker \(outgoing energy reduction\) not simulated; five-star donor is a small fitted sample with no measured repeat interval\./,
   de:/Taktik mit 0 Sternen \(Skill-Stufe 1\): 45\.45 % des 5-Sterne-Schadensverhältnisses; Sternstufen ersetzen, addieren nie \(Schätzung aus der Skilltabelle\)\. Gegnermarkierung der Quelltabelle \(Senkung des ausgehenden Energieschadens\) nicht simuliert; der 5-Sterne-Donor ist eine kleine angepasste Stichprobe ohne gemessenes Wiederholungsintervall\./,
   zh:/0星战术（技能等级1）：五星伤害系数的45\.45%；星级层级替换而不累加（技能表估算）。源表敌方标记（降低敌方能量输出）未模拟；五星供体为小样本拟合，且无实测重复间隔。/}},
  {star:2,re:{en:/Star 2 tactic \(skill Lv\.5\): 59\.09% of the five-star damage ratio/,
   de:/Taktik mit 2 Sternen \(Skill-Stufe 5\): 59\.09 % des 5-Sterne-Schadensverhältnisses/,
   zh:/2星战术（技能等级5）：五星伤害系数的59\.09%/}},
  {star:4,re:{en:/Star 4 tactic \(skill Lv\.20\): 77\.27% of the five-star damage ratio/,
   de:/Taktik mit 4 Sternen \(Skill-Stufe 20\): 77\.27 % des 5-Sterne-Schadensverhältnisses/,
   zh:/4星战术（技能等级20）：五星伤害系数的77\.27%/}},
 ]
 const fixed={en:/fixed star-tier reference value/i,de:/fester Sternen-Referenzwert/i,zh:/固定星级参考值/}[lang]
 for(const {star,re} of cases){
  const res=run(fixture({star})),applied=res.engineExperiment.applied
  const lines=v41CarlieInfernoBlazeLowStarNotes(applied,lang)
  assert.equal(lines.length,1,lang+' star '+star)
  assert.equal(carlieInfernoBlazeLowStarNotes(applied,lang).length,1)
  assert.match(lines[0],re[lang])
  assert.match(lines[0],fixed)
  assert.match(lines[0],/^A (Carlie|卡莉) · /)
 }
})

test('receipt validator rejects tampered shapes and never displays a forged tier',()=>{
 const rc=receipt(run(fixture({star:2})),0)
 assert.equal(isCarlieInfernoBlazeLowStarReceipt(rc),true)
 for(const tamper of [
  {kind:'carlie-followup-parent'},
  {kind:'carlie-low-star-normal'},
  {skillId:501915,star:5,skillLv:30},
  {skillId:501955,star:5,skillLv:30},
  {star:3},
  {skillLv:6},
  {slot:0},
  {slot:6},
  {heroId:50015},
  {side:2},
  {weapon:10},
  {weapon:-1},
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
 ]) assert.equal(isCarlieInfernoBlazeLowStarReceipt({...rc,...tamper}),false,JSON.stringify(tamper))
 // A tampered positive factor that still satisfies ratio = donor * factor is
 // rejected by the exact tier math, and no note is produced in any language.
 const tampered={...rc,damageRatioFactor:99,damageRatio:rc.donorRatio*99}
 assert.equal(isCarlieInfernoBlazeLowStarReceipt(tampered),false)
 for(const lang of ['en','de','zh']){
  assert.equal(carlieInfernoBlazeLowStarNotes([tampered],lang).length,0)
  assert.equal(v41CarlieInfernoBlazeLowStarNotes([tampered],lang).length,0)
  assert.equal(carlieInfernoBlazeLowStarNotes([tampered],lang).some(s=>/9900/.test(s)),false)
 }
 // A five-star receipt shape never passes as a lower tier.
 assert.equal(isCarlieInfernoBlazeLowStarReceipt({...rc,skillId:FIVE,star:5,skillLv:30}),false)
})

test('both sides and a mixed five-star keep isolated receipts',()=>{
 const low=fixture({star:0,side:0}),high=fixture({star:3,side:1})
 const pair={p:[low.p[0],high.p[1]],r:[low.r,high.r]}
 const res=run({...low,p:pair.p},{openedReports:pair.r})
 assert.equal(receipt(res,0)?.skillId,501910);assert.equal(receipt(res,0)?.star,0)
 assert.equal(receipt(res,1)?.skillId,501913);assert.equal(receipt(res,1)?.star,3)
 assert.deepEqual(parentHits(res,501910,0).slice(0,2).map(e=>e.t),[10000,20000])
 assert.deepEqual(parentHits(res,501913,1).slice(0,2).map(e=>e.t),[10000,20000])
 const five=fixture({star:5,side:1})
 const mixed={p:[low.p[0],five.p[1]],r:[low.r,five.r]}
 const out=run({...low,p:mixed.p},{openedReports:mixed.r})
 assert.equal(receipt(out,0)?.skillId,501910)
 assert.equal(receipt(out,1),undefined)
 assert.equal(out.engineExperiment.applied.some(r=>r.kind===KIND&&r.side===1),false)
 assert.deepEqual(parentHits(out,FIVE,1).map(e=>e.t),[9090])
 assert.ok(parentHits(out,FIVE,1)[0].hits.every(h=>h.damage>0))
})

test('per-run isolation and V4 fallback for a low-star carry',()=>{
 const f=fixture({star:3,side:0})
 const first=run(f,{},model,1),again=run(f,{},model,1)
 assert.deepEqual(first.trace,again.trace)
 const v4=run(f,{engineVersion:'v4'},model,2)
 assert.deepEqual(v4,simulate4(...f.p,model,2,{trace:true}))
 assert.equal(v4.trace.some(e=>e.skillId===TIERS[3].parent),false,'V4 does not schedule the low-star parent')
 assert.ok(run(f).trace.some(e=>e.skillId===TIERS[3].parent&&e.t===10000))
})
