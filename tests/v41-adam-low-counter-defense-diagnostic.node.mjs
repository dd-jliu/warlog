import test from 'node:test'
import assert from 'node:assert/strict'
import { read, hasNoncombinedOpening } from '../src/read.js'
import { originalOpeningWire, originalOpeningActorLevel, hasTenRegularOpening } from '../src/opening-wire.js'
import { schema } from '../src/schema.js'
import { toPlayer } from '../src/players.js'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { heroSkills } from '../src/dict/heroskills.js'
import { lineUp41 } from '../src/sim41-lucius-aid-shield-window.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { simulate4 as nativeAlpha } from '../src/sim41-core.js'
import { carry,speed,float,identity,scalar } from '../scripts/fixtures/gold17-support-opening.mjs'
import { describeAdamLowCounterDefense as describe, conditionalAdamSelfSensitivity as sensitivity } from '../scripts/v41-adam-low-counter-defense-diagnostic.mjs'

const specs=[[0,1,1,250,5000],[1,6,1,400,6000],[2,11,5,550,6000],
 [3,16,10,700,7000],[4,21,20,850,7000]]
const HERO=50022,STAT=76050,REPORT=1234567890123456789n
const selection=(star,level,rank=1+5*star)=>({heroId:HERO,rank,heroLevel:5,weapon:0,awakening:0,slot:2,
 skillId:502210+star,skillLevel:level})
const assumptions=(level,elapsedMs)=>({markerSkillLevel:level,elapsedMs,orderedAfterGrant:true,
 assumeInitialMarkerAbsent:true,assumeNoCompetingWriter:true,assumeUninterruptedCast:true,sameLivingSelf:true})

// Full source-level matrix, including all 4 low ranks in WL453 + WL334's 3-star control.
for(const [star,rank,cap,base,ms] of specs) test(`source descriptor: ${star} star, ${cap} levels`,()=>{
 for(let r=rank;r<rank+5;r++)for(let level=1;level<=cap;level++) {
  const s=selection(star,level,r),d=describe(s),marker=s.skillId+10
  assert.ok(d);assert.equal(d.markerId,marker);assert.equal(d.nominalBps,base+10*level)
  assert.equal(d.durationMs,ms+60*level);assert.equal(d.firstMs,10000);assert.equal(d.repeatMs,10000)
  assert.equal(d.gameplayScheduled,false);assert.equal(d.reportVerified,false)
  assert.equal(d.startingStatusProven,false)
  assert.deepEqual(d.clauses.filter(c=>c.type===1&&c.position===1),[{
   id:marker,type:1,targetType:4,position:1,count:1,troopFilter:star===4?0:2}])
  assert.deepEqual(d.clauses.filter(c=>c.type===1&&c.position===7),star===4?[{
   id:marker,type:1,targetType:4,position:7,count:3,troopFilter:2}]:[])
  for(const time of [0,d.durationMs-1]) {
   const res=sensitivity(s,assumptions(level,time));assert.ok(res.active)
   assert.equal(res.conditionalIncomingMultiplier,Math.pow(1-d.nominalBps/10000,.098))
  }
  assert.equal(sensitivity(s,assumptions(level,d.durationMs)).conditionalIncomingMultiplier,1)
 }
 const s=selection(star,cap)
 for(const edit of [{weapon:1},{awakening:1},{heroLevel:4},{slot:3},{skillLevel:cap+1},{skillLevel:0},
  {rank:rank-1},{rank:rank+5},{skillId:502250+star},{heroId:50008}]) assert.equal(describe({...s,...edit}),null)
 for(const edit of [{elapsedMs:-1},{orderedAfterGrant:false},{markerSkillLevel:cap+1},{assumeInitialMarkerAbsent:false},
  {assumeNoCompetingWriter:false},{assumeUninterruptedCast:false},{sameLivingSelf:false}])
  assert.equal(sensitivity(s,{...assumptions(cap,0),...edit}),null)
})

const uint=value=>{const out=[];do{out.push((value%128)+(value>=128?128:0));value=Math.floor(value/128)}while(value);return out}
const msg=(tag,bytes)=>[...uint(tag*8+2),...uint(bytes.length),...bytes]
// Authored synthetic originals, never real battle observations. The intentionally
// contradictory time-zero grant shows what the v8 opening receipt cannot identify.
function original(j,star,level,{openingValue,withGrant=false}={}){
 const s=selection(star,level),d=describe(s),active=s.skillId,marker=d.markerId
 const p=[...scalar(1,REPORT),...scalar(2,8),...scalar(20,8),...scalar(23,0)]
 for(let side=0;side<2;side++)p.push(...msg(6,msg(1,[])))
 for(let k=0;k<10;k++){
  const isAdam=k===j,isFoil=k===(j<5?9:4)
  const other=[50006,50007,50008,50009,50016,50017,50018,50019,50020,50021]
  const u=[...scalar(1,isAdam?HERO:isFoil?50010:other[k]),...scalar(2,isAdam?5:150),...scalar(3,k+1),...scalar(16,1),
   ...scalar(7,3000000),...scalar(9,3000000),...identity(0,0,0),...scalar(10,isAdam?s.rank:26),...speed(float(2,0),75750)]
  if(isAdam){u.push(...carry(active-10,level,1),...carry(active,level,2));
   if(openingValue!==undefined)u.push(...speed(float(2,openingValue),STAT))}
  if(isFoil)u.push(...carry(501005,30,1),...speed(float(2,10000),50015))
  p.push(...msg(8,u))
 }
 if(withGrant){
  const change=msg(6,[...scalar(1,marker),...scalar(3,level),...scalar(4,0),...scalar(5,d.durationMs),
    ...msg(2,[...scalar(1,STAT),...float(2,d.nominalBps/10000)])])
  const target=msg(7,[...scalar(1,j+1),...change])
  p.push(...msg(12,msg(2,[...scalar(1,1),...scalar(2,1),...scalar(3,0),...scalar(4,j+1),...scalar(6,active),...target])))
 }
 return read(Uint8Array.from(p),{openingWire:true})
}
const proof=(r,j)=>originalOpeningWire(r,{reportId:r.id,side:Math.floor(j/5),slot:1+j%5,heroId:HERO})

// Verify lack of an original marker inventory in the actual supported schema;
// the effect list stores effect totals/reasons, and buff changes are action deltas.
test('current v8 opening wire cannot certify an empty active marker inventory',()=>{
 const unit=Object.values(schema['.protobuf.LwBattleUnit']).map(x=>x[0])
 assert.ok(unit.includes('effects'))
 assert.ok(!unit.some(name=>/buff|marker|activeStatus/i.test(name)))
 assert.deepEqual(Object.values(schema['.protobuf.BattleEffectInfo']).map(x=>x[0]),['effectId','value','reasons'])
 assert.ok(Object.values(schema['.protobuf.TargetHit']).some(x=>x[0]==='buffChanges'))
 assert.ok(Object.values(schema['.protobuf.UnitBuffChange']).some(x=>x[0]==='buffDuration'))
})

for(const [star,rank,cap] of specs)test(`original ${star}-star exact carry, zero/absent 76050 and counterexample retained`,()=>{
 for(const level of new Set([1,cap])) for(const j of [0,4,5,9]) for(const openingValue of [undefined,0,.25]){
  const a=original(j,star,level,{openingValue}),b=original(j,star,level,{openingValue,withGrant:true})
  assert.ok(hasNoncombinedOpening(a)&&hasNoncombinedOpening(b)&&hasTenRegularOpening(a)&&hasTenRegularOpening(b))
  const p=proof(a,j),q=proof(b,j)
  assert.equal(originalOpeningActorLevel(a,p),5);assert.equal(p.rank.value,rank);assert.equal(p.weapon.value,0)
  assert.deepEqual(p.tacticSpeed,{status:'present',value:0});assert.equal(p.completeEffects,false)
  assert.deepEqual(p.skillCarry.rows.filter(s=>s.slot===2).map(s=>[s.skillId,s.skillLv]),[[502210+star,level]])
  assert.equal(p.projection.effects.find(s=>s.effectId===STAT)?.value,openingValue)
  assert.deepEqual(p,q);assert.equal(a.actions.length,0);assert.equal(b.actions.length,1)
  assert.equal(b.actions[0].targets[0].index,j+1)
  assert.equal(b.actions[0].targets[0].buffChanges[0].buffId,502220+star)
  assert.equal(b.actions[0].time,0)
  const pair=[toPlayer(a,0),toPlayer(a,1)],other=[toPlayer(b,0),toPlayer(b,1)]
  assert.deepEqual(pair,other)
  for(const lineup of [lineUp4,lineUp41])assert.equal(lineup(pair[Math.floor(j/5)])[j%5].skills.some(s=>s.id===502210+star),false)
  for(const engineVersion of ['v4','v4.1']){
   const model={...builtinModel4,buffs:1,cap:25,seed:643},opts={engineVersion,trace:true,taken:true}
   const initial=simulate4WithEngine(...pair,model,1,{...opts,openedReports:[a,a]})
   const grant=simulate4WithEngine(...other,model,1,{...opts,openedReports:[b,b]})
   assert.ok(initial.trace.some(e=>e.heroId===50010&&e.skillId===501005&&e.t>=20000))
   // WL-ADAM-WIRING-COUNTER-20261230: the base tier is wired into the V4.1
   // schedule. In this fixture the table projection is admitted at 0-3 stars
   // and casts on its declared 10000 ms clock; at 4 stars the gate abstains
   // (unverified-adam-counter-defense-low-star-front-row-filter) because this
   // fixture's front row is not missile. Archived V4 still compiles no such
   // row, and the report's own opening grant still changes nothing in either
   // engine.
   if(engineVersion==='v4.1'){
    const wired=initial.engineExperiment.applied.some(x=>x.kind==='adam-counter-defense-low-star-tactic'&&x.skillId===502210+star)
    assert.equal(wired,star<4)
    assert.equal(initial.trace.some(e=>e.heroId===HERO&&e.skillId===502210+star&&e.t>=10000),wired)
   } else assert.ok(!initial.trace.some(e=>e.heroId===HERO&&e.skillId===502210+star))
   assert.deepEqual(initial,grant)
  }
 }
})

test('inserting an apparently inert timer still perturbs the native event RNG',()=>{
 const r=original(0,0,1,{openingValue:0}),pair=[toPlayer(r,0),toPlayer(r,1)]
 const stock=pair.map(lineUp41), model={...builtinModel4,buffs:1,cap:24,seed:643}
 const other=stock.map(team=>team.map(u=>({...u,skills:[...u.skills]})))
 // This synthetic zero-effect cast is only a counterexample, not a proposal for a real skill.
 const noop={id:502210,at:10000,every:10000,ratio:0,enemyCount:0,slots:{},gorilla:0,
  rule:null,state:{dealt:1,taken:1,staticDealt:1,countered:0},shield:null,buffs:[]}
 other[0][0].skills.push(noop)
 const a=nativeAlpha(...pair,model,1,{trace:true,demoLineups:stock})
 const b=nativeAlpha(...pair,model,1,{trace:true,demoLineups:other})
 assert.deepEqual(a.trace.filter(e=>e.t<10000),b.trace.filter(e=>e.t<10000))
 assert.equal(b.trace.filter(e=>e.heroId===HERO&&e.skillId===502210).length,2)
 assert.notDeepEqual(a.trace.filter(e=>e.t>=10000),b.trace.filter(e=>e.t>=10000&&e.skillId!==502210))
})

// Independent substitute-review input-contract regressions. The independent
// pinned expanded-table comparison for all 185 rows remains a separate audit.
const base = {heroId:50022,rank:21,heroLevel:150,weapon:0,awakening:0,slot:2,skillId:502214,skillLevel:20}
const assume={markerSkillLevel:20,elapsedMs:0,orderedAfterGrant:true,assumeInitialMarkerAbsent:true,assumeNoCompetingWriter:true,assumeUninterruptedCast:true,sameLivingSelf:true}
test('compact source drift cannot be represented as verified or usable',()=>{
 const rows=heroSkills[50022].skills; const skill=rows.find(x=>x.id===502214),marker=rows.find(x=>x.id===502224)
 for(const [obj,key,value] of [[skill,'cd',9999],[skill,'iv',10001],[skill,'at',3],[skill,'bf','502234|502224|502214|502224'],[skill,'pn','3|3|1|1'],[skill,'dp',[[7,.05]]],[marker,'pp',[[76050,.1,.001]]],[marker,'at',2]]){
  const old=obj[key]; try {obj[key]=value;assert.equal(describe(base),null,`${key} drift`);assert.equal(sensitivity(base,assume),null)}finally{obj[key]=old}
 }
 assert.ok(describe(base))
})
test('every explicit assumption independently required; no coercion, false or missing',()=>{
 for(const key of ['orderedAfterGrant','assumeInitialMarkerAbsent','assumeNoCompetingWriter','assumeUninterruptedCast','sameLivingSelf'])for(const val of [undefined,null,0,1,'true',false]){
  assert.equal(sensitivity(base,{...assume,[key]:val}),null,key)
 }
 for(const elapsedMs of [NaN,Infinity,-1,1.1,'0',null,undefined,Number.MAX_SAFE_INTEGER+1])assert.equal(sensitivity(base,{...assume,elapsedMs}),null)
 for(const markerSkillLevel of [0,19,21,'20',20n,null,undefined])assert.equal(sensitivity(base,{...assume,markerSkillLevel}),null)
})
test('invalid ordinary JSON field values are refused',()=>{
 for(const field of Object.keys(base))for(const val of [null,undefined,{},[],true,false,NaN,Infinity,String(base[field]),base[field]+.1])assert.equal(describe({...base,[field]:val}),null,field)
})
test('null source selection is safe refusal, not unhandled exception',()=>assert.equal(describe(null),null))
test('null sensitivity assumptions is safe refusal, not unhandled exception',()=>assert.equal(sensitivity(base,null),null))
test('null selection to sensitivity is safe refusal, not unhandled exception',()=>assert.equal(sensitivity(null,assume),null))
test('non-JSON BigInt skill ID is safe refusal before arithmetic',()=>assert.equal(describe({...base,skillId:502214n}),null))
test('non-JSON Symbol skill ID is safe refusal before arithmetic',()=>assert.equal(describe({...base,skillId:Symbol('invalid')}),null))

test('both offline entry points refuse non-record selection or assumptions',()=>{
 const invalid=[undefined,null,0,1n,Symbol('invalid'),true,'x',
  Object.assign([],base),Object.assign(()=>{},base)]
 for(const v of invalid){
  assert.equal(describe(v),null);assert.equal(sensitivity(v,assume),null)
  assert.equal(sensitivity(base,v),null)
 }
 for(const v of [Object.assign([],assume),Object.assign(()=>{},assume)]){
  assert.equal(sensitivity(base,v),null)
 }
 assert.ok(describe(base));assert.ok(sensitivity(base,assume))
})
