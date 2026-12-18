import test from 'node:test'
import assert from 'node:assert/strict'
import { excludesScarlettAllyWrite as exclude } from '../src/v41-scarlett-ally-scope.js'
import { loadoutOf } from '../src/sim4.js'

const base = {
  pvp: true, heroId: 50026, onEnemy: false, casterRegular: true, recipientRegular: true, casterSlot: 4, recipientSlot: 4
}
const passive = { ...base, skillId: 502625, effectId: 5026250, markerId: 502625 }
const tactic = { ...base, skillId: 502615, effectId: 5026150, markerId: 502635 }

test('stock weights can select the caster in both exact Scarlett branches despite zero selfWeight', () => {
  const casts = loadoutOf({ id: 50026, skills: [502625, 502615].map(skillId => ({ skillId, skillLv: 1 })) })
  for (const [probe, weight, total] of [[passive, 24, 30], [tactic, 30, 50]]) {
    const b = casts.find(s => s.id === probe.skillId).buffs.find(x => x.id === probe.markerId)
    assert.equal(b.selfWeight, 0)
    assert.equal(b.count, 1)
    assert.equal(b.slots.get(probe.casterSlot), weight)
    assert.equal([...b.slots.values()].reduce((a, n) => a + n, 0), total)
    assert.equal(exclude({ ...probe, onEnemy: b.onEnemy }), true)
    assert.equal(exclude({ ...probe, recipientSlot: 5 }), false)
    // The guard neither mutates the stock pool nor returns a replacement.
    assert.equal(b.slots.get(4), weight)
  }
})

test('a same-number entry passive, tactic self grant, Scarlett shield or another exact variant is not excluded', () => {
  const tests = [
    { ...tactic, skillId: 502635, effectId: 5026350 }, // 502635 as skill, not as buff
    { ...tactic, markerId: 502615 },
    { ...tactic, markerId: 502600 },
    { ...tactic, skillId: 502614, effectId: 5026140, markerId: 502634 },
    { ...passive, skillId: 502624, effectId: 5026240, markerId: 502624 },
    { ...tactic, effectId: 5026350 },
    { ...tactic, effectId: undefined }
  ]
  for (const x of tests) assert.equal(exclude(x), false)
})

test('only an explicitly typed PvP same-side regular caster can be excluded', () => {
  for (const fields of [
    { pvp: undefined }, { pvp: false }, { heroId: 40006 }, { heroId: 50028 },
    { onEnemy: true }, { onEnemy: undefined }, { casterRegular: false }, { recipientRegular: false },
    { casterSlot: 0, recipientSlot: 0 }, { casterSlot: 6, recipientSlot: 6 }, { recipientSlot: undefined }
  ]) assert.equal(exclude({ ...tactic, ...fields }), false)
  assert.equal(exclude({ ...tactic, casterSlot: 1, recipientSlot: 1 }), true)
  assert.equal(exclude({ ...tactic, casterSlot: 1, recipientSlot: 4 }), false)
})

test('the real V4.1 scheduler suppresses exact self writes; V4 stays untouched', async () => {
  const { simulate4WithEngine } = await import('../src/sim41.js')
  const { builtinModel4, simulate4 } = await import('../src/sim4.js')
  const h=(id,skill)=>({id,hp:7e6,soldiers:400,effects:[{effectId:50015,value:20e3}],
    skills:skill?[{skillId:skill,skillLv:30,slot:2}]:[]})
  const a={heroes:[h(50007),h(50009),h(50015),h(50026,502625),h(50014)]}
  const b={heroes:[50008,50017,50013,50021,50022].map(id=>h(id))}
  const model={...builtinModel4,cap:25,seed:2137}
  assert.deepEqual(simulate4WithEngine(a,b,model,1,{engineVersion:'v4'}),simulate4(a,b,model,1))
  assert.equal(simulate4WithEngine(a,b,model,1,{engineVersion:'v4.1'}).engineRules.scarlettExcludedRecipients,1)
})
