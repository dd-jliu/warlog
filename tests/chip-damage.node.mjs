// WL-CHIP-DAMAGE (item 74): the chip damage switch ships off, owns its default in one line, and is
// the only thing that lets a chip entry's fitted ratio reach a fight. The dictionary behind it is
// filled by scripts/chip-damage-snapshot.mjs from the WL-CHIP-RATIO candidate table (sha256
// 0f056e7d9175663281a3350d2e51cc7182bcd74245bb0f4bfb40c19f81a6b52e, 83 lines / 5,287 bytes), and the
// numbers these assertions quote are that table's rows, not a fixture's invention.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { CHIP_DAMAGE_DEFAULT, CHIP_DAMAGE_EMPTY_SLOT, chipDamageOn, chipDamageExtrapolated, damageSlotOf } from '../src/chip-damage.js'
import { isChipSkillId } from '../src/chip-skills.js'
import { skillOf } from '../src/skillmodel.js'
import { loadoutOf, droppedOf, supportOf, simulate4, builtinModel4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { chipReceipt } from '../src/sim-chip-receipt.js'
import { simulationRulePresentation } from '../src/simulator-rule-notes.js'

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..')
// The dictionary as data, for the shape assertions: one assignment line holding one JSON object.
const skillModel = () => JSON.parse(readFileSync(resolve(ROOT, 'src/dict/skillmodel.js'), 'utf8')
  .split('\n').find(l => l.startsWith('export const skillModel = ')).slice(25))
const CSV_SHA = '0f056e7d9175663281a3350d2e51cc7182bcd74245bb0f4bfb40c19f81a6b52e'
// Two rows of the candidate table, read off the delivered CSV: 744045 has 48 samples and is a fit,
// 724021 has one and is not. Both are entries of the dictionary.
const FITTED = { id: 744045, n: 48, median: 1.4167 }
const THIN = { id: 724021, n: 1, median: 0.179 }
// 724050 is measured in the table but is not an entry of the dictionary, so with the switch on it
// can only reach a fight by borrowing a sibling's row. With it off, nothing reaches one.
const OUTSIDE = 724050
// 744062 is in the table (one sample) and in the dictionary, but has no fitted interval and no buff, so
// whether its cast reaches a fight at all is decided by the slot read in the filter, not by the ratio a
// row books. 724022 shows the other case: it is kept on its buff state in both arms, gate or no gate.
const ONESHOT = { id: 744062, n: 1, median: 0.1522 }
const BUFFKEPT = { id: 724022, n: 1, median: 0.0625 }
// The drone's own kit skill, which the fill is forbidden to touch.
const KIT = { id: 700105, median: 0.8771, n: 1669 }

const drone = (...skills) => ({ id: 1000, attack: 1e5, skills: skills.map(([skillId, skillLv]) => ({ skillId, skillLv })) })
const DRONE = drone([FITTED.id, 5], [THIN.id, 1], [KIT.id, 5])
const rowOf = (rows, id) => rows.find(r => r.id === id)
const side = (extra = {}) => ({
  heroes: Array.from({ length: 5 }, (_, i) => ({ id: 50006 + i, hp: 1e7, soldiers: 100, gear: [], skills: [] })),
  droneUnit: DRONE, chips: [], ...extra
})

test('the switch ships off, its default is owned by one line, and no reader derives it again', () => {
  assert.equal(CHIP_DAMAGE_DEFAULT, false, 'chip damage ships off, so nothing published moves')
  const owner = readFileSync(resolve(ROOT, 'src/chip-damage.js'), 'utf8')
  assert.equal(owner.match(/^export const CHIP_DAMAGE_DEFAULT = false$/gm)?.length, 1, 'exactly one line owns the default')
  // Item 67 scattered this answer across five scripts. One `??` in the whole of src/, and it is the
  // one inside the owner's own accessor, is what keeps it from happening twice.
  const sources = readdirSync(resolve(ROOT, 'src')).filter(f => f.endsWith('.js'))
  const reads = sources.filter(f => readFileSync(resolve(ROOT, 'src', f), 'utf8').includes('?? CHIP_DAMAGE_DEFAULT'))
  assert.deepEqual(reads, ['chip-damage.js'], 'only src/chip-damage.js states the default')
  // No environment variable anywhere in the engine or the harnesses: a caller that wants the arm on
  // says so in its own opts, which is the item 56 lesson written down.
  for (const dir of ['src', 'scripts']) {
    for (const f of readdirSync(resolve(ROOT, dir), { withFileTypes: true })) {
      if (!f.isFile() || !/\.(js|mjs)$/.test(f.name)) continue
      const text = readFileSync(resolve(ROOT, dir, f.name), 'utf8')
        assert.equal(text.includes('WARLOG_CHIP_DAMAGE'), false, dir + '/' + f.name + ' derives the switch from an env var')
    }
  }
  // Every consumer asks the owner, and the engine reaches it through the accessor only.
  for (const f of ['sim4.js', 'sim-chip-receipt.js']) {
    const text = readFileSync(resolve(ROOT, 'src', f), 'utf8')
    assert.equal(text.includes("from './chip-damage.js'"), true, f + ' does not import the joint')
    assert.equal(text.includes('CHIP_DAMAGE_DEFAULT'), false, f + ' restates the default instead of asking')
  }
  assert.equal(chipDamageOn(undefined), false)
  assert.equal(chipDamageOn({}), false)
  assert.equal(chipDamageOn({ chipDamage: false }), false, 'an explicit false has to mean no')
  assert.equal(chipDamageOn({ chipDamage: true }), true)
})

test('the dictionary holds the candidate table, with the thin rows marked as carry-overs', () => {
  const dict = readFileSync(resolve(ROOT, 'src/dict/skillmodel.js'), 'utf8')
  assert.equal(dict.includes('// CHIP DAMAGE (scripts/chip-damage-snapshot.mjs, measured 2027-01-01)'), true,
    'the header says where the chip slots came from')
  assert.equal(dict.includes(CSV_SHA), true, 'the header names the input table by its sha256')
  const chips = Object.keys(skillModel()).filter(isChipSkillId)
  assert.equal(chips.length, 133, 'the chip family is the 133 entries of the dictionary')
  assert.deepEqual(Object.keys(skillModel()).filter(k => /^7001\d{2}$/.test(k)), [700105, 700106, 700107].map(String))
  let filled = 0, marked = 0
  for (const id of chips) {
    const s = skillOf(Number(id)).damageOverAttack
    const empty = s.n === 0 && s.median === null && s.p25 === null && s.p75 === null
    if (empty) continue
    filled++
    // A filled slot is a median and a sample count, and nothing else: no quartiles were measured, so
    // none are claimed, and the extrapolated flag is never absent.
    assert.deepEqual(Object.keys(s), ['n', 'p25', 'median', 'p75', 'extrapolated'], id + ' slot carries more than it measured')
    assert.equal(s.p25, null, id + ' p25 was not measured')
    assert.equal(s.p75, null, id + ' p75 was not measured')
    assert.equal(Number.isInteger(s.n) && s.n > 0, true, id + ' n')
    assert.equal(Number.isFinite(s.median) && s.median > 0, true, id + ' median')
    assert.equal(s.extrapolated, s.n <= 4, id + ' is marked by its own sample count')
    if (s.extrapolated) marked++
  }
  assert.equal(filled, 64, 'the 64 measured ids that are entries of the dictionary are filled')
  assert.equal(marked, 23, 'the 14 ids with 2-4 samples and the 9 with one carry the marker')
  assert.deepEqual([skillOf(FITTED.id).damageOverAttack.n, skillOf(FITTED.id).damageOverAttack.median], [FITTED.n, FITTED.median])
  assert.deepEqual([skillOf(THIN.id).damageOverAttack.n, skillOf(THIN.id).damageOverAttack.median], [THIN.n, THIN.median])
  assert.equal(skillOf(THIN.id).damageOverAttack.extrapolated, true, 'one hit is never presented as a fit')
  // The kit family keeps the published values, in the published shape.
  const kit = skillOf(KIT.id).damageOverAttack
  assert.deepEqual([kit.n, kit.p25, kit.median, kit.p75], [KIT.n, 0.5858, KIT.median, 1.3863], 'the kit row is not a chip row')
  assert.equal(Object.hasOwn(kit, 'extrapolated'), false, 'the fill did not annotate the drone kit')
})

test('off leaves every chip slot exactly as an unfilled dictionary reads, on books the measured ratio', () => {
  for (const opts of [undefined, {}, { chipDamage: false }]) {
    const rows = loadoutOf(DRONE, opts)
    assert.equal(rowOf(rows, FITTED.id).ratio, 0, JSON.stringify(opts) + ': off pays a chip nothing')
    assert.equal(rowOf(rows, THIN.id).ratio, 0)
    assert.equal(rowOf(rows, KIT.id).ratio, KIT.median, 'the kit is not gated: it has always been read')
    assert.deepEqual(droppedOf(DRONE, opts), [], 'off keeps the cast list it had before the fill')
    assert.equal(loadoutOf(drone([OUTSIDE, 5]), opts).length, 0, 'an id the dictionary lacks stays dropped off')
    // The filter site (src/sim4.js:243) decides whether a no-interval cast is kept at all, so the gate
    // has to reach it: an unguarded read there leaves the cast list of the off arm changed by the fill.
    assert.equal(loadoutOf(drone([ONESHOT.id, 1]), opts).length, 0,
      JSON.stringify(opts) + ': a cast the reports never timed stays dropped while the switch is off')
  }
  const rows = loadoutOf(DRONE, { chipDamage: true })
  assert.equal(rowOf(rows, FITTED.id).ratio, FITTED.median, 'on pays the 48-sample median, not a scaled guess')
  assert.equal(rowOf(rows, THIN.id).ratio, THIN.median, 'on pays the one-sample median too, marked as it is')
  assert.equal(rowOf(rows, KIT.id).ratio, KIT.median, 'on leaves the kit alone in the other direction as well')
  // The skill level of these three ids has no entry in src/dict/skilllevels.js, so the level factor
  // is 1 and the booked ratio is the measured one. That is what makes the assertion above exact.
  assert.equal(loadoutOf(drone([OUTSIDE, 5]), { chipDamage: true })[0].ratio > 0, true,
    'on lets an id outside the dictionary borrow its group, which is a second carry-over')
  const one = loadoutOf(drone([ONESHOT.id, 1]), { chipDamage: true })
  assert.equal(one.length, 1, 'on keeps that cast, because the filter reads the gated slot as well')
  assert.equal(one[0].ratio, ONESHOT.median, 'and it books the table median for it, n=1 and all')
  // The buff-kept case: 724022 has one sample and a buff state, so the filter passes it on the buff in
  // both arms. The gate must not remove a cast the old dictionary kept, and must not pay it off.
  const buff = loadoutOf(drone([BUFFKEPT.id, 1]), undefined)
  assert.equal(buff.length, 1, 'off keeps the cast it kept before the fill')
  assert.equal(buff[0].ratio, 0, 'and pays it nothing, however the filter got there')
  assert.equal(loadoutOf(drone([BUFFKEPT.id, 1]), { chipDamage: true })[0].ratio, BUFFKEPT.median)
})

test('the gate covers the slot read, not only the ratio, so nothing else about a chip changes', () => {
  // 69 of the 133 entries carry no measurement: the switch cannot invent one, in either arm.
  const unmeasured = Object.keys(skillModel()).filter(k => isChipSkillId(k) && skillOf(Number(k)).damageOverAttack.n === 0)
  assert.equal(unmeasured.length, 133 - 64)
  for (const id of unmeasured.slice(0, 8)) {
    assert.equal(damageSlotOf(Number(id), skillOf(Number(id)).damageOverAttack, undefined), CHIP_DAMAGE_EMPTY_SLOT,
      id + ': the gated read hands back the shared empty slot, not a copy of a dictionary row')
    assert.deepEqual(damageSlotOf(Number(id), skillOf(Number(id)).damageOverAttack, { chipDamage: true }),
      { n: 0, p25: null, median: null, p75: null }, id + ': an entry the table never measured stays empty on')
  }
  // The accessor is the whole gate: a gated read hands back the pre-fill slot, byte for byte.
  assert.deepEqual(CHIP_DAMAGE_EMPTY_SLOT, { n: 0, p25: null, median: null, p75: null })
  assert.equal(damageSlotOf(KIT.id, skillOf(KIT.id).damageOverAttack, undefined).median, KIT.median,
    'a non-chip id is never blanked, whatever the switch says')
  assert.equal(damageSlotOf(FITTED.id, skillOf(FITTED.id).damageOverAttack, undefined).median, null)
  assert.equal(damageSlotOf(FITTED.id, skillOf(FITTED.id).damageOverAttack, { chipDamage: true }).median, FITTED.median)
  assert.equal(chipDamageExtrapolated(THIN.id, skillOf(THIN.id).damageOverAttack, { chipDamage: true }), true)
  assert.equal(chipDamageExtrapolated(THIN.id, skillOf(THIN.id).damageOverAttack, undefined), false)
  assert.equal(chipDamageExtrapolated(FITTED.id, skillOf(FITTED.id).damageOverAttack, { chipDamage: true }), false)
})

test('a chip cast reaches the result, and the receipt says how many of them did', () => {
  const model = { ...builtinModel4, cap: 120000, seed: 1397 }
  // A drone with chips and no kit skill: with the switch off its support total is exactly zero, so
  // any non-zero number on the same fixture with the switch on can only be chip damage. That is the
  // positive form of the claim, and it cannot be satisfied by a fight that merely changed shape.
  const chipOnly = drone([FITTED.id, 5], [THIN.id, 1])
  const off = simulate4({ ...side(), droneUnit: chipOnly }, { ...side(), droneUnit: chipOnly }, model, 40, { support: true })
  const on = simulate4({ ...side(), droneUnit: chipOnly }, { ...side(), droneUnit: chipOnly }, model, 40, { support: true, chipDamage: true })
  assert.deepEqual([off.damageSupport[0], off.damageSupport[1]], [0, 0], 'a chip-only drone supports nothing while the switch is off')
  assert.equal(Number.isFinite(on.damageSupport[0]) && on.damageSupport[0] > 0, true,
    `a chip cast has to reach the result: ${on.damageSupport[0]}`)
  assert.equal(Number.isFinite(on.damageSupport[1]) && on.damageSupport[1] > 0, true,
    `and so does the other side's: ${on.damageSupport[1]}`)
  // The kit-only drone is the control in the other direction: the switch cannot move a drone that
  // carries no chip, whatever else a run does.
  const kitOnly = drone([KIT.id, 5])
  const a = simulate4({ ...side(), droneUnit: kitOnly }, { ...side(), droneUnit: kitOnly }, model, 40, { support: true })
  const b = simulate4({ ...side(), droneUnit: kitOnly }, { ...side(), droneUnit: kitOnly }, model, 40, { support: true, chipDamage: true })
  assert.deepEqual(a.damageSupport, b.damageSupport, 'the switch pays a drone with no chips nothing')
  assert.equal(a.damageSupport[0] > 0, true, 'and the kit channel itself did not go silent')
  // The same through V4.1, which reaches the field through the one supportOf call in src/sim4.js.
  // Chip-only again: with a kit on the field, more damage per tick can end a fight sooner and *lower*
  // the support total, which is a real effect and not what this assertion is about.
  const c = simulate4WithEngine({ ...side(), droneUnit: chipOnly }, { ...side(), droneUnit: chipOnly }, model, 20, { support: true, engineVersion: 'v4.1' })
  const d = simulate4WithEngine({ ...side(), droneUnit: chipOnly }, { ...side(), droneUnit: chipOnly }, model, 20, { support: true, engineVersion: 'v4.1', chipDamage: true })
  assert.deepEqual([c.damageSupport[0], c.damageSupport[1]], [0, 0], 'v4.1 off books no chip damage')
  assert.equal(d.damageSupport[0] > 0, true, `v4.1 reads the gate too: ${d.damageSupport[0]}`)
  // Two of the three ids are chips: `700105` is the kit skill, so it is never counted as carried and
  // never counted as paying damage, in either arm.
  const note = chipReceipt([side(), side()], true, [[FITTED.id, THIN.id, KIT.id], [FITTED.id]], { chipDamage: true })
  assert.deepEqual([note[0].kept, note[0].withDamage, note[0].extrapolated], [2, 2, 1])
  assert.deepEqual([note[1].kept, note[1].withDamage, note[1].extrapolated], [1, 1, 0])
  const offNote = chipReceipt([side(), side()], true, [[FITTED.id, THIN.id, KIT.id], [FITTED.id]])
  assert.deepEqual([offNote[0].withDamage, offNote[0].extrapolated], [0, 0], 'the published arm books no chip damage')
  const droneRow = supportOf(side(), { chipDamage: true }).find(u => u.slot === 7)
  assert.deepEqual(droneRow.skills.map(r => r.ratio).sort((x, y) => x - y), [0.179, 0.8771, 1.4167],
    'the support row a fight books is the gated loadout, ratio for ratio')
  assert.deepEqual(supportOf(side()).find(u => u.slot === 7).skills.map(r => r.ratio).sort((x, y) => x - y), [0, 0, 0.8771])
})

// WL-CHIP-FLIP-PRECOND (item 76): the V4.1 core called chipReceipt with three arguments where the
// V4 core passes the fight's opts as a fourth, so the v4.1 engine booked the off-arm sentence on the
// on arm (receipt.json at 114dd29 reads v4.1:on withDamage 0 against v4:on 832). The call site now
// forwards opts, and this is the tooth for it: src/sim41-core.js is an uninstrumented import here, so
// only a fresh engine call can show the receipt changed with the switch. The off arm is asserted in
// its positive form too: the same fixture still books the chips as carried and kept, with zero
// damage, so a receipt that merely went empty would not pass either.
test('both engines forward the switch to their own receipt, so v4.1 on books chip damage', () => {
  const model = { ...builtinModel4, cap: 120000, seed: 1397 }
  const chipOnly = drone([FITTED.id, 5], [THIN.id, 1])
  const note = (engineVersion, chipDamage) => simulate4WithEngine(
    { ...side(), droneUnit: chipOnly }, { ...side(), droneUnit: chipOnly }, model, 5,
    { support: true, engineVersion, chipInputNote: true, ...(chipDamage === undefined ? {} : { chipDamage }) }).chipNote
  // The on arm, per engine: the two chips the fixture carries and keeps are the two it books.
  for (const engineVersion of ['v4', 'v4.1']) {
    const on = note(engineVersion, true)
    assert.equal(on.length, 2, engineVersion + ': a side of the receipt is missing')
    for (const j of [0, 1]) {
      assert.deepEqual([on[j].carried, on[j].kept], [2, 2], engineVersion + ': the switch does not change the cast list')
      assert.equal(on[j].withDamage, 2, engineVersion + ' on has to book both chip ratios in its own receipt')
      assert.equal(on[j].extrapolated, 1, engineVersion + ' on marks the one-sample row it booked')
    }
    const off = note(engineVersion, undefined)
    const explicitOff = note(engineVersion, false)
    for (const [label, arm] of [['off', off], ['explicit false', explicitOff]]) {
      for (const j of [0, 1]) {
        assert.equal(arm[j].withDamage, 0, engineVersion + ' ' + label + ' books no chip damage')
        assert.equal(arm[j].extrapolated, 0, engineVersion + ' ' + label + ' marks nothing as carried over')
        assert.deepEqual([arm[j].carried, arm[j].kept], [2, 2],
          engineVersion + ' ' + label + ' still reports the casts it keeps: the sentence is the off one, not an empty note')
      }
    }
  }
  // The two engines now answer the same question the same way, which is the whole point of forwarding.
  assert.deepEqual(note('v4.1', true), note('v4', true), 'v4.1 and v4 receipts read the switch identically')
  assert.deepEqual(note('v4.1', false), note('v4', false), 'and they read the published arm identically')
})

// The published bundle is the artifact a reader sees, and nothing in the repo gates that it was
// rebuilt from this source (docs name no byte count, and src/.build is gitignored). The copy below is
// asserted in it, so a stale artifact fails the gate instead of shipping the old sentence.
test('the built client bundle carries the booked chip sentence in all three languages', () => {
  const bundle = resolve(ROOT, 'src/.build/client.txt')
  if (!existsSync(bundle)) return
  const built = readFileSync(bundle, 'utf8')
    .replace(/\\u([0-9a-fA-F]{4})|\\x([0-9a-fA-F]{2})/g, (m, u, x) => String.fromCharCode(parseInt(u || x, 16)))
  // The stem of each locale's booked sentence, up to the count the note fills in.
  for (const [language, stem] of [['zh', '芯片技能伤害已按实测每击比率计入：'],
    ['en', 'Chip skill damage is counted at the measured per-hit ratio: '],
    ['de', 'Der Schaden von Chip-Fähigkeiten zählt mit dem gemessenen Verhältnis pro Treffer: ']]) {
    assert.equal(built.includes(stem), true, language + ': the bundle predates the copy in src/')
  }
  assert.equal(built.includes('This model leaves chip skill damage out.'), true,
    'the off-arm sentence is still in the bundle: the fill did not retire it')
})

test('the note names the booked chips in all three languages, and stays the old line when nothing is booked', () => {
  const on = simulationRulePresentation({ engineApplied: [], chipNote: [{ carried: 3, kept: 3, withDamage: 2, extrapolated: 1 }, { carried: 1, kept: 1, withDamage: 1, extrapolated: 0 }] }, 'zh')
  assert.deepEqual(on.rest.filter(l => /芯片/.test(l)),
    ['芯片技能伤害已按实测每击比率计入：3 枚在册，其中 1 枚样本不超过 4 次，是外推值。'])
  const en = simulationRulePresentation({ engineApplied: [], chipNote: [{ carried: 3, withDamage: 2, extrapolated: 1 }, { carried: 1, withDamage: 1, extrapolated: 0 }] }, 'en')
  assert.deepEqual(en.rest.filter(l => /chip/i.test(l)),
    ['Chip skill damage is counted at the measured per-hit ratio: 3 skills carry one, 1 of them on four hits or fewer, so they are carried over rather than fitted.'])
  const de = simulationRulePresentation({ engineApplied: [], chipNote: [{ carried: 3, withDamage: 2, extrapolated: 1 }, { carried: 1, withDamage: 1, extrapolated: 0 }] }, 'de')
  assert.deepEqual(de.rest.filter(l => /Chip/.test(l)),
    ['Der Schaden von Chip-Fähigkeiten zählt mit dem gemessenen Verhältnis pro Treffer: 3 Fähigkeiten tragen eines, davon 1 auf vier oder weniger Treffern (hochgerechnet, nicht gefittet).'])
  // The off arm keeps the published sentence, character for character: the fill did not retire it.
  for (const [language, line] of [['zh', '本模型未计入芯片技能伤害。'], ['en', 'This model leaves chip skill damage out.'],
    ['de', 'Dieses Modell rechnet den Schaden von Chip-Fähigkeiten nicht ein.']]) {
    const off = simulationRulePresentation({ engineApplied: [], chipNote: [{ carried: 3, kept: 3, withDamage: 0, extrapolated: 0 }, { carried: 1, kept: 1, withDamage: 0, extrapolated: 0 }] }, language)
    assert.deepEqual(off.rest.filter(l => /芯片|chip|Chip/.test(l)), [line], language)
    assert.equal(off.rest.some(l => /在册|carry one|tragen eines/.test(l)), false, language + ': the booked line leaked into the off arm')
  }
})
