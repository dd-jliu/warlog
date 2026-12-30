// Scarlett Armored Shell zero- to four-star (502620-502624): dedicated checks of
// the V4.1-only table projection (2026-12-29 fixed-formula ruling). Stage A
// amount helpers and receipts, Stage A2 same-family donor template, the static
// self property that must never be scheduled, guards, V4 / buffs-off abstention,
// donor and source drift, idempotency, receipt tampering and trilingual notes.
import test from 'node:test'
import assert from 'node:assert/strict'
import {heroSkills} from '../src/dict/heroskills.js'
import {heroes} from '../src/dict/heroes.js'
import {skillModel} from '../src/dict/skillmodel.js'
import {skillOf} from '../src/skillmodel.js'
import {builtinModel4,lineUp4,simulate4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {projectV41ScarlettArmorLowStar,isV41ScarlettArmorLowStarReceipt,
  scarlettArmorLowStarNotes,scarlettArmorLowStarSelfAmount,
  scarlettArmorLowStarAllyAmount} from '../src/sim41-scarlett-armor-low-star.js'
import {v41ScarlettArmorLowStarNotes,simulationScheduleStatus} from '../src/sim41-basic-star-output.js'
import {simulationRulePresentation} from '../src/simulator-rule-notes.js'
import {TAKEN_STATE_EXPONENT} from '../src/buffmodel.js'

const HERO=50026,STAT=75251,DONOR=502625
const rowOf=id=>heroSkills[HERO].skills.find(s=>s.id===id)
// star, raw rank floor, skill-level cap, self pp base, ally dp base.
const SPEC={502620:[0,1,1,0.1,0.05],502621:[1,6,1,0.2,0.1],502622:[2,11,5,0.3,0.15],
  502623:[3,16,10,0.4,0.2],502624:[4,21,20,0.5,0.25]}
const TIERS=Object.keys(SPEC).map(Number).map(rowOf)
const hero=(id,skills=[],fields={})=>({id,unitType:1,hp:1_000_000_000,soldiers:100,gear:[],level:150,
  star:1,weapon:0,effects:[{effectId:50015,value:10000}],skills,...fields})
const carry=(skillId,skillLv,slot=3)=>({skillId,skillLv,slot})
const roster=h=>({heroes:[hero(50009),hero(50022),h,hero(50021),hero(50008)]})
const foe={heroes:[50010,50016,50017,50014,50012].map(id=>hero(id))}
const model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,seed:19,cap:40}
const runPair=(pair,opts={},m=model)=>simulate4WithEngine(pair[0],pair[1],m,1,{engineVersion:'v4.1',trace:true,...opts})
const run=(side,opts={},m=model)=>runPair([side,foe],opts,m)
const unitOf=h=>lineUp4({heroes:[hero(50009),hero(50022),h,hero(50021),hero(50008)]})[2]
const project=(h,unit=unitOf(h))=>projectV41ScarlettArmorLowStar(h,unit,2)
const casts=(res,id)=>res.trace.filter(e=>e.heroId===HERO&&e.skillId===id)
const receipts=res=>res.engineExperiment?.applied?.filter(isV41ScarlettArmorLowStarReceipt)??[]
// The family carries the four core rows in slots 1-4; the armor tactic is slot 3.
const tierHero=(row,lv=row.ml,fields={})=>hero(HERO,[carry(502604,20,1),carry(502614,20,2),
  carry(row.id,lv,3),carry(502630,1,4)],{star:row.nr,...fields})

test('the declared compact rows match the pinned source; bf 502620 is a family constant, not a marker id',()=>{
  for(const row of TIERS){
    const [star,nr,cap,selfBase,allyBase]=SPEC[row.id]
    assert.deepEqual([row.g,row.s??0,row.nr,row.ml,row.at,row.iv,row.dr,row.pr,row.bf,row.pc,row.pn,row.oc],
      [502620,star,nr,cap,2,90000,1,1,'502620','10','1','1'],String(row.id))
    assert.deepEqual(row.pp,[[STAT,selfBase,0.005]],String(row.id))
    assert.deepEqual(row.dp,[[selfBase,0.005],[allyBase,0.0025]],String(row.id))
    for(const k of ['cd','na','tt','tp','tg','pv','dt','tc','ob','ap','apt','cc','ci','op','fc','bc','bp','rg'])
      assert.equal(row[k],undefined,row.id+' '+k)
    assert.equal(skillOf(row.id),null,String(row.id)+' has no fitted lower row')
  }
  // bf is the same constant for every row of the family including the top, so it
  // cannot identify the marker; the carried skill id can.
  assert.equal(new Set(TIERS.concat(rowOf(DONOR)).map(r=>r.bf)).size,1)
  assert.equal(rowOf(DONOR).bf,'502620')
  assert.equal(rowOf(DONOR).dp.length,2)
  assert.deepEqual(rowOf(DONOR).dp,[[0.6,0.005],[0.3,0.0025]])
  assert.equal(skillOf(DONOR).heroes[0],HERO)
})

test('the fixed formulas are exact per star and level, and never invent a top or out-of-band value',()=>{
  for(const row of TIERS){
    const [star,nr,cap,selfBase,allyBase]=SPEC[row.id]
    assert.equal(scarlettArmorLowStarSelfAmount(row.id,1),selfBase+0.005)
    assert.equal(scarlettArmorLowStarSelfAmount(row.id,cap),selfBase+0.005*cap)
    assert.equal(scarlettArmorLowStarAllyAmount(row.id,1),allyBase+0.0025)
    assert.equal(scarlettArmorLowStarAllyAmount(row.id,cap),allyBase+0.0025*cap)
    // The self static property and the ally grant are different branches.
    assert.notEqual(scarlettArmorLowStarSelfAmount(row.id,1),scarlettArmorLowStarAllyAmount(row.id,1))
    for(const bad of [0,cap+1,-1,1.5,'1',undefined,NaN]){
      assert.equal(scarlettArmorLowStarSelfAmount(row.id,bad),null,row.id+' self '+String(bad))
      assert.equal(scarlettArmorLowStarAllyAmount(row.id,bad),null,row.id+' ally '+String(bad))
    }
  }
  // The five-star row belongs to the report-gated top correction, not here.
  for(const fn of [scarlettArmorLowStarSelfAmount,scarlettArmorLowStarAllyAmount])
    for(const id of [DONOR,502626,502615,502600,undefined,NaN,7])assert.equal(fn(id,1),null,String(id))
})

test('each tier schedules one ally-only grant at the fitted donor offset with the ally amount',()=>{
  for(const row of TIERS){
    const [star,nr,cap,selfBase,allyBase]=SPEC[row.id]
    for(const lv of new Set([1,cap])){
      const ally=allyBase+0.0025*lv,self=selfBase+0.005*lv
      const h=tierHero(row,lv),u=unitOf(h),out=project(h,u)
      assert.equal(out.reason,null,row.id+' Lv'+lv)
      assert.equal(out.unit.skills.length,u.skills.length+1,'one appended row')
      const ps=out.unit.skills.at(-1)
      assert.deepEqual([ps.id,ps.at,ps.every,ps.ratio,ps.enemyCount,ps.shield,ps.gorilla,ps.rule],
        [row.id,264,Infinity,0,0,null,0,null])
      assert.deepEqual(ps.slots,{});assert.deepEqual(ps.state,{dealt:1,taken:1,staticDealt:1,countered:0})
      // Ally grant only: one marker, count 1, no self weight, learned ally slots,
      // the donor sentinel lifetime, and the ally amount (never the self amount).
      assert.deepEqual(ps.buffs,[{id:row.id,every:100000263,count:1,onEnemy:false,
        slots:new Map([[4,24],[5,6]]),selfWeight:0,effects:new Map([[STAT,ally]])}])
      assert.notEqual(ps.buffs[0].effects.get(STAT),self)
      const rc=out.receipt
      assert.equal(isV41ScarlettArmorLowStarReceipt({...rc,side:0}),true)
      assert.deepEqual([rc.kind,rc.basis,rc.skillId,rc.star,rc.skillLv,rc.weapon,rc.effectId,rc.markerId,
        rc.compactBf,rc.buffStat,rc.allyAmount,rc.selfAmount,rc.selfStaticScheduled,rc.donorSkillId,
        rc.donorAmount,rc.donorLevel,rc.firstMs,rc.repeats,rc.durationMs,rc.recipientCount,rc.selfWeight,
        rc.allySlotWeights,rc.compactIvMs,rc.parentScheduled,rc.evidence,rc.reportVerified,rc.sourceVersion],
        ['scarlett-armor-low-star-tactic','table-projected-scarlett-armor',row.id,star,lv,0,row.id*10,row.id,
          502620,STAT,ally,self,false,DONOR,0.375,30,264,false,100000263,1,0,'4:24,5:6',90000,true,
          'skill-table-estimate',false,'1.0.328'])
      for(const side of [0,1]){
        const pair=side===0?[roster(h),foe]:[foe,roster(h)]
        const res=runPair(pair),events=casts(res,row.id)
        // Once at 264 ms, never repeated on the compact 90000 ms interval.
        assert.deepEqual(events.map(e=>e.t),[264],row.id+' Lv'+lv+' side '+side)
        assert.deepEqual(events.map(e=>e.hits),[[]],'a defense grant deals no damage')
        assert.equal(receipts(res).length,1)
        assert.deepEqual([receipts(res)[0].side,receipts(res)[0].slot,receipts(res)[0].allyAmount],
          [side,3,ally])
      }
      const status=simulationScheduleStatus([roster(h),foe],run(roster(h)).engineExperiment)[0][2]
      assert.ok(status.scheduled&&!status.omitted.includes(row.id),row.id+' counts as scheduled')
    }
  }
})

test('the self branch stays a static opening property: no second write, no self recipient',()=>{
  const row=TIERS[4],h=tierHero(row,20),u=unitOf(h)
  const out=project(h,u)
  assert.equal(out.reason,null)
  const ps=out.unit.skills.at(-1)
  // Only one marker, ally recipients only, and the learned ally slots never
  // include Scarlett's own lineup position (slot 3 in this fixture).
  assert.equal(ps.buffs.length,1)
  assert.equal(ps.buffs[0].count,1)
  assert.equal(ps.buffs[0].selfWeight,0)
  assert.equal(ps.buffs[0].slots.has(u.slot),false,'the grant cannot land on Scarlett herself')
  assert.deepEqual([...ps.buffs[0].slots.keys()],[4,5])
  // The projected row writes stat 75251 once, at the ally amount; the self pp
  // amount (base + 0.005 per level) never appears in a scheduled effect.
  const written=[...ps.buffs[0].effects]
  assert.deepEqual(written.map(([k])=>k),[STAT])
  assert.equal(written[0][1],scarlettArmorLowStarAllyAmount(row.id,20))
  assert.notEqual(written[0][1],scarlettArmorLowStarSelfAmount(row.id,20))
  // Nothing else on the unit changes: opening totals, the existing rows and the
  // raw hero dictionary are all left as supplied (no mutation, no static write).
  assert.equal(out.unit.def,u.def)
  assert.equal(out.unit.effects,u.effects)
  assert.deepEqual(out.unit.skills.slice(0,-1),u.skills)
  assert.equal(h.skills.length,4)
  // The receipt discloses the branch that is deliberately not scheduled.
  assert.equal(out.receipt.selfStaticScheduled,false)
  assert.ok(out.receipt.selfAmount>out.receipt.allyAmount)
})

test('actor, weapon, carry, parent, rank, level, compiled-row and donor guards abstain with their reasons',()=>{
  const row=TIERS[2],h=tierHero(row),u=unitOf(h)
  const P='unverified-scarlett-armor-low-star-',CARRY=P+'carry'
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
    ['skill level above cap',{...h,skills:[carry(502604,20,1),carry(502614,20,2),carry(row.id,row.ml+1,3),
      carry(502630,1,4)]},u,P+'skill-level'],
    ['zero skill level',{...h,skills:[carry(row.id,0,3)]},u,CARRY],
    ['rank below band',{...h,star:row.nr-1},u,P+'rank'],
    ['rank above band',{...h,star:row.nr+5},u,P+'rank'],
    ['rank missing',(()=>{const {star,...rest}=h;return rest})(),u,P+'rank'],
    ['unknown carry',{...h,skills:[carry(row.id,row.ml,3),carry(999999,1,1)]},u,CARRY],
    ['duplicate slot',{...h,skills:[carry(row.id,row.ml,3),carry(500602,1,3)]},u,CARRY],
    ['duplicate skill',{...h,skills:[carry(row.id,row.ml,3),carry(row.id,row.ml,1)]},u,CARRY],
    ['parent in slot 1',{...h,skills:[carry(row.id,row.ml,1)]},u,CARRY],
    ['no parent',{...h,skills:[carry(502632,1,4)]},u,'missing-or-competing-scarlett-armor-low-star-parent'],
    ['two parents in the family',{...h,skills:[carry(row.id,row.ml,3),carry(502620,1,4)]},u,
      'missing-or-competing-scarlett-armor-low-star-parent'],
    ['top row only',{...h,skills:[carry(DONOR,30,3)],star:26},u,'missing-or-competing-scarlett-armor-low-star-parent'],
    ['already projected',h,{...u,skills:[{id:row.id}]},'scarlett-armor-low-star-parent-already-scheduled'],
    ['top compiled',h,{...u,skills:[{id:DONOR}]},'scarlett-armor-low-star-parent-already-scheduled'],
  ]
  for(const [name,raw,unit,reason] of cases){
    const out=projectV41ScarlettArmorLowStar(raw,unit,2)
    assert.equal(out.receipt,null,name);assert.equal(out.unit,unit,name);assert.equal(out.reason,reason,name)
  }
  // A compiled row of another Scarlett group is not this family.
  assert.equal(project(h,{...u,skills:[{id:502632}]}).reason,null)
  // Idempotent: re-projecting the projected unit abstains and returns it as-is.
  const first=project(h),again=projectV41ScarlettArmorLowStar(h,first.unit,2)
  assert.equal(again.receipt,null);assert.equal(again.reason,'scarlett-armor-low-star-parent-already-scheduled')
  assert.equal(again.unit,first.unit)
})

test('source and donor drift fail closed, and the projection returns to normal once restored',()=>{
  const row=TIERS[3],h=tierHero(row),u=unitOf(h)
  assert.equal(project(h,u).reason,null)
  // Donor-fit drift: the projection is fitted to the reviewed top shape, so a
  // moved offset, a repeated cast or a changed learned slot weight abstains.
  const hadFit=Object.hasOwn(skillModel,String(DONOR)),savedFit=skillModel[String(DONOR)]
  const marker=savedFit.buffs[DONOR]
  const withMarker=(patch)=>({...savedFit,buffs:{[DONOR]:{...marker,...patch}}})
  try{
    for(const [name,fit] of [['offset',{...savedFit,firstCastMs:300}],['casts',{...savedFit,casts:29}],
      ['clock',{...savedFit,intervalMs:90000}],['lifetime',withMarker({durationMs:90000})],
      ['ally slots',withMarker({allySlots:{4:24}})],['effect value',withMarker({effects:{75251:{n:30,value:0.4}}})],
      ['recipient branch',withMarker({on:{...marker.on,ally:29}})]]){
      skillModel[String(DONOR)]=fit
      assert.equal(projectV41ScarlettArmorLowStar(h,u,2).reason,'unverified-scarlett-armor-low-star-source',
        'donor drift: '+name)
    }
  } finally {
    if(hadFit)skillModel[String(DONOR)]=savedFit;else delete skillModel[String(DONOR)]
  }
  assert.equal(project(h,u).reason,null,'restored fit')
  // A fitted lower row appears: the row must never be projected twice.
  const had=Object.hasOwn(skillModel,String(row.id)),saved=skillModel[String(row.id)]
  try{
    skillModel[String(row.id)]={heroes:[HERO],intervalMs:90000,firstCastMs:264,buffs:{}}
    assert.equal(skillOf(row.id).heroes[0],HERO)
    assert.equal(projectV41ScarlettArmorLowStar(h,u,2).reason,'unverified-scarlett-armor-low-star-source')
  } finally { if(had)skillModel[String(row.id)]=saved;else delete skillModel[String(row.id)] }
  assert.equal(project(h,u).reason,null,'restored dictionary')
  // Compact-row drift: a changed amount pair is no longer the audited source.
  const target=rowOf(row.id),savedDp=JSON.parse(JSON.stringify(target.dp)),savedNr=target.nr
  try{
    target.dp[1]=[0.16,0.0025]
    assert.equal(projectV41ScarlettArmorLowStar(h,u,2).reason,'unverified-scarlett-armor-low-star-source')
    target.dp[1]=savedDp[1];target.nr=savedNr+1
    assert.equal(projectV41ScarlettArmorLowStar(h,u,2).reason,'unverified-scarlett-armor-low-star-source')
  } finally { target.dp=savedDp;target.nr=savedNr }
  assert.equal(project(h,u).reason,null,'restored compact row')
})

test('V4, buffs-off, the fitted five-star 502625 and other families are untouched',()=>{
  for(const row of TIERS){
    const h=tierHero(row)
    assert.deepEqual(casts(simulate4(roster(h),foe,model,1,{trace:true}),row.id),[],'V4 schedules nothing')
    assert.deepEqual(receipts(run(roster(h),{engineVersion:'v4'})),[],'engine v4')
    assert.deepEqual(receipts(run(roster(h),{},{...model,buffs:0})),[],'buffs off')
    assert.deepEqual(casts(run(roster(h),{},{...model,buffs:0}),row.id),[],'no cast with buffs off')
  }
  // The fitted five-star keeps its own stock cast and is never a table receipt.
  const five=run(roster(hero(HERO,[carry(502604,20,1),carry(502614,20,2),carry(DONOR,30,3),
    carry(502630,1,4)],{star:26})))
  assert.equal(receipts(five).length,0)
  assert.ok(casts(five,DONOR).length>=1,'the fitted top still casts')
  // The Flame Barrier self table module (502610-502614) and the shield 502600 are
  // never projected by this module.
  for(const [id,lv,slot,star] of [[502612,5,2,13],[502614,20,2,23],[502630,1,4,1],[502602,5,1,13]]){
    const res=run(roster(hero(HERO,[carry(id,lv,slot)],{star})))
    assert.equal(receipts(res).length,0,String(id))
  }
})

test('receipt validation rejects tampered math; the trilingual notes disclose the static self branch',()=>{
  const row=TIERS[0],rc={...project(tierHero(row,1)).receipt,side:0}
  assert.equal(isV41ScarlettArmorLowStarReceipt(rc),true)
  const tampered=[
    {...rc,allyAmount:0.05},{...rc,allyAmount:0.105},{...rc,selfAmount:0.0525},
    {...rc,selfAmount:0.1},{...rc,selfStaticScheduled:true},{...rc,effectId:502620},{...rc,markerId:502630},
    {...rc,compactBf:'502620'},{...rc,buffStat:76050},{...rc,durationMs:90000},{...rc,firstMs:9090},
    {...rc,repeats:true},{...rc,recipientCount:2},{...rc,selfWeight:1},{...rc,allySlotWeights:'4:30'},
    {...rc,compactIvMs:10000},{...rc,weapon:1},{...rc,star:1},{...rc,skillLv:2},{...rc,donorAmount:0.3},
    {...rc,donorSkillId:502620},{...rc,donorLevel:29},{...rc,skillId:DONOR},{...rc,heroId:50007},
    {...rc,side:2},{...rc,slot:0},{...rc,parentScheduled:false},{...rc,evidence:'opened-exact-carry'},
    {...rc,reportVerified:true},{...rc,sourceVersion:'1.0.327'},{...rc,sourceNote:rc.sourceNote+'.'},
    {...rc,basis:'other'},{...rc,kind:'scarlett-armor-low-star-normal'},null,undefined,7,'receipt'
  ]
  for(const bad of tampered)assert.equal(isV41ScarlettArmorLowStarReceipt(bad),false,JSON.stringify(bad))
  for(const lang of ['en','de','zh']){
    const [note]=scarlettArmorLowStarNotes([rc,{...rc,side:3},{...rc,skillId:DONOR}],lang)
    assert.ok(note.startsWith('A '+(heroes[HERO][lang]??heroes[HERO].name)+' · '),lang)
    assert.match(note,{
      en:/Star 0 tactic \(skill Lv\.1\): grants one allied hero \+5\.25% defense \(skill-table estimate\)\. Scarlett herself keeps \+10\.5% as a static opening property that is assumed to be already counted in the supplied opening totals; that assumption is not verified from a report, so it is never scheduled as a second cast/,
      de:/Taktik mit 0 Sternen \(Skill-Stufe 1\): gewährt einem verbündeten Helden \+5,25\s?% Verteidigung \(Schätzung aus der Skilltabelle\)\. Scarlett selbst behält \+10,5\s?% als statische Anfangseigenschaft/,
      zh:/0星战技（技能等级1）：为一名友军提供 \+5\.25% 防御（技能表估算）。Scarlett 自身的 \+10\.5% 按开场静态属性处理：本估算假定其已包含在给定的开场属性总和中，这一假定未经战报核实，因此不会作为第二次施放安排/}[lang])
    assert.match(note,{
      en:/The ally slot weights 4:24 and 5:6 are learned positions of the fitted top donor, not adjacency proof/,
      de:/Die Verbündeten-Gewichte 4:24 und 5:6 sind gelernte Positionen des angepassten Donors, kein Nachweis der Nachbarschaft/,
      zh:/友军位置权重 4:24、5:6 是拟合 top donor 学到的位置，不是相邻性证明/}[lang])
    assert.match(note,{
      en:/never a scheduled cast/,de:/niemals ein eingeplanter Einsatz/,zh:/不会作为施放安排/}[lang])
    assert.match(note,{
      en:/this family has no exclusive-weapon override/,
      de:/diese Familie hat keine Spezialwaffen-Übersteuerung/,
      zh:/本系列无专武覆盖/}[lang])
    assert.match(note,{
      en:/the compact 90000 ms interval was not adopted/,
      de:/das kompakte Intervall von 90000 ms wurde nicht übernommen/,
      zh:/紧凑 90000 ms 间隔未被采用/}[lang])
    assert.match(note,{en:/No opened report is required\./,de:/Kein geöffneter Bericht erforderlich\./,
      zh:/无需已打开战报。/}[lang])
    assert.match(note,{en:/Not report-confirmed\./,de:/Nicht durch Kampfberichte bestätigt\./,
      zh:/未经战报确认。/}[lang])
    assert.deepEqual(v41ScarlettArmorLowStarNotes([rc],lang),[note])
    const view=simulationRulePresentation({engineApplied:[rc]},lang)
    assert.deepEqual(view.sides[0],[note.slice(2)]);assert.equal(view.hasUnlisted,false)
  }
  assert.equal(scarlettArmorLowStarNotes([rc],'fr').length,1)
})

// R-04 engine proof. The cases above prove the scheduled *shape* of the grant
// (one ally-only marker at 264 ms, the right amount, no self write, no damage)
// on a fixture whose foes deal nothing and whose defScale is 0. This case
// proves the *effect*: with real foe damage and a non-zero defScale, the grant
// lowers the damage its ally recipient takes in the engine, and changes nothing
// else. Every foe skill below draws its targets deterministically - one slot
// only, or a count that covers the whole weighted pool - so no hit depends on
// the random stream, and the one extra draw the marker cast makes at 264 ms
// cannot move any number in the fight.
const GRANT_ALLIES=[50009,50022,HERO,50021,50008]
// 501505 hits slot 4 only; 501615 hits three targets out of a pool of exactly
// slots 3, 4 and 5; the rest pin slots 1 and 2. None of them hands out a buff.
const GRANT_FOES={50015:[501505,30],50016:[501615,30],50013:[501304,20],50007:[500705,30],50021:[502104,20]}
const GRANT_MODEL={...builtinModel4,buffs:1,shields:0,counter:0,defScale:100000,scale:0,spread:0,
  drone:0,seed:19,cap:40}
const grantHero=(id,skills=[],fields={})=>({id,unitType:1,hp:1e12,soldiers:100,gear:[],level:150,
  star:26,weapon:0,effects:[{effectId:50015,value:10000},{effectId:50017,value:5000}],skills,...fields})
const grantSide=h=>({heroes:GRANT_ALLIES.map(id=>id===HERO?h:grantHero(id))})
const grantFoe=()=>({heroes:Object.entries(GRANT_FOES).map(([id,[skillId,skillLv]])=>
  grantHero(Number(id),[carry(skillId,skillLv,1)]))})
const grantRun=h=>simulate4WithEngine(grantSide(h),grantFoe(),GRANT_MODEL,1,{engineVersion:'v4.1',trace:true})
// Damage taken per ally slot, and the list of foe hits on one slot.
const grantTaken=res=>{const t=[0,0,0,0,0];for(const e of res.trace)if(e.side===1)for(const hit of e.hits)t[hit.slot-1]+=hit.damage;return t}
const grantHitsOn=(res,slot)=>res.trace.filter(e=>e.side===1).flatMap(e=>e.hits.filter(h=>h.slot===slot).map(h=>h.damage))
// lv null: the armor row is not carried at all; the family then has no parent.
const grantScarlett=(row,lv)=>grantHero(HERO,lv===null
  ?[carry(502604,20,1),carry(502614,20,2),carry(502630,1,4)]
  :[carry(502604,20,1),carry(502614,20,2),carry(row.id,lv,3),carry(502630,1,4)],{star:row.nr})

test('in the engine the ally grant lowers the damage its recipient takes, and changes nothing else',()=>{
  for(const row of TIERS){
    const [star,nr,cap,selfBase,allyBase]=SPEC[row.id]
    const ally=scarlettArmorLowStarAllyAmount(row.id,cap)
    const on=grantRun(grantScarlett(row,cap)),off=grantRun(grantScarlett(row,null))
    const abstain=grantRun(grantScarlett(row,cap+1))
    const label=row.id+' Lv'+cap

    // The arms differ in the projection and in nothing else: the same weapon,
    // the same seed, the same lineups, the same compiled units. Carrying the
    // armor row adds exactly one appended skill row and nothing more.
    assert.deepEqual(lineUp4(grantSide(grantScarlett(row,cap))),lineUp4(grantSide(grantScarlett(row,null))),label)
    const unit=lineUp4(grantSide(grantScarlett(row,cap)))[2]
    const projected=projectV41ScarlettArmorLowStar(grantScarlett(row,cap),unit,2)
    assert.equal(projected.reason,null,label)
    assert.equal(projected.unit.skills.length,unit.skills.length+1,label)
    assert.deepEqual(projected.unit.skills.slice(0,-1),unit.skills,label)
    // Every other V4.1 projection fires identically in both arms.
    const armorOf=res=>res.engineExperiment.applied.filter(isV41ScarlettArmorLowStarReceipt)
    assert.deepEqual(armorOf(on).map(r=>r.skillId),[row.id],label)
    assert.deepEqual(armorOf(off),[],label)
    assert.deepEqual(armorOf(abstain),[],label)
    assert.deepEqual(on.engineExperiment.applied.filter(r=>!isV41ScarlettArmorLowStarReceipt(r)),
      off.engineExperiment.applied,label+' other projections')
    assert.deepEqual(abstain.engineExperiment.applied,off.engineExperiment.applied,label+' abstain arm')
    // One marker cast, at 264 ms, dealing nothing.
    assert.deepEqual(casts(on,row.id).map(e=>e.t),[264],label)
    assert.deepEqual(casts(on,row.id).map(e=>e.hits),[[]],label)

    const tOn=grantTaken(on),tOff=grantTaken(off)
    // Scarlett herself (slot 3) is untouched, to the bit: self weight 0 and no
    // self write. This is checked first, so a wrongly scheduled self write is
    // named as what it is instead of surfacing as a recipient-count mismatch.
    assert.equal(tOn[2],tOff[2],label+' Scarlett takes the same damage: '+tOn[2]+' vs '+tOff[2])
    // The grant reaches exactly one ally, and that ally is in slot 4 or 5.
    const lowered=[1,2,3,4,5].filter(s=>tOn[s-1]<tOff[s-1])
    assert.equal(lowered.length,1,label+' exactly one slot takes less: '+JSON.stringify([tOn,tOff]))
    const recipient=lowered[0]
    assert.ok(recipient===4||recipient===5,label+' recipient slot '+recipient)
    // Every non-recipient is untouched, to the bit.
    for(const s of [1,2,3,4,5])if(s!==recipient)
      assert.equal(tOn[s-1],tOff[s-1],label+' slot '+s+' is not a recipient')
    // The damage really is lower, and by exactly the share the model applies to
    // a taken effect: (1 - ally amount) at the measured taken-state exponent.
    assert.ok(tOn[recipient-1]<tOff[recipient-1],label)
    const onHits=grantHitsOn(on,recipient),offHits=grantHitsOn(off,recipient)
    assert.equal(onHits.length,offHits.length,label)
    assert.ok(onHits.length>0,label+' the recipient is actually hit')
    const expected=Math.pow(1-ally,TAKEN_STATE_EXPONENT)
    for(const [k,damage] of onHits.entries())
      assert.ok(Math.abs(damage/offHits[k]-expected)<1e-12,label+' hit '+k+' ratio '+damage/offHits[k])
    // Control: when the family abstains the delta disappears completely.
    assert.deepEqual(grantTaken(abstain),tOff,label+' abstention restores the control numbers')
    // The grant is the cause: a smaller carried level grants less and lowers less.
    const lower=grantTaken(grantRun(grantScarlett(row,1)))
    if(cap>1){
      assert.ok(lower[recipient-1]>tOn[recipient-1],label+' Lv1 lowers less than Lv'+cap)
      assert.ok(lower[recipient-1]<tOff[recipient-1],label+' Lv1 still lowers')
      for(const s of [1,2,3,4,5])if(s!==recipient)assert.equal(lower[s-1],tOff[s-1],label+' Lv1 slot '+s)
    } else {
      assert.deepEqual(lower,tOn,label+' Lv1 is the cap')
    }
  }
})
