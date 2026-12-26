import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {excludesWilliamsFrontWrite as excludes} from '../src/v41-williams-front-scope.js'
import {builtinModel4,simulate4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {simulationRulePresentation} from '../src/simulator-rule-notes.js'

const origin=new URL('../src/sim41-core.js', import.meta.url)
const core=file(origin,'utf8').replace(/from '(\.\/[^']+)'/g,(_,p)=>"from '"+new URL(p,origin).href+"'")
const anchor='            pool.splice(i, 1)\n          }\n        }\n      }\n      if (useShields'
assert.equal(core.split(anchor).length,2)
const observer=core.replace(anchor,`            if(me.id===50007) opts.observe({at,skill:sk.id,marker:buff.id,slot:k+1,seed,
              value:carried[side][k].get(buff.id)??null});
`+anchor)
const load=async s=>(await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'))).simulate4
const trial=await load(observer)
const baseline=await load(observer.replace('else if (excludesWilliamsFrontWrite({','else if (false && excludesWilliamsFrontWrite({'))
const team=(ids,skill)=>({heroes:ids.map(id=>({id,hp:7e6,soldiers:400,effects:[{effectId:50015,value:20e3}],
 skills:id===50007&&skill?[{skillId:skill,skillLv:37,slot:2}]:[]}))})
const foes=team([50009,50016,50019,50020,50013],0)
const model={...builtinModel4,buffs:1,cap:10,seed:1397}
const run=(fn,team,seed)=>{const rows=[];const out=fn(team,foes,{...model,seed},1,{trace:true,observe:x=>rows.push(x)});return {out,rows}}
test('the exact branch excludes rear and support, retains both front slots including eligible self',()=>{
 const x={heroId:50007,skillId:500755,markerId:500710,onEnemy:false,recipientRegular:true}
 for(const slot of [1,2])assert(!excludes({...x,recipientSlot:slot}))
 for(const slot of [3,4,5,6])assert(excludes({...x,recipientSlot:slot}))
 assert(excludes({...x,recipientRegular:false,recipientSlot:1}))
 for(const y of [{skillId:500775},{skillId:500780},{onEnemy:true},{markerId:500715},{markerId:500781},{heroId:50008}])
  assert(!excludes({...x,...y,recipientSlot:4}))
})
test('all EW10 star ranks 500750-500754 share the same front-row filter as 500755',()=>{
 for(const skillId of [500750,500751,500752,500753,500754]){
  const x={heroId:50007,skillId,markerId:500710,onEnemy:false,recipientRegular:true}
  for(const slot of [1,2])assert(!excludes({...x,recipientSlot:slot}),`skillId ${skillId} slot ${slot}`)
  for(const slot of [3,4,5,6])assert(excludes({...x,recipientSlot:slot}),`skillId ${skillId} slot ${slot}`)
  assert(excludes({...x,recipientRegular:false,recipientSlot:1}))
 }
})
test('real Alpha scheduler drops only an ineligible draw, without refill or changing duration, amount or RNG',()=>{
 let rejected=0,accepted=0,frontSelf=0
 const mk=(casterFront)=>team(casterFront?[50007,50015,50022,50017,50006]:[50022,50015,50007,50017,50006],500755)
 for(const front of [true,false])for(const seed of Array.from({length:12},(_,i)=>i*13579+1397)){
  const a=mk(front),x=run(baseline,a,seed),y=run(trial,a,seed)
  assert.equal(x.rows.length,1);assert.equal(y.rows.length,1)
  assert.deepEqual(y.rows.map(({value,...p})=>p),x.rows.map(({value,...p})=>p))
  assert.deepEqual(y.out.trace,x.out.trace)
  const r=y.rows[0]
  if(r.slot<=2){accepted++;assert.deepEqual(r,x.rows[0]);if(front&&r.slot===1)frontSelf++}
  else {rejected++;assert.equal(r.value,null);assert.equal(y.out.engineRules.williamsExcludedRecipients,1)}
  assert.deepEqual(simulate4WithEngine(a,foes,{...model,seed},1,{engineVersion:'v4'}),simulate4(a,foes,{...model,seed},1))
 }
 assert(accepted>0&&rejected>0&&frontSelf>0)
})
test('the 500775 allied team defense and 500780 Overwhelm paths keep full stock behavior',()=>{
 for(const skill of [500775,500780]){
  const a=team([50022,50015,50007,50017,50006],skill)
  const x=run(baseline,a,1397),y=run(trial,a,1397)
  assert.deepEqual(x,y)
  if(skill===500775)assert(x.rows.some(r=>r.marker===500750&&r.slot>2&&r.value))
  else assert(x.out.trace.some(e=>e.skillId===500780))
 }
})
test('localized explanatory copy exists and is displayed only when exclusion was applied',()=>{
 const body=file(new URL('../src/simulator-rule-notes.js',import.meta.url),'utf8')
 for(const [lang,copy] of [['zh','Williams 的钢铁之心增益已跳过非前排英雄。'],['en','Williams’s Iron Will skipped recipients outside the front row.'],['de','Williams’ Schutzbonus wurde nicht auf Helden außerhalb der vorderen Reihe angewendet.']]){
  assert(body.includes(copy))
  assert.deepEqual(simulationRulePresentation({engineApplied:[],williamsExcluded:1},lang).rest,[copy])
  assert.deepEqual(simulationRulePresentation({engineApplied:[],williamsExcluded:0},lang).rest,[])
 }
 assert(body.includes('if(last.williamsExcluded>0)lines.push(c.williams)'))
})
