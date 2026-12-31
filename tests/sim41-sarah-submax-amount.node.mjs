import test from 'node:test'
import assert from 'node:assert/strict'
import {make,carry,speed,float,identity,scalar} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer,restoreSimulationInputs} from '../src/players.js'
import {lineUp4,builtinModel4,simulate4} from '../src/sim4.js'
import {simulate4 as alphaCore} from '../src/sim41-core.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {openedSarahSubmax,applySarahSubmax} from '../src/sim41-sarah-ally-amount.js'
import {applyV41SarahAllyWindow} from '../src/sim41-sarah-ally-window.js'
import {v41SarahAllyWindowNotes} from '../src/sim41-sarah-ally-output.js'
import {v41BrowserSarahAmountReport} from '../src/sim41-browser-opening.js'
const HERO=50027, CAST=502715, STAT=75151
const model={...builtinModel4,buffs:1,shields:0,cap:19,rate:1,scale:0,spread:0,counter:0,defScale:0,seed:1}
const opt={engineVersion:'v4.1',trace:true,support:true}
const sample=(level=1,other={},tail=[])=>{
  const bytes=Uint8Array.from([...make({j:6,williamsRank:21,heroId:HERO,rank:26,hpOffset:10000000,
    effect:speed(float(2,1000),50015),carries:carry(CAST,level),...other}),...tail])
  const plain=read(bytes), original=read(bytes,{openingWire:true})
  const pair=[0,1].map(s=>restoreSimulationInputs(toPlayer(plain,s),plain))
  return {bytes,plain,original,pair}
}
const run=(p,m,o={},n=1)=>simulate4WithEngine(...p,m,n,{...opt,...o})
const scoped=(original,side=1)=>({sarahAmountReports:side===1?[null,original]:[original,null]})
const rows=r=>r.engineExperiment.applied.filter(e=>e.heroId===HERO&&e.skillId===CAST)
const casts=r=>r.trace.filter(e=>e.heroId===HERO&&e.skillId===CAST)
const eventShape=r=>r.trace.map(e=>[e.t,e.side,e.slot,e.skillId,e.hits.map(h=>[h.slot,h.crit])])
test('only the existing 10s allied marker changes; all 29 submax source levels; max and double-application abstain',()=>{
 for(let L=1;L<=30;L++){
  const {pair,original}=sample(L), p=pair[1], raw=p.heroes[1], base=lineUp4(p)[1]
  // The compiled base already carries the 10 s window the ally-window branch used to write, so
  // the amount projection applies to it directly; a marker with any other lifetime is refused.
  assert.equal(base.skills.find(s=>s.id===CAST).buffs[0].every,10000)
  const stale={...base,skills:base.skills.map(s=>s.id===CAST?{...s,buffs:[{...s.buffs[0],every:28444}]}:s)}
  assert.equal(applySarahSubmax(p,original,stale),null,'must not modify a marker that is not the 10s one')
  const {unit,applied}=applyV41SarahAllyWindow(raw,base)
  assert.equal(unit,base);assert.equal(applied,null)
  const expected=structuredClone(unit), result=applySarahSubmax(p,original,unit)
  if(L===30){assert.equal(result,null);continue}
  const before=unit.skills.find(s=>s.id===CAST), after=result.unit.skills.find(s=>s.id===CAST)
  const b=before.buffs[0], a=after.buffs[0], amount=(120+L)/1000
  assert.deepEqual(result.amount,{level:L,amountBps:1200+10*L,basis:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328'})
  assert.deepEqual(after,{...before,buffs:[{...b,effects:new Map([[STAT,amount]])}]})
  assert.equal(a.slots,b.slots);assert.equal(before.slots,after.slots);assert.equal(a.every,10000)
  assert.equal(b.effects.get(STAT),.15);assert.deepEqual(unit,expected);assert.equal(applySarahSubmax(p,original,result.unit),null)
 }
})
test('selected engine executes the level correction on both sides; stock first hit, target/RNG, repeat, max and V4/Fit preserved',async()=>{
 for(const L of [1,20,29,30])for(const side of [0,1]){
  const {pair,original,plain,bytes}=sample(L),p=pair[1];if(side===0)pair.reverse()
  if(L<30){assert.ok(openedSarahSubmax(p,original));assert.equal(v41BrowserSarahAmountReport(p,original),original)
    assert.ok(v41BrowserSarahAmountReport(p,plain,bytes));assert.equal(v41BrowserSarahAmountReport(p,plain),null)}
  const o=scoped(original,side), stock=run(pair,model), result=run(pair,model,o)
  assert.deepEqual(casts(result).map(x=>x.t),[9090,18180])
  assert.deepEqual(eventShape(result),eventShape(stock))
  assert.deepEqual(casts(result)[0],casts(stock)[0])
  assert.ok(casts(result)[0].hits.every(h=>h.damage>0))
  assert.deepEqual(result.engineExperiment.applied.filter(x=>x.heroId!==HERO),stock.engineExperiment.applied.filter(x=>x.heroId!==HERO))
  if(L<30){
   assert.ok(casts(result)[1].hits.every((h,i)=>h.damage<casts(stock)[1].hits[i].damage))
   assert.equal(rows(result).length,1);assert.equal(rows(result)[0].amount.level,L)
   for(const [lang,pct] of [['zh',/%/],['en',/skill table estimates/],['de',/Schätzung/]]){
    const notes=v41SarahAllyWindowNotes(rows(result),lang);assert.equal(notes.length,1);assert.match(notes[0],pct)
    assert.ok(notes[0].includes(new Intl.NumberFormat(lang,{style:'percent',maximumFractionDigits:1}).format((120+L)/1000)))
   }
  } else assert.deepEqual(result,stock)
  assert.deepEqual(run(pair,{...model,buffs:0},o),run(pair,{...model,buffs:0}))
  for(const engineVersion of [undefined,'v4'])assert.deepEqual(run(pair,model,{...o,engineVersion}),simulate4(...pair,model,1,opt))
  assert.deepEqual(await simulate4AsyncWithEngine(...pair,model,4,{...opt,...o},{pause:async()=>{}}),run(pair,model,o,4))
 }
})
const shot=(id,at)=>({id,at,every:Infinity,ratio:1,enemyCount:1,slots:{1:1},gorilla:0,rule:null,
  state:{dealt:1,taken:1,staticDealt:1,countered:0},shield:null,buffs:[]})
function probe(level,project,seed,buffs){
 const {pair,original}=sample(level),units=pair.map(lineUp4), caster=units[1][1]
 const w=applyV41SarahAllyWindow(pair[1].heroes[1],caster).unit
 units[1][1]=(project&&applySarahSubmax(pair[1],original,w)?.unit)||w
 for(const [i,u] of units[1].entries()){
   u.attack=1000;u.critRate=0
   u.skills.push(shot(900000+i,9089),shot(900100+i,9091))
 }
 return alphaCore(...pair,{...model,seed,buffs,cap:9.2},1,{trace:true,demoLineups:units})
}
test('real scheduler: eligible Aircraft hit changes only after grant; same-clock direct hit and non-Aircraft probes do not',()=>{
 const seen=[]
 for(const seed of [1,77,157])for(const L of [1,20,29,30]){
  const ref=probe(L,false,seed,1), out=probe(L,true,seed,1)
  assert.deepEqual(eventShape(ref),eventShape(out));assert.deepEqual(out.trace.filter(e=>e.t<=9090),ref.trace.filter(e=>e.t<=9090))
  const get=(r,slot)=>r.trace.find(e=>e.t===9091&&e.side===1&&e.slot===slot).hits[0].damage
  for(const slot of [1,3,4])assert.equal(get(out,slot),get(ref,slot))
  for(const slot of [2,5]){assert.ok(get(out,slot)>0);assert.equal(get(out,slot)===get(ref,slot),L===30)}
  if(seed===1)seen.push(get(out,5))
  assert.deepEqual(probe(L,true,seed,0),probe(L,false,seed,0))
 }
 assert.ok(seen[0]<seen[1]&&seen[1]<seen[2]&&seen[2]<seen[3])
})
test('exact original ordinary PvP skill, identity, stage, formation and typed opening only',()=>{
 const field=value=>speed(value,75750)
 for(const bad of [{rank:25},{rank:27},{heroId:40019},{opening:[]},{opening:[...scalar(18,0),...scalar(20,0)]},
  {opening:identity(10,0,0)},{opening:identity(0,1,0)},{opening:identity(0,0,3)},{fields:[...scalar(2,150),...scalar(25,0)]},
  {effect:field(float(2,.1))},{effect:field(float(2,0))},{effect:field([])},{effect:field(scalar(2,1))},
  {effect:[...field(float(2,0)),...field(float(2,0))]},{mode:24},{version:7},{carries:carry(CAST,0)},
  {carries:carry(CAST,30)},{carries:carry(CAST,31)},{carries:carry(CAST,20,1)},{carries:carry(502714,20)},
  {carries:[...carry(CAST,20),...carry(CAST,20)]},{carries:[...carry(CAST,20),...carry(502704,20,1)]},
  {carries:[...carry(CAST,20),...carry(502735,2,4)]},{carries:[...carry(CAST,20),...carry(502725,31,3)]}]){
   const {pair,original,plain,bytes}=sample(20,bad);assert.equal(openedSarahSubmax(pair[1],original),null,JSON.stringify(bad))
   assert.equal(v41BrowserSarahAmountReport(pair[1],plain,bytes),null);assert.deepEqual(run(pair,model,scoped(original)),run(pair,model))
 }
 for(const change of [p=>p.heroes.reverse(),p=>p.heroes[1].skills[0].skillLv++,p=>p.heroes[0].hp++,p=>p.heroes[2].gear.push({equipId:1})]){
   const {pair,original}=sample(20);change(pair[1]);assert.equal(openedSarahSubmax(pair[1],original),null)
 }
 const f=sample(20,{carries:[...carry(502705,30,1),...carry(CAST,20),...carry(502725,30,3),...carry(502735,1,4)]})
 assert.ok(openedSarahSubmax(f.pair[1],f.original));assert.equal(openedSarahSubmax(f.pair[1],structuredClone(f.original)),null)
 const c=sample(20,{},scalar(23,1));assert.equal(openedSarahSubmax(c.pair[1],c.original),null)
 assert.deepEqual(run(f.pair,model,{openedReports:[null,null],sarahAmountReports:[]}),run(f.pair,model))
})
test('abstain on drift of either damage branch, old amount, recipient draw, or 10s lifetime',()=>{
 const {pair,original}=sample(20),p=pair[1]
 for(const mutate of [s=>s.ratio++,s=>s.at++,s=>s.every++,s=>s.enemyCount--,s=>s.gorilla++,s=>s.slots[2]++,
  s=>s.buffs[0].count--,s=>s.buffs[0].selfWeight++,s=>s.buffs[0].effects.set(STAT,.14),s=>s.buffs[0].effects.set(75251,.25),
  s=>s.buffs[0].every++,s=>s.buffs[0].slots.set(5,8),s=>s.buffs[0].onEnemy=true]){
   const raw=p.heroes[1], u=applyV41SarahAllyWindow(raw,lineUp4(p)[1]).unit
   mutate(u.skills.find(c=>c.id===CAST));assert.equal(applySarahSubmax(p,original,u),null)
 }
})
