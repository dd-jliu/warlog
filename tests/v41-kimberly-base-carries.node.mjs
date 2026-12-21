import test from 'node:test'
import assert from 'node:assert/strict'
import { heroSkills } from '../src/dict/heroskills.js'
import { skillOf } from '../src/skillmodel.js'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { v41BasicStarCandidates } from '../src/sim41-basic-star-rules.js'

const ids = [50009,50007,50008,50016,50021]
const gear = []
const team = (weapon, skillId, skillLv, slot) => ({heroes:ids.map((id,k) => ({
  id, unitType:1, hp:2e8, soldiers:100, gear, effects:[{effectId:50015,value:20_000+k*1000}],
  ...(k === 0 ? {weapon,skills:[{skillId,skillLv,slot}]} : {skills:[]})
}))})
const other = team(0,502005,30,1)
other.heroes[0].id = 50020
const model = {...builtinModel4,seed:981,cap:25}
const traceIds = (roster, engineVersion) => simulate4WithEngine(roster,other,model,1,
  {engineVersion,trace:true}).trace.filter(x=>x.side===0 && x.slot===1).map(x=>x.skillId)
const rows = heroSkills[50009].skills
const exact = id => rows.find(x=>x.id===id)
const projection = new Set(v41BasicStarCandidates().filter(c=>c.heroId===50009).map(c=>c.skillId))
for (const [family,slot,stages] of [[500900,1,[0]],[500910,2,[0,1,9]]]) {
  test(`exact base family ${family} has no fitted or selected schedule at current supported carry endpoints`,()=>{
    const cohort = rows.filter(r=>r.g===family)
    assert.deepEqual(cohort.map(r=>r.id),Array.from({length:6},(_,i)=>family+i))
    for (const def of cohort) for (const weapon of stages) {
      const lineup = team(weapon,def.id,def.ml,slot)
      assert.equal(skillOf(def.id),null)
      assert.equal(projection.has(def.id),false)
      assert.ok(!lineUp4(lineup)[0].skills.some(s=>s.id===def.id))
      for (const engine of ['v4','v4.1']) assert.ok(!traceIds(lineup,engine).includes(def.id))
    }
  })
}
test('fitted exclusive normal and tactic are positive trace controls, not evidence for the base versions',()=>{
  for (const [weapon,id,slot] of [[1,500945,1],[10,500955,2]]) {
    const lineup=team(weapon,id,exact(id).ml,slot)
    assert.ok(skillOf(id))
    assert.ok(lineUp4(lineup)[0].skills.some(s=>s.id===id))
    for (const engine of ['v4','v4.1']) assert.ok(traceIds(lineup,engine).includes(id))
  }
})
