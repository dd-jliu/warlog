import test from 'node:test'
import assert from 'node:assert/strict'
import {scalar,carry,identity,speed,float} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {hasTenRegularOpening} from '../src/opening-wire.js'
import {toPlayer,restoreSimulationInputs} from '../src/players.js'
import {makeLuciusBreakBrowserCases} from './simulator-lucius-break.browser-cases.mjs'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {builtinModel4,simulate4} from '../src/sim4.js'
import {lineUp41} from '../src/sim41-lucius-aid-shield-window.js'
import {heroSkills} from '../src/dict/heroskills.js'
import {applyV41LuciusTeamMarkerWindows} from '../src/sim41-lucius-team-window.js'
import {applyV41LuciusTeamShieldWindow} from '../src/sim41-lucius-team-shield-window.js'
import {armLuciusAidParent,luciusAidParentReport} from '../src/sim41-lucius-aid-parent.js'
import {luciusBreakSpeedReport,armLuciusBreakSpeed,makeLuciusBreakRun,tagLuciusBreakShield,beforeLuciusBreakDebit,potentialLuciusShieldAt,finishLuciusBreakDebit,
 cancelLuciusBreakTies,settleLuciusBreak,luciusBreakSpeedNotes} from '../src/sim41-lucius-break-speed.js'
const msg=(tag,body)=>{const a=scalar(tag,0).slice(0,-1);a[a.length-1]+=2;return [...a,...scalar(1,body.length).slice(1),...body]}
const H=50021,NORMAL=502145,TEAM=502165,AID=502190
const model={...builtinModel4,buffs:1,shields:1,counter:0,defScale:0,scale:0,spread:0,cap:15,seed:1}
function fixture({weapon=30,side=0,attack=40000,hp=100000000,startSpeed=0,alive=1,orphan=false,wrongChild=false,writer=false,deadDva=null,gorilla=false,supportType=4,supportHp=100000000,enemyMode='stock'}={}){
 const ids=[50007,50009,50022,50010,50012,50006,50016,50017,50014,50012],j=side*5,opp=(1-side)*5
 const kim=enemyMode==='kim-volley',plain=enemyMode.startsWith('plain-tactic')
 if(kim&&side===1)ids[opp+1]=50006
 if(plain&&side===1)ids[opp+3]=50019

 const aid=weapon===30?AID:502180,team=weapon===30?TEAM:502155
 const rows=[...(orphan?[]:[[NORMAL,30,1]]),[team,30,2],[502125,30,3],[502135,1,4],[aid,wrongChild?2:1,5],[502170,1,6]]
 const bytes=Uint8Array.from([...scalar(1,912345678123456789n),...scalar(2,8),...scalar(20,8),...msg(6,msg(1,[])),...msg(6,msg(1,[])),
  ...Array.from({length:10},(_,k)=>{
    const deadDvaSlot=deadDva!==null&&k===j+2,competingDva=deadDvaSlot&&deadDva==='competing'
    const hero=k===j?H:k===opp?(kim?50009:plain?50010:writer?50017:50007):deadDvaSlot?50017:ids[k],health=k===j?hp:k===opp||Math.floor(k/5)===side&&k%5<alive?100000000:0
    const base=heroSkills[hero].skills.find(s=>s.na===1&&s.s===5)
    return msg(8,[...scalar(1,hero),...scalar(3,k+1),...scalar(16,1),...scalar(7,health),...scalar(9,health),
      ...scalar(2,150),...scalar(10,26),...identity(k===j?weapon:(k===opp&&(writer||kim)||competingDva)?30:0,0,0),
      ...speed(float(2,k===opp?attack:10000),50015),
      ...(k===j&&startSpeed!==null?speed(float(2,startSpeed),75650):[]),
      ...(k===j?rows.flatMap(s=>carry(...s)):k===opp?(kim?carry(500955,30,2):plain?(enemyMode==='plain-tactic-normal'?[...carry(501005,30,1),...carry(501015,30,2)]:carry(501015,30,2)):writer?carry(501775,30,1):carry(500705,30,1)):competingDva?carry(501775,30,1):carry(base.id,30,1))])
  }).flat(),...(gorilla?msg(8,[...scalar(1,supportType===2?1000:1000000),...scalar(2,50),...scalar(3,(supportType===2?11:13)+side),...scalar(16,supportType),...scalar(7,supportHp),...scalar(9,supportHp)]):[])])
 const r=read(bytes,{openingWire:true}),p=r.sides.map((_,j)=>toPlayer(r,j));return {r,p,bytes,side}
}
const opts=f=>({openedReports:[f.r,f.r],trace:true,engineVersion:'v4.1'})
const run=(f,m=model,more={})=>simulate4WithEngine(...f.p,m,1,{...opts(f),...more})
const stock=(f,m=model)=>run(f,m,{luciusBreakSpeedReports:[null,null]})
const clocks=(r,side)=>r.trace.filter(e=>e.side===side&&e.heroId===H&&e.skillId===NORMAL).map(e=>e.t)
const breaks=r=>r.trace.flatMap(e=>e.hits?.filter(h=>h.modeledLuciusShieldBreak).map(h=>({t:e.t,...h}))??[])
const receipts=r=>r.engineExperiment.applied.filter(e=>e.kind==='lucius-break-single-speed-window')
test('actual native isolated aid depletion: no pending-normal retiming, completed acceleration retained, later overlapping conversion cancels pending only',async()=>{
 for(const side of [0,1]){
  const f=fixture({side}),m={...model,seed:1},r=run(f,m),x=stock(f,m)
  assert.equal(receipts(r).length,1);const b=breaks(r)
  assert.equal(b.length,1);assert.equal(b[0].t,2700);assert.equal(b[0].absorbed,21523)
  assert.deepEqual(b[0].modeledLuciusShieldBreak,{markerId:502124,shieldSkillId:AID,until:7700,evidence:'modeled-isolated-debit'})
  // The actual damaging blow is not recalibrated by this speed-only rule.
  const raw=x.trace.find(e=>e.side===1-side&&e.t===2700).hits[0]
  assert.deepEqual(Object.fromEntries(Object.entries(b[0]).filter(([k])=>!['t','modeledLuciusShieldBreak'].includes(k))),raw)
  assert.deepEqual(clocks(r,side).slice(0,6),[1000,2000,3000,3943,4943,5943])
  assert.deepEqual(clocks(x,side).slice(0,6),[1000,2000,3000,4000,5000,6000])
  assert.deepEqual(r.engineRules.luciusBreakSpeedBySide[side],{slot:1,grants:1,shortened:1,ambiguous:1})
  assert.equal(receipts(r)[0].shortened,1)
  assert.deepEqual(r,await simulate4AsyncWithEngine(...f.p,m,1,opts(f)))
  for(const [lang,regex] of [['zh',/943毫秒/],['en',/943 ms/],['de',/943 ms/]])assert.match(luciusBreakSpeedNotes(receipts(r),lang)[0],regex)
  assert.deepEqual(run(f,m,{engineVersion:'v4'}),simulate4(...f.p,m,1,{trace:true}))
 }
})
test('actual source/opt-in gates abstain with no prior parent, earlier EW, unknown/nonzero opening speed, competing source, partial aid, lethal hit, or support ambiguity',()=>{
 for(const alternatives of [{weapon:29},{startSpeed:null},{startSpeed:.06},{writer:true},{orphan:true},{wrongChild:true},{attack:10000},{hp:100},{alive:2},{gorilla:true}]){
  const f=fixture(alternatives),r=run(f);assert.deepEqual(r,stock(f),JSON.stringify(alternatives))
 }
 for(const m of [{...model,buffs:0},{...model,shields:0}]){
  const f=fixture();assert.deepEqual(run(f,m),stock(f,m))
 }
 const a=fixture(),b=fixture({startSpeed:.06})
 assert.deepEqual(run(a,model,{luciusBreakSpeedReports:[b.r,b.r]}),stock(a))
 for(const m of [{...model,buffs:1,cap:2.5},{...model,buffs:1,cap:3}]){
  const f=fixture(),r=run(f,m)
  assert.deepEqual(clocks(r,0),clocks(stock(f,m),0))
 }
})
test('real competing-source negative: a dead ally carrying the DVA speed-writing row vetoes an otherwise qualifying Lucius estimate',()=>{
 for(const side of [0,1]){
  const control=fixture({side,deadDva:'normal'}),competing=fixture({side,deadDva:'competing'})
  const dead=competing.p[side].heroes[2],dvaSkill=heroSkills[dead.id].skills.find(s=>s.id===501775)
  assert.equal(dead.id,50017);assert.equal(dead.hp,0);assert.equal(dead.weapon,30)
  assert.ok(dead.skills.some(s=>s.skillId===501775));assert.ok(dvaSkill.bf.split('|').includes('501742'))
  assert.ok(receipts(run(control)).length>0,'without competing source, the fixture qualifies')
  assert.deepEqual(stock(competing),stock(control),'dead source must not change the stock battle')
  assert.deepEqual(run(competing),stock(competing),'carried competing source must veto the lane even though its ally is dead')
 }
})
test('browser attestation accepts original cached bytes or an enhanced typed opening and binds to selected source: genuine receipt, conflicts and unbound forged token',()=>{
 const f=fixture(),handles=f.p.map(p=>luciusBreakSpeedReport(p,f.r,f.bytes,p))
 assert.ok(handles.every(Boolean))
 const r=run(f,model,{luciusBreakSpeedReports:handles})
 assert.deepEqual(r,run(f))
 const typedHandles=f.p.map(p=>luciusBreakSpeedReport(p,f.r,undefined,p))
 assert.ok(typedHandles.every(Boolean),'existing enhanced typed opening needs no duplicate cached bytes')
 assert.deepEqual(run(f,model,{luciusBreakSpeedReports:typedHandles}),r)
 assert.deepEqual(run(f,model,{luciusBreakSpeedReports:[{},{}]}),stock(f))
 assert.ok(luciusBreakSpeedReport(f.p[0],f.r,f.bytes,structuredClone(f.p[0])))
 const fake=structuredClone(f.p[0]);fake.effects=[]
 fake.heroes[0].effects.find(e=>e.effectId===75650).value=.06
 assert.equal(luciusBreakSpeedReport(f.p[0],f.r,f.bytes,fake),null)
 const wrong=fixture({attack:80000})
 assert.equal(luciusBreakSpeedReport(f.p[1],f.r,wrong.bytes),null)
})
// Constructed, explicit native grant/debit controls around the *same* exact
// compiled source scope. These check the alternate team conversion and
// exclusions without claiming that the game's real overlapping packets agree.
function helper(){
 const f=fixture(),units=f.p.map(lineUp41)
 let u=units[0][0]
 u=applyV41LuciusTeamMarkerWindows(f.p[0].heroes[0],u).unit
 u=applyV41LuciusTeamShieldWindow(f.p[0].heroes[0],u).unit
 units[0][0]=u
 assert.ok(armLuciusAidParent(f.p[0],f.r,units[0]))
 armLuciusBreakSpeed(f.p,[f.r,f.r],units)
 const hp=units.map(team=>team.map(v=>v.hp)),carried=units.map(t=>t.map(()=>new Map())),next=units.map(t=>t.map(v=>v.skills.map(s=>s.at)))
 const engine=makeLuciusBreakRun(units,hp,[5,5],true,true,null)
 assert.ok(engine)
 const counts=[null,null],sk=u.skills.find(s=>s.id===TEAM),normalIndex=u.skills.findIndex(s=>s.id===NORMAL)
 const grant={skill:TEAM,left:sk.shield.perAttack*u.attack,until:17090}
 const tag=()=>tagLuciusBreakShield(engine,0,0,0,sk,grant,hp)
 const step=at=>settleLuciusBreak(engine,{aj:0,ak:0,as:normalIndex,at,hits:[{}],next,hp,carried,counts})
 const hit=(probe,at,over={})=>finishLuciusBreakDebit(engine,probe,{at,hostileRegular:true,damage:1000000,absorbed:sk.shield.perAttack*u.attack,hp,carried,next,counts,...over})
 return {f,units,u,hp,next,carried,engine,counts,sk,normalIndex,grant,tag,step,hit}
}
test('exact team shield identity: modeled isolated debit converts once, only full later normal periods before expiry, no shared clock with DVA',()=>{
 const c=helper();c.tag()
 const probe=beforeLuciusBreakDebit(c.engine,0,0,[c.grant],9100)
 assert.ok(probe?.isolated);c.grant.left=0
 const b=c.hit(probe,9100);assert.deepEqual(b,{markerId:502124,shieldSkillId:TEAM,until:14100,evidence:'modeled-isolated-debit'})
 assert.equal(c.counts[0].grants,1)
 assert.equal(c.next[0][0][c.normalIndex],1000,'pending stock timer untouched at grant')
 // Native clock sets stock next due on this normal event before settle.
 c.next[0][0][c.normalIndex]=11000;c.step(10000);assert.equal(c.next[0][0][c.normalIndex],10943)
 c.next[0][0][c.normalIndex]=11943;c.step(10943);assert.equal(c.counts[0].shortened,1)
 c.next[0][0][c.normalIndex]=12886;c.step(11886)
 // Original 1,000-ms repeat would end at 14,150, outside the 14,100 expiry.
 c.next[0][0][c.normalIndex]=14150;c.step(13150);assert.equal(c.next[0][0][c.normalIndex],14150)
 assert.equal(makeLuciusBreakRun(c.units,c.hp,[5,5],true,true,[{}]),null)
})
test('explicit team debit negatives: expiry, overwrite, other recipient, wrong tag, same-clock grant, multiple shields, partial or lethal hit never grant',()=>{
 for(const kind of ['expiry','overwrite','recipient','source','same-clock','overlap','partial','lethal','support']){
  const c=helper(),g=c.grant
  if(kind==='recipient')tagLuciusBreakShield(c.engine,0,0,1,c.sk,g,c.hp)
  else if(kind==='source')tagLuciusBreakShield(c.engine,0,0,0,{id:TEAM},g,c.hp)
  else if(kind==='support'){g.skill=502155;c.tag()}else c.tag()
  const at=kind==='expiry'?g.until:kind==='same-clock'?9090:9100
  const list=kind==='overwrite'?[{...g}]:kind==='overlap'?[g,{skill:AID,left:20,until:12000}]:[g]
  const probe=beforeLuciusBreakDebit(c.engine,0,0,list,at)
  if(kind==='partial')g.left/=2
  else g.left=0
  if(kind==='lethal')c.hp[0][0]=0
  assert.equal(c.hit(probe,at),null,kind);assert.ok(!(c.counts[0]?.grants>0),kind)
 }
})
test('shared bounded clock withdraws only an unexecuted accelerated due on a same-time clash',()=>{
 const c=helper();c.tag()
 const probe=beforeLuciusBreakDebit(c.engine,0,0,[c.grant],9100);c.grant.left=0;assert.ok(c.hit(probe,9100))
 c.next[0][0][c.normalIndex]=11000;c.step(10000)
 assert.equal(c.next[0][0][c.normalIndex],10943)
 c.next[1][0][0]=10943
 cancelLuciusBreakTies(c.engine,c.next,c.hp,c.counts,10000)
 assert.equal(c.next[1][0][0],10943);assert.equal(c.next[0][0][c.normalIndex],11000)
 assert.equal(c.counts[0].shortened,0);assert.equal(c.counts[0].ambiguous,1)
})

test('actual saved-browser fixture has a native exhaustion under the unchanged builtin Fit and only valid cached-source rows accelerate',()=>{
 const fixtures=[],u=(i,x)=>Buffer.from(scalar(i,x)),l=(i,...a)=>Buffer.from(msg(i,[...Buffer.concat(a)])),f=(i,x)=>Buffer.from(float(i,x))
 const cases=makeLuciusBreakBrowserCases({u,l,f,read,toPlayer,fixtures})
 const selected=JSON.parse(JSON.stringify(fixtures))
 for(const [j,key] of ['lawful','speed','earlier','missing-cache'].entries())for(const reverse of [false,true]){
   const k=cases.findIndex(c=>c.key===key),keys=reverse?[1,k]:[k,1]
   const bins=keys.map(i=>cases[i].bin?Buffer.from(cases[i].bin,'base64'):null)
   const views=bins.map(b=>b&&read(b)),p=keys.map((i,side)=>restoreSimulationInputs(selected[i],views[side]))
   const tokens=p.map((q,side)=>luciusBreakSpeedReport(q,views[side],bins[side],selected[keys[side]]))
   const aid=p.map((q,side)=>luciusAidParentReport(q,views[side],bins[side],selected[keys[side]]))
   const r=simulate4WithEngine(...p,builtinModel4,2,{engineVersion:'v4.1',trace:true,luciusBreakSpeedReports:tokens,luciusAidParentReports:aid,allowSavedOpeningAssumption:true})
   if(j===0){
      assert.ok(tokens.every(Boolean));assert.ok(breaks(r).some(x=>x.absorbed===21523));assert.ok(receipts(r)[0]?.shortened>0)
      assert.equal(receipts(r)[0]?.side,Number(reverse))
   }else assert.equal(receipts(r).length,0,key)
 }
})

// Independent reviewer regressions: exact issue and consume contradictions.
test('review: selected all-ten regular peer identity rejects contradicting original unit type/address/awakening/summon',()=>{
 const accepted=[];let total=0;
 for(const field of ['unitType','unitIndex','awakenLv','summonId']) for(const side of [0,1]){
  const f=fixture(),selected=structuredClone(f.p[side]); const h=selected.heroes[2];
  h[field]=field==='unitType'?2:field==='unitIndex'?99:-1;total++;
  if(luciusBreakSpeedReport(f.p[side],f.r,f.bytes,selected))accepted.push([side,field]);
 }
 assert.equal(total,8);assert.deepEqual(accepted,[],'explicit selected-origin contradictions must fail closed');
});
test('review: independent displayed view contradiction on either side regular peer unit should prevent authorization',()=>{
 const accepted=[];let total=0;
 for(const field of ['awakenLv','summonId','unitIndex','unitType'])for(const side of [0,1]){
  const f=fixture(),h=f.r.sides[side].heroes[2];h[field]=field==='unitIndex'?99:field==='unitType'?2:1;total++;
  if(luciusBreakSpeedReport(f.p[side],f.r,f.bytes))accepted.push([side,field]);
 }
 for(const field of ['awakenLv','summonId'])for(const side of [0,1]){
  const f=fixture(),u=f.r.units.find(v=>v.index===side*5+3);u[field]=1;total++;
  if(luciusBreakSpeedReport(f.p[side],f.r,f.bytes))accepted.push([side,'unit:'+field]);
 }
 assert.equal(total,12);assert.deepEqual(accepted,[],'mutable displayed contradictions cannot be repaired by unrelated original byte re-decode');
});
test('review: other explicit source actor contradictions after token issue cannot yield gameplay receipt',()=>{
 const f=fixture(),r=run(f),selected=f.p.map(p=>structuredClone(p)),proof=f.p.map((p,s)=>luciusBreakSpeedReport(p,f.r,f.bytes,selected[s]));
 assert.ok(proof.every(Boolean));assert.deepEqual(run(f,model,{luciusBreakSpeedReports:proof}),r);
 selected[1].heroes[2].unitType=2;
 assert.deepEqual(run(f,model,{luciusBreakSpeedReports:proof}),stock(f),'post-issue selected peer type contradiction must abstain');
});
test('review: fully absorbed hostile actual hit counts only positive exact tagged exhaustion; quiet absence and source overlap cancel',()=>{
 const c=helper();c.tag();const p=beforeLuciusBreakDebit(c.engine,0,0,[c.grant],9100),gross=c.grant.left; c.grant.left=0;
 const before=c.hp[0][0];assert.ok(c.hit(p,9100,{damage:gross,absorbed:gross}));assert.equal(c.hp[0][0],before);
 c.next[0][0][c.normalIndex]=11000;c.step(10000);assert.equal(c.next[0][0][c.normalIndex],10943);
 c.carried[0][0].set(501742,{until:16000,effects:new Map([[75650,.2]])});
 settleLuciusBreak(c.engine,{aj:1,ak:0,as:0,at:10500,hits:[],next:c.next,hp:c.hp,carried:c.carried,counts:c.counts});
 assert.equal(c.next[0][0][c.normalIndex],11000);assert.deepEqual(c.counts[0],{slot:1,grants:1,shortened:0,ambiguous:1});
});

test('all-ten issue/consume fails closed on inherited/accessor identity, sparse rows and mandatory normalized unit address',()=>{
 const bad=[
  h=>Object.defineProperty(h,'unitType',{get:()=>1}),
  h=>Object.setPrototypeOf(h,{unitType:1}),
  h=>Object.defineProperty(h,'unitIndex',{get:()=>3}),
  h=>{h.index=99},
  h=>{h.awakenLv='0'},
  h=>{h.summonId=-0},
  h=>{h.effects[0]=Object.create(h.effects[0])},
  h=>{delete h.skills[0]},
  h=>{Object.defineProperty(h.skills[0],'skillLv',{get:()=>30})},
 ]
 for(const change of bad) for(const side of [0,1]){
   const f=fixture(),selected=structuredClone(f.p[side]);change(selected.heroes[2])
   assert.equal(luciusBreakSpeedReport(f.p[side],f.r,f.bytes,selected),null,change.toString())
 }
 for(const change of [
  h=>{delete h.unitIndex},
  h=>Object.setPrototypeOf(h,{unitType:1}),
  h=>Object.defineProperty(h,'id',{get:()=>h.name}),
 ]){
   const f=fixture();change(f.r.sides[1].heroes[2])
   assert.equal(luciusBreakSpeedReport(f.p[1],f.r,f.bytes),null)
 }
 for(const side of [0,1]) {
   const f=fixture(),p=f.p.map(q=>structuredClone(q)),proof=p.map((q,i)=>luciusBreakSpeedReport(q,f.r,f.bytes,p[i]))
   assert.ok(proof.every(Boolean))
   Object.defineProperty(p[side].heroes[2],'summonId',{get:()=>0})
   const prepared={...f,p}
   assert.deepEqual(run(prepared,model,{luciusBreakSpeedReports:proof}),stock(prepared))
 }
})

// Independent r3 topology bypass test: original 11 units hidden in normalization.
test('r3 review: typed 11-unit original cannot be repaired into plain 10 by deleting normalized Gorilla',()=>{
 const accepted=[],gameplay=[];
 for(const side of [0,1]){
  const f=fixture({side,gorilla:true});assert.equal(f.r.units.length,11);assert.equal(hasTenRegularOpening(f.r),false);assert.ok(f.p[side].gorilla);
  assert.equal(receipts(run(f)).length,0);
  f.r.units=f.r.units.filter(u=>u.unitType===1);f.p[side].gorilla=null;f.r.sides[side].gorilla=null;
  assert.equal(f.r.units.length,10);assert.equal(hasTenRegularOpening(f.r),false);
  // The actual cached original bytes still reject; direct enhanced view without
  // fresh decode or direct source options must also refuse normalized deletion.
  for(const j of [0,1])assert.equal(luciusBreakSpeedReport(f.p[j],f.r,f.bytes),null);
  const handles=f.p.map(p=>luciusBreakSpeedReport(p,f.r,undefined));
  if(handles.some(Boolean))accepted.push([side,handles.map(Boolean)]);
  const direct=run(f),via=run(f,model,{luciusBreakSpeedReports:handles}),without=stock(f);
  if(receipts(direct).length||receipts(via).length)gameplay.push({side,direct:receipts(direct).length,via:receipts(via).length,stock:receipts(without).length,directShortened:receipts(direct)[0]?.shortened,viaShortened:receipts(via)[0]?.shortened});
 }
 assert.deepEqual({accepted,gameplay},{accepted:[],gameplay:[]},'original typed support must not be hidden by normalized deletion');
});
test('r3 review: positive original ten cannot be turned into unsupported topology after token issuance',()=>{
 for(const side of [0,1]){
  const f=fixture({side});assert.equal(hasTenRegularOpening(f.r),true);
  const proof=f.p.map(p=>luciusBreakSpeedReport(p,f.r,f.bytes));assert.ok(proof.every(Boolean));
  f.r.units.push({unitType:4,index:13,heroId:1000000});
  assert.deepEqual(run(f,model,{luciusBreakSpeedReports:proof}),stock(f));
 }
});

test('original topology is not reparable by zero-HP Gorilla/drone deletion or enhanced-view replacement; plain fresh bytes still qualify',()=>{
 for(const side of [0,1]){
  const valid=fixture({side}),saved=valid.p.map(q=>structuredClone(q)),plain=read(valid.bytes)
  assert.ok(saved.every(p=>luciusBreakSpeedReport(p,plain,valid.bytes)))
  assert.ok(saved.every(p=>!luciusBreakSpeedReport(p,plain,undefined)))
  for(const supportType of [2,4]) {
   const f=fixture({side,gorilla:true,supportType,supportHp:0})
   assert.equal(hasTenRegularOpening(f.r),false)
   f.r.units=f.r.units.filter(u=>u.unitType===1)
   for(const q of [...f.p,...f.r.sides])for(const field of ['ape','gorilla','drone','droneUnit'])delete q[field]
   assert.equal(f.r.units.length,10)
   assert.ok(f.p.every(p=>!luciusBreakSpeedReport(p,f.r,undefined)))
   assert.ok(saved.every(p=>!luciusBreakSpeedReport(p,f.r,valid.bytes)),'different enhanced topology cannot borrow valid cache')
   assert.equal(receipts(run(f)).length,0)
  }
  for(const field of ['gorilla','droneUnit','drone','ape']){
    const f=fixture({side}),p=f.p.map(q=>structuredClone(q)),tokens=p.map(q=>luciusBreakSpeedReport(q,f.r,f.bytes))
    assert.ok(tokens.every(Boolean))
    p[1-side][field]=field==='gorilla'||field==='droneUnit'?{hp:0,attack:0,skills:[]}:1
    assert.deepEqual(run({...f,p},model,{luciusBreakSpeedReports:tokens}),stock({...f,p}),field)
  }
  for(const change of [r=>{r.sides[1-side].gorilla={hp:0}},r=>{r.sides[1-side].ape=1},
    r=>{r.sides[1-side].drone=1},r=>{r.units[0].unitType=2},r=>{r.units[0].index=99},r=>{r.units[0].summonId=1}]){
    const f=fixture({side}),p=f.p.map(q=>structuredClone(q)),tokens=p.map(q=>luciusBreakSpeedReport(q,f.r,f.bytes))
    assert.ok(tokens.every(Boolean));change(f.r)
    assert.deepEqual(run({...f,p},model,{luciusBreakSpeedReports:tokens}),stock({...f,p}))
  }
 }
})

test('actual Kimberly 16-entry compressed volley never grants break speed, including same-clock team-shield order in both orientations',()=>{
 for(const side of [0,1])for(const attack of [20000,100000,500000])for(const seed of [1,11,101]){
   const f=fixture({side,enemyMode:'kim-volley',attack}),m={...model,seed},r=run(f,m),x=stock(f,m)
   assert.ok(r.engineExperiment.applied.some(e=>e.kind==='kimberly-barrage-volley'))
   const shots=r.trace.filter(e=>e.skillId===500955)
   assert.equal(shots[0].t,9090);assert.equal(shots[0].hits.length,16)
   assert.ok(shots[0].hits.some(h=>h.absorbed>0))
   assert.equal(receipts(r).length,0)
   assert.deepEqual(r,x,JSON.stringify({side,attack,seed}))
 }
})
test('actual noncompressed same-clock teammate shield dispatch cannot authorize break based on scheduler priority',()=>{
 for(const side of [0,1])for(const seed of [1,11,101]){
   const f=fixture({side,enemyMode:'plain-tactic',attack:100000}),m={...model,seed},r=run(f,m),x=stock(f,m)
   const hit=r.trace.find(e=>e.skillId===501015&&e.t===9090)
   assert.ok(hit?.hits.some(h=>h.damage>0&&h.absorbed>0),'ordinary single event must actually pay a shield')
   assert.equal(receipts(r).length,0)
   assert.deepEqual(r,x,JSON.stringify({side,seed}))
 }
})
test('only exact pending owner team or potential even aid grant is same-clock uncertainty, not later or odd normal',()=>{
 const c=helper(),at=9100,teamIndex=c.u.skills.indexOf(c.sk),basics=c.hp.map(t=>t.map(()=>0)),lastProxy=c.hp.map(t=>t.map(()=>-Infinity))
 const pending=()=>potentialLuciusShieldAt(c.engine,0,0,{at,next:c.next,hp:c.hp,basics,lastProxy})
 assert.equal(pending(),false)
 c.next[0][0][teamIndex]=at;assert.equal(pending(),true)
 c.next[0][0][teamIndex]=at+1;assert.equal(pending(),false)
 c.next[0][0][c.normalIndex]=at;assert.equal(pending(),false)
 basics[0][0]=1;assert.equal(pending(),true)
 lastProxy[0][0]=at;assert.equal(pending(),false)
 lastProxy[0][0]=at-1;c.tag()
 const q=beforeLuciusBreakDebit(c.engine,0,0,[c.grant],at);c.grant.left=0
 assert.equal(c.hit(q,at,{uncertainPacketClock:pending()}),null);assert.ok(!(c.counts[0]?.grants>0))
})
test('a later compressed partial debit cancels only pending future repeat and retains actual earlier executed acceleration',()=>{
 const c=helper();c.tag();const q=beforeLuciusBreakDebit(c.engine,0,0,[c.grant],9100);c.grant.left=0
 assert.ok(c.hit(q,9100))
 c.next[0][0][c.normalIndex]=11000;c.step(10000);assert.equal(c.next[0][0][c.normalIndex],10943)
 c.next[0][0][c.normalIndex]=11943;c.step(10943);assert.equal(c.next[0][0][c.normalIndex],11886)
 const fresh={skill:TEAM,left:100,until:19010};tagLuciusBreakShield(c.engine,0,0,0,c.sk,fresh,c.hp)
 const nextProbe=beforeLuciusBreakDebit(c.engine,0,0,[fresh],11500);fresh.left-=1
 assert.equal(c.hit(nextProbe,11500,{damage:1,absorbed:1,uncertainPacketClock:true}),null)
 assert.equal(c.next[0][0][c.normalIndex],11943)
 assert.deepEqual(c.counts[0],{slot:1,grants:1,shortened:1,ambiguous:1})
})

// Independent combined-r2 clock reviewer regression; exact mirror order.
test('same-clock positive partial debit: already-issued own shield vs pending shield',()=>{
 const rows=[]
 for(const alreadyIssued of [false,true]){
   const c=helper();c.tag();const q=beforeLuciusBreakDebit(c.engine,0,0,[c.grant],9100);c.grant.left=0
   assert.ok(c.hit(q,9100))
   c.next[0][0][c.normalIndex]=11000;c.step(10000);assert.equal(c.next[0][0][c.normalIndex],10943)
   c.next[0][0][c.normalIndex]=11943;c.step(10943);assert.equal(c.next[0][0][c.normalIndex],11886)
   const at=11500,idx=c.u.skills.indexOf(c.sk)
   const fresh={skill:TEAM,left:100,until:(alreadyIssued?at:at-10)+c.sk.shield.every}
   tagLuciusBreakShield(c.engine,0,0,0,c.sk,fresh,c.hp)
   c.next[0][0][idx]=alreadyIssued?at+9090:at
   const basics=c.hp.map(t=>t.map(()=>0)),lastProxy=c.hp.map(t=>t.map(()=>-Infinity))
   const probe=beforeLuciusBreakDebit(c.engine,0,0,[fresh],at);fresh.left-=1
   const uncertain=potentialLuciusShieldAt(c.engine,0,0,{at,next:c.next,hp:c.hp,basics,lastProxy})
   assert.equal(c.hit(probe,at,{damage:1,absorbed:1,uncertainPacketClock:uncertain}),null)
   rows.push({alreadyIssued,isolated:probe.isolated,uncertain,next:c.next[0][0][c.normalIndex],counts:c.counts[0]})
 }
 assert.deepEqual(rows.map(x=>x.next),[11943,11943],'both same-clock grant orderings must withdraw only the pending future proposal when balance partially paid');assert.deepEqual(rows.map(x=>x.counts),[0,1].map(()=>({slot:1,grants:1,shortened:1,ambiguous:1})))
})
test('ordinary native ongoing-speed or mixed earlier-normal and 9090 tactic probes',()=>{
 const rows=[]
 for(const side of [0,1])for(const attack of [5000,10000,15000,20000,25000,30000,35000,40000,50000,65000,80000,100000,150000]){
  const f=fixture({side,enemyMode:'plain-tactic-normal',attack}),r=run(f,{...model,cap:15}),x=stock(f)
  const shots=r.trace.filter(e=>e.side===1-side&&e.skillId===501005)
  const tactic=r.trace.find(e=>e.side===1-side&&e.skillId===501015&&e.t===9090)
  if(shots.length&&tactic?.hits?.some(h=>h.absorbed>0))rows.push({side,attack,shots:shots.length,tactic:tactic.hits[0].absorbed,b:breaks(r).map(b=>b.t),receipt:receipts(r)[0]??null,clocks:clocks(r,side).filter(t=>t>6000&&t<13000)})
 }
 console.log('actual mixed summary',JSON.stringify(rows));assert.ok(rows.length)
})

test('ordinary positive partial payment of older isolated shield does not cancel the pending qualified repeat',()=>{
 const c=helper();c.tag();const q=beforeLuciusBreakDebit(c.engine,0,0,[c.grant],9100);c.grant.left=0
 assert.ok(c.hit(q,9100))
 c.next[0][0][c.normalIndex]=11000;c.step(10000);assert.equal(c.next[0][0][c.normalIndex],10943)
 c.next[0][0][c.normalIndex]=11943;c.step(10943);assert.equal(c.next[0][0][c.normalIndex],11886)
 const at=11500,fresh={skill:TEAM,left:100,until:at-10+c.sk.shield.every};tagLuciusBreakShield(c.engine,0,0,0,c.sk,fresh,c.hp)
 const basics=c.hp.map(t=>t.map(()=>0)),lastProxy=c.hp.map(t=>t.map(()=>-Infinity))
 c.next[0][0][c.u.skills.indexOf(c.sk)]=at+9090
 const probe=beforeLuciusBreakDebit(c.engine,0,0,[fresh],at);fresh.left-=1
 assert.equal(potentialLuciusShieldAt(c.engine,0,0,{at,next:c.next,hp:c.hp,basics,lastProxy}),false)
 assert.ok(probe.isolated)
 assert.equal(c.hit(probe,at,{damage:1,absorbed:1}),null)
 assert.equal(c.next[0][0][c.normalIndex],11886)
 assert.deepEqual(c.counts[0],{slot:1,grants:1,shortened:1,ambiguous:0})
})

test('zero payment never cancels a real pending repeat even if a same-clock shield is present',()=>{
 for(const damage of [0,1]){
   const c=helper();c.tag();const q=beforeLuciusBreakDebit(c.engine,0,0,[c.grant],9100);c.grant.left=0
   assert.ok(c.hit(q,9100))
   c.next[0][0][c.normalIndex]=11000;c.step(10000);assert.equal(c.next[0][0][c.normalIndex],10943)
   c.next[0][0][c.normalIndex]=11943;c.step(10943);assert.equal(c.next[0][0][c.normalIndex],11886)
   const at=11500,fresh={skill:TEAM,left:100,until:at+c.sk.shield.every};tagLuciusBreakShield(c.engine,0,0,0,c.sk,fresh,c.hp)
   const probe=beforeLuciusBreakDebit(c.engine,0,0,[fresh],at);assert.equal(probe.isolated,false)
   assert.equal(c.hit(probe,at,{damage,absorbed:0,uncertainPacketClock:true}),null)
   assert.equal(c.next[0][0][c.normalIndex],11886)
   assert.deepEqual(c.counts[0],{slot:1,grants:1,shortened:1,ambiguous:0})
 }
})
