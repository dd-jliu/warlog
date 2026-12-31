import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { schema } from '../src/schema.js'
import { read } from '../src/read.js'
import { init } from '../src/player-card.js'
import { toPlayer,restoreSimulationInputs } from '../src/players.js'
import { simulate4 as nativeAlpha } from '../src/sim41-core.js'
import { v41BrowserOpenedReport, v41BrowserMurphyAmountReport } from '../src/sim41-browser-opening.js'
import { murphyTraceWriters } from '../src/sim41-murphy-barrier-trace.js'
import { builtinModel4,lineUp4 } from '../src/sim4.js'
import { simulate4WithEngine,simulate4AsyncWithEngine } from '../src/sim41.js'
import { openedMurphyBarrierScopes,openedMurphyBarrierAmount } from '../src/sim41-opened-report.js'
import { applyV41MurphyBarrierWindow,isV41MurphyBarrierWindow,isV41MurphyBarrierAmount } from '../src/sim41-murphy-barrier-window.js'
import { v41MurphyBarrierWindowNotes } from '../src/sim41-murphy-barrier-window-output.js'
import { progressEngineHtml } from '../src/simulator-progress.js'
import { TAKEN_STATE_EXPONENT } from '../src/buffmodel.js'

const HERO=50006,SKILL=500655
const EW30={weapon:30,level:40,extra:[[500662,1,5],[500663,1,6],[500664,1,7]]}
const builds=[{weapon:15,level:35},EW30]
const uint=x=>{let v=BigInt(x);const out=[];while(v>127n){out.push(Number(v&127n)|128);v>>=7n};return [...out,Number(v)]}
const msg=(name,rows)=>rows.flatMap(([field,v])=>{
 const [tag,[,wire,sub]]=Object.entries(schema['.protobuf.'+name]).find(([,s])=>s[0]===field)
 if(wire===11){const d=msg(sub.slice('.protobuf.'.length),v);return [...uint(+tag*8+2),...uint(d.length),...d]}
 if(wire===2){const f=new Uint8Array(4);new DataView(f.buffer).setFloat32(0,v,true);return [...uint(+tag*8+5),...f]}
 assert.ok(wire===3||wire===5)
 return [...uint(+tag*8),...uint(v)]
})
function input({weapon=15,level=35,carrySlot=2,variant=SKILL,extra=[],mirror=false,
 typed=false,opponents,combine=[],mode=8,rank=26,duplicateWeapon,duplicateRank}={}){
 const player=[['user',[]],['totalHeroPower',2_000_000]]
 const entries=[[50009,500925],[50007,500725],[HERO,variant],[50010,501025],[50008,500830],
  ...(opponents ?? [[50027,502705],[50017,501755],[50018,501825],[50019,501925],[50020,502025]])]
 const skills=([id,skill])=>id===HERO?[[skill,level,carrySlot],...extra]:[[skill,30,1]]
 const units=entries.map((entry,i)=>['units',[
  ['heroId',entry[0]],['index',i+1],['unitType',1],
  ...(entry[0]===HERO&&duplicateRank!=null?[['rankLv',duplicateRank]]:[]),['rankLv',entry[0]===HERO?rank:26],
  ...(entry[0]===HERO&&duplicateWeapon!=null?[['weaponLevel',duplicateWeapon]]:[]),
  ['hpBeforeStart',30_000_000],['maxHp',30_000_000],['weaponLevel',entry[0]===HERO?weapon:0],
  ['effects',[['effectId',50015],['value',1000]]],['effects',[['effectId',50011],['value',.42]]],
  ['effects',[['effectId',50012],['value',1.65]]],
  ...skills(entry).map(([skillId,lv,slot])=>['skillInfos',[...(skillId===null?[]:[['skillId',skillId]]),['skillLv',lv],['slot',slot]]])
 ]])
 const bytes=Uint8Array.from(msg('LwBattleReport',[['uuid',1111111111111111111n],['type',mode],['version',8],['player',player],['player',player],...units,...combine.map(flag=>['isCombineReport',flag])]))
 const original=read(bytes,{openingWire:typed}), order=mirror?[1,0]:[0,1], side=Number(mirror)
 const selected=order.map(i=>init(toPlayer(original,i)))
 const pair=selected.map(({player,h},i)=>restoreSimulationInputs({...player,heroes:h.slice()},i===side?original:null))
 return {pair,side,original,bytes, opened:mirror?[null,original]:[original,null]}
}
const defaults={engineVersion:'v4.1',taken:true,trace:true}
const model={...builtinModel4,cap:27}
const run=(f,opts={},params=model)=>simulate4WithEngine(...f.pair,params,1,{...defaults,...opts})
const notes=r=>r.engineExperiment.applied.filter(isV41MurphyBarrierWindow)
const sameBytes=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b))
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} vs ${b}`)

test('verified scopes preserve every compiled field except the exact existing marker lifetime',()=>{
 for(const build of builds)for(const mirror of [false,true])for(const carrySlot of [2,3]){
  const f=input({...build,mirror,carrySlot}), [scope]=openedMurphyBarrierScopes(f.pair,f.opened)
  assert.deepEqual(scope,{side:f.side,slot:3,heroId:HERO,mode:8,version:8,
    skillId:SKILL,skillLevel:build.level,carrySlot,weaponLevel:build.weapon})
  const base=lineUp4(f.pair[f.side])[2], result=applyV41MurphyBarrierWindow(base,scope)
  assert.ok(isV41MurphyBarrierWindow(result.applied))
  const sk=base.skills[0], b=sk.buffs[0], next=result.unit.skills[0].buffs[0]
  assert.equal(next.every,8000);assert.equal(b.every,8000)
  assert.equal(next.effects,b.effects);assert.equal(next.slots,b.slots)
  assert.deepEqual({...next,every:8000},b)
  const restored={...result.unit,skills:[{...result.unit.skills[0],buffs:[b]},...result.unit.skills.slice(1)]}
  assert.deepEqual(restored,base)
  assert.equal(result.unit.hp,base.hp)
  if(build.weapon===30){
   assert.deepEqual(f.pair[f.side].heroes[2].skills.slice(1).map(s=>s.skillId),[500662,500663,500664])
   assert.deepEqual(base.skills.slice(1).map(s=>s.id),[500662,500663])
   assert.ok(base.skills.slice(1).every(s=>s.ratio===0&&s.buffs.length===0&&s.shield===null))
   for(let i=1;i<base.skills.length;i++)assert.equal(result.unit.skills[i],base.skills[i])
  }
  // The fitted stock is the window itself, so a second application writes the same lifetime
  // again and returns the same record.
  assert.deepEqual(applyV41MurphyBarrierWindow(result.unit,scope).applied,result.applied)
  for(const drift of [{...b,every:9000},{...b,id:500640},{...b,onEnemy:true},
    {...b,effects:new Map([[76051,.305]])},{...b,effects:new Map([[76052,.311]])}]){
   const altered={...base,skills:[{...sk,buffs:[drift]}]}
   assert.equal(applyV41MurphyBarrierWindow(altered,scope).unit,altered)
   assert.equal(applyV41MurphyBarrierWindow(altered,scope).applied,null)
  }
 }
})

test('synthetic parser-to-simulator path selects each exact duration without reading actions or outcomes',async()=>{
 for(const build of builds)for(const mirror of [false,true])for(const seed of [1397,2137,3929,7907]){
  const f=input({...build,mirror}), params={...model,seed}
  for(const field of ['actions','fightResult']){
   Object.defineProperty(f.original,field,{get(){throw Error('not an input to this scope')}})
  }
  const old=run(f,{},params), next=run(f,{openedReports:f.opened},params)
  assert.deepEqual(notes(old),[])
  const [change]=notes(next)
  assert.deepEqual([change.side,change.weaponLevel,change.skillLevel,change.fromMs,change.toMs],[f.side,build.weapon,build.level,8000,8000])
  assert.deepEqual(await simulate4AsyncWithEngine(...f.pair,params,1,{...defaults,openedReports:f.opened},{pause:async()=>{}}),next)
  const shape=r=>r.trace.map(e=>[e.t,e.side,e.heroId,e.skillId,e.hits.map(h=>[h.slot,h.crit])])
  assert.deepEqual(shape(old),shape(next))
  assert.deepEqual(next.trace.filter(e=>e.heroId===HERO&&e.skillId===SKILL).map(e=>e.t),[9090,18180])
  if(build.weapon===30){
   const timings=r=>r.trace.filter(e=>e.heroId===HERO&&[500662,500663,500664].includes(e.skillId))
    .map(e=>[e.skillId,e.t,e.hits])
   assert.deepEqual(timings(old),timings(next))
   assert.deepEqual([...new Set(timings(next).map(x=>x[0]))].sort(),[500662,500663])
   assert.ok(timings(next).every(x=>x[2].length===0))
  }
  // The fitted marker is the 8000 ms window itself (9090 → 17090), so the opened-report run and
  // the stock run are the same fight: no hit differs, and the gap after 17090 is unprotected in
  // both.
  let inGap=0
  next.trace.forEach((row,i)=>row.hits.forEach((hit,j)=>{
    assert.equal(hit.damage,old.trace[i].hits[j].damage)
    if(row.side!==f.side&&row.t>=17090&&row.t<18180)inGap++
  }))
  assert.ok(inGap>0)
 }
 const host=readFileSync(new URL('../src/ui.js',import.meta.url),'utf8')
 assert.match(host,/cache\.get\(player\.reportId\)\?\?null/)
 assert.match(host,/simulate4AsyncWithEngine\([^\n]*openedReports/)
})

test('unknown, mismatched and unsupported originals preserve complete public output; legacy V4 is identical',async()=>{
 const gate=mutate=>{ for(const build of builds){
  const f=input(build)
  mutate(f)
  assert.deepEqual(openedMurphyBarrierScopes(f.pair,f.opened),[])
  sameBytes(run(f,{openedReports:f.opened}),run(f))
 } }
 for(const mutate of [
  f=>{f.opened[0]=null},
  f=>{delete f.original.type},
  f=>{f.original.type=24},
  f=>{f.original.version=7},
  f=>{f.original.id='different'},
  f=>{f.original.sides[1].npc=true},
  f=>{f.original.units[2].unitType=4},
  f=>{f.original.units[2].summonId=1},
  f=>{f.original.units=[f.original.units[2],...f.original.units]},
  f=>{f.original.units[2].skills[0].slot=1},
  f=>{f.original.units[2].rankLv=25},
  f=>{f.pair[0].heroes[2].star=27;f.original.sides[0].heroes[2].star=27;f.original.units[2].rankLv=27},
  f=>{const h=f.pair[0].heroes;[h[1],h[2]]=[h[2],h[1]]},
  f=>{f.pair[0].heroes[2].gear=[{equipId:1,equipLv:1,promote:0}]},
  f=>{f.pair[0].heroes[0].hp=30},
  f=>{f.pair[0].heroes[2].effects[0].value=42},
 ])gate(mutate)
 for(const config of [{weapon:9},{weapon:14},{weapon:16},{weapon:17},{weapon:29,level:39},
  {weapon:30},{...EW30,level:39},{...EW30,level:41},{weapon:15,level:40},{weapon:29,level:40},
  {...EW30,carrySlot:0},{...EW30,variant:500654},{level:34},{level:36},{carrySlot:0},{variant:500654},{extra:[[500655,35,3]]},
  {extra:[[500615,35,3]]},{extra:[[500625,35,2]]}]){
  const f=input(config)
  assert.deepEqual(openedMurphyBarrierScopes(f.pair,f.opened),[])
  sameBytes(run(f,{openedReports:f.opened}),run(f))
 }
 for(const build of builds){
  const f=input(build), modelNoBuffs={...model,buffs:0}
  sameBytes(run(f,{openedReports:f.opened},modelNoBuffs),run(f,{},modelNoBuffs))
  sameBytes(run(f,{engineVersion:'v4',openedReports:f.opened}),run(f,{engineVersion:'v4'}))
  const legacy=await simulate4AsyncWithEngine(...f.pair,model,1,{...defaults,engineVersion:'v4',openedReports:f.opened},{pause:async()=>{}})
  sameBytes(legacy,run(f,{engineVersion:'v4'}))
  const forged={murphyBarrierScopes:openedMurphyBarrierScopes(f.pair,f.opened)}
  sameBytes(run(f,forged),run(f))
 }
})

test('result and progress describe a conditional duration only, in all three languages',()=>{
 for(const build of builds){
 const f=input(build), applied=notes(run(f,{openedReports:f.opened}))
 for(const [lang,p,first] of [['zh','8 秒','首次减伤晚于施放'],['en','8 seconds','the first observed grant followed the cast declaration'],['de','8 Sekunden','beobachtete Reduktion nach dem Einsatz']]){
  const result=v41MurphyBarrierWindowNotes(applied,lang)
  assert.equal(result.length,1);assert.ok(result[0].includes(p))
  const line=progressEngineHtml(lang).match(/<p data-progress-murphy-barrier-window>([^<]+)<\/p>/)
  assert.ok(line?.[1].includes(p));assert.ok(line[1].includes(first));assert.ok(['15','35','30','40'].every(x=>line[1].includes(x)))
 }
 assert.deepEqual(v41MurphyBarrierWindowNotes([],'en'),[])
 assert.deepEqual(v41MurphyBarrierWindowNotes([{...applied[0],skillId:500661}],'en'),[])
 assert.deepEqual(v41MurphyBarrierWindowNotes([{...applied[0],weaponLevel:29}],'en'),[])
 }
})

test('parsed exact Murphy originals fail closed on wrong-phase or malformed companion carries',()=>{
 const err15=[500662,500663,500664,500605,500654,0,999999,null]
 const err30=[500660,500661,500605,500654,0,999999,null]
 for(const [build,invalid,valid] of [[builds[0],err15,[500660,500661]],[EW30,err30,[500662,500663,500664]]]){
  for(const id of invalid){
   const f=input({...build,extra:[[id,1,7]]})
   assert.deepEqual(openedMurphyBarrierScopes(f.pair,f.opened),[],`EW${build.weapon} companion ${id}`)
   sameBytes(run(f,{openedReports:f.opened}),run(f))
  }
  for(const extras of [[],valid.map((id,i)=>[id,1,5+i]),[[500645,build.level,1],[500625,30,3],[500635,1,4]]]){
   const f=input({...build,extra:extras})
   assert.equal(openedMurphyBarrierScopes(f.pair,f.opened).length,1)
  }
  for(const extra of [[[valid[0],2,5]],[[valid[0],1,5],[valid[0],1,6]],[[valid[0],1,5],[valid[1],1,5]],[[500645,build.level+1,1]]]){
   const f=input({...build,extra})
   assert.deepEqual(openedMurphyBarrierScopes(f.pair,f.opened),[],`EW${build.weapon} companion ${JSON.stringify(extra)}`)
  }
 }
})

test('matching object copies with non-numeric or missing companion IDs do not authorize a Murphy scope',()=>{
 for(const bad of [{skillLv:1,slot:7},{skillId:'500660',skillLv:1,slot:7},{skillId:NaN,skillLv:1,slot:7}]){
  const f=input(), h=f.pair[0].heroes[2], orig=f.original.sides[0].heroes[2], unit=f.original.units[2]
  for(const row of [h,orig,unit])row.skills=[...row.skills,{...bad}]
  assert.deepEqual(openedMurphyBarrierScopes(f.pair,f.opened),[])
 }
})

test('the two exact compiled amounts keep the exact stage, marker targets, clock, duration and all fitted state',()=>{
 for(const b of builds)for(const mirror of [false,true]){
  const f=input({...b,mirror,typed:true}), roster=f.pair[f.side], scope=openedMurphyBarrierScopes(f.pair,f.opened)[0]
  assert.equal(openedMurphyBarrierAmount(roster,f.original),true)
  const base=lineUp4(roster)[2], old=applyV41MurphyBarrierWindow(base,scope)
  const changed=applyV41MurphyBarrierWindow(base,scope,{backedAmount:true})
  const from=old.unit.skills[0].buffs[0], to=changed.unit.skills[0].buffs[0]
  const expected=b.weapon===30?.32:.305
  assert.ok(!isV41MurphyBarrierAmount({...changed.applied,toValue:b.weapon===30?.305:.32}))
  assert.ok(!isV41MurphyBarrierAmount({...changed.applied,amountBasis:'not-certified'}))
  if(b.weapon===30)assert.ok(!isV41MurphyBarrierAmount({...changed.applied,carrySlot:3}))
  assert.ok(isV41MurphyBarrierAmount(changed.applied))
  assert.equal(from.effects.get(76051),.311)
  assert.deepEqual(to.effects,new Map([[76051,expected]]))
  assert.equal(to.slots,from.slots)
  assert.deepEqual({...to,effects:from.effects},from)
  const restore={...changed.unit,skills:[{...changed.unit.skills[0],buffs:[from]},...changed.unit.skills.slice(1)]}
  assert.deepEqual(restore,old.unit)
  assert.equal(changed.unit.skills[0].state,base.skills[0].state)
  assert.equal(to.every,8000)
 }
})

test('public same-seed Alpha changes only the live in-window effect; the pinned pooled reference cancels in paired ratios',async()=>{
 for(const build of builds)for(const mirror of [false,true])for(const seed of [1397,2137,3929,7907]){
  const f=input({...build,mirror}), prepared=f.pair[f.side], raw=read(f.bytes,{openingWire:true})
  for(const field of ['actions','fightResult'])
   Object.defineProperty(raw,field,{get(){throw Error('not an input to amount eligibility')}})
  assert.ok(openedMurphyBarrierAmount(prepared,raw))
  const dedicated=f.side===0?[raw,null]:[null,raw], params={...model,seed}
  const before=run(f,{openedReports:f.opened},params)
  const revisedOptions={...defaults,openedReports:f.opened,murphyAmountReports:dedicated}
  const after=run(f,revisedOptions,params)
  assert.ok(isV41MurphyBarrierAmount(notes(after)[0]))
  assert.ok(!isV41MurphyBarrierAmount(notes(before)[0]))
  assert.deepEqual(await simulate4AsyncWithEngine(...f.pair,params,1,revisedOptions,{pause:async()=>{}}),after)
  const shape=r=>r.trace.map(e=>[e.t,e.side,e.heroId,e.skillId,e.hits.map(h=>[h.slot,h.crit])])
  assert.deepEqual(shape(before),shape(after))
  assert.deepEqual(after.trace.filter(e=>e.heroId===HERO&&e.skillId===SKILL).map(e=>e.t),[9090,18180])
  let first=0, repeat=0, outside=0
  after.trace.forEach((row,i)=>row.hits.forEach((hit,j)=>{
    const prior=before.trace[i].hits[j], t=row.t, hostile=row.side!==f.side
    if(hostile&&(t>=9090&&t<17090||t>=18180&&t<26180)){
     near(hit.damage/prior.damage,((build.weapon===30?.680:.695)/.689)**TAKEN_STATE_EXPONENT)
     if(t<17090)first++;else repeat++
    }else{
     assert.equal(hit.damage,prior.damage)
     outside++
    }
  }))
  assert.ok(first>0&&repeat>0&&outside>0)
  sameBytes(run(f,{...revisedOptions,engineVersion:'v4'},params),run(f,{engineVersion:'v4'},params))
 }
})

for(const build of builds)test(`EW${build.weapon} detached pulses distinguish both exact expiries, keep the untyped consumer and do not touch Gorilla`,()=>{
 const f=input({...build,typed:true}), a=f.pair[0], [l,r]=f.pair.map(lineUp4)
 // No real report data, new targeting or reference reset. These are authored
 // synthetic pulse times; a separate team member can receive the stock buff.
 const withSupport={...a,gorilla:{id:800004,hp:30_000_000,skills:[],effects:[]}}
 const [scope]=openedMurphyBarrierScopes(f.pair,f.opened)
 const old=applyV41MurphyBarrierWindow(l[2],scope).unit
 const exact=applyV41MurphyBarrierWindow(l[2],scope,{backedAmount:true}).unit
 const foe=lineUp4({heroes:[{id:50006,effects:[{effectId:50015,value:1000}],hp:30_000_000,
  skills:[{skillId:500645,skillLv:30,slot:1}]},{id:50016,effects:[{effectId:50015,value:1000}],hp:30_000_000,
  skills:[{skillId:501645,skillLv:30,slot:1}]}]})
 assert.ok(foe.every(u=>u.skills.length===1))
 const windows=[9089,9091,17089,17090,18179,18181,26179,26180]
 const timeRows=windows.map(t=>[t,1]).concat([[9092,6],[18182,6]])
 for(const [i,source] of foe.entries()){
  const data=source.skills[0]
  r[i]={...source,skills:timeRows.map(([at,target])=>({...data,at:at+i*0.1,every:Infinity,
   slots:{[target]:1},gorilla:target===6?1:0,rule:null}))}
 }
 for(let i=foe.length;i<r.length;i++)r[i]={...r[i],skills:[]}
 const runMurphy=unit=>nativeAlpha(withSupport,f.pair[1],{...model,seed:1397,spread:0,shields:0},1,
   {trace:true,demoLineups:[l.map((u,i)=>i===2?unit:{...u,skills:[]}),r]})
 const before=runMurphy(old), after=runMurphy(exact)
 const hits=o=>o.trace.flatMap(e=>e.hits.map(h=>({t:e.t,skill:e.skillId,...h})))
 const oldHits=hits(before), newHits=hits(after)
 assert.equal(newHits.length,timeRows.length*2)
 assert.deepEqual(newHits.map(h=>[h.t,h.slot,h.skill,h.crit]),oldHits.map(h=>[h.t,h.slot,h.skill,h.crit]))
 for(const [i,h] of newHits.entries()){
  const inWindow=h.slot===1&&(h.t>=9090&&h.t<17090||h.t>=18180&&h.t<26180)
  near(h.damage/oldHits[i].damage,inWindow?((build.weapon===30?.680:.695)/.689)**TAKEN_STATE_EXPONENT:1)
  assert.equal(h.absorbed,0)
 }
})

test('separate browser receipt keeps other Alpha inputs unchanged and refuses old-policy-only authorizations',()=>{
 for(const fields of [{},{combine:[0]},EW30,{...EW30,carrySlot:3},
  {...EW30,duplicateWeapon:30},{...EW30,duplicateRank:26},{...EW30,combine:[1]},
  {...EW30,extra:[[500662,2,5]]},{...EW30,mode:24},{...EW30,level:39},{weapon:14},{weapon:15,level:36},{rank:25},{mode:24},
  {combine:[1]},{combine:[0,1]},{combine:[0,0]},{duplicateWeapon:15},{duplicateRank:26},
  {extra:[[500662,1,6]]}]){
  const f=input(fields), initial=f.pair[0], result=v41BrowserMurphyAmountReport(initial,f.original,f.bytes)
  const positive=fields===EW30||!fields.weapon&&fields.level==null&&fields.rank==null&&fields.mode==null&&
   fields.duplicateWeapon==null&&fields.duplicateRank==null&&fields.extra==null&&
   (fields.combine==null||fields.combine.length===1&&fields.combine[0]===0)
  assert.equal(result!=null,positive,JSON.stringify(fields))
  assert.equal(v41BrowserOpenedReport(initial,f.original,f.bytes),f.original)
  const admit=run(f,{openedReports:f.opened,murphyAmountReports:[result,null]})
  assert.equal(notes(admit).some(isV41MurphyBarrierAmount),positive)
  if(!positive)assert.deepEqual(admit,run(f,{openedReports:f.opened}))
  assert.equal(v41BrowserMurphyAmountReport(initial,f.original,null),null)
  assert.equal(v41BrowserMurphyAmountReport(initial,{...f.original,id:'other'},f.bytes),null)
  if(positive)assert.equal(v41BrowserMurphyAmountReport(initial,result,null),result)
 }
})

test('missing immutable receipt, coherent edits, alternative stages, direct sides and disabled buffs do not change the amount',()=>{
 for(const [fields,edits] of [
  [{...EW30,weapon:29},h=>{h.weapon=30}],
  [{...EW30,level:39},h=>{h.skills=h.skills.map(s=>s.skillId===SKILL?{...s,skillLv:40}:s)}],
  [{...EW30,carrySlot:3},h=>{h.skills=h.skills.map(s=>s.skillId===SKILL?{...s,slot:2}:s)}],
  [{rank:25},(h,u)=>{h[u?'rankLv':'star']=26}],
  [{weapon:14},h=>{h.weapon=15}],
  [{level:34},h=>{h.skills=[{skillId:SKILL,skillLv:35,slot:2}]}],
  [{},h=>{h.effects=[{effectId:50015,value:11200}]}],
  [{},h=>{h.hp=12345678}]
 ]){
  const f=input({...fields,typed:true}), a=f.pair[0], o=f.original
  for(const [h,u] of [[a.heroes[2],false],[o.sides[0].heroes[2],false],[o.units[2],true]])edits(h,u)
  assert.equal(openedMurphyBarrierScopes(f.pair,f.opened).length,1,'legacy duration gate unchanged')
  assert.equal(openedMurphyBarrierAmount(a,o),false)
  assert.equal(notes(run(f,{openedReports:f.opened})).some(isV41MurphyBarrierAmount),false)
 }
 const f=input({typed:true}), a=f.pair[0], r=f.original
 for(const invalid of [{...r},read(f.bytes),null])assert.equal(openedMurphyBarrierAmount(a,invalid),false)
 const tweaked=input({typed:true});for(const h of [tweaked.pair[0].heroes[1],tweaked.original.sides[0].heroes[1],tweaked.original.units[1]])
  h.hp=1001
 assert.equal(openedMurphyBarrierAmount(tweaked.pair[0],tweaked.original),false)
 const plain=input(), source=read(plain.bytes,{openingWire:true}), saved=[{...plain.pair[0]},plain.pair[1]]
 delete saved[0].reportId
 assert.deepEqual(simulate4WithEngine(...saved,model,1,{...defaults,openedReports:[source,null],
  murphyAmountReports:[source,null]}),simulate4WithEngine(...saved,model,1,defaults))
 const abled=run(f,{openedReports:f.opened,murphyAmountReports:f.opened},{...model,buffs:0})
 const disabled=run(f,{}, {...model,buffs:0})
 assert.deepEqual(abled,disabled)
 for(const build of builds){
  const probe=input({...build,typed:true}), note=notes(run(probe,{openedReports:probe.opened}))[0]
  const percent=build.weapon===30?'32':'30.5'
  for(const [lang,p] of [['zh',percent+'%'],['en',percent+'%'],['de',percent.replace('.',',')+' %']]){
   assert.ok(v41MurphyBarrierWindowNotes([note],lang)[0].includes(p))
   assert.ok(!v41MurphyBarrierWindowNotes([{...note,amountBasis:undefined}],lang)[0].includes(p))
  }
 }
})

for(const build of builds)test(`EW${build.weapon} independent shield still absorbs the same amount and Murphy grants no shield himself`,()=>{
 const f=input({...build,typed:true}), a=f.pair[0], b=f.pair[1], [left,right]=[a,b].map(lineUp4)
 const [scope]=openedMurphyBarrierScopes(f.pair,f.opened)
 const before=applyV41MurphyBarrierWindow(left[2],scope).unit
 const after=applyV41MurphyBarrierWindow(left[2],scope,{backedAmount:true}).unit
 const attack=right[0].skills[0]
 const shield={slots:new Map([[5,1]]),perCast:100,perAttack:null,every:900,total:1}
 const peer={...attack,id:502155,at:9000,every:Infinity,ratio:0,enemyCount:0,slots:{},gorilla:0,
  rule:null,shield,buffs:[]}
 const shot={...attack,at:9091,every:Infinity,ratio:10_000/right[0].attack,enemyCount:1,
  slots:{5:1},gorilla:0,rule:null,shield:null,buffs:[],state:{dealt:1,taken:1,staticDealt:1,countered:0}}
 const run=u=>nativeAlpha(a,b,{...model,cap:10,seed:1397,spread:0,shields:1},1,{trace:true,
  demoLineups:[left.map((h,i)=>i===2?u:{...h,skills:i===0?[peer]:[]}),
   right.map((h,i)=>({...h,skills:i===0?[shot]:[]}))]})
 const quiet=run(before), adjusted=run(after)
 const pick=o=>o.trace.find(e=>e.t===9091)?.hits?.[0]
 assert.equal(quiet.trace.find(e=>e.skillId===502155).t,9000)
 assert.equal(adjusted.trace.find(e=>e.skillId===502155).t,9000)
 assert.equal(pick(quiet).slot,5)
 assert.equal(pick(adjusted).slot,5)
 assert.equal(pick(quiet).absorbed,100)
 assert.equal(pick(adjusted).absorbed,100)
 near(pick(adjusted).damage/pick(quiet).damage,((build.weapon===30?.680:.695)/.689)**TAKEN_STATE_EXPONENT)
 assert.equal(before.skills[0].shield,null)
 assert.equal(after.skills[0].shield,null)
})

const typedFlag = { offlineMurphyTypedTrace: true }
const observeHits = result => result.trace.flatMap(e => e.hits.filter(h => h.murphyTypedApplicability))
const stripObservations = result => ({ ...result, trace: result.trace.map(e => ({
 ...e, hits: e.hits.map(({murphyTypedApplicability, ...h}) => h)
})) })

test('opt-in Alpha trace requires genuine original amount admission; V4, default output and batch are unchanged', async () => {
 for (const build of builds) for (const mirror of [false,true]) {
  const f=input({...build,mirror,typed:true,opponents:[[50016,501645],[50017,501755],[50018,501825],[50019,501925],[50020,502025]]})
  const opts={...defaults,openedReports:f.opened}, params={...model,seed:1397}
  const go=extra=>simulate4WithEngine(...f.pair,params,3,{...opts,...extra})
  const before=go({}), after=go(typedFlag)
  assert.ok(observeHits(after).length>0)
  assert.equal(observeHits(before).length,0)
  assert.deepEqual(stripObservations(after),before)
  assert.deepEqual(await simulate4AsyncWithEngine(...f.pair,params,3,{...opts,...typedFlag},{pause:async()=>{}}),after)
  assert.deepEqual(go({...typedFlag,trace:false}),go({trace:false}))
  assert.deepEqual(go({...typedFlag,engineVersion:'v4'}),go({engineVersion:'v4'}))
  // Caller-provided scopes cannot carry a missing raw original past the public gate.
  assert.deepEqual(go({...typedFlag,openedReports:[],murphyWriters:new WeakMap()}),go({openedReports:[]}))
  assert.deepEqual(go({...typedFlag,murphyAmountReports:[{},{}]}),go({murphyAmountReports:[{},{}]}))
 }
})

test('modeled packet applicability is bounded by the actual writer, recipient and half-open grant; no change to crit, shield, HP or RNG', () => {
 const seeds=[1397,2137,3929,7907], observedCrit=new Set()
 for (const build of builds) for (const mirror of [false,true]) for (const seed of seeds) {
  const f=input({...build,mirror,typed:true}), side=f.side, other=1-side
  const lines=f.pair.map(lineUp4).map(s=>s.map(u=>({...u,skills:[]})))
  const original=lineUp4(f.pair[side])[2], scope=openedMurphyBarrierScopes(f.pair,f.opened)[0]
  assert.equal(openedMurphyBarrierAmount(f.pair[side],f.original),true)
  const exact=applyV41MurphyBarrierWindow(original,scope,{backedAmount:true})
  const writer=exact.unit, buff=writer.skills[0].buffs[0]
  lines[side][2]=writer
  // Synthetic labeled slots/clocks, not claims about the source's target or delay.
  const source=lineUp4({heroes:[[50016,501645],[50006,500645],[50017,501755]].map(([id,skillId])=>({
   id,hp:3e7,effects:[{effectId:50015,value:1000}],skills:[{skillId,skillLv:30,slot:1}]
  }))})
  const times=[9089,9090,9091,17089,17090,18181]
  source.forEach((u,i)=>{
   const sk=u.skills[0];lines[other][i]={...u,critRate:.5,critMult:2,skills:times.map(at=>({...sk,at,every:Infinity,
    enemyCount:1,rule:null,slots:{5:1},gorilla:0,buffs:[],shield:null}))}
  })
  const shield={...source[0].skills[0],id:502155,at:9090.5,every:Infinity,ratio:0,enemyCount:0,
   buffs:[],shield:{slots:new Map([[5,1]]),perCast:1e6,perAttack:null,every:900,total:1}}
  lines[side][0].skills=[shield]
  const writers=murphyTraceWriters(lines,[exact.applied])
  const go=(on,ls=lines)=>nativeAlpha(...f.pair,{...model,cap:19,seed},2,{
   trace:true,taken:true,bucketMs:500, demoLineups:ls,...(on?{...typedFlag,murphyWriters:writers}:{})})
  const before=go(false), result=go(true)
  assert.deepEqual(stripObservations(result),before)
  const sourceRows=result.trace.filter(e=>e.side===other&&[501645,500645,501755].includes(e.skillId))
  assert.equal(sourceRows.length,18)
  for(const e of sourceRows){
   const h=e.hits[0]; assert.ok(h.damage>0);assert.equal(h.slot,5)
   const d=h.murphyTypedApplicability
   const beforeGrantAtTie=e.t===9090 && result.trace.indexOf(e)<result.trace.findIndex(r=>r.side===side&&r.skillId===SKILL&&r.t===9090)
   if(e.skillId!==501645||[9089,17090].includes(e.t)||beforeGrantAtTie){assert.equal(d,undefined);continue}
   assert.equal(d.interpretation,'counterfactual-live-numerator-only')
   assert.deepEqual([d.source.heroId,d.source.slot,d.source.skillId,d.source.effectId,d.source.actionType,d.source.damageType],
    [50016,1,501645,5016450,1,1])
   assert.deepEqual([d.writer.side,d.writer.slot,d.writer.heroId,d.writer.skillId,d.writer.effectId,
    d.writer.markerId,d.writer.statId,d.writer.weaponLevel,d.writer.skillLevel,d.writer.value],
    [side,3,HERO,SKILL,5006550,500615,76051,build.weapon,build.level,build.weapon===15?.305:.320])
   assert.equal(d.writer.grantedAt,e.t>=18180?18180:9090);assert.equal(d.writer.expiresAt,d.writer.grantedAt+8000)
   near(d.legacyLiveNumerator,1-d.writer.value);near(d.counterfactualLiveNumerator,1)
   observedCrit.add(h.crit)
   if(e.t===9091){assert.equal(h.absorbed,h.damage);assert.equal(h.hpAfter,before.trace.find(x=>x.t===e.t&&x.skillId===e.skillId).hits[0].hpAfter)}
   else assert.equal(h.absorbed,0)
  }
  if(seed!==seeds[0])continue
  const zero=lines.map(s=>s.slice())
  zero[other][0]={...zero[other][0],attack:0}
  const zerohit=go(true,zero).trace.find(e=>e.t===9091&&e.skillId===501645).hits[0]
  assert.equal(zerohit.damage,0); assert.equal(zerohit.murphyTypedApplicability,undefined)
  // Removing the one candidate writer cannot also discard unrelated resistance.
  const stacked=lines.map(s=>s.slice())
  const generic={...buff,id:123456,every:500,slots:new Map([[5,1]]),selfWeight:0,count:1,
    effects:new Map([[76050,.10]])}
  stacked[side][1]={...stacked[side][1],skills:[{...writer.skills[0],id:12345,at:9090.75,every:Infinity,buffs:[generic]}]}
  const stackedHit=go(true,stacked).trace.find(e=>e.t===9091&&e.skillId===501645).hits[0].murphyTypedApplicability
  near(stackedHit.legacyLiveNumerator,.9*(1-stackedHit.writer.value));near(stackedHit.counterfactualLiveNumerator,.9)
  // A second writer overwrites the same marker, or supplies the same stat on
  // a different active marker. Neither a matching value nor a slot proves ownership.
  for(const [id,at] of [[500615,9089.5],[500615,9090.75],[123456,9090.75]]){
   const ls=lines.map(s=>s.slice())
   const otherBuff={...buff,id,every:500,slots:new Map([[5,1]]),selfWeight:0,count:1}
   ls[side][1]={...ls[side][1],skills:[{...writer.skills[0],id:12345,at,every:Infinity,buffs:[otherBuff]}]}
   const collision=go(true,ls)
   assert.deepEqual(stripObservations(collision),go(false,ls))
   assert.equal(collision.trace.find(e=>e.t===9091&&e.skillId===501645).hits[0].murphyTypedApplicability,undefined)
   // If the original was overwritten it doesn't silently reappear on foreign
   // expiry; if it overwrote the short foreign writer the overlap has elapsed.
   assert.equal(!!collision.trace.find(e=>e.t===17089&&e.skillId===501645).hits[0].murphyTypedApplicability,
     !(id===500615&&at===9090.75))
  }
 }
 assert.deepEqual(observedCrit,new Set([true,false]))
})
