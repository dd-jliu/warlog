import test from 'node:test'
import assert from 'node:assert/strict'
import { applyV41LuciusTeamShieldWindow,isV41LuciusTeamShieldWindow } from '../src/sim41-lucius-team-shield-window.js'
import { applyV41LuciusTeamMarkerWindows } from '../src/sim41-lucius-team-window.js'
import { v41LuciusTeamShieldWindowNotes } from '../src/sim41-lucius-team-shield-output.js'
import { builtinModel4,lineUp4,simulate4 } from '../src/sim4.js'
import { lineUp41 } from '../src/sim41-lucius-aid-shield-window.js'
import { simulate4 as nativeAlpha } from '../src/sim41-core.js'
import { simulate4WithEngine,simulate4AsyncWithEngine } from '../src/sim41.js'

const sk=(skillId,slot=1,skillLv=33)=>({skillId,slot,skillLv})
const hero=(id,skills=[],fields={})=>({id,star:26,skills,hp:100_000_000,soldiers:100,gear:[],
  effects:[{effectId:50015,value:10000},{effectId:75650,value:0}],...fields})
const luc=(weapon,skillId,fields={})=>hero(50021,[sk(skillId)],{weapon,...fields})
// Both engine-specific aid horizons must remain untouched by the separate team rule.
const branches=[[10,502155,5021550,502120,502180],[29,502155,5021550,502120,502180],
 [30,502165,5021650,502122,502190]]
const model={...builtinModel4,buffs:1,shields:1,counter:0,defScale:0,scale:0,spread:0,cap:25}
const options={trace:true,engineVersion:'v4.1'}
const view=({engineExperiment,...value})=>value
const clock=({side,slot,heroId,skillId,t})=>[side,slot,heroId,skillId,t]
const shieldHits=r=>r.trace.filter(e=>e.side===1).flatMap(e=>e.hits.map(h=>[e.t,h.slot,h.damage,h.absorbed]))
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' != '+y)

test('both exact EW branches leave the already exact team shield alone, separately from mitigation and aid',()=>{
 for(const [w,id,effect,marker,aid] of branches){
  const h=luc(w,id,{skills:[sk(id),sk(aid,2,1),sk(502145,3)]}), stock=lineUp4([h])[0]
  assert.deepEqual(stock,lineUp4([h])[0])
  const alpha=lineUp41([h])[0]
  // The fitted team shield (8000 ms), team markers (8000 ms) and aid shield (3000 ms) are the
  // table's own lifetimes, so both rules report already-exact and rewrite nothing.
  for(const fixture of [stock,alpha]) for(const u of [fixture,applyV41LuciusTeamMarkerWindows(h,fixture).unit]){
    const x=applyV41LuciusTeamShieldWindow(h,u), team=u.skills.find(s=>s.id===id)
    const aidRow=u.skills.find(s=>s.id===aid)
    assert.equal(x.unit,u)
    assert.equal(x.applied,null)
    assert.equal(x.reason,'lucius-team-shield-window-already-exact')
    assert.equal(applyV41LuciusTeamMarkerWindows(h,u).reason,'lucius-team-window-already-exact')
    assert.equal(team.shield.every,8000)
    assert.equal(team.buffs.every(b=>b.every===8000),true)
    assert.equal(aidRow.shield.every,3000)
    assert.ok(isV41LuciusTeamShieldWindow({kind:'lucius-team-shield-window',basis:'observed-nominal-lucius-team-shield-window',
      heroId:50021,skillId:id,effectId:effect,markerId:marker,weapon:w,fromMs:8000,toMs:8000,side:0,slot:1}))
    assert.ok(!isV41LuciusTeamShieldWindow({kind:'lucius-team-shield-window',basis:'observed-nominal-lucius-team-shield-window',
      heroId:50021,skillId:id,effectId:effect,markerId:marker,weapon:w,fromMs:26186,toMs:8000,side:0,slot:1}))
  }
 }
})

function cells(w,id,shots,{buffs=1,shields=1,peer=false,aid=false,seed=1397}={}){
 const h=luc(w,id,{skills:[sk(id),...(aid?[sk(w<30?502180:502190,2,1)]:[])]})
 const a={heroes:[h,hero(50017),...(peer?[hero(50026,[sk(502615)])]:[])]}
 const b={heroes:[hero(50010,[sk(501005)])]}, left=lineUp41(a), right=lineUp41(b)
 const core=right[0].skills[0]
 right[0].skills=shots.map(([at,amount,s=2])=>({...core,at,every:Infinity,ratio:amount/right[0].attack,
   slots:{[s]:1},gorilla:0,rule:null,state:{dealt:1,taken:1,staticDealt:1,countered:0}}))
 if(peer){
   const existing=left[2].skills[0]
   // The other owner's shield horizon is authored here (20000 ms, outliving the 17090 ms
   // boundary) instead of inherited from the dictionary's 502615 shield, which is now 9000 ms.
   left[2].skills=[{...existing,at:7000,every:Infinity,shield:{...existing.shield,every:20000,perAttack:null,perCast:600,
     slots:new Map([[2,1]]),total:1}}]
 }
 const prior=left[0]
 const base=buffs?applyV41LuciusTeamMarkerWindows(h,prior).unit:prior
 if(aid){
   // Author an independent, single-recipient +3s amount control. This is
   // not the old fitted aid proxy, and the team rule must not touch it.
   base.skills=base.skills.map(s=>s.id===id?s:{...s,at:16000,every:Infinity,shield:{
     ...s.shield,every:3000,perAttack:null,perCast:600,slots:new Map([[2,1]]),total:1}})
 }
 const x=applyV41LuciusTeamShieldWindow(h,base)
 assert.equal(x.unit,base)
 assert.equal(x.applied,null)
 assert.equal(x.reason,'lucius-team-shield-window-already-exact')
 const run=u=>nativeAlpha(a,b,{...model,seed,buffs,shields},1,{...options,demoLineups:[[u,...left.slice(1)],right]})
 return {stock:run(base),trial:run(x.unit)}
}

test('actual core: exact 8s cutoff, normal refresh, and separate mitigation for each weapon variant',()=>{
 for(const [w,id] of branches){
  const x=cells(w,id,[[17089,400],[17090,400],[18179,400],[18181,400]])
  assert.deepEqual(x.stock.trace.map(clock),x.trial.trace.map(clock))
  assert.deepEqual(x.trial.trace.filter(e=>e.heroId===50021).map(e=>e.t),[9090,18180])
  // The dictionary's own 8 s shield: live at 17089, gone at 17090, not yet re-armed at 18179,
  // live again on the 18180 refresh.
  const absorbed=shieldHits(x.trial).map(r=>r[3])
  assert.ok(absorbed[0]>0)
  assert.equal(absorbed[1],0)
  assert.equal(absorbed[2],0)
  near(absorbed[3],absorbed[0])
  assert.deepEqual(shieldHits(x.stock),shieldHits(x.trial))
 }
})

test('prior other-owner shield stays oldest-first; shield-disabled run is identical',()=>{
 for(const [w,id] of branches){
  const shots=[[17089,400],[17090,400],[18181,400]]
  const {stock,trial}=cells(w,id,shots,{buffs:0,peer:true})
  // The team shield is gone at 17090, so the other owner's older shield takes the 200 it can.
  assert.deepEqual(shieldHits(trial).map(r=>r[3]),[400,200,400])
  assert.deepEqual(shieldHits(stock),shieldHits(trial))
  const off=cells(w,id,shots,{buffs:1,peer:true,shields:0})
  assert.deepEqual(off.trial,off.stock)
 }
})

test('does not alter an independently authored 3s Shield Breaker grant even when the previous team shield expires',()=>{
 for(const [w,id] of branches){
  const {stock,trial}=cells(w,id,[[16050,100_000_000_000,1],[18999,400],[19000,400]],{buffs:0,aid:true})
  // Lucius makes both grants, then dies before his team shield could re-arm.
  assert.deepEqual(trial.trace.filter(e=>e.heroId===50021).map(e=>e.t),[9090,16000])
  assert.deepEqual(shieldHits(trial).slice(1).map(r=>r[3]),[400,0])
  assert.deepEqual(shieldHits(stock),shieldHits(trial))
 }
})

test('base Lucius, unrelated heroes, separately carried auxiliary shields, and ambiguous inputs abstain',()=>{
 const bad=[
  luc(0,502115),luc(9,502155),luc(10,502154),luc(29,502165),luc(30,502155),
  luc(undefined,502155),luc('10',502155),luc(10,502180),luc(30,502190),
  luc(10,502155,{hp:0}),luc(30,502165,{unitType:4}),
  luc(10,502155,{skills:[sk(502155),sk(502165,2)]}),
  luc(10,502155,{skills:[sk(502155),sk(502154,2)]}),
  hero(50026,[sk(502615)]),hero(50007,[sk(500755)]),hero(50013,[sk(501362,2,1)],{weapon:30})
 ]
 for(const h of bad){
   const u=lineUp4([h])[0], x=applyV41LuciusTeamShieldWindow(h,u)
   assert.equal(x.unit,u); assert.equal(x.applied,null,JSON.stringify(h))
 }
 for(const change of [
  (s,u)=>{u.gorilla=true},(s,u)=>{u.slot=6},s=>{s.shield=null},s=>{s.shield.every=7000},
  s=>{s.shield.perAttack=.1},s=>{s.shield.slots.set(6,1)},s=>{s.shield.slots.delete(6)},
  s=>{s.shield.total=0},s=>{s.at=10000},s=>{s.buffs[0].onEnemy=true}
 ]){
  const h=luc(10,502155),u=lineUp4([h])[0]
  change(u.skills[0],u)
  const x=applyV41LuciusTeamShieldWindow(h,u)
  assert.equal(x.unit,u); assert.equal(x.applied,null)
 }
})

test('plain selected-engine path corrects only the team-shield absorption with shared prior Alpha state, buffers, and options',async()=>{
 const b={heroes:[hero(50020,[sk(502005)])]}
 for(const [w,id] of branches){
  const h=luc(w,id,{effects:[{effectId:50015,value:90_000}]})
  const a={heroes:[h,hero(50017)]},l=lineUp4(a)
  l[0]=applyV41LuciusTeamMarkerWindows(h,l[0]).unit
  const old=nativeAlpha(a,b,model,1,{...options,demoLineups:[l,lineUp4(b)]})
  const trial=simulate4WithEngine(a,b,model,1,options)
  // Both Lucius windows are already exact, so the selected engine applies no Lucius rule and
  // the run is the native one, hit for hit.
  assert.equal(trial.engineExperiment.applied.filter(isV41LuciusTeamShieldWindow).length,0)
  assert.deepEqual(old.trace.map(clock),trial.trace.map(clock))
  assert.deepEqual(shieldHits(old),shieldHits(trial))
  assert.deepEqual(view(trial),view(old))
  assert.deepEqual(simulate4WithEngine(a,b,model,1,{trace:true}),simulate4(a,b,model,1,{trace:true}))
  const off=simulate4WithEngine(a,b,{...model,shields:0},1,options)
  assert.ok(!off.engineExperiment.applied.some(isV41LuciusTeamShieldWindow))
  assert.deepEqual(view(off),nativeAlpha(a,b,{...model,shields:0},1,{...options,demoLineups:[l,lineUp4(b)]}))
  const shieldOnly=simulate4WithEngine(a,b,{...model,buffs:0},1,options)
  assert.ok(!shieldOnly.engineExperiment.applied.some(isV41LuciusTeamShieldWindow))
  const mirror=simulate4WithEngine(b,a,model,19,options),progress=[]
  assert.ok(!mirror.engineExperiment.applied.some(isV41LuciusTeamShieldWindow))
  assert.deepEqual(await simulate4AsyncWithEngine(b,a,model,19,options,{onProgress:n=>progress.push(n),pause:async()=>{}}),mirror)
  assert.equal(progress.at(-1),19)
 }
})

test('ships no new opening assumption and composes with Fiona source guard and preceding Alpha rules',()=>{
 const literal=luc(30,502165)
 const a={heroes:[literal,hero(50026,[sk(502615)]),hero(50022,[sk(502255,2,37)],{weapon:29}),
  hero(50027,[sk(502715)]),hero(50013,[sk(501362,3,1)],{weapon:30})]}
 const fiona=hero(50014,[sk(501415,1,30)],{weapon:0,effects:[{effectId:50015,value:7000},{effectId:75750,value:.1}]})
 const b={heroes:[fiona]}
 const out=simulate4WithEngine(a,b,model,1,options), r=out.engineExperiment.applied
 // The Lucius, Scarlett, Sarah and McGregor windows are already exact in the corrected
 // dictionary and apply nothing; the Adam window (level 37: fitted 9160 -> nominal 9220) and
 // the unrelated Fiona rule still do.
 for(const kind of ['lucius-team-shield-window','scarlett-shield-window','sarah-aircraft-buff-window',
    'mcgregor-self-marker-window'])assert.ok(!r.some(row=>row.kind===kind),kind)
 assert.ok(!r.some(row=>row.basis==='observed-nominal-lucius-team-marker-window'))
 assert.ok(r.some(row=>row.kind==='adam-team-defense-window'))
 assert.ok(r.some(row=>row.kind==='fiona-tactic-recurrence'))
 for(const lang of ['zh','en','de'])assert.deepEqual(v41LuciusTeamShieldWindowNotes(r,lang),[])
 const row={kind:'lucius-team-shield-window',basis:'observed-nominal-lucius-team-shield-window',heroId:50021,
   skillId:502165,effectId:5021650,markerId:502122,fromMs:8000,toMs:8000,weapon:30,side:0,slot:1}
 for(const [lang,p] of [['zh','团队护盾在生效后持续 8 秒'],['en','team shield lasts 8 seconds'],['de','Taktik-Teamschild gewährt, hält er 8 Sekunden']]){
   const lines=v41LuciusTeamShieldWindowNotes([row],lang)
   assert.equal(lines.length,1)
   assert.ok(lines[0].includes(p),lines[0])
 }
 assert.deepEqual(v41LuciusTeamShieldWindowNotes([row],'constructor'),v41LuciusTeamShieldWindowNotes([row],'en'))
})
