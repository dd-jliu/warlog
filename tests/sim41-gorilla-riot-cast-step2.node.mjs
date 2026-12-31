// The Gorilla Riot Shot ratio and attack input (Step 2). Step 1 wired the cast behind
// opts.gorillaCast and a registration; this step makes the cast deal what the log shows it deal.
// The registration now carries the ratio each Riot Shot id was measured with and the attack
// property it was measured against, and the seam reads the attack from the registration, so the
// three off arms are unchanged: flag off, flag on with no registration, and a registration without
// the flag are byte-identical to b7def0b, the tree this step starts from.
//
// What these tests hold: the off arms against the b7def0b goldens (re-captured on this fixture,
// which differs from the Step 1 fixture only in the effects the Gorilla record carries), the
// Gorilla's damage landing in damageSupport / takenSupport with result.damage still five rows a
// side and the conservation identity intact, the attack being the registered property and nothing
// else, the crit inputs staying 0 / 1, a hand-written map still compiling nothing and handing out
// no attack, a dictionary median never replacing a registered ratio, and the projection refusing a
// moved table by name. The on-arm hashes are the behavioural pin: the engine source itself did not
// change in this step, so tests/v41-swift-interval-order.node.mjs still pins the same core.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { skillModel } from '../src/dict/skillmodel.js'
import { effects } from '../src/dict/effects.js'
import { supportOf } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import {
  GORILLA_RIOT_CAST_IDS, GORILLA_RIOT_CAST_RATIOS, GORILLA_RIOT_CAST_RATIO_SAMPLES,
  GORILLA_RIOT_CAST_ATTACK_EFFECT, GORILLA_RIOT_CAST_ATTACK_EFFECT_NAME, REASON,
  measuredGorillaRiotCastRatios, projectGorillaRiotCastRatios,
  gorillaRiotCastDriftReason, gorillaRiotCastAttackEffectReason,
  gorillaRatioRegistrationIds, gorillaRatioRegistrationAttackEffect, gorillaRatioRegistrationReason,
} from '../src/sim41-gorilla-riot-cast.js'
import {
  pairs, pairWithoutAttack, model, runs, runOpts,
  GORILLA_ATTACK, GORILLA_ATTACK_OTHER, GORILLA_EFFECTS,
} from '../scripts/fixtures/gorilla-riot-cast-step2.mjs'

const sha256 = v => createHash('sha256').update(v).digest('hex')
const sum = (arr, f) => arr.reduce((t, v) => t + f(v), 0)
const engines = ['v4', 'v4.1']
const run = (pair, engineVersion, extra, runsN = runs) =>
  simulate4WithEngine(pair.a, pair.b, model, runsN, { ...runOpts, engineVersion, ...extra })
// The result keys a report reads, so a new option cannot slip a field into the shape.
const KEYS_V4 = 'wins,runs,seconds,damage,damageSupport,taken,takenSupport,troops,troopsStart,trace,series'
const KEYS_V41 = KEYS_V4 + ',engineExperiment'
// The on arm, since WL-GORILLA-DISPLAY: the same result with `damageGorilla` after `damageSupport`.
const KEYS_ON_V4 = KEYS_V4.replace('damageSupport,', 'damageSupport,damageGorilla,')
const KEYS_ON_V41 = KEYS_ON_V4 + ',engineExperiment'
const withoutGorillaDamage = (k, v) => (k === 'damageGorilla' ? undefined : v)

// The whole result of every off arm, as it came out of b7def0b (src/sim4.js 779f5bb5…, src/sim41-core.js
// 772a5c87…, the pinned hash) with this fixture and trace, taken, support, troops and bucketMs all
// on. Byte-identical output is the same random stream, so this covers "no extra draw" as well. The
// values are the Step 1 goldens: the effects this fixture adds (52012, 52014, 50011, 50012) are
// read by no path that runs with the seam closed.
const PRE = {
  'gorilla-defends/v4': '40d4188307489da2c54c8beedfaaad83c97238724b30b85cfb9825e23ae281d7',
  'gorilla-defends/v4.1': '6ddae4faa1c9fcbfede35cb799ac2a44d71a4a865227c3c0a24d2aa5de6b84d7',
  'gorilla-attacks/v4': '68362be834f06c7ac44cd9a8854d7fba8c779dce86ecea5478de584d6d3f331f',
  'gorilla-attacks/v4.1': '096f143fc890a2a52f088178e1ded0a071aa1d3c5db553106a8a22f744656fca',
}
const PRE_TRACE = {
  'gorilla-defends/v4': '17096339468fa0085948ca33bb4d10cd6a28659fc6f451ada6dd0bac0caabf5e',
  'gorilla-defends/v4.1': '17096339468fa0085948ca33bb4d10cd6a28659fc6f451ada6dd0bac0caabf5e',
  'gorilla-attacks/v4': 'f77a011b164a6a615cf7ffa0591bb5dfd468df3f199ade8a2ac52765278cfb08',
  'gorilla-attacks/v4.1': 'f77a011b164a6a615cf7ffa0591bb5dfd468df3f199ade8a2ac52765278cfb08',
}
// The same arms with the flag on and the measured table registered, as Step 2 pinned them: the
// result without `damageGorilla`, which did not exist then. WL-GORILLA-DISPLAY adds that one key
// to the on arm and changes no other field, so this stays the golden for everything else, and
// PROJ_NOW below is the whole result with it. The trace is the same in both
// engines, which is the claim that the two schedulers were wired the same way. The level of these
// hits is not what the fixture is for: its synthetic units carry no resistance package or gear, so
// the damage-taken scale sits at the floor of its range and a hit is far below what the same
// Gorilla deals in a report. The acceptance against the wire is a corpus measurement, not a pin.
const PROJ = {
  'gorilla-defends/v4': 'dd298ec29fee26d32406fbee0181cabc1336f704a8010a18db8bdfd9c3066d87',
  'gorilla-defends/v4.1': '6d344ffab88208add4944891a2169af319574b291d899ce65e099061983306e4',
  'gorilla-attacks/v4': '243e892889b00430d95b267bcb9127b6fb1164a934aefe4a8c773ee97542a2a5',
  'gorilla-attacks/v4.1': 'd03d5700fecbd54412761855138bae7e28667c19734dd0fb75b7470d01a3deda',
}
const PROJ_NOW = {
  'gorilla-defends/v4': '494c6c6ac4e1b479997b4fc3a8bbc6cddfd9bb9e9e2c286f1981322609fb2ba6',
  'gorilla-defends/v4.1': 'e7289b5f23b5f9bd342c138c91e5f9fe54025510ef2a4c270e720d01ac859f66',
  'gorilla-attacks/v4': 'f66418682be84ee20fc4a1b611f82a9efac5980d34120a018b5cd995f145d37a',
  'gorilla-attacks/v4.1': '2ba092aaa1a0a333ec4539815379d7bae99c9637a33080ab75f65a37111d02e2',
}
const PROJ_TRACE = {
  'gorilla-defends/v4': '8eb0ac75cba17d42842a3471f0596066f458ac5d7d42c250f03242f3d3940a53',
  'gorilla-defends/v4.1': '8eb0ac75cba17d42842a3471f0596066f458ac5d7d42c250f03242f3d3940a53',
  'gorilla-attacks/v4': 'ef81854c660367ead5e30e03dde24f5797549e135e34e4143bab73341e655082',
  'gorilla-attacks/v4.1': 'ef81854c660367ead5e30e03dde24f5797549e135e34e4143bab73341e655082',
}
const registered = () => {
  const p = projectGorillaRiotCastRatios(measuredGorillaRiotCastRatios())
  assert.equal(p.reason, null)
  return p.ratios
}
const castEvents = r => r.trace.filter(e => e.slot === 6)
const gorillaOf = (side, opts) => supportOf(side, opts).find(u => u.slot === 6) || null
const plain = map => Object.fromEntries(Object.entries(map).map(([k, v]) => [k, v]))
const closeTo = (a, b, label) => assert.ok(Math.abs(a - b) < 0.5, label + ': ' + a + ' vs ' + b)
// The identity tests/stats.test.js:77-78 pins for a plain engine, with the support terms kept apart:
// what a side took equals what the other side dealt, and the roster-shaped arrays keep five rows.
const assertShapeAndConservation = (r, label) => {
  for (const key of ['damage', 'taken']) assert.deepEqual(r[key].map(row => row.length), [5, 5], label + ' ' + key)
  for (const key of ['damageSupport', 'takenSupport']) assert.equal(r[key].length, 2, label + ' ' + key)
  for (const j of [0, 1]) {
    const took = sum(r.taken[j], v => v) + r.takenSupport[j]
    const dealt = sum(r.damage[1 - j], v => v) + r.damageSupport[1 - j]
    closeTo(took, dealt, label + ' side ' + j + ' took against what side ' + (1 - j) + ' dealt')
  }
}

test('the default path is byte-identical to b7def0b: flag off, flag alone, registration without the flag', () => {
  assert.equal(gorillaRiotCastDriftReason(), null, 'the learned table must match the dict to run these pins')
  assert.equal(gorillaRiotCastAttackEffectReason(), null, 'and the attack property must still be the one the ratios were measured against')
  const map = registered()
  for (const pair of pairs) {
    for (const engine of engines) {
      const key = `${pair.name}/${engine}`
      const off = run(pair, engine)
      const alone = run(pair, engine, { gorillaCast: true })
      const registeredOnly = run(pair, engine, { gorillaRatios: map })
      for (const [label, r] of [['flag off', off], ['flag alone', alone], ['registration without the flag', registeredOnly]]) {
        assert.equal(sha256(JSON.stringify(r)), PRE[key], key + ' ' + label)
        assert.equal(sha256(JSON.stringify(r.trace)), PRE_TRACE[key], key + ' ' + label)
        assert.equal(castEvents(r).length, 0, key + ' ' + label)
        assert.deepEqual(r.damageSupport, [0, 0], key + ' ' + label)
        assert.equal(Object.keys(r).join(','), engine === 'v4' ? KEYS_V4 : KEYS_V41, key + ' ' + label)
        assertShapeAndConservation(r, key + ' ' + label)
      }
    }
    for (const side of [pair.a, pair.b]) {
      const g = gorillaOf(side)
      if (g) assert.deepEqual([g.attack, g.critRate, g.critMult, g.skills], [0, 0, 1, []])
      // The flag is a strict true, and a registration without it reads no attack either.
      for (const value of [undefined, null, false, 0, 1, 'true', {}]) {
        const u = gorillaOf(side, { gorillaCast: value, gorillaRatios: map })
        assert.deepEqual(u && [u.attack, u.critRate, u.critMult, u.skills], u ? [0, 0, 1, []] : null, String(value))
      }
    }
  }
})

test('the flag with a registration deals the Gorilla damage into the support accumulators, and result.damage keeps five rows a side', () => {
  const map = registered()
  for (const pair of pairs) {
    const side = pair.name === 'gorilla-defends' ? 1 : 0
    for (const engine of engines) {
      const key = `${pair.name}/${engine}`
      const r = run(pair, engine, { gorillaCast: true, gorillaRatios: map })
      assert.equal(sha256(JSON.stringify(r)), PROJ_NOW[key], key)
      assert.equal(sha256(JSON.stringify(r, withoutGorillaDamage)), PROJ[key], key + ' without damageGorilla')
      assert.equal(sha256(JSON.stringify(r.trace)), PROJ_TRACE[key], key)
      assert.equal(Object.keys(r).join(','), engine === 'v4' ? KEYS_ON_V4 : KEYS_ON_V41, 'on-arm result fields: ' + key)
      assertShapeAndConservation(r, key + ' with a registration')
      const events = castEvents(r)
      assert.equal(events.length, 16, 'four rows on a 1,500 ms cadence over a six second fight')
      assert.deepEqual([...new Set(events.map(e => e.side))], [side])
      for (const id of GORILLA_RIOT_CAST_IDS) {
        const at = events.filter(e => e.skillId === id).map(e => e.t)
        assert.deepEqual(at, [1500, 3000, 4500, 6000], 'opening and cadence of ' + id)
      }
      // Every cast hits once, for something, and never critically (assumption A2).
      assert.deepEqual(events.map(e => e.hits.length), events.map(() => 1))
      for (const e of events) {
        assert.ok(e.hits[0].damage > 0, 'a Gorilla hit dealt nothing')
        assert.equal(e.hits[0].crit, false, 'the modelled Gorilla never crits')
      }
      assert.ok(r.damageSupport[side] > 0, 'the Gorilla dealt nothing')
      assert.equal(r.damageSupport[1 - side], 0, 'the side without a Gorilla dealt support damage')
      // Only one side of this fixture carries a Gorilla, so every Gorilla hit lands on a hero
      // slot and is taken in the hero rows of the other side; what the Gorilla itself took from
      // the enemy heroes stays in its own side's support term, as it was before this step.
      assert.deepEqual([...new Set(events.flatMap(e => e.hits.map(h => h.slot)))].sort(), [1, 2, 3, 4, 5])
      assert.ok(r.takenSupport[side] > 0, 'the Gorilla took nothing')
      // One run, so the trace is the whole fight: what the Gorilla's hits add up to is exactly
      // what the support accumulator carries on its side and what the other side took. The
      // fixture has no drone, so nothing else lands in the support terms.
      const one = run(pair, engine, { gorillaCast: true, gorillaRatios: map }, 1)
      const dealt = sum(castEvents(one).flatMap(e => e.hits), h => h.damage)
      closeTo(dealt, one.damageSupport[side], key + ' Gorilla hits against damageSupport')
      assertShapeAndConservation(one, key + ' one run')
    }
  }
})

test('the attack input is the property the registration names, the crit inputs stay 0 / 1, and a record without the property deals nothing', () => {
  const map = registered()
  for (const pair of pairs) {
    for (const side of [pair.a, pair.b]) {
      const on = gorillaOf(side, { gorillaCast: true, gorillaRatios: map })
      if (!on) continue
      assert.equal(on.attack, GORILLA_ATTACK, 'the registered property, 52012, not 52014 and not 50015')
      assert.notEqual(on.attack, GORILLA_ATTACK_OTHER)
      assert.deepEqual([on.critRate, on.critMult], [0, 1], 'the record carries 50011 and 50012 and the seam reads neither')
      assert.deepEqual(on.skills.map(s => s.id), GORILLA_RIOT_CAST_IDS)
      // The same unit with the flag off, with the flag alone and with a registration alone.
      assert.equal(gorillaOf(side).attack, 0)
      assert.equal(gorillaOf(side, { gorillaCast: true }).attack, 0)
      assert.equal(gorillaOf(side, { gorillaRatios: map }).attack, 0)
    }
  }
  // A record that carries no 52012 entry at all (four of the 251 units in the corpus): the rows
  // are registered, so the Gorilla is a candidate, and it deals nothing because the gate reads
  // attack.
  const none = gorillaOf(pairWithoutAttack.b, { gorillaCast: true, gorillaRatios: map })
  assert.equal(none.attack, 0)
  assert.deepEqual(none.skills.map(s => s.id), GORILLA_RIOT_CAST_IDS)
  for (const engine of engines) {
    const r = run(pairWithoutAttack, engine, { gorillaCast: true, gorillaRatios: map })
    assert.equal(castEvents(r).length, 16)
    assert.deepEqual(castEvents(r).flatMap(e => e.hits), [])
    assert.deepEqual(r.damageSupport, [0, 0])
  }
})

test('a hand-written map still compiles nothing and hands out no attack', () => {
  const ratios = measuredGorillaRiotCastRatios()
  for (const pair of pairs) {
    for (const engine of engines) {
      for (const [label, map] of [
        ['the measured table written by hand', ratios],
        // A registration that went through JSON and came back is a plain map again: the brand is
        // a symbol, so nothing in a report can carry it.
        ['a registration round-tripped through JSON', JSON.parse(JSON.stringify(registered()))],
        ['no map at all', null],
        ['an empty map', {}],
      ]) {
        const r = run(pair, engine, { gorillaCast: true, gorillaRatios: map })
        assert.equal(sha256(JSON.stringify(r)), PRE[`${pair.name}/${engine}`], label + ' silently compiled')
        assert.equal(sha256(JSON.stringify(r.trace)), PRE_TRACE[`${pair.name}/${engine}`], label + ' trace moved')
        assert.equal(castEvents(r).length, 0, label + ' cast')
        assert.equal(gorillaRatioRegistrationReason(map), REASON.unvalidated, label)
        assert.equal(gorillaRatioRegistrationAttackEffect(map), null, label)
        for (const side of [pair.a, pair.b]) {
          const u = gorillaOf(side, { gorillaCast: true, gorillaRatios: map })
          assert.deepEqual(u && [u.attack, u.skills], u ? [0, []] : null, label + ' unit')
        }
      }
    }
  }
})

test('the registered ratio is the measured table, and a dictionary median never replaces it', () => {
  const map = registered()
  for (const side of [pairs[0].b, pairs[1].a]) {
    const rows = gorillaOf(side, { gorillaCast: true, gorillaRatios: map }).skills
    assert.deepEqual(rows.map(r => r.ratio), GORILLA_RIOT_CAST_IDS.map(id => GORILLA_RIOT_CAST_RATIOS[id]))
    assert.deepEqual(rows.map(r => [r.at, r.every]), GORILLA_RIOT_CAST_IDS.map(() => [1500, 1500]))
  }
  // The dictionary still fits no ratio for these rows, and a median fitted onto them in-process
  // changes nothing: the seam reads the registration, never the table. This is the arm that gives
  // a dictionary-median fallback something to fall back on.
  for (const id of GORILLA_RIOT_CAST_IDS) assert.equal(skillModel[String(id)].damageOverAttack.median, null, String(id))
  const saved = GORILLA_RIOT_CAST_IDS.map(id => skillModel[String(id)].damageOverAttack)
  try {
    for (const id of GORILLA_RIOT_CAST_IDS) skillModel[String(id)].damageOverAttack = { n: 10, median: 2 }
    const rows = gorillaOf(pairs[0].b, { gorillaCast: true, gorillaRatios: map }).skills
    assert.deepEqual(rows.map(r => r.ratio), GORILLA_RIOT_CAST_IDS.map(id => GORILLA_RIOT_CAST_RATIOS[id]), 'the dict median replaced a registered ratio')
    for (const pair of pairs) {
      for (const engine of engines) {
        const r = run(pair, engine, { gorillaCast: true })
        assert.equal(sha256(JSON.stringify(r)), PRE[`${pair.name}/${engine}`], 'a fitted median compiled without a registration')
        assert.equal(castEvents(r).length, 0)
      }
      for (const side of [pair.a, pair.b]) assert.deepEqual(gorillaOf(side, { gorillaCast: true })?.skills ?? [], [])
    }
    // A caller that writes a different number onto a registration it holds still gets its own
    // number, and a zeroed one drops the row rather than falling back on the fitted median.
    const tampered = registered()
    tampered[800005] = 0
    assert.deepEqual(gorillaOf(pairs[0].b, { gorillaCast: true, gorillaRatios: tampered }).skills.map(r => r.id), [800003, 800004, 800006])
    tampered[800005] = 7
    assert.deepEqual(gorillaOf(pairs[0].b, { gorillaCast: true, gorillaRatios: tampered }).skills.map(r => [r.id, r.ratio]),
      [[800003, GORILLA_RIOT_CAST_RATIOS[800003]], [800004, GORILLA_RIOT_CAST_RATIOS[800004]], [800005, 7], [800006, GORILLA_RIOT_CAST_RATIOS[800006]]])
  } finally {
    GORILLA_RIOT_CAST_IDS.forEach((id, k) => { skillModel[String(id)].damageOverAttack = saved[k] })
  }
  for (const id of GORILLA_RIOT_CAST_IDS) assert.equal(skillModel[String(id)].damageOverAttack.median, null, String(id))
})

test('the projection supplies the measured ratios and the attack property, and refuses a moved table by name', () => {
  // The table this step registers: four positive finite ratios, each with the sample behind it.
  assert.deepEqual(Object.keys(GORILLA_RIOT_CAST_RATIOS).map(Number), GORILLA_RIOT_CAST_IDS)
  for (const id of GORILLA_RIOT_CAST_IDS) {
    const ratio = GORILLA_RIOT_CAST_RATIOS[id]
    assert.ok(Number.isFinite(ratio) && ratio > 0, String(id) + ' ratio')
    const sample = GORILLA_RIOT_CAST_RATIO_SAMPLES[id]
    assert.ok(Number.isInteger(sample.units) && sample.units > 0 && Number.isInteger(sample.hits) && sample.hits >= sample.units, String(id) + ' sample')
  }
  assert.deepEqual(measuredGorillaRiotCastRatios(), GORILLA_RIOT_CAST_RATIOS)
  assert.equal(GORILLA_RIOT_CAST_ATTACK_EFFECT, 52012)
  assert.equal(effects[GORILLA_RIOT_CAST_ATTACK_EFFECT].name, GORILLA_RIOT_CAST_ATTACK_EFFECT_NAME)
  const p = projectGorillaRiotCastRatios(measuredGorillaRiotCastRatios())
  assert.equal(p.reason, null)
  assert.deepEqual(plain(p.ratios), GORILLA_RIOT_CAST_RATIOS)
  assert.deepEqual(gorillaRatioRegistrationIds(p.ratios), GORILLA_RIOT_CAST_IDS)
  assert.equal(gorillaRatioRegistrationAttackEffect(p.ratios), GORILLA_RIOT_CAST_ATTACK_EFFECT)
  assert.equal(gorillaRatioRegistrationReason(p.ratios), null)
  assert.deepEqual(JSON.parse(JSON.stringify(p.ratios)), GORILLA_RIOT_CAST_RATIOS, 'the brand and the attack property stay out of a report')
  const again = projectGorillaRiotCastRatios(p.ratios)
  assert.equal(again.reason, null, 'a registration re-projects')
  assert.equal(gorillaRatioRegistrationAttackEffect(again.ratios), GORILLA_RIOT_CAST_ATTACK_EFFECT)
  // The whole map is refused for a missing id, a non-positive ratio, an id outside the four, a
  // moved learned row and a renamed attack property - and a refused projection hands back nothing
  // the engine could compile.
  const ratios = measuredGorillaRiotCastRatios()
  const refused = [
    [REASON.ratioMissing, projectGorillaRiotCastRatios({ 800003: 1, 800004: 1 })],
    [REASON.ratioInvalid, projectGorillaRiotCastRatios({ ...ratios, 800006: 0 })],
    [REASON.unregistered, projectGorillaRiotCastRatios({ ...ratios, 800023: 1 })],
  ]
  for (const [reason, q] of refused) {
    assert.ok(String(q.reason).startsWith(reason + ':'), reason + ' -> ' + q.reason)
    assert.equal(q.ratios, null)
  }
  const row = skillModel['800005']
  const casts = row.casts
  const name = effects[GORILLA_RIOT_CAST_ATTACK_EFFECT].name
  try {
    row.casts = casts + 1
    const q = projectGorillaRiotCastRatios(ratios)
    assert.equal(q.reason, REASON.casts + ':800005')
    assert.equal(q.ratios, null)
  } finally {
    row.casts = casts
  }
  try {
    effects[GORILLA_RIOT_CAST_ATTACK_EFFECT].name = 'Overlord Attack'
    assert.equal(gorillaRiotCastAttackEffectReason(), REASON.attackEffect + ':52012')
    const q = projectGorillaRiotCastRatios(ratios)
    assert.equal(q.reason, REASON.attackEffect + ':52012')
    assert.equal(q.ratios, null)
    for (const pair of pairs) {
      for (const engine of engines) {
        const r = run(pair, engine, { gorillaCast: true, gorillaRatios: q.ratios })
        assert.equal(sha256(JSON.stringify(r)), PRE[`${pair.name}/${engine}`], 'compiled behind a renamed attack property')
      }
    }
  } finally {
    effects[GORILLA_RIOT_CAST_ATTACK_EFFECT].name = name
  }
  assert.equal(gorillaRiotCastDriftReason(), null)
  assert.equal(gorillaRiotCastAttackEffectReason(), null)
})
