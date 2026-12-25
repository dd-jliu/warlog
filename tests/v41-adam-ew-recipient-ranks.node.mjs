import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { builtinModel4, loadoutOf } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'

const ADAM = 50022
const BASE = 502215, MAX = 502255, SPIKE = 502225, TEAM = 502272
const SEED = 1397
const plan = [
  [502250,1],[502251,1],[502252,5],[502253,10],[502254,20],[502255,37]
]
const options = Object.freeze({ trace: true })
const model = Object.freeze({
  ...builtinModel4, buffs: 1, shields: 0, drone: 0, scale: 0, cap: 9.5
})

function editOnce(body, anchor, replacement) {
  assert.equal(body.split(anchor).length, 2, 'Detached observer no longer matches the engine')
  // Replacements may contain dollar syntax when built as source, not regexp tokens.
  return body.replace(anchor, () => replacement)
}
function moduleURL(name, transform) {
  const origin = new URL('../src/' + name, import.meta.url)
  const source = transform(readFileSync(origin, 'utf8'))
    .replace(/from '(\.\/[^']+)'/g, (_, relative) => "from '" + new URL(relative, origin).href + "'")
  return 'data:text/javascript;base64,' + Buffer.from(source).toString('base64')
}
const sink = `
            opts.observeAdamRecipient?.({skillId:sk.id,markerId:buff.id,casterSide:aj,casterSlot:me.slot,
              side,draw:n,seed,ordinal:k+1,slot:target.slot,id:target.id,regular:k<heroes[side],
              targetable:target.target!==false,written:carried[side][k].get(buff.id)?.until===at+buff.every})
`
const v4 = await import(moduleURL('sim4.js', body => {
  const anchor = '            carried[side][pool[i].k].set(buff.id, { until: at + buff.every, effects: buff.effects })'
  return editOnce(body, anchor, anchor + '\n            const { k } = pool[i], target = units[side][k]\n' + sink)
}))
const alpha = moduleURL('sim41-core.js', body => {
  const anchor = '            pool.splice(i, 1)\n          }\n        }\n      }\n      if (useShields'
  return editOnce(body, anchor, sink + anchor)
})
const v41 = await import(moduleURL('sim41.js', body =>
  editOnce(body, "from './sim41-core.js'", "from '" + alpha + "'")
))

const hero = id => ({ id, star:26, unitType: 1, hp: 100000000, skills: [], gear: [], effects: [] })
const inactive = count => ({ heroes: [50008,50009,50010,50011,50012].slice(0,count).map(hero) })
const makeSide = (ids, skillId = MAX, skillLv = 37, weapon = 29) => ({ heroes: ids.map(id =>
  id === ADAM ? { ...hero(id), weapon, skills: [{ skillId, skillLv, slot: 2 }] } : hero(id)) })
const full = [50006,50015,ADAM,50017,50016]
const twoFrontMissiles = [50013,50015,ADAM,50017,50016]
const noneFrontMissile = [50006,50017,ADAM,50015,50016]
const selfFront = [ADAM,50006,50015,50017,50016]
const reverseAsNeeded = ([a,b], reverse) => reverse ? [b,a] : [a,b]
const noWrite = ({ written, ...row }) => row
const slots = rows => rows.map(row => row.slot).sort((a,b) => a-b)
const by = (rows, marker) => rows.filter(row => row.markerId === marker)
const seedAt = i => ((Math.imul(i, 0x9e3779b9) + SEED) >>> 0) || 1

function observe(pair, engineVersion, seed = SEED, buffs = 1) {
  assert.ok(engineVersion === 'v4' || engineVersion === 'v4.1')
  const rows = [], cfg = { ...model, seed, buffs }, opts = { ...options, engineVersion }
  const callback = { ...opts, observeAdamRecipient: row => rows.push(row) }
  const observed = engineVersion === 'v4' ?
    v4.simulate4(...pair, cfg, 1, callback) : v41.simulate4WithEngine(...pair, cfg, 1, callback)
  assert.deepEqual(observed, simulate4WithEngine(...pair, cfg, 1, opts))
  return { rows, observed }
}

test('only the exact 502255 carry reaches the existing affinity-filtered EW tactic', () => {
  let scenarios = 0
  for (const [skill,level] of plan) {
    for (const weapon of [9,10,30]) for (const reverse of [false,true]) {
      const carryLevel = skill === MAX && weapon === 10 ? 33 : level
      const pair = reverseAsNeeded([makeSide(full,skill,carryLevel,weapon),inactive(5)], reverse)
      for (const engine of ['v4','v4.1']) {
        const { rows, observed } = observe(pair,engine)
        const scope = observed.engineExperiment?.applied.filter(x=>x.kind==='adam-team-defense-window') ?? []
        scenarios++
        if (skill !== MAX) {
          assert.deepEqual(loadoutOf(pair[Number(reverse)].heroes[2]), [])
          assert.deepEqual(rows, [])
          assert.deepEqual(scope, [])
          continue
        }
        // Scope is a duration adjustment only. In this synthetic contradictory EW9
        // carry, the separate post-draw recipient filter still executes in Alpha.
        assert.equal(scope.length, Number(engine==='v4.1' && weapon>=10))
        assert.deepEqual([...new Set(rows.map(r=>r.markerId))].sort(), [SPIKE,TEAM])
        assert.equal(rows.every(r=>r.casterSide===Number(reverse) && r.side===r.casterSide && r.regular),true)
        assert.deepEqual(slots(by(rows, TEAM).filter(r=>r.written)),[1,2,3,4,5])
        assert.equal(by(rows, SPIKE).length,2)
        assert.equal(by(rows, SPIKE).every(r=>r.written === (engine==='v4' || r.slot===2)),true)
      }
    }
  }
  assert.equal(scenarios,72)
})

test('the 502225 exclusion is post-draw: no refill; 502272 and base Adam retain their own paths', t => {
  let scenarios = 0, misses = 0, denied = 0, eligibleSelf = 0
  for (const ids of [full,twoFrontMissiles,noneFrontMissile,selfFront]) {
    const eligible = ids.slice(0,2).flatMap((id,k)=>[ADAM,50013,50015].includes(id)?[k+1]:[])
    for (const reverse of [false,true]) {
      const pair = reverseAsNeeded([makeSide(ids),inactive(5)],reverse)
      for (let i=0;i<64;i++) {
        const old = observe(pair,'v4',seedAt(i)), next = observe(pair,'v4.1',seedAt(i))
        scenarios++
        assert.deepEqual(next.rows.map(noWrite),old.rows.map(noWrite))
        assert.deepEqual(by(next.rows,TEAM),by(old.rows,TEAM))
        const spike = by(next.rows,SPIKE)
        assert.equal(spike.length,2)
        assert.ok(spike.every(r=>r.written===eligible.includes(r.slot)))
        denied += spike.filter(r=>!r.written).length
        assert.equal(next.observed.engineRules?.adamExcludedRecipients ?? 0,spike.filter(r=>!r.written).length)
        if (ids===twoFrontMissiles && spike.filter(r=>r.written).length<2) misses++
        if (ids===selfFront && spike.some(r=>r.written&&r.slot===r.casterSlot)) eligibleSelf++
      }
    }
  }
  assert.equal(scenarios,512)
  assert.ok(misses>0&&denied>0&&eligibleSelf>0)
  t.diagnostic(`illustrative schedules: ${scenarios}; omitted eligible recipient with two live front missiles: ${misses}/128; denied draws: ${denied}`)
  const base = [makeSide(full,BASE,29,0),inactive(5)]
  assert.deepEqual(observe(base,'v4').rows,observe(base,'v4.1').rows)
  assert.ok(observe(base,'v4.1').rows.some(r=>r.markerId===SPIKE&&r.written))
  assert.deepEqual(observe([makeSide(full),inactive(5)],'v4.1',SEED,0).rows,[])
})

test('short-roster support writes currently depend on opponent width, not physical slot', () => {
  const gorilla = { id: 1000000, unitType: 4, hp: 100000000, skills: [], effects: [] }
  const droneUnit = { id: 190001, skills: [], attack: 0 }
  const who = rows => by(rows,TEAM).filter(row=>row.written)
    .map(({slot,ordinal,regular,targetable})=>[slot,ordinal,regular,targetable]).sort((a,b)=>a[0]-b[0])
  for (const engine of ['v4','v4.1']) for (const reverse of [false,true]) {
    const supported = { ...makeSide([ADAM,50015]), gorilla, droneUnit }
    const read = (team, opponents) => observe(reverseAsNeeded([team,inactive(opponents)],reverse),engine).rows
    const narrow = read(supported,2), wide = read(supported,5)
    assert.deepEqual(who(narrow),[[1,1,true,true],[2,2,true,true]])
    assert.deepEqual(who(wide),[
      [1,1,true,true],[2,2,true,true],[6,3,false,true],[7,4,false,false]
    ])
    const full = { ...makeSide(twoFrontMissiles), gorilla, droneUnit }
    assert.deepEqual(who(read(full,5)),[1,2,3,4,5].map(x=>[x,x,true,true]))
    const deadFront = { ...full, heroes: full.heroes.map((h,k)=>k===1?{...h,hp:0}:h) }
    const dead = read(deadFront,5)
    assert.deepEqual(who(dead),[1,3,4,5].map(x=>[x,x,true,true]))
    assert.ok(by(dead,SPIKE).every(row=>row.slot!==2))
    for (const [support,slot,targetable] of [[{gorilla},6,true],[{droneUnit},7,false]]) {
      const lonely = { ...makeSide([ADAM]), ...support }
      const extra = by(read(lonely,5),SPIKE).filter(r=>!r.regular)
      assert.equal(extra.length,1)
      const [row] = extra
      assert.deepEqual([row.slot,row.ordinal,row.targetable,row.written],
        [slot,2,targetable,engine==='v4'])
    }
  }
})
