import test from 'node:test'
import assert from 'node:assert/strict'
import { builtinModel4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { toPlayer, restoreSimulationInputs } from '../src/players.js'
import { droneReceipt } from '../src/sim-drone-receipt.js'
import { simStats } from '../src/stats.js'

const skills = [{ skillId:700105, skillLv:34 }]
const side = (attack, carried = skills) => ({ heroes:Array.from({length:5}, (_,i) =>
  ({id:50006+i, hp:1e7, soldiers:100, gear:[], skills:[]})), droneUnit:{id:1000, level:5, skills:carried,
    ...(attack === undefined ? {} : {attack})} })
const opts = { taken:true,support:true,trace:true }
for (const engineVersion of ['v4','v4.1']) {
  test(engineVersion + ': only a dispatched direct drone skill with unknown attack and a live recipient gets a per-side note', () => {
    for (const [a,b,extra,expected] of [
      [side(),side(5000),{},[true,false]], [side(5000),side(),{},[false,true]],
      [side(),side(),{},[true,true]], [side(0),side(5000),{},undefined],
      [side(undefined,[]),side(5000),{},undefined], [side(undefined,[{skillId:9999999}]),side(0),{},undefined],
      [side(),side(5000),{cap:8},undefined], [side(),side(5000),{drone:0},undefined],
      [side('5000'),side(-5),{},[true,true]]
    ]) {
      const model={...builtinModel4,cap:10,seed:1397,...extra}
      const original=simulate4WithEngine(a,b,model,2,{...opts,engineVersion})
      const {droneDirectDamageSkipped, ...actual}=simulate4WithEngine(a,b,model,2,{...opts,engineVersion,droneInputNote:true})
      assert.deepEqual(droneDirectDamageSkipped,expected)
      assert.deepEqual(actual,original,'display collection must not consume RNG or change any fight output or event')
      if (expected?.[0] && b.droneUnit.attack===5000) {
        assert.equal(actual.damageSupport[0],0);assert.ok(actual.damageSupport[1]>0)
      }
      const html=simStats([a,b],{...actual,droneDirectDamageSkipped})
      assert.deepEqual([...html.matchAll(/data-drone-missing-attack="([ab])"/g)].map(m=>m[1]),
        ['a','b'].filter((_,j)=>expected?.[j]))
    }
  })
}
test('report restoration recovers positive own attack and preserves an explicitly recorded zero vs missing', () => {
  const withEffects = effects => ({ id:'1000000000000000001', sides:[{ heroes:side().heroes }], units:[
    {unitType:2,index:11,heroId:1000,skills,effects}
  ] })
  const ARMED = { droneFinalAttack: true }
  for (const [effects,expected,armed] of [[[],undefined,undefined],[[{effectId:50082,value:0}],0,0],
    [[{effectId:50082,value:0},{effectId:50099,value:5000}],5000,5000],
    [[{effectId:50082,value:7000},{effectId:50099,value:5000}],7000,5000],
    [[{effectId:50082,value:5000},{effectId:50099,value:7000}],5000,7000]]) {
    const report=withEffects(effects),saved=toPlayer(report,0)
    assert.equal(saved.droneUnit.attack,expected);delete saved.droneUnit.attack
    assert.equal(restoreSimulationInputs(saved,report).droneUnit.attack,expected)
    const armedSaved=toPlayer(report,0,ARMED)
    assert.equal(armedSaved.droneUnit.attack,armed,'the armed projection reads 50099')
    delete armedSaved.droneUnit.attack
    assert.equal(restoreSimulationInputs(armedSaved,report,ARMED).droneUnit.attack,armed,
      'the switch reaches the projection through the restore opts, not the assertion')
  }
})
test('receipt does not confuse unsupported or untargetable casts with zero damage, or reclassify a known zero', () => {
  const receipt=droneReceipt([side(),side(0)],true)
  const sk={ratio:1,enemyCount:1,gorilla:0,slots:{2:5}},foes=[{slot:1,attack:10}],hp=[100]
  const observe=(j,slot,skill)=>receipt.observe(j,{slot},skill,[0],[0],foes,hp)
  observe(0,7,sk);observe(0,7,{...sk,ratio:0,slots:{1:5}});observe(0,1,{...sk,slots:{1:5}});observe(1,7,{...sk,slots:{1:5}})
  assert.deepEqual(receipt.skipped,[false,false])
  observe(0,7,{...sk,rule:(_slot,ctx)=>ctx.alive})
  assert.deepEqual(receipt.skipped,[true,false])
})
