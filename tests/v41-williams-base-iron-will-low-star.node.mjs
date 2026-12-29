// WL-WILLIAMS-500713-500714: Williams base Iron Will three- and four-star tiers.
// The fitted five-star 500715 donor, the zero-/one-star estimate
// (sim41-williams-low-iron-will.js), the two-star rule
// (sim41-williams-base-iron-will.js) and the exclusive-weapon families are
// unchanged; the projected tiers are V4.1-only skill-table estimates of a
// buff-only family. Counts and values below come from the pinned dictionary
// rows in src/dict/heroskills.js, the fitted 500715 model and the pinned
// 1.0.328 lw_buff rows (para 75251;0.25;0.005 / 75251;0.35;0.005,
// buff_time 8000), re-read with scripts/audit-v41-williams-iron-will-source.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import {builtinModel4,lineUp4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {simulationRulePresentation} from '../src/simulator-rule-notes.js'
import {heroSkills} from '../src/dict/heroskills.js'
import {skillOf} from '../src/skillmodel.js'
import {isWilliamsBaseIronWillLowStarReceipt,williamsBaseIronWillLowStarNotes,williamsBaseIronWillLowStarDefenseBps,projectV41WilliamsBaseIronWillLowStar} from '../src/sim41-williams-base-iron-will-low-star.js'

const WILLIAMS=50007,FIVE=500715
const ids=[500713,500714,500715]
const ranks=[16,21,26],caps=[10,20,30],bases=[0.25,0.35,0.35],durations=[8,8,10]
const HP=100_000_000
const model={...builtinModel4,cap:25,seed:1397,spread:0,buffs:1,shields:0,scale:0}
// Attacking foes: each carries its own five-star normal from the dictionary.
const normalOf=id=>{const r=heroSkills[id].skills.find(s=>s.na===1&&(s.s??0)===5);return {skillId:r.id,skillLv:r.ml,slot:1}}
const hero=(id,skills=[],extra={})=>({id,hp:HP,unitType:1,weapon:0,gear:[],level:150,star:26,
  effects:[{effectId:50015,value:50000}],skills,...extra})
const foe=()=>({heroes:[50006,50009,50016,50017,50019].map(id=>hero(id,[normalOf(id)])),
  gorilla:{id:150001,hp:HP,soldiers:500,skills:[],effects:[]}})
const carryRow=i=>({skillId:ids[i],skillLv:caps[i],slot:2})
// Williams alone on his side: the projected marker can land on himself.
const projected=(i,overrides={})=>({heroes:[{...hero(WILLIAMS,[carryRow(i)]),star:ranks[i],...overrides}]})
const eventsOf=(res,i)=>res.trace.filter(e=>e.side===0&&e.heroId===WILLIAMS&&e.skillId===ids[i])
const run=(version,i,overrides={},settings=model)=>eventsOf(
  simulate4WithEngine(projected(i,overrides),foe(),settings,1,{engineVersion:version,trace:true}),i)
const project=(i,overrides={})=>{
  const lineup=projected(i,overrides),raw=lineup.heroes[0]
  return projectV41WilliamsBaseIronWillLowStar(raw,lineUp4(lineup)[0],0)
}
const receiptOf=i=>{
  const trial=project(i)
  assert.ok(trial.receipt,'projection receipt for '+ids[i])
  return {...trial.receipt,side:0}
}
// Full five-regular side so the inherited five-slot marker has recipients.
const fullSide=(i,lv,overrides={})=>({heroes:[
  {...hero(WILLIAMS,[{skillId:ids[i],skillLv:lv,slot:2}]),star:ranks[i],...overrides},
  hero(50006),hero(50009),hero(50016),hero(50017)]})
const takenHits=res=>res.trace.filter(e=>e.side===1).flatMap(e=>e.hits.map(h=>({t:e.t,slot:h.slot,damage:h.damage})))
const fullRun=(i,lv)=>takenHits(simulate4WithEngine(fullSide(i,lv),foe(),model,1,{engineVersion:'v4.1',trace:true}))

test('declared dictionary rows match the pinned source for 500713-500715',()=>{
  const source=heroSkills[WILLIAMS].skills
  for(const [i,id] of ids.entries()){
    const r=source.find(s=>s.id===id)
    assert.equal(r.g,500710,String(id))
    assert.equal(r.s??0,i+3,String(id))
    assert.equal(r.nr,ranks[i],String(id))
    assert.equal(r.ml,caps[i],String(id))
    assert.equal(r.dr,1,String(id)+' is buff-only: declared dr stays 1')
    assert.equal(r.at,2,String(id))
    assert.equal(r.iv,10000,String(id))
    assert.equal(r.cd,10000,String(id))
    assert.equal(r.rg,40,String(id))
    assert.equal(r.pr,2,String(id))
    assert.equal(r.dt,5,String(id))
    assert.equal(r.oc,'1',String(id))
    assert.equal(r.bf,String(id),String(id))
    // Stars 3-5 declare no position code; stars 0-2 declare the two-front code.
    assert.equal(r.pc,undefined,String(id)+' pc')
    assert.equal(r.pn,undefined,String(id)+' pn')
    assert.deepEqual(r.dp,[[bases[i],0.005],[durations[i],0]],String(id)+' dp')
    for(const k of ['na','tt','tp','tg','bc','bp']) assert.equal(r[k],undefined,String(id)+' '+k)
  }
  for(const id of [500710,500711,500712]){
    const r=source.find(s=>s.id===id)
    assert.equal(r.pc,'7',String(id));assert.equal(r.pn,'2',String(id))
  }
  const measured=skillOf(FIVE)
  assert.deepEqual(measured.heroes,[WILLIAMS])
  assert.equal(measured.casts,4)
  assert.equal(measured.casters,3)
  assert.equal(measured.castsWithDamage,0)
  assert.equal(measured.hits,0)
  assert.equal(measured.firstCastMs,9090)
  assert.equal(measured.intervalMs,9090)
  assert.equal(measured.damageOverAttack.n,0)
  assert.equal(measured.buffs[FIVE].durationMs,19390)
  assert.equal(measured.buffs[FIVE].perCast,6)
  assert.equal(measured.buffs[FIVE].effects[75251].value,0.5)
  for(const id of ids.slice(0,2)) assert.equal(skillOf(id),null,String(id))
  // The exclusive-weapon tactics that replace the base family are separate rows.
  for(const id of [500750,500770]){
    const r=source.find(s=>s.id===id)
    assert.equal(r.g,id,String(id));assert.equal(r.bf,'500750',String(id))
  }
})

test('only the fitted five-star carry compiles natively, and it keeps its own clock',()=>{
  for(const [i,id] of ids.entries()){
    assert.equal(lineUp4(projected(i))[0].skills.filter(s=>s.id===id).length,i===2?1:0,String(id))
    assert.deepEqual(run('v4',i).map(e=>e.t),i===2?[9090,19090]:[],'v4 '+id)
    if(i===2){
      assert.deepEqual(run('v4.1',i).map(e=>e.t),[9090,19090],'v4.1 '+id)
      assert.equal(run('v4.1',i)[0].hits.length,0,'the donor still deals no damage')
    }
  }
})

test('the projected tiers dispatch only in v4.1, on the declared 10000 ms source clock, without damage',()=>{
  for(const [i,id] of ids.entries()){
    if(i===2)continue
    assert.deepEqual(run('v4',i),[],'v4 '+id)
    const casts=run('v4.1',i)
    assert.deepEqual(casts.map(e=>e.t),[10000,20000],'v4.1 '+id)
    assert.equal(casts.some(e=>e.t===9090),false,id+' never uses the donor clock')
    for(const cast of casts) assert.equal(cast.hits.length,0,id+' has no enemy branch')
  }
})

test('the projected row is buff-only and carries the star own 8-second marker at the declared amount',()=>{
  for(const [i,id] of ids.entries()){
    if(i===2)continue
    const trial=project(i)
    assert.equal(trial.reason,null,String(id))
    const skill=trial.unit.skills.find(s=>s.id===id)
    assert.ok(skill,String(id))
    assert.equal(skill.at,10000)
    assert.equal(skill.every,10000)
    assert.equal(skill.ratio,0)
    assert.equal(skill.enemyCount,0)
    assert.equal(skill.gorilla,0)
    assert.equal(skill.rule,null)
    assert.equal(skill.shield,null)
    assert.deepEqual(skill.slots,{})
    assert.equal(skill.buffs.length,1)
    const marker=skill.buffs[0]
    assert.equal(marker.id,id,'the star own lw_buff row id')
    assert.equal(marker.every,8000,'the declared source duration')
    assert.equal(marker.onEnemy,false)
    // The recipient template is the fitted five-star marker, not a new scope.
    assert.equal(marker.count,5)
    assert.equal(marker.selfWeight,4)
    assert.ok(marker.slots instanceof Map)
    assert.deepEqual([...marker.slots.entries()],[[1,3],[2,1],[3,4],[4,4],[5,4]])
    assert.ok(marker.effects instanceof Map)
    assert.equal(marker.effects.size,1)
    assert.equal(marker.effects.get(75251),(bases[i]*10000+50*caps[i])/10000)
  }
})

test('the amount is the declared intercept plus 0.5 percentage points per carried level',()=>{
  assert.equal(williamsBaseIronWillLowStarDefenseBps(500713,1),2550)
  assert.equal(williamsBaseIronWillLowStarDefenseBps(500713,10),3000)
  assert.equal(williamsBaseIronWillLowStarDefenseBps(500714,1),3550)
  assert.equal(williamsBaseIronWillLowStarDefenseBps(500714,20),4500)
  assert.equal(williamsBaseIronWillLowStarDefenseBps(500713,11),null)
  assert.equal(williamsBaseIronWillLowStarDefenseBps(500714,0),null)
  assert.equal(williamsBaseIronWillLowStarDefenseBps(500714,21),null)
  assert.equal(williamsBaseIronWillLowStarDefenseBps(500715,30),null)
  assert.equal(williamsBaseIronWillLowStarDefenseBps(500712,1),null)
  assert.equal(williamsBaseIronWillLowStarDefenseBps(999,1),null)
  for(const [i,id] of [[0,500713],[1,500714]]){
    for(let lv=1;lv<=caps[i];lv++){
      const out=project(i,{skills:[{skillId:id,skillLv:lv,slot:2}]})
      assert.ok(out.receipt,id+' Lv.'+lv)
      assert.equal(out.receipt.defenseBps,bases[i]*10000+50*lv,id+' Lv.'+lv)
      assert.equal(out.receipt.buffAmount,(bases[i]*10000+50*lv)/10000,id+' Lv.'+lv)
    }
  }
  // The donor fitted 0.5 is never the projected amount.
  for(const i of [0,1]) assert.ok(project(i).receipt.buffAmount<0.5,String(ids[i]))
})

test('in the engine the marker lowers damage taken inside the window, monotonically in the amount, and expires at 8 seconds',()=>{
  const runs=[[0,1],[0,10],[1,1],[1,20]].map(([i,lv])=>({i,lv,bps:bases[i]*10000+50*lv,hits:fullRun(i,lv)}))
  const stock=new Set(runs[0].hits.filter(h=>h.t<10000).map(h=>h.damage))
  assert.ok(stock.size>0,'the foes hit before the first cast')
  // Before the first cast every run is byte-identical: no RNG or target drift.
  for(const run of runs){
    assert.deepEqual(run.hits.filter(h=>h.t<10000),runs[0].hits.filter(h=>h.t<10000),String(run.bps))
  }
  // Inside the window a recipient takes less, and less as the amount rises.
  const inWindow=run=>run.hits.filter(h=>h.t>=10000&&h.t<18000&&h.slot===1).map(h=>h.damage)
  const ordered=[...runs].sort((a,b)=>a.bps-b.bps)
  for(const run of ordered){
    const hits=inWindow(run)
    assert.ok(hits.length>0,'slot 1 is hit inside the window at '+run.bps)
    for(const damage of hits) assert.ok(damage<Math.max(...stock),'reduced at '+run.bps)
  }
  for(let k=1;k<ordered.length;k++){
    assert.ok(inWindow(ordered[k])[0]<inWindow(ordered[k-1])[0],
      ordered[k].bps+' reduces more than '+ordered[k-1].bps)
  }
  // Between 18000 and the next cast at 20000 the marker has expired.
  const gap=runs[0].hits.filter(h=>h.t>=18000&&h.t<20000)
  assert.ok(gap.length>0,'there are hits in the expiry gap')
  for(const hit of gap) assert.ok(stock.has(hit.damage),'stock damage at '+hit.t)
  // The second cast refreshes the marker.
  const second=runs[0].hits.filter(h=>h.t>20000&&h.t<28000&&h.slot===1)
  assert.ok(second.some(h=>h.damage<Math.max(...stock)),'the refreshed marker applies again')
})

test('buffs-off keeps the stock forecast: no projected tier is scheduled',()=>{
  const off={...model,buffs:0}
  for(const [i,id] of ids.entries()){
    if(i===2)continue
    assert.deepEqual(run('v4.1',i,{},off),[],'buffs off '+id)
    const res=simulate4WithEngine(projected(i),foe(),off,1,{engineVersion:'v4.1',trace:true})
    assert.equal(res.engineExperiment.applied.some(isWilliamsBaseIronWillLowStarReceipt),false,String(id))
  }
})

test('500714 is the four-star tier: rank 21-25, cap Lv.20, declared base 0.35',()=>{
  const receipt=receiptOf(1)
  assert.deepEqual([receipt.skillId,receipt.star,receipt.skillLv,receipt.weapon,receipt.recipientCount],
    [500714,4,20,0,5])
  assert.equal(receipt.defenseBps,4500)
  assert.equal(receipt.buffAmount,0.45)
  assert.equal(receipt.buffId,500714)
  assert.equal(receipt.buffStat,75251)
  assert.equal(receipt.buffDurationMs,8000)
  assert.equal(receipt.clockMs,10000)
  assert.equal(receipt.donorBuffAmount,0.5)
  assert.equal(receipt.donorBuffDurationMs,19390)
  for(const [overrides,reason] of [
    [{star:20},'unverified-williams-base-iron-will-low-star-rank'],
    [{star:26},'unverified-williams-base-iron-will-low-star-rank'],
    [{skills:[{skillId:500714,skillLv:21,slot:2}]},'unverified-williams-base-iron-will-low-star-skill-level']
  ]){
    const out=project(1,overrides)
    assert.equal(out.receipt,null,JSON.stringify(overrides))
    assert.equal(out.reason,reason,JSON.stringify(overrides))
  }
  for(const star of [21,22,23,24,25]) assert.ok(project(1,{star}).receipt,'star '+star)
  // 500713 needs rank 16-20 and caps at Lv.10.
  assert.equal(project(0,{star:15}).reason,'unverified-williams-base-iron-will-low-star-rank')
  assert.equal(project(0,{star:21}).reason,'unverified-williams-base-iron-will-low-star-rank')
  assert.ok(project(0,{star:16}).receipt)
  assert.ok(project(0,{star:20}).receipt)
  assert.equal(project(0,{skills:[{skillId:500713,skillLv:11,slot:2}]}).reason,
    'unverified-williams-base-iron-will-low-star-skill-level')
})

test('the base family is kept up to EW9: weapon 0..9 projects, EW10+ and malformed weapon values abstain',()=>{
  for(const weapon of [0,1,5,9]){
    const out=project(0,{weapon})
    assert.ok(out.receipt,'weapon '+weapon)
    assert.equal(out.receipt.weapon,weapon)
    assert.deepEqual(run('v4.1',0,{weapon}).map(e=>e.t),[10000,20000],'weapon '+weapon)
  }
  for(const weapon of [10,20,30,31,-1,1.5,'1',null,undefined]){
    const out=project(0,{weapon})
    assert.equal(out.receipt,null,'weapon '+String(weapon))
    assert.equal(out.reason,'unverified-williams-base-iron-will-low-star-weapon','weapon '+String(weapon))
    assert.deepEqual(run('v4.1',0,{weapon}),[],'weapon '+String(weapon)+' does not dispatch')
    assert.deepEqual(run('v4',0,{weapon}),[],'v4 weapon '+String(weapon))
  }
})

test('the projected tiers are mutually exclusive with each other, the five-star row and the EW tactic families',()=>{
  const competing=[
    [carryRow(0),{skillId:500714,skillLv:20,slot:3}],
    [carryRow(0),{skillId:FIVE,skillLv:30,slot:3}],
    [carryRow(0),{skillId:500750,skillLv:1,slot:3}],
    [carryRow(0),{skillId:500770,skillLv:1,slot:3}]
  ]
  for(const skills of competing){
    const out=project(0,{skills})
    assert.equal(out.receipt,null,JSON.stringify(skills))
    assert.equal(out.reason,'missing-or-competing-williams-base-iron-will-low-star-parent',JSON.stringify(skills))
    const res=simulate4WithEngine({heroes:[{...hero(WILLIAMS,skills),star:16}]},foe(),model,1,
      {engineVersion:'v4.1',trace:true})
    assert.equal(eventsOf(res,0).length,0,JSON.stringify(skills)+' does not dispatch')
  }
  const five=project(2)
  assert.equal(five.receipt,null)
  assert.equal(five.reason,'missing-or-competing-williams-base-iron-will-low-star-parent')
  // The five-star carry itself still dispatches on its own fitted clock.
  assert.deepEqual(run('v4.1',2).map(e=>e.t),[9090,19090])
})

test('the zero-, one- and two-star rows stay with their own estimates and never become low-star receipts',()=>{
  for(const [id,star] of [[500710,1],[500711,6],[500712,11]]){
    const out=project(0,{star,skills:[{skillId:id,skillLv:1,slot:2}]})
    assert.equal(out.receipt,null,String(id))
    assert.equal(out.reason,'missing-or-competing-williams-base-iron-will-low-star-parent',String(id))
    const res=simulate4WithEngine({heroes:[{...hero(WILLIAMS,[{skillId:id,skillLv:1,slot:2}]),star}]},foe(),model,1,
      {engineVersion:'v4.1',trace:true})
    assert.equal(res.engineExperiment.applied.some(isWilliamsBaseIronWillLowStarReceipt),false,String(id))
  }
  // A unit that already compiled a 500710-group skill is never scheduled twice.
  const lineup=projected(0),raw=lineup.heroes[0],unit=lineUp4(lineup)[0]
  const compiled={...unit,skills:[...unit.skills,{id:500712}]}
  const out=projectV41WilliamsBaseIronWillLowStar(raw,compiled,0)
  assert.equal(out.receipt,null)
  assert.equal(out.reason,'williams-base-iron-will-low-star-parent-already-scheduled')
  const ew={...unit,skills:[...unit.skills,{id:500750}]}
  assert.equal(projectV41WilliamsBaseIronWillLowStar(raw,ew,0).reason,
    'williams-base-iron-will-low-star-parent-already-scheduled')
})

test('a contradictory actor, carry shape, level or star abstains',()=>{
  const cases=[
    [{level:0},'unverified-williams-base-iron-will-low-star-actor'],
    [{unitType:4},'unverified-williams-base-iron-will-low-star-actor'],
    [{id:50016},'unverified-williams-base-iron-will-low-star-actor'],
    [{star:26},'unverified-williams-base-iron-will-low-star-rank'],
    [{star:15},'unverified-williams-base-iron-will-low-star-rank'],
    [{skills:[{skillId:500713,skillLv:11,slot:2}]},'unverified-williams-base-iron-will-low-star-skill-level'],
    [{skills:[{skillId:500713,skillLv:1,slot:3}]},'unverified-williams-base-iron-will-low-star-carry'],
    [{skills:[{skillId:500713,skillLv:1,slot:1}]},'unverified-williams-base-iron-will-low-star-carry'],
    [{skills:[]},'unverified-williams-base-iron-will-low-star-carry'],
    [{skills:[{skillId:500713,skillLv:1,slot:2},{skillId:999999,skillLv:1,slot:3}]},'unverified-williams-base-iron-will-low-star-carry'],
    [{skills:[{skillId:500713,skillLv:1,slot:2},{skillId:500720,skillLv:1,slot:2}]},'unverified-williams-base-iron-will-low-star-carry']
  ]
  for(const [overrides,reason] of cases){
    const out=project(0,overrides)
    assert.equal(out.receipt,null,JSON.stringify(overrides))
    assert.equal(out.reason,reason,JSON.stringify(overrides))
  }
})

test('a second call on the same unit abstains (idempotency)',()=>{
  const lineup=projected(0),raw=lineup.heroes[0],unit=lineUp4(lineup)[0]
  const first=projectV41WilliamsBaseIronWillLowStar(raw,unit,0)
  assert.equal(first.reason,null)
  const second=projectV41WilliamsBaseIronWillLowStar(raw,first.unit,0)
  assert.equal(second.receipt,null)
  assert.equal(second.reason,'williams-base-iron-will-low-star-parent-already-scheduled')
})

test('isWilliamsBaseIronWillLowStarReceipt validates receipt shape and rejects tampered math',()=>{
  const valid=receiptOf(0)
  assert.equal(valid.skillId,500713)
  // receiptOf(0) carries the tier cap Lv.10: 0.25 + 0.005 * 10.
  assert.equal(valid.skillLv,10)
  assert.equal(valid.defenseBps,3000)
  assert.equal(valid.buffAmount,0.3)
  assert.equal(isWilliamsBaseIronWillLowStarReceipt(valid),true)
  assert.equal(isWilliamsBaseIronWillLowStarReceipt({...valid,skillId:FIVE}),false)
  assert.equal(isWilliamsBaseIronWillLowStarReceipt({...valid,skillId:500712}),false)
  assert.equal(isWilliamsBaseIronWillLowStarReceipt({...valid,side:2}),false)
  assert.equal(isWilliamsBaseIronWillLowStarReceipt({...valid,defenseBps:2505}),false)
  assert.equal(isWilliamsBaseIronWillLowStarReceipt({...valid,defenseBps:2550}),false)
  assert.equal(isWilliamsBaseIronWillLowStarReceipt({...valid,buffAmount:0.5}),false)
  assert.equal(isWilliamsBaseIronWillLowStarReceipt({...valid,buffId:500715}),false)
  assert.equal(isWilliamsBaseIronWillLowStarReceipt({...valid,buffStat:75151}),false)
  assert.equal(isWilliamsBaseIronWillLowStarReceipt({...valid,buffDurationMs:19390}),false)
  assert.equal(isWilliamsBaseIronWillLowStarReceipt({...valid,clockMs:9090}),false)
  assert.equal(isWilliamsBaseIronWillLowStarReceipt({...valid,recipientCount:2}),false)
  assert.equal(isWilliamsBaseIronWillLowStarReceipt({...valid,donorBuffAmount:0.35}),false)
  assert.equal(isWilliamsBaseIronWillLowStarReceipt({...valid,donorBuffDurationMs:10000}),false)
  assert.equal(isWilliamsBaseIronWillLowStarReceipt({...valid,weapon:10}),false)
  assert.equal(isWilliamsBaseIronWillLowStarReceipt({...valid,skillLv:11}),false)
  assert.equal(isWilliamsBaseIronWillLowStarReceipt({...valid,evidence:'report-verified'}),false)
  assert.equal(isWilliamsBaseIronWillLowStarReceipt({...valid,reportVerified:true}),false)
  assert.equal(isWilliamsBaseIronWillLowStarReceipt({...valid,sourceNote:'forged'}),false)
  assert.equal(isWilliamsBaseIronWillLowStarReceipt(null),false)
  // The engine's own applied row is a valid receipt.
  const res=simulate4WithEngine(projected(1),foe(),model,1,{engineVersion:'v4.1',trace:true})
  const applied=res.engineExperiment.applied.filter(r=>r.kind==='williams-base-iron-will-low-star-tactic')
  assert.equal(applied.length,1)
  assert.equal(isWilliamsBaseIronWillLowStarReceipt(applied[0]),true)
})

const LIMITS={
  en:['lw_buff.para','8000 ms','no damage branch','not independently validated','weapon 0-9','10000 ms source clock'],
  zh:['lw_buff.para','8000 ms','无伤害分支','未经独立验证','专武 0–9 级','10000 ms 源表时钟'],
  de:['lw_buff.para','8000 ms','kein Schadenszweig','nicht unabhängig validiert','Waffe 0-9','10000 ms']
}

test('williamsBaseIronWillLowStarNotes produces trilingual output with the amount and the limits',()=>{
  // Level 1 of the three-star tier: 0.25 + 0.005 * 1.
  const levelOne=project(0,{skills:[{skillId:500713,skillLv:1,slot:2}]})
  assert.ok(levelOne.receipt)
  const receipt={...levelOne.receipt,side:0}
  for(const [lang,heroName,expected] of [['en','Williams','25.5%'],['zh','威廉姆斯','25.5%'],['de','Williams','25,5 %']]){
    const notes=williamsBaseIronWillLowStarNotes([receipt],lang)
    assert.equal(notes.length,1,lang)
    assert.ok(notes[0].startsWith('A '+heroName+' · '),lang+': '+notes[0])
    // The German percent format may separate the number with a no-break space.
    assert.ok(notes[0].includes(expected)||notes[0].includes(expected.replace(' ','\u00a0')),lang+': '+notes[0])
    for(const needle of LIMITS[lang]) assert.ok(notes[0].includes(needle),lang+': '+needle)
  }
  // The five-star row and the other base tiers are never low-star notes.
  assert.deepEqual(williamsBaseIronWillLowStarNotes([{...receipt,skillId:FIVE}],'en'),[])
  assert.deepEqual(williamsBaseIronWillLowStarNotes([{...receipt,skillId:500712}],'en'),[])
  assert.deepEqual(williamsBaseIronWillLowStarNotes(undefined,'en'),[])
})

test('the disclosure reaches the rendered simulator rule lists, not only the stored receipt',()=>{
  for(const lang of ['en','zh','de']){
    const note=simulationRulePresentation({engineApplied:[receiptOf(1)]},lang)
    const rendered=[...note.sides[0],...note.sides[1],...note.rest].join('\n')
    assert.equal(note.showScope,true,lang)
    for(const needle of LIMITS[lang]) assert.ok(rendered.includes(needle),lang+': '+needle)
  }
})
