// Murphy base Barrier zero- to four-star (500610-500614): dedicated checks of
// the de-gated V4.1-only table projection (2026-12-29 fixed-formula ruling).
// Sources, formula, clock, compiled cast and grant, the opening 76051 veto,
// guards, the unchanged physical-skill whitelist, V4 / buffs-off abstention,
// idempotency, receipt tampering and trilingual notes.
import test from 'node:test'
import assert from 'node:assert/strict'
import {heroSkills} from '../src/dict/heroskills.js'
import {heroes} from '../src/dict/heroes.js'
import {skillModel} from '../src/dict/skillmodel.js'
import {skillOf} from '../src/skillmodel.js'
import {builtinModel4,lineUp4,simulate4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {TAKEN_STATE_EXPONENT} from '../src/buffmodel.js'
import {projectV41MurphyBaseBarrierLowStar,isMurphyBaseBarrierLowStarReceipt,
  murphyBaseBarrierLowStarNotes,murphyBaseBarrierLowStarValueBps,
  murphyBaseBarrierLowStarOpeningVeto} from '../src/sim41-murphy-base-barrier-low-star.js'
import {murphyBaseCastSpec,murphyBasePhysicalFactor} from '../src/sim41-murphy-base-barrier.js'
import {v41MurphyBaseBarrierLowStarNotes,simulationScheduleStatus} from '../src/sim41-basic-star-output.js'
import {simulationRulePresentation} from '../src/simulator-rule-notes.js'

const HERO=50006,STAT=76051
const rowOf=id=>heroSkills[HERO].skills.find(s=>s.id===id)
const SPEC={500610:[0,1,1,5000,2],500611:[1,6,1,6000,2],500612:[2,11,5,6000,2],500613:[3,16,10,7000,2],500614:[4,21,20,7000,5]}
const TIERS=Object.keys(SPEC).map(Number).map(rowOf)
const hero=(id,skills=[],fields={})=>({id,unitType:1,hp:1_000_000_000,soldiers:100,gear:[],level:150,
  star:1,weapon:0,effects:[{effectId:50015,value:10000}],skills,...fields})
const carry=(skillId,skillLv,slot=2)=>({skillId,skillLv,slot})
const roster=h=>({heroes:[hero(50009),h,hero(50022),hero(50021),hero(50008)]})
const foe={heroes:[50010,50016,50017,50014,50012].map(id=>hero(id))}
const model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,seed:19,cap:40}
const runPair=(pair,opts={},m=model)=>simulate4WithEngine(pair[0],pair[1],m,1,{engineVersion:'v4.1',trace:true,...opts})
const run=(side,opts={},m=model)=>runPair([side,foe],opts,m)
const unitOf=h=>lineUp4({heroes:[h]})[0]
const project=(h,unit=unitOf(h),sideHeroes)=>projectV41MurphyBaseBarrierLowStar(h,unit,0,{sideHeroes})
const casts=(res,id)=>res.trace.filter(e=>e.heroId===HERO&&e.skillId===id)
const receipts=res=>res.engineExperiment?.applied?.filter(isMurphyBaseBarrierLowStarReceipt)??[]
const tierHero=(row,lv=row.ml,fields={})=>hero(HERO,[carry(row.id,lv)],{star:row.nr,...fields})

test('the declared dictionary rows match the pinned source for 500610-500614 and the EW10 replacement',()=>{
  for(const row of TIERS){
    const [star,nr,cap]=SPEC[row.id]
    assert.deepEqual([row.g,row.s??0,row.nr,row.ml,row.at,row.iv,row.cd,row.dr,row.rg,row.pr,row.dt,row.bf],
      [500610,star,nr,cap,2,10000,10000,1,40,2,3,String(row.id)],String(row.id))
    assert.equal(row.pc,star<4?'5':undefined,String(row.id))
    for(const k of ['na','dp','tt','pv','pp','pn','tc','oc','bc'])assert.equal(row[k],undefined,row.id+' '+k)
    assert.equal(skillOf(row.id),null,String(row.id))
    assert.equal(murphyBaseBarrierLowStarValueBps(row.id,1),(star<2?1500:2000)+30)
    assert.equal(murphyBaseBarrierLowStarValueBps(row.id,cap),(star<2?1500:2000)+30*cap)
  }
  assert.equal(rowOf(500650).g,500650);assert.equal(rowOf(500650).iv,10000)
  for(const bad of [0,21,-1,1.5,'1',undefined,NaN])assert.equal(murphyBaseBarrierLowStarValueBps(500614,bad),null,String(bad))
  assert.equal(murphyBaseBarrierLowStarValueBps(500615,1),null)
})

test('each tier compiles a buff-less cast that grants the declared marker on the 10000 ms clock',()=>{
  for(const row of TIERS){
    const [star,,cap,windowMs,targetCount]=SPEC[row.id]
    for(const lv of new Set([1,cap])){
      const bps=(star<2?1500:2000)+30*lv,h=tierHero(row,lv),out=project(h)
      assert.equal(out.reason,null,row.id+' Lv'+lv)
      const ps=out.unit.skills.at(-1)
      assert.deepEqual([ps.id,ps.at,ps.every,ps.ratio,ps.enemyCount,ps.shield,ps.gorilla,ps.rule],[row.id,10000,10000,0,0,null,0,null])
      assert.deepEqual(ps.slots,{});assert.deepEqual(ps.buffs,[]);assert.deepEqual(ps.state,{dealt:1,taken:1,staticDealt:1,countered:0})
      // The compiled cast is owned by the existing cast-ownership map.
      assert.deepEqual(murphyBaseCastSpec(out.unit,ps),{slot:1,skillId:row.id,star,skillLv:lv,clockMs:10000,
        windowMs,valueBps:bps,targetCount})
      assert.equal(murphyBaseCastSpec({...out.unit,id:50007},ps),null)
      const rc=out.receipt
      assert.equal(isMurphyBaseBarrierLowStarReceipt({...rc,side:0}),true)
      assert.deepEqual([rc.kind,rc.skillId,rc.star,rc.skillLv,rc.weapon,rc.valueBps,rc.windowMs,rc.clockMs,rc.targetCount,
        rc.markerId,rc.effectId,rc.buffStat,rc.parentScheduled,rc.evidence,rc.reportVerified,rc.sourceVersion],
        ['murphy-base-barrier-low-star-tactic',row.id,star,lv,0,bps,windowMs,10000,targetCount,row.id,row.id*10,
          STAT,true,'skill-table-estimate',false,'1.0.328'])
      for(const side of [0,1]){
        const pair=side===0?[roster(h),foe]:[foe,roster(h)]
        const res=runPair(pair),events=casts(res,row.id),recipients=targetCount===2?[1,2]:[1,2,3,4,5]
        assert.deepEqual(events.slice(0,2).map(e=>[e.t,e.hits,e.murphyBaseGrant]),
          [10000,20000].map(t=>[t,[],{markerId:row.id,statId:STAT,grantedAt:t,expiresAt:t+windowMs,valueBps:bps,recipients}]),
          row.id+' Lv'+lv)
        assert.equal(receipts(res).length,1)
        assert.deepEqual([receipts(res)[0].side,receipts(res)[0].slot,receipts(res)[0].valueBps],[side,2,bps])
      }
      const status=simulationScheduleStatus([roster(h),foe],run(roster(h)).engineExperiment)[0][1]
      assert.ok(status.scheduled&&!status.omitted.includes(row.id))
    }
  }
  for(const weapon of [0,1,9])assert.equal(project(tierHero(TIERS[2],1,{weapon})).reason,null,'weapon '+weapon)
})

test('the existing physical-skill whitelist and shared mitigation transform are unchanged',()=>{
  const h=tierHero(TIERS[2]),out=project(h),ps=out.unit.skills.at(-1),spec=murphyBaseCastSpec(out.unit,ps)
  const model501505=skillModel[501505],source={id:50015,gorilla:false}
  const skill={id:501505,ratio:1,state:{taken:model501505.buffState.taken}}
  const grant={at:10000,until:10000+spec.windowMs,valueBps:spec.valueBps}
  const factor=Math.pow(1-spec.valueBps/10000,TAKEN_STATE_EXPONENT)
  assert.equal(murphyBasePhysicalFactor(grant,10001,source,skill,new Map()),factor)
  assert.equal(murphyBasePhysicalFactor(grant,9999,source,skill,new Map()),1)
  assert.equal(murphyBasePhysicalFactor(grant,10000+spec.windowMs,source,skill,new Map()),1)
  assert.equal(murphyBasePhysicalFactor(grant,10001,source,skill,new Map([[STAT,.31]])),1)
  assert.equal(murphyBasePhysicalFactor(grant,10001,{...source,id:50016},{...skill,id:501645},new Map()),1)
  assert.equal(murphyBasePhysicalFactor(grant,10001,source,{...skill,id:999999},new Map()),1)
  assert.equal(murphyBasePhysicalFactor(grant,10001,{...source,gorilla:true},skill,new Map()),1)
  assert.equal(murphyBasePhysicalFactor(grant,10001,source,{...skill,state:{taken:.8}},new Map()),1)
  assert.equal(murphyBasePhysicalFactor(null,10001,source,skill,new Map()),1)
})

test('an explicit opening 76051 anywhere on the side vetoes the projection',()=>{
  const h=tierHero(TIERS[0]),others=[hero(50009),hero(50022),hero(50021),hero(50008)]
  assert.equal(murphyBaseBarrierLowStarOpeningVeto(undefined),false)
  assert.equal(murphyBaseBarrierLowStarOpeningVeto(null),false)
  assert.equal(murphyBaseBarrierLowStarOpeningVeto('heroes'),true)
  assert.equal(murphyBaseBarrierLowStarOpeningVeto([h,...others]),false)
  assert.equal(murphyBaseBarrierLowStarOpeningVeto([h,{...others[0],effects:[]},...others.slice(1)]),false)
  assert.equal(murphyBaseBarrierLowStarOpeningVeto([h,{...others[3],effects:[{effectId:50015,value:1},{effectId:STAT,value:.15}]},...others.slice(0,3)]),true)
  assert.equal(murphyBaseBarrierLowStarOpeningVeto([{...h,effects:[{effectId:STAT,value:.15}]},...others]),true)
  // Default: only the actor's own effects are checked.
  assert.equal(project({...h,effects:[{effectId:STAT,value:.15}]}).reason,'murphy-base-barrier-low-star-opening-76051')
  assert.equal(project(h).reason,null)
  const vetoed=project(h,unitOf(h),[h,{...others[3],effects:[{effectId:STAT,value:.15}]},...others.slice(0,3)])
  assert.equal(vetoed.receipt,null);assert.equal(vetoed.reason,'murphy-base-barrier-low-star-opening-76051')
  // In the engine the side veto is applied to every hero of the side.
  const side={heroes:[others[0],h,others[1],others[2],{...others[3],effects:[{effectId:50015,value:10000},{effectId:STAT,value:.15}]}]}
  assert.equal(receipts(run(side)).length,0)
  assert.deepEqual(casts(run(side),500610),[])
  assert.equal(receipts(run(roster(h))).length,1)
})

test('actor, weapon, carry, parent, rank, level and already-compiled guards abstain with their reasons',()=>{
  const row=TIERS[2],h=tierHero(row),u=unitOf(h)
  const P='unverified-murphy-base-barrier-low-star-'
  const cases=[
    ['weapon 10',{...h,weapon:10},u,P+'weapon'],
    ['weapon 30',{...h,weapon:30},u,P+'weapon'],
    ['weapon -1',{...h,weapon:-1},u,P+'weapon'],
    ['weapon 1.5',{...h,weapon:1.5},u,P+'weapon'],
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
    ['unknown carry',{...h,skills:[carry(row.id,row.ml),carry(999999,1,1)]},u,P+'carry'],
    ['duplicate slot',{...h,skills:[carry(row.id,row.ml),carry(500602,1,2)]},u,P+'carry'],
    ['duplicate skill',{...h,skills:[carry(row.id,row.ml),carry(row.id,row.ml,1)]},u,P+'carry'],
    ['zero skill level',{...h,skills:[carry(row.id,0)]},u,P+'carry'],
    ['no parent',{...h,skills:[carry(500602,1,2)]},u,'missing-or-competing-murphy-base-barrier-low-star-parent'],
    ['parent in slot 1',{...h,skills:[carry(row.id,row.ml,1)]},u,P+'carry'],
    ['EW10 family carried',{...h,skills:[carry(row.id,row.ml),carry(500652,1,1)]},u,'missing-or-competing-murphy-base-barrier-low-star-parent'],
    ['second base parent',{...h,skills:[carry(row.id,row.ml),carry(500613,10,1)]},u,'missing-or-competing-murphy-base-barrier-low-star-parent'],
    ['top row only',{...h,skills:[carry(500615,30)],star:26},u,'missing-or-competing-murphy-base-barrier-low-star-parent'],
    ['already projected',h,{...u,skills:[{id:row.id}]},'murphy-base-barrier-low-star-parent-already-scheduled'],
    ['top compiled',h,{...u,skills:[{id:500615}]},'murphy-base-barrier-low-star-parent-already-scheduled'],
    ['EW family compiled',h,{...u,skills:[{id:500652}]},'murphy-base-barrier-low-star-parent-already-scheduled'],
  ]
  for(const [name,raw,unit,reason] of cases){
    const out=projectV41MurphyBaseBarrierLowStar(raw,unit,0,{})
    assert.equal(out.receipt,null,name);assert.equal(out.unit,unit,name);assert.equal(out.reason,reason,name)
  }
  const first=project(h),again=projectV41MurphyBaseBarrierLowStar(h,first.unit,0,{})
  assert.equal(again.receipt,null);assert.equal(again.reason,'murphy-base-barrier-low-star-parent-already-scheduled')
  assert.equal(again.unit,first.unit)
})

test('V4, buffs-off, the five-star row and the EW10 family are untouched',()=>{
  for(const row of TIERS){
    const h=tierHero(row)
    assert.deepEqual(casts(simulate4(roster(h),foe,model,1,{trace:true}),row.id),[])
    assert.deepEqual(receipts(run(roster(h),{engineVersion:'v4'})),[])
    assert.deepEqual(receipts(run(roster(h),{},{...model,buffs:0})),[])
    assert.deepEqual(casts(run(roster(h),{},{...model,buffs:0}),row.id),[])
    // Without an opened report nothing is scheduled, with or without the legacy path.
    assert.deepEqual(casts(run(roster(h)),row.id).slice(0,2).map(e=>e.t),[10000,20000])
  }
  // The five-star row and the EW10 family are never table receipts.
  for(const [id,lv,star] of [[500615,30,26],[500652,1,11]]){
    assert.equal(receipts(run(roster(hero(HERO,[carry(id,lv)],{star})))).length,0,String(id))
    assert.deepEqual(casts(run(roster(hero(HERO,[carry(id,lv)],{star}))),id),[])
  }
})

test('receipt validation rejects tampered math; the trilingual notes disclose the uncovered consumer branches',()=>{
  const row=TIERS[0],rc={...project(tierHero(row)).receipt,side:0}
  assert.equal(isMurphyBaseBarrierLowStarReceipt(rc),true)
  const tampered=[
    {...rc,valueBps:1500},{...rc,valueBps:rc.valueBps+1},{...rc,windowMs:6000},{...rc,clockMs:9090},
    {...rc,targetCount:5},{...rc,markerId:500611},{...rc,effectId:500610},{...rc,buffStat:76050},
    {...rc,weapon:10},{...rc,star:1},{...rc,skillLv:2},{...rc,skillId:500615},{...rc,heroId:50007},
    {...rc,side:2},{...rc,slot:0},{...rc,parentScheduled:false},{...rc,evidence:'opened-exact-carry'},
    {...rc,reportVerified:true},{...rc,sourceVersion:'1.0.327'},{...rc,sourceNote:rc.sourceNote+'.'},
    {...rc,kind:'murphy-base-barrier'},null,undefined,7,'receipt'
  ]
  for(const bad of tampered)assert.equal(isMurphyBaseBarrierLowStarReceipt(bad),false,JSON.stringify(bad))
  for(const lang of ['en','de','zh']){
    const [note]=murphyBaseBarrierLowStarNotes([rc,{...rc,side:3},{...rc,skillId:500615}],lang)
    assert.ok(note.startsWith('A '+(heroes[HERO][lang]??heroes[HERO].name)+' · '),lang)
    assert.match(note,{en:/living front-row heroes receive a nominal 15\.3% physical-protection marker for 5 seconds/,
      de:/lebende Helden der vorderen Reihe für 5 Sekunden einen physischen Schutzmarker mit nominal 15,3\s*%/,
      zh:/为存活的前排英雄施加 15\.3% 的物理防护标记，持续 5 秒/}[lang])
    assert.match(note,{en:/every consumer branch outside that whitelist are not covered/,
      de:/jeder Verbraucherzweig außerhalb dieser Whitelist sind nicht abgedeckt/,
      zh:/白名单之外的任何消耗分支均未覆盖/}[lang])
    assert.match(note,{en:/No opened report, opening proof or tactic-speed proof is required/,
      de:/Kein geöffneter Bericht, Anfangs- oder Taktik-Tempo-Nachweis ist erforderlich/,
      zh:/无需已打开战报、开场证明或战技速度证明/}[lang])
    assert.match(note,{en:/Not report-confirmed\./,de:/Nicht durch Kampfberichte bestätigt\./,zh:/未经战报确认。/}[lang])
    const [wide]=murphyBaseBarrierLowStarNotes([{...project(tierHero(TIERS[4])).receipt,side:0}],lang)
    assert.match(wide,{en:/all living regular allies/,de:/alle lebenden regulären Verbündeten/,zh:/所有存活的普通友军/}[lang])
    assert.deepEqual(v41MurphyBaseBarrierLowStarNotes([rc],lang),[note])
    const view=simulationRulePresentation({engineApplied:[rc]},lang)
    assert.deepEqual(view.sides[0],[note.slice(2)]);assert.equal(view.hasUnlisted,false)
  }
  assert.equal(murphyBaseBarrierLowStarNotes([rc],'fr').length,1)
})
