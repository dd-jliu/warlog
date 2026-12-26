import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { builtinModel4, lineUp4, simulate4 } from '../src/sim4.js'
import { simulate4 as nativeAlpha } from '../src/sim41-core.js'
import { makeV41DemoPair, simulate4WithEngine, simulate4AsyncWithEngine } from '../src/sim41.js'
import { applyV41WilliamsOverwhelmSuppression, isV41WilliamsOverwhelmSuppression } from '../src/sim41-williams-overwhelm-clock.js'
import { simulationScheduleStatus, v41WilliamsOverwhelmNotes } from '../src/sim41-basic-star-output.js'
import { isSimulatorOpeningClock, simulatorResultHtml, SIMULATOR_BATTLE_COUNT } from '../src/simulator-result.js'
import { simulationRulePresentation } from '../src/simulator-rule-notes.js'
import { attributeRules, classify } from '../scripts/attribute-v41-rules.mjs'
import { read } from '../src/read.js'
import { parsePlayers, restoreSimulationInputs, toPlayer } from '../src/players.js'

const HERO = 50007, NORMAL = 500745, CHILD = 500780
const KIND = 'williams-overwhelm-clock-suppression'
const carry = (skillId,slot,skillLv) => ({skillId,slot,skillLv})
const hero = (id,skills=[],fields={}) => ({id,skills,hp:100_000_000,soldiers:100,gear:[],
  effects:[{effectId:50015,value:10_000}],...fields})
const williams = (fields={}) => hero(HERO,[carry(NORMAL,1,33),carry(CHILD,2,1)],{weapon:10,star:26,...fields})
const pair = (w=williams()) => [{heroes:[w,hero(50006)]},{heroes:[hero(50019),hero(50022)]}]
const model = {...builtinModel4,buffs:0,counter:0,defScale:0,scale:0,spread:.23,cap:5.5,seed:1397}
const opts = {trace:true,engineVersion:'v4.1'}
const plain = ({engineExperiment,...value}) => value
const info = out => out.engineExperiment.applied.filter(isV41WilliamsOverwhelmSuppression)
const compiledChild = unit => unit.skills.find(s=>s.id===CHILD)
const paid = out => out.trace.filter(e=>e.skillId===NORMAL).map(e=>[e.t,e.hits[0].slot,e.hits[0].damage])
const clocks = out => out.trace.filter(e=>e.skillId!==CHILD).map(e=>[e.heroId,e.skillId,e.t])

test('exact explicit weapon stages only remove the stock child; Iron Will, native casts and input stay intact',()=>{
  for (const [weapon,normalLevel,tactic] of [[1,30,500715],[9,33,500715],[10,33,500755],[29,39,500755],[30,40,500775]]) {
    const raw=williams({weapon,unitType:1,rankLv:26,weaponLevel:weapon,awakenLv:0,
      skills:[{...carry(NORMAL,1,normalLevel),pvpEffectId:5007050},{...carry(CHILD,2,1),pvpEffectId:5007800},
        carry(tactic,3,normalLevel),carry(500725,4,normalLevel),carry(500735,5,1),
        ...(weapon>=20?[carry(500760,6,1)]:[])]})
    const unit=lineUp4(pair(raw)[0])[0], before=unit.skills.slice()
    const result=applyV41WilliamsOverwhelmSuppression(raw,unit)
    assert.ok(result.applied)
    assert.deepEqual(result.unit,{...unit,skills:before.filter(s=>s.id!==CHILD)})
    assert.deepEqual(unit.skills,before)
    assert.equal(result.unit.skills[0],before[0])
    assert.equal(result.unit.skills.find(s=>s.id===tactic),before.find(s=>s.id===tactic))
    assert.ok(isV41WilliamsOverwhelmSuppression({...result.applied, side:0, slot:1}))
  }
})

test('malformed, unsupported, or competing inputs keep the exact unmodified Alpha',()=>{
  const base=(...more)=>[carry(NORMAL,1,33),carry(CHILD,2,1),...more]
  for(const raw of [
    williams({weapon:0}),williams({weapon:undefined}),williams({weapon:'10'}),williams({weapon:31}),
    williams({weapon:9,weaponLevel:10}),williams({weapon:1}),williams({hp:0}),
    williams({star:5}),williams({rankLv:25}),williams({unitType:4}),
    williams({skills:[carry(CHILD,2,1)]}),williams({skills:[carry(500744,1,20),carry(CHILD,2,1)]}),
    williams({skills:[carry(500705,1,30),carry(CHILD,2,1)]}),
    williams({skills:base(carry(500705,3,30))}),williams({skills:base(carry(507780,3,1))}),
    williams({skills:base(carry(CHILD,3,1))}),williams({skills:base(carry(500735,1,30))}),
    williams({skills:base(carry(500760,3,1))}),williams({skills:base(carry(500790,3,1))}),
    williams({skills:base(carry(500715,3,30))}),williams({skills:base(carry(500775,3,30))}),
    williams({weapon:30,skills:base(carry(500755,3,30))}),
    williams({skills:[carry(NORMAL,1,33),carry(CHILD,2,2)]}),
    williams({skills:[carry(NORMAL,1,33),{...carry(CHILD,2,1),pvpEffectId:5007810}]}),
    hero(50006,base(),{weapon:10,star:26})
  ]){
    const p=pair(raw), unit=lineUp4(p[0])[0], out=simulate4WithEngine(...p,model,1,opts)
    assert.equal(applyV41WilliamsOverwhelmSuppression(raw,unit).unit,unit)
    assert.equal(info(out).length,0)
    assert.deepEqual(plain(out),nativeAlpha(...p,model,1,opts))
  }
})

test('every carried same-stage tactic and armor companion obeys the correct weapon cap',()=>{
  for (const [weapon,cap,tactic] of [[1,30,500715],[9,33,500715],[10,33,500755],[29,39,500755],[30,40,500775]]) {
    for (const [id,label] of [[tactic,'tactic'],[500725,'armor']]) {
      for (const level of [cap,cap+1,0,1.5,String(cap)]) {
        const raw=williams({weapon,skills:[carry(NORMAL,1,cap),carry(CHILD,5,1),carry(id,3,level)]})
        const p=pair(raw), out=simulate4WithEngine(...p,model,1,opts), expected=level===cap
        assert.equal(info(out).length,Number(expected),'EW'+weapon+' '+label+' '+JSON.stringify(level))
        if (!expected) assert.deepEqual(plain(out),nativeAlpha(...p,model,1,opts))
      }
    }
  }
  for (const skills of [
    [carry(500752,2,5)], // the same tactic family does not attest the exact five-star row
    [carry(500724,3,20)], [carry(500735,4,2)],
    [carry(500735,4,1),carry(500734,6,1)] // one group cannot claim two different variants
  ]) {
    const raw=williams({skills:[carry(NORMAL,1,33),carry(CHILD,5,1),...skills]})
    const p=pair(raw), out=simulate4WithEngine(...p,model,1,opts)
    assert.equal(info(out).length,0,JSON.stringify(skills))
    assert.deepEqual(plain(out),nativeAlpha(...p,model,1,opts))
  }
  const p=pair(williams({weapon:20,skills:[carry(NORMAL,1,36),carry(CHILD,5,1),carry(500760,6,2)]}))
  const out=simulate4WithEngine(...p,model,1,opts)
  assert.equal(info(out).length,0)
  assert.deepEqual(plain(out),nativeAlpha(...p,model,1,opts))
})

function varint(value) {
  let n=BigInt(value)
  const bytes=[]
  while(n>=128n){bytes.push(Number(n&127n)|128);n>>=7n}
  return Buffer.from([...bytes,Number(n)])
}
const vint=(tag,n)=>Buffer.concat([varint(tag*8),varint(n)])
const len=(tag,...chunks)=>{
  const body=Buffer.concat(chunks)
  return Buffer.concat([varint(tag*8+2),varint(body.length),body])
}
const float=(tag,n)=>{
  const bytes=Buffer.alloc(4)
  bytes.writeFloatLE(n)
  return Buffer.concat([varint(tag*8+5),bytes])
}
const wireSkill=({skillId,slot,skillLv})=>len(5,vint(1,skillId),vint(2,skillLv),vint(3,slot))
const wirePlayer=j=>len(6,len(1,
  len(1,Buffer.from('synthetic-'+j)),len(2,Buffer.from('Fixture '+j)),vint(5,1)),vint(6,1_000_000))
function openedFixture(awakening,tacticLevel=33) {
  const ids=[HERO,50006,50009,50016,50015,50019,50022,50021,50008,50013]
  const units=ids.map((id,i)=>len(8,vint(1,id),vint(2,150),vint(3,i+1),
    ...(i===0?[carry(NORMAL,1,33),carry(500755,2,tacticLevel),
      carry(500725,3,33),carry(500735,4,1),carry(CHILD,5,1)].map(wireSkill)
      :i===5?[wireSkill(carry(501905,1,30))]:[]),
    len(6,vint(1,50015),float(2,10_000)),vint(7,100_000_000),vint(9,100_000_000),
    vint(10,26),vint(13,100),vint(16,1),vint(18,i===0?10:0),
    ...(i===0&&awakening!==undefined?[vint(25,awakening)]:[])))
  // Deliberately no result, terminal HP, stat, actions or real player IDs.
  return read(Buffer.concat([vint(1,'1111111111111111111'),vint(2,8),wirePlayer(0),wirePlayer(1),...units,vint(20,8)]))
}
function selectedFixture(opened) {
  const projected=[toPlayer(opened,0),toPlayer(opened,1)]
  assert.ok(projected.every(side=>side.heroes.every(hero=>!Object.hasOwn(hero,'awakenLv'))))
  assert.deepEqual(projected[0].heroes[0].reportHp,{opening:'100000000',max:'100000000'})
  // Exercise restored legacy snapshots, not only a same-realm raw test object.
  const legacy=projected.map(side=>({...side,heroes:side.heroes.map(({reportHp,...hero})=>hero)}))
  const selected=parsePlayers(JSON.stringify({players:legacy}),{snapshots:true})
    .map(side=>restoreSimulationInputs(side,opened))
  assert.deepEqual(selected.map(s=>s.heroes.map(h=>h.reportHp)),projected.map(s=>s.heroes.map(h=>h.reportHp)))
  assert.deepEqual(selected.map(lineUp4),projected.map(lineUp4))
  return selected
}

test('the compiled correction treats direct and parsed/saved inputs identically without inferring awakening',()=>{
  let prior
  for (const awakening of [undefined,0,1]) {
    const opened=openedFixture(awakening), selected=selectedFixture(opened)
    // The parser exposes 1 but collapses omission with 0. No correction
    // should borrow either normalization as an attestation of real stage.
    assert.equal(opened.units[0].awakenLv,awakening??0)
    const direct=structuredClone(selected)
    if(awakening!==undefined) direct[0].heroes[0].awakenLv=awakening
    assert.deepEqual(lineUp4(direct[0]),lineUp4(selected[0]))
    const flags={...opts,openedReports:[opened,opened],taken:true,support:true,troops:true,bucketMs:500}
    const m={...model,buffs:1,shields:1,cap:21}
    const saved=simulate4WithEngine(...selected,m,2,flags)
    assert.equal(info(saved).length,1)
    assert.deepEqual(simulate4WithEngine(...direct,m,2,flags),saved)
    if(prior) assert.deepEqual(saved,prior)
    prior=saved
    const noClock=structuredClone(direct)
    noClock[0].heroes[0].skills=noClock[0].heroes[0].skills.filter(s=>s.skillId!==CHILD)
    assert.deepEqual(plain(saved),nativeAlpha(...noClock,m,2,flags))
    const v4={...flags,engineVersion:'v4'}
    assert.deepEqual(simulate4WithEngine(...selected,m,2,v4),simulate4(...direct,m,2,v4))
    assert.deepEqual(simulate4WithEngine(...direct,m,2,v4),simulate4(...direct,m,2,v4))
  }
})

test('an authentic parsed EW10 normal at Lv33 cannot admit alongside its same-stage Lv40 tactic',()=>{
  const opened=openedFixture(1,40), selected=selectedFixture(opened)
  assert.deepEqual(selected[0].heroes[0].skills.slice(0,2).map(s=>[s.skillId,s.skillLv]),[[NORMAL,33],[500755,40]])
  const flags={...opts,openedReports:[opened,opened]}, m={...model,buffs:1,cap:12}
  const out=simulate4WithEngine(...selected,m,1,flags)
  assert.equal(info(out).length,0)
  assert.deepEqual(plain(out),nativeAlpha(...selected,m,1,flags))
})

test('any drift in the exact compiled payload, timing, parent, or alias guard abstains',()=>{
  const raw=williams(), p=pair(raw)
  for(const mutate of [
    (s)=>{s.ratio=.1},(s)=>{s.enemyCount=2},(s)=>{s.shield={}},(s)=>{s.buffs=[{}]},
    (s)=>{s.gorilla=1},(s)=>{s.rule=()=>1},(s)=>{s.at=2701},(s)=>{s.every=2701},
    (s)=>{s.slots={1:93,2:157,3:1}},(s)=>{s.state.countered=.1},(s)=>{s.trigger={}},
    (_s,u)=>{u.skills.push({id:507780})},(_s,u)=>{u.skills.push({id:CHILD})},
    (_s,u)=>{u.skills[0].at=0},(_s,u)=>{u.skills[0].ratio=0}
  ]){
    const unit=lineUp4(p[0])[0]
    mutate(compiledChild(unit),unit)
    assert.deepEqual(applyV41WilliamsOverwhelmSuppression(raw,unit),{unit,applied:null})
  }
})

test('selected Alpha removes the empty 2700ms draws, preserving real clocks and earlier hits; V4 stays exact',()=>{
  for(const seed of [1,1397,3929]) for(const side of [0,1]){
    const p=pair()
    if(side)p.reverse()
    const m={...model,seed}, baseline=nativeAlpha(...p,m,1,opts), out=simulate4WithEngine(...p,m,1,opts)
    const control=structuredClone(p)
    control[side].heroes[0].skills.pop()
    assert.deepEqual(info(out).map(r=>[r.side,r.slot,r.stockFirstMs,r.stockRepeatMs]),[[side,1,2700,2700]])
    assert.deepEqual(baseline.trace.filter(e=>e.skillId===CHILD).map(e=>[e.t,e.hits.length]),[[2700,0],[5400,0]])
    assert.equal(out.trace.some(e=>e.skillId===CHILD),false)
    assert.deepEqual(plain(out),nativeAlpha(...control,m,1,opts))
    assert.deepEqual(clocks(out),clocks(baseline))
    const [beforeOne,beforeTwo]=paid(baseline),[afterOne,afterTwo]=paid(out)
    assert.deepEqual(beforeOne,afterOne)
    assert.deepEqual(beforeTwo.slice(0,2),afterTwo.slice(0,2))
    assert.equal(beforeTwo[0],2700)
    assert.notEqual(beforeTwo[2],afterTwo[2])
    if(seed===1397)assert.deepEqual([beforeTwo[2],afterTwo[2]].map(n=>Number(n.toFixed(3))),[7125.479,6040.675])
    assert.deepEqual(simulate4WithEngine(...p,m,1,{trace:true}),simulate4(...p,m,1,{trace:true}))
  }
})

test('the 500-run public async path agrees with sync and both fixed demos keep their existing rules',async()=>{
  const p=pair(), sync=simulate4WithEngine(...p,model,SIMULATOR_BATTLE_COUNT,opts), updates=[]
  const async=await simulate4AsyncWithEngine(...p,model,SIMULATOR_BATTLE_COUNT,opts,
    {pause:async()=>{},onProgress:n=>updates.push(n)})
  assert.deepEqual(async,sync)
  assert.equal(updates.at(-1),SIMULATOR_BATTLE_COUNT)
  for(const hero of ['dva','mcgregor']){
    const demo=makeV41DemoPair({hero}), out=simulate4WithEngine(...demo,model,1,opts)
    assert.equal(out.engineExperiment.applied.length,1)
    assert.equal(info(out).length,0)
    assert.equal(out.engineExperiment.applied[0].heroId,hero==='dva'?50017:50013)
  }
})

test('native admission is attributed distinctly offline and the control still matches V4',()=>{
  const p=pair(), control=structuredClone(p)
  control[0].heroes[0].skills[1].skillLv=2
  const report=attributeRules({runs:5,seed:1397,cap:5.5,arms:[
    {ruleId:KIND,pair:p,control,toggle:['0.heroes.0.skills.1.skillLv']}
  ]})
  assert.equal(report.arms[0].status,'attributed')
  assert.deepEqual(report.arms[0].admitted,[KIND])
  assert.equal(report.arms[0].control.stockIdentical,true)
  assert.deepEqual(classify({kind:KIND}),[KIND])
})

test('only the matching Alpha slot gains a localized explanatory note and an honest omitted skill label',()=>{
  const p=pair(), same=pair()
  const mirrored=[{heroes:[p[0].heroes[0]]},{heroes:[same[0].heroes[0]]}]
  const e=simulate4WithEngine(...p,model,1,opts).engineExperiment
  const schedule=simulationScheduleStatus(mirrored,e)
  assert.deepEqual(schedule[0][0].omitted,[CHILD])
  assert.deepEqual(schedule[1][0].omitted,[])
  assert.deepEqual(simulationScheduleStatus(mirrored,{...e,effective:'v4'}).map(s=>s[0].omitted),[[],[]])
  assert.equal(v41WilliamsOverwhelmNotes([{...e.applied[0],effectId:5007810}],'en').length,0)
  for(const [lang,label,detail] of [
    ['zh','震爆弹Ⅱ型：专武附带效果','实际触发尚未模拟'],
    ['en','Stun Bomb II: exclusive-weapon effect','actual Overwhelm trigger is not simulated'],
    ['de','Schockgranate II: Spezialwaffeneffekt','tatsächliche Auslöser wird nicht simuliert']
  ]){
    assert.ok(v41WilliamsOverwhelmNotes(e.applied,lang)[0].includes(detail),lang)
    const html=simulatorResultHtml({wins:[1,0,0],seconds:5,seed:1,modelId:'fixture',schedule,statsHtml:''},lang)
    assert.ok(html.includes('data-skill="500780">'+label+'</span>'),lang)
  }
  const ui=readFileSync(new URL('../src/ui.js',import.meta.url),'utf8')
  const w = e.applied.filter(isV41WilliamsOverwhelmSuppression)
  assert.equal(w.length,1,'real Williams fixture must exercise the suppression receipt')
  assert.equal(isSimulatorOpeningClock(w[0]),false,'an actual suppressed weapon effect is not an opening attack')
  assert.deepEqual(e.applied.filter(isSimulatorOpeningClock),[],'this fixture must not render an opening timing change')
  const presentation=readFileSync(new URL('../src/simulator-rule-notes.js',import.meta.url),'utf8')
  assert.match(ui,/function drawEngineResult\(\)\{renderSimulatorEngineResult\(main,last,language\)\}/)
  assert.match(presentation,/const timings=rows\.filter\(isSimulatorOpeningClock\)/)
  assert.match(presentation,/lines\.push\(\.\.\.v41WilliamsOverwhelmNotes\(rows,language\)\)/)
  for(const lang of ['zh','en','de']){
    const result=simulationRulePresentation({engineApplied:e.applied},lang)
    assert.deepEqual(result.sides[0],v41WilliamsOverwhelmNotes(e.applied,lang).map(line=>line.slice(2)))
    assert.deepEqual(result.sides[1],[])
    assert.deepEqual(result.rest,[])
    assert.equal(result.showAssumption,false)
    assert.equal(result.hasUnlisted,false)
  }
})
