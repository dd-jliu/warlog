import test from 'node:test'
import assert from 'node:assert/strict'
import { applyV41WilliamsBaseIronWill, isV41WilliamsBaseIronWill } from '../src/sim41-williams-base-iron-will.js'
import { simulationScheduleStatus, v41WilliamsBaseIronWillNotes, v41WilliamsBaseIronWillFrontLowStarNotes } from '../src/sim41-basic-star-output.js'
// The 2026-12-29 fixed-formula ruling de-gated the engine: the table-only
// projection is the only wired path for 500712. This file keeps the legacy
// report-gated module's own unit contract and checks the table-only engine path.
import { isWilliamsBaseIronWillFrontLowStarReceipt as isTable } from '../src/sim41-williams-base-iron-will-front-low-star.js'
import { skillName } from '../src/dict/skillnames.js'
import { read } from '../src/read.js'
import { originalOpeningWire } from '../src/opening-wire.js'
import { v41BrowserOpenedReport } from '../src/sim41-browser-opening.js'
import { proveV41OpeningNonAwakening } from '../src/sim41-opening-awakening.js'
import { toPlayer,restoreSimulationInputs } from '../src/players.js'
import { TAKEN_STATE_EXPONENT } from '../src/buffmodel.js'
import { builtinModel4,lineUp4,simulate4 } from '../src/sim4.js'
import { simulate4 as nativeAlpha } from '../src/sim41-core.js'
import { simulate4WithEngine,simulate4AsyncWithEngine } from '../src/sim41.js'

const sk=(skillId,slot,skillLv)=>({skillId,slot,skillLv})
const fx=(effectId,value)=>({effectId,value})
const hero=(id,skills=[],fields={})=>({id,skills,hp:1_000_000_000,soldiers:100,gear:[],level:150,effects:[fx(50015,10000)],...fields})
const williams=(fields={})=>hero(50007,[sk(500712,2,5)],{weapon:0,star:13,awakenLv:0,effects:[fx(50015,10000),fx(75750,.1)],...fields})
const roster=h=>({heroes:[hero(50006),hero(50009),h,hero(50022),hero(50021)],
  gorilla:{id:1000000,hp:1_000_000_000,effects:[]}})
const foe={heroes:[hero(50007,[sk(500705,1,30)])]}
const model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,cap:19,seed:19}
const plain={trace:true,engineVersion:'v4.1'}, rawOpts={trace:true}
const sourceOptions={fiveRegularSlots:true,stableTacticSpeed:true}
const appliedOnly=({engineExperiment,...result})=>result
const tactile=r=>r.trace.filter(e=>e.skillId===500712)
const hitList=r=>r.trace.flatMap(e=>e.hits.map(h=>({t:e.t,...h})))
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,actual+' != '+expected)

test('unmeasured two-star base Iron Will projects one exact DEF marker, level range and cooldown',()=>{
  for(const [rank,lv,speed,clock,want] of [[11,1,0,10000,.255],[15,5,Math.fround(.1),9090,.275]]){
    const h=williams({star:rank,skills:[sk(500702,1,5),sk(500712,2,lv),sk(500722,3,5),sk(500732,4,1)],
      effects:[fx(50015,10000),fx(75750,speed)]})
    const u=lineUp4(roster(h))[2], before=structuredClone(u), x=applyV41WilliamsBaseIronWill(h,u,sourceOptions)
    assert.ok(isV41WilliamsBaseIronWill(x.applied))
    assert.deepEqual(u,before)
    const s=x.unit.skills.find(s=>s.id===500712)
    assert.deepEqual([s.at,s.every,s.ratio,s.enemyCount,s.shield],[clock,clock,0,0,null])
    assert.deepEqual(s.buffs,[{id:500712,every:8000,count:2,onEnemy:false,selfWeight:0,
      slots:new Map([[1,1],[2,1]]),effects:new Map([[75251,want]])}])
    assert.equal(x.applied.reportVerified,false)
    assert.equal(x.applied.awakeningProof,'explicit-non-report-zero')
    assert.equal(applyV41WilliamsBaseIronWill(h,x.unit,sourceOptions).applied,null)
  }
})

test('inexact, short-roster, unproved clock and disabled cases retain native Alpha',()=>{
  for(const h of [
    williams({weapon:1}),williams({weapon:undefined}),williams({star:16}),williams({star:10}),
    williams({star:undefined}),williams({unitType:4}),williams({awakenLv:1}),williams({awakenLv:undefined}),williams({hp:0}),
    williams({skills:[sk(500712,2,0)]}),williams({skills:[sk(500712,2,6)]}),
    williams({skills:[sk(500711,2,1)]}),williams({skills:[sk(500713,2,5)]}),
    williams({skills:[sk(500712,2,5),sk(500752,3,5)]}),williams({skills:[sk(500742,1,5),sk(500712,2,5)]}),
    williams({skills:[sk(500702,2,5),sk(500712,2,5)]}),williams({skills:[sk(500712,2,5),sk(500712,3,5)]}),
    williams({effects:[fx(50015,10000)]}),williams({effects:[fx(75750,.1),fx(75750,0)]}),
    williams({effects:[fx(75750,.100002)]})
  ]){
    const a=roster(h)
    assert.equal(applyV41WilliamsBaseIronWill(h,lineUp4(a)[2],sourceOptions).applied,null)
    // The engine no longer wires this report-gated path: its result does not
    // depend on an opened report. The table-only projection is the only wired
    // path and is covered by tests/v41-williams-base-iron-will-front-low-star.node.mjs.
    assert.deepEqual(simulate4WithEngine(a,foe,model,1,plain),simulate4WithEngine(a,foe,model,1,{...plain,openedReports:undefined}))
  }
  const h=williams(), u=lineUp4(roster(h))[2]
  assert.equal(applyV41WilliamsBaseIronWill(h,u,{...sourceOptions,stableTacticSpeed:false}).applied,null)
  for(const [a,b,m] of [
    [{heroes:[williams(),hero(50006)],gorilla:roster(williams()).gorilla},foe,model],
    [{...roster(williams()),heroes:[hero(50006),williams(),williams(),hero(50022),hero(50021)]},foe,model],
    [{...roster(williams()),heroes:[hero(50006,[],{unitType:4}),hero(50009),williams(),hero(50022),hero(50021)]},foe,model],
    [roster(williams()),foe,{...model,buffs:0}]
  ]){
    assert.deepEqual(simulate4WithEngine(a,b,m,1,plain),simulate4WithEngine(a,b,m,1,{...plain,openedReports:undefined}))
  }
  // The table-only projection itself: a valid two-star actor is scheduled.
  const good=simulate4WithEngine(roster(williams()),foe,model,1,plain)
  assert.deepEqual(good.engineExperiment.applied.filter(isTable).map(r=>[r.slot,r.skillId,r.defenseBps,r.buffDurationMs,r.clockMs]),[[3,500712,2750,8000,9090]])
  assert.deepEqual(good.engineExperiment.applied.filter(isV41WilliamsBaseIronWill),[])
})

test('front slots alone take less HP damage within the active window; expiry and refresh are distinct',()=>{
  const h=williams(), a=roster(h), [left,right]=[a,foe].map(lineUp4)
  const timing=[[9089,1],[9091,1],[9092,2],[9093,3],[9094,6],[17089,2],[17090,1],[18179,1],[18181,1]]
  const shot=right[0].skills[0]
  right[0].skills=timing.map(([at,target])=>({...shot,at,every:Infinity,ratio:100/right[0].attack,
    slots:{[target]:1},gorilla:target===6?1:0,rule:null,state:{dealt:1,taken:1,staticDealt:1,countered:0}}))
  const candidate=applyV41WilliamsBaseIronWill(h,left[2],sourceOptions)
  assert.ok(candidate.applied)
  const run=(unit,dead=false)=>{
    const slots=left.map((u,k)=>k===2?unit:dead&&k===1?{...u,hp:0}:u)
    return nativeAlpha(a,foe,model,1,{...rawOpts,demoLineups:[slots,right]})
  }
  for(const dead of [false,true]){
    const old=run(left[2],dead), next=run(candidate.unit,dead)
    assert.deepEqual(tactile(old),[])
    assert.deepEqual(tactile(next).map(({t,hits})=>[t,hits]),[[9090,[]],[18180,[]]])
    const before=hitList(old), after=hitList(next)
    assert.deepEqual(after.map(({t,slot})=>[t,slot]),before.map(({t,slot})=>[t,slot]))
    for(const [i,p] of after.entries()){
      const prior=before[i], reduced=p.slot<=2&&(p.t>9090&&p.t<17090||p.t>18180)
      close(p.damage,reduced?prior.damage*Math.pow(1-.275,TAKEN_STATE_EXPONENT):prior.damage)
      assert.equal(p.absorbed,0)
      if(p.t===9091)assert.ok(p.hpAfter>prior.hpAfter)
    }
    assert.equal(after.some(x=>x.t===9092),!dead)
    assert.ok(after.some(x=>x.slot===6))
  }
})

test('public V4.1 applies the table-only modeled protection; selected V4 and V4.1 sync/async stay separate',async()=>{
  for(const side of [0,1]){
    const a=roster(williams()), sides=side===0?[a,foe]:[foe,a]
    const x=simulate4WithEngine(...sides,model,1,plain), old=nativeAlpha(...sides,model,1,rawOpts)
    assert.deepEqual(x.engineExperiment.applied.filter(isV41WilliamsBaseIronWill),[])
    assert.deepEqual(x.engineExperiment.applied.filter(isTable).map(row=>[row.side,row.slot,row.skillId,row.defenseBps,row.buffDurationMs,row.clockMs]),
      [[side,3,500712,2750,8000,9090]])
    assert.deepEqual(tactile(x).map(row=>row.t),[9090,18180])
    assert.deepEqual(tactile(old),[])
    const before=hitList(old), after=hitList(x)
    assert.equal(after.length,before.length)
    assert.ok(after.some((hit,i)=>hit.t>9090&&hit.t<17090&&hit.slot===1&&hit.damage<before[i].damage))
    assert.deepEqual(await simulate4AsyncWithEngine(...sides,model,1,plain,{pause:async()=>{}}),x)
    // No opened report is read.
    assert.deepEqual(x,simulate4WithEngine(...sides,model,1,{...plain,openedReports:undefined}))
    const a4=simulate4WithEngine(...sides,model,1,{...rawOpts,engineVersion:'v4'})
    assert.deepEqual(a4,simulate4(...sides,model,1,rawOpts))
    assert.deepEqual(tactile(a4),[])
  }
})

test('Williams receives the same protection when he occupies a living front slot',()=>{
  const front=roster(williams())
  ;[front.heroes[0],front.heroes[2]]=[front.heroes[2],front.heroes[0]]
  const old=nativeAlpha(front,foe,model,1,rawOpts)
  const out=simulate4WithEngine(front,foe,model,1,plain)
  assert.deepEqual(out.engineExperiment.applied.filter(isTable).map(row=>row.slot),[1])
  const pick=r=>hitList(r).find(h=>h.t>9090&&h.t<17090&&h.slot===1)
  assert.ok(pick(out).hpAfter>pick(old).hpAfter)
  close(pick(out).damage,pick(old).damage*Math.pow(1-.275,TAKEN_STATE_EXPONENT))
})

test('the only added cast stops appearing as omitted and is explicitly an estimate in three languages',()=>{
  const a=roster(williams()), final=simulate4WithEngine(a,foe,model,1,plain)
  const exp=final.engineExperiment, row=exp.applied.find(isTable)
  assert.ok(row)
  assert.deepEqual(simulationScheduleStatus([a,foe],exp)[0][2].omitted,[])
  assert.deepEqual(simulationScheduleStatus([a,foe],{...exp,effective:'v4'})[0][2].omitted,[500712])
  for(const [lang,p] of [['zh','技能表估算'],['en','skill-table estimate'],['de','Schätzung aus der Skilltabelle']]){
    const notes=v41WilliamsBaseIronWillFrontLowStarNotes([row,{...row,side:3},{...row,skillId:500715}],lang)
    assert.equal(notes.length,1)
    assert.ok(notes[0].includes(skillName(500712,lang)),lang)
    assert.ok(notes[0].includes(p),lang)
    assert.ok(!notes[0].includes('#500712')&&!notes[0].includes('<color'),lang)
  }
  // The legacy note builder no longer receives engine receipts.
  assert.deepEqual(v41WilliamsBaseIronWillNotes(exp.applied,'en',skillName),[])
})

const syntheticReportId='1000000000000000001'
// Authored LwBattleReport bytes; no fixture/report file access. Awakening
// belongs to each wire unit, not to the commonly normalized saved hero.
const v=(field,n)=>{
  const out=[]
  for(let x of [BigInt(field*8),BigInt(n)]){
    while(x>=128n){out.push(Number((x&127n)|128n));x>>=7n}
    out.push(Number(x))
  }
  return Buffer.from(out)
}
const m=(field,...parts)=>{
  const body=Buffer.concat(parts)
  const tag=Buffer.from([field*8+2]), len=v(1,body.length).subarray(1)
  return Buffer.concat([tag,len,body])
}
const f=(field,value)=>{
  const out=Buffer.alloc(5);out[0]=field*8+5;out.writeFloatLE(value,1);return out
}
function syntheticOpenedReport({awakening=0,mode=8,originalSide=0,awakeFields,rank=13,rawBytes=false,fixtureReportId=syntheticReportId,protectOutcome=true}={}){
  const will=[50006,50009,50007,50022,50021], rivals=[50007,50010,50016,50017,50027]
  const teams=originalSide===0?[will,rivals]:[rivals,will]
  const units=teams.flatMap((team,side)=>team.map((id,i)=>{
    const actor=side===originalSide&&i===2, carry=actor?[m(5,v(1,500712),v(2,5),v(3,2))]:[]
    const effects=[m(6,v(1,50015),f(2,10000)),...(actor?[m(6,v(1,75750),f(2,0))]:[])]
    return m(8,v(1,id),v(2,100),v(3,side*5+i+1),...carry,...effects,
      v(7,1_000_000_000),v(9,1_000_000_000),v(10,actor?rank:26),v(16,1),v(18,0),
      ...(actor?(awakeFields??(awakening===null?[]:[v(25,awakening)])):[]))
  }))
  const player=side=>m(6,m(1,m(1,Buffer.from('fixture-player-'+side)),m(2,Buffer.from('Side '+side))))
  const bytes=Buffer.concat([v(1,fixtureReportId),v(2,mode),player(0),player(1),...units,v(20,8)])
  if(rawBytes)return bytes
  const doc=read(bytes,{openingWire:true})
  if(protectOutcome)for(const name of ['actions','fightResult'])
    Object.defineProperty(doc,name,{get(){throw Error('must not inspect '+name)}})
  return doc
}
const unitAt=(r,i)=>r.units.find(u=>u.index===i)
const explicitBattleUnitAwakening=(r,u)=>{
  if(!r.units.includes(u))return undefined
  const side=Math.floor((u.index-1)/5), slot=(u.index-1)%5+1
  const evidence=originalOpeningWire(r,{reportId:r.id,side,slot,heroId:u.heroId})?.awakening
  return evidence?.status==='present'&&evidence.value===u.awakenLv?evidence.value:undefined
}

test('decoder proof is a typed, explicit, single wire field and invisible to report serialization',()=>{
  const readTest=opts=>syntheticOpenedReport({protectOutcome:false,...opts})
  const zero=readTest(), omitted=readTest({awakening:null}), awake=readTest({awakening:1})
  assert.deepEqual(zero,omitted)
  assert.equal(JSON.stringify(zero),JSON.stringify(omitted))
  assert.equal(explicitBattleUnitAwakening(zero,unitAt(zero,3)),0)
  assert.equal(explicitBattleUnitAwakening(awake,unitAt(awake,3)),1)
  assert.equal(explicitBattleUnitAwakening(omitted,unitAt(omitted,3)),undefined)
  for(const awakeFields of [
    [v(25,0),v(25,0)], [v(25,1),v(25,0)], [v(25,0x100000000)],
    [Buffer.from([205,1,0,0,0,0])], // field 25 fixed32 zero, not int32 varint
    [v(25,0),Buffer.from([205,1,0,0,0,0])],
  ]){
    const unknown=readTest({awakeFields})
    assert.equal(unitAt(unknown,3).awakenLv,0)
    assert.equal(explicitBattleUnitAwakening(unknown,unitAt(unknown,3)),undefined)
  }
  const cloned=structuredClone(zero)
  assert.equal(explicitBattleUnitAwakening(cloned,unitAt(cloned,3)),undefined)
  assert.equal(explicitBattleUnitAwakening(zero,{...unitAt(zero,3)}),undefined)
  assert.equal(explicitBattleUnitAwakening(omitted,unitAt(zero,3)),undefined)
  const displayed=unitAt(zero,3)
  displayed.awakenLv=1
  assert.equal(explicitBattleUnitAwakening(zero,displayed),undefined)
  displayed.awakenLv=0
  displayed.index=4
  assert.equal(explicitBattleUnitAwakening(zero,displayed),undefined)
})

test('real saved-player normalization cannot re-admit awakened or wire-unknown Williams',()=>{
  const run=(roster,report)=>simulate4WithEngine(roster,foe,model,1,{...plain,openedReports:[report,null]})
  for(const originalSide of [0,1]){
    for(const mode of [8,24]){
      const open=syntheticOpenedReport({originalSide,mode}), awake=syntheticOpenedReport({awakening:1,originalSide,mode})
      const unknown=syntheticOpenedReport({awakening:null,originalSide,mode})
      const sourceIndex=5*originalSide+3
      assert.equal(open.units.find(u=>u.index===sourceIndex).awakenLv,0)
      assert.equal(awake.units.find(u=>u.index===sourceIndex).awakenLv,1)
      assert.equal(unknown.units.find(u=>u.index===sourceIndex).awakenLv,0)
      const normalOpen=restoreSimulationInputs(toPlayer(open,originalSide),open)
      const normalAwake=restoreSimulationInputs(toPlayer(awake,originalSide),awake)
      const normalUnknown=restoreSimulationInputs(toPlayer(unknown,originalSide),unknown)
      assert.equal(Object.hasOwn(normalOpen.heroes[2],'awakenLv'),false)
      assert.equal(Object.hasOwn(normalAwake.heroes[2],'awakenLv'),false)
      assert.deepEqual(normalOpen,normalAwake)
      assert.deepEqual(normalOpen,normalUnknown)
      // The engine reads no opened report and no awakening field: every
      // normalized player gives the same table-only result as the no-report run.
      for(const [p,original] of [[normalOpen,open],[normalAwake,awake],[normalUnknown,unknown]]) {
        const result=run(p,original)
        assert.deepEqual(result,simulate4WithEngine(p,foe,model,1,plain))
        assert.deepEqual(result.engineExperiment.applied.filter(isTable).map(r=>[r.slot,r.skillId,r.clockMs]),[[3,500712,10_000]])
      }
      // The remaining legacy decoder-proof checks describe ordinary mode only.
      if (mode===24) continue
      const positive=run(normalOpen,open)
      assert.deepEqual(tactile(positive).map(row=>row.t),[10_000])
      const v4=simulate4WithEngine(normalOpen,foe,model,1,{...rawOpts,engineVersion:'v4',openedReports:[open,null]})
      assert.deepEqual(v4,simulate4(normalOpen,foe,model,1,rawOpts))
      for(const [p,original] of [
        [normalOpen,null],
        [{...normalUnknown,heroes:normalUnknown.heroes.map((h,i)=>i===2?{...h,awakenLv:0}:h)},unknown],
        [normalOpen,pickOpened(open)], // same parsed rows in a copied report are not the original
        [{...normalAwake,heroes:normalAwake.heroes.map((h,i)=>i===2?{...h,awakenLv:0}:h)},awake],
        [{...normalOpen,heroes:normalOpen.heroes.map((h,i)=>i===2?{...h,awakenLv:0}:h)},null],
        [normalOpen,{...pickOpened(open),id:'unrelated-original'}],
        [normalOpen,{...pickOpened(open),units:open.units.map(u=>u.index===sourceIndex?{...u,awakenLv:undefined}:u)}],
        [normalOpen,{...pickOpened(open),units:open.units.map(u=>u.index===sourceIndex?{...u,rankLv:14}:u)}]
      ]){
        const result=run(p,original)
        assert.deepEqual(result,simulate4WithEngine(p,foe,model,1,plain))
        assert.deepEqual(result.engineExperiment.applied.filter(isTable).map(r=>[r.slot,r.skillId,r.clockMs]),[[3,500712,10_000]])
      }
      // A genuine decoder report must also be exactly the selected roster's source.
      const owner=normalOpen.heroes[2]
      assert.equal(proveV41OpeningNonAwakening(owner,normalOpen,open),'matched-opened-original-zero')
      assert.equal(proveV41OpeningNonAwakening(owner,{...normalOpen,side:1-originalSide},open),null)
      const mismatched={...normalOpen,heroes:normalOpen.heroes.map((h,i)=>i===2?{...h,star:14}:h)}
      assert.equal(proveV41OpeningNonAwakening(mismatched.heroes[2],mismatched,open),null)
      open.units.push(unitAt(open,sourceIndex))
      assert.equal(proveV41OpeningNonAwakening(owner,normalOpen,open),null)
      open.units.pop()
      const wrongWeapon={...normalOpen,heroes:normalOpen.heroes.map((h,i)=>i===2?{...h,weapon:1}:h)}
      assert.equal(proveV41OpeningNonAwakening(wrongWeapon.heroes[2],wrongWeapon,open),null)
      const wrongCarry={...normalOpen,heroes:normalOpen.heroes.map((h,i)=>i===2?{...h,skills:[sk(500712,2,4)]}:h)}
      assert.equal(proveV41OpeningNonAwakening(wrongCarry.heroes[2],wrongCarry,open),null)
      const swapped={...normalOpen,heroes:normalOpen.heroes.slice()}
      ;[swapped.heroes[0],swapped.heroes[2]]=[{...swapped.heroes[2],gear:[{equipId:1,equipLv:1,promote:0}]},swapped.heroes[0]]
      assert.deepEqual(run(swapped,open).engineExperiment.applied.filter(isTable).map(row=>[row.slot,row.skillId]),
        [[1,500712]])
    }
  }
})
// Rebuild only the parser header and opening arrays; spreading an original
// would trip the deliberate action/outcome getters used by this test.
function pickOpened(r) { return {id:r.id,version:r.version,type:r.type,sides:r.sides,units:r.units} }

test('browser reparse and engine agree on exact raw ranks 11 through 15',()=>{
  const focalIndex=3
  const other=foe
  const tryCase=(rank, options={})=>{
    const bytes=syntheticOpenedReport({rank,rawBytes:true,...options})
    const open=read(bytes)
    const dated=restoreSimulationInputs(toPlayer(open,0),open)
    const joined=v41BrowserOpenedReport(dated,open,bytes)
    const sim=simulate4WithEngine(dated,other,model,1,{...rawOpts,engineVersion:'v4.1',openedReports:[joined,null]})
    return {bytes,open,dated,joined,sim}
  }
  for(const rank of [11,12,13,14,15]){
    const {open,dated,joined,sim}=tryCase(rank)
    assert.notEqual(open,joined)
    assert.equal(dated.heroes[focalIndex-1].star,rank)
    assert.deepEqual(sim.engineExperiment.applied.filter(isTable).map(x=>[x.slot,x.skillId,x.clockMs]),[[3,500712,10_000]])
    // The engine result does not depend on the browser-reparsed report.
    assert.deepEqual(sim,simulate4WithEngine(dated,other,model,1,{...rawOpts,engineVersion:'v4.1'}))
  }
  for(const rank of [10,16]){
    const {open,joined,sim}=tryCase(rank)
    assert.equal(open,joined)
    assert.deepEqual(sim.engineExperiment.applied,[])
  }
  // Report mode and awakening are not read by the table-only projection.
  for(const options of [{mode:24},{awakening:null},{awakening:1}]){
    const {sim}=tryCase(12,options)
    assert.deepEqual(sim.engineExperiment.applied.filter(isTable).map(x=>[x.slot,x.skillId,x.clockMs]),[[3,500712,10_000]])
  }
  const {open,dated,bytes}=tryCase(12)
  const otherBytes=syntheticOpenedReport({rank:12,rawBytes:true,fixtureReportId:BigInt(syntheticReportId)+1n})
  for(const candidate of [undefined,Buffer.from([1]),otherBytes])
    assert.equal(v41BrowserOpenedReport(dated,open,candidate),open)
  assert.equal(v41BrowserOpenedReport(dated,null,bytes),null)
})
