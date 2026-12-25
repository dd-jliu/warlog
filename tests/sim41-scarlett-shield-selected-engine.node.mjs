import test from 'node:test'
import assert from 'node:assert/strict'
import { builtinModel4,simulate4 } from '../src/sim4.js'
import { simulate4 as nativeAlpha } from '../src/sim41-core.js'
import { simulate4WithEngine,simulate4AsyncWithEngine } from '../src/sim41.js'
import { isV41ScarlettShieldWindow } from '../src/sim41-scarlett-shield-window.js'
import { v41ScarlettShieldWindowNotes } from '../src/sim41-scarlett-shield-output.js'
import { v41SarahAllyWindowNotes } from '../src/sim41-sarah-ally-output.js'
import { v41McGregorSelfWindowNotes } from '../src/sim41-mcgregor-self-window-output.js'

const sk = (skillId,slot=1,skillLv=30) => ({skillId,slot,skillLv})
const hero = (id,skills=[],fields={}) => ({
  id,star:26,skills,hp:100_000_000,soldiers:100,gear:[],effects:[{effectId:50015,value:7000},
    {effectId:75650,value:0}],...fields
})
const a={heroes:[hero(50026,[sk(502615)],{hp:12000}),hero(50017)]}
const b={heroes:[hero(50010,[sk(501005)])]}
const model = {...builtinModel4,buffs:1,shields:1,counter:0,defScale:0,scale:0,spread:0,cap:25,seed:1397}
const opt={trace:true,engineVersion:'v4.1'}
const view=({engineExperiment,...value})=>value
const timing=({side,slot,heroId,skillId,t})=>[side,slot,heroId,skillId,t]

test('the real selected-lineup path expires the shield independently of report ID, with V4 and shield-off parity',async()=>{
 const old=nativeAlpha(a,b,model,1,opt), next=simulate4WithEngine(a,b,model,1,opt)
 const [row]=next.engineExperiment.applied
 assert.equal(next.engineExperiment.applied.length,1)
 assert.equal(row.side,0)
 assert.ok(isV41ScarlettShieldWindow(row))
 assert.deepEqual(next.trace.map(timing),old.trace.map(timing))
 assert.deepEqual(next.trace.filter(e=>e.heroId===50026).map(e=>e.t),[9090])
 assert.equal(old.trace.find(e=>e.hp[0][0]===0).t,13050)
 const idx=next.trace.findIndex((e,i)=>JSON.stringify(e)!==JSON.stringify(old.trace[i]))
 assert.equal(next.trace[idx].t,18850)
 assert.ok(old.trace[idx].hits[0].absorbed>4000)
 assert.equal(next.trace[idx].hits[0].absorbed,0)
 assert.equal(next.trace[idx].hits[0].damage,old.trace[idx].hits[0].damage)
 const noShield={...model,shields:0}
 const off=simulate4WithEngine(a,b,noShield,1,opt)
 assert.deepEqual(off.engineExperiment.applied,[])
 assert.deepEqual(view(off),nativeAlpha(a,b,noShield,1,opt))
 const shieldOnly=simulate4WithEngine(a,b,{...model,buffs:0},1,opt)
 assert.ok(shieldOnly.engineExperiment.applied.some(isV41ScarlettShieldWindow))
 assert.deepEqual(simulate4WithEngine(a,b,model,1,{trace:true}),simulate4(a,b,model,1,{trace:true}))
 const reverse=simulate4WithEngine(b,a,model,19,opt)
 assert.equal(reverse.engineExperiment.applied[0].side,1)
 const progress=[]
 const asyncValue=await simulate4AsyncWithEngine(b,a,model,19,opt,
   {onProgress:n=>progress.push(n),pause:async()=>{}})
 assert.deepEqual(reverse,asyncValue)
 assert.equal(progress.at(-1),19)
})

test('Sarah, new McGregor and Scarlett coexist in all languages, never classified as opening adjustments',()=>{
 const trio={heroes:[
   hero(50026,[sk(502615,2)]),
   hero(50027,[sk(502715,2)]),
   hero(50013,[sk(501362,3,1)],{weapon:30})
 ]}
 const result=simulate4WithEngine(trio,b,model,2,opt)
 const rows=result.engineExperiment.applied
 assert.deepEqual(rows.map(x=>[x.kind,x.slot]),[
   ['scarlett-shield-window',1],['sarah-aircraft-buff-window',2],['mcgregor-self-marker-window',3]])
 const phrases=[['zh','护盾在生效后持续 9 秒','攻击增益生效后持续 10 秒'],
   ['en','shield lasts 9 seconds','attack buff lasts 10 seconds'],
   ['de','Taktikschild gewährt, hält er 9 Sekunden','Verbündete gewährt, hält er 10 Sekunden']]
 for(const [lang,shield,air] of phrases){
   assert.equal(v41ScarlettShieldWindowNotes(rows,lang).length,1)
   assert.ok(v41ScarlettShieldWindowNotes(rows,lang)[0].includes(shield))
   assert.equal(v41SarahAllyWindowNotes(rows,lang).length,1)
   assert.ok(v41SarahAllyWindowNotes(rows,lang)[0].includes(air))
   assert.equal(v41McGregorSelfWindowNotes(rows,lang).length,1)
 }
 assert.deepEqual(v41ScarlettShieldWindowNotes(rows,'constructor'),v41ScarlettShieldWindowNotes(rows,'en'))
 assert.deepEqual(v41ScarlettShieldWindowNotes(rows.filter(x=>!isV41ScarlettShieldWindow(x)),'en'),[])
})
