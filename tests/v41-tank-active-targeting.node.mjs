import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { builtinModel4, loadoutOf } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'

// Observe only pre-existing numeric writes and their original RNG candidate pool.
// The instrumented copy is in memory; no report reader or runtime asset is used.
const coreUrl = new URL('../src/sim41-core.js', import.meta.url)
const core = readFileSync(coreUrl, 'utf8').replace(/from '(\.\/[^']+)'/g,
  (_, p) => "from '" + new URL(p, coreUrl).href + "'")
// Wrap the write so tracking stays inside the same native branch.
const anchor = 'carried[side][selected].set(buff.id, { until: at + buff.every, effects: buff.effects })'
assert.equal(core.split(anchor).length, 2)
const instrumented = core.replace(anchor, ['{ ' + anchor,
  '              opts.observeTankWrite({',
  '                marker: buff.id, at, until: at + buff.every, target: units[side][selected].slot,',
  '                selectedSelf: side === aj && selected === ak,',
  '                candidates: pool.map(p => ({ slot: units[side][p.k].slot, weight: p.w,',
  '                  self: side === aj && p.k === ak }))',
  '              })',
  '              }'
].join('\n'))
const { simulate4: measured } = await import('data:text/javascript;base64,' + Buffer.from(instrumented).toString('base64'))

const seeds = Array.from({ length: 256 }, (_, k) => Math.imul(k + 1, 0x9e3779b1) >>> 0)
const unit = (id, skillId, hp = 100000000, attack = 100000) => ({
  id, hp, soldiers: 500, gear: [],
  skills: skillId ? [{ skillId, skillLv: 35, slot: 1 }] : [],
  effects: [{ effectId: 50015, value: attack }, { effectId: 50011, value: 0 }]
})
const gorilla = () => ({ id: 80000, hp: 100000000, soldiers: 500 })
function run({ id, skill, slot, cap, seed, dead = [] }) {
  const friend = [50011, 50012, 50013, 50016, 50020]
  const foe = [50006, 50007, 50008, 50009, 50022]
  const a = { heroes: friend.map((u, k) => unit(k + 1 === slot ? id : u,
    k + 1 === slot ? skill : 0, dead.includes(k + 1) ? 0 : undefined,
    k === 0 ? 210000 : 100000)), gorilla: gorilla() }
  const b = { heroes: foe.map(u => unit(u)), gorilla: gorilla() }
  const m = { ...builtinModel4, seed, cap: cap / 1000, buffs: 1, scale: 0, spread: 0 }
  const writes = []
  const observed = measured(a, b, m, 1, { trace: true, observeTankWrite: w => writes.push(w) })
  const live = simulate4WithEngine(a, b, m, 1, { engineVersion: 'v4.1', trace: true })
  assert.deepEqual(observed.trace, live.trace)
  assert.deepEqual(observed.engineRules, live.engineRules)
  const cast = live.trace.filter(e => e.heroId === id && e.skillId === skill)
  // Target declarations and numeric support writes are not direct damage.
  assert.deepEqual(cast.map(e => [e.t, e.hits]), [[cap, []]])
  return writes
}
const slots = writes => writes.map(w => w.target).sort((a, b) => a - b)
const candidates = write => write.candidates.map(c => c.slot)
const selfCandidates = write => write.candidates.filter(c => c.self).map(c => c.slot)

test('Murphy parent writes to the five living regular allies, not Gorilla; child timers do not write shields', () => {
  for (const seed of seeds.slice(0, 8)) {
    const parent = run({ id: 50006, skill: 500655, slot: 3, cap: 9090, seed })
    assert.deepEqual(slots(parent), [1, 2, 3, 4, 5])
    assert.deepEqual(candidates(parent[0]), [1, 2, 3, 4, 5])
    assert.deepEqual(selfCandidates(parent[0]), [3])
    assert(parent.some(w => w.selectedSelf && w.target === 3))
    assert(parent.every(w => w.marker === 500615 && w.until - w.at === 26280))
    for (const [skill, cap] of [[500660, 3200], [500661, 9090], [500662, 3200], [500663, 9090]]) {
      const [row] = loadoutOf(unit(50006, skill))
      assert.equal(row.shield, null)
      assert.deepEqual(run({ id: 50006, skill, slot: 3, cap, seed }), [])
    }
  }
})

test('Williams final tactic loses alive slot 1 with a rear caster, not with a slot-1 caster', () => {
  for (const seed of seeds.slice(0, 24)) {
    for (const [slot, dead, expected] of [[3, [], [2, 3, 4, 5]], [1, [], [1, 2, 3, 4, 5]], [3, [2], [3, 4, 5]]]) {
      const writes = run({ id: 50007, skill: 500775, slot, cap: 9090, seed, dead })
      const ally = writes.filter(w => w.marker === 500750)
      const enemy = writes.filter(w => w.marker === 500790)
      assert.equal(ally.length + enemy.length, writes.length) // No 500781 write.
      assert.deepEqual(slots(ally), expected)
      assert.deepEqual(candidates(ally[0]), expected)
      assert.deepEqual(selfCandidates(ally[0]), [slot])
      assert(ally.some(w => w.selectedSelf))
      assert.equal(enemy.length, 4)
      assert.deepEqual(candidates(enemy[0]), [1, 2, 3, 4, 5])
      assert.deepEqual(selfCandidates(enemy[0]), [])
    }
    const base = run({ id: 50007, skill: 500715, slot: 3, cap: 9090, seed })
    assert.deepEqual(slots(base), [1, 2, 3, 4, 5])
    assert(base.every(w => w.marker === 500715))
  }
})

test('Marshall EW30 markers draw separately and static slot weights can select the caster', t => {
  const outcomes = {}
  for (const slot of [3, 2]) {
    const counts = { splitAllies: 0, missesUniqueOpeningMax: 0, atLeastOneSelf: 0 }
    for (const seed of seeds) {
      const writes = run({ id: 50008, skill: 500862, slot, cap: 25350, seed })
      assert.deepEqual(writes.map(w => w.marker), [500832, 5008320])
      assert(writes.every(w => w.until - w.at === 28614))
      for (const w of writes) {
        assert.deepEqual(candidates(w), [1, 2, 4, 5])
        assert.deepEqual(selfCandidates(w), slot === 2 ? [2] : [])
        assert.equal(w.selectedSelf, w.target === slot)
      }
      counts.splitAllies += Number(writes[0].target !== writes[1].target)
      counts.missesUniqueOpeningMax += Number(writes.some(w => w.target !== 1))
      counts.atLeastOneSelf += Number(writes.some(w => w.selectedSelf))
    }
    outcomes[slot] = counts
  }
  assert.deepEqual(outcomes[3], { splitAllies: 131, missesUniqueOpeningMax: 254, atLeastOneSelf: 0 })
  assert.deepEqual(outcomes[2], { splitAllies: 131, missesUniqueOpeningMax: 254, atLeastOneSelf: 230 })
  t.diagnostic(JSON.stringify(outcomes))
  assert.deepEqual(run({ id: 50008, skill: 500861, slot: 3, cap: 25350, seed: seeds[0] }), [])
  const team = run({ id: 50008, skill: 500855, slot: 3, cap: 8474, seed: seeds[0] })
  for (const marker of [500815, 5008105]) {
    const grants = team.filter(w => w.marker === marker)
    assert.deepEqual(slots(grants), [1, 2, 3, 4, 5])
    assert.deepEqual(selfCandidates(grants[0]), [3])
  }
  assert.equal(team.length, 10) // No independent 500831/500833 write.
})
