import assert from 'node:assert/strict'
import test from 'node:test'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { pickTarget } from '../src/targetrules.js'

const DVA = 50017, SARAH = 50027, SCHUYLER = 50018
const families = {
  [DVA]: [501755, 501765], [SARAH]: [502705, 502715], [SCHUYLER]: [501845, 501855]
}
const model = { ...builtinModel4, cap: 20, buffs: 0, shields: 0, scale: 0, counter: 0, defScale: 0 }
const HP = 1e9, SIX = [1, 2, 3, 4, 5, 6], FIVE = SIX.slice(0, 5)
const near = (a, b) => assert(Math.abs(a - b) < 1e-10, `${a} vs ${b}`)
const rounded = n => Number(n.toFixed(5))

function fixture({ gorilla = true, sarahSlot = 5, dvaNewClock = false } = {}) {
  const defender = [50006, 50009, 50007, 50021, 50008]
  const attacker = [50013, 50019, SCHUYLER, DVA, SARAH]
  ;[attacker[sarahSlot - 1], attacker[4]] = [attacker[4], attacker[sarahSlot - 1]]
  const hero = (id, skills) => ({
    id, star:26, ...(id===DVA?{weapon:1}:{}), hp: HP, soldiers: 100, gear: [],
    // The explicit-speed control retains DVA's stock opening clock. Without that field
    // selected Alpha may use its separate 1650 ms first-cast rule.
    effects: [{ effectId: 50015, value: 1000 }, ...(!dvaNewClock ? [{ effectId: 75650, value: 0 }] : [])],
    skills: skills.map((skillId, i) => ({ skillId, skillLv: 31, slot: i + 1 }))
  })
  const a = { heroes: defender.map(id => hero(id, [])),
    ...(gorilla ? { gorilla: { id: 1000000, hp: HP, soldiers: 100 } } : {}) }
  const b = { heroes: attacker.map(id => hero(id, families[id] ?? [])) }
  return [a, b]
}

// Inclusion probabilities follow the compiled all-live selector. For multiple
// targets enumerate ordered choices, then count each original slot at most once.
function distribution(skill, casterSlot, alive) {
  const p = SIX.map(() => 0)
  if (skill.rule && skill.enemyCount === 1 && !(alive.includes(6) && skill.gorilla > 0)) {
    const s = pickTarget(skill.rule, casterSlot, { alive: alive.filter(i => i <= 5) })
    if (s !== undefined) { p[s - 1] = 1; return p }
  }
  const weights = SIX.map(s => (s === 6 ? skill.gorilla : skill.slots[s]) ?? 0)
  const pool = alive.filter(s => weights[s - 1] > 0)
  function visit(candidates, picked, probability) {
    if (!candidates.length || picked.length === skill.enemyCount) {
      for (const s of picked) p[s - 1] += probability
      return
    }
    const total = candidates.reduce((x, s) => x + weights[s - 1], 0)
    for (const s of candidates) visit(candidates.filter(i => i !== s),
      [...picked, s], probability * weights[s - 1] / total)
  }
  visit(pool, [], 1)
  near(p.reduce((a,b) => a+b, 0), Math.min(pool.length, skill.enemyCount))
  return p
}

function control(config = {}) {
  const [a, b] = fixture(config)
  const compiled = new Map(lineUp4(b).flatMap(u => u.skills.map(sk => [sk.id, { u, sk }])))
  const expected = new Map()
  const alive = config.gorilla === false ? FIVE : SIX
  for (const seed of [1397, 2137, 3929, 7907]) {
    const run = simulate4WithEngine(a, b, { ...model, seed }, 1, { engineVersion: 'v4.1', trace: true })
    const events = run.trace
    assert(events.every(e => e.side === 1 && e.hp.flat().every(x => x > 0)))
    const clocks = new Map()
    for (const { skillId, t, hits } of events) {
      const row = compiled.get(skillId)
      assert(row)
      const p = distribution(row.sk, row.u.slot, alive)
      assert(hits.every(x => p[x.slot - 1] > 0))
      near(hits.length, p.reduce((x, y) => x + y, 0))
      assert.equal(new Set(hits.map(h => h.slot)).size, hits.length)
      if (!clocks.has(skillId)) clocks.set(skillId, [])
      clocks.get(skillId).push(t)
    }
    if (!expected.size) for (const [s, ts] of clocks) expected.set(s, ts)
    else assert.deepEqual(clocks, expected)
  }
  return [...compiled].map(([skill, { u, sk }]) => ({
    skill, owner: u.id, p: distribution(sk, u.slot, alive), casts: expected.get(skill).length
  }))
}

const sum = rows => {
  const two = rows.reduce((s, r) => s + r.casts * r.p[1], 0)
  const three = rows.reduce((s, r) => s + r.casts * r.p[2], 0)
  return [two, three, two - three]
}

// A fair mixture of keeping a draw and exchanging one pair of live slot labels.
// Keeps per-cast count, eligibility, the pair's combined probability and all
// other marginals. It does not assert a revised game selector.
const balance = (rows, skill, slots) => rows.map(r => {
  if (r.skill !== skill) return r
  const p = [...r.p], [a, b] = slots.map(s => s - 1)
  assert(p[a] > 0 && p[b] > 0)
  p[a] = p[b] = (p[a] + p[b]) / 2
  for (const i of SIX.map(s => s - 1).filter(i => i !== a && i !== b)) assert.equal(p[i], r.p[i])
  near(p[a] + p[b], r.p[a] + r.p[b])
  return { ...r, p }
})

test('fixed-tape leave-one-family-out attribution agrees in direction in synthetic and saved aggregate controls', t => {
  // Already published 64-trace aggregate. Units are slot-2-minus-slot-3
  // hits summed over 64 traces. No roster, outcomes or old reports are loaded.
  const aggregate = { 501755: 404, 501765: 0, 502705: 969, 502715: 0, 501845: 270, 501855: -107 }
  const total = Object.values(aggregate).reduce((a,b) => a+b, 0) / 64
  assert.equal(total, 24)
  const previous = Object.fromEntries(Object.entries(families).map(([id, carries]) =>
    [id, total - carries.reduce((s,k) => s + aggregate[k], 0) / 64]))
  assert.deepEqual(previous, { [DVA]: 17.6875, [SARAH]: 8.859375, [SCHUYLER]: 21.453125 })
  const rows = control()
  const baseline = sum(rows)
  assert.deepEqual(rows.map(({ skill, casts }) => [skill, casts]).sort(), [
    [501755, 15], [501765, 2], [501845, 20], [501855, 2], [502705, 20], [502715, 2]
  ])
  baseline.forEach((v, i) => near(v, [32.49858541645658, 7.050667748671281, 25.44791766778529][i]))
  for (const skill of [501765, 502715]) near(sum(rows.filter(r => r.skill === skill))[2], 0)
  assert(sum(rows.filter(r => r.skill === 501855))[2] < 0)
  const line = Object.fromEntries([DVA, SARAH, SCHUYLER].map(id =>
    [id, sum(rows.filter(r => r.owner !== id)).map(rounded)]))
  assert(line[SARAH][2] < line[DVA][2] && line[DVA][2] < line[SCHUYLER][2])
  assert(sum(rows.filter(r => r.skill !== 501855))[2] > baseline[2])
  t.diagnostic(JSON.stringify({ baseline: baseline.map(rounded), remainingIfDropped: line, savedGapsIfDropped: previous }))
})

test('among the three normals, only Sarah reduces front-2 pressure when balancing the live fronts', t => {
  const rows = control()
  const native = sum(rows)
  const profiles = [501755, 502705, 501845, 501855].map(skill => {
    const fr = sum(balance(rows, skill, [1, 2]))
    const cross = sum(balance(rows, skill, [2, 3]))
    return { skill, frontTwoChange: rounded(fr[0] - native[0]),
      twoVsThreeChange: rounded(cross[0] - native[0]), residualGap: rounded(cross[2]) }
  })
  assert.deepEqual(profiles, [
    { skill: 501755, frontTwoChange: .51095, twoVsThreeChange: -3.18887, residualGap: 19.07018 },
    { skill: 502705, frontTwoChange: -7.59406, twoVsThreeChange: -7.9901, residualGap: 9.46772 },
    { skill: 501845, frontTwoChange: .52858, twoVsThreeChange: -2.31715, residualGap: 20.81362 },
    { skill: 501855, frontTwoChange: -.07904, twoVsThreeChange: .77216, residualGap: 26.99223 }
  ])
  t.diagnostic(JSON.stringify(profiles))
})

test('separate the opponent Gorilla lane switch and DVA clock uncertainty from the target-only attribution', t => {
  const by = (config, skill) => control(config).find(r => r.skill === skill)
  const presentLeft = by({ sarahSlot: 3 }, 502705)
  const presentRight = by({}, 502705)
  const absentLeft = by({ gorilla: false, sarahSlot: 3 }, 502705)
  const absentRight = by({ gorilla: false }, 502705)
  assert.deepEqual(presentLeft, presentRight)
  assert.deepEqual([absentLeft.p, absentRight.p],
    [[1, 0, 0, 0, 0, 0], [0, 1, 0, 0, 0, 0]])
  assert.equal(absentLeft.casts, presentLeft.casts)
  assert.equal(absentRight.casts, presentRight.casts)
  const normal = by({}, 501845), noG = by({ gorilla: false }, 501845)
  const dva = by({}, 501755), noGdva = by({ gorilla: false }, 501755)
  assert.deepEqual(dva, noGdva)
  const retimed = control({ dvaNewClock: true })
  assert.equal(retimed.find(r => r.skill === 501755).casts, 14)
  const full = sum(retimed)[2]
  const remaining = [SARAH, DVA, SCHUYLER].map(id => sum(retimed.filter(r => r.owner !== id))[2])
  assert(remaining[0] < remaining[1] && remaining[1] < remaining[2])
  t.diagnostic(JSON.stringify({
    sarahFront2: [presentLeft, absentLeft, absentRight].map(r => rounded(r.p[1] * r.casts)),
    schuylerIncreaseWithoutGorilla: rounded(noG.casts * noG.p[1] - normal.casts * normal.p[1]),
    alteredDvaClockGap: rounded(full), remainingWithDvaClock: remaining.map(rounded)
  }))
})
