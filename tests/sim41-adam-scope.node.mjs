import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { builtinModel4, simulate4 as stock } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { isAdamEwSpikeWrite, allowsAdamEwRecipient } from '../src/sim41-adam-scope.js'

const origin = new URL('../src/sim41-core.js', import.meta.url)
const core = readFileSync(origin,'utf8').replace(/from '(\.\/[^']+)'/g,(_,p)=>"from '"+new URL(p,origin).href+"'")
const anchor = '            pool.splice(i, 1)\n          }\n        }\n      }\n      if (useShields'
assert.equal(core.split(anchor).length,2)
const observed = core.replace(anchor,`            if(at===9090 && me.id===50022) opts.observe({
              skill:sk.id, marker:buff.id, slot:k+1, seed,
              written:carried[side][k].get(buff.id)?.until===at+buff.every,
            })
`+anchor)
const readArm=async body=>(await import('data:text/javascript;base64,'+Buffer.from(body).toString('base64'))).simulate4
const trial=await readArm(observed)
const control=await readArm(observed.replace('const adamEwSpike = isAdamEwSpikeWrite(me.id, sk.id, buff.id, buff.onEnemy)','const adamEwSpike = false'))
const side=(ids,adamSkill)=>({heroes:ids.map(id=>({id,hp:7_000_000,soldiers:500,gear:[],effects:[{effectId:50015,value:15_000}],
 skills:id===50022&&adamSkill?[{skillId:adamSkill,skillLv:37,slot:2}]:[]}))})
const teams=skill=>[side([50007,50015,50022,50017,50006],skill),side([50009,50016,50019,50020,50013],0)]
const model={...builtinModel4,buffs:1,cap:10,seed:1397}
const run=(fn,teams,seed)=>{const rows=[];const out=fn(...teams,{...model,seed},1,{observe:x=>rows.push(x)});return {out,rows}}

test('exact EW guard drops wrong drawn recipients without changing draw/RNG or team defense',()=>{
 let rejected=0, accepted=0
 const a=teams(502255)
 for(const seed of [1397,2137,3929,7907]){
   const before=run(control,a,seed),after=run(trial,a,seed)
   const {adamExcludedRecipients=0}=after.out.engineRules??{}
   rejected+=adamExcludedRecipients
   assert.equal(before.rows.filter(x=>x.marker===502272&&x.written).length,5)
   assert.deepEqual(after.rows.filter(x=>x.marker===502272),before.rows.filter(x=>x.marker===502272))
   assert.deepEqual(after.rows.map(({written,...x})=>x),before.rows.map(({written,...x})=>x))
   const spike=after.rows.filter(x=>x.marker===502225)
   assert(spike.length>0)
   for(const r of spike){assert.equal(r.written,r.slot===2);if(r.written)accepted++}
   assert.equal(adamExcludedRecipients,spike.filter(x=>!x.written).length)
 }
 assert(rejected>0&&accepted>0)
})
test('actual ordinary lineup uses V4.1 opt-in; V4 and base Adam retain their behavior',()=>{
 const a=teams(502255)
 assert.deepEqual(simulate4WithEngine(...a,model,1,{}),stock(...a,model,1,{}))
 assert(simulate4WithEngine(...a,model,1,{engineVersion:'v4.1'}).engineRules.adamExcludedRecipients>0)
 const base=teams(502215)
 assert.deepEqual(run(trial,base,1397),run(control,base,1397))
 assert.deepEqual(simulate4WithEngine(...base,model,1,{engineVersion:'v4.1'}).engineRules,undefined)
})
test('only exact allied EW branch and positively typed original front missiles match',()=>{
 assert(isAdamEwSpikeWrite(50022,502255,502225,false))
 for(const x of [[50022,502215,502225,false],[50022,502255,502272,false],[50022,502255,502225,true],[50015,502255,502225,false]])assert(!isAdamEwSpikeWrite(...x))
 assert(allowsAdamEwRecipient(true,1,'missile'))
 for(const x of [[true,1,'tank'],[true,2,'air'],[true,3,'missile'],[false,1,'missile'],[true,2,undefined]])assert(!allowsAdamEwRecipient(...x))
})
