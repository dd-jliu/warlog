import test from 'node:test'
import assert from 'node:assert/strict'
import { schema } from '../src/schema.js'
import { read } from '../src/read.js'
import { originalOpeningWire } from '../src/opening-wire.js'
import { toPlayer, restoreSimulationInputs } from '../src/players.js'
import { simulate4 as nativeAlpha } from '../src/sim41-core.js'
import { builtinModel4, lineUp4, supportOf, simulate4 } from '../src/sim4.js'
import { simulate4WithEngine, simulate4AsyncWithEngine } from '../src/sim41.js'
import { v41BrowserOpenedReport, v41BrowserMcgregorEw30Report } from '../src/sim41-browser-opening.js'
import { isMcgregorEw30FirstNormal, mcgregorEw30FirstNormalChanges,
  mcgregorEw30FirstNormalNotes, openedMcgregorEw30FirstNormal } from '../src/sim41-mcgregor-ew30-first-normal.js'

const HERO=50013, SKILL=501375
const rows=[[501375,40,1],[501355,40,2],[501325,40,3],[501330,1,4],[501360,1,5],[501361,1,6],[501362,1,7]]
const v=n=>{let b=BigInt(n);const a=[];while(b>127n){a.push(Number(b&127n)|128);b>>=7n};return [...a,Number(b)]}
const msg=(name,entries)=>entries.flatMap(([field,x,override])=>{
 const [key,[,type,nested]]=Object.entries(schema['.protobuf.'+name]).find(([,s])=>s[0]===field)
 const tag=Number(key)*8
 if(override===0)return [...v(tag),...v(x)]
 if(type===11){const data=msg(nested.slice('.protobuf.'.length),x);return [...v(tag+2),...v(data.length),...data]}
 if(type===2){const f=new Uint8Array(4);new DataView(f.buffer).setFloat32(0,x,true);return [...v(tag+5),...f]}
 assert.ok(type===3||type===5||type===8)
 return [...v(tag),...v(x)]
})
const rate = entries=>['effects',[['effectId',75650],...entries]]
function packet({ side=0,formation=3,rank=26,weapon=30,skills=rows,speed=[],combine=[],mode=8,version=8,
  awaken=null,summon=null, other=[] }={}) {
 const team=[50006,50009,50022,50021], rivals=[50007,50010,50016,50017,50027]
 team.splice(formation-1,0,HERO)
 const teams=side===0?[team,rivals]:[rivals,team]
 const units=teams.flatMap((ids,j)=>ids.map((id,k)=>{
  const exact=j===side&&id===HERO, i=j*5+k+1
  const carries=exact?skills:[]
  return ['units',[
   ['heroId',id],['index',i],['unitType',1],['hpBeforeStart',30_000_000],['maxHp',30_000_000],
   ['rankLv',exact?rank:26],['effects',[['effectId',50015],['value',10000]]],
   ...carries.map(([skillId,skillLv,slot])=>['skillInfos',[['skillId',skillId],['skillLv',skillLv],['slot',slot]]]),
   ...(exact?[
    ...(weapon==null?[]:[['weaponLevel',weapon]]),...(awaken==null?[]:[['awakenLv',awaken]]),
    ...(summon==null?[]:[['summonId',summon]]), ...speed,...other
   ]:[])
  ]]
 }))
 const person=[['user',[]]]
 return Uint8Array.from(msg('LwBattleReport',[['uuid',1000000000000000002n],['type',mode],['version',version],
   ['player',person],['player',person],...units,...combine.map(flag=>['isCombineReport',flag])]))
}
const select=(r,side)=>restoreSimulationInputs(toPlayer(r,side),r)
const scenario=(args={})=>{
 const bytes=packet(args), plain=read(bytes), original=read(bytes,{openingWire:true})
 const side=args.side??0
 const pair=[select(plain,side),select(plain,1-side)]
 return {bytes,plain,original,pair,side}
}
const opts={engineVersion:'v4.1',trace:true}
const model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,cap:5,seed:1397}
const clocks=r=>(r.trace??[]).filter(e=>e.skillId===SKILL).map(e=>[e.slot,e.t])
const approved=r=>r.engineExperiment.applied.filter(isMcgregorEw30FirstNormal)
const run=(pair,extra={},params=model)=>simulate4WithEngine(...pair,params,1,{...opts,...extra})

test('verified formation slot 3 and skill slot 1: actual 1800/3150/4500 becomes 1350/2700/4050, 1350 remains the interval',async()=>{
 for(const side of [0,1])for(const selectedSide of [0,1])for(const seed of [1397,2137]){
  const {pair,plain,bytes}=scenario({side})
  if(selectedSide===1)pair.reverse()
  assert.equal(v41BrowserOpenedReport(pair[selectedSide],plain,bytes),plain)
  const genuine=v41BrowserMcgregorEw30Report(pair[selectedSide],plain,bytes)
  assert.ok(genuine)
  for(const field of ['actions','fightResult'])
   Object.defineProperty(genuine,field,{get(){throw Error('replay/outcome is not input to this estimate')}})
  const p=pair[selectedSide], opening=originalOpeningWire(genuine,{reportId:p.reportId,side,slot:3,heroId:HERO})
  assert.equal(opening.attackSpeed.status,'unobserved')
  assert.ok(opening.skillCarry.rows.some(s=>s.skillId===SKILL&&s.slot===1&&s.skillLv===40))
  const dedicated=selectedSide===0?[genuine,null]:[null,genuine], params={...model,seed}
  const normalReports=selectedSide===0?[plain,null]:[null,plain]
  const current={...opts,openedReports:normalReports,mcgregorEw30OpenedReports:dedicated}
  const baseline=run(pair,{openedReports:normalReports},params)
  const after=run(pair,current,params)
  assert.deepEqual(clocks(baseline),[[3,1800],[3,3150],[3,4500]])
  assert.deepEqual(clocks(after),[[3,1350],[3,2700],[3,4050]])
  const [detail]=approved(after)
  assert.deepEqual([detail.side,detail.slot,detail.repeatMs,detail.rank],[selectedSide,3,1350,26])
  assert.deepEqual(after.engineExperiment.applied.filter(x=>!isMcgregorEw30FirstNormal(x)),baseline.engineExperiment.applied)
  assert.deepEqual(await simulate4AsyncWithEngine(...pair,params,1,current,{pause:async()=>{}}),after)
  // Compare only the fixed live-roster control. In a real fight the shifted
  // dispatch can change event interleaving, deaths and later targets.
  for(const r of [baseline,after])assert.ok(r.trace.filter(e=>e.skillId===SKILL).every(e=>e.hits.length===1))
  assert.deepEqual(run(pair,{...current,engineVersion:'v4'},params),simulate4(...pair,params,1,{trace:true}))
 }
})

test('exact selected clock works with buffs disabled; a capped run only gets a conditional note, not a cast claim',()=>{
 const {pair,original}=scenario(), proof={mcgregorEw30OpenedReports:[original,null]}
 assert.deepEqual(clocks(run(pair,proof,{...model,buffs:0})),[[3,1350],[3,2700],[3,4050]])
 const capped=run(pair,proof,{...model,cap:1.2})
 assert.deepEqual(clocks(capped),[])
 const [r]=approved(capped);assert.ok(r)
 for(const [lang,p] of [['zh',/若释放.*1\.35 秒.*不是命中时间/],['en',/if he attacks.*1\.35 s.*not impact time/],
  ['de',/Falls er angreift.*1,35 s.*keinen Wert.*nicht der Trefferzeitpunkt/]]){
  const output=mcgregorEw30FirstNormalNotes([r,{...r,slot:1},{...r,weaponLevel:29}],lang)
  assert.equal(output.length,1)
  assert.ok(output[0].startsWith(lang==='zh'?'A 麦格雷戈：':'A McGregor: '),output[0])
  assert.match(output[0],p)
 }
})

test('cache and runtime refuse unsupported original modes, formation, stages, combined tags and all non-unobserved 75650 shapes',()=>{
 for(const config of [
  {mode:24},{version:7},{formation:2},{formation:1},{formation:5},{rank:25},{weapon:29},{weapon:null},
  {awaken:1},{summon:4},{combine:[1]},{combine:[0,0]},{combine:[0,1]},
  {speed:[rate([])]},{speed:[rate([['value',0]])]},{speed:[rate([['value',.1]])]},
  {speed:[rate([['value',0,0]])]},{speed:[rate([['value',0],['value',0]])]},
  {speed:[rate([['value',0]]),rate([['value',0]])]},
  {other:[['weaponLevel',30]]},{other:[['rankLv',26]]},
  {skills:[[SKILL,39,1],...rows.slice(1)]},{skills:[[SKILL,40,4],...rows.slice(1)]},
  {skills:[...rows.slice(0,4),[501345,40,5]]},{skills:[...rows.slice(0,4),[999999,1,5]]},
  {skills:[...rows.slice(0,4),[SKILL,40,5]]},{skills:rows.filter(s=>s[2]!==4)},{skills:rows.filter(s=>s[0]!==501361)}
 ]){
  const {pair,plain,original,bytes}=scenario(config), label=JSON.stringify(config)
  assert.equal(v41BrowserMcgregorEw30Report(pair[0],plain,bytes),null,label)
  assert.equal(openedMcgregorEw30FirstNormal(pair[0],original),null,label)
  const fallback=run(pair), denied=run(pair,{mcgregorEw30OpenedReports:[original,null]})
  assert.deepEqual(denied,fallback,label)
 }
 const {pair,plain,original,bytes}=scenario({combine:[0]})
 assert.ok(v41BrowserMcgregorEw30Report(pair[0],plain,bytes))
 assert.ok(v41BrowserMcgregorEw30Report(pair[0],original,null))
 assert.equal(v41BrowserMcgregorEw30Report(pair[0],plain,null),null)
 for(const r of [plain,{...original},{...original,id:'another-id'},null]){
  assert.deepEqual(run(pair,{mcgregorEw30OpenedReports:[r,null],allowSavedOpeningAssumption:true}),run(pair))
 }
})

test('selected-side or coherently edited actor payload cannot alter the decoded rank/stage/carry/speed/HP/gear',()=>{
 for(const [cfg,edit] of [
  [{rank:25},(h,u)=>{h[u?'rankLv':'star']=26}],
  [{weapon:29},h=>{h.weapon=30}],
  [{skills:[[SKILL,39,1],...rows.slice(1)]},h=>{h.skills=h.skills.map(s=>s.skillId===SKILL?{...s,skillLv:40}:s)}],
  [{speed:[rate([['value',0]])]},h=>{h.effects=h.effects.filter(e=>e.effectId!==75650)}],
  [{},h=>{h.hp=12345678}],
  [{},h=>{h.effects=[{effectId:50015,value:1234}]}]
 ]){
  const {pair,original}=scenario(cfg), h=pair[0].heroes[2], x=original.sides[0].heroes[2], u=original.units[2]
  for(const [entity,kind] of [[h,false],[x,false],[u,true]])edit(entity,kind)
  assert.equal(openedMcgregorEw30FirstNormal(pair[0],original),null)
  assert.deepEqual(approved(run(pair,{mcgregorEw30OpenedReports:[original,null]})),[])
 }
 const {pair,original}=scenario()
 pair[0].heroes[2].gear=[{equipId:1,equipLv:1,promote:0}]
 original.sides[0].heroes[2].gear=[{equipId:1,equipLv:1,promote:0}]
 assert.deepEqual(approved(run(pair,{mcgregorEw30OpenedReports:[original,null]})),[])
 const edited=scenario()
 ;[edited.pair[0].heroes[1],edited.pair[0].heroes[2]]=[edited.pair[0].heroes[2],edited.pair[0].heroes[1]]
 ;[edited.original.sides[0].heroes[1],edited.original.sides[0].heroes[2]]=[edited.original.sides[0].heroes[2],edited.original.sides[0].heroes[1]]
 assert.deepEqual(approved(run(edited.pair,{mcgregorEw30OpenedReports:[edited.original,null]})),[])
})

test('a modeled attack-speed writer on either side or support vetoes only the EW30 dispatch candidate',()=>{
 const {pair,original}=scenario(), l=pair.map(lineUp4), sup=pair.map(side => supportOf(side))
 assert.equal(mcgregorEw30FirstNormalChanges(pair,[original,null],l,sup).length,1)
 // There is no stock normal-speed writer in the measured fixture. Model an
 // explicit writer to verify veto, no assumed approximation to its effect.
 for(const side of [0,1]){
  const forged=structuredClone(l)
  forged[side][0].skills=[{buffs:[{effects:new Map([[75650,.1]])}]}]
  assert.deepEqual(mcgregorEw30FirstNormalChanges(pair,[original,null],forged,sup),[])
  const support=structuredClone(sup)
  support[side].push({skills:[{buffs:[{effects:new Map([[75650,.1]])}]}]})
  assert.deepEqual(mcgregorEw30FirstNormalChanges(pair,[original,null],l,support),[])
 }
 const deny=edit=>{
  const drift=structuredClone(l), mc=drift[0][2]
  const delayed=mc.skills.find(s=>s.id===501361), skill=mc.skills.find(s=>s.id===SKILL)
  edit(delayed,delayed.buffs[0],skill,drift)
  assert.deepEqual(mcgregorEw30FirstNormalChanges(pair,[original,null],drift,sup),[])
 }
 for(const at of [0,1000,1349,1350,1351,8271,8273,NaN])deny(s=>{s.at=at})
 deny(s=>{s.every=1000})
 deny((s,b)=>{b.onEnemy=true})
 deny((s,b)=>{b.slots.set(1,1)})
 deny((s,b)=>{b.selfWeight=24})
 deny((s,b)=>{b.every=24545})
 deny((s,b)=>{b.effects.set(75750,.1)})
 deny((s,b)=>{b.effects.set(75650,-.2)})
 deny((s,b)=>{b.id=501331})
 deny((s,b,normal)=>{normal.every=1400})
 deny((s,b,normal,p)=>{p[0][0].skills.push({...s,buffs:[{...b,effects:new Map([[75750,.25]])}]})})
 deny((s,b,normal,p)=>{p[1][0].skills.push({...s})})
 deny((s,b,normal,p)=>{p[0][2].skills.push({...s})})
 assert.equal(l[0][2].skills.find(s=>s.id===SKILL).at,1800,'observing changes does not mutate native input')
})

test('full selected output matches independently prepared only-at change in a fixed living-roster prefix',()=>{
 const {pair,original}=scenario(), r=[original,null], lineups=pair.map(lineUp4)
 const after=run(pair,{mcgregorEw30OpenedReports:r})
 const mc=lineups[0][2], expected={...mc,skills:mc.skills.map(s=>s.id===SKILL?{...s,at:1350}:s)}
 const exact=nativeAlpha(...pair,model,1,{trace:true,demoLineups:[
  lineups[0].map((u,i)=>i===2?expected:u),lineups[1]
 ]})
 // At cap 5s the unrelated EW30 self-marker adjustment has not cast.
 const {engineExperiment,...actual}=after
 assert.deepEqual(actual,exact)
 const native=mc.skills.find(s=>s.id===SKILL), next=expected.skills.find(s=>s.id===SKILL)
 assert.deepEqual({...next,at:1800},native)
 for(const key of ['slots','state','buffs'])assert.equal(native[key],next[key])
})
