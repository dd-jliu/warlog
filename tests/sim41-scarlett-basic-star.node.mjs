import test from 'node:test'
import assert from 'node:assert/strict'
import { v41BasicStarCandidates } from '../src/sim41-basic-star-rules.js'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'

const make = id => ({ id, unitType: 1, hp: 30000000, weapon: 0, gear: [],
  effects: [{ effectId: 50015, value: 1000 }], skills: [] })
const defend = { heroes: [50007, 50008, 50013, 50014, 50017].map(make) }
const caps = [1, 1, 5, 10, 20, 30]
const actor = i => ({ ...make(50026), star: 1 + i * 5,
  skills: [{ skillId: 502600 + i, skillLv: caps[i], slot: 1 }] })
const opt = { ...builtinModel4, cap: 10, seed: 981 }
const run = (h, engineVersion) => simulate4WithEngine({ heroes:[h] }, defend, opt, 1,
  { engineVersion, trace: true })
const casts = result => result.trace.filter(row => row.heroId === 50026 && row.side === 0)
const applied = result => result.engineExperiment?.applied ?? []

test('Gold Scarlett’s five exact lower ranks get a labeled source-clock estimate only in Alpha', () => {
  const rows = v41BasicStarCandidates().filter(r => r.heroId === 50026)
  assert.equal(rows.length, 5)
  for (const [i, row] of rows.entries()) {
    assert.deepEqual([row.skillId,row.donorSkillId,row.firstMs,row.repeatMs,row.rankFactor],
      [502600+i,502605,1000,4000,[1,1.3,1.7,2.2,2.85][i]/3.7])
    const h = actor(i), alpha = run(h,'v4.1')
    assert.deepEqual(casts(run(h,'v4')), [])
    assert.deepEqual(casts(alpha).map(x => x.t), [1000,5000,9000])
    assert.ok(casts(alpha).every(x => x.hits.length === 1))
    assert.ok(applied(alpha).some(x => x.skillId === 502600+i &&
      x.evidence === 'skill-table-estimate' && x.reportVerified === false))
  }
})

test('inexact rank, ambiguous weapon, wrong-slot and competing carries stay unscheduled for the estimate', () => {
  for (const change of [h=>h.star=15,h=>delete h.star,h=>delete h.weapon,h=>h.weapon=1,
    h=>h.skills[0].skillLv=11,h=>h.skills[0].slot=2,
    h=>h.skills.push({ skillId:502605, skillLv:30, slot:1 })]) {
    const h=actor(3); change(h)
    assert.equal(applied(run(h,'v4.1')).some(x=>x.heroId===50026),false)
  }
  const h=actor(5); h.star=26
  assert.equal(lineUp4({ heroes:[h] })[0].skills[0].at,1058)
  const v4=casts(run(h,'v4')), alpha=casts(run(h,'v4.1'))
  assert.deepEqual(v4.map(row=>row.t),[1058,5058,9058])
  assert.deepEqual(alpha,v4)
  assert.deepEqual(applied(run(h,'v4.1')),[])
})
