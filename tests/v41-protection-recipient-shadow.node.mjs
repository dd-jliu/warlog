import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { builtinModel4, loadoutOf } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { TAKEN_STATE_EXPONENT } from '../src/buffmodel.js'
import { damageTypeOf } from '../src/scalemodel.js'

const MURPHY = 50006, WILLIAMS = 50007, KIM = 50009
const G = 6, FRONT = [1, 2], KIM_LANE = 2
const cases = {
  murphy: { hero: MURPHY, skill: 500655, ew: 10, mark: 500615, effect: 76051, value: .311, lifetime: 8000 },
  base: { hero: WILLIAMS, skill: 500715, ew: 0, mark: 500715, effect: 75251, value: .5, lifetime: 10000 },
  ew10: { hero: WILLIAMS, skill: 500755, ew: 10, mark: 500710, effect: 75251, value: .315, lifetime: 6000 },
  ew30: { hero: WILLIAMS, skill: 500775, ew: 30, mark: 500750, effect: 75251, value: .55, lifetime: 10000 }
}
const model = { ...builtinModel4, counter: 0, buffs: 1, defScale: 0, scale: 0, shields: 0, drone: 0 }
const opts = { trace: true, taken: true }
const seedOf = i => (Math.imul(i + 1, 0x9e3779b1) + 1397) >>> 0 || 1
const [V4, ALPHA] = ['v4', 'v4.1']
const sorted = xs => [...xs].sort((a, b) => a - b)
const once = (code, anchor, update) => {
  assert.equal(code.split(anchor).length, 2, 'Detached observer seam drifted')
  return code.replace(anchor, update)
}

// Instrument only an in-memory copy. No report reader, persisted model, application entry,
// source edits or exposed API. The stock pool is consumed even when a test moves its write.
async function instrument(version) {
  const v4 = version === V4
  const path = new URL(v4 ? '../src/sim4.js' : '../src/sim41-core.js', import.meta.url)
  let code = readFileSync(path, 'utf8').replace(/from '(\.\/[^']+)'/g, (_, rel) => "from '" + new URL(rel, path).href + "'")
  const frame = `const nativeIndex = pool[i].k
            const frame = {
              hero: me.id, caster: me.slot, skill: sk.id, at, until: at + buff.every,
              marker: buff.id, origin: aj, side, onEnemy: buff.onEnemy, seed,
              native: units[side][nativeIndex].slot, values: [...buff.effects],
              live: units[side].filter((u,j) => hp[side][j] > 0 && u.target !== false).map(u => u.slot)
            }`
  if (v4) {
    const write = '            carried[side][pool[i].k].set(buff.id, { until: at + buff.every, effects: buff.effects })'
    code = once(code, write, '            ' + frame + '\n' + write + '\n            opts.noteWrite({ ...frame, picked: frame.native, wrote: frame.native })')
  } else {
    const select = '            const { k } = pool[i]\n            const target = units[side][k]'
    code = once(code, select, `            ${frame}
            const redirect = opts.shadowRecipient?.(frame)
            const k = redirect === undefined ? nativeIndex : units[side].findIndex(x => x.slot === redirect)
            if (k < 0 || !(hp[side][k] > 0) || units[side][k].target === false)
              throw Error('Detached protection probe selected an ineligible unit')
            let wrote = null
            const target = units[side][k]`)
    // A discarded draw is not a write. Preserve the native guard when instrumenting.
    const write = 'carried[side][selected].set(buff.id, { until: at + buff.every, effects: buff.effects })'
    code = once(code, write, '{ ' + write + '; wrote = units[side][selected].slot }')
    const after = '            pool.splice(i, 1)\n          }\n        }\n      }\n      if (useShields'
    code = once(code, after, '            opts.noteWrite({ ...frame, picked: target.slot, wrote })\n' + after)
  }
  code = once(code, '      note(hits)', `      opts.noteRng({ at, seed, side: aj, slot: me.slot, skill: sk.id, targets: hits.map(x => x.slot) })
      note(hits)`)
  return (await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))).simulate4
}
const probes = new Map(await Promise.all([V4, ALPHA].map(async v => [v, await instrument(v)])))

const unit = (id, skill = 0, hp = 5e7, attack = 2e5) => ({
  id, hp, soldiers: 500, gear: [], effects: [{ effectId: 50015, value: attack }, { effectId: 50011, value: 0 }],
  skills: skill ? [{ skillId: skill, skillLv: 30, slot: 1 }] : []
})
function fixture(c, { kim = KIM_LANE, caster = 3, reverse = false, gorilla = true, dead = [], attacks = false } = {}) {
  assert.notEqual(kim, caster)
  const a = { heroes: [50008, 50013, 50014, 50019, 50021].map((id, i) => {
    const slot = i + 1, hp = dead.includes(slot) ? 0 : undefined
    if (slot === caster) return { ...unit(c.hero, c.skill, hp), star: c.skill % 10, weapon: c.ew }
    if (slot === kim) return unit(KIM, attacks ? 500945 : 0, hp)
    return unit(id, 0, hp)
  }) }
  const b = { heroes: [50006, 50010, 50019, 50020, 50022].map((id, i) => unit(id,
    attacks ? [500645, 501005, 0, 0, 0][i] : 0)) }
  if (gorilla) {
    a.gorilla = unit(1000001, 0, gorilla === 'dead' ? 0 : undefined)
    b.gorilla = unit(1000002)
  }
  return reverse ? [b, a] : [a, b]
}
function observed(pair, version = ALPHA, seed = 1397, { cap = 9.1, shadowRecipient, buffs = 1 } = {}) {
  const m = { ...model, seed, cap, buffs }, rows = [], rng = []
  const result = probes.get(version)(...pair, m, 1, {
    ...opts, noteWrite: x => rows.push(x), noteRng: x => rng.push(x), shadowRecipient
  })
  if (!shadowRecipient) {
    const { engineExperiment: _discard, ...native } = simulate4WithEngine(...pair, m, 1, { ...opts, engineVersion: version })
    assert.deepEqual(result, native)
  }
  return { trace: result.trace, rules: result.engineRules, rows, rng }
}
const applied = (seen, marker) => sorted(seen.rows.filter(x => x.marker === marker && x.wrote !== null).map(x => x.wrote))
const ownDigest = (seen, marker) => seen.rows.filter(x => x.marker === marker).map(({ wrote, picked, ...x }) => x)

test('each exact star and EW boundary is probed, without borrowing a max-rank protection write', t => {
  let fixtures = 0
  for (const [family, tiers, exact] of [
    [500610, [0, 1, 9], null], [500620, [0, 30], null], [500650, [10, 20, 29, 30], cases.murphy],
    [500710, [0, 1, 9], cases.base], [500750, [10, 20, 29], cases.ew10], [500770, [30], cases.ew30]
  ]) for (const ew of tiers) for (let s = 0; s <= 5; s++) {
    const c = { hero: family < 500700 ? MURPHY : WILLIAMS, skill: family + s, ew }
    const pair = fixture(c)
    const [compiled] = loadoutOf(pair[0].heroes[2])
    if (s !== 5 || !exact) assert.equal(compiled, undefined)
    else {
      assert.equal(compiled.id, c.skill)
      const active = compiled.buffs.find(b => b.id === exact.mark)
      assert.deepEqual([compiled.at, active.every, ...active.effects], [9090, exact.lifetime, [exact.effect, exact.value]])
    }
    for (const version of [V4, ALPHA]) {
      const o = observed(pair, version)
      if (s !== 5 || !exact) assert.deepEqual([o.trace, o.rows], [[], []])
      else {
        assert.deepEqual(o.trace.map(x => [x.t, x.skillId, x.hits]), [[9090, exact.skill, []]])
        assert(o.rows.some(r => r.marker === exact.mark))
      }
      fixtures++
    }
  }
  for (const [hero, skill, ew, scheduled] of [
    [MURPHY,500660,1,true], [MURPHY,500661,10,true], [MURPHY,500662,30,true], [MURPHY,500663,30,true],
    [WILLIAMS,500780,1,true], [WILLIAMS,500790,30,false]
  ]) for (const version of [V4, ALPHA]) {
    const o = observed(fixture({ hero, skill, ew }), version)
    assert.equal(o.trace.length > 0, scheduled)
    assert(o.trace.every(x => x.hits.length === 0))
    assert.deepEqual(o.rows, [])
    fixtures++
  }
  assert.equal(fixtures, 204)
  t.diagnostic('204 exact-carry/level/engine controls')
})

test('living front and Gorilla controls distinguish the EW10 discard from the EW30 slot-1 hole', t => {
  for (const version of [V4, ALPHA]) for (const reverse of [false, true])
    for (const gorilla of [true, false, 'dead']) for (const dead of [[], [1], [2], [1, 2]]) {
      const all = [1, 2, 3, 4, 5].filter(x => !dead.includes(x))
      for (const c of [cases.murphy, cases.base, cases.ew30]) {
        const o = observed(fixture(c, { reverse, gorilla, dead }), version)
        assert.deepEqual(applied(o, c.mark), all.filter(x => c !== cases.ew30 || x !== 1))
        if (c === cases.ew30) {
          const enemy = applied(o, 500790)
          assert.equal(enemy.length, 4)
          assert(enemy.every(x => x <= 5))
          assert(o.rows.every(r => r.marker !== 500781))
        }
      }
      if (!dead.includes(1)) {
        const c = cases.ew30, o = observed(fixture(c, { caster: 1, reverse, gorilla, dead }), version)
        assert.deepEqual(applied(o, c.mark), all) // learned caster self-weight restores slot 1
      }
      const c = cases.ew10, o = observed(fixture(c, { reverse, gorilla, dead }), version)
      const draw = o.rows[0]
      assert.equal(o.rows.length, 1)
      assert([...FRONT, 3].filter(x => !dead.includes(x)).includes(draw.native))
      assert.deepEqual(applied(o, c.mark), version === ALPHA && draw.native === 3 ? [] : [draw.native])
      if (dead.length === 2) assert.equal(draw.native, 3)
    }
  const c = cases.ew10, pair = fixture(c)
  let right = 0, left = 0, rejected = 0
  for (let i = 0; i < 256; i++) {
    const a = observed(pair, ALPHA, seedOf(i)), b = observed(pair, V4, seedOf(i))
    assert.deepEqual(ownDigest(a, c.mark), ownDigest(b, c.mark))
    assert.deepEqual(a.rng, b.rng)
    const draw = a.rows[0]
    assert.equal(draw.wrote === null, draw.native === 3)
    left += Number(draw.wrote === 1)
    right += Number(draw.wrote === 2)
    rejected += Number(draw.wrote === null)
  }
  assert.deepEqual([left, right, rejected], [82, 79, 95])
  t.diagnostic(JSON.stringify({ over: 256, left, right, rejected, exactWeightsWithRearCaster: [29, 28, 35] }))
})

// Both fronts must be alive for an EW10 hypothetical redirection. The EW30 and Murphy
// comparisons swap exactly one existing grant, never add coverage on top of it.
const redirect = (c, from, to, { intact = false } = {}) => r =>
  r.hero === c.hero && r.skill === c.skill && r.marker === c.mark && !r.onEnemy &&
  r.native === from && r.live.includes(to) && (!intact || FRONT.every(x => r.live.includes(x))) ? to : undefined
const fire = (probe, side, slot) => probe.trace.flatMap(e => e.side === 1 - side
  ? e.hits.filter(h => h.slot === slot).map(h => ({ at: e.t, skill: e.skillId, ...h })) : [])

test('target-only transfer leaves schedule, amounts, lifetimes and RNG unchanged and bounds Kimberly damage', t => {
  const policies = [
    { name: 'Murphy swap a rear grant to Gorilla', c: cases.murphy, from: 5, to: G, kim: 2, effect: 'keep' },
    { name: 'Murphy swap Kimberly grant to Gorilla', c: cases.murphy, from: 2, to: G, kim: 2, effect: 'lose' },
    { name: 'Williams EW10 redirect otherwise-rejected draw', c: cases.ew10, from: 3, to: 2, kim: 2, effect: 'sometimes', intact: true },
    { name: 'Williams EW10 redirect to the other front', c: cases.ew10, from: 3, to: 1, kim: 2, effect: 'keep', intact: true },
    { name: 'Williams EW30 swap rear grant to omitted front 1', c: cases.ew30, from: 5, to: 1, kim: 1, effect: 'gain' },
    { name: 'Williams EW30 swap does not repair front 2', c: cases.ew30, from: 5, to: 1, kim: 2, effect: 'keep' }
  ]
  for (const { name, c, from, to, kim, effect, intact } of policies) {
    const shadowRecipient = redirect(c, from, to, { intact })
    const ratio = (1 - c.value) ** TAKEN_STATE_EXPONENT
    const types = new Set()
    let moved = 0, same = 0, changed = 0
    for (const reverse of [false, true]) for (let i = 0; i < 96; i++) {
      const pair = fixture(c, { kim, reverse, attacks: true })
      const before = observed(pair, ALPHA, seedOf(i), { cap: 16 })
      const after = observed(pair, ALPHA, seedOf(i), { cap: 16, shadowRecipient })
      assert.deepEqual(before.rng, after.rng)
      assert.deepEqual(ownDigest(after, c.mark), ownDigest(before, c.mark))
      assert.deepEqual(after.rows.filter(r => r.marker !== c.mark), before.rows.filter(r => r.marker !== c.mark))
      assert([before, after].every(x => x.trace.every(e => e.hp.flat().every(hp => hp > 0))))
      const old = applied(before, c.mark), next = applied(after, c.mark)
      const activated = before.rows.some(r => shadowRecipient(r) !== undefined)
      if (activated) moved++
      assert.deepEqual(next, activated ? sorted([...old.filter(s => s !== from), to]) : old)
      assert.equal(next.length - old.length, c === cases.ew10 && activated ? 1 : 0)
      const kHasOld = old.includes(kim), kHasNew = next.includes(kim)
      const [x, y] = [fire(before, Number(reverse), kim), fire(after, Number(reverse), kim)]
      assert.equal(x.length, y.length)
      for (let j = 0; j < x.length; j++) {
        const [p, q] = [x[j], y[j]]
        assert.deepEqual([p.at, p.skill, p.crit, p.absorbed], [q.at, q.skill, q.crit, q.absorbed])
        assert.notEqual(p.at, 9090)
        // The fitted marker is granted at 9090 and lasts c.lifetime; a hit outside that window
        // carries no marker in either run.
        const live = p.at >= 9090 && p.at < 9090 + c.lifetime
        const expected = !live || kHasNew === kHasOld ? 1 : kHasNew ? ratio : 1 / ratio
        assert(Math.abs(q.damage / p.damage - expected) < 1e-12)
        if (expected !== 1) { changed++; types.add(p.skill) } else same++
      }
    }
    assert(moved > 0)
    if (effect === 'keep') assert.equal(changed, 0)
    else {
      assert(changed > 0)
      assert.deepEqual(sorted(types), [500645, 501005])
      assert.deepEqual([damageTypeOf(MURPHY), damageTypeOf(50010)], [0, 1]) // physical and energy
    }
    t.diagnostic(JSON.stringify({ name, moved, changed, same, matchedHitMultiplierIfGained: ratio }))
  }
  const stockV4 = fixture(cases.ew30, { kim: 1 })
  assert.deepEqual(observed(stockV4, V4, 1397, { shadowRecipient: redirect(cases.ew30, 5, 1) }),
    observed(stockV4, V4))
  for (const [c, from, to, control, intact] of [
    [cases.murphy, 5, G, { gorilla: 'dead' }, false],
    [cases.ew10, 3, 2, { dead: [1] }, true],
    [cases.ew30, 5, 1, { dead: [1] }, false]
  ]) {
    const pair = fixture(c, control)
    const shadowRecipient = redirect(c, from, to, { intact })
    assert.deepEqual(observed(pair, ALPHA, 1397, { shadowRecipient }), observed(pair))
  }
})
