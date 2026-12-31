import test from 'node:test'
import assert from 'node:assert/strict'
import { builtinModel4,lineUp4,loadoutOf } from '../src/sim4.js'
import { simulate4 as nativeAlpha } from '../src/sim41-core.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { applyV41ScarlettShieldWindow } from '../src/sim41-scarlett-shield-window.js'

const hp=1_000_000_000, atk=10_000
const effect=(effectId,value)=>({effectId,value})
const h=(id,skills=[],fields={})=>({id,hp,soldiers:100,weapon:0,gear:[],effects:[effect(50015,atk)],
  skills:skills.map((skillId,k)=>({skillId,slot:k+1,skillLv:30})),...fields})
const flags={...builtinModel4,buffs:0,shields:0,cap:13,spread:0,scale:0,counter:0,defScale:0}
const slots=[1,2,3,4,5,6]
const signature=r=>r.trace.map(e=>[e.t,e.heroId,e.skillId,e.hits.map(j=>[j.slot,j.crit])])
const gross=r=>r.trace.flatMap(e=>e.hits.map(x=>[x.slot,x.damage]))
const close=(a,b)=>assert.ok(Math.abs(a-b)<5e-8,a+' != '+b)

function fixture({skill=502615,caster=1,side=0,dead=[],shields=0,buffs=0,seed=1397,neutral}={}) {
  const lord=h(50026,[skill]), home={heroes:[50006,50007,50008,50009,50022].map((id,i)=>
    i+1===caster?lord:h(id,[],dead.includes(i+1)?{hp:0}:{})),
    gorilla:{id:1000000,hp,soldiers:100},droneUnit:{id:1000,skills:[]}}
  const foe={heroes:[h(50016,[501645]),h(50017),h(50019),h(50021),h(50010)]}
  const pair=side===0?[home,foe]:[foe,home], lineups=pair.map(lineUp4)
  const base=lineups[side][caster-1], proof=applyV41ScarlettShieldWindow(lord,base)
  if(skill===502615){
    // The fitted shield already carries the 9000 ms window.
    assert.equal(proof.applied,null)
    assert.equal(proof.reason,'scarlett-shield-window-already-exact')
    assert.equal(proof.unit,base)
  }
  const actor=lineups[side][caster-1], carry=actor.skills.find(s=>s.id===skill)
  if(neutral!=null){
    const mask=carry.buffs.find(m=>m.id===neutral)
    assert.ok(mask)
    mask.effects=new Map([...mask.effects].map(([id])=>[id,0]))
  }
  const attacker=lineups[1-side][0], basic=attacker.skills[0], tick=skill===502615?10_000:900
  attacker.skills=slots.map((slot,i)=>({...basic,at:tick+i,every:Infinity,ratio:100,enemyCount:1,
    rule:null,slots:slot===6?{}:{[slot]:1},gorilla:slot===6?1:0,state:{dealt:1,taken:1,staticDealt:1,countered:0}}))
  return {r:nativeAlpha(...pair,{...flags,seed,buffs,shields},1,{trace:true,demoLineups:lineups}),carry}
}

test('current compiler separates one hostile basic, no-damage support, no dispatch from same-ID passive or purple',()=>{
  const [normal,tactic,armor]=loadoutOf(h(50026,[502605,502615,502625,502635]))
  assert.deepEqual([normal.id,normal.enemyCount,normal.buffs.length,normal.shield],[502605,1,0,null])
  assert.ok(normal.ratio>0)
  assert.deepEqual([tactic.id,tactic.at,tactic.every,tactic.ratio,tactic.enemyCount,tactic.buffs.map(b=>b.id)],
    [502615,9090,9090,0,0,[502615,502635]])
  assert.deepEqual([armor.id,armor.at,armor.every,armor.ratio,armor.enemyCount,armor.buffs.map(b=>b.id)],
    [502625,264,Infinity,0,0,[502625]])
  const goldLower=[502600,502601,502602,502603,502604,502610,502611,502612,502613,502614,
    502620,502621,502622,502623,502624,502630,502631,502632,502633,502634,502635]
  assert.deepEqual(loadoutOf(h(50026,goldLower)),[])
  const purple=[400600,400610,400620,400630].flatMap(root=>Array.from({length:6},(_,rank)=>root+rank))
  assert.deepEqual(loadoutOf(h(40006,purple)),[])
  assert.deepEqual(loadoutOf(h(40006,[502615,502625])),[])
  assert.deepEqual(loadoutOf(h(50026,[400615,400625])),[])
  const a={heroes:[h(50026,[502605,502615,502625,502635])]}, b={heroes:[h(50017)]}
  const x=simulate4WithEngine(a,b,flags,1,{trace:true,engineVersion:'v4.1'})
  assert.ok(x.trace.some(e=>e.skillId===502605&&e.hits.length===1))
  assert.ok(x.trace.every(e=>e.skillId===502605||e.hits.length===0))
})

test('incumbent learned shield splits a single issue across four fixed slot addresses, including a moved caster; depleted slots are removed',()=>{
  const expected=[2,3,4,5]
  for(const side of [0,1]) for(const caster of [1,2,3,4,5]){
    const withShield=fixture({caster,side,shields:1}), off=fixture({caster,side,shields:0})
    const absorption=withShield.r.trace.flatMap(e=>e.hits.filter(v=>v.absorbed>0).map(v=>({slot:v.slot,abs:v.absorbed})))
    assert.equal(withShield.carry.shield.every,9000)
    assert.deepEqual(absorption.map(x=>x.slot),expected)
    assert.deepEqual(signature(withShield.r),signature(off.r))
    assert.deepEqual(gross(withShield.r),gross(off.r))
    close(absorption.reduce((s,v)=>s+v.abs,0),withShield.carry.shield.perAttack*atk)
    if(caster!==1) assert.ok(absorption.some(v=>v.slot===caster))
    assert.ok(absorption.every(v=>v.slot!==6))
  }
  const depleted=fixture({caster:1,dead:[4],shields:1})
  const sparse=fixture({caster:5,dead:[2,3,4],shields:1})
  const protectedSlots=r=>r.trace.flatMap(e=>e.hits.filter(v=>v.absorbed>0).map(v=>v.slot))
  assert.deepEqual(protectedSlots(depleted.r),[2,3,5])
  assert.deepEqual(protectedSlots(sparse.r),[5]) // Sole living nonself is in slot 1; old shield still goes to caster.
})

test('a single exact cast still shields four targets even when only one receives its adjacent mitigation',()=>{
  const armed=fixture({caster:1,buffs:1,shields:1}), control=fixture({caster:1,buffs:1,shields:1,neutral:502635})
  const protectedSlots=r=>r.trace.flatMap(e=>e.hits.filter(v=>v.absorbed>0).map(v=>v.slot))
  assert.deepEqual(protectedSlots(armed.r),[2,3,4,5])
  assert.deepEqual(protectedSlots(control.r),[2,3,4,5])
  assert.deepEqual(signature(armed.r),signature(control.r))
  const before=gross(control.r), after=gross(armed.r)
  assert.equal(after.filter(([slot,dmg],i)=>slot===before[i][0]&&dmg!==before[i][1]).length,1)
})

test('each exact adjacent marker draws at most one ally, skips a moved caster without replacement, and preserves self reduction',t=>{
  for(const [skill,marker,stat,value] of [[502615,502635,76050,.30],[502625,502625,75251,.375]]){
    let dropped=0, accepted=0
    for(const side of [0,1]) for(const caster of [1,4,5]) for(let i=1;i<=16;i++){
      const seed=Math.imul(i,0x9e3779b1)>>>0
      const x=fixture({skill,caster,side,seed,buffs:1}), baseline=fixture({skill,caster,side,seed,buffs:1,neutral:marker})
      assert.deepEqual(signature(x.r),signature(baseline.r))
      const [m]=x.carry.buffs.filter(b=>b.id===marker)
      assert.deepEqual([...m.effects],[[stat,value]])
      const y=gross(x.r),b=gross(baseline.r), changed=y.filter((v,j)=>v[1]!==b[j][1])
      const n=x.r.engineRules?.scarlettExcludedRecipients??0
      assert.equal(n+changed.length,1)
      if(n){
        assert.deepEqual(y,b)
        dropped++
      }else{
        assert.notEqual(changed[0][0],caster)
        assert.notEqual(changed[0][0],6)
        close(changed[0][1]/b.find(([slot])=>slot===changed[0][0])[1],(1-value)**.098)
        accepted++
      }
      if(skill===502615){
        const self=x.carry.buffs.find(v=>v.id===502615)
        assert.deepEqual([...self.effects],[[76050,.24]])
        assert.equal(self.selfWeight,78); assert.equal(self.slots.size,0)
        close(y.find(([slot])=>slot===caster)[1]/1_000_000,(1-.24)**.098)
      }
    }
    assert.ok(dropped>0 && accepted>0)
    t.diagnostic(JSON.stringify({skill,marker,dropped,accepted}))
  }
})
