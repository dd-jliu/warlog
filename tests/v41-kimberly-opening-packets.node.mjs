import test from 'node:test'
import assert from 'node:assert/strict'
import { compareOpening, learnedReceipt, nativeOpening, nativeOpeningAsync, openingWitnesses }
  from '../scripts/audit-v41-kimberly-opening-packets.mjs'

test('checked-in learned row mixes declaration cardinality with an individual packet statistic', () => {
  const {normal,barrage,timer,unlearnedSiblings,rawCounterAtBuiltin} = learnedReceipt()
  assert.deepEqual(normal.heroes,[50009])
  // The two counts coincided in the published row. castsWithDamage is now the counter-isolated
  // 147-report count (1672); hits stays the published pool count over every cast (1027), so the
  // checked-in row mixes the two pools and the numbers no longer agree.
  assert.equal(normal.positiveTargetEntries,1027)
  assert.equal(normal.damagingDeclarations,1672)
  assert.equal(barrage.declarations,152)
  assert.deepEqual(barrage.declaredTargetCounts,{0:2,1:150})
  assert.equal(barrage.damagingDeclarations,141)
  assert.equal(barrage.positiveTargetEntries,6570)
  assert.deepEqual(barrage.perEntryOverAttack,{n:5487,p25:.046,median:.0887,p75:.5351})
  assert.equal(barrage.levelFit,null)
  assert.equal(timer.positiveTargetEntries,0)
  assert.deepEqual(unlearnedSiblings,[500905,500915,500925,500930,500944,500954,500970])
  assert.deepEqual(rawCounterAtBuiltin,{tankToAir:.8,airToTank:1})
})

test('native V4 and V4.1 cannot emit the two already-exposed unmarked opening packet sequences', () => {
  for (const w of openingWitnesses) for (const gorilla of [false,true]) for (const seed of [1397,2137,3929,7907]) {
    const fixture={side:w.casterSide,slot:w.casterSlot,gorilla,seed}
    const stock=nativeOpening({...fixture,engine:'v4'}), alpha=nativeOpening({...fixture,engine:'v4.1'})
    assert.equal(alpha.engine,'v4.1')
    assert.deepEqual(alpha.schedule,stock.schedule)
    assert.deepEqual(alpha.schedule.barrage,{firstMs:9090,repeatMs:9090,enemyCount:1,ratio:.0887,buffs:0,shield:false})
    // V4 keeps the fitted single-entry dispatch; V4.1 expands the same release
    // into a 16-entry volley without moving its clock or fitted ratio.
    assert.equal(stock.barrage.length,1)
    assert.equal(stock.barrage[0].positive.length,1)
    assert.equal(alpha.barrage.length,1)
    assert.equal(alpha.barrage[0].timeMs,9090)
    assert.equal(alpha.barrage[0].positive.length,16)
    assert(alpha.barrage[0].positive.every(x=>x.gross>0 && x.critical===false && x.absorbed===0))
    const before9090=x=>x.timeMs<9090
    assert.deepEqual(alpha.normal.filter(before9090),stock.normal.filter(before9090))
    assert.deepEqual(alpha.timer.filter(before9090),stock.timer.filter(before9090))
    assert.deepEqual(alpha.normal.map(x=>x.timeMs),[1550,3100,4650,6200,7750,9300,10850])
    assert(alpha.normal.every(x=>x.positive.length===1 && x.positive[0].gross>0))
    assert.deepEqual(alpha.timer,[{timeMs:3100,positive:[]}])
    const score=compareOpening(alpha,w)
    assert.deepEqual([score.nativePositivePacketsAtRelease,score.nativePositivePacketsInObservedInterval],[16,0])
    assert.equal(score.observedPositivePacketsInObservedInterval,w.scope==='ordinary-A'?16:20)
    assert.equal(score.observedDistinctRecipients,w.scope==='ordinary-A'?6:5)
  }
})

test('native async entry agrees and skill level, weapon metadata or inert-clock removal do not create more packets', async () => {
  for (const w of openingWitnesses) {
    const fixture={side:w.casterSide,slot:w.casterSlot,gorilla:true,seed:2137}
    for (const choice of [{weapon:10,level:33},{weapon:29,level:39},{weapon:30,level:40},{weapon:30,level:40,includeTimer:false}]) {
      const o={...fixture,...choice}
      const row=nativeOpening(o)
      assert.deepEqual(await nativeOpeningAsync(o),row)
      assert.equal(row.schedule.barrage.ratio,.0887)
      assert.equal(row.barrage[0].positive.length,16)
      assert.equal(compareOpening(row,w).nativePositivePacketsAtRelease,16)
      if (choice.includeTimer===false) assert.deepEqual(row.timer,[])
    }
  }
})
