import test from 'node:test'
import assert from 'node:assert/strict'
import {carry,scalar,speed,float,identity} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer,restoreSimulationInputs} from '../src/players.js'
import {builtinModel4,simulate4} from '../src/sim4.js'
import {lineUp41} from '../src/sim41-lucius-aid-shield-window.js'
import {applyV41DvaFirstNormal} from '../src/sim41-dva-rules.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {heroSkills} from '../src/dict/heroskills.js'
import {skillModel} from '../src/dict/skillmodel.js'
import {simulationScheduleStatus,simulationOmissionDetails} from '../src/sim41-basic-star-output.js'
import {simulatorResultHtml,normalizeSimulatorBracketSpacing} from '../src/simulator-result.js'
import {skillName} from '../src/dict/skillnames.js'
import {heroes} from '../src/dict/heroes.js'
import {STEEL_SCOPE,STEEL_CORE} from './wl517-r3-copy-control.mjs'
import {browserDvaSteelSource,dvaSteelScopes,makeSteelRun,cancelSteelTies,settleSteel,steelGrantHits,dvaSteelNotes,dvaSteelReceipt} from '../src/sim41-dva-steel-barrage.js'
import {simulationRulePresentation} from '../src/simulator-rule-notes.js'
const D=50017,N=501755,T=501765,KIND='dva-steel-barrage-common-window',model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,cap:27,seed:233}
const va=n=>{let b=BigInt(n);const out=[];while(b>127n){out.push(Number(b&127n)|128);b>>=7n};return [...out,Number(b)]}
const msg=(tag,data)=>[...va(tag*8+2),...va(data.length),...data]
function fixture({side=0,ew=15,level=30,rank=26,mixed=false,opponentDva=false,lucius=false,allyLucius=false,openingSpeed=null,unknownPeer=false,ownerSlot=3,carryEdit=x=>x,duplicateRank=false,summon=false,attached=false,deadDonor=false,mode=8,uuid=1000000000000000811n,rawOnly=false}={}){
 const air=[50018,50019,50020,50027];if(mixed)air[0]=50006;if(allyLucius)air[0]=50021
 air.splice(ownerSlot-1,0,D);const enemy=[50006,50009,50022,50013,50014];if(lucius)enemy[0]=50021;if(opponentDva)enemy[0]=D
 const teams=side===0?[air,enemy]:[enemy,air]
 const person=k=>msg(6,msg(1,msg(1,[...new TextEncoder().encode('steel-synthetic-'+k)])))
 const units=teams.flatMap((ids,j)=>ids.map((id,k)=>{
  const owner=j===side&&id===D,hp=deadDonor&&j===side&&k===0&&id!==D?0:30_000_000+k
  const passive=heroSkills[id].skills.find(s=>s.s===5&&s.ml===1&&s.at===3)
  const rows=owner?carryEdit([[N,level,1],[T,level,2],[501725,level,3],[501735,1,4],[501745,1,5]]):[[unknownPeer&&j===side&&k===0?999999:passive.id,1,4]]
  return msg(8,[...scalar(1,id),...scalar(2,150),...scalar(3,j*5+k+1),...scalar(16,1),...scalar(7,hp+100),...scalar(9,hp),...scalar(10,owner?rank:26),...(duplicateRank&&owner?scalar(10,rank):[]),...identity(owner?ew:0,0,summon&&owner?1:0),...rows.flatMap(row=>carry(...row)),...speed(float(2,1000),50015),...(owner&&openingSpeed!==null?speed(float(2,openingSpeed),75650):[])])
 }))
 const bytes=Uint8Array.from([...scalar(1,uuid),...scalar(2,mode),...scalar(20,8),...person(0),...person(1),...units.flat(),...(attached?msg(8,[...scalar(1,150001),...scalar(3,13),...scalar(16,4),...scalar(7,30000000),...scalar(9,30000000)]):[])])
 if(rawOnly)return {bytes}
 const r=read(bytes,{openingWire:true}),plain=read(bytes),p=[0,1].map(s=>restoreSimulationInputs(toPlayer(r,s),r))
 return {p,r,plain,bytes,side,ownerSlot}
}
const o=f=>({engineVersion:'v4.1',trace:true,openedReports:[f.r,f.r]})
const run=(f,extra={},m=model,n=1)=>simulate4WithEngine(...f.p,m,n,{...o(f),...extra})
const receipt=r=>r.engineExperiment?.applied.filter(x=>x.kind===KIND)??[]
const normals=(r,side)=>r.trace.filter(e=>e.side===side&&e.heroId===D&&e.skillId===N).map(e=>e.t)
const tactics=(r,side)=>r.trace.filter(e=>e.side===side&&e.heroId===D&&e.skillId===T)
const specialistCarry=(id=501780,slot=6,vortexLevel=1)=>rows=>[...rows.map(row=>row[0]===501745?[501745,vortexLevel,slot===5?6:5]:row),[id,1,slot]]
const carryHigh=(options={},carry=specialistCarry())=>fixture({ew:20,...options,carryEdit:carry})
const stockOptions={dvaSteelReports:[null,null]}
function assertSteelScope(note,locale,row){
 const heroNames=[50017,50018,50019,50020,50027,50021].map(id=>locale==='en'?heroes[id].name:heroes[id][locale])
 for(const name of heroNames)assert.ok(note.includes(name),locale+' official hero '+name)
 const clean=id=>skillName(id,locale).replace(/<[^>]*>/g,'').trim()
 for(const id of [N,T,501725,501735,501745])assert.ok(note.includes(clean(id)),locale+' official skill '+clean(id))
 for(const term of STEEL_SCOPE[locale])assert.ok(note.includes(term),locale+' scope: '+term)
 // The Chinese low-band supplemental row spells level before its name, while
 // the high-band row has the level after it; both have exact source bounds.
 for(const term of STEEL_CORE[locale]){
  if(locale==='zh'&&term==='附加涡流飞弹Ⅱ型1–30级'&&row.weapon<20){assert.ok(note.includes('槽5为1–30级附加涡流飞弹Ⅱ型'));continue}
  assert.ok(note.includes(term),locale+' core: '+term)
 }
 assert.doesNotMatch(note,/钢铁弹幕Ⅱ型|\b(?:500(?:17|18|19|20|21|27)|501(?:725|735|745|755|765|780|785)|75650)\b/)
 if(row.weapon>=20){
  assert.ok(note.includes(clean(row.specialistId)));const high={
   en:['same original five skill families and level limits','plus exactly one original Lv. 1',`recorded skill slot ${row.specialistSlot} (slot 5 or 6)`,'supplemental Vortex Missile II in the other of slots 5 and 6','no Specialist cast or opening bonus is added here'],
   zh:['保留原始五组技能及等级限制','仅额外携带一个原始1级',`记录的技能槽 ${row.specialistSlot} 必须为5或6`,'附加涡流飞弹Ⅱ型占另一个槽','不在此新增专家施放或开场增益'],
   de:['dieselben ursprünglichen fünf Fähigkeitsfamilien und Stufenlimits','zusätzlich genau ein ursprünglicher',`Stufe 1 auf erfasstem Fertigkeitsplatz ${row.specialistSlot} (Platz 5 oder 6)`,'ergänzende Hurrikan-Raketen II auf dem anderen Platz','kein zusätzlicher Spezialisten-Einsatz oder Anfangsbonus']
  }[locale];for(const term of high)assert.ok(note.includes(term),locale+' high carry: '+term)
 }else{
  const low={en:['exact original five-family carry','supplemental Vortex Missile II Lv. 1–30 in slot 5'],zh:['原始五组技能组合','槽5为1–30级附加涡流飞弹Ⅱ型'],de:['ursprüngliche fünf Fähigkeitsfamilien','ergänzende Hurrikan-Raketen II Stufe 1–30 auf Platz 5']}[locale]
  for(const term of low)assert.ok(note.includes(term),locale+' old carry: '+term)
  assert.ok(!note.includes(clean(501780)),locale+' no invented old-band Specialist')
 }
}
const assertNoSteel=f=>{const a=run(f),b=run(f,stockOptions);assert.equal(receipt(a).length,0);assert.deepEqual(a,b)}
for(const side of [0,1])for(const ew of [10,19])test(`exact five living Aircraft, EW${ew} source carry and nonoverlapping later normals, side ${side}`,async()=>{
 const f=fixture({side,ew,level:30+Math.floor(ew/3)}),a=run(f),b=run(f,{dvaSteelReports:[null,null]})
 assert.equal(receipt(a).length,1);const row=receipt(a)[0];assert.deepEqual([row.side,row.slot,row.weapon,row.skillId,row.stacks,row.grants,row.reportVerified,row.minimumWindowMs,row.rawWindowMs],[side,f.ownerSlot,ew,T,5,2,false,4000,5000]);assert.ok(row.shortened>0)
 assert.equal(receipt(b).length,0);assert.deepEqual(tactics(a,side).map(e=>e.t),[9090,18180]);assert.deepEqual(tactics(a,side).map(e=>e.t),tactics(b,side).map(e=>e.t))
 for(const e of tactics(a,side))assert.deepEqual(e.hits.map(h=>h.slot).sort((a,b)=>a-b),[1,2,3,4,5])
 assert.deepEqual(normals(a,side).filter(t=>t<9090),normals(b,side).filter(t=>t<9090))
 // Keep the already pending 9750 normal at its original due; only shorten
 // subsequent completed-normal intervals strictly inside the common window.
 assert.deepEqual(normals(a,side).filter(t=>t>=9090&&t<18180),[9750,10425,11100,11775,13125,14475,15825,17175])
 assert.deepEqual(normals(b,side).filter(t=>t>=9090&&t<18180),[9750,11100,12450,13800,15150,16500,17850])
 const times=normals(a,side),short=times.slice(1).filter((t,i)=>t-times[i]===675)
 assert.equal(short.length,row.shortened);assert.ok(short.every(t=>[9090,18180].some(g=>t>g&&t<g+4000)))
 assert.ok(times.every((t,i)=>!i||[1350,675].includes(t-times[i-1])))
 assert.deepEqual(await simulate4AsyncWithEngine(...f.p,model,1,o(f),{pause:async()=>{}}),a)
 assert.deepEqual(run(f,{engineVersion:'v4'}),simulate4(...f.p,model,1,{trace:true}))
 assert.deepEqual(run(f,{}, {...model,buffs:0}),run(f,{dvaSteelReports:[null,null]},{...model,buffs:0}))
 for(const l of ['en','zh','de']){
  const v=simulationRulePresentation({engineApplied:[row]},l),note=dvaSteelNotes([row],l)[0].slice(2)
  assert.deepEqual(v.sides[side],[note]);assert.equal(v.hasUnlisted,false);assert.equal(v.showScope,true)
  assert.match(note,{en:/source lists 5 s; only separated grants/,zh:/原始表为5秒，只模拟分离的增益/,de:/Quelldaten nennen 5 s; nur getrennte Effekte/}[l]);assert.match(note,/675/);assertSteelScope(note,l,row)
 }
})

test('current stage, exact carry, all-ten witness, known source, opening speed, other owners/support and dead starting donor all fail closed',()=>{
 for(const side of [0,1])for(const c of [{ew:9},{ew:20},{ew:30},{rank:25},{level:36,ew:15},{mixed:true},{opponentDva:true},{lucius:true},{allyLucius:true},{openingSpeed:0},{openingSpeed:.2},{unknownPeer:true},{duplicateRank:true},{summon:true},{attached:true},{deadDonor:true},{mode:24},
  {carryEdit:r=>r.map(x=>x[0]===T?[T,x[1],3]:x)},{carryEdit:r=>[...r,[T,1,6]]},{carryEdit:r=>r.filter(x=>x[0]!==501745)}]){
  const f=fixture({side,...c}),a=run(f),b=run(f,{dvaSteelReports:[null,null]});assert.equal(receipt(a).length,0,JSON.stringify(c));assert.deepEqual(a,b,JSON.stringify(c))
 }
})

test('independent source witness: cached original bytes and captured selected identities, stale and fabricated source refuse',()=>{
 for(const side of [0,1]){
  const f=fixture({side}),saved=[0,1].map(s=>restoreSimulationInputs(toPlayer(f.plain,s),f.plain)),tokens=saved.map(p=>browserDvaSteelSource(p,f.plain,f.bytes,p))
  assert.ok(tokens.every(Boolean));const runSaved=reports=>simulate4WithEngine(...saved,model,1,{...o(f),openedReports:[f.plain,f.plain],dvaSteelReports:reports})
  assert.equal(receipt(runSaved(tokens)).length,1)
  const off=runSaved([null,null]);for(const token of [{},null,browserDvaSteelSource(saved[side],f.plain,null,saved[side]),browserDvaSteelSource(saved[side],f.plain,fixture({side,uuid:1000000000000000812n,rawOnly:true}).bytes,saved[side])]){
   const wrong=tokens.slice();wrong[side]=token;assert.deepEqual(runSaved(wrong),off)
  }
  const edited=saved[side].heroes[f.ownerSlot-1];edited.skills[1].skillLv++;assert.deepEqual(runSaved(tokens),runSaved([null,null]))
 }
})

test('exact gross five-hit condition, separated grant/no refresh, no pending rescale and tie/death/speed withdrawal',()=>{
 const hits=[1,2,3,4,5].map(slot=>({slot,damage:100,absorbed:100}));assert.ok(steelGrantHits(hits));for(const bad of [hits.slice(1),[...hits,hits[0]],hits.map(x=>x.slot===2?{...x,damage:0}:x)])assert.equal(steelGrantHits(bad),false)
 for(const side of [0,1])for(const ew of [15,20,29]){
  const f=ew===15?fixture({side}):carryHigh({side,ew}),teams=f.p.map(lineUp41),k=f.ownerSlot-1;teams[side][k]=applyV41DvaFirstNormal(f.p[side].heroes[k],teams[side][k]).unit
  const proof=dvaSteelScopes(f.p,[f.r,f.r],teams),state=makeSteelRun(proof,teams,true);assert.ok(state?.[side]);const s=state[side].scope,as=s.normalIndex,bs=s.tacticIndex
  const hp=teams.map(t=>t.map(u=>u.hp)),carried=teams.map(t=>t.map(()=>new Map())),next=teams.map(t=>t.map(u=>u.skills.map(()=>Infinity))),grants=[0,0],shortened=[0,0]
  const event=(at,index,hit=[])=>settleSteel(state,{aj:side,ak:k,as:index,at,hits:hit,next,hp,carried,grants,shortened})
  next[side][k][as]=9750;event(9090,bs,hits);assert.equal(grants[side],1);assert.equal(next[side][k][as],9750)
  next[side][k][as]=11100;event(9750,as);assert.equal(next[side][k][as],10425)
  next[1-side][0][0]=10425;cancelSteelTies(state,next,hp);assert.equal(next[side][k][as],11100)
  event(14090,bs,hits);assert.equal(grants[side],1,'raw 5-second lifetime is not extended/refreshed')
  event(14091,bs,hits);assert.equal(grants[side],2,'strictly separated qualifying cast only')
  next[side][k][as]=15450;event(14100,as);assert.equal(next[side][k][as],14775)
  carried[side][k].set(999,{until:18000,effects:new Map([[75650,.2]])});event(14200,bs,[]);assert.equal(next[side][k][as],15450)
  carried[side][k].clear();event(20000,bs,hits);assert.equal(grants[side],3)
  next[side][k][as]=21450;event(20100,as);assert.equal(next[side][k][as],20775);hp[side][(k+1)%5]=0;event(20200,bs,[]);assert.equal(next[side][k][as],21450);event(26000,bs,hits);assert.equal(grants[side],3)
 }
})

// Every supported EW level, both original Specialist IDs, both recorded
// supplemental slot orders, both sides and both native skill-level endpoints.
// This is an eligibility extension of the existing actual paid timing lane,
// never a new Specialist grant, attack, damage model or opening stat write.
for(const side of [0,1])for(const ew of [20,21,22,23,24,25,26,27,28,29])for(const id of [501780,501785])test(`EW${ew} six-family ${id} boundaries, side ${side}`,async()=>{
 const cap=30+Math.floor(ew/3)
 for(const [specSlot,level,vortexLevel] of [[5,1,1],[6,cap,30],[6,1,30],[5,cap,1]]){
  const f=carryHigh({side,ew,level},specialistCarry(id,specSlot,vortexLevel)),before=JSON.stringify(f.p)
  const a=run(f),b=run(f,stockOptions),row=receipt(a)[0]
  assert.equal(receipt(a).length,1);assert.deepEqual([row.side,row.slot,row.weapon,row.skillId,row.specialistId,row.specialistSlot,row.specialistLevel,row.stacks,row.grants,row.reportVerified,row.minimumWindowMs,row.rawWindowMs],[side,f.ownerSlot,ew,T,id,specSlot,1,5,2,false,4000,5000]);assert.ok(row.shortened>0)
  assert.equal(receipt(b).length,0);assert.deepEqual(tactics(a,side).map(e=>e.t),[9090,18180]);assert.deepEqual(tactics(a,side).map(e=>e.t),tactics(b,side).map(e=>e.t))
  for(const e of tactics(a,side)){assert.deepEqual(e.hits.map(h=>h.slot).sort((a,b)=>a-b),[1,2,3,4,5]);assert.ok(e.hits.every(h=>h.damage>0))}
  assert.deepEqual(a.trace.filter(e=>e.t<9090),b.trace.filter(e=>e.t<9090))
  assert.deepEqual(normals(a,side).filter(t=>t>=9090&&t<18180),[9750,10425,11100,11775,13125,14475,15825,17175])
  assert.deepEqual(normals(b,side).filter(t=>t>=9090&&t<18180),[9750,11100,12450,13800,15150,16500,17850])
  const times=normals(a,side),short=times.slice(1).filter((t,i)=>t-times[i]===675)
  assert.equal(short.length,row.shortened);assert.ok(short.every(t=>[9090,18180].some(g=>t>g&&t<g+4000)))
  for(const result of [a,b])assert.ok(!result.trace.some(e=>e.heroId===D&&e.skillId>=501780&&e.skillId<=501785))
  const sa=simulationScheduleStatus(f.p,a.engineExperiment),sb=simulationScheduleStatus(f.p,b.engineExperiment)
  assert.deepEqual(sa,sb);const oa=simulationOmissionDetails(sa),ob=simulationOmissionDetails(sb);assert.deepEqual(oa,ob)
  const entry=oa[side].find(x=>x.slot===f.ownerSlot);assert.ok(entry?.omitted.includes(id));assert.ok(!entry.omitted.includes(N)&&!entry.omitted.includes(T)&&!entry.omitted.includes(501735))
  // New actual rule only labels timing; original skill-level omissions remain
  // identical, including the still-unscheduled Specialist and innate passive.
  for(const locale of ['en','zh','de']){
   const snapshot=schedule=>({wins:[1,0,0],seconds:27,modelId:'fixture',seed:233,statsHtml:'',schedule,engineEffective:'v4.1'})
   const omissions=schedule=>simulatorResultHtml(snapshot(schedule),locale).match(/<details class="card sim-result-omissions"[\s\S]*?<\/details>/)?.[0]
   const html=omissions(sa);assert.ok(html&&html.includes(`data-skill="${id}"`));assert.equal(html,omissions(sb));assert.ok(!html.includes(`data-skill="${T}"`)&&!html.includes('data-skill="501735"'))
   const note=dvaSteelNotes([row],locale)[0];assert.ok(note.startsWith('AB'[side]+' '));assert.ok(note.includes(skillName(T,locale).replace(/<[^>]*>/g,'').trim()));assert.ok(note.includes(skillName(id,locale).replace(/<[^>]*>/g,'').trim()));
   const expected={en:[`lineup slot ${f.ownerSlot}, EW Lv. ${ew}`,`skill slot ${specSlot}`,'stock 1350 ms','675 ms','common 4-second window','source lists 5 s; only separated grants','no Specialist cast or opening bonus'],zh:[`阵容位置 ${f.ownerSlot}，专武 ${ew} 级`,`技能槽 ${specSlot}`,'原间隔1350毫秒','675毫秒','4秒共同窗口','原始表为5秒，只模拟分离的增益','不在此新增专家施放或开场增益'],de:[`Aufstellungsplatz ${f.ownerSlot}, Spezialwaffe Stufe ${ew}`,`Fertigkeitsplatz ${specSlot}`,'bisher 1350 ms','675 ms','4-Sekunden-Fenster','Quelldaten nennen 5 s; nur getrennte Effekte','kein zusätzlicher Spezialisten-Einsatz oder Anfangsbonus']}[locale]
   for(const term of expected)assert.ok(note.includes(term),locale+': '+term+' in '+note);assertSteelScope(note,locale,row)
   const rendered=simulationRulePresentation({engineApplied:[row]},locale);assert.deepEqual(rendered.sides[side],[normalizeSimulatorBracketSpacing(note.slice(2),locale)]);assert.equal(rendered.hasUnlisted,false)
  }
  assert.deepEqual(await simulate4AsyncWithEngine(...f.p,model,1,o(f),{pause:async()=>{}}),a)
  assert.deepEqual(run(f,{engineVersion:'v4'}),simulate4(...f.p,model,1,{trace:true}))
  assert.deepEqual(run(f,{}, {...model,buffs:0}),run(f,stockOptions,{...model,buffs:0}));assert.equal(JSON.stringify(f.p),before)
 }
})

for(const side of [0,1])test('higher-band missing/invalid typed family, cap, slot, rank, speed or roster stays stock, side '+side,()=>{
 const tweak=(id,field,value)=>rows=>rows.map(r=>r[0]===id?r.map((x,i)=>i===field?value:x):r)
 const change=(c,edit)=>carryHigh(c,rows=>edit(specialistCarry()(rows)))
 for(const ew of [20,21,24,27,29])for(const id of [N,T,501725])assertNoSteel(change({side,ew},tweak(id,1,31+Math.floor(ew/3))))
 for(const bad of [tweak(501735,1,2),tweak(501745,1,31),tweak(501780,1,0),tweak(501780,1,2),tweak(501780,2,4),tweak(501780,2,5),tweak(501780,2,7),tweak(501780,2,99),tweak(501745,2,2),tweak(T,2,1),tweak(501780,0,501781),tweak(501780,0,501784),tweak(501780,0,501775),tweak(501780,0,999999),
  rows=>[...rows,[501785,1,7]],rows=>rows.map(r=>r[0]===501745?[501785,1,5]:r),rows=>rows.map(r=>r[0]===501780?[501745,1,6]:r),rows=>rows.filter(r=>r[0]!==501780),rows=>rows.filter(r=>r[0]!==501745)])assertNoSteel(change({side,ew:20},bad))
 for(const opts of [{ew:19},{ew:30},{ew:31},{rank:25},{openingSpeed:0},{openingSpeed:.2},{mixed:true},{opponentDva:true},{lucius:true},{allyLucius:true},{unknownPeer:true},{duplicateRank:true},{summon:true},{attached:true},{deadDonor:true},{mode:24}])assertNoSteel(carryHigh({side,...opts}))
 assertNoSteel(carryHigh({side,ew:30},rows=>[...specialistCarry()(rows),[501775,30,7]]))
})

test('new-band source drift, any fitted Specialist, or compiled Specialist/speed cannot broaden admission; old EW10–19 unaffected',()=>{
 const high=carryHigh(),old=fixture(),oldResult=run(old);assert.equal(receipt(run(high)).length,1);assert.equal(receipt(oldResult).length,1)
 for(const id of [501780,501785]){
  const f=carryHigh({},specialistCarry(id)),d=heroSkills[D].skills.find(x=>x.id===id),pp=d.pp
  try{d.pp=[[75650,.075,0],...pp.slice(1)];assertNoSteel(f);assert.deepEqual(run(old),oldResult)}finally{d.pp=pp}
  // Supposed extra source field or learned/fitted Specialist does not become
  // admitted and does not invalidate the already reviewed low band.
  try{d.bf='501742';assertNoSteel(f);assert.deepEqual(run(old),oldResult)}finally{delete d.bf}
  try{skillModel[id]=skillModel[N];assertNoSteel(f);assert.deepEqual(run(old),oldResult)}finally{delete skillModel[id]}
 }
 // Even a fit on a different row in the same family could change fallback.
 try{skillModel[501781]=skillModel[N];assertNoSteel(high);assert.deepEqual(run(old),oldResult)}finally{delete skillModel[501781]}
 for(const side of [0,1]){
  const f=carryHigh({side}),teams=f.p.map(lineUp41),k=f.ownerSlot-1;teams[side][k]=applyV41DvaFirstNormal(f.p[side].heroes[k],teams[side][k]).unit
  const proof=dvaSteelScopes(f.p,[f.r,f.r],teams);assert.ok(proof[side]);assert.ok(makeSteelRun(proof,teams,true)?.[side])
  for(const [unit,addition] of [[teams[side][k],{id:501780,buffs:[]}],[teams[side][k],{id:501784,buffs:[]}],[teams[1-side][0],{id:12345,buffs:[{effects:new Map([[75650,.2]])}]}]]){
   unit.skills.push(addition)
   assert.equal(dvaSteelScopes(f.p,[f.r,f.r],teams)[side],null);assert.equal(makeSteelRun(proof,teams,true),null)
   unit.skills.pop();assert.ok(makeSteelRun(proof,teams,true)?.[side])
  }
 }
})

test('higher/old receipt shape must not forge attribution, values, Specialist ID/level/slot or source evidence in any locale',()=>{
 const high=receipt(run(carryHigh()))[0],old=receipt(run(fixture()))[0]
 for(const row of [high,old])for(const locale of ['en','zh','de']){
  assert.equal(dvaSteelNotes([row],locale).length,1)
  for(const bad of [{side:'0'},{side:2},{slot:0},{slot:1.5},{slot:'3'},{slot:6},{weapon:'20'},{weapon:20.9},{weapon:9},{weapon:30},{skillId:501775},{heroId:50006},{baseRepeatMs:1349},{fastRepeatMs:674},{stacks:4},{minimumWindowMs:5000},{rawWindowMs:4000},{grants:0},{grants:1.5},{shortened:-1},{shortened:.5},{evidence:'report-verified'},{reportVerified:true},{sourceVersion:'unknown'},
   ...(row===high?[{specialistId:501781},{specialistId:501775},{specialistId:'501780'},{specialistId:undefined},{specialistLevel:2},{specialistLevel:'1'},{specialistSlot:4},{specialistSlot:'6'},{specialistSlot:7},{weapon:19}]:[{specialistId:501780},{specialistLevel:1},{specialistSlot:6},{weapon:20}])]){
   const tampered={...row,...bad};assert.deepEqual(dvaSteelNotes([tampered],locale),[])
   const render=simulationRulePresentation({engineApplied:[tampered]},locale);assert.deepEqual(render.sides,[[],[]]);assert.equal(render.hasUnlisted,true)
  }
 }
})

// A note's grant/shortening counts are aggregates of actual separated grants.
// Derive the reachable integer boundary from the unchanged run lifecycle,
// including the very last allowed start (624 vs 625 ms into the 4s window).
test('display receipt cap accepts actual 1/4 and 2/7 across old/new bands and rejects impossible counts in every locale',()=>{
 for(const side of [0,1])for(const ew of [15,20,29]){
  const f=ew===15?fixture({side,ew}):carryHigh({side,ew}),integrated=receipt(run(f))[0]
  assert.deepEqual([integrated.grants,integrated.shortened],[2,7])
  for(const [offset,expected] of [[624,4],[625,3]]){
   const teams=f.p.map(lineUp41),k=f.ownerSlot-1;teams[side][k]=applyV41DvaFirstNormal(f.p[side].heroes[k],teams[side][k]).unit
   const proof=dvaSteelScopes(f.p,[f.r,f.r],teams),state=makeSteelRun(proof,teams,true);assert.ok(state?.[side]);const s=state[side].scope,as=s.normalIndex,bs=s.tacticIndex
   const hp=teams.map(t=>t.map(u=>u.hp)),carried=teams.map(t=>t.map(()=>new Map())),next=teams.map(t=>t.map(u=>u.skills.map(()=>Infinity))),grants=[0,0],shortened=[0,0]
   const grantAt=9090,hits=[1,2,3,4,5].map(slot=>({slot,damage:100}))
   const event=(at,index,hit=[])=>settleSteel(state,{aj:side,ak:k,as:index,at,hits:hit,next,hp,carried,grants,shortened})
   next[side][k][as]=grantAt+offset;event(grantAt,bs,hits)
   // The existing engine assigns the stock next time before settling each
   // completed normal. The unchanged helper alone can shorten it.
   for(let i=0;i<5;i++){const at=next[side][k][as];next[side][k][as]=at+1350;event(at,as)}
   const boundary=dvaSteelReceipt(s,grants[side],shortened[side]);assert.deepEqual([boundary.grants,boundary.shortened],[1,expected])
   for(const locale of ['en','zh','de']){
    const listed=row=>{assert.equal(dvaSteelNotes([row],locale).length,1);const rendered=simulationRulePresentation({engineApplied:[row]},locale);assert.equal(rendered.sides[side].length,1);assert.equal(rendered.hasUnlisted,false)}
    const unlisted=row=>{assert.deepEqual(dvaSteelNotes([row],locale),[]);const rendered=simulationRulePresentation({engineApplied:[row]},locale);assert.deepEqual(rendered.sides,[[],[]]);assert.equal(rendered.hasUnlisted,true)}
    listed(boundary);listed(integrated);listed({...boundary,grants:2,shortened:8});listed({...boundary,grants:Number.MAX_SAFE_INTEGER,shortened:Number.MAX_SAFE_INTEGER})
    for(const bad of [{shortened:5},{shortened:1000000},{shortened:Number.MAX_SAFE_INTEGER},{grants:2,shortened:9}])unlisted({...boundary,...bad})
   }
  }
 }
})

// Model the real settlement lifecycle, not fictional claims about a battle
// report. The per-grant receipt counts completed shortened normals only;
// cancellation is a condition in its copy, not a newly invented event field.
test('strict start boundary, cancelled pending stock due, and already-completed fatal normal are accurately disclosed',()=>{
 for(const side of [0,1])for(const ew of [15,20,29]){
  const f=ew===15?fixture({side,ew}):carryHigh({side,ew}),k=f.ownerSlot-1
  const setup=()=>{
   const teams=f.p.map(lineUp41);teams[side][k]=applyV41DvaFirstNormal(f.p[side].heroes[k],teams[side][k]).unit
   const proof=dvaSteelScopes(f.p,[f.r,f.r],teams),state=makeSteelRun(proof,teams,true);assert.ok(state?.[side]);const s=state[side].scope,as=s.normalIndex,bs=s.tacticIndex
   const hp=teams.map(t=>t.map(u=>u.hp)),carried=teams.map(t=>t.map(()=>new Map())),next=teams.map(t=>t.map(u=>u.skills.map(()=>Infinity))),grants=[0,0],shortened=[0,0]
   const event=(at,index,hit=[])=>settleSteel(state,{aj:side,ak:k,as:index,at,hits:hit,next,hp,carried,grants,shortened})
   const hits=[1,2,3,4,5].map(slot=>({slot,damage:100})),grantAt=9090
   const grant=at=>{next[side][k][as]=at;event(grantAt,bs,hits);assert.equal(next[side][k][as],at);assert.equal(grants[side],1)}
   const normal=at=>{next[side][k][as]=at+1350;event(at,as)}
   const receipt=()=>dvaSteelReceipt(s,grants[side],shortened[side]);const due=()=>next[side][k][as]
   return {state,as,bs,hp,carried,next,event,grant,normal,receipt,due,grantAt}
  }
  const display=(c,count)=>{
   const row=c.receipt();assert.deepEqual([row.grants,row.shortened],[1,count])
   for(const locale of ['en','zh','de']){
    const note=dvaSteelNotes([row],locale)[0];assertSteelScope(note,locale,row)
    const countText={en:'Actual shortened normal attacks: '+count+'.',zh:'本批已缩短的实际普攻：'+count+' 次。',de:'Tatsächlich verkürzte Standardangriffe: '+count+'.'}[locale]
    assert.ok(note.endsWith(countText),locale+' count is completed, not proposed')
    const render=simulationRulePresentation({engineApplied:[row]},locale);assert.deepEqual(render.sides[side],[normalizeSimulatorBracketSpacing(note.slice(2),locale)]);assert.equal(render.hasUnlisted,false)
   }
  }
  for(const [offset,expected] of [[2649,675],[2650,1350],[2800,1350]]){
   const c=setup(),at=c.grantAt+offset;c.grant(at);c.normal(at);assert.equal(c.due(),at+expected,'stock due must be strictly before expiry')
   if(expected===675){c.normal(c.due());display(c,1)}else display(c,0)
  }
  for(const cause of ['ally-death','enemy-death','active-speed','tie']){
   const c=setup(),at=9750;c.grant(at);c.normal(at);assert.equal(c.due(),10425)
   if(cause==='tie'){
    c.next[1-side][0][0]=10425;cancelSteelTies(c.state,c.next,c.hp);assert.equal(c.due(),11100);c.next[1-side][0][0]=Infinity
   }else{
    if(cause==='ally-death')c.hp[side][(k+1)%5]=0
    if(cause==='enemy-death')c.hp[1-side][0]=0
    if(cause==='active-speed')c.carried[side][k].set(999,{until:18000,effects:new Map([[75650,.2]])})
    c.event(10000,c.bs);assert.equal(c.due(),11100)
    // Expiration alone cannot restart a withdrawn grant.
    if(cause==='active-speed')c.carried[side][k].clear()
   }
   c.normal(11100);assert.equal(c.due(),12450);display(c,0)
  }
  // settleSteel counts a normal which really completes at its fast due before
  // checking post-hit life for any next interval: the fatal hit stays counted.
  const c=setup();c.grant(9750);c.normal(9750);assert.equal(c.due(),10425)
  c.hp[1-side][0]=0;c.normal(10425);assert.equal(c.due(),11775);display(c,1)
 }
})

test('both-side Lucius and other explicit nonqualified starts remain stock with no enabled note or concealed omission',()=>{
 for(const side of [0,1])for(const ew of [15,20,29])for(const extra of [{allyLucius:true},{lucius:true},{opponentDva:true},{openingSpeed:0},{deadDonor:true},{mixed:true}]){
  const f=ew===15?fixture({side,ew,...extra}):carryHigh({side,ew,...extra}),a=run(f),b=run(f,stockOptions)
  assert.deepEqual(a,b);assert.equal(receipt(a).length,0)
  const sa=simulationScheduleStatus(f.p,a.engineExperiment),sb=simulationScheduleStatus(f.p,b.engineExperiment);assert.deepEqual(sa,sb)
  for(const locale of ['en','zh','de']){
   assert.deepEqual(dvaSteelNotes(receipt(a),locale),[])
   const view=simulationRulePresentation({engineApplied:receipt(a)},locale);assert.deepEqual(view.sides,[[],[]]);assert.equal(view.hasUnlisted,false)
   const snapshot=schedule=>({wins:[1,0,0],seconds:27,modelId:'fixture',seed:233,statsHtml:'',schedule,engineEffective:'v4.1'})
   const html=schedule=>simulatorResultHtml(snapshot(schedule),locale).match(/<details class="card sim-result-omissions"[\s\S]*?<\/details>/)?.[0]
   assert.equal(html(sa),html(sb));if(ew>=20)assert.ok(html(sa)?.includes('data-skill="501780"'),locale+' still unsupported')
  }
 }
})
