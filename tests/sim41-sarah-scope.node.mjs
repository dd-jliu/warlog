import test from 'node:test'
import assert from 'node:assert/strict'
import { isSarahAircraftAllyWrite, allowsSarahAircraftRecipient } from '../src/sim41-sarah-scope.js'
test('Sarah exact ally branch does not match enemies, other markers, or same IDs on a foreign owner',()=>{
 assert(isSarahAircraftAllyWrite(50027,502715,502715,false))
 for(const a of [[50027,502715,502715,true],[50027,502705,502715,false],
  [50027,502715,5027151,false],[50027,502715,501715,false],[50022,502715,502715,false]])
  assert(!isSarahAircraftAllyWrite(...a))
})
test('only positively typed aircraft regulars are eligible; unknown and support are excluded',()=>{
 assert(allowsSarahAircraftRecipient(true,'air'))
 for(const a of [[true,'missile'],[true,'tank'],[true,undefined],[false,'air'],[undefined,'air']])
  assert(!allowsSarahAircraftRecipient(...a))
})

import { readFileSync } from 'node:fs'
import { builtinModel4, simulate4 as stock } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'

const origin = new URL('../src/sim41-core.js', import.meta.url)
const core = readFileSync(origin,'utf8').replace(/from '(\.\/[^']+)'/g,(_,p)=>"from '"+new URL(p,origin).href+"'")
const anchor = '            pool.splice(i, 1)\n          }\n        }\n      }\n      if (useShields'
assert.equal(core.split(anchor).length,2)
const observed = core.replace(anchor,`            if(at===9090 && me.id===50027) opts.observe({
              skill:sk.id, marker:buff.id, slot:k+1, seed,
              written:carried[side][k].get(buff.id)?.until===at+buff.every,
            })
`+anchor)
const readArm=async body=>(await import('data:text/javascript;base64,'+Buffer.from(body).toString('base64'))).simulate4
const trial=await readArm(observed)
const control=await readArm(observed.replace('const sarahAircraft = isSarahAircraftAllyWrite(me.id, sk.id, buff.id, buff.onEnemy)','const sarahAircraft = false'))
const side=(ids,skill)=>({heroes:ids.map(id=>({id,hp:7_000_000,soldiers:500,gear:[],effects:[{effectId:50015,value:15_000}],
 skills:id===50027&&skill?[{skillId:skill,skillLv:37,slot:2}]:[]}))})
const teams=skill=>[side([50007,50015,50027,50017,50006],skill),side([50009,50016,50019,50020,50013],0)]
const model={...builtinModel4,buffs:1,cap:10,seed:1397}
const run=(fn,teams,seed)=>{const rows=[];const out=fn(...teams,{...model,seed},1,{trace:true,observe:x=>rows.push(x)});return {out,rows}}
test('real trial scheduler preserves enemy hit and RNG draw, suppresses only nonaircraft ally writes',()=>{
 const sides=teams(502715)
 for(const seed of [1397,2137,3929,7907]){
  const before=run(control,sides,seed),after=run(trial,sides,seed)
  assert(before.rows.length>0)
  assert.deepEqual(after.rows.map(({written,...x})=>x),before.rows.map(({written,...x})=>x))
  assert.deepEqual(after.out.trace[0].hits,before.out.trace[0].hits)
  assert(after.rows.some(r=>r.written))
  assert(after.rows.some(r=>!r.written))
  for(const r of after.rows) assert.equal(r.written,[3,4].includes(r.slot))
  assert.equal(after.out.engineRules.sarahExcludedRecipients,after.rows.filter(r=>!r.written).length)
 }
 assert.deepEqual(simulate4WithEngine(...sides,model,1,{}),stock(...sides,model,1,{}))
 assert(simulate4WithEngine(...sides,model,1,{engineVersion:'v4.1'}).engineRules.sarahExcludedRecipients>0)
 assert.deepEqual(run(trial,teams(502705),1397),run(control,teams(502705),1397))
})
