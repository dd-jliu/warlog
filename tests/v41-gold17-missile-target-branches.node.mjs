import assert from 'node:assert/strict'
import test from 'node:test'
import { loadoutOf } from '../src/sim4.js'
import { v41BasicStarCandidates } from '../src/sim41-basic-star-rules.js'

const native = (owner, id) => loadoutOf({ id: owner, skills: [{ skillId: id }] })[0]
const buffIds = row => row.buffs.map(b => b.id).sort((a,b) => a-b)

test('missile heroes: named targeting and native weighted damage are not equivalent', () => {
  for (const [owner, id, n] of [
    [50013,501345,1],[50013,501375,1],[50014,501415,6],
    [50015,501505,1],[50015,501515,1],[50015,501545,1],[50015,501555,3],[50015,501561,1],
    [50016,501615,3],[50016,501645,1],[50016,501655,3],[50022,502205,1],[50022,502245,1],[50022,502290,1]
  ]) {
    const row = native(owner,id)
    assert.ok(row.ratio > 0, String(id))
    assert.equal(row.enemyCount, n, String(id))
    assert.equal(row.rule, null, String(id))
  }
  assert.ok(native(50016,501655).gorilla > 0)
  assert.ok(native(50015,501545).gorilla > 0)
  assert.deepEqual(Object.keys(native(50015,501505).slots), ['4'])
})

test('missile heroes: ally, enemy and inert marker branches are not outgoing target selectors', () => {
  for (const [owner,id,buffs,side] of [
    [50013,501315,[501315],true],[50013,501355,[501315,501330],true],
    [50013,501361,[501332],false],[50013,501362,[501334],false],
    [50015,501562,[501515,501521],false],
    [50016,501660,[],false],[50016,501665,[],false],[50016,501670,[],false],[50016,501675,[],false],
    [50022,502215,[502225],false],[50022,502255,[502225,502272],false],
    [50022,502265,[502260],false],[50022,502270,[],false]
  ]) {
    const row = native(owner,id)
    assert.equal(row.ratio,0,String(id))
    assert.deepEqual(buffIds(row),buffs,String(id))
    assert.ok(row.buffs.every(b=>b.onEnemy === side),String(id))
  }
})

test('missile heroes: source-only branches remain distinct from carried Alpha basic-star estimates', () => {
  const missiles = new Set([50013,50014,50015,50016,50022])
  const projected = v41BasicStarCandidates().filter(r=>missiles.has(r.heroId)).map(r=>r.skillId).sort((a,b)=>a-b)
  assert.deepEqual(projected,[501300,501301,501302,501303,502200,502201,502202,502203,502204,502240,502241,502242,502243,502244])
  for (const [owner, lo, hi] of [
    [50013,501399,501399],[50014,501440,501445],[50014,501450,501455],[50014,501460,501465],
    [50014,501480,501480],[50014,501499,501499],[50015,501599,501599],[50016,501699,501699],
    [50022,502220,502225],[50022,502250,502254],[50022,502299,502299]
  ]) for (let id=lo;id<=hi;id++) assert.equal(native(owner,id),undefined,String(id))
})
