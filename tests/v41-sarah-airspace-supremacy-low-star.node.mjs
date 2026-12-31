// WL-455: Sarah base Airspace Supremacy low-star tiers 502710-502714.
// The five-star 502715 donor, its 10-second ally window and the submax amount
// estimate are unchanged; the projected tiers are V4.1-only skill-table
// estimates of the enemy-branch damage and the ally buff, not of the skill's
// total damage. Counts and values below come from the pinned dictionary rows
// in src/dict/heroskills.js, the fitted 502715 model and the pinned 1.0.328
// lw_buff rows (para bases 0.045/0.070/0.070/0.095/0.095, buff_time 10000),
// re-read with scripts/audit-v41-sarah-airspace-source.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import {builtinModel4,lineUp4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {simulationRulePresentation} from '../src/simulator-rule-notes.js'
import {heroSkills} from '../src/dict/heroskills.js'
import {skillOf} from '../src/skillmodel.js'
import {isSarahAirspaceLowStarReceipt,sarahAirspaceLowStarNotes,sarahAirspaceLowStarFactor,projectV41SarahAirspaceLowStar} from '../src/sim41-sarah-airspace-low-star.js'

const SARAH=50027,FIVE=502715,ALLY=50017,ALLY_NORMAL=501755
const ids=[502710,502711,502712,502713,502714,502715]
const caps=[1,1,5,10,20,30]
const ranks=[1,6,11,16,21,26]
const drs=[1,1.3,1.3,1.7,1.7,2.2]
const dp0s=[0.488,0.635,0.832,1.088,1.425,1.844]
const buffBases=[0.045,0.070,0.070,0.095,0.095,0.12]
const HP=100_000_000
const DONOR_RATIO=1.402
const model={...builtinModel4,cap:25,seed:1397,spread:0,buffs:1,shields:0,scale:0}
const hero=(id,hp=HP)=>({id,hp,unitType:1,weapon:0,gear:[],effects:[{effectId:50015,value:50000}]})
const foe=()=>({
  heroes:[50007,50006,50009,50016,50019].map(id=>hero(id)),
  gorilla:{id:150001,hp:HP,soldiers:500,skills:[],effects:[]}
})
const carryRow=i=>({skillId:ids[i],skillLv:caps[i],slot:2})
const projected=(i,overrides={})=>({heroes:[{...hero(SARAH),level:150,star:ranks[i],skills:[carryRow(i)],...overrides}]})
const eventsOf=(res,i)=>res.trace.filter(e=>e.side===0&&e.heroId===SARAH&&e.skillId===ids[i])
const run=(version,i,overrides={},settings=model)=>eventsOf(
  simulate4WithEngine(projected(i,overrides),foe(),settings,1,{engineVersion:version,trace:true}),i)
const project=(i,overrides={})=>{
  const lineup=projected(i,overrides),raw=lineup.heroes[0]
  return projectV41SarahAirspaceLowStar(raw,lineUp4(lineup)[0],0)
}
const receiptOf=i=>{
  const trial=project(i)
  assert.ok(trial.receipt,'projection receipt for '+ids[i])
  return {...trial.receipt,side:0}
}
// Sarah plus one Aircraft ally whose normal attack keeps hitting through the
// buff window; the ally line-up is identical in every run.
const allyLineup=(i,overrides={})=>({heroes:[
  {...hero(SARAH),level:150,star:ranks[i],skills:[carryRow(i)],...overrides},
  {...hero(ALLY),level:150,star:26,skills:[{skillId:ALLY_NORMAL,skillLv:30,slot:1}]}
]})
const allyHits=(res,from,to)=>res.trace
  .filter(e=>e.side===0&&e.heroId===ALLY&&e.t>from&&e.t<to).map(e=>e.hits[0].damage)
const allyRun=(i,overrides={})=>({res:simulate4WithEngine(allyLineup(i,overrides),foe(),model,1,
  {engineVersion:'v4.1',trace:true}),tier:i})

test('declared dictionary rows match the pinned source for 502710-502715',()=>{
  const source=heroSkills[SARAH].skills
  for(const [i,id] of ids.entries()){
    const r=source.find(s=>s.id===id)
    assert.equal(r.g,502710,String(id))
    assert.equal(r.s??0,i,String(id))
    assert.equal(r.nr,ranks[i],String(id))
    assert.equal(r.ml,caps[i],String(id))
    assert.equal(r.dr,drs[i],String(id))
    assert.equal(r.at,2,String(id))
    assert.equal(r.iv,10000,String(id))
    assert.equal(r.cd,10000,String(id))
    assert.equal(r.rg,50,String(id))
    assert.equal(r.pr,2,String(id))
    assert.equal(r.dt,5,String(id))
    assert.equal(r.bf,String(id),String(id))
    assert.equal(r.tc,'3',String(id))
    assert.equal(r.dp[0][0],dp0s[i],String(id)+' dp0 base')
    // The base family declares no basic attack, child or trigger.
    for(const k of ['na','tt','tp','tg','bc','bp']) assert.equal(r[k],undefined,String(id)+' '+k)
  }
  const measured=skillOf(FIVE)
  assert.deepEqual(measured.heroes,[SARAH])
  assert.equal(measured.firstCastMs,9090)
  assert.equal(measured.intervalMs,9090)
  assert.equal(measured.damageOverAttack.n,281)
  assert.equal(measured.damageOverAttack.median,DONOR_RATIO)
  assert.equal(measured.targetRule,null)
  assert.equal(measured.buffs[FIVE].durationMs,10000)
  assert.equal(measured.buffs[FIVE].effects[75151].value,0.15)
  for(const id of ids.slice(0,5)) assert.equal(skillOf(id),null,String(id))
  // Pinned 1.0.328 has no Sarah exclusive-weapon family: only the four base
  // groups exist, so no EW low-star row can be projected.
  assert.deepEqual([...new Set(source.map(s=>s.g))].sort(),[502700,502710,502720,502730])
})

test('only the fitted five-star carry compiles natively, and it keeps its 9090 ms clock',()=>{
  for(const [i,id] of ids.entries()){
    assert.equal(lineUp4(projected(i))[0].skills.filter(s=>s.id===id).length,i===5?1:0,String(id))
    assert.deepEqual(run('v4',i).map(e=>e.t),i===5?[9090,18180]:[],'v4 '+id)
    if(i===5){
      assert.deepEqual(run('v4.1',i).map(e=>e.t),[9090,18180],'v4.1 '+id)
      assert.equal(run('v4.1',i)[0].hits.length,6,'the donor still reaches all six targets')
    }
  }
})

test('the projected tiers dispatch only in v4.1, on the declared 10000 ms source clock',()=>{
  for(const [i,id] of ids.entries()){
    if(i===5)continue
    assert.deepEqual(run('v4',i),[],'v4 '+id)
    assert.deepEqual(run('v4.1',i).map(e=>e.t),[10000,20000],'v4.1 '+id)
    assert.equal(run('v4.1',i).some(e=>e.t===9090),false,id+' never uses the donor clock')
  }
})

test('a projected tier deals the fitted donor damage times the declared dp0 ratio on every hit',()=>{
  const donor=new Map()
  for(const hit of run('v4.1',5)[0].hits) donor.set(hit.slot,hit.damage)
  assert.equal(donor.size,6,'the donor reaches all five regulars and Gorilla')
  for(const hit of donor.values()) assert.ok(hit>0)
  for(const i of [0,1,2,3,4]){
    const casts=run('v4.1',i)
    assert.ok(casts.length>=1,String(ids[i])+' casts')
    for(const hit of casts[0].hits){
      const expected=donor.get(hit.slot)*dp0s[i]/dp0s[5]
      assert.ok(Number.isFinite(expected)&&expected>0,String(ids[i])+' slot '+hit.slot+' has a donor hit')
      assert.ok(Math.abs(hit.damage-expected)<=Math.abs(expected)*1e-9,
        String(ids[i])+' slot '+hit.slot+' damage '+hit.damage+' vs '+expected)
    }
  }
  // Every tier declares its own dp0 base, so no two tiers share a ratio.
  const damages=ids.slice(0,5).map((id,i)=>run('v4.1',i)[0].hits[0].damage)
  assert.equal(new Set(damages).size,5,'five distinct tier damages')
})

test('a projected tier reaches at most six distinct living targets and never a dead slot',()=>{
  for(const [i,id] of ids.entries()){
    if(i===5)continue
    assert.deepEqual([...run('v4.1',i)[0].hits.map(h=>h.slot)].sort((a,b)=>a-b),[1,2,3,4,5,6],id)
    for(const hit of run('v4.1',i)[0].hits) assert.ok(hit.damage>0,id+' real damage on slot '+hit.slot)
  }
})

test('the projected row carries the star own 10-second ally marker at the lw_buff.para base',()=>{
  for(const [i,id] of ids.entries()){
    if(i===5)continue
    const trial=project(i)
    assert.equal(trial.reason,null,String(id))
    const skill=trial.unit.skills.find(s=>s.id===id)
    assert.ok(skill,String(id))
    assert.equal(skill.at,10000)
    assert.equal(skill.every,10000)
    assert.equal(skill.ratio,DONOR_RATIO*(dp0s[i]/dp0s[5]))
    assert.equal(skill.enemyCount,6)
    assert.equal(skill.gorilla,49)
    assert.equal(skill.rule,null)
    assert.equal(skill.shield,null)
    assert.deepEqual(skill.slots,{1:82,2:86,3:87,4:82,5:88})
    assert.equal(skill.buffs.length,1)
    const marker=skill.buffs[0]
    assert.equal(marker.id,id,'the star own lw_buff row id')
    assert.equal(marker.every,10000,'the confirmed 10-second duration')
    assert.equal(marker.onEnemy,false)
    assert.equal(marker.count,5)
    assert.equal(marker.selfWeight,89)
    assert.ok(marker.slots instanceof Map)
    assert.deepEqual([...marker.slots.entries()],[[1,94],[2,90],[3,83],[4,88],[5,7]])
    assert.ok(marker.effects instanceof Map)
    assert.equal(marker.effects.size,1)
    assert.equal(marker.effects.get(75151),buffBases[i])
  }
})

test('the ally branch reaches an Aircraft ally in the engine and rises with the declared para base',()=>{
  // No carried tactic: the ally baseline. The window is the 10000-20000 ms
  // span after the projected cast at 10000 ms.
  const baseline=allyHits(simulate4WithEngine(allyLineup(0,{skills:[]}),foe(),model,1,
    {engineVersion:'v4.1',trace:true}),10500,19000)
  assert.ok(baseline.length>0,'the ally attacks inside the window')
  const ratios=[]
  for(const i of [0,1,2,3,4,5]){
    const {res}=allyRun(i)
    const casts=res.trace.filter(e=>e.side===0&&e.heroId===SARAH&&e.skillId===ids[i])
    assert.ok(casts.length>=1,String(ids[i])+' casts next to an ally')
    const hits=allyHits(res,10500,19000)
    assert.equal(hits.length,baseline.length,String(ids[i])+' same ally casts')
    for(const hit of hits) assert.ok(hit>baseline[0],String(ids[i])+' ally damage rises inside the window')
    ratios.push(hits[0]/baseline[0])
  }
  // 0.045 < 0.070 = 0.070 < 0.095 = 0.095 < 0.12 (five-star fitted 0.15).
  assert.deepEqual([...ratios].sort((a,b)=>a-b),ratios,'monotone in the declared para base')
  assert.ok(ratios[0]<ratios[1]&&ratios[1]===ratios[2]&&ratios[2]<ratios[3]&&
    ratios[3]===ratios[4]&&ratios[4]<ratios[5],JSON.stringify(ratios))
  // The five-star donor keeps its own fitted 0.15 amount and 9090 ms clock.
  assert.equal(ratios[5],allyHits(simulate4WithEngine(allyLineup(5),foe(),model,1,
    {engineVersion:'v4.1',trace:true}),10500,19000)[0]/baseline[0])
})

test('buffs-off keeps the stock forecast: no projected tier is scheduled',()=>{
  const off={...model,buffs:0}
  for(const [i,id] of ids.entries()){
    if(i===5)continue
    assert.deepEqual(run('v4.1',i,{},off),[],'buffs off '+id)
    const res=simulate4WithEngine(projected(i),foe(),off,1,{engineVersion:'v4.1',trace:true})
    assert.equal(res.engineExperiment.applied.some(isSarahAirspaceLowStarReceipt),false,String(id))
  }
})

test('502714 is the four-star tier: rank 21-25, cap Lv.20, declared dp0 1.425',()=>{
  const receipt=receiptOf(4)
  assert.deepEqual([receipt.skillId,receipt.star,receipt.skillLv,receipt.targetCount,receipt.clockMs],
    [502714,4,20,6,10000])
  assert.equal(receipt.damageRatio,DONOR_RATIO*(1.425/1.844))
  assert.equal(receipt.dp0,1.425)
  assert.equal(receipt.donorDp0,1.844)
  assert.equal(receipt.buffId,502714)
  assert.equal(receipt.buffAmount,0.095)
  assert.equal(receipt.buffDurationMs,10000)
  assert.equal(receipt.donorBuffAmount,0.15)
  assert.equal(receipt.donorDamageSamples,281)
  for(const [overrides,reason] of [
    [{star:20},'unverified-sarah-airspace-low-star-rank'],
    [{star:26},'unverified-sarah-airspace-low-star-rank'],
    [{skills:[{skillId:502714,skillLv:21,slot:2}]},'unverified-sarah-airspace-low-star-skill-level']
  ]){
    const out=project(4,overrides)
    assert.equal(out.receipt,null,JSON.stringify(overrides))
    assert.equal(out.reason,reason,JSON.stringify(overrides))
  }
  for(const star of [21,22,23,24,25]) assert.ok(project(4,{star}).receipt,'star '+star)
})

test('the projected tiers are mutually exclusive with each other and with the five-star row',()=>{
  const competing=[
    [carryRow(0),{skillId:502712,skillLv:5,slot:3}],
    [carryRow(0),{skillId:FIVE,skillLv:30,slot:3}]
  ]
  for(const skills of competing){
    const out=project(0,{skills})
    assert.equal(out.receipt,null,JSON.stringify(skills))
    assert.equal(out.reason,'missing-or-competing-sarah-airspace-low-star-parent',JSON.stringify(skills))
    const res=simulate4WithEngine({heroes:[{...hero(SARAH),level:150,star:1,skills}]},foe(),model,1,
      {engineVersion:'v4.1',trace:true})
    assert.equal(eventsOf(res,0).length,0,JSON.stringify(skills)+' does not dispatch')
  }
  const five=project(5)
  assert.equal(five.receipt,null)
  assert.equal(five.reason,'missing-or-competing-sarah-airspace-low-star-parent')
  // The five-star carry itself still dispatches on its own fitted clock.
  assert.deepEqual(run('v4.1',5).map(e=>e.t),[9090,18180])
})

test('no weapon value qualifies or disqualifies a tier: the pinned source has no Sarah EW family',()=>{
  for(const weapon of [0,1,10,30,-1,1.5,'1',null,undefined]){
    const out=project(0,{weapon})
    assert.ok(out.receipt,'weapon '+String(weapon))
    assert.deepEqual(run('v4.1',0,{weapon}).map(e=>e.t),[10000,20000],'weapon '+String(weapon))
  }
})

test('a contradictory actor, carry shape, level or star abstains',()=>{
  const cases=[
    [{level:0},'unverified-sarah-airspace-low-star-actor'],
    [{unitType:4},'unverified-sarah-airspace-low-star-actor'],
    [{id:50016},'unverified-sarah-airspace-low-star-actor'],
    [{star:26},'unverified-sarah-airspace-low-star-rank'],
    [{star:0},'unverified-sarah-airspace-low-star-rank'],
    [{skills:[{skillId:502710,skillLv:2,slot:2}]},'unverified-sarah-airspace-low-star-skill-level'],
    [{skills:[{skillId:502710,skillLv:1,slot:3}]},'unverified-sarah-airspace-low-star-carry'],
    [{skills:[{skillId:502710,skillLv:1,slot:1}]},'unverified-sarah-airspace-low-star-carry'],
    [{skills:[]},'unverified-sarah-airspace-low-star-carry'],
    [{skills:[{skillId:502710,skillLv:1,slot:2},{skillId:999999,skillLv:1,slot:3}]},'unverified-sarah-airspace-low-star-carry'],
    [{skills:[{skillId:502710,skillLv:1,slot:2},{skillId:502720,skillLv:1,slot:2}]},'unverified-sarah-airspace-low-star-carry']
  ]
  for(const [overrides,reason] of cases){
    const out=project(0,overrides)
    assert.equal(out.receipt,null,JSON.stringify(overrides))
    assert.equal(out.reason,reason,JSON.stringify(overrides))
  }
  // A tier only projects inside its own five ranks: 502711 needs rank 6-10.
  assert.equal(project(1,{star:5}).reason,'unverified-sarah-airspace-low-star-rank')
  assert.equal(project(1,{star:11}).reason,'unverified-sarah-airspace-low-star-rank')
  assert.ok(project(1,{star:6}).receipt)
  assert.ok(project(1,{star:10}).receipt)
})

test('a second call on the same unit abstains (idempotency)',()=>{
  const lineup=projected(2),raw=lineup.heroes[0],unit=lineUp4(lineup)[0]
  const first=projectV41SarahAirspaceLowStar(raw,unit,0)
  assert.equal(first.reason,null)
  const second=projectV41SarahAirspaceLowStar(raw,first.unit,0)
  assert.equal(second.receipt,null)
  assert.equal(second.reason,'sarah-airspace-low-star-parent-already-scheduled')
})

test('sarahAirspaceLowStarFactor scales the declared dp0 base against the five-star dp0 base',()=>{
  for(const [i,id] of ids.entries()){
    assert.equal(sarahAirspaceLowStarFactor(id),i===5?null:dp0s[i]/dp0s[5],String(id))
  }
  assert.equal(sarahAirspaceLowStarFactor(502720),null)
  assert.equal(sarahAirspaceLowStarFactor(999),null)
})

test('isSarahAirspaceLowStarReceipt validates receipt shape and rejects tampered math',()=>{
  const valid=receiptOf(0)
  assert.equal(valid.skillId,502710)
  assert.equal(valid.damageRatio,DONOR_RATIO*(0.488/1.844))
  assert.equal(valid.buffAmount,0.045)
  assert.equal(isSarahAirspaceLowStarReceipt(valid),true)
  assert.equal(isSarahAirspaceLowStarReceipt({...valid,skillId:FIVE}),false)
  assert.equal(isSarahAirspaceLowStarReceipt({...valid,side:2}),false)
  assert.equal(isSarahAirspaceLowStarReceipt({...valid,damageRatioFactor:99}),false)
  assert.equal(isSarahAirspaceLowStarReceipt({...valid,damageRatio:valid.damageRatio*2}),false)
  assert.equal(isSarahAirspaceLowStarReceipt({...valid,donorRatio:2.5989}),false)
  assert.equal(isSarahAirspaceLowStarReceipt({...valid,dp0:1}),false)
  assert.equal(isSarahAirspaceLowStarReceipt({...valid,donorDp0:2.2}),false)
  assert.equal(isSarahAirspaceLowStarReceipt({...valid,targetCount:5}),false)
  assert.equal(isSarahAirspaceLowStarReceipt({...valid,donorDamageSamples:4}),false)
  assert.equal(isSarahAirspaceLowStarReceipt({...valid,clockMs:9090}),false)
  assert.equal(isSarahAirspaceLowStarReceipt({...valid,buffId:502715}),false)
  assert.equal(isSarahAirspaceLowStarReceipt({...valid,buffStat:75152}),false)
  assert.equal(isSarahAirspaceLowStarReceipt({...valid,buffAmount:0.15}),false)
  assert.equal(isSarahAirspaceLowStarReceipt({...valid,buffDurationMs:28444}),false)
  assert.equal(isSarahAirspaceLowStarReceipt({...valid,donorBuffAmount:0.12}),false)
  assert.equal(isSarahAirspaceLowStarReceipt({...valid,skillLv:2}),false)
  assert.equal(isSarahAirspaceLowStarReceipt({...valid,evidence:'report-verified'}),false)
  assert.equal(isSarahAirspaceLowStarReceipt({...valid,reportVerified:true}),false)
  assert.equal(isSarahAirspaceLowStarReceipt({...valid,sourceNote:'forged'}),false)
  assert.equal(isSarahAirspaceLowStarReceipt(null),false)
  // The engine's own applied row is a valid receipt.
  const res=simulate4WithEngine(projected(2),foe(),model,1,{engineVersion:'v4.1',trace:true})
  const applied=res.engineExperiment.applied.filter(r=>r.kind==='sarah-airspace-supremacy-low-star-tactic')
  assert.equal(applied.length,1)
  assert.equal(isSarahAirspaceLowStarReceipt(applied[0]),true)
})

const LIMITS={
  en:['declared dp0 base','lw_buff.para','not the skill total damage','Aircraft-only recipient exclusion','declared 10000 ms source clock','No weapon gate'],
  zh:['声明的 dp0 基数','lw_buff.para','不代表该技能的总伤害','仅限空军的受体排除规则','声明的 10000 ms 源表时钟','不设专武条件'],
  de:['deklarierte dp0-Basis','lw_buff.para','nicht der Gesamtschaden der Fertigkeit','Aircraft-Ausschluss des Empfängers','deklarierte Quell-Takt von 10000 ms','Keine Waffenbedingung']
}

test('sarahAirspaceLowStarNotes produces trilingual output with the tier percentage, the buff and the limits',()=>{
  const receipt=receiptOf(0)
  for(const [lang,heroName,expected] of [['en','Sarah','26.46%'],['zh','萨拉','26.46%'],['de','Sarah','26.46 %']]){
    const notes=sarahAirspaceLowStarNotes([receipt],lang)
    assert.equal(notes.length,1,lang)
    assert.ok(notes[0].startsWith('A '+heroName+' · '),lang+': '+notes[0])
    assert.ok(notes[0].includes(expected),lang+': '+notes[0])
    for(const needle of LIMITS[lang]) assert.ok(notes[0].includes(needle),lang+': '+needle)
  }
  // The five-star row is never a low-star note.
  assert.deepEqual(sarahAirspaceLowStarNotes([{...receipt,skillId:FIVE}],'en'),[])
  assert.deepEqual(sarahAirspaceLowStarNotes([{...receipt,skillId:502720}],'en'),[])
  assert.deepEqual(sarahAirspaceLowStarNotes(undefined,'en'),[])
})

test('the disclosure reaches the rendered simulator rule lists, not only the stored receipt',()=>{
  for(const lang of ['en','zh','de']){
    const note=simulationRulePresentation({engineApplied:[receiptOf(0)]},lang)
    const rendered=[...note.sides[0],...note.sides[1],...note.rest].join('\n')
    assert.equal(note.showScope,true,lang)
    for(const needle of LIMITS[lang]) assert.ok(rendered.includes(needle),lang+': '+needle)
  }
})

test('a five-star carry gains no low-star receipt, and a window receipt only with an amount report',()=>{
  const res=simulate4WithEngine(projected(5),foe(),model,1,{engineVersion:'v4.1',trace:true})
  assert.equal(res.engineExperiment.applied.some(isSarahAirspaceLowStarReceipt),false)
  // The fitted marker already carries the 10 s window and no opened amount report is given, so
  // there is nothing to write and nothing to disclose.
  assert.equal(res.engineExperiment.applied.some(r=>r.kind==='sarah-aircraft-buff-window'),false)
  assert.equal(res.trace.some(e=>e.side===0&&e.heroId===SARAH&&e.skillId===FIVE),true)
})
