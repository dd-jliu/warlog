// Pins for the chip receipt, the chip id enumeration and the drone first-damage gate.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { builtinModel4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { chipSkillsOf, isChipSkillId, CHIP_BRANCH_DIGIT } from '../src/chip-skills.js'
import { chipReceipt } from '../src/sim-chip-receipt.js'
import { droneUnitOf } from '../src/drone-unit.js'

const clone = o => structuredClone(o)
const droneSkills = [{ skillId: 700105, skillLv: 34 }]
const chips = [1502, 2502, 3502, 4502].map(cfgId => ({ cfgId, lv: 357, star: 6 }))
const side = (carried = droneSkills, worn = chips) => ({
  heroes: Array.from({ length: 5 }, (_, i) => ({ id: 50006 + i, hp: 1e7, soldiers: 100, gear: [], skills: [] })),
  droneUnit: { id: 1000, level: 175, skills: carried, attack: 120000, chips: worn.slice() },
  chips: worn.slice()
})
const opts = { taken: true, support: true }
// The whole result, so a change to any field of any arm shows up as a different digest.
const digest = r => createHash('sha256').update(JSON.stringify(r)).digest('hex')

test('the chip id shape is the carried id, with no star derivation', () => {
  assert.equal(isChipSkillId(714046), true)
  assert.equal(isChipSkillId(714050), true)
  assert.equal(isChipSkillId(700105), false, "the drone's own kit skill is not a chip")
  assert.equal(isChipSkillId(715046), false)
  assert.deepEqual(CHIP_BRANCH_DIGIT, { 1: 6, 2: 4, 3: 2 })
})

test('chipSkillsOf registers the ids the drone carries and classifies the branch', () => {
  const got = chipSkillsOf(side([{ skillId: 714046 }, { skillId: 724046 }, { skillId: 734046 },
    { skillId: 744046 }, { skillId: 700105 }, { skillId: 700107 }]).droneUnit, chips)
  assert.deepEqual(got.skillIds, [714046, 724046, 734046, 744046])
  assert.deepEqual(got.cfgIds, [1502, 2502, 3502, 4502])
  assert.equal(got.branch, 2)
  assert.equal(got.verified, true)
  assert.equal(got.branchOnly, false)
  assert.deepEqual(got.stars, [6, 6, 6, 6])
  assert.deepEqual(got.lv, [357, 357, 357, 357])
  assert.deepEqual(got.orphans, [], 'one worn chip per family accounts for every carried id')
})

test('a star of ten or more is branch-only, and so is a mixed branch list', () => {
  const high = chipSkillsOf(side([{ skillId: 714050 }, { skillId: 724050 }]).droneUnit,
    [1502, 2502, 3502, 4502].map(cfgId => ({ cfgId, lv: 357, star: 10 })))
  assert.equal(high.branchOnly, true, 'a star of ten moves into the branch digit')
  assert.equal(high.verified, false)
  const mixed = chipSkillsOf(side([{ skillId: 714046 }, { skillId: 724046 }]).droneUnit,
    [{ cfgId: 1502, lv: 357, star: 6 }, { cfgId: 2501, lv: 357, star: 6 }])
  assert.equal(mixed.branch, null)
  assert.equal(mixed.verified, false)
  const off = chipSkillsOf(side([{ skillId: 714063 }]).droneUnit, chips)
  assert.equal(off.verified, false, 'a 6 in the branch digit is the Tank branch, not the Aircraft one the chips show')
  assert.deepEqual(off.orphans, [714063], 'no worn chip shows a 6 with a 0 behind it, so the id is an orphan')
  // The star-10 displacement is the one rule that binds these: cfgId 1502 is the Aircraft branch, so
  // a star of ten is the id with the branch digit one higher and a zero in the last place.
  const rolled = chipSkillsOf(side([{ skillId: 714050 }, { skillId: 724050 }]).droneUnit,
    [1502, 2502, 3502, 4502].map(cfgId => ({ cfgId, lv: 357, star: 10 })))
  assert.deepEqual(rolled.orphans, [], 'the rolled digit binds the star-10 ids')
  const bare = chipSkillsOf(side().droneUnit, [])
  assert.deepEqual(bare.skillIds, [])
  assert.equal(bare.verified, false)
  // The sample's one malformed worn row: cfgId 4501 with a level and no star field. The table's first
  // row of each group is a star of zero, and that reading is what binds this id.
  const noStar = chipSkillsOf(side([{ skillId: 734060 }]).droneUnit, [{ cfgId: 4501, lv: 590 }])
  assert.deepEqual(noStar.stars, [null], 'the worn list still shows the row as it arrived')
  assert.deepEqual(noStar.orphans, [], 'a worn row with no star is a star of zero, which is what 734060 shows')
})

test('the worn chips travel with the projected drone unit', () => {
  const unit = { heroId: 700001, level: 175, skills: [{ skillId: 700105, skillLv: 6 }], skillChipInfos: chips.slice(0, 1) }
  assert.deepEqual(droneUnitOf(unit).chips, chips.slice(0, 1))
  assert.deepEqual(droneUnitOf({ heroId: 1, level: 1, skills: [] }).chips, [])
})

test('the receipt is off unless the opt is exactly true, and counts the engine cast list', () => {
  const a = side([{ skillId: 714046 }, { skillId: 700105 }], chips.slice(0, 1))
  const b = side([{ skillId: 724025 }], [{ cfgId: 2503, lv: 350, star: 5 }])
  for (const off of [undefined, false, 1, 'true', 0]) assert.equal(chipReceipt([a, b], off), null, 'strict === true')
  const got = chipReceipt([a, b], true, [[700105], []])
  assert.deepEqual([got[0].carried, got[0].kept, got[0].dropped, got[0].withDamage], [1, 0, 1, 0])
  assert.equal(got[1].branch, 3)
  assert.deepEqual(got[0].cfgIds, [1502])
  assert.equal(got[1].verified, true)
  assert.deepEqual(got[0].orphans, [], 'the worn 1502 at star 6 accounts for 714046')
  assert.deepEqual(got[1].orphans, [], 'the worn 2503 at star 5 accounts for 724025')
  assert.equal(Object.hasOwn(got[0], 'familyAgreement'), false, 'the family ratio is out of the receipt')
  const stray = chipReceipt([side([{ skillId: 714063 }], chips.slice(0, 1)), b], true)[0]
  assert.deepEqual(stray.orphans, [714063], 'a worn 1502 shows the Aircraft digit, so the Tank id is unaccounted for')
})

for (const engineVersion of ['v4', 'v4.1']) {
  const run = (x, y, extra = {}, model = {}) =>
    simulate4WithEngine(x, y, { ...builtinModel4, cap: 30, seed: 1397, ...model }, 40, { ...opts, engineVersion, ...extra })
  test(engineVersion + ': the chip receipt and the 9000 gate change no fight output', () => {
    const a = side([...droneSkills, { skillId: 714046 }, { skillId: 744024 }])
    const b = side([...droneSkills, { skillId: 724025 }])
    const plain = run(a, b)
    assert.ok(plain.damageSupport.some(v => v > 0), 'the pair has to fight with drone damage')
    assert.equal(Object.hasOwn(plain, 'chipNote'), false)
    for (const extra of [{ chipInputNote: true }, { droneFirstDamageGate: 9000 }, { chipInputNote: true, droneFirstDamageGate: 9000 }]) {
      const { chipNote, ...same } = run(a, b, extra)
      assert.deepEqual(same, plain, 'display collection and the log gate must not move a fight')
    }
    const note = run(a, b, { chipInputNote: true }).chipNote
    assert.equal(note.length, 2)
    assert.equal(note[0].carried, 2)
    // WL-CHIP-DAMAGE-FLIP (item 78): with the default on, the one pool chip the dictionary filled
    // (744024, n=4) now books a ratio; 714046 stays unfilled, so the count is one, not two. The old
    // zero reading is still owed to the explicit off arm, and it is pinned there.
    assert.equal(note[0].withDamage, 1, 'the flipped default books the one filled chip of the pool')
    const offNote = run(a, b, { chipInputNote: true, chipDamage: false }).chipNote
    assert.equal(offNote[0].withDamage, 0, 'the explicit off arm gives the pool chips no damage ratio')
    assert.equal(note[1].branch, 2)
  })
  test(engineVersion + ': nine truthy chip inputs that are not true leave no receipt and no change', () => {
    const a = side([...droneSkills, { skillId: 714046 }, { skillId: 744024 }])
    const b = side([...droneSkills, { skillId: 724025 }])
    const plain = run(a, b)
    const off = digest(plain)
    for (const chipInputNote of [1, 2, 'true', '1', '0', [], [1], {}, () => true]) {
      const out = run(a, b, { chipInputNote })
      assert.equal(Object.hasOwn(out, 'chipNote'), false, 'the switch is === true, not truthy: ' + String(chipInputNote))
      assert.equal(digest(out), off, 'an arm that takes no receipt has to fight identically: ' + String(chipInputNote))
    }
    assert.equal(digest(run(a, b, { chipInputNote: undefined })), off)
    assert.equal(digest(run(a, b, { chipInputNote: null })), off)
    assert.equal(digest(run(a, b, { chipInputNote: false })), off)
    assert.equal(digest(run(a, b, { chipInputNote: 0 })), off)
    assert.equal(Object.hasOwn(run(a, b, { chipInputNote: true }), 'chipNote'), true,
      'and the one value that is exactly true is the arm that does report')
  })
  test(engineVersion + ': the gate takes only a count of milliseconds, and a numeric string reads as one', () => {
    const early = side([...droneSkills, { skillId: 700107, skillLv: 34 }]), b = side()
    const off = digest(run(early, b))
    const on = digest(run(early, b, { droneFirstDamageGate: 9000 }))
    assert.notEqual(on, off, 'the arm has to move the digest before the coercions mean anything')
    assert.equal(digest(run(early, b, { droneFirstDamageGate: '9000' })), on, 'a numeric string is the same gate as the number')
    assert.equal(digest(run(early, b, { droneFirstDamageGate: ' 9000 ' })), on, 'surrounding spaces do not change the reading')
    for (const notGate of [undefined, null, false, 0, -1, NaN, Infinity, [9000], { ms: 9000 }, '9x00', true, () => 9000]) {
      assert.equal(digest(run(early, b, { droneFirstDamageGate: notGate })), off,
        'only a finite positive number, or a string that reads as one, arms the gate: ' + String(notGate))
    }
  })
  test(engineVersion + ': the gate is the wire that holds a drone hit back', () => {
    const a = side([...droneSkills, { skillId: 714046 }]), b = side()
    assert.ok(run(a, b, { droneFirstDamageGate: 120000 }).damageSupport.every(v => v === 0),
      'past the opening tick the drone deals nothing, which is what a chip channel needs held back')
    assert.ok(run(a, b, { droneFirstDamageGate: 9000 }).damageSupport[0] > 0)
    assert.ok(run(a, b, {}, { drone: 0 }).damageSupport.every(v => v === 0))
    // The one drone skill the pool shows cast once, at 7000 ms, with a damage ratio, is the only
    // pre-9000 damaging opening the pool has. A drone that opens on 700105 alone is byte-identical
    // under the gate, so the gate cannot move the fights the log already shows as long.
    const early = side([...droneSkills, { skillId: 700107, skillLv: 34 }])
    const bare = side([...droneSkills])
    const off = run(early, b).damageSupport[0]
    const on = run(early, b, { droneFirstDamageGate: 9000 }).damageSupport[0]
    const inert = run(bare, b, { droneFirstDamageGate: 9000 }).damageSupport[0]
    assert.equal(inert, run(bare, b).damageSupport[0], 'a first damaging tick at exactly 9000 is not held back')
    assert.ok(off > inert * 2, 'the 7000 ms opening more than doubles the channel')
    assert.ok(on - inert < (off - on) / 20, 'what the gate takes back is the 7000 ms opening, the rest is rng stream')
  })
}
