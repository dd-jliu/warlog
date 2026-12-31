import test from 'node:test'
import assert from 'node:assert/strict'
import { applyV41AdamTeamDefenseWindow,isV41AdamTeamDefenseWindow } from '../src/sim41-adam-team-defense-window.js'
import { v41AdamTeamDefenseWindowNotes } from '../src/sim41-adam-team-defense-output.js'
import { builtinModel4,lineUp4,simulate4 } from '../src/sim4.js'
import { simulate4 as nativeAlpha } from '../src/sim41-core.js'
import { simulate4WithEngine,simulate4AsyncWithEngine } from '../src/sim41.js'

const sk=(skillId,slot=1,skillLv=30)=>({skillId,slot,skillLv})
const hero=(id,skills=[],fields={})=>({id,star:26,skills,hp:100_000_000,soldiers:100,gear:[],
  effects:[{effectId:50015,value:7000},{effectId:75650,value:0}],...fields})
const adam=(level=37,fields={})=>hero(50022,[sk(502255,2,level)],{weapon:29,...fields})
const unit=h=>lineUp4({heroes:[h]})[0]
const baseline={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,cap:25}
const options={trace:true,engineVersion:'v4.1'}
const view=({engineExperiment,...value})=>value
const clock=({side,slot,heroId,skillId,t})=>[side,slot,heroId,skillId,t]
const matches=[[26,8560],[33,8980],[36,9160],[37,9220],[40,9400]]
const hits=r=>r.trace.filter(e=>e.side===1).flatMap(e=>e.hits.map(h=>[e.t,h.slot,h.damage]))

test('only exact existing 502272 lifetime varies by carried skill level; no level effect on Spike Armor or attack clocks',()=>{
 for(const [lv,toMs] of matches){
  const weapon=lv===40?30:29
  const h=adam(lv,{weapon,skills:[sk(502245,1,lv),sk(502255,2,lv),sk(502265,3,lv),sk(502235,4,1)]})
  const u=unit(h), snapshot=unit(h), old=u.skills.find(s=>s.id===502255)
  const out=applyV41AdamTeamDefenseWindow(h,u), changed=out.unit.skills.find(s=>s.id===502255)
  assert.deepEqual(u,snapshot)
  // The compiled marker carries the fitted family's median, 9160 ms. Level 36's window is that
  // median, so it is already exact; every other level is rewritten from 9160 to its window.
  if(toMs===9160){
   assert.equal(out.unit,u)
   assert.equal(out.applied,null)
   assert.equal(out.reason,'adam-team-defense-already-exact')
   continue
  }
  assert.deepEqual(out.applied,{kind:'adam-team-defense-window',basis:'observed-nominal-adam-team-defense-window',
    heroId:50022,skillId:502255,effectId:5022550,markerId:502272,weaponLevel:weapon,skillLevel:lv,fromMs:9160,toMs})
  assert.deepEqual(changed,{...old,buffs:old.buffs.map(b=>b.id===502272?{...b,every:toMs}:b)})
  assert.equal(changed.buffs.find(b=>b.id===502225),old.buffs.find(b=>b.id===502225))
  assert.equal(changed.buffs.find(b=>b.id===502272).effects,old.buffs.find(b=>b.id===502272).effects)
  assert.equal(changed.buffs.find(b=>b.id===502272).slots,old.buffs.find(b=>b.id===502272).slots)
  assert.equal(applyV41AdamTeamDefenseWindow(h,out.unit).reason,'adam-team-defense-already-exact')
 }
})

test('fails closed outside exact weapon range, reported skill levels, known owner/carries, and compiled marker',()=>{
 for(const h of [
  hero(50021,[sk(502255,2,37)],{weapon:29}),adam(37,{weapon:0}),adam(37,{weapon:9}),adam(37,{weapon:31}),
  adam(37,{weapon:undefined}),adam(37,{weapon:'29'}),adam(37,{unitType:4}),adam(37,{hp:0}),
  adam(38),adam(30),adam(0),adam(37,{skills:[sk(502215,2,37)]}),adam(37,{skills:[sk(502254,2,37)]}),
  adam(37,{skills:[sk(502255,2,37),sk(502254,3,37)]}),adam(37,{skills:[sk(502255,2,37),sk(502215,3,37)]}),
  adam(37,{skills:[sk(502255,2,37),sk(502255,3,37)]}),adam(37,{skills:[sk(502255,2,37),sk(502245,2,37)]}),
  adam(37,{skills:[sk(502255,2,37),sk(502515,3,37)]})
 ]) {
   const u=unit(h), result=applyV41AdamTeamDefenseWindow(h,u)
   assert.equal(result.unit,u)
   assert.equal(result.applied,null,JSON.stringify(h))
 }
 for(const change of [
  (_,b,u)=>{u.gorilla=true},(_,b,u)=>{u.slot=6},(_,b,u)=>{u.army='air'},s=>{s.every=1000},s=>{s.ratio=1},
  s=>{s.shield={}},s=>{s.buffs.splice(0,1)},(s,b)=>{b.id=502255},(s,b)=>{b.onEnemy=true},
  (s,b)=>{b.effects=new Map([[75251,.11]])},(s,b)=>{b.effects.set(76050,.137)},(s,b)=>{b.every=18754},
  (s,b)=>{b.slots.delete(1)}
 ]) {
  const h=adam(),u=unit(h),s=u.skills[0],b=s.buffs.find(q=>q.id===502272)
  change(s,b,u)
  const result=applyV41AdamTeamDefenseWindow(h,u)
  assert.equal(result.unit,u)
  assert.equal(result.applied,null)
 }
})

test('the 502272 override and note must agree with the cap for the actual exclusive weapon',async()=>{
 const b={heroes:[hero(50020,[sk(502005)])]}
 const cases=[
  [10,33,8980],[18,36,9160],[21,37,9220],[30,40,9400],
  [10,36,null],[10,40,null],[17,36,null],[20,37,null],[29,40,null],
  [29,38,null] // legal under the cap, but not one of the observed skill levels
 ]
 for(const [weapon,level,toMs] of cases){
  const h=adam(level,{weapon}), a={heroes:[h,hero(50017)]}, u=unit(h)
  const patched=applyV41AdamTeamDefenseWindow(h,u), label=`EW ${weapon}, skill ${level}`
  const publicRun=simulate4WithEngine(a,b,baseline,1,options)
  assert.deepEqual(publicRun,await simulate4AsyncWithEngine(a,b,baseline,1,options,{pause:async()=>{}}),label)
  if(toMs===null){
   assert.equal(patched.unit,u,label)
   assert.equal(patched.applied,null,label)
   assert.deepEqual(publicRun.engineExperiment.applied,[],label)
   assert.deepEqual(view(publicRun),nativeAlpha(a,b,baseline,1,options),label)
  }else if(toMs===9160){
   // Level 36's window is the fitted median the compiled marker already carries.
   assert.equal(patched.unit,u,label)
   assert.equal(patched.applied,null,label)
   assert.equal(patched.reason,'adam-team-defense-already-exact',label)
   assert.deepEqual(publicRun.engineExperiment.applied,[],label)
   assert.deepEqual(view(publicRun),nativeAlpha(a,b,baseline,1,options),label)
  }else{
   assert.equal(patched.applied?.toMs,toMs,label)
   assert.equal(publicRun.engineExperiment.applied[0]?.toMs,toMs,label)
   assert.ok(isV41AdamTeamDefenseWindow(publicRun.engineExperiment.applied[0]),label)
  }
  assert.deepEqual(simulate4WithEngine(a,b,baseline,1,{trace:true,engineVersion:'v4'}),
    simulate4(a,b,baseline,1,{trace:true}),label)
 }
 const legal=applyV41AdamTeamDefenseWindow(adam(40,{weapon:30}),unit(adam(40,{weapon:30}))).applied
 const impossible={...legal,weaponLevel:29,side:0,slot:1}
 assert.equal(isV41AdamTeamDefenseWindow(impossible),false)
 assert.deepEqual(v41AdamTeamDefenseWindowNotes([impossible],'en'),[])
})

function pair(lv,cap,shots,{kill=false,seed=1397}={}){
 const x={heroes:[adam(lv,kill?{hp:10000}:{}),hero(50017)]}, y={heroes:[hero(50010,[sk(501005)])]}
 const stock=lineUp4(x), opponent=lineUp4(y), [incoming]=opponent[0].skills
 const nativeShot=(at,slot,ratio)=>({...incoming,at,every:Infinity,ratio,slots:{[slot]:1},gorilla:0,
   state:{dealt:1,taken:1,staticDealt:1,countered:0},rule:null})
 opponent[0].skills=shots.map(t=>nativeShot(t,2,1))
 if(kill)opponent[0].skills.unshift(nativeShot(16000,1,10))
 const changed=applyV41AdamTeamDefenseWindow(x.heroes[0],stock[0]).unit
 const exec=left=>nativeAlpha(x,y,{...baseline,seed,cap},1,{...options,demoLineups:[left,opponent]})
 return {stock:exec(stock),trial:exec([changed,stock[1]])}
}
test('real scheduler reads only the new nominal marker cutoff, not a new offense, enable, or adjusted cadence',()=>{
 for(const seed of [1397,2137,3929,7907]){
   const gap=pair(26,18.181,[17649,17650,18179,18181],{seed})
   const before=hits(gap.stock),after=hits(gap.trial)
   assert.deepEqual(gap.stock.trace.map(clock),gap.trial.trace.map(clock))
   assert.deepEqual(after.map(([t])=>t),[17649,17650,18179,18181])
   assert.equal(after[0][2],before[0][2])
   assert.equal(after[3][2],before[3][2])
   for(const i of [1,2])assert.ok(Math.abs(after[i][2]/before[i][2]-Math.pow(.9,-.098))<1e-12)
   const level37=pair(37,18.31,[18309,18310],{kill:true,seed})
   assert.deepEqual(level37.trial.trace.filter(e=>e.heroId===50022).map(e=>e.t),[9090])
   // Level 37: the fitted median (9160 ms) expires at 18250, the nominal window (9220 ms) at
   // 18310, so the rewrite now keeps the marker alive one hit longer instead of shortening it.
   const [first,cut]=hits(level37.trial).slice(1)
   const [pre,post]=hits(level37.stock).slice(1)
   assert.ok(Math.abs(first[2]/pre[2]-Math.pow(.9,.098))<1e-12)
   assert.deepEqual(cut,post)
   // Without the kill the 18180 regrant covers both hits in either run, so the two agree.
   const refreshed=pair(37,18.31,[18309,18310],{seed})
   assert.deepEqual(refreshed.trial,refreshed.stock)
 }
})

test('ordinary real selected-lineup path engages without report ID; same seed, first changed hit at 18 seconds',async()=>{
 const b={heroes:[hero(50020,[sk(502005)])]}
 const a=lv=>({heroes:[adam(lv),hero(50017)]})
 for(const seed of [1397,2137,3929,7907]){
  const m={...baseline,seed}
  const old=nativeAlpha(a(26),b,m,1,options)
  const next=simulate4WithEngine(a(26),b,m,1,options)
  assert.equal(next.engineExperiment.applied.length,1)
  assert.ok(isV41AdamTeamDefenseWindow(next.engineExperiment.applied[0]))
  assert.deepEqual(next.trace.map(clock),old.trace.map(clock))
  // Level 26: the window moves from the fitted 9160 ms (expires 18250) to 8560 ms (expires
  // 17650), so the first changed hit is the first one landing in between.
  const i=next.trace.findIndex((e,i)=>JSON.stringify(e)!==JSON.stringify(old.trace[i]))
  assert.ok(next.trace[i].t>=17650&&next.trace[i].t<18250,next.trace[i].t)
  assert.ok(next.trace[i].hits[0].damage>old.trace[i].hits[0].damage)
  const high=simulate4WithEngine(a(37),b,m,1,options)
  assert.deepEqual(view(high),nativeAlpha(a(37),b,m,1,options))
 }
 const m={...baseline,seed:1397}
 const off=simulate4WithEngine(a(26),b,{...m,buffs:0},1,options)
 assert.deepEqual(off.engineExperiment.applied,[])
 assert.deepEqual(view(off),nativeAlpha(a(26),b,{...m,buffs:0},1,options))
 assert.deepEqual(simulate4WithEngine(a(26),b,m,1,{trace:true}),simulate4(a(26),b,m,1,{trace:true}))
 const reverse=simulate4WithEngine(b,a(26),m,19,options),progress=[]
 assert.equal(reverse.engineExperiment.applied[0].side,1)
 assert.deepEqual(reverse,await simulate4AsyncWithEngine(b,a(26),m,19,options,{onProgress:n=>progress.push(n),pause:async()=>{}}))
 assert.equal(progress.at(-1),19)
})

test('new result note coexists with Sarah, McGregor and Scarlett and renders the level-specific interval in all languages',()=>{
 const a={heroes:[adam(),hero(50027,[sk(502715)]),hero(50013,[sk(501362,3,1)],{weapon:30}),hero(50026,[sk(502615)])]}
 const b={heroes:[hero(50020,[sk(502005)])]}
 const r=simulate4WithEngine(a,b,{...baseline,shields:1},1,options)
 // The Sarah, McGregor and Scarlett windows are already exact in the corrected dictionary; only
 // the Adam window (level 37: 9160 -> 9220) and the Scarlett self-shield share still apply.
 assert.deepEqual(r.engineExperiment.applied.map(row=>row.kind),[
   'adam-team-defense-window','scarlett-self-shield-share-excluded'])
 const rows=r.engineExperiment.applied
 for(const [lang,re] of [['zh',/团队防御增益在生效后持续 9\.22 秒/],['en',/team defense buff lasts 9\.22 seconds/],['de',/Team-Verteidigungsbonus gewährt, hält er 9,22 Sekunden/]]){
  const notes=v41AdamTeamDefenseWindowNotes(rows,lang)
  assert.equal(notes.length,1)
  assert.match(notes[0],re)
 }
 assert.deepEqual(v41AdamTeamDefenseWindowNotes(rows,'constructor'),v41AdamTeamDefenseWindowNotes(rows,'en'))
 assert.deepEqual(v41AdamTeamDefenseWindowNotes([{...rows[0],markerId:502255}], 'en'),[])
})

test('a compiled marker carrying another family lifetime is repaired to the level window; a non-member is refused',()=>{
 for(const [lv,toMs] of matches){
  // The exclusive-weapon cap decides which skill levels are legal: EW29 tops
  // out at level 39, so level 40 needs EW30.
  const weapon=lv===40?30:29
  const h=adam(lv,{weapon,skills:[sk(502245,1,lv),sk(502255,2,lv),sk(502265,3,lv),sk(502235,4,1)]})
  const u=unit(h)
  // Another member of the fitted family (the level-26 or level-33 lifetime), not the carried
  // level's, and still a value the fitted row shows.
  const other=lv===26?8980:8560
  const legacy={...u,skills:u.skills.map(s=>s.id===502255
    ?{...s,buffs:s.buffs.map(b=>b.id===502272?{...b,every:other}:b)}:s)}
  const snapshot=structuredClone(legacy)
  const out=applyV41AdamTeamDefenseWindow(h,legacy)
  const fixed=out.unit.skills.find(s=>s.id===502255)
  assert.deepEqual(legacy,snapshot)
  assert.deepEqual(out.applied,{kind:'adam-team-defense-window',basis:'observed-nominal-adam-team-defense-window',
    heroId:50022,skillId:502255,effectId:5022550,markerId:502272,weaponLevel:weapon,skillLevel:lv,fromMs:other,toMs})
  assert.equal(out.reason,null)
  assert.equal(fixed.buffs.find(b=>b.id===502272).every,toMs)
  // Compare every unchanged field against the input.
  const legacySkill=legacy.skills.find(s=>s.id===502255)
  assert.deepEqual(fixed,{...legacySkill,buffs:legacySkill.buffs.map(b=>b.id===502272?{...b,every:toMs}:b)})
  // A lifetime the fitted family does not contain (the old expiry artefact 18754) is drift.
  const drifted={...u,skills:u.skills.map(s=>s.id===502255
    ?{...s,buffs:s.buffs.map(b=>b.id===502272?{...b,every:18754}:b)}:s)}
  const refused=applyV41AdamTeamDefenseWindow(h,drifted)
  assert.equal(refused.unit,drifted)
  assert.equal(refused.applied,null)
  assert.equal(refused.reason,'adam-team-defense-window-drift')
 }
 // The historical-dictionary path must fail closed on a contradictory pair:
 // EW29 tops out at skill level 39, so a level-40 carry is never rewritten.
 const illegal=adam(40,{weapon:29,skills:[sk(502245,1,40),sk(502255,2,40),sk(502265,3,40),sk(502235,4,1)]})
 const stock=unit(illegal)
 const drifted={...stock,skills:stock.skills.map(s=>s.id===502255
   ?{...s,buffs:s.buffs.map(b=>b.id===502272?{...b,every:18754}:b)}:s)}
 const snapshot=structuredClone(drifted)
 for(const candidate of [drifted,{...drifted,skills:drifted.skills.map(s=>s.id===502255
   ?{...s,buffs:s.buffs.map(b=>b.id===502272?{...b,every:9400}:b)}:s)}]){
  const rejected=applyV41AdamTeamDefenseWindow(illegal,candidate)
  assert.equal(rejected.unit,candidate)
  assert.equal(rejected.applied,null)
  assert.equal(rejected.reason,'unverified-adam-team-defense-carry')
 }
 assert.deepEqual(drifted,snapshot)
})
