import test from 'node:test'
import assert from 'node:assert/strict'
import { read, hasNoncombinedOpening } from '../src/read.js'
import { originalOpeningWire } from '../src/opening-wire.js'
import { toPlayer } from '../src/players.js'
import { heroSkills } from '../src/dict/heroskills.js'
import { builtinModel4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { stateScale, takenModifier, TAKEN_STATE_EXPONENT } from '../src/buffmodel.js'
import { carry, speed, float, identity, scalar } from '../scripts/fixtures/gold17-support-opening.mjs'

const HERO = 50022, ACTIVE = 502213, MARKER = 502223, REDUCTION = 76050
const REPORT = 1234567890123456789n
const msg = (field,payload) => [...uint(field*8+2), ...uint(payload.length), ...payload]
function uint(value) {
  const arr = []
  do { arr.push((value % 128) + (value >= 128 ? 128 : 0)); value=Math.floor(value/128) } while (value)
  return arr
}
// Authored protocol fixtures, not a game observation. All four Adam skill slots
// have legal L10/L1 base carries; actor and fixture contain no exclusive weapon.
function packet(j,withGrant) {
  const p = [...scalar(1,REPORT),...scalar(2,8),...scalar(20,8),...scalar(23,0)]
  for(let side=0;side<2;side++) p.push(...msg(6,msg(1,[])))
  for(let k=0;k<10;k++) {
    const isAdam=k===j, isFoil=k===(j<5?9:4)
    const other=[50006,50007,50008,50009,50016,50017,50018,50019,50020,50021]
    const unit=[...scalar(1,isAdam?HERO:isFoil?50010:other[k]),...scalar(3,k+1),...scalar(16,1),
      ...scalar(7,3000000),...scalar(9,3000000),...identity(0,0,0),...scalar(10,isFoil?26:16),
      ...speed(float(2,0),75750)]
    if(isAdam) unit.push(...carry(502203,10,1),...carry(ACTIVE,10,2),...carry(MARKER,10,3),
      ...carry(502233,1,4),...speed(float(2,.25),REDUCTION))
    if(isFoil) unit.push(...carry(501005,30,1),...speed(float(2,10000),50015))
    p.push(...msg(8,unit))
  }
  if(withGrant) {
    const change=msg(6,[...scalar(1,MARKER),...scalar(3,10),...scalar(4,0),...scalar(5,7600)])
    const target=msg(7,[...scalar(1,j+1),...change])
    p.push(...msg(12,msg(2,[...scalar(1,1),...scalar(2,1),...scalar(3,0),
      ...scalar(4,j+1),...scalar(6,ACTIVE),...target])))
  }
  return read(Uint8Array.from(p),{openingWire:true})
}
const exactReceipt=(r,j)=>originalOpeningWire(r,{reportId:r.id,side:Math.floor(j/5),slot:1+j%5,heroId:HERO})

test('an original explicit zero tactic-speed and two legal carries do not attest the starting marker set',()=>{
  for(const j of [0,1,5,6]){
    const none=packet(j,false),grant=packet(j,true)
    assert.ok(hasNoncombinedOpening(none) && hasNoncombinedOpening(grant))
    const a=exactReceipt(none,j),b=exactReceipt(grant,j)
    assert.equal(a.rank.value,16);assert.equal(a.weapon.value,0)
    assert.deepEqual(a.tacticSpeed,{status:'present',value:0})
    assert.deepEqual(a.skillCarry.rows.filter(s=>[ACTIVE,MARKER].includes(s.skillId)).map(s=>[s.skillId,s.slot,s.skillLv]),[[ACTIVE,2,10],[MARKER,3,10]])
    assert.deepEqual(a.projection.effects.find(s=>s.effectId===REDUCTION),{effectId:REDUCTION,value:.25})
    assert.equal(a.completeEffects,false)
    assert.deepEqual(a,b);assert.deepEqual(toPlayer(none,Math.floor(j/5)),toPlayer(grant,Math.floor(j/5)))
    assert.equal(none.actions.length,0); assert.equal(grant.actions.length,1)
    assert.equal(grant.actions[0].time,0)
    const target=grant.actions[0].targets[0],change=target.buffChanges[0]
    assert.equal(target.index,j+1);assert.equal(change.buffId,MARKER);assert.equal(change.remove,false)
  }
})
test('unproven starting states do not acquire a gameplay cast on either engine',()=>{
  for(const j of [0,1,5,6]) for(const present of [false,true]) {
    const r=packet(j,present), pair=[toPlayer(r,0),toPlayer(r,1)]
    for(const engineVersion of ['v4','v4.1']){
      const out=simulate4WithEngine(...pair,{...builtinModel4,buffs:1,cap:25,seed:643},1,
        {engineVersion,trace:true,openedReports:[r,r]})
      assert.ok(out.trace.some(e=>e.heroId===50010 && e.skillId===501005 && e.t>=20000))
      assert.equal(out.trace.filter(e=>e.heroId===HERO && [ACTIVE,MARKER].includes(e.skillId)).length,0)
    }
  }
})
test('source-only self window is distinct from the opening passive and is not flat damage reduction in Fit',()=>{
  const rows=heroSkills[HERO].skills,active=rows.find(s=>s.id===ACTIVE),passive=rows.find(s=>s.id===MARKER)
  assert.deepEqual([active.nr,active.s,active.ml,active.g,active.at,active.cd,active.iv,active.bf,active.pc,active.pn,active.tc],
    [16,3,10,502210,2,10000,10000,'502213|502223','1|1','1|1','0|2'])
  assert.deepEqual([passive.at,passive.tt,passive.bf,passive.pc,passive.pn],[3,3,undefined,'7','2'])
  // Conditional prediction ONLY: supplies an authored empty initial state,
  // no speed writer, uninterrupted living actor, exact Lv10. Not a scheduler.
  const level=10, value=.07+.001*level, duration=7000+60*level
  const ratio=t=> {
    const first=active.cd, repeat=active.iv
    const inWindow=t>=first && (t-first)%repeat<duration
    return stateScale(takenModifier(inWindow?new Map([[REDUCTION,value]]):new Map()),1,TAKEN_STATE_EXPONENT)
  }
  assert.equal(duration,7600)
  for(const t of [0,9999,17600,19999,27600]) assert.equal(ratio(t),1)
  for(const t of [10000,17599,20000,27599]) assert.equal(ratio(t),(.92)**TAKEN_STATE_EXPONENT)
  assert.ok(ratio(10000)>.99 && ratio(10000)<1)
})
