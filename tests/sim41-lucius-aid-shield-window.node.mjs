import test from 'node:test'
import assert from 'node:assert/strict'
import { applyV41LuciusAidShieldWindow, isV41LuciusAidShieldWindow } from '../src/sim41-lucius-aid-shield-window.js'
import { applyV41LuciusTeamShieldWindow } from '../src/sim41-lucius-team-shield-window.js'
import { v41LuciusAidShieldWindowNotes, v41LuciusTeamShieldWindowNotes } from '../src/sim41-lucius-team-shield-output.js'
import { builtinModel4, lineUp4, simulate4 } from '../src/sim4.js'
import { simulate4 as nativeAlpha } from '../src/sim41-core.js'
import { simulate4AsyncWithEngine, simulate4WithEngine } from '../src/sim41.js'
import { progressEngineHtml } from '../src/simulator-progress.js'

const sk = (skillId,slot,skillLv) => ({ skillId,slot,skillLv })
const parent = sk(502145,1,40), aid = sk(502190,2,1), team = sk(502165,3,40)
const hero = (id,skills=[],fields={}) => ({ id, skills, hp:100_000_000, soldiers:100, gear:[],
  effects:[{effectId:50015,value:10_000}], ...fields })
const lucius = (fields={}) => hero(50021,[parent,aid],{weapon:30,...fields})
const row = u => u.skills.find(s=>s.id===502190)
const model = {...builtinModel4,buffs:0,counter:0,defScale:0,scale:0,spread:0,cap:5.5,seed:6}
const plain = {trace:true,engineVersion:'v4.1'}
const withoutMeta = ({engineExperiment,...result}) => result
const clock = ({side,slot,heroId,skillId,t}) => [side,slot,heroId,skillId,t]
const shots = (run,side=1) => run.trace.filter(e=>e.side===side).flatMap(e=>e.hits.map(h=>[e.t,h.slot,h.damage,h.absorbed,h.hpAfter]))

test('exact EW30 Lv.1 adapter changes only the already compiled aid shield lifetime',()=>{
  const h=lucius({skills:[parent,aid,team]}), stock=lineUp4([h])[0]
  const before=structuredClone(stock)
  const withTeam=applyV41LuciusTeamShieldWindow(h,stock)
  assert.ok(withTeam.applied)
  const x=applyV41LuciusAidShieldWindow(h,withTeam.unit)
  assert.deepEqual(x.applied,{kind:'lucius-aid-shield-window',basis:'observed-nominal-lucius-aid-shield-window',
    heroId:50021,weapon:30,skillId:502190,skillLv:1,effectId:5021452,markerId:502123,fromMs:18715,toMs:3000})
  assert.deepEqual(stock,before)
  assert.deepEqual(x.unit,{...withTeam.unit,skills:withTeam.unit.skills.map(s=>s.id===502190?{...s,shield:{...s.shield,every:3000}}:s)})
  assert.equal(row(x.unit).shield.slots,row(stock).shield.slots)
  assert.equal(x.unit.skills.find(s=>s.id===502165).shield.every,8000)
  const verified=applyV41LuciusAidShieldWindow(h,x.unit)
  assert.equal(verified.unit,x.unit)
  assert.deepEqual(verified.applied,x.applied)
  assert.equal(verified.reason,null)
})

test('inexact, competing or malformed scope does not change Alpha, including the older aid',()=>{
  const b={heroes:[hero(50015,[sk(501545,1,30)])]}
  for(const h of [
    lucius({weapon:29}),lucius({weapon:'30'}),lucius({weapon:undefined}),lucius({unitType:4}),lucius({hp:0}),
    lucius({skills:[parent,sk(502180,2,1)]}),lucius({skills:[aid]}),
    lucius({skills:[sk(502144,1,39),aid]}),lucius({skills:[sk(502145,1,41),aid]}),
    lucius({skills:[parent,sk(502190,2,2)]}),lucius({skills:[parent,aid,sk(502180,3,1)]}),
    lucius({skills:[parent,aid,sk(502190,3,1)]}),lucius({skills:[parent,sk(502190,1,1)]}),
    lucius({skills:[parent,aid,sk(502105,3,30)]}),hero(50022,[parent,aid],{weapon:30})
  ]){
    const a={heroes:[h,hero(50007)]}, unit=lineUp4(a)[0]
    assert.equal(applyV41LuciusAidShieldWindow(h,unit).unit,unit)
    const out=simulate4WithEngine(a,b,model,1,plain)
    assert.deepEqual(out.engineExperiment.applied,[])
    assert.deepEqual(withoutMeta(out),nativeAlpha(a,b,model,1,{trace:true}))
  }
  for(const alter of [
    s=>{s.at=2100},s=>{s.every=2000},s=>{s.enemyCount=1},s=>{s.buffs=[{}]},
    s=>{s.shield=null},s=>{s.shield.every=7000},s=>{s.shield.perAttack=.1},
    s=>{s.shield.total=1},s=>{s.shield.slots.set(6,1)},s=>{s.shield.slots.set(1,1)}
  ]){
    const h=lucius(), unit=lineUp4([h])[0]
    alter(row(unit))
    assert.equal(applyV41LuciusAidShieldWindow(h,unit).unit,unit)
  }
})

test('native hits isolate exact aid expiry, HP debit and a separate surviving shield layer',()=>{
  for(const peer of [false,true]){
    const h=lucius(), a={heroes:[h,hero(50007),...(peer?[hero(50026,[sk(502615,2,30)])]:[])]}
    const b={heroes:[hero(50015,[sk(501545,1,30)])]}, [left,right]=[a,b].map(lineUp4)
    if(peer){
      const base=left[2].skills[0]
      left[2].skills=[{...base,at:2150,every:Infinity,buffs:[],shield:{every:10_000,perCast:600,
        perAttack:null,slots:new Map([[2,1]]),total:1}}]
    }
    const atk=right[0].skills[0]
    right[0].skills=[[1999,400,2],[2500,1e9,1],[4999,400,2],[5000,400,2],[5001,400,2]]
      .map(([at,amount,target])=>({...atk,at,every:Infinity,ratio:amount/right[0].attack,
        slots:{[target]:1},gorilla:0,rule:null,state:{dealt:1,taken:1,staticDealt:1,countered:0}}))
    const patched=applyV41LuciusAidShieldWindow(h,left[0])
    assert.ok(patched.applied)
    const run=u=>nativeAlpha(a,b,model,1,{trace:true,demoLineups:[[u,...left.slice(1)],right]})
    const before=run(left[0]), after=run(patched.unit)
    assert.deepEqual(after.trace.map(clock),before.trace.map(clock))
    assert.deepEqual(after.trace.filter(e=>e.skillId===502190).map(e=>e.t),[2000])
    const x=shots(before),y=shots(after)
    assert.deepEqual(x.map(h=>h.slice(0,3)),y.map(h=>h.slice(0,3)))
    assert.equal(y[0][3],0)
    assert.equal(y[1][4],0)
    assert.deepEqual(x.slice(2).map(h=>h[3]),[400,400,400])
    assert.deepEqual(y.slice(2).map(h=>h[3]),peer?[400,400,200]:[400,0,0])
    assert.equal(y.at(-1)[4],y[0][4]-(peer?200:800))
  }
})

test('public Alpha applies the aid-only rule and V4, disabled shields and async selection keep their boundaries',async()=>{
  const a={heroes:[lucius({hp:9400,effects:[{effectId:50015,value:8630}]}),hero(50007)]}
  const b={heroes:[hero(50015,[sk(501545,1,30)],{hp:1e9,weapon:30})]}
  const old=nativeAlpha(a,b,model,1,{trace:true})
  const next=simulate4WithEngine(a,b,model,1,plain)
  assert.equal(next.engineExperiment.effective,'v4.1')
  assert.equal(next.engineExperiment.applied.length,1)
  assert.ok(isV41LuciusAidShieldWindow(next.engineExperiment.applied[0]))
  assert.deepEqual(next.trace.map(clock),old.trace.map(clock))
  const x=shots(old), y=shots(next)
  assert.deepEqual(y.map(h=>h.slice(0,3)),x.map(h=>h.slice(0,3)))
  assert.deepEqual(y.slice(0,3),x.slice(0,3))
  assert.equal(y[1][4],0)
  assert.equal(y[3][0],5400)
  assert.ok(x[3][3]>500)
  assert.equal(y[3][3],0)
  assert.ok(y[3][4]<x[3][4])
  assert.deepEqual(await simulate4AsyncWithEngine(a,b,model,1,plain,{pause:async()=>{}}),next)
  const reverse=simulate4WithEngine(b,a,model,19,plain)
  assert.equal(reverse.engineExperiment.applied[0].side,1)
  assert.deepEqual(await simulate4AsyncWithEngine(b,a,model,19,plain,{pause:async()=>{}}),reverse)
  const off={...model,shields:0}
  const out=simulate4WithEngine(a,b,off,1,plain)
  assert.deepEqual(out.engineExperiment.applied,[])
  assert.deepEqual(withoutMeta(out),nativeAlpha(a,b,off,1,{trace:true}))
  assert.deepEqual(simulate4WithEngine(a,b,model,1,{trace:true,engineVersion:'v4'}),
    simulate4(a,b,model,1,{trace:true}))
  assert.deepEqual(simulate4(a,b,model,1,{trace:true}),old)
})

test('new localized notes describe an already-applied aid shield, not the team shield or a new trigger',()=>{
  const h=lucius({skills:[parent,aid,team]}), separate=applyV41LuciusTeamShieldWindow(h,lineUp4([h])[0])
  const exact=applyV41LuciusAidShieldWindow(h,separate.unit)
  const rows=[{...separate.applied,side:0,slot:1},{...exact.applied,side:0,slot:1}]
  assert.ok(isV41LuciusAidShieldWindow(rows[1]))
  assert.ok(!isV41LuciusAidShieldWindow({...rows[1],effectId:5021900}))
  for(const [lang,p] of [['zh','援护护盾生效后持续 3 秒'],['en','aid shield lasts 3 seconds after application'],
    ['de','Unterstützungsschild hält nach der Anwendung 3 Sekunden']]){
    const text=v41LuciusAidShieldWindowNotes(rows,lang)
    assert.equal(text.length,1)
    assert.ok(text[0].includes(p),lang)
    assert.ok(!text[0].includes('<color')&&!text[0].includes('502190'),lang)
    assert.equal(v41LuciusTeamShieldWindowNotes(rows,lang).length,1)
  }
  for(const [lang,p] of [['zh','援护护盾，生效后持续 3 秒'],['en','aid shield lasts 3 seconds after application'],
    ['de','Unterstützungsschild nach der Anwendung 3 Sekunden']]){
    const paragraph=progressEngineHtml(lang).match(/<p data-progress-lucius-aid-shield-window>([^<]+)<\/p>/)?.[1]
    assert.ok(paragraph?.includes(p),lang)
  }
})

test('pre-EW30 aid uses its own exact expiry, without changing the proxy or EW30',async()=>{
  const early=sk(502180,2,1)
  for(const [weapon,cap] of [[1,30],[9,33],[10,33],[29,39]]) {
    const h=lucius({weapon,skills:[sk(502145,1,cap),early]}), base=lineUp4([h])[0]
    const x=applyV41LuciusAidShieldWindow(h,base)
    assert.equal(base.skills.find(s=>s.id===502180).shield.every,21200)
    assert.deepEqual(x.unit,{...base,skills:base.skills.map(s=>s.id===502180?{...s,shield:{...s.shield,every:3000}}:s)})
    assert.deepEqual(x.applied,{kind:'lucius-aid-shield-window',basis:'observed-nominal-lucius-aid-shield-window',
      heroId:50021,weapon,skillId:502180,skillLv:1,effectId:5021451,markerId:502121,fromMs:21200,toMs:3000})
    const meta={...x.applied,side:0,slot:1}
    assert.ok(isV41LuciusAidShieldWindow(meta))
    for (const bad of [{weapon:30},{skillId:502190},{effectId:5021452},{markerId:502123},{fromMs:18715}])
      assert.ok(!isV41LuciusAidShieldWindow({...meta,...bad}))
    for (const lang of ['zh','en','de'])
      assert.equal(v41LuciusAidShieldWindowNotes([meta],lang).length,1)
    for (const bad of [{weapon:0},{weapon:30},{weapon:String(weapon)},
      {skills:[sk(502145,1,cap+1),early]},{skills:[sk(502145,1,cap),early,sk(502190,4,1)]}]) {
      const wrong={...h,...bad}, compiled=lineUp4([wrong])[0]
      assert.equal(applyV41LuciusAidShieldWindow(wrong,compiled).unit,compiled)
    }
  }
  for (const [weapon, correct, wrong] of [[9,502115,502155],[10,502155,502115],[29,502155,502165]]) {
    const h=lucius({weapon,skills:[sk(502145,1,30),early,sk(correct,3,30)]})
    assert.ok(applyV41LuciusAidShieldWindow(h,lineUp4([h])[0]).applied)
    for (const teamCarries of [[sk(wrong,3,30)],[sk(correct,3,30),sk(wrong,4,30)]]) {
      const bad={...h,skills:[...h.skills.slice(0,2),...teamCarries]}, base=lineUp4([bad])[0]
      assert.equal(applyV41LuciusAidShieldWindow(bad,base).reason,'conflicting-lucius-team-stage')
      const a={heroes:[bad]}, b={heroes:[hero(50015,[sk(501545,1,30)])]}
      assert.ok(!simulate4WithEngine(a,b,model,1,plain).engineExperiment.applied.some(
        x=>x.kind==='lucius-aid-shield-window'))
    }
  }
  const h=lucius({weapon:29,hp:9400,effects:[{effectId:50015,value:8630}],skills:[sk(502145,1,39),early]})
  const a={heroes:[h,hero(50007)]},b={heroes:[hero(50015,[sk(501545,1,30)],{hp:1e9,weapon:30})]}
  const old=nativeAlpha(a,b,model,1,{trace:true}), updated=simulate4WithEngine(a,b,model,1,plain)
  assert.deepEqual(updated.trace.map(clock),old.trace.map(clock))
  assert.deepEqual(shots(updated).filter(x=>x[0]<5000),shots(old).filter(x=>x[0]<5000))
  // The unbroken periodic proxy can refresh expiry, so end the owner
  // after its first grant and isolate the receiving ally at the boundary.
  const [left,right]=[a,b].map(lineUp4), atk=right[0].skills[0]
  right[0].skills=[[2500,1e9,1],[4999,400,2],[5000,400,2],[5001,400,2]]
    .map(([at,amount,target])=>({...atk,at,every:Infinity,ratio:amount/right[0].attack,
      slots:{[target]:1},gorilla:0,rule:null,state:{dealt:1,taken:1,staticDealt:1,countered:0}}))
  const run=u=>nativeAlpha(a,b,model,1,{trace:true,demoLineups:[[u,left[1]],right]})
  const baseHits=shots(run(left[0])), newHits=shots(run(applyV41LuciusAidShieldWindow(h,left[0]).unit))
  assert.deepEqual(baseHits.map(x=>x[3]).slice(1),[400,400,400])
  assert.deepEqual(newHits.map(x=>x[3]).slice(1),[400,0,0])
  assert.deepEqual(await simulate4AsyncWithEngine(a,b,model,1,plain,{pause:async()=>{}}),updated)
  assert.deepEqual(simulate4WithEngine(a,b,model,1,{trace:true,engineVersion:'v4'}),simulate4(a,b,model,1,{trace:true}))
})

test('EW30 exact compiled evidence leaves a matching unit unchanged; wrong carries and drift still abstain',()=>{
  const h=lucius({skills:[parent,aid,team]})
  const base=lineUp4([h])[0]
  const setExpiry=every=>({...base,skills:base.skills.map(s=>s.id===502190
    ?{...s,shield:{...s.shield,every}}:s)})
  const compiled=setExpiry(3000), historical=setExpiry(18715)
  const exact=applyV41LuciusAidShieldWindow(h,compiled)
  const isolated=applyV41LuciusAidShieldWindow(h,historical)
  assert.equal(exact.unit,compiled)
  assert.deepEqual(exact.applied,isolated.applied)
  assert.equal(exact.reason,null)
  assert.deepEqual(isolated.unit,compiled)
  for(const [carry,u] of [[{...h,weapon:29},compiled],[h,setExpiry(3001)]]){
    const out=applyV41LuciusAidShieldWindow(carry,u)
    assert.equal(out.unit,u)
    assert.equal(out.applied,null)
  }
})
