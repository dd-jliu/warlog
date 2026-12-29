// Marshall base Command Strategy zero- to four-star (500810-500814):
// dedicated checks of the de-gated V4.1-only table projection (2026-12-29
// fixed-formula ruling). Sources, formula, clock, compiled buff, guards, the
// code-state writer safety rule, V4 / buffs-off abstention, idempotency,
// receipt tampering and trilingual notes.
import test from 'node:test'
import assert from 'node:assert/strict'
import {heroSkills} from '../src/dict/heroskills.js'
import {heroes} from '../src/dict/heroes.js'
import {skillModel} from '../src/dict/skillmodel.js'
import {skillOf} from '../src/skillmodel.js'
import {builtinModel4,lineUp4,simulate4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {projectV41MarshallBaseCommandLowStar,isMarshallBaseCommandLowStarReceipt,
  marshallBaseCommandLowStarNotes,marshallBaseCommandAttackBps,
  marshallBaseCommandLowStarSafe} from '../src/sim41-marshall-base-command-low-star.js'
import {v41MarshallBaseCommandLowStarNotes,simulationScheduleStatus} from '../src/sim41-basic-star-output.js'
import {simulationRulePresentation} from '../src/simulator-rule-notes.js'

const HERO=50008,STAT=75151
const rowOf=id=>heroSkills[HERO].skills.find(s=>s.id===id)
const SPEC={500810:[0,1,1,600,6000],500811:[1,6,1,600,7000],500812:[2,11,5,600,7000],
  500813:[3,16,10,900,7000],500814:[4,21,20,900,8000]}
const TIERS=Object.keys(SPEC).map(Number).map(rowOf)
const hero=(id,skills=[],fields={})=>({id,unitType:1,hp:1_000_000_000,soldiers:100,gear:[],level:150,
  star:1,weapon:0,effects:[{effectId:50015,value:10000}],skills,...fields})
const carry=(skillId,skillLv,slot=2)=>({skillId,skillLv,slot})
const roster=h=>({heroes:[hero(50006),hero(50009),h,hero(50022),hero(50021)]})
const foe={heroes:[50010,50016,50017,50014,50012].map(id=>hero(id))}
const model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,seed:19,cap:40}
const runPair=(pair,opts={},m=model)=>simulate4WithEngine(pair[0],pair[1],m,1,{engineVersion:'v4.1',trace:true,...opts})
const run=(side,opts={},m=model)=>runPair([side,foe],opts,m)
const unitOf=h=>lineUp4({heroes:[h]})[0]
const project=(h,unit=unitOf(h))=>projectV41MarshallBaseCommandLowStar(h,unit,0)
const casts=(res,id)=>res.trace.filter(e=>e.heroId===HERO&&e.skillId===id)
const receipts=res=>res.engineExperiment?.applied?.filter(isMarshallBaseCommandLowStarReceipt)??[]
const tierHero=(row,lv=row.ml,fields={})=>hero(HERO,[carry(row.id,lv)],{star:row.nr,...fields})

test('the declared dictionary rows match the pinned source for 500810-500814 and the EW10 replacement',()=>{
  for(const row of TIERS){
    const [star,nr,cap,baseBps,windowMs]=SPEC[row.id]
    assert.deepEqual([row.g,row.s??0,row.nr,row.ml,row.at,row.iv,row.cd,row.dr,row.pr,row.dt,row.bf],
      [500810,star,nr,cap,2,12000,12000,1,2,5,String(row.id)],String(row.id))
    for(const k of ['na','dp','pc','pn','tc','oc','bc','tt','pv','pp','rg'])assert.equal(row[k],undefined,row.id+' '+k)
    assert.equal(skillOf(row.id),null,String(row.id))
    assert.equal(marshallBaseCommandAttackBps(row.id,1),baseBps+15)
    assert.equal(marshallBaseCommandAttackBps(row.id,cap),baseBps+15*cap)
    assert.equal(windowMs>0,true)
  }
  assert.equal(rowOf(500850).g,500850);assert.equal(rowOf(500850).iv,12000)
  assert.equal(skillOf(500815).heroes[0],HERO)
  for(const bad of [0,21,-1,1.5,'1',undefined,NaN])assert.equal(marshallBaseCommandAttackBps(500814,bad),null,String(bad))
  assert.equal(marshallBaseCommandAttackBps(500815,1),null)
})

test('each tier and level compiles a buff-only team attack marker on the declared 12000 ms clock',()=>{
  for(const row of TIERS){
    const [star,,cap,baseBps,windowMs]=SPEC[row.id]
    for(const lv of new Set([1,cap])){
      const bps=baseBps+15*lv,h=tierHero(row,lv),out=project(h)
      assert.equal(out.reason,null,row.id+' Lv'+lv)
      const ps=out.unit.skills.at(-1)
      assert.deepEqual([ps.id,ps.at,ps.every,ps.ratio,ps.enemyCount,ps.shield,ps.gorilla,ps.rule],[row.id,12000,12000,0,0,null,0,null])
      assert.deepEqual(ps.slots,{});assert.deepEqual(ps.state,{dealt:1,taken:1,staticDealt:1,countered:0})
      // Attack only: one marker, no crit-rate write, no damage coefficient.
      assert.deepEqual(ps.buffs,[{id:row.id,every:windowMs,count:5,onEnemy:false,selfWeight:0,
        slots:new Map([1,2,3,4,5].map(k=>[k,1])),effects:new Map([[STAT,bps/10000]])}])
      const rc=out.receipt
      assert.equal(isMarshallBaseCommandLowStarReceipt({...rc,side:0}),true)
      assert.deepEqual([rc.kind,rc.skillId,rc.star,rc.skillLv,rc.weapon,rc.attackBps,rc.buffAmount,rc.buffId,
        rc.buffStat,rc.buffDurationMs,rc.clockMs,rc.recipientCount,rc.critRateNotSimulated,rc.parentScheduled,
        rc.evidence,rc.reportVerified,rc.sourceVersion],
        ['marshall-base-command-low-star-tactic',row.id,star,lv,0,bps,bps/10000,row.id,STAT,windowMs,12000,5,
          star>=2?true:undefined,true,'skill-table-estimate',false,'1.0.328'])
      for(const side of [0,1]){
        const pair=side===0?[roster(h),foe]:[foe,roster(h)]
        const res=runPair(pair),events=casts(res,row.id)
        assert.deepEqual(events.slice(0,2).map(e=>[e.t,e.hits]),[[12000,[]],[24000,[]]],row.id+' Lv'+lv)
        assert.equal(receipts(res).length,1)
        assert.deepEqual([receipts(res)[0].side,receipts(res)[0].slot,receipts(res)[0].attackBps],[side,3,bps])
      }
      const status=simulationScheduleStatus([roster(h),foe],run(roster(h)).engineExperiment)[0][2]
      assert.ok(status.scheduled&&!status.omitted.includes(row.id))
    }
  }
  // Weapon 0..9 projects; the base family is replaced from EW10.
  for(const weapon of [0,1,9])assert.equal(project(tierHero(TIERS[2],1,{weapon})).reason,null,'weapon '+weapon)
})

test('actor, weapon, carry, parent, rank, level and already-compiled guards abstain with their reasons',()=>{
  const row=TIERS[2],h=tierHero(row),u=unitOf(h)
  const P='unverified-marshall-base-command-low-star-'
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
    ['duplicate slot',{...h,skills:[carry(row.id,row.ml),carry(500802,1,2)]},u,P+'carry'],
    ['duplicate skill',{...h,skills:[carry(row.id,row.ml),carry(row.id,row.ml,1)]},u,P+'carry'],
    ['zero skill level',{...h,skills:[carry(row.id,0)]},u,P+'carry'],
    ['no parent',{...h,skills:[carry(500802,1,2)]},u,'missing-or-competing-marshall-base-command-low-star-parent'],
    ['parent in slot 1',{...h,skills:[carry(row.id,row.ml,1)]},u,P+'carry'],
    ['EW10 family carried',{...h,skills:[carry(row.id,row.ml),carry(500852,1,1)]},u,'missing-or-competing-marshall-base-command-low-star-parent'],
    ['second base parent',{...h,skills:[carry(row.id,row.ml),carry(500813,10,1)]},u,'missing-or-competing-marshall-base-command-low-star-parent'],
    ['top row only',{...h,skills:[carry(500815,30)],star:26},u,'missing-or-competing-marshall-base-command-low-star-parent'],
    ['already projected',h,{...u,skills:[{id:row.id}]},'marshall-base-command-low-star-parent-already-scheduled'],
    ['top compiled',h,{...u,skills:[{id:500815}]},'marshall-base-command-low-star-parent-already-scheduled'],
    ['EW family compiled',h,{...u,skills:[{id:500852}]},'marshall-base-command-low-star-parent-already-scheduled'],
  ]
  for(const [name,raw,unit,reason] of cases){
    const out=projectV41MarshallBaseCommandLowStar(raw,unit,0)
    assert.equal(out.receipt,null,name);assert.equal(out.unit,unit,name);assert.equal(out.reason,reason,name)
  }
  const first=project(h),again=projectV41MarshallBaseCommandLowStar(h,first.unit,0)
  assert.equal(again.receipt,null);assert.equal(again.reason,'marshall-base-command-low-star-parent-already-scheduled')
  assert.equal(again.unit,first.unit)
})

test('the code-state safety rule abstains when any compiled skill writes 75151 or 75750',()=>{
  const clean=[],units=lineUp4(roster(tierHero(TIERS[0])))
  assert.equal(marshallBaseCommandLowStarSafe([units,units,clean,clean]),true)
  assert.equal(marshallBaseCommandLowStarSafe([]),false)
  assert.equal(marshallBaseCommandLowStarSafe('teams'),false)
  assert.equal(marshallBaseCommandLowStarSafe([units,null]),false)
  assert.equal(marshallBaseCommandLowStarSafe([[{id:1,skills:null}],[]]),false)
  assert.equal(marshallBaseCommandLowStarSafe([[{id:1,skills:[{id:2,buffs:null}]}],[]]),false)
  assert.equal(marshallBaseCommandLowStarSafe([[{id:1,skills:[{id:2,buffs:[{effects:{}}]}]}],[]]),false)
  for(const effectId of [STAT,75750]){
    const writer=[{id:1,skills:[{id:2,buffs:[{effects:new Map([[effectId,0]])}]}]}]
    assert.equal(marshallBaseCommandLowStarSafe([units,units,writer,clean]),false,String(effectId))
    assert.equal(marshallBaseCommandLowStarSafe([writer,units,clean,clean]),false,String(effectId))
  }
  assert.equal(marshallBaseCommandLowStarSafe([units,units,[{id:1,skills:[{id:2,buffs:[{effects:new Map([[75251,.1]])}]}]}],clean]),true)
  // In the engine: a modeled 75750 writer on the opposing side vetoes the projection.
  const h=tierHero(TIERS[0]),writerHero=hero(50010,[carry(501015,30)])
  const saved=skillModel[501015].buffs
  try{
    // Nobody carries the writer skill yet: the projection applies.
    assert.equal(receipts(run(roster(h))).length,1)
    skillModel[501015].buffs={...saved,900001:{effects:{75750:{value:.1}},on:{self:1},durationMs:5000,perCast:1,n:1,allySlots:{1:1},enemySlots:{}}}
    const withWriter=heroes=>({heroes})
    const sameSide=[hero(50006),hero(50009),h,hero(50022),writerHero]
    // A modeled 75750 writer on either side vetoes the projection.
    assert.equal(receipts(runPair([withWriter(sameSide),foe])).length,0)
    assert.equal(receipts(runPair([roster(h),withWriter([writerHero,...foe.heroes.slice(1)])])).length,0)
  } finally { skillModel[501015].buffs=saved }
  assert.equal(receipts(run(roster(h))).length,1)
})

test('V4, buffs-off and the fitted five-star 500815 are untouched',()=>{
  for(const row of TIERS){
    const h=tierHero(row)
    assert.deepEqual(casts(simulate4(roster(h),foe,model,1,{trace:true}),row.id),[])
    assert.deepEqual(receipts(run(roster(h),{engineVersion:'v4'})),[])
    assert.deepEqual(receipts(run(roster(h),{},{...model,buffs:0})),[])
    assert.deepEqual(casts(run(roster(h),{},{...model,buffs:0}),row.id),[])
  }
  // The fitted five-star row keeps its own clock; the safety rule sees its own
  // compiled 75151 marker and abstains on a base row carried beside it.
  const five=run(roster(hero(HERO,[carry(500815,30)],{star:26})))
  assert.equal(receipts(five).length,0)
  assert.deepEqual(casts(five,500815).slice(0,2).map(e=>e.t),[8571,20571])
})

test('receipt validation rejects tampered math; the trilingual notes disclose the table-only limits',()=>{
  const row=TIERS[0],rc={...project(tierHero(row)).receipt,side:0}
  assert.equal(isMarshallBaseCommandLowStarReceipt(rc),true)
  const tampered=[
    {...rc,attackBps:600},{...rc,attackBps:rc.attackBps+1},{...rc,buffAmount:0.06},{...rc,buffId:500811},
    {...rc,buffStat:75251},{...rc,buffDurationMs:7000},{...rc,clockMs:10000},{...rc,recipientCount:2},
    {...rc,critRateNotSimulated:true},{...rc,weapon:10},{...rc,star:1},{...rc,skillLv:2},
    {...rc,skillId:500815},{...rc,heroId:50007},{...rc,side:2},{...rc,slot:6},
    {...rc,parentScheduled:false},{...rc,evidence:'opened-exact-carry'},{...rc,reportVerified:true},
    {...rc,sourceVersion:'1.0.327'},{...rc,sourceNote:rc.sourceNote+'.'},
    {...rc,kind:'marshall-low-team-command'},null,undefined,7,'receipt'
  ]
  for(const bad of tampered)assert.equal(isMarshallBaseCommandLowStarReceipt(bad),false,JSON.stringify(bad))
  // Stars 2-4 must carry the crit-rate disclosure; stars 0-1 must not.
  const high={...project(tierHero(TIERS[2])).receipt,side:0}
  assert.equal(isMarshallBaseCommandLowStarReceipt(high),true)
  assert.equal(isMarshallBaseCommandLowStarReceipt({...high,critRateNotSimulated:undefined}),false)
  for(const lang of ['en','de','zh']){
    const [note]=marshallBaseCommandLowStarNotes([rc,{...rc,side:3},{...rc,skillId:500815}],lang)
    assert.ok(note.startsWith('A '+(heroes[HERO][lang]??heroes[HERO].name)+' · '),lang)
    assert.match(note,{en:/\+6\.15% attack for all living allied heroes for 6 seconds/,
      de:/\+6,15\s*% Angriff für alle lebenden verbündeten Helden über 6 Sekunden/,
      zh:/为所有存活的友方英雄提供 \+6\.15% 攻击，持续 6 秒/}[lang])
    assert.match(note,{en:/No opened report, peer or safe-report proof is required/,
      de:/Kein geöffneter Bericht, Peer- oder Sicherheitsbericht-Nachweis ist erforderlich/,
      zh:/无需已打开战报、对手或安全战报证明/}[lang])
    assert.match(note,{en:/Not report-confirmed\./,de:/Nicht durch Kampfberichte bestätigt\./,zh:/未经战报确认。/}[lang])
    assert.doesNotMatch(note,/crit-rate|Krit-Chancen|暴击率/,lang)
    const [highNote]=marshallBaseCommandLowStarNotes([high],lang)
    assert.match(highNote,{en:/crit-rate sibling of this tier is not simulated/,
      de:/Krit-Chancen-Zweig dieser Stufe wird nicht simuliert/,
      zh:/暴击率分支未模拟/}[lang])
    assert.deepEqual(v41MarshallBaseCommandLowStarNotes([rc],lang),[note])
    const view=simulationRulePresentation({engineApplied:[rc]},lang)
    assert.deepEqual(view.sides[0],[note.slice(2)]);assert.equal(view.hasUnlisted,false)
  }
  assert.equal(marshallBaseCommandLowStarNotes([rc],'fr').length,1)
})
