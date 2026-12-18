import test from 'node:test'
import assert from 'node:assert/strict'
import {builtinModel4,loadoutOf} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'

const hero=(id,skill=null,hp=1e8)=>({id,hp,soldiers:500,weapon:30,gear:[],effects:[{effectId:50015,value:50000}],
 skills:skill?[{skillId:skill,skillLv:30,slot:2}]:[]})
const defenders=[50007,50006,50009,50016,50019]
const army=(remove,g)=>({heroes:defenders.map((id,i)=>hero(id,null,remove===i+1?0:1e8)),
 ...(g?{gorilla:{id:150001,hp:1e8,soldiers:500,skills:[],effects:[]}}:{})})
const first=(id,skill,remove,g,engineVersion)=>simulate4WithEngine({heroes:[hero(id,skill)]},army(remove,g),
 {...builtinModel4,spread:0,buffs:0,shields:0},1,{engineVersion,trace:true}).trace.find(e=>e.side===0&&e.skillId===skill)
const targets=event=>event.hits.map(x=>x.slot).sort((a,b)=>a-b)
for(const engine of ['v4','v4.1']){
 test(engine+' exact modeled Steel Barrage and Overdrive selectors do not pool',()=>{
  assert.deepEqual(targets(first(50017,501715,0,true,engine)),[1,2,3,4,5,6])
  assert.deepEqual(targets(first(50017,501765,0,true,engine)),[1,2,3,4,5,6])
  const overdrive=first(50017,501775,0,true,engine)
  assert.equal(overdrive.t,1144)
  assert.deepEqual(targets(overdrive),[1,2,6])
  assert.deepEqual(targets(first(50017,501775,1,true,engine)),[2,6])
  assert.deepEqual(targets(first(50017,501775,0,false,engine)),[1,2])
 })
}
test('Stetmann exact EW30 carry does not get the base 501015 selector as a fallback',()=>{
 const [base]=loadoutOf(hero(50010,501015))
 assert.equal(base.enemyCount,5);assert.equal(base.gorilla,10)
 for(const absent of [501055,501060,501090,501095]){
  assert.deepEqual(loadoutOf(hero(50010,absent)),[])
  for(const engine of ['v4','v4.1'])assert.equal(first(50010,absent,0,true,engine),undefined)
 }
})
