import test from 'node:test'
import assert from 'node:assert/strict'
import { heroSkills } from '../src/dict/heroskills.js'
import { skillName } from '../src/dict/skillnames.js'
import { gameColorText } from '../src/format.js'
import { simulatorResultHtml } from '../src/simulator-result.js'
import { droppedOf, builtinModel4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { simulationOmissionDetails, simulationScheduleStatus } from '../src/sim41-basic-star-output.js'

const expectedGroups = [
  51030,51330,51930,52030,52130,52230,52330,52430,52530,401130,401430,
  500630,500730,500830,500930,501030,501130,501230,501330,501430,501530,
  501630,501730,501830,501930,502030,502130,502230,502330,502530,502630,502730,502830
]
const authoredUnit = (id, ids) => ({ id, hp: 30000000, soldiers: 500,
  effects: [{ effectId: 50015, value: 10000 }],
  skills: ids.map((skillId, i) => ({ skillId, skillLv: 30, slot: i + 1 })) })

test('detailed list hides exactly the pinned 198 innate entries, including legacy and promoted ranks', () => {
  const hidden = expectedGroups.flatMap(group => [0,1,2,3,4,5].map(rank => group + rank))
  const neighbor = expectedGroups.map(group => group + 6)
  const keep = [500605,500625,501785,502625,5026350,888888,...neighbor]
  assert.equal(new Set(hidden).size,198)
  const raw = [[{ unit: {}, slot: 1, scheduled: true, omitted: [...hidden,...keep] },
    { unit: {}, slot: 2, scheduled: true, omitted: [502630,502735] },
    { unit: {}, slot: 3, scheduled: false, omitted: [502735,888888] }], []]
  const before = structuredClone(raw)
  assert.deepEqual(simulationOmissionDetails(raw),[[{ ...raw[0][0], omitted: keep }],[]])
  assert.deepEqual(raw,before)
  for(const [owner,group] of [[50026,502630],[50027,502730]]){
    const defs=heroSkills[owner].skills.filter(s=>s.g===group)
    assert.deepEqual(defs.map(s=>s.id),Array.from({ length: 6 }, (_, rank) => group + rank))
    assert.ok(defs.every(s=>hidden.includes(s.id)&&s.tt===2&&s.at===3))
  }
})

test('public V4 and V4.1 schedules still report the innate IDs; only the UI detail excludes them', () => {
  const murphy = authoredUnit(50006,[500645,500635,500605,500625,888888])
  const dva = authoredUnit(50017,[501755,501735,501785])
  const sarah = authoredUnit(50027,[502705,502735])
  const scarlett = authoredUnit(50026,[502615,502635,502620])
  const noActive = authoredUnit(50021,[502135])
  const sides=[{heroes:[murphy,dva,noActive]},{heroes:[sarah,scarlett]}]
  const expected=[
    [[500635,500605,500625,888888],[501735,501785],[502135]],
    [[502735],[502635,502620]]
  ]
  for(const engineVersion of ['v4','v4.1']){
    const result=simulate4WithEngine(...sides,{...builtinModel4,cap:2,seed:1397},1,{engineVersion,trace:true})
    const raw=simulationScheduleStatus(sides,result.engineExperiment)
    assert.deepEqual(raw.map(side=>side.map(u=>u.omitted)),expected,engineVersion)
    assert.deepEqual(raw.map(side=>side.map(u=>u.scheduled)),[[true,true,false],[true,true]],engineVersion)
    assert.deepEqual(droppedOf(murphy),expected[0][0])
    assert.deepEqual(simulationOmissionDetails(raw).map(side=>side.map(row=>[row.slot,row.omitted])),
      [[[1,[500605,500625,888888]],[2,[501785]]],[[2,[502620]]]],engineVersion)
    assert.deepEqual(simulationScheduleStatus(sides,result.engineExperiment),raw,engineVersion)
  }
})

test('one finished result renders the same exact omission keys in each current locale', () => {
  const snapshot={wins:[225,250,25],seconds:42.5,modelId:'fixture-fit',seed:1397,statsHtml:'',
    schedule:[[{unit:{id:50017},slot:1,scheduled:true,omitted:[501735,501785,888888]},
      {unit:{id:50021},slot:2,scheduled:false,omitted:[502135]}],[]]}
  const before=structuredClone(snapshot)
  for(const [locale,heading] of [['zh','本次模拟未安排施放的技能'],['en','Skills without scheduled casts in this simulation'],
    ['de','Fähigkeiten ohne geplanten Einsatz in dieser Simulation']]){
    const html=simulatorResultHtml(snapshot,locale,{omissionsOpen:true})
    assert.ok(html.includes('<summary>'+heading+'</summary>'))
    assert.ok(html.includes('data-skill="501785">'+gameColorText(skillName(501785,locale))+'</span>'))
    const unresolved={zh:'技能名称待确认',en:'Unresolved skill name',de:'Fähigkeitsname ungeklärt'}[locale]
    assert.ok(html.includes('data-skill="888888">'+unresolved+' <small class=sim-unresolved-skill-id>#888888</small></span>'))
    assert.ok(!html.includes('data-skill="501735"')&&!html.includes('data-skill="502135"'))
    assert.ok(html.includes('#50021'))
    assert.match(html,/data-sim-omissions translate=no open/)
  }
  assert.deepEqual(snapshot,before)
})
