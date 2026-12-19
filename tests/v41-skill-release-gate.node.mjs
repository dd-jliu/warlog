import test from 'node:test'
import assert from 'node:assert/strict'
import {activeMechanics,checkSkillCell,sourceSkillScope} from '../scripts/v41-skill-release-gate.mjs'

const s={heroId:50016,skillId:501655,weaponLevel:10,skillLevel:30,mode:'pvp'}
const e={status:'verified',receipt:'synthetic test receipt',regression:'synthetic test check'}
const p={...s,category:'active',runtime:e,mechanics:Object.fromEntries(['carryEligibility',...activeMechanics].map(k=>[k,e]))}
test('source scope covers every inventory definition without claiming battle readiness',()=>{
 const g=sourceSkillScope(); assert.equal(g.length,168); assert.equal(new Set(g.map(v=>v.heroId)).size,17)
 assert.equal(g.flatMap(x=>x.skillIds).length,718)
 assert.equal(checkSkillCell(s,undefined).status,'unverified')
})
test('one verified cell cannot spread across weapon level, skill level, exact ID, or mode',()=>{
 assert.equal(checkSkillCell(s,p).status,'verified-cell')
 for(const change of [{weaponLevel:9},{weaponLevel:30},{skillLevel:31},{mode:'pve'},{skillId:501654}]){
  assert.equal(checkSkillCell({...s,...change},p).status,'unverified')
 }
 assert.equal(checkSkillCell({...s,weaponLevel:31},p).status,'invalid-cell')
 assert.equal(checkSkillCell({...s,heroId:50019},p).status,'invalid-cell')
})
test('a clock candidate, table estimate, or passing synthetic-only unverified field is not complete',()=>{
 const partial={...p,mechanics:{...p.mechanics,selectionAndFallback:{...e,status:'estimate'},durationAndStacking:undefined}}
 assert.deepEqual(checkSkillCell(s,partial),{status:'unverified',missing:['selectionAndFallback','durationAndStacking']})
 assert.deepEqual(checkSkillCell(s,{...p,runtime:{...e,status:'candidate'}}).missing,['runtime'])
 const onlyClock={...p,mechanics:{initialTiming:e,recurrenceOrOneShot:e}}
 assert.equal(checkSkillCell(s,onlyClock).status,'unverified')
})
test('static passives and exclusions require their own positive or absence checks, not a fictional timer',()=>{
 for(const category of ['opening','excluded']){
  const required=category==='opening'?['openingSource','alreadyIncluded','positiveAndNegativeControls']:['exactModeOrNoncastReason','negativeDispatchControl']
  const q={...p,category,mechanics:Object.fromEntries(['carryEligibility',...required].map(k=>[k,e]))}
  assert.equal(checkSkillCell(s,q).status,'verified-cell')
  q.mechanics[required.at(-1)]={...e,regression:undefined}
  assert.ok(checkSkillCell(s,q).missing.includes(required.at(-1)))
 }
})
