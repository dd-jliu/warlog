// Scarlett Flame Barrier zero- to four-star self branch (502610-502614):
// dedicated checks of the de-gated V4.1-only table projection (2026-12-29
// fixed-formula ruling). Sources, formula, clock, compiled self marker, the
// marker-id offset, guards, V4 / buffs-off abstention, idempotency, receipt
// tampering and trilingual notes.
import test from 'node:test'
import assert from 'node:assert/strict'
import {heroSkills} from '../src/dict/heroskills.js'
import {heroes} from '../src/dict/heroes.js'
import {skillModel} from '../src/dict/skillmodel.js'
import {skillOf} from '../src/skillmodel.js'
import {builtinModel4,lineUp4,simulate4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {projectV41ScarlettSelfTable,isV41ScarlettSelfTableReceipt,scarlettSelfTableNotes,
  scarlettSelfTableValue,scarlettSelfTableClockMs} from '../src/sim41-scarlett-self-table.js'
import {v41ScarlettSelfTableNotes,simulationScheduleStatus} from '../src/sim41-basic-star-output.js'
import {simulationRulePresentation} from '../src/simulator-rule-notes.js'

const HERO=50026,STAT=76050
const rowOf=id=>heroSkills[HERO].skills.find(s=>s.id===id)
const SPEC={502610:[0,1,1,0.03],502611:[1,6,1,0.06],502612:[2,11,5,0.09],502613:[3,16,10,0.12],502614:[4,21,20,0.15]}
const TIERS=Object.keys(SPEC).map(Number).map(rowOf)
const hero=(id,skills=[],fields={})=>({id,unitType:1,hp:1_000_000_000,soldiers:100,gear:[],level:150,
  star:1,weapon:0,effects:[{effectId:50015,value:10000}],skills,...fields})
const carry=(skillId,skillLv,slot=2)=>({skillId,skillLv,slot})
const roster=h=>({heroes:[hero(50009),hero(50022),h,hero(50021),hero(50008)]})
const foe={heroes:[50010,50016,50017,50014,50012].map(id=>hero(id))}
const model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,seed:19,cap:40}
const runPair=(pair,opts={},m=model)=>simulate4WithEngine(pair[0],pair[1],m,1,{engineVersion:'v4.1',trace:true,...opts})
const run=(side,opts={},m=model)=>runPair([side,foe],opts,m)
const unitOf=h=>lineUp4({heroes:[h]})[0]
const project=(h,unit=unitOf(h))=>projectV41ScarlettSelfTable(h,unit,0)
const casts=(res,id)=>res.trace.filter(e=>e.heroId===HERO&&e.skillId===id)
const receipts=res=>res.engineExperiment?.applied?.filter(isV41ScarlettSelfTableReceipt)??[]
const tierHero=(row,lv=row.ml,fields={})=>hero(HERO,[carry(row.id,lv)],{star:row.nr,...fields})
const f32=Math.fround(.1)

test('the declared compact rows match the pinned source; s+20 is a marker-id offset, not an amount',()=>{
  for(const row of TIERS){
    const [star,nr,cap,base]=SPEC[row.id]
    assert.deepEqual([row.g,row.s??0,row.nr,row.ml,row.at,row.iv,row.cd,row.dr,row.pr,row.dt,row.bf,
      row.pc,row.pn,row.tc,row.oc],
      [502610,star,nr,cap,2,10000,10000,1,2,5,[row.id,502600,row.id+20].join('|'),'1|10|10','1|1|1','0|0|0','0|1|1'],
      String(row.id))
    assert.deepEqual(row.dp,[[base,0.002],[0.06,0]],String(row.id))
    for(const k of ['na','tt','pv','pp','rg','bc'])assert.equal(row[k],undefined,row.id+' '+k)
    assert.equal(skillOf(row.id),null,String(row.id))
    // The ally marker id is the carried id + 20 (502630..502634), never +0.20.
    assert.equal(row.id+20,502630+star)
    assert.equal(scarlettSelfTableValue(row.id,1),base+0.002)
    assert.equal(scarlettSelfTableValue(row.id,cap),base+0.002*cap)
    assert.notEqual(scarlettSelfTableValue(row.id,cap),base+0.20)
  }
  assert.equal(skillOf(502615).heroes[0],HERO)
  for(const bad of [0,21,-1,1.5,'1',undefined,NaN])assert.equal(scarlettSelfTableValue(502614,bad),null,String(bad))
  assert.equal(scarlettSelfTableValue(502615,1),null)
})

test('the declared clock is used, or the deterministic 9090 ms clock for an explicit +10% writer',()=>{
  const h=tierHero(TIERS[2])
  assert.equal(scarlettSelfTableClockMs(h),10000)
  assert.equal(scarlettSelfTableClockMs({...h,effects:undefined}),10000)
  assert.equal(scarlettSelfTableClockMs({...h,effects:null}),10000)
  assert.equal(scarlettSelfTableClockMs({...h,effects:[]}),10000)
  assert.equal(scarlettSelfTableClockMs({...h,effects:[{effectId:75750,value:0}]}),10000)
  assert.equal(scarlettSelfTableClockMs({...h,effects:[{effectId:75750,value:f32}]}),9090)
  assert.equal(scarlettSelfTableClockMs({...h,effects:[{effectId:75750,value:.1}]}),9090)
  for(const effects of [[{effectId:75750,value:.10002}],[{effectId:75750,value:.5}],[{effectId:75750,value:NaN}],
    [{effectId:75750,value:'0.1'}],[{effectId:75750,value:0},{effectId:75750,value:.1}],'effects',7]){
    assert.equal(scarlettSelfTableClockMs({...h,effects}),null,JSON.stringify(effects))
    assert.equal(projectV41ScarlettSelfTable({...h,effects},unitOf(h),0).reason,'unverified-scarlett-self-table-clock')
  }
})

test('each tier compiles a self-only marker with the declared amount, 9-second window and clock',()=>{
  for(const row of TIERS){
    const [star,,cap,base]=SPEC[row.id]
    for(const lv of new Set([1,cap])){
      const value=base+0.002*lv
      for(const [fields,clock,bps] of [[{},10000,0],[{effects:[{effectId:75750,value:f32}]},9090,1000]]){
        const h=tierHero(row,lv,fields),out=project(h)
        assert.equal(out.reason,null,row.id+' Lv'+lv+' '+clock)
        const ps=out.unit.skills.at(-1)
        assert.deepEqual([ps.id,ps.at,ps.every,ps.ratio,ps.enemyCount,ps.shield,ps.gorilla,ps.rule],[row.id,clock,clock,0,0,null,0,null])
        assert.deepEqual(ps.slots,{});assert.deepEqual(ps.state,{dealt:1,taken:1,staticDealt:1,countered:0})
        // Self-only: one marker, no ally slot, no shield, no enemy settlement.
        assert.deepEqual(ps.buffs,[{id:row.id,every:9000,count:1,onEnemy:false,slots:new Map(),selfWeight:1,
          effects:new Map([[STAT,value]])}])
        const rc=out.receipt
        assert.equal(isV41ScarlettSelfTableReceipt({...rc,side:0}),true)
        assert.deepEqual([rc.kind,rc.basis,rc.skillId,rc.star,rc.skillLv,rc.weapon,rc.effectId,rc.markerId,rc.buffStat,
          rc.buffAmount,rc.durationMs,rc.firstMs,rc.repeatMs,rc.openingCooldownBps,rc.parentScheduled,
          rc.evidence,rc.reportVerified,rc.sourceVersion],
          ['scarlett-self-mitigation-table','table-projected-scarlett-self-mitigation',row.id,star,lv,0,row.id*10,
            row.id,STAT,value,9000,clock,clock,bps,true,'skill-table-estimate',false,'1.0.328'])
        for(const side of [0,1]){
          const pair=side===0?[roster(h),foe]:[foe,roster(h)]
          const res=runPair(pair),events=casts(res,row.id)
          assert.deepEqual(events.slice(0,2).map(e=>[e.t,e.hits]),[[clock,[]],[clock*2,[]]],row.id+' Lv'+lv)
          assert.equal(receipts(res).length,1)
          assert.deepEqual([receipts(res)[0].side,receipts(res)[0].slot,receipts(res)[0].buffAmount],[side,3,value])
        }
        const status=simulationScheduleStatus([roster(h),foe],run(roster(h)).engineExperiment)[0][2]
        assert.ok(status.scheduled&&!status.omitted.includes(row.id))
      }
    }
  }
})

test('actor, weapon, carry, parent, rank, level and already-compiled guards abstain with their reasons',()=>{
  const row=TIERS[2],h=tierHero(row),u=unitOf(h)
  const P='unverified-scarlett-self-table-',CARRY=P+'low-star-carry'
  const cases=[
    ['weapon 1',{...h,weapon:1},u,P+'weapon'],
    ['weapon 10',{...h,weapon:10},u,P+'weapon'],
    ['weapon string',{...h,weapon:'0'},u,P+'weapon'],
    ['weapon missing',(()=>{const {weapon,...rest}=h;return rest})(),u,P+'weapon'],
    ['wrong hero',{...h,id:50007},u,P+'actor'],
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
    ['unknown carry',{...h,skills:[carry(row.id,row.ml),carry(999999,1,1)]},u,CARRY],
    ['duplicate slot',{...h,skills:[carry(row.id,row.ml),carry(500602,1,2)]},u,CARRY],
    ['duplicate skill',{...h,skills:[carry(row.id,row.ml),carry(row.id,row.ml,1)]},u,CARRY],
    ['zero skill level',{...h,skills:[carry(row.id,0)]},u,CARRY],
    ['no parent',{...h,skills:[carry(502622,1,2)]},u,'missing-or-competing-scarlett-self-table-low-star-parent'],
    ['parent in slot 1',{...h,skills:[carry(row.id,row.ml,1)]},u,CARRY],
    ['second base parent',{...h,skills:[carry(row.id,row.ml),carry(502613,10,1)]},u,'missing-or-competing-scarlett-self-table-low-star-parent'],
    ['top row only',{...h,skills:[carry(502615,30)],star:26},u,'missing-or-competing-scarlett-self-table-low-star-parent'],
    ['already projected',h,{...u,skills:[{id:row.id}]},'scarlett-self-table-parent-already-scheduled'],
    ['top compiled',h,{...u,skills:[{id:502615}]},'scarlett-self-table-parent-already-scheduled'],
  ]
  for(const [name,raw,unit,reason] of cases){
    const out=projectV41ScarlettSelfTable(raw,unit,0)
    assert.equal(out.receipt,null,name);assert.equal(out.unit,unit,name);assert.equal(out.reason,reason,name)
  }
  // A compiled row of another group (the 502630 passive group) is not this family.
  assert.equal(project(h,{...u,skills:[{id:502632}]}).reason,null)
  const first=project(h),again=projectV41ScarlettSelfTable(h,first.unit,0)
  assert.equal(again.receipt,null);assert.equal(again.reason,'scarlett-self-table-parent-already-scheduled')
  assert.equal(again.unit,first.unit)
  // A fitted model on the carried row abstains (no fitted lower row is allowed).
  // The compiled unit is built before the model is patched: a fitted lower row
  // would otherwise change the unit itself.
  const had=Object.hasOwn(skillModel,'502612'),saved=skillModel['502612']
  try{
    skillModel['502612']={heroes:[HERO],intervalMs:10000,firstCastMs:10000,buffs:{}}
    assert.equal(skillOf(502612).heroes[0],HERO)
    assert.equal(projectV41ScarlettSelfTable(h,u,0).reason,'scarlett-self-table-parent-already-scheduled')
  } finally { if(had)skillModel['502612']=saved;else delete skillModel['502612'] }
  assert.equal(project(h).reason,null)
})

test('V4, buffs-off and the fitted five-star 502615 are untouched',()=>{
  for(const row of TIERS){
    const h=tierHero(row)
    assert.deepEqual(casts(simulate4(roster(h),foe,model,1,{trace:true}),row.id),[])
    assert.deepEqual(receipts(run(roster(h),{engineVersion:'v4'})),[])
    assert.deepEqual(receipts(run(roster(h),{},{...model,buffs:0})),[])
    assert.deepEqual(casts(run(roster(h),{},{...model,buffs:0}),row.id),[])
  }
  // The fitted five-star row keeps its own clock and is never a table receipt.
  const five=run(roster(hero(HERO,[carry(502615,30)],{star:26})))
  assert.equal(receipts(five).length,0)
  assert.deepEqual(casts(five,502615).slice(0,2).map(e=>e.t),[9090,18180])
  // The ally marker rows 502630-502634 and the shield 502600 are never projected.
  for(const id of [502630,502631,502632,502633,502634,502600]){
    const res=run(roster(hero(HERO,[carry(id,1)],{star:1})))
    assert.equal(receipts(res).length,0,String(id))
  }
})

test('receipt validation rejects tampered math; the trilingual notes disclose the self-only limits',()=>{
  const row=TIERS[0],rc={...project(tierHero(row)).receipt,side:0}
  assert.equal(isV41ScarlettSelfTableReceipt(rc),true)
  const tampered=[
    {...rc,buffAmount:0.03},{...rc,buffAmount:0.23},{...rc,effectId:502610},{...rc,markerId:502630},
    {...rc,buffStat:75251},{...rc,durationMs:10000},{...rc,firstMs:9090},{...rc,repeatMs:9090},{...rc,firstMs:9090,repeatMs:9090,openingCooldownBps:0},
    {...rc,openingCooldownBps:1000},{...rc,weapon:1},{...rc,star:1},{...rc,skillLv:2},
    {...rc,skillId:502615},{...rc,heroId:50007},{...rc,side:2},{...rc,slot:0},
    {...rc,parentScheduled:false},{...rc,evidence:'opened-exact-carry'},{...rc,reportVerified:true},
    {...rc,sourceVersion:'1.0.327'},{...rc,sourceNote:rc.sourceNote+'.'},{...rc,basis:'other'},
    {...rc,kind:'scarlett-self-mitigation-estimate'},null,undefined,7,'receipt'
  ]
  for(const bad of tampered)assert.equal(isV41ScarlettSelfTableReceipt(bad),false,JSON.stringify(bad))
  for(const lang of ['en','de','zh']){
    const [note]=scarlettSelfTableNotes([rc,{...rc,side:3},{...rc,skillId:502615}],lang)
    assert.ok(note.startsWith('A '+(heroes[HERO][lang]??heroes[HERO].name)+' · '),lang)
    assert.match(note,{en:/reduces damage to Scarlett herself by a nominal 3\.2% for 9 seconds/,
      de:/verringert Scarlets erlittenen Schaden 9 Sekunden lang um nominal 3,2\s*%/,
      zh:/使 Scarlett 自身受到的伤害名义降低 3\.2%，持续 9 秒/}[lang])
    assert.match(note,{en:/Self-only: count 1, self weight 1, no enemy slots and no hostile hit/,
      de:/Nur selbst: Anzahl 1, Eigengewicht 1, keine Gegnerplätze und kein gegnerischer Treffer/,
      zh:/仅自身：数量 1、自身权重 1、无敌方位置、无敌方命中/}[lang])
    assert.match(note,{en:/The adjacent-ally reduction marker and the 502600 shield are not projected and their recipient branches remain unmodeled/,
      de:/Der Reduktionsmarker für den benachbarten Verbündeten und der Schild 502600 werden nicht projiziert und ihre Empfängerzweige bleiben unmodelliert/,
      zh:/相邻友军减伤标记与 502600 护盾未投影，其受体分支仍未建模/}[lang])
    assert.match(note,{en:/No opened report or speed proof is required/,
      de:/Kein geöffneter Bericht oder Tempo-Nachweis ist erforderlich/,
      zh:/无需已打开战报或速度证明/}[lang])
    assert.match(note,{en:/Not report-confirmed\./,de:/Nicht durch Kampfberichte bestätigt\./,zh:/未经战报确认。/}[lang])
    assert.deepEqual(v41ScarlettSelfTableNotes([rc],lang),[note])
    const view=simulationRulePresentation({engineApplied:[rc]},lang)
    assert.deepEqual(view.sides[0],[note.slice(2)]);assert.equal(view.hasUnlisted,false)
  }
  assert.equal(scarlettSelfTableNotes([rc],'fr').length,1)
})
