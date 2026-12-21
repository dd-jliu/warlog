import test from 'node:test'
import assert from 'node:assert/strict'
import {builtinModel4,lineUp4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'

const ids=[501800,501801,501802,501803,501804,501805]
const caps=[1,1,5,10,20,30]
const versions=['v4','v4.1']
const hero=id=>({id,hp:30_000_000,unitType:1,weapon:0,gear:[],effects:[{effectId:50015,value:1000}],skills:[]})
const lineup=i=>({heroes:[{...hero(50018),skills:[{skillId:ids[i],skillLv:caps[i],slot:1}]}]})
const foe=gorilla=>({
  heroes:[50006,50007,50008,50013,50014].map(hero),
  ...(gorilla?{gorilla:{...hero(1000000),unitType:4}}:{})
})
const timeline=(version,i,withGorilla)=>simulate4WithEngine(
  lineup(i),foe(withGorilla),{...builtinModel4,seed:981,cap:5},1,{engineVersion:version,trace:true}
).trace.filter(x=>x.side===0 && x.heroId===50018 && x.skillId===ids[i]).slice(0,3)
  .map(x=>[x.t,x.hits.map(y=>y.slot)])

test('only the exact fitted three-star base carry dispatches in either selected engine',()=>{
  for(const [i,id] of ids.entries()){
    assert.equal(lineUp4(lineup(i))[0].skills.filter(s=>s.id===id).length,i===3?1:0)
    for(const version of versions) for(const withGorilla of [false,true]) {
      assert.deepEqual(timeline(version,i,withGorilla).map(x=>x[0]),i===3?[1000,2000,3000]:[])
    }
  }
})

test('the three-star fit targets Gorilla alone, with no regular substitute',()=>{
  const skill=lineUp4(lineup(3))[0].skills.find(s=>s.id===501803)
  assert.deepEqual([skill.slots,skill.gorilla,skill.enemyCount],[{},15,1])
  for(const version of versions){
    assert.deepEqual(timeline(version,3,true),[[1000,[6]],[2000,[6]],[3000,[6]]])
    assert.deepEqual(timeline(version,3,false),[[1000,[]],[2000,[]],[3000,[]]])
  }
})
