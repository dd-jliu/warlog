// The deployment receipt is a persisted artifact, so the drone caliber it stores has to be pinned
// rather than inherited: this side's 50082 and 50099 are deliberately far apart (70000 / 90000) so
// the two calibers cannot be confused, and every assertion below names the 50082 one. `src/gorilla-deployment.js`
// passes the locked option on the read side and on the write side precisely so that moving
// DRONE_FINAL_ATTACK_DEFAULT leaves an already-captured key meaning what it always meant.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gorillaOpening as bytesOf, s, m } from '../scripts/fixtures/gorilla-opening.mjs'
import { read, gorillaEntryOf } from '../src/read.js'
import { deploymentMatches } from '../src/gorilla-deployment.js'
import { toPlayer } from '../src/players.js'
import { droneUnitOf, DRONE_FINAL_ATTACK_DEFAULT } from '../src/drone-unit.js'
import { browserGorillaEntryReport } from '../src/sim41-gorilla-entry.js'
import { builtinModel4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'

const BASE_ATTACK = 70000, FINAL_ATTACK = 90000
const floatField = (k, value) => { const b = Buffer.alloc(5); b[0] = k * 8 + 5; b.writeFloatLE(value, 1); return b }
const apartDrone = m(8, ...Object.values({ id: s(1, 1000), lv: s(2, 100), idx: s(3, 11), type: s(16, 2),
  carry: m(5, s(1, 700105), s(2, 34), s(3, 1)),
  atk: m(6, s(1, 50082), floatField(2, BASE_ATTACK)), fin: m(6, s(1, 50099), floatField(2, FINAL_ATTACK)) }))
const fixture = () => {
  const bytes = bytesOf({ extraUnits: [apartDrone] })
  return { bytes, plain: read(bytes), source: read(bytes, { deploymentWire: true }) }
}
// The projected drone sits last in the side fingerprint, as [id, level, attack, skills].
const attackIn = key => JSON.parse(key).at(-1)[0][2]
const withAttack = (key, value) => { const rows = JSON.parse(key); rows.at(-1)[0][2] = value; return JSON.stringify(rows) }

// Transcribed from the locked capture of the fixture above. `SOURCE_TAIL` is the part of the source
// key that never depends on the caliber: the drone's own wire row (carrying 50082 and 50099 side by
// side), the six opening rows, the hero rows and the side total.
const KEY_50082 = "[[\"s0\",null,null,null,null,null,[],{\"card\":0},null,null,null,100,null,null,[],null,550,1250],[[[50009,null,null,3000,0,null],[],[],[],null,100],[[50006,null,null,3000,0,null],[],[],[],null,100],[[50007,null,null,3000,0,null],[],[],[],null,100],[[50013,null,null,3000,0,null],[],[],[],null,100],[[50018,null,null,3000,0,null],[],[],[],null,100]],[1000000,3000,4000,null,null,null,null,[],[]],[],[[1000,100,70000,[{\"skillId\":700105,\"skillLv\":34,\"slot\":1}]],[[],[]]]]"
const SOURCE_TAIL = '[[11,2,0,1000,100,[{"skillId":700105,"skillLv":34,"slot":1}],[],[{"effectId":50082,"value":70000},{"effectId":50099,"value":90000}],[]],[[1,1,50009,0,3000,160,[[3014,100]]],[2,1,50006,0,3000,160,[[3014,100]]],[3,1,50007,0,3000,160,[[3014,100]]],[4,1,50013,0,3000,160,[[3014,100]]],[5,1,50018,0,3000,160,[[3014,100]]],[13,4,1000000,0,3000,350,[[3014,50]]]],[[1,[[3014,100]]],[2,[[3014,100]]],[3,[[3014,100]]],[4,[[3014,100]]],[5,[[3014,100]]]],[[3014,550]]]'
const storedRecord = key => ({ entry: 50, capacity: 350, id: '1234567890123456789', mode: 8, side: 0,
  key, sourceKey: JSON.stringify([key, ...JSON.parse(SOURCE_TAIL)]) })

test('the fixture separates the two calibers before anything is pinned', () => {
  assert.equal(DRONE_FINAL_ATTACK_DEFAULT, false, 'the switch ships off; the deployment caliber below is the off one')
  assert.equal(attackIn(KEY_50082), BASE_ATTACK, 'the pinned record carries the pre-bonus 50082 projection')
  const { plain, source } = fixture()
  assert.equal(droneUnitOf(source.units.find(u => u.index === 11)).attack, BASE_ATTACK)
  assert.equal(droneUnitOf(source.units.find(u => u.index === 11), { droneFinalAttack: true }).attack, FINAL_ATTACK)
  assert.equal(toPlayer(plain, 0).droneUnit.attack, BASE_ATTACK)
})

test('the read side keeps an off-caliber record readable, and the write side agrees with it', () => {
  const { plain, bytes, source } = fixture()
  const off = toPlayer(plain, 0)
  // A record captured at the locked caliber is still readable while the default stays off, on the
  // literal persisted form and on the live capture alike.
  assert.equal(deploymentMatches(off, source, [storedRecord(KEY_50082), null]), 50)
  assert.equal(gorillaEntryOf(off, source), 50)
  assert.ok(browserGorillaEntryReport(off, plain, bytes))
})

test('the projection caliber inside a stored key is load-bearing, so a drifted pin is rejected', () => {
  const { plain, source } = fixture()
  const off = toPlayer(plain, 0)
  // Same side, same bytes, same counts: only the caliber embedded in the stored key moved.
  const armedRecord = storedRecord(withAttack(KEY_50082, FINAL_ATTACK))
  assert.equal(attackIn(JSON.parse(armedRecord.sourceKey)[0]), FINAL_ATTACK)
  assert.equal(deploymentMatches(off, source, [armedRecord, null]), null)
  // And the untouched off record still pairs the same side, so the rejection is the caliber alone.
  assert.equal(deploymentMatches(off, source, [storedRecord(KEY_50082), null]), 50)
})

test('arming the projection moves the drone value and closes the receipt instead of mis-pairing it', () => {
  const { plain, bytes, source } = fixture()
  const armed = toPlayer(plain, 0, { droneFinalAttack: true })
  assert.equal(armed.droneUnit.attack, FINAL_ATTACK)
  assert.equal(gorillaEntryOf(armed, source), null)
  assert.equal(browserGorillaEntryReport(armed, plain, bytes), null)
  assert.equal(deploymentMatches(armed, source, [storedRecord(KEY_50082), null]), null)
  // Fails loud as a closed receipt, never as a silent fallback to an uncertified line-up: the run
  // with the proof is byte-identical to the run without it.
  const opponent = toPlayer(plain, 1), fields = { troops: true, trace: true, taken: true, support: true }
  const model = { ...builtinModel4, cap: 1, seed: 945 }
  assert.deepEqual(simulate4WithEngine(armed, opponent, structuredClone(model), 8,
    { ...fields, engineVersion: 'v4.1', gorillaEntryReports: [source, null] }),
    simulate4WithEngine(armed, opponent, structuredClone(model), 8, { ...fields, engineVersion: 'v4.1' }))
  assert.deepEqual(simulate4WithEngine(toPlayer(plain, 0), opponent, structuredClone(model), 8,
    { ...fields, engineVersion: 'v4.1', gorillaEntryReports: [source, null] }).troopsStart[0], 550)
})

test('the off answer lives in exactly one constant, read the same way at every seam', () => {
  const seam = file => readFileSync(new URL('../src/' + file, import.meta.url), 'utf8')
  const unit = seam('drone-unit.js'), players = seam('players.js')
  // One declaration, and both projection reads resolve through it.
  assert.equal(unit.match(/^export const DRONE_FINAL_ATTACK_DEFAULT = false$/gm)?.length, 1)
  for (const [file, text] of [['drone-unit.js', unit], ['players.js', players]]) {
    assert.equal(text.split('opts?.droneFinalAttack').length - 1, 1, file + ' states the switch once')
    assert.equal(text.split('?? DRONE_FINAL_ATTACK_DEFAULT').length - 1, 1, file + ' reads the one default once')
  }
  // No seam invents an empty option object on the way down, so the one default is always reached.
  assert.equal(seam('gorilla-deployment.js').split('DEPLOYMENT_DRONE_OPTS').length - 1, 3,
    'the deployment seam declares its lock once and passes it on both sides')
})

test('an explicit false still means off now that an absent option falls through to the default', () => {
  const { source } = fixture()
  const unit = source.units.find(u => u.index === 11)
  assert.equal(droneUnitOf(unit, { droneFinalAttack: false }).attack, BASE_ATTACK)
  assert.equal(droneUnitOf(unit, {}).attack, BASE_ATTACK)
  assert.equal(droneUnitOf(unit, undefined).attack, BASE_ATTACK)
  assert.equal(droneUnitOf(unit).attack, BASE_ATTACK)
  // The deployment lock is an explicit false, so it holds whichever way the default sits.
  assert.equal(droneUnitOf(unit, { droneFinalAttack: false }).attack, attackIn(KEY_50082))
})
