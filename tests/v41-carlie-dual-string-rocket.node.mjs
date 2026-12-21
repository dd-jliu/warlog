import test from 'node:test'
import assert from 'node:assert/strict'
import {builtinModel4,lineUp4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'

const ids = [501900, 501901, 501902, 501903, 501904, 501905]
const caps = [1, 1, 5, 10, 20, 30]
const versions = ['v4', 'v4.1']
const hero = (id, hp = 30_000_000) => ({
  id, hp, unitType: 1, weapon: 0, gear: [],
  effects: [{effectId:50015, value:1000}], skills: []
})
const lineup = (i, weapon = 0, skillLv = caps[i]) =>
  ({heroes:[{...hero(50019),weapon,skills:[{skillId:ids[i],skillLv,slot:1}]}]})
const foe = emptyFront => ({
  heroes:[hero(50006,emptyFront?0:30_000_000),hero(50007),hero(50008),hero(50013),hero(50014)],
  gorilla:{...hero(1000000),unitType:4}
})
const attacks = (engineVersion,a,i,emptyFront=false) => simulate4WithEngine(
  a,foe(emptyFront),{...builtinModel4,seed:981,cap:5},1,{engineVersion,trace:true}
).trace.filter(x=>x.side===0 && x.skillId===ids[i]).slice(0,3)
  .map(x=>[x.t,x.hits.map(y=>y.slot)])

test('only the two fitted normal carries dispatch in either selected engine', () => {
  for (const [i,id] of ids.entries()) {
    assert.equal(lineUp4(lineup(i))[0].skills.filter(s=>s.id===id).length, i>=4?1:0)
    for (const version of versions) {
      const timeline=attacks(version,lineup(i),i).map(x=>x[0])
      assert.deepEqual(timeline,i>=4?[1000,2000,3000]:[])
    }
  }
})

test('the two fitted ranks have distinct target pools; four-star does not retarget', () => {
  const four=lineUp4(lineup(4))[0].skills[0]
  const five=lineUp4(lineup(5))[0].skills[0]
  assert.deepEqual([four.slots,four.gorilla,four.enemyCount],[{1:8},0,1])
  assert.deepEqual([five.slots,five.gorilla,five.enemyCount],[{1:831,2:535,3:42,4:29,5:33},35,1])
  for(const version of versions) {
    assert.deepEqual(attacks(version,lineup(4),4),[[1000,[1]],[2000,[1]],[3000,[1]]])
    assert.deepEqual(attacks(version,lineup(4),4,true),[[1000,[]],[2000,[]],[3000,[]]])
    assert.deepEqual(attacks(version,lineup(5,30,40),5),[[1000,[1]],[2000,[1]],[3000,[4]]])
  }
})
