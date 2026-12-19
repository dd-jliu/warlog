import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { counterOf } from '../src/sim.js'
import { heroArmy } from '../src/lookup.js'
import { damageTypeOf } from '../src/scalemodel.js'

const read = p => JSON.parse(readFileSync(new URL('../docs/' + p, import.meta.url), 'utf8'))
const exact = read('v41-gear-audit/chip.json')
const previous = read('V41-GEAR-CHIP-MATRIX.json')
const ids = xs => xs.map(x => x.equipId)
const range = n => Array.from({length:n}, (_,i)=>i+1)
const labels = ['baseLevelRowsByTableKey','levelMilestones','basePromotionRows','promotionMilestones']
const mapEffects = links => Object.fromEntries(links.map(([rank,r])=>
  [rank,exact.sourceAttributeRows[r]]))
const E = (effectId,value) => ({effectId,value})
const marker = (id, skills=[]) => ({id,unitType:1,hp:3e7,soldiers:500,gear:[],skills,
  effects:[E(50015,12000),E(50017,7000),E(50011,.34),E(76057,.23)]})
const close = (lhs,rhs) => assert.ok(Math.abs(lhs-rhs)<1e-12,[lhs,rhs].join(' != '))

test('all 21 chips preserve every authored link and exact level/promotion boundary', () => {
  const overlap = new Map(previous.items.map(r=>[r.item,r]))
  assert.deepEqual(ids(exact.items), [...overlap.keys()])
  assert.deepEqual(exact.counts, {itemIds:21,sourceAttributeRows:299,
    baseLevelRowsByTableKey:606,levelMilestones:54,basePromotionRows:225,promotionMilestones:48,
    explicitTransitions:3})
  const unique = new Set(), totals = []
  for (const column of labels) {
    let n=0
    for (const row of exact.items) {
      const pairs=row[column]
      assert.deepEqual(pairs.map(([k])=>k),[...new Set(pairs.map(([k])=>k))].sort((a,b)=>a-b))
      n+=pairs.length
      for (const [,r] of pairs) {
        assert.ok(Object.hasOwn(exact.sourceAttributeRows,r),String(r))
        unique.add(r)
      }
    }
    totals.push(n)
  }
  assert.deepEqual(totals,[606,54,225,48])
  assert.equal(unique.size,Object.keys(exact.sourceAttributeRows).length)
  for (const row of exact.items) {
    const prior=overlap.get(row.equipId)
    assert.equal(row.slot,3)
    assert.equal(row.rarityCode,prior.quality)
    assert.equal(row.armyTypeCode,prior.army)
    assert.equal(row.highestLevel??0,prior.level.max)
    assert.deepEqual(row.baseLevelRowsByTableKey.map(([key])=>key),range(prior.level.max+1))
    assert.deepEqual(row.basePromotionRows.map(([key])=>key),range(prior.promotionBaseline?.max??0))
    assert.deepEqual(mapEffects(row.levelMilestones),prior.levelMilestones)
    assert.deepEqual(mapEffects(row.promotionMilestones),prior.promotionMilestones)
    assert.deepEqual(row.targetPromotion ? [row.targetPromotion.code,row.targetPromotion.equipId] : null,prior.conversion ? [prior.conversion.promotion,prior.conversion.item] : null)
  }
  assert.deepEqual(exact.promotionProgression.map(r=>r.level),range(26).map(n=>n-1))
  assert.deepEqual(exact.items.filter(r=>r.targetPromotion).map(r=>[r.equipId,r.targetPromotion.equipId]),
    [[410300,510300],[420300,510300],[430300,510300]])
  assert.deepEqual(exact.items.filter(r=>r.promotionMilestones.some(([,attr])=>attr===20016)).map(r=>r.equipId),
    [410300,411300,420300,421300,430300,431300,510300,520300,530300])
  assert.deepEqual(exact.sourceAttributeRows[20016],{50152:.05})
})

test('wired saved aggregates do not authorize any item-local delta at any catalog row', () => {
  assert.deepEqual(exact.directRuntimeDeltaSupported,[])
  assert.equal(exact.baseLevelRowKeyToWireEquipLv,null)
  assert.equal(exact.promotionStacking,null)
  assert.deepEqual(Object.keys(exact.effectDefinitions).map(Number),[50005,50008,50011,50152,75150,75953,76057])
  assert.ok(Object.values(exact.effectDefinitions).every(r=>r.gearDeltaSupported===false))
  const raw={...marker(50007),effects:[...marker(50007).effects,E(50152,.05)]}
  const strip = ({gearLevel,gearPromote,gearTier,...r}) => r
  const baseline=strip(lineUp4({heroes:[raw]})[0])
  let exercised=0
  for (const row of exact.items) {
    // These are synthetic inputs named by loop ordinal, not a decoded table-key to wire-level map.
    const wireCases=[
      ...row.baseLevelRowsByTableKey.map((_,i)=>({equipLv:i,promote:0})),
      ...row.basePromotionRows.map(([i])=>({equipLv:40,promote:i}))
    ]
    for (const wire of wireCases) {
      const u=lineUp4({heroes:[{...raw,gear:[{...wire,equipId:row.equipId}]}]})[0]
      assert.equal(u.gearLevel,wire.equipLv)
      assert.equal(u.gearPromote,wire.promote)
      assert.equal(u.gearTier,Number(String(row.equipId).startsWith('51')))
      assert.deepEqual(strip(u),baseline)
      exercised++
    }
  }
  assert.equal(exercised,831)
})

test('both selected engines ignore exact saved 50152 in either direction and for both damage types', t => {
  const attacks=[
    [50006,500645,0,'tank'],[50009,500945,1,'tank'],
    [50015,501545,0,'missile'],[50016,501645,1,'missile'],
    [50021,502145,0,'air'],[50017,501755,1,'air']
  ]
  const targets=[[50007,'tank'],[50013,'missile'],[50017,'air']]
  const winnerByAttacker={tank:'air',air:'missile',missile:'tank'}
  let positive=0, negative=0
  for(const [a,skillId,type,attackerArmy] of attacks) {
    assert.equal(damageTypeOf(a),type)
    assert.equal(heroArmy(a),attackerArmy)
    for(const [d,defenderArmy] of targets) {
      assert.equal(heroArmy(d),defenderArmy)
      const grants=winnerByAttacker[attackerArmy]===defenderArmy
      assert.equal(counterOf(attackerArmy,defenderArmy,{counter:1})<1,grants)
      const attacker=marker(a,[{skillId,slot:1,skillLv:30}])
      const plain={...marker(d),gear:[{equipId:510300,equipLv:40,promote:25}]}
      const extra=(u,x)=>({...u,effects:[...u.effects,E(50152,x)]})
      const equipped=series=>({power:6e7,heroes:[series]})
      for(const modelScale of [0,1]) for(const reverse of [false,true]) for(const version of ['v4','v4.1']) {
        const run=(x,y)=>simulate4WithEngine(...(reverse?[equipped(y),equipped(x)]:[equipped(x),equipped(y)]),
          {...builtinModel4,buffs:0,shields:0,drone:0,spread:0,defScale:0,scale:modelScale,cap:2},1,
          {engineVersion:version,trace:true})
        const r=run(attacker,plain)
        assert.ok(r.trace.some(event=>event.side===Number(reverse)&&event.hits.some(h=>h.damage>0)))
        assert.deepEqual(run(attacker,extra(plain,.05)),r)
        assert.deepEqual(run(attacker,extra(plain,Math.fround(.05))),r)
        assert.deepEqual(run(extra(attacker,.05),plain),r)
        if(grants)positive++;else negative++
      }
    }
  }
  assert.deepEqual([positive,negative],[48,96])
  t.diagnostic('48 eligible and 96 reverse or same-type cases; old gross, hit, crit and HP output unchanged')
})

test('detached formula envelopes give distinct positive controls and neutral reverse/same/unknown controls', () => {
  // Arithmetic oracle, not a reader or runtime hook. Direction is independent of model counter strength.
  const illustrative=(a,d,c,x)=>{
    const applicable=counterOf(a,d,{counter:1})===0
    const base=applicable?1-c:1
    return applicable?[base*(1-x),base-x]:[1,1]
  }
  for(const [a,d] of [['missile','tank'],['air','missile'],['tank','air']]) {
    const [separate,shared]=illustrative(a,d,.2,.05)
    close(separate,.76)
    close(shared,.75)
    close(separate/.8,.95)
    close(shared/.8,.9375)
    assert.deepEqual(illustrative(a,d,0,.05),[.95,.95])
    assert.deepEqual(illustrative(d,a,.2,.05),[1,1])
    assert.deepEqual(illustrative(a,a,.2,.05),[1,1])
    assert.deepEqual(illustrative(a,null,.2,.05),[1,1])
    assert.deepEqual(illustrative(null,d,.2,.05),[1,1])
    assert.deepEqual(illustrative(a,d,.2,0),[.8,.8])
  }
})

test('identical stored counter shares cannot recover the necessary joint denominator', () => {
  // Half of both synthetic cohorts are countered, but the marked defender is
  // on a different type branch. Legacy p=1/2 is identical and credit differs.
  const cohorts=[[[1,.05],[0,0]],[[1,0],[0,.05]]]
  const mean = xs => xs.reduce((a,b)=>a+b)/xs.length
  const cuts=cohorts.map(rows=>{
    const c=.2, p=mean(rows.map(([i])=>i)), q=mean(rows.map(([i,x])=>i*x))
    const old = 1-c*p
    const product = 1-c*p-(1-c)*q
    const additive = 1-c*p-q
    close(product,mean(rows.map(([i,x])=>(1-c*i)*(1-x*i))))
    close(additive,mean(rows.map(([i,x])=>1-(c+x)*i)))
    return {p,q,old,product,additive,independent:old*(1-q)}
  })
  close(cuts[0].old,.9); close(cuts[1].old,.9)
  close(cuts[0].product,.88); close(cuts[1].product,.90)
  close(cuts[0].additive,.875); close(cuts[1].additive,.90)
  close(cuts[0].independent,.8775)
  assert.notEqual(cuts[0].product,cuts[0].independent)
})
