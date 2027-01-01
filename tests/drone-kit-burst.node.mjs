// WL-KIT-CADENCE: the drone's own kit channel repeats on a 9000 ms cycle and the report shows three
// damage actions land inside each one. Every assertion here is a positive one: it names the moment
// each action goes off, rather than the absence of a change. The corpus evidence behind the offsets
// is 734 of 734 complete cycles carrying exactly three actions at cycleStart + [0, +2000, +2000]
// with cycleStart = 7000 + n*9000, measured by /tmp/wl-cadence/measure-cadence.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DRONE_KIT_BURST_DEFAULT, DRONE_KIT_BURST_OFFSETS, isDroneKitSkillId } from '../src/drone-kit-burst.js'
import { loadoutOf } from '../src/sim4.js'

// The drone's own kit skill next to a chip it wears, so a claim about the kit family can name the
// family it leaves alone in the same breath.
const DRONE = { id: 1000, skills: [{ skillId: 700105, skillLv: 1 }, { skillId: 724025, skillLv: 3 }] }
const kitRows = rows => rows.filter(r => isDroneKitSkillId(r.id))
const chipRows = rows => rows.filter(r => !isDroneKitSkillId(r.id))

test('droneKitBurst ships off, owned by one line, with no second source of the answer', () => {
  assert.equal(DRONE_KIT_BURST_DEFAULT, false, 'the kit cadence switch ships off, so nothing published moves')
  const owner = readFileSync(new URL('../src/drone-kit-burst.js', import.meta.url), 'utf8')
  assert.equal(owner.match(/^export const DRONE_KIT_BURST_DEFAULT = false$/gm)?.length, 1,
    'exactly one line owns the default')
  const readSite = readFileSync(new URL('../src/sim4.js', import.meta.url), 'utf8')
  assert.equal(readSite.split('?? DRONE_KIT_BURST_DEFAULT').length - 1, 1, 'src/sim4.js reads the one default once')
  // The item 56 lesson: an env-derived duplicate would let a script answer for the engine.
  assert.equal(readSite.includes('env.WARLOG_DRONE_KIT_BURST'), false, 'the engine does not derive the switch from an env var')
  const script = readFileSync(new URL('../scripts/drone-settlement-reconcile.mjs', import.meta.url), 'utf8')
  assert.equal(script.includes('WARLOG_DRONE_KIT_BURST'), false, 'the reconcile harness inherits the default rather than deriving its own')
})

test('the kit burst shape is the measured one, and it reaches the kit family only', () => {
  assert.deepEqual(DRONE_KIT_BURST_OFFSETS, [-2000, 0, 0],
    'the three actions sit 2000 ms before the engine event and twice on it')
  for (const id of [700105, 700106, 700107]) assert.equal(isDroneKitSkillId(id), true, id + ' is the drone kit family')
  for (const id of [714026, 724025, 734025, 744026]) assert.equal(isDroneKitSkillId(id), false, id + ' is a worn chip, not the kit')
})

test('off leaves the kit row exactly where it is; on lays the measured cycle over it', () => {
  const off = loadoutOf(DRONE)
  const on = loadoutOf(DRONE, { droneKitBurst: true })
  assert.deepEqual(kitRows(off).map(r => r.at), [9000], 'off replays one kit action per cycle, at the cycle the engine already keeps')
  assert.deepEqual(kitRows(on).map(r => r.at).sort((x, y) => x - y), [7000, 9000, 9000],
    'on replays the report grid: 7000, then the two actions on the 9000 tick')
  assert.deepEqual(kitRows(on).map(r => r.every), [9000, 9000, 9000], 'each action repeats on the declared cycle')
  // One action is one cast, so the ratio is the same row three times: the burst is a count, not a coefficient.
  assert.deepEqual(new Set(kitRows(on).map(r => r.ratio)), new Set([kitRows(off)[0].ratio]),
    'every burst action carries the same ratio as the single off-arm action')
  // The chip family is untouched in both arms, same rows and same moments.
  assert.deepEqual(chipRows(off).map(r => [r.id, r.at, r.every]), chipRows(on).map(r => [r.id, r.at, r.every]),
    'the worn chips are laid out identically in both arms')
  assert.equal(chipRows(off).length, 1, 'the fixture carries exactly one chip row')
})

test('the switch is independent of droneFinalAttack in both directions', () => {
  const withBurst = loadoutOf(DRONE, { droneKitBurst: true }).filter(r => isDroneKitSkillId(r.id))
  const withFinal = loadoutOf(DRONE, { droneKitBurst: true, droneFinalAttack: true }).filter(r => isDroneKitSkillId(r.id))
  const withNeither = loadoutOf(DRONE, { droneFinalAttack: true }).filter(r => isDroneKitSkillId(r.id))
  assert.equal(withBurst.length, 3, 'the burst stands on its own')
  assert.equal(withFinal.length, 3, 'droneFinalAttack does not cancel the burst')
  assert.equal(withNeither.length, 1, 'droneFinalAttack alone does not imply the burst')
})
