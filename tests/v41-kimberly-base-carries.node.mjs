// Kimberly base families at the supported carry endpoints. The base normal
// 500900-500905 still has no schedule at EW0. The base tactic 500910-500914 is
// now a V4.1-only bounded table projection (2026-12-29 fixed-formula ruling):
// the old assertion that stages 0/1/9 never schedule is superseded, and the
// fitted EW rows stay positive controls rather than evidence for the base rows.
import test from 'node:test'
import assert from 'node:assert/strict'
import { heroSkills } from '../src/dict/heroskills.js'
import { skillOf } from '../src/skillmodel.js'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { v41BasicStarCandidates } from '../src/sim41-basic-star-rules.js'
import { isKimberlyBaseBarrageLowStarReceipt } from '../src/sim41-kimberly-base-barrage-low-star.js'

const ids = [50009,50007,50008,50016,50021]
const gear = []
const team = (weapon, skillId, skillLv, slot, fields = {}) => ({heroes:ids.map((id,k) => ({
  id, unitType:1, hp:2e8, soldiers:100, gear, effects:[{effectId:50015,value:20_000+k*1000}],
  ...(k === 0 ? {weapon,skills:[{skillId,skillLv,slot}],...fields} : {skills:[]})
}))})
const other = team(0,502005,30,1)
other.heroes[0].id = 50020
const model = {...builtinModel4,seed:981,cap:25}
const run = (roster, engineVersion) => simulate4WithEngine(roster,other,model,1,{engineVersion,trace:true})
const receiptsOf = result => result.engineExperiment?.applied?.filter(isKimberlyBaseBarrageLowStarReceipt) ?? []
const traceIds = (roster, engineVersion) => run(roster, engineVersion).trace.filter(x=>x.side===0 && x.slot===1).map(x=>x.skillId)
const rows = heroSkills[50009].skills
const exact = id => rows.find(x=>x.id===id)
const projection = new Set(v41BasicStarCandidates().filter(c=>c.heroId===50009).map(c=>c.skillId))

test('exact base normal family 500900 has no fitted or selected schedule at EW0',()=>{
  const cohort = rows.filter(r=>r.g===500900)
  assert.deepEqual(cohort.map(r=>r.id),Array.from({length:6},(_,i)=>500900+i))
  for (const def of cohort) for (const weapon of [0]) {
    const lineup = team(weapon,def.id,def.ml,1)
    assert.equal(skillOf(def.id),null)
    assert.equal(projection.has(def.id),false)
    assert.ok(!lineUp4(lineup)[0].skills.some(s=>s.id===def.id))
    for (const engine of ['v4','v4.1']) assert.ok(!traceIds(lineup,engine).includes(def.id))
  }
})

test('exact base tactic family 500910 is a V4.1-only table estimate at weapon 0/1/9 and stays unscheduled in V4 and in stock',()=>{
  const cohort = rows.filter(r=>r.g===500910)
  assert.deepEqual(cohort.map(r=>r.id),Array.from({length:6},(_,i)=>500910+i))
  for (const def of cohort.filter(r=>(r.s??0)<5)) for (const weapon of [0,1,9]) {
    const lineup = team(weapon,def.id,def.ml,2,{level:150,star:def.nr})
    // No fitted row and no stock compile: the schedule exists only in the
    // V4.1 table projection, never as a measured or native skill.
    assert.equal(skillOf(def.id),null,String(def.id))
    assert.equal(projection.has(def.id),false,String(def.id))
    assert.ok(!lineUp4(lineup)[0].skills.some(s=>s.id===def.id),String(def.id))
    assert.ok(!traceIds(lineup,'v4').includes(def.id),String(def.id))
    assert.ok(traceIds(lineup,'v4.1').includes(def.id),String(def.id))
    const receipts = receiptsOf(run(lineup,'v4.1'))
    assert.equal(receipts.length,1,String(def.id))
    assert.equal(receipts[0].skillId,def.id)
    assert.equal(receipts[0].reportVerified,false)
    assert.equal(receipts[0].evidence,'skill-table-estimate')
  }
})

test('the base tactic family is replaced from EW10 and is not projected over a fitted or top row',()=>{
  const cohort = rows.filter(r=>r.g===500910).filter(r=>(r.s??0)<5)
  for (const def of cohort) for (const weapon of [10,30]) {
    const lineup = team(weapon,def.id,def.ml,2)
    assert.ok(!lineUp4(lineup)[0].skills.some(s=>s.id===def.id),String(def.id))
    for (const engine of ['v4','v4.1']) assert.ok(!traceIds(lineup,engine).includes(def.id),String(def.id))
    assert.deepEqual(receiptsOf(run(lineup,'v4.1')),[])
  }
  const top = team(0,500915,exact(500915).ml,2,{level:150,star:26})
  for (const engine of ['v4','v4.1']) {
    assert.ok(!traceIds(top,engine).includes(500915))
    assert.deepEqual(receiptsOf(run(top,engine)),[])
  }
})

test('fitted exclusive normal and tactic are positive trace controls, not evidence for the base versions',()=>{
  for (const [weapon,id,slot] of [[1,500945,1],[10,500955,2]]) {
    const lineup=team(weapon,id,exact(id).ml,slot)
    assert.ok(skillOf(id))
    assert.ok(lineUp4(lineup)[0].skills.some(s=>s.id===id))
    for (const engine of ['v4','v4.1']) assert.ok(traceIds(lineup,engine).includes(id))
    assert.deepEqual(receiptsOf(run(lineup,'v4.1')),[])
  }
})
