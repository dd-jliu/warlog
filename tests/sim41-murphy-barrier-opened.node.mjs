import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { schema } from '../src/schema.js'
import { read } from '../src/read.js'
import { init } from '../src/player-card.js'
import { toPlayer,restoreSimulationInputs } from '../src/players.js'
import { builtinModel4,lineUp4 } from '../src/sim4.js'
import { simulate4WithEngine,simulate4AsyncWithEngine } from '../src/sim41.js'
import { openedMurphyBarrierScopes } from '../src/sim41-opened-report.js'
import { applyV41MurphyBarrierWindow,isV41MurphyBarrierWindow } from '../src/sim41-murphy-barrier-window.js'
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
function input({weapon=15,level=35,carrySlot=2,variant=SKILL,extra=[],mirror=false}={}){
 const player=[['user',[]],['totalHeroPower',2_000_000]]
 const entries=[[50009,500925],[50007,500725],[HERO,variant],[50010,501025],[50008,500830],
  [50027,502705],[50017,501755],[50018,501825],[50019,501925],[50020,502025]]
 const skills=([id,skill])=>id===HERO?[[skill,level,carrySlot],...extra]:[[skill,30,1]]
 const units=entries.map((entry,i)=>['units',[
  ['heroId',entry[0]],['index',i+1],['unitType',1],['rankLv',26],
  ['hpBeforeStart',30_000_000],['maxHp',30_000_000],['weaponLevel',entry[0]===HERO?weapon:0],
  ['effects',[['effectId',50015],['value',1000]]],['effects',[['effectId',50011],['value',.42]]],
  ['effects',[['effectId',50012],['value',1.65]]],
  ...skills(entry).map(([skillId,lv,slot])=>['skillInfos',[...(skillId===null?[]:[['skillId',skillId]]),['skillLv',lv],['slot',slot]]])
 ]])
 const bytes=Uint8Array.from(msg('LwBattleReport',[['uuid',1111111111111111111n],['type',8],['version',8],['player',player],['player',player],...units]))
 const original=read(bytes), order=mirror?[1,0]:[0,1], side=Number(mirror)
 const selected=order.map(i=>init(toPlayer(original,i)))
 const pair=selected.map(({player,h},i)=>restoreSimulationInputs({...player,heroes:h.slice()},i===side?original:null))
 return {pair,side,original, opened:mirror?[null,original]:[original,null]}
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
  assert.equal(next.every,8000);assert.equal(b.every,26280)
  assert.equal(next.effects,b.effects);assert.equal(next.slots,b.slots)
  assert.deepEqual({...next,every:26280},b)
  const restored={...result.unit,skills:[{...result.unit.skills[0],buffs:[b]},...result.unit.skills.slice(1)]}
  assert.deepEqual(restored,base)
  assert.equal(result.unit.hp,base.hp)
  if(build.weapon===30){
   assert.deepEqual(f.pair[f.side].heroes[2].skills.slice(1).map(s=>s.skillId),[500662,500663,500664])
   assert.deepEqual(base.skills.slice(1).map(s=>s.id),[500662,500663])
   assert.ok(base.skills.slice(1).every(s=>s.ratio===0&&s.buffs.length===0&&s.shield===null))
   for(let i=1;i<base.skills.length;i++)assert.equal(result.unit.skills[i],base.skills[i])
  }
  assert.equal(applyV41MurphyBarrierWindow(result.unit,scope).applied,null)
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
  assert.deepEqual([change.side,change.weaponLevel,change.skillLevel,change.fromMs,change.toMs],[f.side,build.weapon,build.level,26280,8000])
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
  let changed=0
  next.trace.forEach((row,i)=>row.hits.forEach((hit,j)=>{
    const was=old.trace[i].hits[j],t=row.t
    const inGap=row.side!==f.side&&(t>=17090&&t<18180||t>=26180)
    if(inGap){near(hit.damage/was.damage,(1-.311)**(-TAKEN_STATE_EXPONENT));changed++}
    else assert.equal(hit.damage,was.damage)
  }))
  assert.ok(changed>0)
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
