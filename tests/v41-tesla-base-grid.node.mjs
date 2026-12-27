import test from 'node:test'
import assert from 'node:assert/strict'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { heroSkills } from '../src/dict/heroskills.js'
import { skillOf } from '../src/skillmodel.js'
import { isTeslaLowStarReceipt, teslaLowStarNotes, teslaLowStarFactor, projectV41TeslaLowStar } from '../src/sim41-tesla-low-star.js'

const ids = [501610, 501611, 501612, 501613, 501614, 501615]
const caps = [1, 1, 5, 10, 20, 30]
const stars = [1, 6, 11, 16, 21, 26]
const hero = (id, hp = 30_000_000) => ({
  id, hp, unitType: 1, weapon: 0, gear: [],
  effects: [{effectId: 50015, value: 1000}], skills: [], level: 150
})
const withGrid = (i, includeStar) => {
  const h = {...hero(50016), skills: [{skillId: ids[i], slot: 2, skillLv: caps[i]}]}
  if (includeStar) h.star = stars[i]
  return h
}
const attack = (i, includeStar) => ({heroes: [hero(50021), hero(50022), hero(50023), withGrid(i, includeStar), hero(50025)]})
const defend = dead => ({
  heroes: [50006, 50007, 50008, 50013, 50014].map((id, i) => hero(id, dead.includes(i+1) ? 0 : 30_000_000)),
  gorilla: {...hero(1000000), unitType: 4}
})
const engine = (engineVersion, lineup, defenders) => simulate4WithEngine(
  lineup, defenders, {...builtinModel4, seed: 981, cap: 25}, 1, {engineVersion, trace: true}
)
const ownGrid = (result, id) => result.trace.filter(r => r.side === 0 && r.heroId === 50016 && r.skillId === id)
const versions = ['v4', 'v4.1']

test('only the exact fitted five-star base carry compiles without star field', () => {
  for (const [i, id] of ids.entries()) {
    const compiled = lineUp4(attack(i, false))[3].skills.filter(s => s.id === id)
    assert.equal(compiled.length, i === 5 ? 1 : 0)
  }
})

test('in the pinned model the five-star base cast has only rear weights and no substitute', () => {
  const skill = lineUp4(attack(5, false))[3].skills.find(s => s.id === 501615)
  assert.deepEqual([skill.slots, skill.gorilla, skill.enemyCount], [{3: 4, 4: 4, 5: 4}, 0, 3])
  for (const dead of [[], [5], [4,5], [3,4,5]]) {
    for (const version of versions) {
      const first = ownGrid(engine(version, attack(5, false), defend(dead)), 501615)[0]
      assert.equal(first.t, 9090)
      assert.deepEqual(first.hits.map(hit => hit.slot).sort((a,b) => a-b), [3,4,5].filter(s => !dead.includes(s)))
    }
  }
})

test('low-star variants dispatch via table projection in v4.1 when star field is present', () => {
  for (const [i, id] of ids.entries()) {
    if (i === 5) continue
    const result = engine('v4.1', attack(i, true), defend([]))
    const timeline = ownGrid(result, id).map(row => row.t)
    assert.deepEqual(timeline, [10000, 20000], `star ${i} ${id}`)
  }
})

test('five-star still uses fitted cadence regardless of low-star projection', () => {
  for (const version of versions) {
    const timeline = ownGrid(engine(version, attack(5, true), defend([])), 501615).map(row => row.t)
    assert.deepEqual(timeline, [9090, 19090])
  }
})

test('low-star projection does not fire without a star field in v4.1', () => {
  for (const [i, id] of ids.entries()) {
    if (i === 5) continue
    const timeline = ownGrid(engine('v4.1', attack(i, false), defend([])), id).map(row => row.t)
    assert.deepEqual(timeline, [])
  }
})

test('declared dictionary rows give correct tiers; 501615 is the fitted donor', () => {
  const source = heroSkills[50016].skills
  const rowOf = id => source.find(s => s.id === id)
  const FIVE_DR = 3.7
  for (const [i, id] of ids.entries()) {
    const r = rowOf(id)
    assert.equal(r.g, 501610)
    assert.equal(r.s ?? 0, i)
    assert.equal(r.nr, [1, 6, 11, 16, 21, 26][i])
    assert.equal(r.dr, [1, 1.3, 1.7, 2.2, 2.85, 3.7][i])
    assert.equal(r.at, 1)
    assert.equal(r.iv, 10000)
    assert.equal(r.cd, 10000)
    assert.equal(r.rg, 40)
    assert.equal(r.pr, 2)
    assert.equal(r.dt, 2)
    assert.equal(r.oc, '1')
  }
  const measured = skillOf(501615)
  assert.deepEqual(measured.heroes, [50016])
  assert.equal(measured.damageOverAttack.median, 3.2134)
})

test('teslaLowStarFactor returns correct ratios', () => {
  const FIVE_DR = 3.7
  const expected = {501610: 1/FIVE_DR, 501611: 1.3/FIVE_DR, 501612: 1.7/FIVE_DR, 501613: 2.2/FIVE_DR, 501614: 2.85/FIVE_DR}
  for (const [id, factor] of Object.entries(expected)) {
    assert.ok(Math.abs(teslaLowStarFactor(Number(id)) - factor) < 1e-15)
  }
  assert.equal(teslaLowStarFactor(501615), null)
  assert.equal(teslaLowStarFactor(999), null)
})

test('isTeslaLowStarReceipt validates receipt shape', () => {
  const valid = {kind:'tesla-low-star-normal',heroId:50016,side:0,slot:4,skillId:501612,star:2,skillLv:5,
    damageRatioFactor:1.7/3.7,damageRatio:3.2134*(1.7/3.7),donorRatio:3.2134,clockMs:10000,
    evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',
    sourceNote:'V4.1 table projection: lower-star ratio = fitted 5-star 501615 ratio 3.2134 × (declared dr / 5-star dr 3.7); declared dr 1/1.3/1.7/2.2/2.85 for 501610-501614, 10000 ms source clock. Star tiers replace, never add. Target selection inherits the fitted five-star 501615 slot/Gorilla weights and buff state (rule null) and was not separately validated for lower stars. No child skill, buff or marker is projected. Skill-table estimate, not report-confirmed.'}
  assert.equal(isTeslaLowStarReceipt(valid), true)
  assert.equal(isTeslaLowStarReceipt({...valid, skillId: 501615}), false)
  assert.equal(isTeslaLowStarReceipt({...valid, side: 2}), false)
  assert.equal(isTeslaLowStarReceipt(null), false)
})

test('teslaLowStarNotes produces trilingual output', () => {
  const receipt = {kind:'tesla-low-star-normal',heroId:50016,side:0,slot:4,skillId:501612,star:2,skillLv:5,
    damageRatioFactor:1.7/3.7,damageRatio:3.2134*(1.7/3.7),donorRatio:3.2134,clockMs:10000,
    evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',
    sourceNote:'V4.1 table projection: lower-star ratio = fitted 5-star 501615 ratio 3.2134 × (declared dr / 5-star dr 3.7); declared dr 1/1.3/1.7/2.2/2.85 for 501610-501614, 10000 ms source clock. Star tiers replace, never add. Target selection inherits the fitted five-star 501615 slot/Gorilla weights and buff state (rule null) and was not separately validated for lower stars. No child skill, buff or marker is projected. Skill-table estimate, not report-confirmed.'}
  for (const lang of ['en', 'zh', 'de']) {
    const notes = teslaLowStarNotes([receipt], lang)
    assert.equal(notes.length, 1)
    assert.ok(notes[0].includes('A'))
  }
})
