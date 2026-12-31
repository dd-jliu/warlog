import test from 'node:test'
import assert from 'node:assert/strict'
import { applyV41SarahAllyWindow,isV41SarahAllyWindow } from '../src/sim41-sarah-ally-window.js'
import { v41SarahAllyWindowNotes } from '../src/sim41-sarah-ally-output.js'
import { builtinModel4,lineUp4,simulate4 } from '../src/sim4.js'
import { simulate4 as nativeAlpha } from '../src/sim41-core.js'
import { simulate4WithEngine,simulate4AsyncWithEngine } from '../src/sim41.js'

const sk = (skillId,slot=1,skillLv=30) => ({skillId,slot,skillLv})
const hero = (id,skills=[],fields={}) => ({
  id,skills,hp:100_000_000,soldiers:100,gear:[],
  effects:[{effectId:50015,value:7000},{effectId:75650,value:0}],...fields
})
const sarah = fields => hero(50027,[sk(502715)],fields)
const ordinary = h => { const side={heroes:[h]}; return lineUp4(side)[0] }
const view = (r) => {const {engineExperiment,...value}=r; return value}
const normalized = ({side,slot,heroId,skillId,t}) => [side,slot,heroId,skillId,t]
const alpha = {trace:true,engineVersion:'v4.1'}
const model = {...builtinModel4,buffs:1,scale:0,defScale:0,counter:0,shields:0,spread:0,cap:25}

test('the existing exact ally marker already carries the 10s window; nothing is copied or changed',()=>{
  const h=sarah({skills:[sk(502705),sk(502715,2),sk(502725,3),sk(502735,4)]})
  const u=ordinary(h), snapshot=ordinary(h), h0=structuredClone(h)
  const old=u.skills.find(s=>s.id===502715), result=applyV41SarahAllyWindow(h,u)
  assert.deepEqual(u,snapshot)
  assert.deepEqual(h,h0)
  // The fitted 502715 lifetime is 10000 ms, the nominal window itself.
  assert.equal(old.buffs[0].every,10000)
  assert.equal(result.unit,u)
  assert.equal(result.applied,null)
  assert.equal(result.reason,'sarah-ally-window-already-exact')
  assert.ok(isV41SarahAllyWindow({kind:'sarah-aircraft-buff-window',basis:'observed-nominal-sarah-aircraft-window',
    heroId:50027,skillId:502715,effectId:5027150,markerId:502715,fromMs:10000,toMs:10000,side:0,slot:1}))
  assert.ok(!isV41SarahAllyWindow({kind:'sarah-aircraft-buff-window',basis:'observed-nominal-sarah-aircraft-window',
    heroId:50027,skillId:502715,effectId:5027150,markerId:502715,fromMs:28444,toMs:10000,side:0,slot:1}))
})

test('conflicting carried variants, owner, unit role, level, slot or compiled branch fail closed',()=>{
  for (const h of [
    hero(40019,[sk(502715)]),hero(50026,[sk(502715)]),sarah({unitType:4}),sarah({hp:0}),
    sarah({skills:[sk(502714)]}),sarah({skills:[sk(502705),sk(502735,2)]}),
    sarah({skills:[sk(502715),sk(502715,2)]}),sarah({skills:[sk(502715),sk(502714,2)]}),
    sarah({skills:[sk(502715),sk(502705)]}),sarah({skills:[sk(502715,1,0)]}),
    sarah({skills:[sk(502715),sk(502515,2)]})
  ]) {
    const u=ordinary(h)
    const result=applyV41SarahAllyWindow(h,u)
    assert.equal(result.unit,u)
    assert.equal(result.applied,null,JSON.stringify(h))
  }
  assert.equal(applyV41SarahAllyWindow(sarah(),undefined).applied,null)
  for(const change of [
    (s,b,u)=>{u.slot=6}, (s,b,u)=>{u.gorilla=true}, (s,b,u)=>{u.army='tank'},
    s=>{s.every=10000},s=>{s.ratio=0},s=>{s.enemyCount=0},s=>{s.buffs=[]},s=>{s.buffs.push(s.buffs[0])},
    (s,b)=>{b.every=9999},(s,b)=>{b.id=5027151},(s,b)=>{b.onEnemy=true},
    (s,b)=>{b.effects=new Map([[75150,.15]])},(s,b)=>{b.effects.set(75151,.12)},
    (s,b)=>{b.effects.set(75650,.15)}
  ]) {
    const h=sarah(),u=ordinary(h)
    change(u.skills[0],u.skills[0].buffs[0],u)
    const out=applyV41SarahAllyWindow(h,u)
    assert.equal(out.unit,u)
    assert.equal(out.applied,null)
  }
})

test('actual core expires at application+10000 ms and not one millisecond earlier; a living caster refreshes',()=>{
 const cut={...model,cap:19.09,seed:1397}
 const af=(durable)=>({heroes:[sarah({hp:durable?100_000_000:20000}),hero(50017,[sk(501755)])]})
 const b={heroes:[hero(50010,[sk(501005)],{effects:[{effectId:50015,value:1_000_000}]})]}
 for(const durable of [false,true]) {
   const a=af(durable)
   const left=lineUp4(a), right=lineUp4(b)
   left[1].skills=left[1].skills.map(s=>({...s,at:19089,every:1}))
   right[0].skills=right[0].skills.map(s=>({...s,at:16000,every:Infinity,ratio:1,slots:{1:1},gorilla:0,rule:null}))
   const {unit}=applyV41SarahAllyWindow(a.heroes[0],left[0])
   assert.equal(unit,left[0])
   const run=l=>nativeAlpha(a,b,cut,1,{trace:true,demoLineups:[l,right]})
   const old=run(left), next=run([unit,left[1]])
   assert.deepEqual(next,old)
   assert.deepEqual(next.trace.map(normalized),old.trace.map(normalized))
   const hits=r=>r.trace.filter(e=>e.heroId===50017).flatMap(e=>e.hits.map(h=>[e.t,h.damage]))
   const first=hits(old)[0]
   assert.equal(first[0],19089)
   const [t,dmg]=hits(old)[1]
   assert.equal(t,19090)
   if (durable) {
     // The living caster regrants at 18180, so the 19090 hit is buffed too.
     assert.equal(dmg,first[1])
     assert.deepEqual(next.trace.filter(e=>e.heroId===50027).map(e=>e.t),[9090,18180])
   } else {
     // The fitted marker is the 10 s window itself: live at 19089, gone at 19090.
     assert.ok(Math.abs(dmg/first[1]-Math.pow(1.15,-.653)) < 1e-12)
     assert.deepEqual(next.trace.filter(e=>e.heroId===50027).map(e=>e.t),[9090])
     assert.equal(next.trace.find(e=>e.t===16000).hp[0][0],0)
   }
 }
})

test('ordinary selected lineups without a report ID use the narrower rule on both seats; sync and async agree',async()=>{
 const a={heroes:[sarah({hp:12000}),hero(50017,[sk(501755)])]},b={heroes:[hero(50020,[sk(502005)])]}
 for(const [seed,firstDiff] of [[1397,19575],[2137,19575],[3929,null],[7907,19575]]) {
   const m={...model,seed}
   const control=nativeAlpha(a,b,m,1,alpha),next=simulate4WithEngine(a,b,m,1,alpha)
   // Already exact in the corrected dictionary: the selected engine is the native one, seed for
   // seed, and applies no window rule.
   assert.deepEqual(next.engineExperiment.applied,[])
   assert.deepEqual(view(next),control)
   assert.deepEqual(simulate4WithEngine(a,b,m,1,{trace:true}),simulate4(a,b,m,1,{trace:true}))
 }
 const v=simulate4WithEngine(b,a,model,19,alpha), progress=[]
 assert.deepEqual(v.engineExperiment.applied,[])
 assert.deepEqual(view(v),nativeAlpha(b,a,model,19,alpha))
 const p=await simulate4AsyncWithEngine(b,a,model,19,alpha,{onProgress:n=>progress.push(n),pause:async()=>{}})
 assert.deepEqual(p,v)
 assert.equal(progress.at(-1),19)
 const noBuff={...model,buffs:0}
 const off=simulate4WithEngine(a,b,noBuff,1,alpha)
 assert.deepEqual(off.engineExperiment.applied,[])
 assert.deepEqual(view(off),simulate4(a,b,noBuff,1,{trace:true}))
})

test('unrelated lineups, including both Scarlett ally paths, keep exactly the preexisting Alpha behavior',()=>{
 const a={heroes:[hero(50026,[sk(502615),sk(502625,2)]),hero(50017,[sk(501755)])]}
 const b={heroes:[hero(50020,[sk(502005)])]}
 assert.deepEqual(view(simulate4WithEngine(a,b,model,1,alpha)),nativeAlpha(a,b,model,1,alpha))
 const noTactic={heroes:[sarah({skills:[sk(502705),sk(502725,2),sk(502735,3)]}),...a.heroes]}
 assert.deepEqual(view(simulate4WithEngine(noTactic,b,model,1,alpha)),nativeAlpha(noTactic,b,model,1,alpha))
})

test('result notes localize the window and do not call it an opening correction',()=>{
 const row={kind:'sarah-aircraft-buff-window',basis:'observed-nominal-sarah-aircraft-window',
  heroId:50027,skillId:502715,effectId:5027150,markerId:502715,fromMs:10000,toMs:10000,side:1,slot:2}
 const forged={...row,effectId:5027151}
 assert.ok(isV41SarahAllyWindow(row))
 assert.ok(!isV41SarahAllyWindow(forged))
 for(const [lang,regex] of [['zh',/B .*生效后持续 10 秒/],['en',/B .*When applied, the Aircraft ally attack buff lasts 10 seconds/],
   ['de',/B .*für Luftwaffen-Verbündete gewährt, hält er 10 Sekunden/]]) {
   const lines=v41SarahAllyWindowNotes([forged,row],lang)
   assert.equal(lines.length,1)
   assert.match(lines[0],regex)
 }
 assert.deepEqual(v41SarahAllyWindowNotes([row],'constructor'),v41SarahAllyWindowNotes([row],'en'))
})
