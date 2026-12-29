// Williams base Iron Will zero-, one- and two-star (500710-500712): dedicated
// checks of the de-gated V4.1-only table projection (2026-12-29 fixed-formula
// ruling). Sources, formula, clock, compiled buff, guards, V4 / buffs-off
// abstention, idempotency, receipt tampering and trilingual notes.
import test from 'node:test'
import assert from 'node:assert/strict'
import {heroSkills} from '../src/dict/heroskills.js'
import {heroes} from '../src/dict/heroes.js'
import {skillOf} from '../src/skillmodel.js'
import {builtinModel4,lineUp4,simulate4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {projectV41WilliamsBaseIronWillFrontLowStar,isWilliamsBaseIronWillFrontLowStarReceipt,
  williamsBaseIronWillFrontLowStarNotes,williamsBaseIronWillFrontDefenseBps,
  williamsBaseIronWillFrontClockMs} from '../src/sim41-williams-base-iron-will-front-low-star.js'
import {isWilliamsBaseIronWillLowStarReceipt} from '../src/sim41-williams-base-iron-will-low-star.js'
import {v41WilliamsBaseIronWillFrontLowStarNotes,simulationScheduleStatus} from '../src/sim41-basic-star-output.js'
import {simulationRulePresentation} from '../src/simulator-rule-notes.js'

const HERO=50007,STAT=75251
const rowOf=id=>heroSkills[HERO].skills.find(s=>s.id===id)
const TIERS=[500710,500711,500712].map(rowOf)
const SPEC={500710:{baseBps:1500,windowMs:6000},500711:{baseBps:2500,windowMs:6000},500712:{baseBps:2500,windowMs:8000}}
const hero=(id,skills=[],fields={})=>({id,unitType:1,hp:1_000_000_000,soldiers:100,gear:[],level:150,
  star:1,weapon:0,effects:[{effectId:50015,value:10000}],skills,...fields})
const carry=(skillId,skillLv,slot=2)=>({skillId,skillLv,slot})
const roster=h=>({heroes:[hero(50006),hero(50009),h,hero(50022),hero(50021)]})
const foe={heroes:[50010,50016,50017,50014,50012].map(id=>hero(id))}
const model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,seed:19,cap:40}
const run=(side,opts={},m=model)=>simulate4WithEngine(side,foe,m,1,{engineVersion:'v4.1',trace:true,...opts})
const runPair=(pair,opts={},m=model)=>simulate4WithEngine(pair[0],pair[1],m,1,{engineVersion:'v4.1',trace:true,...opts})
const unitOf=h=>lineUp4({heroes:[h]})[0]
const project=(h,unit=unitOf(h))=>projectV41WilliamsBaseIronWillFrontLowStar(h,unit,0)
const casts=(res,id)=>res.trace.filter(e=>e.heroId===HERO&&e.skillId===id)
const receipts=res=>res.engineExperiment?.applied?.filter(isWilliamsBaseIronWillFrontLowStarReceipt)??[]
const tierHero=(row,fields={})=>hero(HERO,[carry(row.id,row.ml)],{star:row.nr,...fields})
const f32=Math.fround(.1)

test('the declared dictionary rows match the pinned source for 500710-500712 and the replacement families',()=>{
  for(const row of TIERS){
    assert.equal(row.g,500710);assert.equal(row.at,2);assert.equal(row.iv,10000);assert.equal(row.cd,10000)
    assert.equal(row.dr,1);assert.equal(row.rg,40);assert.equal(row.pr,2);assert.equal(row.dt,5);assert.equal(row.oc,'1')
    assert.equal(row.bf,String(row.id));assert.equal(row.pc,'7');assert.equal(row.pn,'2')
    assert.equal(row.dp.length,2);assert.equal(row.dp[0][1],0.005);assert.equal(row.dp[1][1],0)
    for(const k of ['na','tt','pv','pp','bc'])assert.equal(row[k],undefined,row.id+' '+k)
    assert.equal(skillOf(row.id),null,String(row.id))
  }
  assert.deepEqual(TIERS.map(r=>[r.s??0,r.ml,r.nr,r.dp[0][0],r.dp[1][0]]),[[0,1,1,0.15,6],[1,1,6,0.25,6],[2,5,11,0.25,8]])
  for(const g of [500750,500770]){assert.equal(rowOf(g).g,g);assert.equal(rowOf(g).bf,'500750');assert.equal(rowOf(g).iv,10000)}
  assert.equal(skillOf(500715).heroes[0],HERO)
  assert.deepEqual([500710,500711,500712,500713,500714,500715].map(id=>williamsBaseIronWillFrontDefenseBps(id,1)),
    [1550,2550,2550,null,null,null])
  assert.equal(williamsBaseIronWillFrontDefenseBps(500712,5),2750)
  for(const bad of [0,6,-1,1.5,'1',undefined,NaN])assert.equal(williamsBaseIronWillFrontDefenseBps(500712,bad),null,String(bad))
})

test('the declared clock is used, or the deterministic 9090 ms clock for an explicit +10% writer',()=>{
  const h=tierHero(TIERS[2])
  assert.equal(williamsBaseIronWillFrontClockMs(h),10000)
  assert.equal(williamsBaseIronWillFrontClockMs({...h,effects:undefined}),10000)
  assert.equal(williamsBaseIronWillFrontClockMs({...h,effects:null}),10000)
  assert.equal(williamsBaseIronWillFrontClockMs({...h,effects:[]}),10000)
  assert.equal(williamsBaseIronWillFrontClockMs({...h,effects:[{effectId:50015,value:1}]}),10000)
  assert.equal(williamsBaseIronWillFrontClockMs({...h,effects:[{effectId:75750,value:0}]}),10000)
  assert.equal(williamsBaseIronWillFrontClockMs({...h,effects:[{effectId:75750,value:-0}]}),10000)
  assert.equal(williamsBaseIronWillFrontClockMs({...h,effects:[{effectId:75750,value:f32}]}),9090)
  assert.equal(williamsBaseIronWillFrontClockMs({...h,effects:[{effectId:75750,value:.1}]}),9090)
  for(const effects of [[{effectId:75750,value:.10002}],[{effectId:75750,value:.5}],[{effectId:75750,value:NaN}],
    [{effectId:75750,value:'0.1'}],[{effectId:75750,value:0},{effectId:75750,value:.1}],'effects',7]){
    assert.equal(williamsBaseIronWillFrontClockMs({...h,effects}),null,JSON.stringify(effects))
    // The compiled unit does not depend on the opening effects; only the clock does.
    assert.equal(projectV41WilliamsBaseIronWillFrontLowStar({...h,effects},unitOf(h),0).reason,'unverified-williams-base-iron-will-front-low-star-clock')
  }
})

test('each tier compiles a buff-only front-row marker with the declared amount, window and clock',()=>{
  for(const row of TIERS){
    const spec=SPEC[row.id],bps=spec.baseBps+50*row.ml
    for(const [fields,clock] of [[{},10000],[{effects:[{effectId:75750,value:f32}]},9090]]){
      const h=tierHero(row,fields),out=project(h)
      assert.equal(out.reason,null,row.id+' '+clock)
      const ps=out.unit.skills.at(-1)
      assert.deepEqual([ps.id,ps.at,ps.every,ps.ratio,ps.enemyCount,ps.shield,ps.gorilla,ps.rule], [row.id,clock,clock,0,0,null,0,null])
      assert.deepEqual(ps.slots,{});assert.deepEqual(ps.state,{dealt:1,taken:1,staticDealt:1,countered:0})
      assert.deepEqual(ps.buffs,[{id:row.id,every:spec.windowMs,count:2,onEnemy:false,selfWeight:0,
        slots:new Map([[1,1],[2,1]]),effects:new Map([[STAT,bps/10000]])}])
      const rc=out.receipt
      assert.equal(isWilliamsBaseIronWillFrontLowStarReceipt({...rc,side:0}),true)
      assert.deepEqual([rc.kind,rc.skillId,rc.star,rc.skillLv,rc.weapon,rc.defenseBps,rc.buffAmount,rc.buffId,
        rc.buffStat,rc.buffDurationMs,rc.clockMs,rc.recipientCount,rc.parentScheduled,rc.evidence,rc.reportVerified,rc.sourceVersion],
        ['williams-base-iron-will-front-low-star-tactic',row.id,row.s??0,row.ml,0,bps,bps/10000,row.id,STAT,
          spec.windowMs,clock,2,true,'skill-table-estimate',false,'1.0.328'])
      // Real scheduling in the engine, on both sides of the pair.
      for(const side of [0,1]){
        const pair=side===0?[roster(h),foe]:[foe,roster(h)]
        const res=runPair(pair),events=casts(res,row.id)
        assert.deepEqual(events.slice(0,2).map(e=>[e.t,e.hits]),[[clock,[]],[clock*2,[]]],row.id+' '+clock)
        assert.equal(receipts(res).length,1)
        assert.deepEqual([receipts(res)[0].side,receipts(res)[0].slot,receipts(res)[0].clockMs],[side,3,clock])
        assert.equal(res.engineExperiment.applied.some(isWilliamsBaseIronWillLowStarReceipt),false)
      }
      // A pair without Williams gets no receipt.
      assert.equal(receipts(runPair([foe,foe])).length,0)
      const status=simulationScheduleStatus([roster(h),foe],run(roster(h)).engineExperiment)[0][2]
      assert.ok(status.scheduled&&!status.omitted.includes(row.id))
    }
  }
  // Weapon 0..9 projects; the base family is replaced from EW10.
  for(const weapon of [0,1,9])assert.equal(project(tierHero(TIERS[2],{weapon})).reason,null,'weapon '+weapon)
})

test('actor, weapon, carry, parent, rank, level and already-compiled guards abstain with their reasons',()=>{
  const row=TIERS[2],h=tierHero(row),u=unitOf(h)
  const P='unverified-williams-base-iron-will-front-low-star-'
  const cases=[
    ['weapon 10',{...h,weapon:10},u,P+'weapon'],
    ['weapon 30',{...h,weapon:30},u,P+'weapon'],
    ['weapon -1',{...h,weapon:-1},u,P+'weapon'],
    ['weapon 1.5',{...h,weapon:1.5},u,P+'weapon'],
    ['weapon string',{...h,weapon:'0'},u,P+'weapon'],
    ['weapon missing',(()=>{const {weapon,...rest}=h;return rest})(),u,P+'weapon'],
    ['wrong hero',{...h,id:50006},u,P+'actor'],
    ['unitType 4',{...h,unitType:4},u,P+'actor'],
    ['level 0',{...h,level:0},u,P+'actor'],
    ['level missing',(()=>{const {level,...rest}=h;return rest})(),u,P+'actor'],
    ['hp mismatch',h,{...u,hp:u.hp+1},P+'actor'],
    ['gorilla unit',h,{...u,gorilla:true},P+'actor'],
    ['target false',h,{...u,target:false},P+'actor'],
    ['air army',h,{...u,army:'air'},P+'actor'],
    ['slot mismatch',h,{...u,slot:2},P+'actor'],
    ['skill level above cap',{...h,skills:[carry(row.id,row.ml+1)]},u,P+'skill-level'],
    ['rank below band',{...h,star:row.nr-1},u,P+'rank'],
    ['rank above band',{...h,star:row.nr+5},u,P+'rank'],
    ['rank missing',(()=>{const {star,...rest}=h;return rest})(),u,P+'rank'],
    ['unknown carry',{...h,skills:[carry(row.id,row.ml),carry(999999,1,1)]},u,P+'carry'],
    ['duplicate slot',{...h,skills:[carry(row.id,row.ml),carry(500702,5,2)]},u,P+'carry'],
    ['duplicate skill',{...h,skills:[carry(row.id,row.ml),carry(row.id,row.ml,1)]},u,P+'carry'],
    ['zero skill level',{...h,skills:[carry(row.id,0)]},u,P+'carry'],
    ['no parent',{...h,skills:[carry(500702,5,2)]},u,'missing-or-competing-williams-base-iron-will-front-low-star-parent'],
    ['parent in slot 1',{...h,skills:[carry(row.id,row.ml,1)]},u,P+'carry'],
    ['EW10 family carried',{...h,skills:[carry(row.id,row.ml),carry(500752,5,1)]},u,'missing-or-competing-williams-base-iron-will-front-low-star-parent'],
    ['EW30 family carried',{...h,skills:[carry(row.id,row.ml),carry(500772,5,1)]},u,'missing-or-competing-williams-base-iron-will-front-low-star-parent'],
    ['second base parent',{...h,skills:[carry(row.id,row.ml),carry(500711,1,1)]},u,'missing-or-competing-williams-base-iron-will-front-low-star-parent'],
    ['top row only',{...h,skills:[carry(500715,30)],star:26},u,'missing-or-competing-williams-base-iron-will-front-low-star-parent'],
    ['three-star row (other module)',{...h,skills:[carry(500713,10)],star:16},u,'missing-or-competing-williams-base-iron-will-front-low-star-parent'],
    ['already projected',h,{...u,skills:[{id:row.id}]},'williams-base-iron-will-front-low-star-parent-already-scheduled'],
    ['three-star compiled',h,{...u,skills:[{id:500713}]},'williams-base-iron-will-front-low-star-parent-already-scheduled'],
    ['top compiled',h,{...u,skills:[{id:500715}]},'williams-base-iron-will-front-low-star-parent-already-scheduled'],
    ['EW family compiled',h,{...u,skills:[{id:500752}]},'williams-base-iron-will-front-low-star-parent-already-scheduled'],
  ]
  for(const [name,raw,unit,reason] of cases){
    const out=projectV41WilliamsBaseIronWillFrontLowStar(raw,unit,0)
    assert.equal(out.receipt,null,name);assert.equal(out.unit,unit,name);assert.equal(out.reason,reason,name)
  }
  const first=project(h),again=projectV41WilliamsBaseIronWillFrontLowStar(h,first.unit,0)
  assert.equal(again.receipt,null);assert.equal(again.reason,'williams-base-iron-will-front-low-star-parent-already-scheduled')
  assert.equal(again.unit,first.unit)
})

test('V4, buffs-off and the three-/four-star and fitted five-star rows are untouched',()=>{
  for(const row of TIERS){
    const h=tierHero(row)
    assert.deepEqual(casts(simulate4(roster(h),foe,model,1,{trace:true}),row.id),[])
    assert.deepEqual(receipts(run(roster(h),{engineVersion:'v4'})),[])
    assert.deepEqual(receipts(run(roster(h),{},{...model,buffs:0})),[])
    assert.deepEqual(casts(run(roster(h),{},{...model,buffs:0}),row.id),[])
  }
  // 500713/500714 stay with their own module and never become front receipts.
  for(const [id,lv,star] of [[500713,10,16],[500714,20,21]]){
    const res=run(roster(hero(HERO,[carry(id,lv)],{star})))
    assert.equal(res.engineExperiment.applied.some(isWilliamsBaseIronWillLowStarReceipt),true,String(id))
    assert.equal(receipts(res).length,0,String(id))
  }
  // The fitted five-star row keeps its own clock and is never projected here.
  const five=run(roster(hero(HERO,[carry(500715,30)],{star:26})))
  assert.equal(receipts(five).length,0)
  // Fitted 500715: first cast 9090 ms, then every 10000 ms.
  assert.deepEqual(casts(five,500715).slice(0,2).map(e=>e.t),[9090,19090])
})

test('receipt validation rejects tampered math; the trilingual notes disclose the table-only limits',()=>{
  const h=tierHero(TIERS[0]),rc={...project(h).receipt,side:0}
  assert.equal(isWilliamsBaseIronWillFrontLowStarReceipt(rc),true)
  const tampered=[
    {...rc,defenseBps:1500},{...rc,defenseBps:rc.defenseBps+1},{...rc,buffAmount:0.15},{...rc,buffId:500711},
    {...rc,buffStat:75151},{...rc,buffDurationMs:8000},{...rc,clockMs:5000},{...rc,clockMs:9090.5},
    {...rc,recipientCount:5},{...rc,weapon:10},{...rc,weapon:0.5},{...rc,star:1},{...rc,skillLv:2},
    {...rc,skillId:500713},{...rc,skillId:500715},{...rc,heroId:50006},{...rc,side:2},{...rc,slot:0},
    {...rc,parentScheduled:false},{...rc,evidence:'opened-exact-carry'},{...rc,reportVerified:true},
    {...rc,sourceVersion:'1.0.327'},{...rc,sourceNote:rc.sourceNote+'.'},
    {...rc,kind:'williams-low-front-defense'},null,undefined,7,'receipt'
  ]
  for(const bad of tampered)assert.equal(isWilliamsBaseIronWillFrontLowStarReceipt(bad),false,JSON.stringify(bad))
  // The three-star receipt of the sibling module is never a front receipt.
  for(const lang of ['en','de','zh']){
    const [note]=williamsBaseIronWillFrontLowStarNotes([rc,{...rc,side:3},{...rc,skillId:500715}],lang)
    assert.ok(note.startsWith('A '+(heroes[HERO][lang]??heroes[HERO].name)+' · '),lang)
    assert.match(note,{en:/\+15\.5% defense for allied front-row heroes for 6 seconds/,
      de:/\+15,5\s*% Verteidigung für verbündete Helden der vorderen Reihe über 6 Sekunden/,
      zh:/为友方前排英雄提供 \+15\.5% 防御，持续 6 秒/}[lang])
    assert.match(note,{en:/No opened report, peer or opening-speed proof is required/,
      de:/Kein geöffneter Bericht, Peer- oder Anfangstempo-Nachweis ist erforderlich/,
      zh:/无需已打开战报、对手或开场速度证明/}[lang])
    assert.match(note,{en:/requires weapon 0-9/,de:/erfordert diese Zeile Waffe 0-9/,zh:/本行要求专武 0–9 级/}[lang])
    assert.match(note,{en:/Not report-confirmed\./,de:/Nicht durch Kampfberichte bestätigt\./,zh:/未经战报确认。/}[lang])
    assert.deepEqual(v41WilliamsBaseIronWillFrontLowStarNotes([rc],lang),[note])
    const view=simulationRulePresentation({engineApplied:[rc]},lang)
    assert.deepEqual(view.sides[0],[note.slice(2)]);assert.equal(view.hasUnlisted,false)
  }
  assert.equal(williamsBaseIronWillFrontLowStarNotes([rc],'fr').length,1)
})
