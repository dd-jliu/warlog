import test from 'node:test'
import assert from 'node:assert/strict'
import { read } from '../src/read.js'
import { toPlayer } from '../src/players.js'
import { swapGear } from '../src/gear.js'
import { builtinModel4, simulate4 } from '../src/sim4.js'
import { simulate4WithEngine, simulate4AsyncWithEngine } from '../src/sim41.js'
import { openedKimberlyTriggerScopes } from '../src/sim41-opened-report.js'
import { simulationScheduleStatus, v41KimberlyTriggerNotes } from '../src/sim41-basic-star-output.js'

const H = 50009, B = 500955, C = 500960
const children = [[500945, 40, 1], [B, 40, 2], [500925, 34, 3], [500930, 1, 4], [500970, 1, 5], [C, 1, 6]]
const cat = (...x) => Buffer.concat(x.flat().filter(x => x != null))
function varint(value) {
  let n = BigInt(value), out = []
  do { out.push(Number(n & 127n) | (n > 127n ? 128 : 0)); n >>= 7n } while (n > 0n)
  return Buffer.from(out)
}
const u = (field, n) => n == null ? null : cat(varint(field * 8), varint(n))
const len = (field, ...x) => { const body = cat(...x); return cat(varint(field * 8 + 2), varint(body.length), body) }
const float = (field, value) => {
  const b = Buffer.alloc(4)
  b.writeFloatLE(value)
  return cat(varint(field * 8 + 5), b)
}
function artificialReport({ id = '1700000000000000001', mode = 8, version = 8, actor = 2, weapon = 30 } = {}) {
  const person = j => len(6, len(1, len(1, Buffer.from('synthetic-side-' + j))), u(6, 1234567))
  const ids = [50016, 50007, 50013, 50020, 50021, 50019, 50027, 50006, 50015, 50022]
  const units = ids.map((Hero, i) => {
    const index = i + 1, A = index === actor
    const skills = A ? children : index === 4 || index === 6 ? [[502005, 30, 1]] : []
    const heroId = A ? H : (index === 6 && actor !== 6) ? 50020 : Hero
    return len(8, u(1, heroId), u(3, index),u(4, 8000 + index),
      skills.map(([s, level, slot]) => len(5, u(1, s),u(2, level),u(3, slot))),
      len(6, u(1, 50015), float(2, 20000 + i)), u(7, 100000000), u(9, 100000000),
      len(11, u(1, i % 2 ? 410300 : 510300), u(2, 40), u(3, i + 1)),
      u(10,26),u(16, 1), A ? u(18, weapon) : null)
  })
  const r = read(cat(u(1, id), u(2, mode), person(0), person(1), units, u(20, version)))
  for (const key of ['actions', 'fightResult', 'duration']) {
    Object.defineProperty(r, key, { get() { throw Error('Alpha touched restricted report field ' + key) } })
  }
  for (const owner of r.units) for (const key of ['hpAfter', 'stat']) {
    Object.defineProperty(owner, key, { get() { throw Error('Alpha touched restricted unit field ' + key) } })
  }
  return r
}
const model = { ...builtinModel4, cap: 10.1, seed: 1397 }
const options = { trace: true }
const alpha = (sides, openedReports) => simulate4WithEngine(...sides, model, 1, { ...options, engineVersion: 'v4.1', openedReports })
const note = result => result.engineExperiment.applied.filter(x => x.kind === 'kimberly-inert-trigger-suppression')
const mechanical = ({ engineExperiment, engineRules, ...x }) => x
const actorsDoing = (r, id) => r.trace.filter(x => x.heroId === H && x.skillId === id)
const selected = r => [toPlayer(r, 0), toPlayer(r, 1)]

test('real Alpha wrapper uses any opened exact original; V4 and an unrelated lineup stay exactly unchanged', () => {
  // Two independent synthetic parser objects rather than a report-ID exception;
  // also cover both original sides and more than one position.
  const a = artificialReport(), b = artificialReport({ id: '1700000000000000002', actor: 9 })
  const sides = [toPlayer(a, 0), toPlayer(b, 1)], reports = [a, b]
  assert.deepEqual(openedKimberlyTriggerScopes(sides, reports),
    [{ side: 0, slot: 2, mode: 8, originalRegular: true, weaponLevel: 30 },
      { side: 1, slot: 4, mode: 8, originalRegular: true, weaponLevel: 30 }])
  const stock = simulate4(...sides, model, 1, options)
  assert.deepEqual(simulate4WithEngine(...sides, model, 1, { ...options, engineVersion: 'v4', openedReports: reports }), stock)
  const forecast = alpha(sides, reports)
  assert.deepEqual(note(forecast).map(x => [x.side, x.slot, x.weaponLevel]), [[0, 2, 30], [1, 4, 30]])
  assert.equal(actorsDoing(stock, C).length, 2)
  assert.deepEqual(actorsDoing(forecast, C), [])
  assert.deepEqual(actorsDoing(forecast, B).map(x => x.t), [9090, 9090])
  assert(actorsDoing(forecast, B).every(e => e.hits.length === 16))
  assert.deepEqual(forecast.trace.filter(x => x.t < 3100), stock.trace.filter(x => x.t < 3100))
  assert.deepEqual(mechanical(forecast), mechanical(alpha(sides.map(p => ({
    ...p, heroes: p.heroes.map(h => h.id !== H ? h : { ...h, skills: h.skills.filter(s => s.skillId !== C) })
  })), undefined)))
  const neither = artificialReport({ id: '1700000000000000003', actor: 0 })
  const controls = selected(neither)
  assert.deepEqual(alpha(controls, [neither, neither]), alpha(controls))
  assert.deepEqual(mechanical(alpha(controls, [neither, neither])), simulate4(...controls, model, 1, options))
})

test('no prior opened report, missing/other mode, older schema, wrong side, mismatched roster or unconfirmed stage abstains', () => {
  const report = artificialReport(), sides = selected(report)
  for (const maybe of [undefined, [], [null, report], [artificialReport({ id: '1700000000000000012' }), report]]) {
    assert.deepEqual(note(alpha(sides, maybe)), [])
    assert.equal(actorsDoing(alpha(sides, maybe), C).length, 1)
  }
  for (const what of [{ mode: null }, { mode: 9 }, { mode: 24 }, { version: 7 }, { weapon: 29 }, { weapon: null }]) {
    const r = artificialReport(what), input = selected(r)
    const opened=alpha(input,[r,r])
    assert.deepEqual(note(opened),[])
    assert.ok(actorsDoing(opened,B).every(e=>e.hits.length===1))
    assert.ok(!opened.engineExperiment.applied.some(x=>x.kind==='kimberly-barrage-volley'))
    assert.deepEqual(mechanical(opened),mechanical(simulate4(...input,model,1,options)))
    assert.equal(actorsDoing(alpha(input, [r, r]), C).length, 1)
  }
  const wrong=[{...sides[0],side:1},sides[1]],wa=alpha(wrong,[report,report])
  assert.deepEqual(note(wa),[]);assert.ok(actorsDoing(wa,B).every(e=>e.hits.length===1))
  assert.deepEqual(mechanical(wa),mechanical(simulate4(...wrong,model,1,options)))
  const kim = report.units.find(x => x.heroId === H)
  const invalid = {
    id: report.id, version: report.version, type: report.type, sides: report.sides,
    units: report.units.concat({ index: kim.index, unitType: 1, heroId: H, weapon: 30 })
  }
  const forged=alpha(sides,[invalid,report])
  assert.deepEqual(note(forged),[]);assert.ok(actorsDoing(forged,B).every(e=>e.hits.length===1))
  assert.deepEqual(mechanical(forged),mechanical(simulate4(...sides,model,1,options)))
  const changedRoster = [{ ...sides[0], heroes: sides[0].heroes.map((h, k) => k === 4 ? { ...h, id: 50018 } : h) }, sides[1]]
  assert.deepEqual(alpha(changedRoster, [report, report]), alpha(changedRoster))
})

test('supported gear and position edits keep the verified original; EW or exact skills must be re-attested on each run', () => {
  const report = artificialReport(), sides = selected(report)
  const reports = [report, report]
  const still = note(alpha(sides, reports))[0]
  assert.equal(still.slot, 2)
  const originalWeapon = sides[0].heroes[1].gear[0]
  assert.equal(swapGear(sides[0].heroes, {k: 1, m: 0}, {k: 2, m: 0}), 'swapped')
  assert.notDeepEqual(sides[0].heroes[1].gear[0], originalWeapon)
  const swappedGear = structuredClone(sides[0].heroes[1].gear)
  assert.deepEqual(note(alpha(sides, reports)), [still])
  const team = sides[0].heroes
  ;[team[0], team[1]] = [team[1], team[0]]
  assert.equal(note(alpha(sides, reports))[0].slot, 1)
  assert.deepEqual(team[0].gear, swappedGear)
  team[0].weapon = 29
  {const opened=alpha(sides,reports)
   assert.deepEqual(note(opened),[]);assert.ok(actorsDoing(opened,B).every(e=>e.hits.length===1))
   assert.deepEqual(mechanical(opened),mechanical(simulate4(...sides,model,1,options)))}
  team[0].weapon = 30
  team[0].skills.find(s => s.skillId === C).skillLv = 2
  {const opened=alpha(sides,reports)
   assert.deepEqual(note(opened),[]);assert.ok(actorsDoing(opened,B).every(e=>e.hits.length===1))
   assert.deepEqual(mechanical(opened),mechanical(simulate4(...sides,model,1,options)))}
})

test('async call, exact schedule display and all three notes reflect the same suppression, not an opening-time adjustment', async () => {
  const r = artificialReport(), sides = selected(r), reports = [r, r]
  const a = alpha(sides, reports)
  const b = await simulate4AsyncWithEngine(...sides, model, 1, {
    ...options, engineVersion: 'v4.1', openedReports: reports
  }, { pause: async () => {} })
  assert.deepEqual(a, b)
  assert.equal(simulationScheduleStatus(sides, a.engineExperiment)[0][1].omitted.includes(C), true)
  assert.equal(simulationScheduleStatus(sides, alpha(sides).engineExperiment)[0][1].omitted.includes(C), false)
  const texts = ['zh', 'en', 'de'].map(lang => v41KimberlyTriggerNotes(a.engineExperiment.applied, lang))
  assert(texts.every(rows => rows.length === 1 && rows[0].startsWith('A ')))
  assert.equal(new Set(texts.flat()).size, 3)
  assert.deepEqual(v41KimberlyTriggerNotes(alpha(sides).engineExperiment.applied, 'en'), [])
})
