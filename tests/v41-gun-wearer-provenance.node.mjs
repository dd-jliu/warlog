// Synthetic report bytes and a deterministic hit only: no recorded battle or Fit.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { schema } from '../src/schema.js'
import { read } from '../src/read.js'
import { toPlayer, restoreSimulationInputs } from '../src/players.js'
import { init } from '../src/player-card.js'
import { swapGear } from '../src/gear.js'
import { lineUp4, builtinModel4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'

const matrix = JSON.parse(readFileSync(new URL('../docs/gear-audit/gun-matrix.json', import.meta.url), 'utf8'))
const exact = id => matrix.items.find(item => item.equipId === id)
const linkedValues = (id, field) => exact(id)[field].map(([key, attr]) => [key, matrix.sourceAttributeRows[attr]])
const fields = ['baseLevelRowsByTableKey','levelMilestones','basePromotionRows','promotionMilestones']
const red = [510100,520100,530100]

test('all nine gold/red gun IDs share full base curves; only gold/red level 10 and 30 milestone vectors differ', () => {
  const all = matrix.items.filter(item => item.rarityCode >= 5)
  assert.equal(all.length,9)
  for(const item of all) for(const [i, field] of fields.entries()) {
    const reference = linkedValues(410100,field)
    const actual = linkedValues(item.equipId,field)
    assert.deepEqual(actual.map(([key])=>key),reference.map(([key])=>key))
    if(i===1 && item.rarityCode===6) {
      assert.deepEqual(actual.filter(([key,v],j) => JSON.stringify(v) !== JSON.stringify(reference[j][1])), [[10,{50011:.025}], [30,{50011:.025}]])
      assert.deepEqual(reference.filter(([key]) => key===10 || key===30), [[10,{50008:250}],[30,{50008:250}]])
    } else assert.deepEqual(actual,reference)
  }
  for(const item of matrix.items.filter(item=>item.rarityCode<5)){
    const row=matrix.items.find(x=>x.rarityCode===item.rarityCode && x.armyTypeCode===0)
    for(const field of fields.slice(0,3)) assert.deepEqual(linkedValues(item.equipId,field),linkedValues(row.equipId,field))
    assert.deepEqual(linkedValues(item.equipId,fields[3]),item.rarityCode===4&&item.armyTypeCode>0?[[10,{75953:.02}]]:[])
  }
  assert.equal(matrix.baseLevelRowKeyToWireEquipLv,null)
})

// Build only fields in the repo wire schema. Every number and actor below is synthetic.
const message = (name,fields) => fields.flatMap(([key,value]) => {
  const [field,[,type,sub]] = Object.entries(schema['.protobuf.'+name]).find(([,row])=>row[0]===key)
  if(type===11){
    const inner=message(sub.slice('.protobuf.'.length),value)
    return [...uint(+field*8+2), ...uint(inner.length), ...inner]
  }
  if(type===2){
    const f=new Uint8Array(4)
    new DataView(f.buffer).setFloat32(0,value,true)
    return [...uint(+field*8+5),...f]
  }
  assert.ok(type===3||type===5,'unsupported fixture type')
  return [...uint(+field*8),...uint(value)]
})
function uint(value) {
  let n=BigInt(value)
  const out=[]
  assert.ok(n>=0n)
  for(;n>127n;n>>=7n)out.push(Number(n&127n)|128)
  return [...out,Number(n)]
}
const units=[50020,50017,50006,50009,50022]
const firstGear=[['equipId',510100],['equipLv',40],['promote',25]]
const zeroGear=[['equipId',210100]]
const effect=(id,value,reasons=[])=>[['effectId',id],['value',value],
  ...reasons.map(([reason,v])=>['reasons',[['reason',reason],['value',v]]])]
const openingEffects=(id)=>[
  effect(50015,id===50020?15000:10000),
  effect(50017,700),
  effect(50011,id===50020?.3125:.25,[[910001,.0625],[910002,.125]]),
  effect(50151,id===50020?.125:.0625)
]
function fixture() {
  const side=[['user',[]],['totalHeroPower',2_000_000]]
  const rows=Array.from({length:10},(_,i) => {
    const id=units[i%5]
    return ['units',[['heroId',id],['index',i+1],['unitType',1],['hpBeforeStart',100_000_000],
      ['equipInfos',i===0?firstGear:zeroGear],...openingEffects(id).map(row=>['effects',row])]]
  })
  return read(Uint8Array.from(message('LwBattleReport',[['uuid',1111111111111111111n],
    ['type',8],['version',8],['player',side],['player',side],...rows])))
}
const attributes=u=>[u.attack,u.def,u.critRate,u.critMult,u.counterBoost,u.hp]

test('opening reasons reach the saved original bearer but do not grant, rename, or transfer gun effects', () => {
  const report=fixture(), original=toPlayer(report,0), otherSide=toPlayer(report,1)
  const saved=structuredClone(original)
  const h1=original.heroes[0],h2=original.heroes[1]
  assert.equal(report.sides[0].heroes[0].unitIndex,1)
  assert.equal(report.sides[1].heroes[0].unitIndex,6)
  assert.equal(h1.id,otherSide.heroes[0].id) // a side-local original must not be joined to the other side
  assert.notDeepEqual(h1.gear,otherSide.heroes[0].gear)
  assert.equal(h1.unitIndex,undefined) // deliberately not an invented key on old saved snapshots
  assert.deepEqual(h2.gear,[{equipId:210100}]) // zero-valued wire fields can be omitted
  assert.deepEqual(h1.effects.find(e=>e.effectId===50011),
    {effectId:50011,value:.3125,reasons:[{reason:910001,value:.0625},{reason:910002,value:.125}]})
  const [a,b]=lineUp4(original)
  const changed=structuredClone(h1)
  changed.effects.find(e=>e.effectId===50011).reasons[0].value=.75
  assert.deepEqual(attributes(lineUp4({heroes:[changed]})[0]),attributes(a))
  assert.equal(a.critRate,.3125) // not the sum of the two reason values

  const working=init(original).h
  ;[working[0],working[1]]=[working[1],working[0]]
  assert.equal(working[0].id,h2.id)
  assert.deepEqual(attributes(lineUp4({heroes:working})[1]),attributes(a))
  assert.equal(swapGear(working,{k:0,m:0},{k:1,m:0}),'swapped')
  const restored=restoreSimulationInputs({...original,heroes:working},report)
  const [afterB,afterA]=lineUp4(restored)
  assert.deepEqual(restored.heroes[0].gear,h1.gear)
  assert.deepEqual(restored.heroes[1].gear,h2.gear)
  assert.deepEqual(restored.heroes[0].effects,h2.effects)
  assert.deepEqual(restored.heroes[1].effects,h1.effects)
  assert.deepEqual(attributes(afterB),attributes(b))
  assert.deepEqual(attributes(afterA),attributes(a))
  assert.equal(swapGear(working,{k:0,m:0},{k:1,m:0}),'swapped')
  assert.deepEqual(working[1].gear,h1.gear)
  assert.deepEqual(original,saved)
})

const gun = equipId => [{equipId,equipLv:40,promote:25}]
const side = (id,equipId,skills=[]) => ({power:2_000_000, heroes:[{id,hp:100_000_000,soldiers:100,
  gear:gun(equipId),effects:[{effectId:50015,value:15000},{effectId:50017,value:700}],skills}]})
const first = (casterGun, targetGun, scale, engineVersion) => {
  const a=side(50020,casterGun,[{skillId:502005,skillLv:30,slot:1}]),b=side(50006,targetGun)
  const res=simulate4WithEngine(a,b,
    {...builtinModel4,rate:1,buffs:0,shields:0,scale,spread:0,seed:1397,cap:1.999},1,{engineVersion,trace:true})
  assert.equal(res.trace.length,1)
  assert.equal(res.trace[0].skillId,502005)
  assert.equal(res.trace[0].hits.length,1)
  const hit=res.trace[0].hits[0]
  assert.equal(hit.crit,false)
  return hit
}
test('fitted 51-prefix changes an incoming hit only as a recipient-side scale proxy', () => {
  for(const engine of ['v4','v4.1']){
    for(const t of red){
      assert.deepEqual(first(510100,t,0,engine),first(520100,510100,0,engine))
      assert.deepEqual(first(510100,t,1,engine),first(520100,t,1,engine))
    }
    const a=first(510100,510100,1,engine), b=first(510100,520100,1,engine)
    assert.deepEqual(b,first(510100,530100,1,engine))
    assert.ok(Math.abs(a.damage/b.damage-Math.exp(.034497741683701115))<1e-12)
  }
})
