import test from 'node:test'
import assert from 'node:assert/strict'
import { applyV41LuciusAidShieldWindow, isV41LuciusAidShieldWindow, lineUp41 } from '../src/sim41-lucius-aid-shield-window.js'
import { applyV41LuciusTeamShieldWindow } from '../src/sim41-lucius-team-shield-window.js'
import { v41LuciusAidShieldWindowNotes, v41LuciusTeamShieldWindowNotes } from '../src/sim41-lucius-team-shield-output.js'
import { builtinModel4, lineUp4, simulate4 } from '../src/sim4.js'
import { simulate4 as nativeAlpha } from '../src/sim41-core.js'
import { simulate4AsyncWithEngine, simulate4WithEngine } from '../src/sim41.js'
import { progressEngineHtml } from '../src/simulator-progress.js'
import { simulationRulePresentation, simulatorEngineCopy } from '../src/simulator-rule-notes.js'
import { simulationRulesEmptyText } from '../src/simulator-result.js'
import { skillOf } from '../src/skillmodel.js'

const unlistedCopy = {
  zh: '本次引擎记录了调整，但暂时没有对应的显示说明。',
  en: 'The engine recorded an adjustment that this view cannot describe yet.',
  de: 'Die Engine hat eine Anpassung erfasst, für die hier noch keine Beschreibung vorliegt.',
}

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
// An independently authored shield horizon, without Alpha-stock object provenance.
const historical=(unit,id,every)=>({...unit,skills:unit.skills.map(s=>s.id===id?{...s,shield:{...s.shield,every}}:s)})
const shots = (run,side=1) => run.trace.filter(e=>e.side===side).flatMap(e=>e.hits.map(h=>[e.t,h.slot,h.damage,h.absorbed,h.hpAfter]))

test('exact EW30 Lv.1 adapter leaves the already exact compiled aid shield lifetime alone',()=>{
  const h=lucius({skills:[parent,aid,team]}), stock=lineUp4([h])[0]
  const before=structuredClone(stock)
  // The fitted aid shield (502190) and team shield (502165) lifetimes are now the table's own
  // 3000 ms and 8000 ms: the dictionary already carries what the rule used to correct.
  const withTeam=applyV41LuciusTeamShieldWindow(h,stock)
  assert.equal(withTeam.applied,null)
  assert.equal(withTeam.reason,'lucius-team-shield-window-already-exact')
  assert.equal(withTeam.unit,stock)
  const x=applyV41LuciusAidShieldWindow(h,withTeam.unit)
  assert.deepEqual(x.applied,{kind:'lucius-aid-shield-window',basis:'observed-nominal-lucius-aid-shield-window',
    heroId:50021,weapon:30,skillId:502190,skillLv:1,effectId:5021452,markerId:502123,fromMs:3000,toMs:3000})
  assert.deepEqual(stock,before)
  assert.equal(x.unit,withTeam.unit)
  assert.equal(row(x.unit).shield.every,3000)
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
    // A compiled horizon the dictionary no longer produces (the old expiry artefact 18715) is
    // refused, not corrected; the dictionary's own shield already expires at grant + 3000 ms.
    const stale=historical(left[0],502190,18715)
    const patched=applyV41LuciusAidShieldWindow(h,stale)
    assert.equal(patched.applied,null)
    assert.equal(patched.reason,'lucius-aid-window-drift')
    const run=u=>nativeAlpha(a,b,model,1,{trace:true,demoLineups:[[u,...left.slice(1)],right]})
    const before=run(stale), after=run(left[0])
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
  const a={heroes:[lucius({hp:9600,effects:[{effectId:50015,value:8630}]}),hero(50007)]}
  const b={heroes:[hero(50015,[sk(501545,1,30)],{hp:1e9,weapon:30})]}
  const plainAlpha=nativeAlpha(a,b,model,1,{trace:true})
  const [la,lb]=[a,b].map(lineUp4)
  const stale=historical(la[0],502190,18715)
  assert.equal(applyV41LuciusAidShieldWindow(a.heroes[0],stale).reason,'lucius-aid-window-drift')
  const old=nativeAlpha(a,b,model,1,{trace:true,demoLineups:[la,lb]})
  const next=simulate4WithEngine(a,b,model,1,plain)
  assert.equal(next.engineExperiment.effective,'v4.1')
  assert.equal(next.engineExperiment.applied.length,1)
  assert.ok(isV41LuciusAidShieldWindow(next.engineExperiment.applied[0]))
  assert.deepEqual(next.trace.map(clock),old.trace.map(clock))
  // The rule now only reports provenance: the compiled shield is already the 3000 ms one, so
  // every hit lands exactly as it does without the rule, and the aid shield is gone by 5400 ms.
  const x=shots(old), y=shots(next)
  assert.deepEqual(y,x)
  assert.equal(y[1][4],0)
  assert.equal(y[3][0],5400)
  assert.equal(y[3][3],0)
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
  assert.deepEqual(withoutMeta(next),plainAlpha)
})

test('a 3000 → 3000 aid receipt is not listed as an enabled rule, and claims no adjustment',()=>{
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
    // The team shield is already exact, so no team-shield note is emitted for it.
    assert.equal(v41LuciusTeamShieldWindowNotes(rows,lang).length,0)
    // The wording builder is kept for the progress panel; the enabled-rule list must not show it.
    const view=simulationRulePresentation({engineApplied:[rows[1]]},lang)
    assert.deepEqual(view.sides,[[],[]],lang)
    assert.deepEqual(view.rest,[],lang)
    assert.equal(view.showScope,false,lang)
    // Positive control for the exclusion: the unlisted wording is exactly what a row that
    // really changed something would produce, so silence here means "listed, with no claim".
    assert.equal(simulationRulesEmptyText(lang,true,''),unlistedCopy[lang])
    assert.notEqual(view.message,unlistedCopy[lang],lang)
    assert.equal(view.message,simulationRulesEmptyText(lang,false,simulatorEngineCopy(lang).unchanged),lang)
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
    const h=lucius({weapon,skills:[sk(502145,1,cap),early]}), base=lineUp41([h])[0]
    // Alpha and ordinary V4 now compile the same nominal shield: the fitted stock is 3000 ms.
    assert.equal(base.skills.find(s=>s.id===502180).shield.every,3000)
    const stock=lineUp4([h])[0]
    const x=applyV41LuciusAidShieldWindow(h,stock)
    assert.equal(stock.skills.find(s=>s.id===502180).shield.every,3000)
    assert.deepEqual(x.unit,base)
    assert.deepEqual(x.applied,{kind:'lucius-aid-shield-window',basis:'observed-nominal-lucius-aid-shield-window',
      heroId:50021,weapon,skillId:502180,skillLv:1,effectId:5021451,markerId:502121,fromMs:3000,toMs:3000})
    const meta={...x.applied,side:0,slot:1}
    assert.ok(isV41LuciusAidShieldWindow(meta))
    for (const bad of [{weapon:30},{skillId:502190},{effectId:5021452},{markerId:502123},{fromMs:18715}])
      assert.ok(!isV41LuciusAidShieldWindow({...meta,...bad}))
    for (const lang of ['zh','en','de']) {
      assert.equal(v41LuciusAidShieldWindowNotes([meta],lang).length,1)
      assert.deepEqual(simulationRulePresentation({engineApplied:[meta]},lang).sides,[[],[]],lang)
    }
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
  const [la,lb]=[a,b].map(lineUp4)
  const old=nativeAlpha(a,b,model,1,{trace:true,demoLineups:[la,lb]}),
    updated=simulate4WithEngine(a,b,model,1,plain)
  assert.deepEqual(updated.trace.map(clock),old.trace.map(clock))
  assert.deepEqual(shots(updated).filter(x=>x[0]<5000),shots(old).filter(x=>x[0]<5000))
  // The unbroken periodic proxy can refresh expiry, so end the owner
  // after its first grant and isolate the receiving ally at the boundary.
  const [left,right]=[a,b].map(lineUp4), atk=right[0].skills[0]
  right[0].skills=[[2500,1e9,1],[4999,400,2],[5000,400,2],[5001,400,2]]
    .map(([at,amount,target])=>({...atk,at,every:Infinity,ratio:amount/right[0].attack,
      slots:{[target]:1},gorilla:0,rule:null,state:{dealt:1,taken:1,staticDealt:1,countered:0}}))
  const run=u=>nativeAlpha(a,b,model,1,{trace:true,demoLineups:[[u,left[1]],right]})
  // A caller-compiled 21200 ms horizon is refused by the rule and, run as given, still absorbs
  // past 5000 ms; the dictionary's own shield does not.
  const longHorizon=historical(left[0],502180,21200)
  assert.equal(applyV41LuciusAidShieldWindow(h,longHorizon).reason,'lucius-aid-window-drift')
  const baseHits=shots(run(longHorizon)), newHits=shots(run(left[0]))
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
  assert.equal(exact.reason,null)
  assert.deepEqual(exact.applied,{kind:'lucius-aid-shield-window',basis:'observed-nominal-lucius-aid-shield-window',
    heroId:50021,weapon:30,skillId:502190,skillLv:1,effectId:5021452,markerId:502123,fromMs:3000,toMs:3000})
  // The old expiry artefact is no longer the dictionary's lifetime, so it is drift, not a
  // value the rule corrects.
  assert.equal(isolated.unit,historical)
  assert.equal(isolated.applied,null)
  assert.equal(isolated.reason,'lucius-aid-window-drift')
  for(const [carry,u] of [[{...h,weapon:29},compiled],[h,setExpiry(3001)]]){
    const out=applyV41LuciusAidShieldWindow(carry,u)
    assert.equal(out.unit,u)
    assert.equal(out.applied,null)
  }
})

test('a corrected Alpha-stock lifetime is provenance only; a historical V4 compiled shield is a runtime adjustment',()=>{
  for(const [weapon,id,effect,marker] of [[29,502180,5021451,502121],[30,502190,5021452,502123]]){
    const h=lucius({weapon,skills:[sk(502145,1,weapon===30?40:39),sk(id,2,1)]})
    const base=lineUp41([h])[0]
    assert.equal(base.skills.find(s=>s.id===id).shield.every,3000)
    const exact=applyV41LuciusAidShieldWindow(h,base)
    assert.equal(exact.unit,base)
    assert.equal(exact.reason,null)
    assert.deepEqual(exact.applied,{kind:'lucius-aid-shield-window',basis:'observed-nominal-lucius-aid-shield-window',
      heroId:50021,weapon,skillId:id,skillLv:1,effectId:effect,markerId:marker,fromMs:3000,toMs:3000})
    assert.ok(isV41LuciusAidShieldWindow({...exact.applied,side:0,slot:1}))
    const stock=lineUp4([h])[0]
    assert.equal(stock.skills.find(s=>s.id===id).shield.every,3000)
    // Ordinary V4 compiles the same lifetime, so the rule has nothing to adjust.
    const adjusted=applyV41LuciusAidShieldWindow(h,stock)
    assert.equal(adjusted.unit,stock)
    assert.deepEqual(adjusted.applied,exact.applied)
    for(const every of [3001,7000,21200]){
      const drift=historical(base,id,every)
      const out=applyV41LuciusAidShieldWindow(h,drift)
      assert.equal(out.unit,drift)
      assert.equal(out.applied,null)
      assert.equal(out.reason,'lucius-aid-window-drift')
    }
  }
})

test('wrong-stage carries stay refused although the dictionary carries the corrected lifetime',()=>{
  const early=sk(502180,2,1), late=sk(502190,2,1)
  const cases=[
    ['weapon 29 carrying the EW30 aid',{weapon:29,skills:[sk(502145,1,39),late]},'unverified-lucius-aid-carry'],
    ['weapon 0 carrying the pre-EW30 aid',{weapon:0,skills:[sk(502145,1,30),early]},'unverified-regular-lucius-ew'],
  ]
  for(const [label,fields,reason] of cases){
    const h=lucius(fields), unit=lineUp4([h])[0]
    const out=applyV41LuciusAidShieldWindow(h,unit)
    assert.equal(out.unit,unit,label)
    assert.equal(out.applied,null,label)
    assert.equal(out.reason,reason,label)
    const a={heroes:[h,hero(50007)]}, b={heroes:[hero(50015,[sk(501545,1,30)])]}
    const run=simulate4WithEngine(a,b,model,1,plain)
    assert.deepEqual(run.engineExperiment.applied,[],label)
    assert.deepEqual(withoutMeta(run),nativeAlpha(a,b,model,1,{trace:true}),label)
  }
})

test('a source whose marker and stock lifetimes disagree is still refused',()=>{
  const h=lucius(), unit=lineUp4([h])[0]
  const entry=skillOf(502190), stock=entry.shields, marker=entry.buffs[502123]
  const saved={stock:stock.durationMs, marker:marker.durationMs}
  try{
    marker.durationMs=saved.stock+1
    assert.equal(applyV41LuciusAidShieldWindow(h,unit).reason,'lucius-aid-source-drift')
    marker.durationMs=saved.marker
    stock.durationMs=saved.stock+1
    assert.equal(applyV41LuciusAidShieldWindow(h,unit).reason,'lucius-aid-source-drift')
    marker.durationMs=7000
    stock.durationMs=7000
    assert.equal(applyV41LuciusAidShieldWindow(h,unit).reason,'lucius-aid-source-drift')
  }finally{
    stock.durationMs=saved.stock
    marker.durationMs=saved.marker
  }
  assert.ok(applyV41LuciusAidShieldWindow(h,unit).applied)
})

test('a source missing its shield or its exact marker buff is refused, not thrown',()=>{
  const h=lucius(), unit=lineUp4([h])[0]
  const entry=skillOf(502190), savedShields=entry.shields, savedBuffs=entry.buffs
  try{
    delete entry.shields
    assert.equal(applyV41LuciusAidShieldWindow(h,unit).reason,'lucius-aid-source-drift')
    entry.shields=savedShields
    entry.buffs={502199:{...savedBuffs[502123]}}
    assert.equal(applyV41LuciusAidShieldWindow(h,unit).reason,'lucius-aid-source-drift')
  }finally{
    entry.shields=savedShields
    entry.buffs=savedBuffs
  }
  assert.ok(applyV41LuciusAidShieldWindow(h,unit).applied)
})
