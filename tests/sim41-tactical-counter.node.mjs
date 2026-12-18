import test from 'node:test'
import assert from 'node:assert/strict'
import { simulate4WithEngine } from '../src/sim41.js'
import { builtinModel4, lineUp4 } from '../src/sim4.js'

const controlledHero=(id,skill)=>({
 id,hp:1e9,soldiers:100,weapon:0,gear:[],effects:[{effectId:50015,value:10000}],
 skills:skill?[{skillId:skill,skillLv:30,slot:2}]:[]
})
const cases=[
 ['Tank into Aircraft',50009,500955,50021,50006,50013],
 ['Aircraft into Missile',50017,501765,50013,50021,50006],
 ['Missile into Tank',50016,501655,50006,50013,50021]
]
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-10,`${x} != ${y}`)
for(const [direction,id,skillId,countered,same,reverse] of cases){
 test(`tactical hit: ${direction} applies the configured cut in both engines`,()=>{
  const actor={heroes:[controlledHero(id,skillId)]}
  const skill=lineUp4(actor)[0].skills[0]
  assert.equal(skill.id,skillId)
  assert.ok(skill.ratio>0)
  for(const engineVersion of ['v4','v4.1']){
   const hit=(target,counter,side)=>{
    const foe={heroes:[controlledHero(target)]}
    const pair=side?[foe,actor]:[actor,foe]
    const m={...builtinModel4,buffs:0,shields:0,scale:0,spread:0,cap:25,counter}
    const r=simulate4WithEngine(...pair,m,1,{engineVersion,trace:true})
    const amount=r.trace.find(e=>e.side===side&&e.skillId===skillId&&e.hits.length)?.hits[0]?.damage
    assert.ok(amount>0)
    return amount
   }
   for(const side of [0,1])for(const counter of [0,.2,.275]){
    near(hit(countered,counter,side)/hit(same,counter,side),1-counter)
    near(hit(reverse,counter,side)/hit(same,counter,side),1)
    // Changing the model's cut also recomputes what was already in the learned ratio.
    near(hit(countered,counter,side)/hit(countered,0,side),
     (1-counter)/(1-counter*skill.state.countered))
   }
  }
 })
}
