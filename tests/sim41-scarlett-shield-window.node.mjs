import test from 'node:test'
import assert from 'node:assert/strict'
import { applyV41ScarlettShieldWindow,isV41ScarlettShieldWindow } from '../src/sim41-scarlett-shield-window.js'
import { builtinModel4,lineUp4,simulate4 } from '../src/sim4.js'
import { simulate4 as nativeAlpha } from '../src/sim41-core.js'

const sk = (skillId,slot=1,skillLv=30) => ({skillId,slot,skillLv})
const hero = (id,skills=[],fields={}) => ({
  id,skills,hp:100_000_000,soldiers:100,gear:[],effects:[{effectId:50015,value:10000}],...fields
})
const scarlett = fields => hero(50026,[sk(502615)],fields)
const ordinary = h => lineUp4({heroes:[h]})[0]
const foil = {heroes:[hero(50010,[sk(501005)])]}
const model = {...builtinModel4,buffs:1,shields:1,counter:0,defScale:0,scale:0,spread:0,cap:18.181}
const timing = ({side,slot,heroId,skillId,t}) => [side,slot,heroId,skillId,t]
const quietNormal = {dealt:1,taken:1,staticDealt:1,countered:0}
const near = (x,y) => assert.ok(Math.abs(x-y)<1e-8, x+' != '+y)

function trial(a, shots, {seed=1397,extra=null,buffs=1,shields=1}={}) {
  const arms = lineUp4(a), right = lineUp4(foil), base = right[0].skills[0]
  right[0].skills = shots.map(([at,amount,slots=[2]])=>({
    ...base,at,every:Infinity,ratio:amount/right[0].attack,state:quietNormal,
    enemyCount:slots.length,slots:Object.fromEntries(slots.map(s=>[s,1])),gorilla:0,rule:null
  }))
  if (extra) {
    // Separate existing shield lane; no new candidate formula for Lucius.
    // Configure only clock and raw amount for this causal control.
    const lane=arms[extra.slot-1].skills[0]
    arms[extra.slot-1].skills=[{...lane,at:extra.at,every:Infinity,
      shield:{...lane.shield,every:extra.every??20000,perAttack:null,perCast:extra.amount,slots:new Map([[2,1]]),total:1}}]
  }
  // The fitted 502600 shield is the 9000 ms window itself, so the rule reports already-exact.
  const {unit,applied,reason}=applyV41ScarlettShieldWindow(a.heroes[0],arms[0])
  assert.equal(unit,arms[0])
  assert.equal(applied,null)
  assert.equal(reason,'scarlett-shield-window-already-exact')
  const run=left=>nativeAlpha(a,foil,{...model,seed,buffs,shields},1,{trace:true,demoLineups:[left,right]})
  return {old:run(arms),trial:run([unit,...arms.slice(1)]),oldShield:arms[0].skills[0].shield}
}
const shotRows = r => r.trace.filter(e=>e.side===1).map(e=>[e.t,e.hits])

test('the exact regular Scarlett shield already carries 9000; both mitigation timers and template stay unchanged',()=>{
 const h=scarlett({skills:[sk(502615),sk(502605,2),sk(502625,3),sk(502635,4)]})
 const v=ordinary(h), snapshot=ordinary(h), exact=v.skills[0], out=applyV41ScarlettShieldWindow(h,v)
 assert.deepEqual(v,snapshot)
 assert.equal(out.unit,v)
 assert.equal(out.applied,null)
 assert.equal(out.reason,'scarlett-shield-window-already-exact')
 assert.equal(exact.shield.every,9000)
 // The two mitigation markers are the fitted lifetimes: 9000 ms self and 9090 ms ally.
 assert.deepEqual(exact.buffs.map(({id,every})=>[id,every]),[[502615,9000],[502635,9090]])
 const receipt={kind:'scarlett-shield-window',basis:'observed-nominal-scarlett-shield-window',
   heroId:50026,skillId:502615,effectId:5026150,markerId:502600,fromMs:9000,toMs:9000}
 assert.ok(isV41ScarlettShieldWindow({...receipt,side:1,slot:3}))
 assert.ok(!isV41ScarlettShieldWindow({...receipt,side:1,slot:3,markerId:502635}))
 assert.ok(!isV41ScarlettShieldWindow({...receipt,fromMs:27444,side:1,slot:3}))
})

test('the fitted shield expires at application+9000 and re-arms on the 18180 refresh',()=>{
 const a={heroes:[scarlett(),hero(50017),hero(50014)]}
 const shots=[[18089,500,[2,3]],[18090,500,[2,3]],[18179,500,[2,3]],[18181,500,[2,3]]]
 for(const seed of [1397,2137,3929,7907]){
  const p=trial(a,shots,{seed}), rows=shotRows(p.old)
  assert.deepEqual(p.old,p.trial)
  assert.deepEqual(p.trial.trace.filter(e=>e.heroId===50026).map(e=>e.t),[9090,18180])
  for(const [i,[at,hits]] of rows.entries()) {
    assert.equal(at,shots[i][0])
    assert.deepEqual(hits.map(h=>h.slot).sort(),[2,3])
    for(const h of hits){
      // 9090 + 9000 = 18090: live at 18089, gone at 18090 and 18179, live again after the
      // 18180 regrant.
      if(i===0||i===3) assert.ok(h.absorbed>0)
      else assert.equal(h.absorbed,0)
    }
  }
 }
 const off=trial(a,shots,{shields:0})
 assert.deepEqual(off.old,off.trial)
})

test('a different older shield survives the Scarlett boundary and still absorbs oldest first',()=>{
 const a={heroes:[scarlett(),hero(50017),hero(50021,[sk(502155)],{weapon:10})]}
 const extra={at:7000,amount:600,slot:3}
 const p=trial(a,[[18089,400],[18090,400],[18181,400]],{extra,buffs:0})
 const old=shotRows(p.old), next=shotRows(p.trial)
 // The other owner's 600 ms shield (authored here with a 20000 ms horizon) takes the first 400;
 // at 18090 the Scarlett shield is gone and only its remaining 200 is left.
 assert.deepEqual(old.map(([,h])=>h[0].absorbed),[400,200,400])
 assert.deepEqual(next.map(([,h])=>h[0].absorbed),[400,200,400])
 assert.deepEqual(next.map(([,h])=>h[0].damage),old.map(([,h])=>h[0].damage))
 assert.deepEqual(p.old.trace.map(timing),p.trial.trace.map(timing))
})

test('on refresh the previous Scarlett grant is replaced, not stacked; another shield on the same millisecond is retained',()=>{
 const a={heroes:[scarlett(),hero(50021,[sk(502155)],{weapon:10})]}
 for(const seed of [1397,2137,3929,7907]){
  const extra={at:18180,amount:731,slot:2}
  const p=trial(a,[[18181,90000]],{extra,buffs:0,seed})
  for(const r of [p.old,p.trial]){
   const [[t,[hit]]]=shotRows(r)
   assert.equal(t,18181)
   assert.equal(hit.damage,90000)
   near(hit.absorbed,p.oldShield.perAttack*10000+extra.amount)
   assert.deepEqual(r.trace.filter(e=>e.t===18180).map(e=>e.heroId).sort(),[50021,50026])
  }
 }
})

test('purple Scarlett, unrelated gold, competing carries and template drift always abstain',()=>{
 for(const h of [
  hero(40006,[sk(400615)]),hero(40006,[sk(502615)]),hero(50027,[sk(502715)]),
  hero(50021,[sk(502155)],{weapon:10}),scarlett({unitType:4}),scarlett({hp:0}),
  scarlett({skills:[sk(502605),sk(502625,2)]}),scarlett({skills:[sk(502615,1,0)]}),
  scarlett({skills:[sk(502614)]}),scarlett({skills:[sk(502615),sk(502615,2)]}),
  scarlett({skills:[sk(502615),sk(502614,2)]}),scarlett({skills:[sk(502615),sk(502605)]})
 ]) {
  const u=ordinary(h),p=applyV41ScarlettShieldWindow(h,u)
  assert.equal(p.unit,u)
  assert.equal(p.applied,null,JSON.stringify(h))
 }
 for(const change of [
  (_,u)=>{u.slot=6},(_,u)=>{u.gorilla=true},(_,u)=>{u.army='air'},
  s=>{s.shield=null},s=>{s.every=10000},s=>{s.shield.every=9020},s=>{s.shield.every=27444},s=>{s.enemyCount=1},
  s=>{s.shield.perAttack*=.5},s=>{s.shield.slots.set(6,123)},s=>{s.buffs[0].effects.set(75251,.3)}
 ]) {
  const h=scarlett(),u=ordinary(h)
  change(u.skills[0],u)
  const p=applyV41ScarlettShieldWindow(h,u)
  assert.equal(p.unit,u)
  assert.equal(p.applied,null)
 }
})

test('stock V4 stays unchanged after the detached Alpha trial',()=>{
 const a={heroes:[scarlett(),hero(50017,[sk(501755)])]}
 const out=simulate4(a,foil,model,1,{trace:true})
 trial(a,[[18089,400],[18090,400],[18181,400]])
 assert.deepEqual(simulate4(a,foil,model,1,{trace:true}),out)
})
