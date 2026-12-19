import test from 'node:test'
import assert from 'node:assert/strict'
import {equipmentLevelInventory,inspectGearBoundary} from '../scripts/audit-v41-gear-levels.mjs'

test('all four slots cover exact identities and each independent level and promotion axis',()=>{
  const all=equipmentLevelInventory()
  assert.equal(new Set(all.map(r=>r.id)).size,84)
  for(const slot of [1,2,3,4]){
    const rows=all.filter(r=>r.slot===slot)
    assert.equal(rows.length,21)
    assert.equal(rows.reduce((n,r)=>n+r.levelSteps.length,0),606)
    assert.equal(rows.reduce((n,r)=>n+r.promotionSteps.length,0),246)
    for(const r of rows){
      for(const k of r.levelSteps) assert.equal(inspectGearBoundary(r.id,'level',k).status,'source-axis-only')
      for(const k of r.promotionSteps) assert.equal(inspectGearBoundary(r.id,'promotion',k).status,'source-axis-only')
      for(const k of [-1,r.levelSteps.length]) assert.equal(inspectGearBoundary(r.id,'level',k).status,'unknown')
      assert.equal(inspectGearBoundary(r.id,'promotion',26).status,'unknown')
    }
  }
})

test('four red source milestones remain independent and never imply fitted or summed damage',()=>{
  const exact=(id,axis,step,effect,value)=>{
    const row=inspectGearBoundary(id,axis,step)
    assert.equal(row.status,'source-axis-only')
    assert.equal((row.milestone.effects??row.milestone.effectRows)[effect],value)
  }
  for(const n of [51,52,53]){
    const gun=n*10000+100, armor=n*10000+200, chip=n*10000+300, radar=n*10000+400
    for(const step of [10,20,30,40]){
      exact(gun,'level',step,50011,.025)
      exact(armor,'level',step,76058,.1)
      exact(chip,'level',step,50011,.025)
      exact(radar,'level',step,76059,.1)
      for(const id of [gun,armor,chip,radar]) assert.equal(inspectGearBoundary(id,'level',step-1).milestone,null)
    }
    exact(gun,'promotion',25,50151,.1)
    exact(armor,'promotion',25,50153,.15)
    exact(chip,'promotion',25,50152,.05)
    exact(radar,'promotion',25,50154,.30)
  }
})

test('orphan milestones are not proof of promotion, and raw or substituted input abstains',()=>{
  assert.equal(inspectGearBoundary(311300,'promotion',10).status,'orphan-source-milestone')
  assert.equal(inspectGearBoundary(310300,'promotion',10).status,'unknown')
  assert.equal(inspectGearBoundary(510200,'wireLevel',10).status,'unknown')
  assert.equal(inspectGearBoundary(510200,'level','10').status,'unknown')
  assert.equal(inspectGearBoundary(540200,'level',10).status,'unknown')
})
