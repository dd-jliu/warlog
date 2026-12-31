// Adam base Counter Defense 502210-502214: dedicated unit checks of the V4.1-only
// table projection (2026-12-29 fixed-formula ruling). Source-row agreement and
// drift, the two markers per cast and the 4-star four-clause shape, every guard
// with its named abstention reason, the census weapon rule, receipts and the
// validator, the trilingual notes and their disclosures, idempotency, the 76050
// collider gate and the counter-arm scope helper. Nothing here depends on any
// wiring: the engine counter-attack and the end-to-end proofs are deferred to
// the wiring task.
import test from 'node:test'
import assert from 'node:assert/strict'
import {heroSkills} from '../src/dict/heroskills.js'
import {heroes} from '../src/dict/heroes.js'
import {effects} from '../src/dict/effects.js'
import {skillModel} from '../src/dict/skillmodel.js'
import {skillOf} from '../src/skillmodel.js'
import {lineUp4,loadoutOf,supportOf} from '../src/sim4.js'
import {projectV41AdamCounterDefenseLowStar,isAdamCounterDefenseLowStarReceipt,
  adamCounterDefenseLowStarNotes,adamCounterDefenseLowStarClauses,
  adamCounterDefenseLowStarSpikeArmorAmount,adamCounterDefenseLowStarDurationMs,
  adamCounterDefenseLowStarSafe,adamCounterDefenseLowStarSafeReason,
  adamCounterDefenseResponderScope,ADAM_COUNTER_DEFENSE_LOW_STAR_IDS,
  ADAM_COUNTER_DEFENSE_COUNTER_MARKERS_FIELD,adamCounterDefenseLowStarCounterMarkers,
  adamCounterDefenseLowStarCounterMarkersOf,adamCounterDefenseLowStarCounterTuple,
  ADAM_COUNTER_DEFENSE_LOW_STAR_COUNTER_TUPLES,
  ADAM_COUNTER_DEFENSE_NO_NORMAL_ATTACK_REASON} from '../src/sim41-adam-counter-defense-low-star.js'

const HERO=50022,STAT=76050,DONOR=502215,ALLY_MARKER=502234
const rowOf=id=>heroSkills[HERO].skills.find(s=>s.id===id)
// star, raw rank floor, skill-level cap, marker window (s), Spike Armor base,
// archive counter factor, compact bf, compact pc, compact pn, compact tc,
// compact oc, PvP buff ids, PvP position condition, PvP pos num.
const SPEC={
  502210:[0,1,1,5,0.025,0.7,'502210|502220','1|1','1|1','0|2','0|0','502210|502220','1|1','1|1'],
  502211:[1,6,1,6,0.04,0.7,'502211|502221','1|1','1|1','0|2','0|0','502211|502221','1|1','1|1'],
  502212:[2,11,5,6,0.055,0.85,'502212|502222','1|1','1|1','0|2','0|0','502212|502222','1|1','1|1'],
  502213:[3,16,10,7,0.07,0.85,'502213|502223','1|1','1|1','0|2','0|0','502213|502223','1|1','1|1'],
  502214:[4,21,20,7,0.085,0.85,'502214|502224|502214|502224','7|7|1|1','2|2|1|1','0|2|0|0','0|0|0|0',
    '502234|502224|502214|502224','7|7|1|1','3|3|1|1'],
}
const TOP=[5,26,30,7,0.1,1,'502215|502225|502214|502224','7|7|1|1','2|2|1|1','0|2|0|0','0|0|0|0',
  '502235|502225|502215|502225','7|7|1|1','3|3|1|1']
const TIERS=Object.keys(SPEC).map(Number)
assert.deepEqual(TIERS,ADAM_COUNTER_DEFENSE_LOW_STAR_IDS)
const hero=(id,skills=[],fields={})=>({id,unitType:1,hp:1_000_000_000,soldiers:100,gear:[],level:150,
  star:1,weapon:0,effects:[{effectId:50015,value:10000}],skills,...fields})
const carry=(skillId,skillLv,slot)=>({skillId,skillLv,slot})
// The family carries the four core rows in slots 1-4; Counter Defense is slot 2.
const tierHero=(row,lv=row.ml,fields={})=>hero(HERO,[carry(row.id-10,1,1),carry(row.id,lv,2),
  carry(row.id+10,row.ml,3),carry(row.id+20,1,4)],{star:row.nr,...fields})
const MISSILE=[50013,50014,50015,50016],TANK=[50006,50007,50008,50009,50010]
const sideHeroes=(adam,slot=2,others=MISSILE)=>[0,1,2,3,4].map(k=>k===slot?adam:hero(others[k<slot?k:k-1]))
const lineup=rawHeroes=>lineUp4({heroes:rawHeroes})
const lineupOf=rawHeroes=>lineup(rawHeroes)
const project=(h,slot=2,raw=sideHeroes(h,slot))=>projectV41AdamCounterDefenseLowStar(h,lineup(raw)[slot],slot)
const json=(v)=>JSON.stringify(v,(k,x)=>x instanceof Map?[...x]:x)
const donorRow=()=>loadoutOf({id:HERO,skills:[{skillId:DONOR,skillLv:30}]})[0]
const REASON={
  source:'unverified-adam-counter-defense-low-star-source',
  actor:'unverified-adam-counter-defense-low-star-actor',
  weapon:'unverified-adam-counter-defense-low-star-weapon',
  carry:'unverified-adam-counter-defense-low-star-carry',
  parent:'missing-or-competing-adam-counter-defense-low-star-parent',
  level:'unverified-adam-counter-defense-low-star-skill-level',
  rank:'unverified-adam-counter-defense-low-star-rank',
  unit:'unverified-adam-counter-defense-low-star-unit-shape',
  scheduled:'adam-counter-defense-low-star-parent-already-scheduled',
}
const abstain=(h,slot,reason,raw,unit)=>{
  const u=unit??lineup(raw??sideHeroes(h,slot))[slot],before=structuredClone(u)
  const out=projectV41AdamCounterDefenseLowStar(h,u,slot)
  assert.equal(out.reason,reason,JSON.stringify({id:h.id,star:h.star,weapon:h.weapon}))
  assert.equal(out.receipt,null);assert.equal(out.unit,u,'the unit is returned unchanged')
  assert.deepEqual(u,before,'the unit is not mutated')
}

test('the pinned source rows agree: six tactic rows, six passive rows, the stale compact 4/5-star rows',()=>{
  for(const id of [...TIERS,DONOR]){
    const row=rowOf(id),[star,nr,ml,window,base,,bf,pc,pn,tc,oc]=SPEC[id]??TOP
    assert.deepEqual([row.id,row.g,row.s??0,row.nr,row.ml,row.at,row.iv,row.cd,row.dr,row.rg,row.pr,row.dt,
      row.bf,row.pc,row.pn,row.tc,row.oc],[id,502210,star,nr,ml,2,10000,10000,1,40,2,5,bf,pc,pn,tc,oc],String(id))
    assert.deepEqual(row.dp,[[window,0.06]],String(id))
    for(const k of ['na','tt','tp','tg','pv','pp','ob','ap','apt','cc','ci','op','fc','bc','bp','ty'])
      assert.equal(row[k],undefined,id+' '+k)
    const passive=rowOf(id+10)
    assert.deepEqual([passive.id,passive.g,passive.s??0,passive.nr,passive.ml,passive.tt,passive.at,passive.apt,
      passive.iv,passive.dr,passive.rg,passive.pr,passive.pc,passive.pn],
      [id+10,502220,star,nr,ml,3,3,1,90000,1,40,1,'7','2'],String(id+10))
    assert.deepEqual(passive.pp,[[STAT,base,0.001]],String(id+10))
    for(const k of ['cd','na','bf','tp','tg','pv','dt','tc','oc','ob','dp','ap','cc','ci','op','fc','bc','bp','ty'])
      assert.equal(passive[k],undefined,id+10+' '+k)
    assert.equal(skillOf(id+10),null,String(id+10)+' has no fit')
    assert.equal(skillOf(id),id===DONOR?skillOf(id):null,String(id))
  }
  // dp[0] is the marker duration in seconds and is monotone non-decreasing.
  const windows=[...TIERS,DONOR].map(id=>rowOf(id).dp[0][0])
  assert.deepEqual(windows,[5,6,6,7,7,7])
  assert.ok(windows.every((w,k)=>k===0||w>=windows[k-1]))
  // The 4-star compact row is the stale side of the 4/5-star shape.
  assert.equal(rowOf(502214).bf,'502214|502224|502214|502224')
  assert.equal(rowOf(502214).pn,'2|2|1|1')
  assert.equal(rowOf(DONOR).bf,'502215|502225|502214|502224')
  // The fitted top adjudicates in favour of the PvP row: its buff-id set is
  // exactly {502215, 502225, 502235}, never the compact {502214, 502215, 502224, 502225}.
  assert.deepEqual(Object.keys(skillOf(DONOR).buffs).map(Number).sort(),[502215,502225,502235])
  assert.equal(rowOf(ALLY_MARKER).g,502230,'the 4-star ally state marker is a Super Sensing-family id')
  for(const [id,g] of [[502250,502250],[502251,502250],[502252,502250],[502253,502250],[502254,502250],
    [502255,502250],[502270,502270]])assert.equal(rowOf(id).g,g,String(id))
  assert.deepEqual([heroSkills[HERO].quality,heroSkills[HERO].army,heroSkills[HERO].weapon],[5,2,5015])
  assert.deepEqual([heroes[HERO].quality,heroes[HERO].army,heroes[HERO].weapon],[5,2,5015])
  assert.deepEqual([effects[STAT].name,effects[STAT].zh,effects[STAT].de],
    ['Reduce Damage Taken','受到伤害降低','Reduzierung des erlittenen Schadens'])
})

test('the clause list is derived from the pinned PvP rows: two clauses below 4 stars, four at 4 stars',()=>{
  for(const id of TIERS){
    const [star,,ml,,,factor,,,,,,pvpIds,pvpPos,pvpNum]=SPEC[id]
    for(const lv of new Set([1,ml])){
      const clauses=adamCounterDefenseLowStarClauses(id,lv)
      assert.equal(clauses.length,star===4?4:2,String(id))
      assert.deepEqual(clauses.map(c=>c.markerId),pvpIds.split('|').map(Number),String(id))
      assert.deepEqual(clauses.map(c=>c.position),pvpPos.split('|').map(Number),String(id))
      assert.deepEqual(clauses.map(c=>c.count),pvpNum.split('|').map(Number),String(id))
      assert.deepEqual(clauses.map(c=>c.troopFilter),SPEC[id][9].split('|').map(Number),String(id))
      assert.ok(clauses.every(c=>c.targetType===4&&c.durationMs===SPEC[id][3]*1000+60*lv))
      assert.deepEqual(clauses.map(c=>c.kind),star===4?
        ['counter-state','spike-armor','counter-state','spike-armor']:['counter-state','spike-armor'])
      assert.deepEqual(clauses.map(c=>c.markerType),star===4?[8,1,8,1]:[8,1])
      for(const c of clauses){
        assert.deepEqual(c.effects,c.kind==='spike-armor'?[[STAT,SPEC[id][4]+0.001*lv]]:[])
        assert.deepEqual(c.counterTuple,c.kind==='counter-state'?[factor,1000]:null)
      }
    }
  }
  // 0-3 stars: both clauses reach the caster only. 4 stars: clause 1 is the
  // separate ally state marker 502234 on the front row with width 3.
  assert.deepEqual(adamCounterDefenseLowStarClauses(502213,10).map(c=>[c.markerId,c.position,c.count]),
    [[502213,1,1],[502223,1,1]])
  assert.deepEqual(adamCounterDefenseLowStarClauses(502214,20).map(c=>[c.markerId,c.position,c.count]),
    [[502234,7,3],[502224,7,3],[502214,1,1],[502224,1,1]])
  for(const bad of [[DONOR,1],[502215,30],[502250,1],[502270,1],[502210,2],[502210,0],[502212,6],[502213,11],
    [502214,21],[502210,1.5],[502210,'1'],[502210,undefined],[undefined,1],[NaN,1],[502210,undefined]])
    assert.equal(adamCounterDefenseLowStarClauses(bad[0],bad[1]),null,JSON.stringify(bad))
})

test('the module matches the authoritative PvP table tier by tier, and the 5-star row is never projected',()=>{
  // tier, star, pos_condition, pos_num, buff ids, troop condition - read from
  // lw_hero_skill_effect_pvp in the pinned 1.0.328 archive.
  const TABLE=[
    [502210,0,'1|1','1|1','502210|502220','0|2'],
    [502211,1,'1|1','1|1','502211|502221','0|2'],
    [502212,2,'1|1','1|1','502212|502222','0|2'],
    [502213,3,'1|1','1|1','502213|502223','0|2'],
    [502214,4,'7|7|1|1','3|3|1|1','502234|502224|502214|502224','0|2|0|0'],
    [502215,5,'7|7|1|1','3|3|1|1','502235|502225|502215|502225','0|2|0|0'],
  ]
  for(const [id,star,pos,num,ids,troop] of TABLE){
    if(id===DONOR){
      // The fitted top is never a table receipt, and its compact bf is stale in
      // clauses 3-4: the module never reads it.
      assert.equal(rowOf(DONOR).bf,'502215|502225|502214|502224')
      assert.notEqual(rowOf(DONOR).bf,ids)
      const out=project(tierHero(rowOf(DONOR),30))
      assert.equal(out.reason,REASON.parent);assert.equal(out.receipt,null)
      continue
    }
    const out=project(tierHero(rowOf(id),SPEC[id][2])),rc=out.receipt
    assert.equal(out.reason,null,String(id))
    assert.deepEqual([rc.star,rc.pvpPosCondition,rc.pvpPosNum,rc.pvpBuffIds,rc.pvpTroopCondition],
      [star,pos,num,ids,troop],String(id))
    const ps=out.unit.skills.at(-1)
    assert.deepEqual([...ps.buffs,...ps.counterMarkers].map(b=>b.id).sort(),ids.split('|').map(Number).sort())
    assert.deepEqual([...ps.buffs,...ps.counterMarkers].map(b=>b.count).sort(),
      num.split('|').map(Number).sort())
    // 0-3 stars: exactly two markers, both on the caster. 4 stars: four clauses.
    assert.equal(ps.buffs.length+ps.counterMarkers.length,star===4?4:2,String(id))
    if(star<4)assert.ok([...ps.buffs,...ps.counterMarkers].every(b=>b.selfWeight===1&&b.slots.size===0&&b.count===1))
    assert.equal(rc.pvpBuffIds===rowOf(DONOR).bf,false)
  }
})

test('the amount and duration helpers are exact per star and level and refuse out-of-band input',()=>{
  for(const id of TIERS){
    const [star,,ml,window,base]=SPEC[id]
    for(let lv=1;lv<=ml;lv++){
      assert.equal(adamCounterDefenseLowStarSpikeArmorAmount(id,lv),base+0.001*lv,String(id)+' Lv'+lv)
      assert.equal(adamCounterDefenseLowStarDurationMs(id,lv),window*1000+60*lv,String(id)+' Lv'+lv)
    }
    for(const bad of [0,ml+1,-1,1.5,'1',undefined,NaN,null]){
      assert.equal(adamCounterDefenseLowStarSpikeArmorAmount(id,bad),null,id+' amount '+String(bad))
      assert.equal(adamCounterDefenseLowStarDurationMs(id,bad),null,id+' duration '+String(bad))
    }
  }
  // The counter tuple is per star, not three states of one tier: 0.7 at 0-1
  // stars, 0.85 at 2-4 stars, 1 at 5 stars, with the same 1000 ms window.
  const TUPLES={502210:[0.7,1000],502211:[0.7,1000],502212:[0.85,1000],502213:[0.85,1000],
    502214:[0.85,1000],502215:[1,1000]}
  for(const id of [...TIERS,DONOR]){
    assert.deepEqual(adamCounterDefenseLowStarCounterTuple(id),TUPLES[id],String(id))
    assert.deepEqual(ADAM_COUNTER_DEFENSE_LOW_STAR_COUNTER_TUPLES[id],TUPLES[id],String(id))
    assert.ok(Object.isFrozen(ADAM_COUNTER_DEFENSE_LOW_STAR_COUNTER_TUPLES[id]))
    if(id!==DONOR)assert.deepEqual(project(tierHero(rowOf(id),SPEC[id][2])).receipt.sourceCounterTuple,TUPLES[id])
  }
  assert.deepEqual(Object.keys(ADAM_COUNTER_DEFENSE_LOW_STAR_COUNTER_TUPLES).map(Number),[...TIERS,DONOR])
  for(const id of [502250,502270,502234,502220,undefined,NaN,7])assert.equal(adamCounterDefenseLowStarCounterTuple(id),null,String(id))
  // The five-star row belongs to the fitted top, never to this projection.
  for(const fn of [adamCounterDefenseLowStarSpikeArmorAmount,adamCounterDefenseLowStarDurationMs])
    for(const id of [DONOR,502250,502220,502234,undefined,NaN,7])assert.equal(fn(id,1),null,String(id))
  // The table formula reproduces the fitted top amount at the fitted level only
  // as an arithmetic identity of the source rows, not as a fitted observation.
  assert.equal(0.1+0.001*10,skillOf(DONOR).buffs[502225].effects[STAT].value)
})

test('each tier projects two markers per cast on the source clock: Spike Armor in buffs, state in counterMarkers',()=>{
  const donorBefore=json(donorRow())
  for(const id of TIERS){
    const row=rowOf(id),[star,,ml,window,base]=SPEC[id]
    for(const lv of new Set([1,ml])){
      const h=tierHero(row,lv),u=lineup(sideHeroes(h))[2],before=structuredClone(u)
      const out=projectV41AdamCounterDefenseLowStar(h,u,2)
      assert.equal(out.reason,null,id+' Lv'+lv)
      assert.deepEqual(u,before,'the input unit is never mutated')
      assert.equal(out.unit.skills.length,u.skills.length+1,'one appended row')
      const ps=out.unit.skills.at(-1),amount=base+0.001*lv,durationMs=window*1000+60*lv
      assert.deepEqual([ps.id,ps.at,ps.every,ps.ratio,ps.enemyCount,ps.gorilla,ps.rule,ps.shield],
        [id,10000,10000,0,0,0,null,null])
      assert.deepEqual(ps.slots,{})
      assert.deepEqual(ps.state,{dealt:1,taken:1,staticDealt:1,countered:0})
      // The compiled buff shape is the donor's, minus the fitted-family fields the donor's own
      // Spike Armor row carries (its lifetimes are 7420 and 7600 ms) and a table projection has
      // no use for.
      const donorKeys=Object.keys(donorRow().buffs[0]).filter(k=>k!=='durationMsValues'&&k!=='everyIsFamilyMedian').sort()
      assert.deepEqual(Object.keys(ps.buffs[0]).sort(),donorKeys)
      if(star<4){
        assert.deepEqual(ps.buffs,[{id:id+10,every:durationMs,count:1,onEnemy:false,slots:new Map(),
          selfWeight:1,effects:new Map([[STAT,amount]])}])
        assert.deepEqual(ps.counterMarkers,[{id,every:durationMs,count:1,onEnemy:false,slots:new Map(),
          selfWeight:1,effects:new Map()}])
      }
      // The exported field name and shape are what the later engine work reads.
      assert.equal(ADAM_COUNTER_DEFENSE_COUNTER_MARKERS_FIELD,'counterMarkers')
      assert.ok(Object.hasOwn(ps,ADAM_COUNTER_DEFENSE_COUNTER_MARKERS_FIELD))
      assert.deepEqual(ps[ADAM_COUNTER_DEFENSE_COUNTER_MARKERS_FIELD],
        adamCounterDefenseLowStarCounterMarkers(id,lv))
      assert.equal(ps[ADAM_COUNTER_DEFENSE_COUNTER_MARKERS_FIELD].length,star===4?2:1)
      assert.equal(adamCounterDefenseLowStarCounterMarkersOf(ps),ps.counterMarkers)
      for(const b of ps.counterMarkers)
        assert.deepEqual(Object.keys(b).sort(),Object.keys(ps.buffs[0]).sort())
      // A stock compiled row has no such field, and a wrong shape is never read.
      assert.equal(adamCounterDefenseLowStarCounterMarkersOf(u),null)
      assert.equal(adamCounterDefenseLowStarCounterMarkersOf(donorRow()),null)
      for(const bad of [undefined,null,7,'x',{},[],{counterMarkers:1},{counterMarkers:[null]},
        {counterMarkers:[{...ps.counterMarkers[0],effects:new Map([[STAT,0.1]])}]},
        {counterMarkers:[{...ps.counterMarkers[0],slots:{}}]},
        {counterMarkers:[{...ps.counterMarkers[0],id:'x'}]},
        {counterMarkers:[{...ps.counterMarkers[0],onEnemy:'no'}]},
        {counterMarkers:[{...ps.counterMarkers[0],selfWeight:NaN}]}])
        assert.equal(adamCounterDefenseLowStarCounterMarkersOf(bad),null,JSON.stringify(bad))
      for(const bad of [[DONOR,1],[502215,30],[502210,2],[502214,21],[502250,1],[undefined,1]])
        assert.equal(adamCounterDefenseLowStarCounterMarkers(bad[0],bad[1]),null,JSON.stringify(bad))
      // No state marker ever sits in buffs: the stock recipient loop would draw
      // random numbers for a marker that changes nothing.
      assert.ok(ps.buffs.every(b=>b.effects.size===1&&b.effects.has(STAT)))
      assert.ok(ps.counterMarkers.every(b=>b.effects.size===0))
      const rc=out.receipt
      assert.equal(isAdamCounterDefenseLowStarReceipt(rc),true)
      assert.equal(isAdamCounterDefenseLowStarReceipt({...rc,side:0}),true)
      assert.equal(isAdamCounterDefenseLowStarReceipt({...rc,side:1}),true)
      assert.deepEqual([rc.kind,rc.basis,rc.slot,rc.heroId,rc.skillId,rc.star,rc.skillLv,rc.weapon,
        rc.parentScheduled,rc.effectId,rc.buffStat,rc.spikeArmorAmount,rc.durationMs,rc.sourceCounterTuple,
        rc.counterScheduled,rc.counterMarkersInBuffs,rc.firstMs,rc.repeatMs,rc.compactIvMs,rc.donorSkillId,
        rc.donorSpikeAmount,rc.donorLevel,rc.donorFirstMs,rc.donorSpikeDurationMs,rc.positionReading,
        rc.responderRule,rc.sourceResponderScope,rc.responderScopeDivergence,
        rc.counterWindowMs,rc.counterWindowFrom,rc.initialMarkerAbsentAssumed,rc.counterWired,
        rc.counterCooldownGate,rc.counterTargetRule,rc.counterTargetWindowMs,rc.counterRandomStream,
        rc.evidence,rc.reportVerified,rc.sourceVersion],
        ['adam-counter-defense-low-star-tactic','table-projected-adam-counter-defense',3,HERO,id,star,lv,0,
          true,id*10,STAT,amount,durationMs,[SPEC[id][5],1000],true,false,10000,10000,10000,DONOR,0.11,30,9090,
          7600,'DERIVED','owner-ruling-2026-12-30',star<4?'caster':'caster-plus-front-row',star<4,
          1000,'hit',true,true,false,
          'earliest-attacker-in-window-then-own-last-target-then-any-attacker',1500,'dedicated',
          'skill-table-estimate',false,'1.0.328'])
    }
  }
  assert.equal(json(donorRow()),donorBefore,'the donor template is copied, never mutated')
})

test('the 4-star row keeps the four-clause shape with the 502234 ally state marker and the source width 3',()=>{
  const h=tierHero(rowOf(502214),20),out=project(h),ps=out.unit.skills.at(-1),rc=out.receipt
  assert.equal(out.reason,null)
  const amount=0.085+0.001*20,durationMs=7000+60*20
  assert.deepEqual(ps.buffs,[
    {id:502224,every:durationMs,count:3,onEnemy:false,slots:new Map([[1,1],[2,1]]),selfWeight:0,
      effects:new Map([[STAT,amount]])},
    {id:502224,every:durationMs,count:1,onEnemy:false,slots:new Map(),selfWeight:1,
      effects:new Map([[STAT,amount]])}])
  assert.deepEqual(ps.counterMarkers,[
    {id:502234,every:durationMs,count:3,onEnemy:false,slots:new Map([[1,1],[2,1]]),selfWeight:0,effects:new Map()},
    {id:502214,every:durationMs,count:1,onEnemy:false,slots:new Map(),selfWeight:1,effects:new Map()}])
  assert.deepEqual([rc.clauseShape,rc.stateMarkerIds,rc.spikeMarkerIds,rc.counterClauseCount,rc.spikeClauseCount,
    rc.compactBf,rc.pvpBuffIds,rc.pvpPosCondition,rc.pvpPosNum,rc.pvpTroopCondition,rc.pvpTargetType,
    rc.frontRowSlotWeights,rc.frontRowFilterGuard],
    ['four-clause',[502234,502214],[502224,502224],2,2,'502214|502224|502214|502224',
      '502234|502224|502214|502224','7|7|1|1','3|3|1|1','0|2|0|0','4|4|4|4','1:1,2:1',true])
  // The 0-star row is never given the 5-star / 4-star shape.
  const zero=project(tierHero(rowOf(502210),1)),zps=zero.unit.skills.at(-1)
  assert.equal(zps.buffs.length,1);assert.equal(zps.counterMarkers.length,1)
  assert.equal(zps.buffs[0].count,1);assert.equal(zps.counterMarkers[0].count,1)
  assert.deepEqual([zero.receipt.clauseShape,zero.receipt.stateMarkerIds,zero.receipt.spikeMarkerIds,
    zero.receipt.frontRowSlotWeights,zero.receipt.frontRowFilterGuard],
    ['two-clause',[502210],[502220],'',false])
})

test('the actor guard refuses every actor that is not this hero, this army, this slot',()=>{
  const h=tierHero(rowOf(502213),10)
  assert.equal(project(h).reason,null)
  const u=lineup(sideHeroes(h))[2]
  for(const [label,hh,uu,index] of [
    ['other hero',{...h,id:50008},u,2],
    ['unit id',h,{...u,id:50008},2],
    ['army',h,{...u,army:'tank'},2],
    ['slot',h,{...u,slot:4},2],
    ['index',h,u,1],
    ['hp',{...h,hp:5},u,2],
    ['hp unit',h,{...u,hp:5},2],
    ['level 0',{...h,level:0},u,2],
    ['level absent',{...h,level:undefined},u,2],
    ['gorilla',h,{...u,gorilla:true},2],
    ['untargetable',h,{...u,target:false},2],
    ['unitType',{...h,unitType:2},u,2]]){
    const out=projectV41AdamCounterDefenseLowStar(hh,uu,index)
    assert.equal(out.reason,REASON.actor,label);assert.equal(out.receipt,null,label)
  }
  // The compiled row has ratio 0 and no enemy target, so a zero attack is fine.
  assert.equal(projectV41AdamCounterDefenseLowStar(h,{...u,attack:0},2).reason,null)
})

test('the weapon rule admits 0-9 and abstains at the census replacement tier 10 and on every unreadable value',()=>{
  const h=tierHero(rowOf(502212),5)
  for(let weapon=0;weapon<=9;weapon++){
    const out=project({...h,weapon})
    assert.equal(out.reason,null,'weapon '+weapon)
    assert.equal(out.receipt.weapon,weapon)
    assert.equal(isAdamCounterDefenseLowStarReceipt(out.receipt),true)
  }
  for(const weapon of [10,11,20,30,-1,1.5,'0',null,undefined,NaN,Number.MAX_SAFE_INTEGER+1])
    abstain({...h,weapon},2,REASON.weapon)
})

test('the carry guard refuses unreadable carry lists, unknown ids, duplicate slots and bad levels',()=>{
  const h=tierHero(rowOf(502212),5)
  const base=[carry(502202,1,1),carry(502212,5,2),carry(502222,5,3),carry(502232,1,4)]
  const cases=[
    ['not an array',{...h,skills:undefined}],['null',{...h,skills:null}],['empty',{...h,skills:[]}],
    ['unknown id',{...h,skills:[...base,{skillId:500825,skillLv:30,slot:5}]}],
    ['duplicate slot',{...h,skills:[...base,{skillId:502233,skillLv:1,slot:4}]}],
    ['duplicate id',{...h,skills:[...base,{skillId:502232,skillLv:1,slot:5}]}],
    ['slot 0',{...h,skills:[carry(502202,1,0),...base.slice(1)]}],
    ['slot 9',{...h,skills:[...base,{skillId:502233,skillLv:1,slot:9}]}],
    ['slot absent',{...h,skills:[carry(502202,1),...base.slice(1)]}],
    ['level 0',{...h,skills:[base[0],carry(502212,0,2),...base.slice(2)]}],
    ['level absent',{...h,skills:[base[0],{skillId:502212,slot:2},...base.slice(2)]}],
    ['level 1.5',{...h,skills:[base[0],carry(502212,1.5,2),...base.slice(2)]}],
    ['row not an object',{...h,skills:[base[0],null,base[2],base[3]]}],
    ['too many',{...h,skills:Array.from({length:65},(_,k)=>carry(502202,1,k+1))}],
  ]
  const clean=lineup(sideHeroes(h))[2]
  for(const [label,hh] of cases)abstain(hh,2,REASON.carry,undefined,label==='row not an object'?clean:undefined)
})

test('the parent guard refuses a missing, competing, fitted-top or replacement-family parent',()=>{
  const h=tierHero(rowOf(502212),5)
  const base=[carry(502202,1,1),carry(502212,5,2),carry(502222,5,3),carry(502232,1,4)]
  const cases=[
    ['no parent',[carry(502202,1,1),carry(502222,5,2),carry(502232,1,3)]],
    ['two parents',[carry(502202,1,1),carry(502212,5,2),carry(502213,1,3),carry(502232,1,4)]],
    ['fitted top',[carry(502202,1,1),carry(DONOR,30,2),carry(502225,30,3),carry(502235,1,4)]],
    ['replacement 502253',[...base,{skillId:502253,skillLv:5,slot:5}]],
    ['replacement 502250',[...base,{skillId:502250,skillLv:1,slot:5}]],
    ['replacement 502255',[...base,{skillId:502255,skillLv:30,slot:5}]],
    ['extension 502270',[...base,{skillId:502270,skillLv:1,slot:5}]],
    ['only the replacement',[carry(502242,5,1),carry(502253,5,2),carry(502263,5,3),carry(502233,1,4)]],
  ]
  for(const [label,skills] of cases)abstain({...h,skills},2,REASON.parent)
  // The parent must stand in its canonical source slot 2.
  abstain({...h,skills:[carry(502202,1,1),carry(502232,1,2),carry(502222,5,3),carry(502212,5,4)]},2,REASON.carry)
  // The fitted top is never a table receipt even at its own rank and level.
  abstain(hero(HERO,[carry(502205,30,1),carry(DONOR,30,2),carry(502225,30,3),carry(502235,1,4)],
    {star:26,weapon:0}),2,REASON.parent)
})

test('the skill-level cap and the rank band nr..nr+4 are enforced per tier',()=>{
  for(const id of TIERS){
    const row=rowOf(id),[star,nr,ml]=SPEC[id]
    for(let lv=1;lv<=ml;lv++){
      const out=project(tierHero(row,lv))
      assert.equal(out.reason,null,id+' Lv'+lv)
      assert.deepEqual([out.receipt.skillLv,out.receipt.star],[lv,star])
    }
    abstain(tierHero(row,ml+1),2,REASON.level)
    for(let rank=nr;rank<nr+5;rank++)assert.equal(project(tierHero(row,1,{star:rank})).reason,null,id+' rank '+rank)
    for(const rank of [nr-1,nr+5,nr+4.5,'1',null,undefined,NaN])
      abstain(tierHero(row,1,{star:rank}),2,REASON.rank)
  }
})

test('an unreadable compiled unit, an already scheduled family row and a re-projection all abstain',()=>{
  const h=tierHero(rowOf(502212),5),u=lineup(sideHeroes(h))[2]
  for(const bad of [undefined,null,{},7,'x',{...u,skills:null},{...u,skills:{}},{...u,skills:[null]},
    {...u,skills:[7]},{...u,skills:[['x']]}]){
    const out=projectV41AdamCounterDefenseLowStar(h,bad,2)
    assert.equal(out.reason,bad&&typeof bad==='object'&&bad.id===HERO?REASON.unit:REASON.actor,JSON.stringify(bad))
    assert.equal(out.receipt,null)
  }
  const compiled=id=>({id,at:10000,every:10000,ratio:0,enemyCount:0,slots:{},gorilla:0,rule:null,
    state:{dealt:1,taken:1,staticDealt:1,countered:0},buffs:[],shield:null})
  for(const id of [502212,502210,502214,DONOR,502253,502250,502255,502270]){
    const withRow={...u,skills:[...u.skills,compiled(id)]},before=structuredClone(withRow)
    const out=projectV41AdamCounterDefenseLowStar(h,withRow,2)
    assert.equal(out.reason,REASON.scheduled,'compiled '+id)
    assert.equal(out.unit,withRow);assert.deepEqual(withRow,before)
  }
  // A compiled row of another family or an unknown id is none of this gate's business.
  for(const id of [502202,502222,502232,502234,500825]){
    const withRow={...u,skills:[...u.skills,compiled(id)]}
    assert.equal(projectV41AdamCounterDefenseLowStar(h,withRow,2).reason,null,'compiled '+id)
  }
  // Idempotency: projecting the unit this function returned abstains and leaves it alone.
  const first=projectV41AdamCounterDefenseLowStar(h,u,2)
  assert.equal(first.reason,null)
  const snapshot=structuredClone(first.unit)
  const second=projectV41AdamCounterDefenseLowStar(h,first.unit,2)
  assert.equal(second.reason,REASON.scheduled);assert.equal(second.receipt,null)
  assert.equal(second.unit,first.unit);assert.deepEqual(first.unit,snapshot)
  const third=projectV41AdamCounterDefenseLowStar(h,second.unit,2)
  assert.equal(third.reason,REASON.scheduled)
})

test('source and donor drift fail closed, and the projection returns to normal once restored',()=>{
  const h=tierHero(rowOf(502213),10),u=lineup(sideHeroes(h))[2]
  const run=()=>projectV41AdamCounterDefenseLowStar(h,u,2).reason
  assert.equal(run(),null)
  const drift=(label,obj,key,value)=>{
    const had=Object.hasOwn(obj,key),saved=obj[key]
    try{obj[key]=value;assert.equal(run(),REASON.source,label)}
    finally{if(had)obj[key]=saved;else delete obj[key]}
    assert.equal(run(),null,'restored '+label)
  }
  const tactic=rowOf(502213),passive=rowOf(502223),four=rowOf(502214),top=rowOf(DONOR),fivePassive=rowOf(502225)
  drift('tactic dp',tactic,'dp',[[7,0.05]])
  drift('tactic dp window',tactic,'dp',[[6,0.06]])
  drift('tactic nr',tactic,'nr',17)
  drift('tactic ml',tactic,'ml',11)
  drift('tactic iv',tactic,'iv',10001)
  drift('tactic cd',tactic,'cd',9999)
  drift('tactic at',tactic,'at',3)
  drift('tactic pr',tactic,'pr',1)
  drift('tactic dt',tactic,'dt',2)
  drift('tactic rg',tactic,'rg',41)
  drift('tactic dr',tactic,'dr',1.1)
  drift('tactic g',tactic,'g',502211)
  drift('tactic s',tactic,'s',4)
  drift('tactic id',tactic,'id',502299)
  drift('tactic bf',tactic,'bf','502234|502223')
  drift('tactic pc',tactic,'pc','0|0')
  drift('tactic pn',tactic,'pn','2|2')
  drift('tactic tc',tactic,'tc','0|0')
  drift('tactic oc',tactic,'oc','1|1')
  drift('tactic extra key',tactic,'na',1)
  drift('tactic dp extra pair',tactic,'dp',[[7,0.06],[1,0]])
  drift('4-star compact bf (the PvP value is drift here)',four,'bf','502234|502224|502214|502224')
  drift('4-star compact pn (the PvP value is drift here)',four,'pn','3|3|1|1')
  drift('top bf',top,'bf','502235|502225|502215|502225')
  drift('top ml',top,'ml',29)
  drift('passive pp',passive,'pp',[[STAT,0.1,0.001]])
  drift('passive pp stat',passive,'pp',[[76051,0.07,0.001]])
  drift('passive pp growth',passive,'pp',[[STAT,0.07,0.002]])
  drift('passive at',passive,'at',2)
  drift('passive tt',passive,'tt',2)
  drift('passive pc',passive,'pc','1')
  drift('passive pn',passive,'pn','1')
  drift('passive iv',passive,'iv',90001)
  drift('passive g',passive,'g',502210)
  drift('passive extra key',passive,'bf','502223')
  drift('top passive pp',fivePassive,'pp',[[STAT,0.11,0.001]])
  drift('replacement group',rowOf(502253),'g',502210)
  drift('replacement id',rowOf(502270),'id',502271)
  drift('ally marker group',rowOf(ALLY_MARKER),'g',502210)
  drift('hero army',heroSkills[HERO],'army',1)
  drift('hero weapon',heroSkills[HERO],'weapon',5016)
  drift('hero quality',heroSkills[HERO],'quality',4)
  drift('heroes army',heroes[HERO],'army',1)
  drift('effect name',effects[STAT],'name','Reduce Damage')
  // Donor fit drift: a refit must abstain even though no projected value is read from it.
  const fit=skillModel[String(DONOR)],state=fit.buffs[DONOR],spike=fit.buffs[DONOR+10],ally=fit.buffs[DONOR+20]
  const withBuff=(key,patch)=>({...fit,buffs:{...fit.buffs,[key]:{...fit.buffs[key],...patch}}})
  for(const [label,value] of [
    ['first cast',{...fit,firstCastMs:9100}],['interval',{...fit,intervalMs:10000}],
    ['casts',{...fit,casts:21}],['casters',{...fit,casters:5}],['burst',{...fit,burst:1}],
    ['zero gap',{...fit,zeroGapShare:0.9}],['heroes',{...fit,heroes:[HERO,HERO]}],
    ['ally targets',{...fit,allyTargets:{0:8,1:4,2:6}}],['enemy targets',{...fit,enemyTargets:{1:20}}],
    ['damage model',{...fit,damageOverAttack:{n:1,p25:1,median:1,p75:1}}],
    ['buff state',{...fit,buffState:{n:1,dealt:1,taken:0.9}}],['target rule',{...fit,targetRule:{name:'x',accuracy:1}}],
    ['state duration',withBuff(DONOR,{durationMs:7000})],['state grants',withBuff(DONOR,{n:5})],
    ['state branch',withBuff(DONOR,{on:{...state.on,self:3}})],
    ['spike duration',withBuff(DONOR+10,{durationMs:16954})],['spike perCast',withBuff(DONOR+10,{perCast:1})],
    ['spike effect value',withBuff(DONOR+10,{effects:{[STAT]:{n:8,value:0.12}}})],
    ['spike effect stat',withBuff(DONOR+10,{effects:{76051:{n:8,value:0.11}}})],
    ['spike ally slots',withBuff(DONOR+10,{allySlots:{1:2}})],
    ['spike branch',withBuff(DONOR+10,{on:{...spike.on,ally:5}})],
    ['ally duration',withBuff(DONOR+20,{durationMs:7000})],['ally perCast',withBuff(DONOR+20,{perCast:2})],
    ['ally slots',withBuff(DONOR+20,{allySlots:{1:3,2:4,3:1}})],
    ['ally branch',withBuff(DONOR+20,{on:{...ally.on,other:1}})],
    ['buff id set',{...fit,buffs:{[DONOR]:state,[DONOR+10]:spike}}],
    ['no fit',null]]){
    const had=Object.hasOwn(skillModel,String(DONOR)),saved=skillModel[String(DONOR)]
    try{
      if(value===null)delete skillModel[String(DONOR)];else skillModel[String(DONOR)]=value
      assert.equal(run(),REASON.source,'donor drift: '+label)
    } finally {if(had)skillModel[String(DONOR)]=saved;else delete skillModel[String(DONOR)]}
  }
  assert.equal(run(),null,'restored fit')
  // A fitted lower row appears: the row must never be projected twice.
  const had=Object.hasOwn(skillModel,'502213'),saved=skillModel['502213']
  try{
    skillModel['502213']={heroes:[HERO],intervalMs:10000,firstCastMs:10000,buffs:{}}
    assert.equal(skillOf(502213).heroes[0],HERO)
    assert.equal(run(),REASON.source)
  } finally {if(had)skillModel['502213']=saved;else delete skillModel['502213']}
  assert.equal(run(),null,'restored dictionary')
})

test('receipt validation rejects every tampered field',()=>{
  for(const id of [502210,502214]){
    const row=rowOf(id),ml=SPEC[id][2],rc={...project(tierHero(row,ml)).receipt,side:0}
    assert.equal(isAdamCounterDefenseLowStarReceipt(rc),true,String(id))
    const tampered=[
      {...rc,kind:'x'},{...rc,basis:'x'},{...rc,heroId:50008},{...rc,side:2},{...rc,side:'0'},
      {...rc,slot:0},{...rc,slot:6},{...rc,slot:2.5},
      {...rc,skillId:DONOR},{...rc,skillId:502215,star:5},{...rc,star:SPEC[id][0]+1},
      {...rc,skillLv:0},{...rc,skillLv:ml+1},{...rc,skillLv:1.5},
      {...rc,weapon:10},{...rc,weapon:-1},{...rc,weapon:1.5},
      {...rc,parentScheduled:false},{...rc,effectId:rc.effectId+1},
      {...rc,stateMarkerIds:[ALLY_MARKER]},{...rc,stateMarkerIds:rc.stateMarkerIds.slice(1)},
      {...rc,spikeMarkerIds:[id+11]},{...rc,spikeMarkerIds:rc.spikeMarkerIds.slice(1)},
      {...rc,counterClauseCount:rc.counterClauseCount+1},{...rc,spikeClauseCount:rc.spikeClauseCount+1},
      {...rc,clauseShape:rc.clauseShape==='four-clause'?'two-clause':'four-clause'},
      {...rc,compactBf:'502234|502224|502214|502224'},{...rc,pvpBuffIds:'502214|502224|502214|502224'},
      {...rc,pvpPosCondition:'0|2'},{...rc,pvpPosNum:'2|2|1|1'},{...rc,pvpTroopCondition:'0|0|0|0'},
      {...rc,pvpTargetType:'0|0|0|0'},{...rc,buffStat:76051},
      {...rc,spikeArmorAmount:rc.spikeArmorAmount+0.001},{...rc,spikeArmorAmount:SPEC[id][4]},
      {...rc,spikeArmorAmount:0.1},{...rc,spikeValueSource:'x'},
      {...rc,durationMs:rc.durationMs+60},{...rc,durationMs:SPEC[id][3]*1000},{...rc,durationMs:5000},
      {...rc,durationSource:'x'},{...rc,sourceCounterTuple:[1,1000]},{...rc,sourceCounterTuple:[0.85,999]},
      {...rc,counterScheduled:false},{...rc,counterMarkersInBuffs:true},
      {...rc,selfWeight:0},{...rc,frontRowSlotWeights:'1:1'},{...rc,frontRowFilterGuard:!rc.frontRowFilterGuard},
      {...rc,donorSkillId:502255},{...rc,donorSpikeAmount:0.1},{...rc,donorLevel:10},
      {...rc,donorFirstMs:10000},{...rc,donorSpikeDurationMs:16954},
      {...rc,firstMs:9090},{...rc,repeatMs:9090},{...rc,compactIvMs:90000},
      {...rc,positionReading:'VERIFIED'},{...rc,responderRule:'source'},{...rc,counterWindowMs:999},
      {...rc,sourceResponderScope:rc.sourceResponderScope==='caster'?'caster-plus-front-row':'caster'},
      {...rc,sourceResponderScope:'front-row'},{...rc,responderScopeDivergence:!rc.responderScopeDivergence},
      {...rc,counterWindowFrom:'counter'},{...rc,initialMarkerAbsentAssumed:false},{...rc,counterWired:false},
      {...rc,counterCooldownGate:true},{...rc,counterTargetRule:'last-attacker'},
      {...rc,counterTargetWindowMs:1000},{...rc,counterTargetWindowMs:0},{...rc,counterRandomStream:'shared'},
      {...rc,evidence:'report'},{...rc,reportVerified:true},{...rc,sourceVersion:'1.0.329'},
      {...rc,sourceNote:rc.sourceNote+'x'},{...rc,sourceNote:''},
      null,undefined,7,'x',[],{},()=>rc,
    ]
    for(const t of tampered)
      assert.equal(isAdamCounterDefenseLowStarReceipt(t),false,id+' '+json(t)?.slice(0,90))
  }
  // A receipt whose level, amount and duration were all moved together is a
  // different consistent receipt, not a tampered one.
  const rc=project(tierHero(rowOf(502214),1)).receipt
  const moved={...rc,skillLv:20,spikeArmorAmount:0.085+0.001*20,durationMs:7000+60*20}
  assert.equal(isAdamCounterDefenseLowStarReceipt(moved),true)
})

test('the trilingual notes disclose every assumption with its label and its alternative',()=>{
  const required={
    en:['DERIVED','ASSUMPTION','RULING','502234','3|3|1|1','dp[0][0]','pp[0]','one-second window','wired in src/sim41-core.js','no cooldown gate','1500 ms','dedicated random stream',
      'counterMarkers','76050','exclusive weapon 10','Alternative reading','lw_hero_skill_B','7600','9090',
      'after battle starts','per unit keyed by effect id','Not report-confirmed',
      'never from the scope helper\'s enumeration','starting-marker inventory is empty','ADAM_COUNTER_DEFENSE_COUNTER_MARKERS_FIELD',
      'ruled out on 2026-12-30','502215|502225|502214|502224',
      'per-star tuple, not three states of one tier','type-8 counter-state markers',
      'derived from the source rows and not carried as an unknown',
      'the source rows take precedence for the 0-3 star tiers','Below weapon 10 there is no team-wide scope',
      'EVIDENCE (coordinator, 2026-12-30, 147-report corpus), not a ruling','631','1000000',
      'adam-counter-defense-responder-without-normal-attack','hasNormalAttack'],
    de:['DERIVED','ASSUMPTION','RULING','502234','3|3|1|1','dp[0][0]','pp[0]','Ein-Sekunden-Fenster','in src/sim41-core.js verdrahtet','keine Zeitschranke','1500-ms-Fensters','eigenen Zufallsstrom',
      'counterMarkers','76050','Spezialwaffe 10','Alternative Lesart','lw_hero_skill_B','7600','9090',
      'nach Kampfbeginn','pro Einheit mit der Effekt-ID als Schlüssel','Nicht durch Kampfberichte bestätigt',
      'nie aus der Aufzählung des Scope-Helfers','Anfangsinventar der Marker ist leer','ADAM_COUNTER_DEFENSE_COUNTER_MARKERS_FIELD',
      'am 2026-12-30 verworfen','502215|502225|502214|502224',
      'Tupel pro Stern, nicht drei Zustände einer Stufe','Typ-8-Gegenangriffszustandsmarker',
      'aus den Quellzeilen abgeleitet und nicht als Unbekannte geführt',
      'die Quellzeilen haben für die Stufen 0-3 Vorrang','Unter Waffe 10 gibt es keinen teamweiten Scope',
      'EVIDENCE (Koordinator, 2026-12-30, Korpus aus 147 Berichten), kein Ruling','631','1000000',
      'adam-counter-defense-responder-without-normal-attack','hasNormalAttack'],
    zh:['DERIVED','ASSUMPTION','RULING','502234','3|3|1|1','dp[0][0]','pp[0]','一秒窗口','已在 src/sim41-core.js 中接线','不设时间门控','1500 ms','独立随机流',
      'counterMarkers','76050','专武 10','替代读法','lw_hero_skill_B','7600','9090',
      '战斗开始后','每单位一张映射','未经战报确认',
      '绝不取自范围辅助函数的枚举','开场标记清单为空','ADAM_COUNTER_DEFENSE_COUNTER_MARKERS_FIELD',
      '已于 2026-12-30 排除','502215|502225|502214|502224',
      '按星级区分的元组，而非同一星级的三种状态','type-8 反击状态标记',
      '由源表推导而来，不作为未知量',
      '源表在 0–3 星层级优先','专武 10 级以下不存在全队范围',
      'EVIDENCE（协调者，2026-12-30，147 份战报语料），非裁定','631','1000000',
      'adam-counter-defense-responder-without-normal-attack','hasNormalAttack'],
  }
  for(const id of [502210,502214]){
    const row=rowOf(id),lv=SPEC[id][2],rc={...project(tierHero(row,lv)).receipt,side:id===502210?0:1}
    for(const lang of ['en','de','zh']){
      const amount=new Intl.NumberFormat(lang,{style:'percent',maximumFractionDigits:2}).format(SPEC[id][4]+0.001*lv)
      const [note]=adamCounterDefenseLowStarNotes([rc],lang)
      assert.equal(typeof note,'string',lang)
      assert.ok(note.startsWith((id===502210?'A':'B')+' '+(heroes[HERO][lang]??heroes[HERO].name)+' · '),note.slice(0,40))
      assert.ok(note.includes('-'+amount),lang+' amount')
      assert.ok(note.includes(String(SPEC[id][3]*1000+60*lv)),lang+' duration')
      for(const needle of required[lang])assert.ok(note.includes(needle),id+' '+lang+' missing: '+needle)
      // The 4-star front-row filter and Gorilla disclosure is 4-star only.
      assert.equal(note.includes('troop condition 2 (missile)'),id===502214&&lang==='en',lang)
      assert.equal(note.includes('Truppenbedingung 2 (Rakete)'),id===502214&&lang==='de',lang)
      assert.equal(note.includes('兵种条件 2（导弹）'),id===502214&&lang==='zh',lang)
      // The 4-star front-row filter guard is disclosed as an addition beyond the
      // listed guard set, with its named reason and its source rule, at 4 stars only.
      assert.equal(note.includes('GUARD ADDITION'),id===502214,lang)
      assert.equal(note.includes('unverified-adam-counter-defense-low-star-front-row-filter'),id===502214,lang)
      assert.equal(note.includes('pvp_troop_condition "0|2|0|0"'),id===502214,lang)
      assert.equal(note.includes('non-hero front-row candidates'),id===502214&&lang==='en',lang)
      assert.equal(note.includes('vorderen Nicht-Helden-Kandidaten'),id===502214&&lang==='de',lang)
      assert.equal(note.includes('非英雄前排候选'),id===502214&&lang==='zh',lang)
    }
    // An unknown language falls back to English; a tampered receipt produces no note.
    assert.deepEqual(adamCounterDefenseLowStarNotes([rc],'fr'),adamCounterDefenseLowStarNotes([rc],'en'))
    assert.deepEqual(adamCounterDefenseLowStarNotes([{...rc,spikeArmorAmount:0.5}],'en'),[])
    assert.deepEqual(adamCounterDefenseLowStarNotes(null,'en'),[])
    assert.deepEqual(adamCounterDefenseLowStarNotes(undefined,'zh'),[])
  }
  // The receipt text carries the same disclosures.
  const rc=project(tierHero(rowOf(502214),20)).receipt
  for(const needle of ['DERIVED position readings','ASSUMPTION duration','ASSUMPTION Spike Armor value',
    'RULING (owner, 2026-12-30): the counter responders','one-second window from the moment of the hit',
    'added after battle starts','wired in src/sim41-core.js','502234|502224|502214|502224','3|3|1|1','weapon 0-9',
    'no cooldown gate','earliest attacker inside a trailing 1500 ms window','dedicated random stream',
    'one map per unit keyed by effect id','troop filter 2','Gorilla','Skill-table estimate, not report-confirmed',
    'The counter is armed by src/sim41-core.js','ADAM_COUNTER_DEFENSE_COUNTER_MARKERS_FIELD','addition beyond the listed guard set',
    'unverified-adam-counter-defense-low-star-front-row-filter','pvp_troop_condition "0|2|0|0"',
    'corrected to this rule on 2026-12-30','502215|502225|502214|502224',
    'source rows take precedence for the 0-3 star tiers','Below weapon 10 there is no team-wide scope',
    'per star, not three states of one tier','derived from the source rows and not carried as an unknown',
    'EVIDENCE (coordinator, 2026-12-30, 147-report corpus), not a ruling','631','1000000',
    'adam-counter-defense-responder-without-normal-attack','non-hero front-row candidates'])
    assert.ok(rc.sourceNote.includes(needle),'sourceNote missing: '+needle)
  assert.ok(!rc.sourceNote.includes('0|2" is the position'))
})

// The 76050 collider gate. The engine merges the buffs ONE UNIT carries into
// one map keyed by effect id, so a compiled 76050 writer only collides with the
// projected grant when both can land on the same unit. The projected 76050
// reach is the caster at every tier, plus the front-row hero slots 1 and 2 of
// the caster's side at 4 stars (the source width 3 also names the Gorilla,
// which the compiled slot map cannot address).
const mkBuff=(entries,extra={})=>({effects:new Map(entries),onEnemy:false,slots:new Map(),selfWeight:0,...extra})
const mkUnit=(k,buffs=[],army='missile')=>({id:900000+k,slot:k+1,army,gorilla:false,skills:buffs.length?[{buffs}]:[]})
const team=(n,at=null,buff=null,armies={})=>Array.from({length:n},(_,k)=>mkUnit(k,k===at&&buff?[buff]:[],armies[k]??'missile'))
const CARRIER=tierHero(rowOf(502213),10)
// A side's raw heroes: the carrier first, then four heroes that carry nothing.
// The compiled team is heroes first and that side's support units after them,
// so the raw side length is what tells a hero from the Gorilla and a summon.
const SIDE_A=[CARRIER,hero(50013),hero(50014),hero(50015),hero(50016)]
const SIDE_B=TANK.map(x=>hero(x))
const rawFlat=[...SIDE_A,...SIDE_B],rawSides=[SIDE_A,SIDE_B]
const sidesWith=(carrier,far=SIDE_B)=>[[carrier,...SIDE_A.slice(1)],far]
const flatOf=sides=>sides.flat()
// The engine's own support units: a Gorilla has no army and no skills, a drone
// cannot be hit, and a summon is any other targetable non-hero unit.
const supportUnit=(over={})=>({id:1000001,hp:5_000_000,attack:0,def:0,critRate:0,critMult:1,army:null,
  slot:6,target:true,soldiers:200,gorilla:true,skills:[],...over})
const GORILLA=supportUnit(),SUMMON=supportUnit({id:1000000,gorilla:false,slot:8}),
  DRONE=supportUnit({id:1000002,slot:7,target:false,attack:1000})
const reason=(teams,raw=rawFlat,sides=rawSides)=>adamCounterDefenseLowStarSafeReason(teams,raw,sides)
const gate=(teams,raw=rawFlat,sides=rawSides)=>adamCounterDefenseLowStarSafe(teams,raw,sides)
const COLLIDER='adam-counter-defense-low-star-76050-collider'

test('the collider gate is a no-op in a clean lineup, with real compiled teams on both sides',()=>{
  for(const id of TIERS){
    const h=tierHero(rowOf(id),SPEC[id][2])
    for(const slot of [0,1,2,3,4]){
      const a=sideHeroes(h,slot),b=TANK.map(x=>hero(x))
      assert.equal(gate([lineup(a),lineup(b)],[...a,...b],[a,b]),true,id+' slot '+(slot+1))
      assert.equal(reason([lineup(a),lineup(b)],[...a,...b],[a,b]),null)
      // The projection itself agrees with the gate in the same clean lineup.
      assert.equal(project(h,slot,a).reason,null)
    }
  }
  // A far-side 76050 writer that can only write its own side costs nothing.
  const a=sideHeroes(tierHero(rowOf(502214),20)),b=[hero(50008,[carry(500825,30,2)],{star:26}),...TANK.slice(1).map(x=>hero(x))]
  assert.equal(gate([lineup(a),lineup(b)],[...a,...b],[a,b]),true)
  assert.ok(lineup(b)[0].skills.some(s=>s.buffs.some(f=>f.effects.has(STAT))),'the far side really compiles a 76050 writer')
})

test('a constructed second 76050 writer that can reach a projected recipient abstains',()=>{
  // 0-3 stars, caster at index 0: only the caster is a projected recipient.
  assert.equal(reason([team(5,2,mkBuff([[STAT,0.1]],{selfWeight:1})),team(5)]),null,'index 2 is not the caster')
  assert.equal(reason([team(5,2,mkBuff([[STAT,0.1]],{slots:new Map([[3,5]])})) ,team(5)]),null,'slot 3 reaches index 2, not the caster')
  assert.equal(reason([team(5,2,mkBuff([[STAT,0.1]],{slots:new Map([[1,5],[3,5]])})) ,team(5)]),COLLIDER,'slot 1 reaches the caster')
  assert.equal(reason([team(5,0,mkBuff([[STAT,0.1]],{selfWeight:1})),team(5)]),COLLIDER,'self writer on the caster')
  assert.equal(reason([team(5,0,mkBuff([[STAT,0.1]],{slots:new Map([[1,5]])})) ,team(5)]),COLLIDER,'slot 1 reaches index 0')
  // A writer that carries a second effect as well is still one 76050 writer.
  assert.equal(reason([team(5,0,mkBuff([[STAT,0.1],[75151,0.2]],{selfWeight:3})),team(5)]),COLLIDER)
  // A buff that does not write 76050 is not a writer, whatever it targets.
  assert.equal(reason([team(5,0,mkBuff([[75151,0.1]],{selfWeight:1})),team(5)]),null)
  assert.equal(reason([team(5,0,mkBuff([[76051,0.1]],{selfWeight:1})),team(5)]),null)
  // The far side of the battle is a different unit map: nothing it writes
  // own-side can ever land on the caster's side.
  assert.equal(reason([team(5),team(5,2,mkBuff([[STAT,0.1]],{selfWeight:1}))]),null)
  assert.equal(reason([team(5),team(5,2,mkBuff([[STAT,0.1]],{slots:new Map([[1,5],[2,5],[3,5],[4,5],[5,5]])}))]),null)
  // The same far-side writer with an enemy-targeting buff does reach the
  // caster's side, and its slot 1 lands on the caster.
  assert.equal(reason([team(5),team(5,2,mkBuff([[STAT,0.1]],{onEnemy:true,slots:new Map([[1,5]])}))]),COLLIDER)
  assert.equal(reason([team(5),team(5,2,mkBuff([[STAT,0.1]],{onEnemy:true,slots:new Map([[2,5]])}))]),null)
  // A real compiled writer on the caster's side: Marshall's fitted 500825
  // writes 76050 on allied slots 1-5, so it reaches the caster wherever he stands.
  const marshall=hero(50008,[carry(500803,10,1),carry(500825,30,2)],{star:26})
  const a=[marshall,...sideHeroes(tierHero(rowOf(502213),10),2,[50013,50014,50015,50016]).slice(1)]
  const c=sideHeroes(tierHero(rowOf(502213),10),2)
  const b=[marshall,...TANK.slice(1).map(x=>hero(x))]
  assert.ok(lineup(a)[0].skills.some(s=>s.buffs.some(f=>f.effects.has(STAT))))
  assert.equal(reason([lineup(a),lineup(b)],[...a,...b],[a,b]),COLLIDER)
  // The same writer on the far side does not cost the estimate.
  assert.equal(reason([lineup(c),lineup(b)],[...c,...b],[c,b]),null)
  assert.equal(reason([lineup(b),lineup(c)],[...b,...c],[b,c]),null)
})

test('at 4 stars the front-row hero slots 1 and 2 of the caster side are projected recipients too',()=>{
  const four=tierHero(rowOf(502214),20),fourSides=sidesWith(four),fourFlat=flatOf(fourSides)
  // Writers that cannot reach index 0, 1 or the caster (index 2 here) do not collide.
  assert.equal(reason([team(5,3,mkBuff([[STAT,0.1]],{selfWeight:1})),team(5)],fourFlat,fourSides),null)
  assert.equal(reason([team(5,3,mkBuff([[STAT,0.1]],{slots:new Map([[4,5]])})) ,team(5)],fourFlat,fourSides),null)
  // Writers that can reach a front-row slot do collide, wherever they stand.
  for(const at of [0,1,2,3,4])
    assert.equal(reason([team(5,at,mkBuff([[STAT,0.1]],{slots:new Map([[1,5]])})) ,team(5)],fourFlat,fourSides),
      COLLIDER,'slot 1 writer at '+at)
  for(const at of [0,1,2,3,4])
    assert.equal(reason([team(5,at,mkBuff([[STAT,0.1]],{selfWeight:1})),team(5)],fourFlat,fourSides),
      at<=1?COLLIDER:null,'self writer at '+at)
  // An unreadable carried tier is read as the widest reach, never the narrowest.
  const top=tierHero(rowOf(DONOR),30),topSides=sidesWith(top)
  assert.equal(reason([team(5,3,mkBuff([[STAT,0.1]],{selfWeight:1})),team(5)],flatOf(topSides),topSides),null)
  assert.equal(reason([team(5,3,mkBuff([[STAT,0.1]],{slots:new Map([[2,5]])})) ,team(5)],flatOf(topSides),topSides),COLLIDER)
  // The verdict does not depend on unit order, skill order or which side is scanned first.
  const writer=mkBuff([[STAT,0.1]],{selfWeight:1}),quiet=mkBuff([[75151,0.1]],{selfWeight:1})
  const a=[team(5),team(5)],b=[team(5),team(5)]
  a[0][0]={...mkUnit(0),skills:[{buffs:[writer]},{buffs:[quiet]}]}
  b[0][0]={...mkUnit(0),skills:[{buffs:[quiet]},{buffs:[writer]}]}
  assert.equal(reason(a,fourFlat,fourSides),COLLIDER)
  assert.equal(reason(b,fourFlat,fourSides),COLLIDER)
  // Swapping which side holds the carrier swaps the verdict.
  assert.equal(reason([team(5),team(5,0,writer)],fourFlat,fourSides),null)
  assert.equal(reason([team(5),team(5,0,writer)],flatOf([SIDE_B,fourSides[0]]),[SIDE_B,fourSides[0]]),COLLIDER)
})

test('the 4-star front-row missile filter guard abstains on a non-missile, Gorilla or unreadable front row',()=>{
  const four=tierHero(rowOf(502214),20),low=tierHero(rowOf(502213),10)
  const fourSides=sidesWith(four),lowSides=sidesWith(low)
  for(const k of [0,1]){
    for(const [label,unit] of [['tank',mkUnit(k,[],'tank')],['air',mkUnit(k,[],'air')],
      ['gorilla',{...mkUnit(k),gorilla:true}],['untargetable',{...mkUnit(k),target:false}],
      ['slot',{...mkUnit(k),slot:3}],['army absent',{...mkUnit(k),army:undefined}],
      ['missing',null]]){
      const teams=[team(5),team(5)]
      teams[0][k]=unit
      assert.equal(reason(teams,flatOf(fourSides),fourSides),
        unit===null?'unverified-adam-counter-defense-low-star-team-shape':
        'unverified-adam-counter-defense-low-star-front-row-filter',label+' at index '+k)
      // The same lineup at 0-3 stars has no front-row clause, so the filter guard does not apply.
      assert.equal(reason(teams,flatOf(lowSides),lowSides),unit===null?
        'unverified-adam-counter-defense-low-star-team-shape':null,label+' at index '+k+' low star')
    }
  }
  // A missile front row passes, and the 4-star projection applies in that lineup.
  const a=sideHeroes(four,2),b=TANK.map(x=>hero(x))
  assert.equal(gate([lineup(a),lineup(b)],[...a,...b],[a,b]),true)
  assert.equal(project(four,2,a).reason,null)
  // A tank in the front row of the real lineup: the gate refuses what the projection alone cannot see.
  const mixed=sideHeroes(four,2,[50006,50013,50014,50015])
  assert.equal(reason([lineup(mixed),lineup(b)],[...mixed,...b],[mixed,b]),
    'unverified-adam-counter-defense-low-star-front-row-filter')
})

test('the 4-star front-row filter covers the Gorilla and any summon on the caster side, and the engine shapes abstain',()=>{
  const four=tierHero(rowOf(502214),20),low=tierHero(rowOf(502213),10)
  const fourSides=sidesWith(four),lowSides=sidesWith(low)
  const FILTER='unverified-adam-counter-defense-low-star-front-row-filter'
  const sideWith=(units,base=team(5))=>[...base,...units]
  // The engine's Gorilla carries no army, so the troop rule cannot be applied to
  // it: abstain rather than guess. A summon without an army is the same.
  for(const [label,unit] of [['Gorilla',GORILLA],['summon',SUMMON],['Gorilla without army field',{...GORILLA,army:undefined}],
    ['summon with a numeric army',{...SUMMON,army:2}]]){
    assert.equal(reason([sideWith([unit]),team(5)],flatOf(fourSides),fourSides),FILTER,label+' at 4 stars')
    // 0-3 stars have no front-row clause, so the filter does not apply.
    assert.equal(reason([sideWith([unit]),team(5)],flatOf(lowSides),lowSides),null,label+' at 0-3 stars')
    // A non-hero unit on the far side is not on the caster's side.
    assert.equal(reason([team(5),sideWith([unit])],flatOf(fourSides),fourSides),null,label+' on the far side')
  }
  // A missile non-hero unit is a recipient the rule includes and the compiled
  // slot map cannot reach: abstain. A non-missile one the rule excludes: proceed.
  assert.equal(reason([sideWith([{...GORILLA,army:'missile'}]),team(5)],flatOf(fourSides),fourSides),FILTER)
  for(const army of ['tank','air'])assert.equal(reason([sideWith([{...GORILLA,army}]),team(5)],flatOf(fourSides),fourSides),null,army)
  assert.equal(reason([sideWith([{...SUMMON,army:'tank'}]),team(5)],flatOf(fourSides),fourSides),null)
  // An untargetable support unit (the drone) is not a front-row candidate.
  assert.equal(reason([sideWith([DRONE]),team(5)],flatOf(fourSides),fourSides),null)
  assert.equal(reason([sideWith([DRONE,{...GORILLA,army:'tank'}]),team(5)],flatOf(fourSides),fourSides),null)
  // A real lineup with the engine's own support units.
  const a=sideHeroes(four,2),c=sideHeroes(low,2),b=TANK.map(x=>hero(x))
  const side={heroes:a,gorilla:{id:1000001,hp:5_000_000,soldiers:200},droneUnit:{id:1000002,attack:1000,skills:[]}}
  const units=[...lineup(a),...supportOf(side)]
  assert.deepEqual(units.slice(5).map(u=>[u.slot,u.army,u.target,u.gorilla,u.skills.length]),[[6,null,true,true,0],[7,null,false,false,0]])
  assert.equal(reason([units,lineup(b)],[...a,...b],[a,b]),FILTER)
  const lowSide={heroes:c,gorilla:{id:1000001,hp:5_000_000,soldiers:200}}
  assert.equal(reason([[...lineup(c),...supportOf(lowSide)],lineup(b)],[...c,...b],[c,b]),null)
  assert.equal(project(low,2,c).reason,null,'the 0-3 star projection applies beside a Gorilla')
})

test('an unreadable shape, an unknown caster side, raw sides that disagree or a second carrier all abstain',()=>{
  const withWriter=[team(5,2,mkBuff([[STAT,0.1]],{selfWeight:1})),team(5)]
  // Unknown writer shape must never mean allow, even on a unit that is not a candidate.
  for(const bad of [{slots:undefined},{slots:{1:5}},{slots:new Map([[1,'5']])},{slots:new Map([[1,-5]])},
    {slots:new Map([[1.5,5]])},{onEnemy:'no'},{onEnemy:undefined},{selfWeight:NaN},{selfWeight:'1'},
    {selfWeight:Infinity}]){
    const buff=mkBuff([[STAT,0.1]],{selfWeight:1,...bad})
    assert.equal(reason([team(5,4,buff),team(5)]),'unverified-adam-counter-defense-low-star-writer-shape',json(bad))
    assert.equal(reason([team(5,2,buff),team(5)]),'unverified-adam-counter-defense-low-star-writer-shape',json(bad))
  }
  const OTHER2=hero(50010),SECOND=tierHero(rowOf(502211),1)
  const swapped=[SIDE_B,SIDE_A]
  const SHAPE='unverified-adam-counter-defense-low-star-team-shape'
  const SIDES='unverified-adam-counter-defense-low-star-raw-sides'
  const CASTER='unverified-adam-counter-defense-low-star-caster-side'
  const MULTI='unverified-adam-counter-defense-low-star-multiple-carriers'
  for(const [label,expected,teams,raw,sides] of [
    ['teams undefined',SHAPE,undefined,rawFlat,rawSides],['teams empty',SHAPE,[],rawFlat,rawSides],
    ['one side',SHAPE,[team(5)],rawFlat,rawSides],['three sides',SHAPE,[team(5),team(5),team(5)],rawFlat,rawSides],
    ['side not an array',SHAPE,[team(5),{}],rawFlat,rawSides],['empty side',SHAPE,[team(5),[]],rawFlat,rawSides],
    ['unit without skills',SHAPE,[[{}],team(5)],rawFlat,rawSides],
    ['skills not an array',SHAPE,[[{skills:1}],team(5)],rawFlat,rawSides],
    ['skill without buffs',SHAPE,[[{skills:[{}]}],team(5)],rawFlat,rawSides],
    ['buff without an effects map',SHAPE,[[{skills:[{buffs:[{}]}]}],team(5)],rawFlat,rawSides],
    ['raw heroes null',SIDES,withWriter,null,rawSides],
    ['raw heroes not an array',SIDES,withWriter,{},rawSides],
    ['raw sides null',SIDES,withWriter,rawFlat,null],
    ['raw sides one side',SIDES,withWriter,rawFlat,[SIDE_A]],
    ['raw sides not arrays',SIDES,withWriter,rawFlat,[SIDE_A[0],SIDE_B[0]]],
    ['raw sides disagree',SIDES,withWriter,rawFlat,[[SIDE_B[0]],[CARRIER]]],
    ['raw sides length',SIDES,withWriter,rawFlat,[[CARRIER],[SIDE_B[0],SIDE_B[0]]]],
    ['raw sides identity',SIDES,withWriter,rawFlat,[[CARRIER],[{...SIDE_B[0]}]]],
    ['no carrier',CASTER,withWriter,[...SIDE_B],[SIDE_B,[]]],
    ['carrier on both sides',MULTI,withWriter,flatOf([SIDE_A,[CARRIER,...SIDE_B.slice(1)]]),[SIDE_A,[CARRIER,...SIDE_B.slice(1)]]],
    ['second carrier',MULTI,withWriter,flatOf([SIDE_A,[SECOND,...SIDE_B.slice(1)]]),[SIDE_A,[SECOND,...SIDE_B.slice(1)]]],
    ['caster beyond the compiled side',CASTER,[team(5),team(1)],[SIDE_B[0],OTHER2,CARRIER],[[SIDE_B[0]],[OTHER2,CARRIER]]],
  ]){
    assert.equal(reason(teams,raw,sides),expected,label)
    assert.equal(gate(teams,raw,sides),false,label)
  }
  // The carrier side is read from the raw heroes, not from the order of the compiled sides.
  // The writer on the far side from the carrier cannot reach him; the same writer
  // on the carrier's side can.
  assert.equal(reason([team(5,2,mkBuff([[STAT,0.1]],{selfWeight:1})),team(5)],flatOf(swapped),swapped),null)
  assert.equal(reason([team(5),team(5,0,mkBuff([[STAT,0.1]],{selfWeight:1}))],flatOf(swapped),swapped),COLLIDER)
})

// The counter-arm scope helper. The source rows take precedence at 0-3 stars:
// the type-8 counter-state marker 50221x lands on the caster only there. At 4
// and 5 stars a second type-8 clause puts a counter-state marker on the front
// row, capped at 3, and the owner's front-row ruling is consistent with it.
// The Gorilla and any summon on the caster's side are front-row candidates too.
const scopeSide=(adam,slot=2,others=MISSILE)=>sideHeroes(adam,slot,others).map((h,k)=>k===slot?{...h,weapon:adam.weapon}:h)
const FAR=TANK.map(x=>hero(x))
const carriedHero=(tacticId,weapon=0)=>{
  const row=rowOf(tacticId),star=row.s??0,ew=tacticId>=502250
  return hero(HERO,[carry((ew?502240:502200)+star,1,1),carry(tacticId,row.ml,2),
    carry((ew?502260:502220)+star,1,3),carry(502230+star,1,4)],{star:row.nr,weapon})
}
const scopeOf=(raw,weapon,units=[])=>
  adamCounterDefenseResponderScope([raw,FAR],[[...lineup(raw),...units],lineup(FAR)],weapon)
// The test's own reading of a responder, from the source rows alone.
const normalAttackOf=u=>{const rows=heroSkills[u.id]?.skills??[];return u.skills.find(sk=>rows.some(r=>r.id===sk.id&&r.na===1))?.id??null}
const expectedResponder=(u,k)=>({index:k,slot:u.slot,unitId:u.id,kind:k<5?'hero':(u.gorilla===true||u.slot===6?'gorilla':'summon'),
  frontRow:k<2||k>=5,hasNormalAttack:normalAttackOf(u)!==null,normalAttackSkillId:normalAttackOf(u)})
const expectedSide=(raw,units,indices,extra)=>({side:0,carriesAdam:true,frontRowCap:3,...extra,
  responders:indices.map(k=>expectedResponder(k<5?lineup(raw)[k]:units[k-5],k))})

test('the counter-arm scope helper returns the caster alone at 0-3 stars, the caster plus the front row, the Gorilla and any summon at 4-5 stars, and every targetable unit only at weapon 10+',()=>{
  assert.equal(ADAM_COUNTER_DEFENSE_NO_NORMAL_ATTACK_REASON,'adam-counter-defense-responder-without-normal-attack')
  for(const id of [502210,502211,502212,502213]){
    for(const weapon of [0,5,9])for(const slot of [0,1,2,3,4]){
      const raw=scopeSide(carriedHero(id,weapon),slot),s=scopeOf(raw,weapon)
      assert.ok(s,id+' weapon '+weapon+' slot '+(slot+1))
      assert.equal(s.weapon,weapon);assert.equal(s.teamWide,false)
      assert.deepEqual(s.sides[0],expectedSide(raw,[],[slot],
        {ownerSlot:slot+1,skillId:id,star:SPEC[id][0],rule:'caster'}))
      assert.deepEqual(s.sides[1],{side:1,carriesAdam:false,responders:[]})
      assert.ok(Object.isFrozen(s)&&Object.isFrozen(s.sides)&&Object.isFrozen(s.sides[0].responders))
      assert.throws(()=>{s.sides[0].responders.push({})})
      // A Gorilla beside a 0-3 star caster is never a responder: the source rows
      // put the counter-state marker on the caster only.
      for(const unit of [GORILLA,SUMMON,DRONE])assert.deepEqual(scopeOf(raw,weapon,[unit]).sides[0].responders,
        expectedSide(raw,[unit],[slot],{}).responders,id+' '+unit.id)
    }
  }
  for(const id of [502214,502215]){
    for(const weapon of [0,9])for(const slot of [0,1,2,3,4]){
      const raw=scopeSide(carriedHero(id,weapon),slot),s=scopeOf(raw,weapon)
      assert.ok(s,id+' weapon '+weapon+' slot '+(slot+1))
      assert.equal(s.teamWide,false)
      const extra={ownerSlot:slot+1,skillId:id,star:id===502214?4:5,rule:'caster-plus-front-row'}
      assert.deepEqual(s.sides[0],expectedSide(raw,[],[...new Set([slot,0,1])].sort((a,b)=>a-b),extra))
      // The Gorilla and any summon on the caster's side are front-row candidates;
      // the drone cannot be hit and is not a responder.
      const units=[GORILLA,SUMMON,DRONE],all=scopeOf(raw,weapon,units)
      assert.deepEqual(all.sides[0],expectedSide(raw,units,[...new Set([slot,0,1,5,6])].sort((a,b)=>a-b),extra))
      assert.deepEqual(all.sides[0].responders.slice(-2).map(r=>[r.index,r.slot,r.unitId,r.kind,r.frontRow,r.hasNormalAttack,r.normalAttackSkillId]),
        [[5,6,1000001,'gorilla',true,false,null],[6,8,1000000,'summon',true,false,null]])
      // No candidate is dropped: the source cap of 3 is reported, and no source
      // fixes the order a cap is applied in.
      assert.equal(all.sides[0].frontRowCap,3)
      // Two front-row heroes, the Gorilla and the summon: four front-row
      // candidates, one more than the source cap, and none is dropped.
      assert.equal(all.sides[0].responders.filter(r=>r.frontRow).length,4)
      assert.ok(all.sides[0].responders.some(r=>r.index===slot),'the caster is always a responder')
      assert.ok(all.sides[0].responders.every(r=>r.kind==='hero'||r.hasNormalAttack===false))
    }
  }
  // The five-star caster carries a fitted normal attack, so his flag is true.
  const five=scopeOf(scopeSide(carriedHero(502215,0),2),0)
  assert.deepEqual(five.sides[0].responders.map(r=>[r.kind,r.hasNormalAttack,r.normalAttackSkillId]),
    [['hero',false,null],['hero',false,null],['hero',true,502205]])
  // The exclusive-weapon family is a different family: every targetable unit of
  // the side, and only from weapon 10. There is no team-wide scope below weapon 10.
  for(const [weapon,id] of [[10,502250],[15,502253],[29,502254],[30,502255],[30,502270]]){
    const raw=scopeSide(carriedHero(id,weapon),2),s=scopeOf(raw,weapon,[GORILLA,DRONE])
    assert.ok(s,'weapon '+weapon+' '+id)
    assert.equal(s.teamWide,true)
    assert.deepEqual(s.sides[0],expectedSide(raw,[GORILLA,DRONE],[0,1,2,3,4,5],
      {ownerSlot:3,skillId:id,star:rowOf(id).s??null,rule:'whole-team'}))
  }
  // A mirror match with the same weapon on both sides: each side keeps its own
  // tier rule. The caller supplies one weapon level, so a disagreement is refused.
  const a=scopeSide(carriedHero(502213,0),2),b=scopeSide(carriedHero(502214,0),0)
  const both=adamCounterDefenseResponderScope([a,b],[[...lineup(a),GORILLA],lineup(b)],0)
  assert.deepEqual(both.sides.map(s=>[s.side,s.rule,s.ownerSlot,s.responders.map(r=>r.slot)]),
    [[0,'caster',3,[3]],[1,'caster-plus-front-row',1,[1,2]]])
  assert.equal(adamCounterDefenseResponderScope([a,b],[lineup(a),lineup(b)],1),null)
  assert.equal(adamCounterDefenseResponderScope([a,scopeSide(carriedHero(502214,10),0)],[lineup(a),lineup(b)],0),null)
  // A hero without the weapon field is unreadable.
  assert.equal(adamCounterDefenseResponderScope([sideHeroes(carriedHero(502213,0),2),
    sideHeroes(carriedHero(502213,0),2).map(h=>({...h,weapon:undefined}))],[lineup(a),lineup(b)],0),null)
})

test('the counter-arm scope helper refuses every unreadable roster, lineup, weapon value, carry and support unit',()=>{
  const side=scopeSide(carriedHero(502213,0),2),roster=[side,FAR],compiled=roster.map(lineupOf)
  for(const weapon of [-1,31,1.5,'10',null,undefined,NaN,Number.MAX_SAFE_INTEGER+1])
    assert.equal(adamCounterDefenseResponderScope(roster,compiled,weapon),null,'weapon '+String(weapon))
  const noAdam=[TANK.map(x=>hero(x)),TANK.map(x=>hero(x))]
  assert.equal(adamCounterDefenseResponderScope(noAdam,noAdam.map(lineupOf),0),null,'no Adam on either side')
  const twoAdams=side.map((h,k)=>k===3?{...h,id:HERO}:h)
  assert.equal(adamCounterDefenseResponderScope([twoAdams,FAR],[lineup(twoAdams),lineup(FAR)],0),null,'two Adams on one side')
  // Carry against the census weapon tier, or unreadable.
  const withSkills=(skills,weapon=0)=>{const h=carriedHero(502213,weapon);return scopeSide({...h,skills},2)}
  for(const [label,raw,weapon] of [
    ['base row at weapon 10',scopeSide(carriedHero(502213,10),2),10],
    ['base row at weapon 30',scopeSide(carriedHero(502214,30),2),30],
    ['exclusive-weapon row at weapon 0',scopeSide(carriedHero(502255,0),2),0],
    ['exclusive-weapon row at weapon 9',scopeSide(carriedHero(502253,9),2),9],
    ['base and exclusive-weapon rows at weapon 0',withSkills([carry(502203,1,1),carry(502213,10,2),carry(502253,10,3)],0),0],
    ['base and exclusive-weapon rows at weapon 30',withSkills([carry(502203,1,1),carry(502213,10,2),carry(502253,10,3)],30),30],
    ['two base rows',withSkills([carry(502203,1,1),carry(502213,10,2),carry(502214,1,3)],0),0],
    ['no counter-defense row',withSkills([carry(502203,1,1),carry(502223,10,2),carry(502233,1,3)],0),0],
    ['unknown carried id',withSkills([carry(502203,1,1),carry(502213,10,2),carry(500825,30,3)],0),0],
    ['carried id not an integer',withSkills([carry(502203,1,1),carry(502213,10,2),{skillId:'502233',skillLv:1,slot:3}],0),0],
    ['carry not an array',scopeSide({...carriedHero(502213,0),skills:undefined},2),0],
    ['carry empty',scopeSide({...carriedHero(502213,0),skills:[]},2),0],
    ['carry row not an object',scopeSide({...carriedHero(502213,0),skills:[null]},2),0],
  ])assert.equal(adamCounterDefenseResponderScope([raw,FAR],[lineup(side),lineup(FAR)],weapon),null,label)
  // A support unit whose shape cannot be read at all: the helper abstains on
  // every tier. A support unit whose skill list cannot be read matters only
  // where it is a responder, so the 4-star side (and the weapon 10+ side)
  // abstains while the 0-3 star side, where it is not a responder, does not.
  const four=scopeSide(carriedHero(502214,0),2),ew=scopeSide(carriedHero(502255,30),2)
  for(const [label,unit] of [['null',null],['string','x'],['array',[]],['slot absent',{...GORILLA,slot:undefined}],
    ['slot fractional',{...GORILLA,slot:6.5}]]){
    assert.equal(scopeOf(side,0,[unit]),null,label)
    assert.equal(scopeOf(four,0,[unit]),null,label+' at 4 stars')
    assert.equal(scopeOf(ew,30,[unit]),null,label+' at weapon 30')
  }
  for(const [label,unit] of [['skills absent',{...GORILLA,skills:undefined}],
    ['skills not an array',{...GORILLA,skills:{}}],['skill entry null',{...GORILLA,skills:[null]}],
    ['skill entry array',{...GORILLA,skills:[[]]}],['skill id not an integer',{...GORILLA,skills:[{id:'x'}]}]]){
    assert.equal(scopeOf(four,0,[unit]),null,label)
    assert.equal(scopeOf(four,0,[GORILLA,unit]),null,label+' after a Gorilla')
    assert.equal(scopeOf(ew,30,[unit]),null,label+' at weapon 30')
    // Not a responder at 0-3 stars: its skill list is never read.
    assert.deepEqual(scopeOf(side,0,[unit]).sides[0].responders.map(r=>r.index),[2],label+' at 0-3 stars')
    assert.deepEqual(scopeOf(side,0,[GORILLA,unit]).sides[0].responders.map(r=>r.index),[2],label+' at 0-3 stars')
  }
  // A hero responder whose skill list cannot be read is refused as well.
  for(const skills of [undefined,{},[null],[[]],[{id:'x'}]]){
    const broken=[...lineup(side).slice(0,2),{...lineup(side)[2],skills},...lineup(side).slice(3)]
    assert.equal(adamCounterDefenseResponderScope([side,FAR],[broken,lineup(FAR)],0),null,JSON.stringify(skills))
  }
  // A Gorilla without an id is still identified by its index and slot.
  assert.deepEqual(scopeOf(four,0,[{...GORILLA,id:undefined}]).sides[0].responders.map(r=>[r.unitId,r.kind]),
    [[50013,'hero'],[50014,'hero'],[50022,'hero'],[null,'gorilla']])
  for(const [label,r,c] of [
    ['raw undefined',undefined,compiled],['raw one side',[side],compiled],['raw three sides',[side,side,side],compiled],
    ['raw side not an array',[side,{}],compiled],['compiled undefined',roster,undefined],
    ['compiled one side',roster,[compiled[0]]],['compiled side not an array',roster,[compiled[0],{}]],
    ['four raw heroes',[side.slice(1),FAR],compiled],
    ['six raw heroes',[[...side,hero(50013)],FAR],compiled],
    ['short compiled side',roster,[compiled[0].slice(1),compiled[1]]],
    ['id mismatch',[side.map((h,k)=>k===0?{...h,id:50008}:h),FAR],compiled],
    ['compiled id mismatch',roster,compiled.map(t=>t.map((u,k)=>k===1?{...u,id:50008}:u))],
    ['slot mismatch',roster,compiled.map(t=>t.map((u,k)=>k===3?{...u,slot:5}:u))],
    ['gorilla',roster,compiled.map(t=>t.map((u,k)=>k===0?{...u,gorilla:true}:u))],
    ['untargetable',roster,compiled.map(t=>t.map((u,k)=>k===1?{...u,target:false}:u))],
    ['unit null',roster,compiled.map(t=>t.map((u,k)=>k===2?null:u))],
    ['raw hero null',[side.map((h,k)=>k===0?null:h),FAR],compiled],
  ])assert.equal(adamCounterDefenseResponderScope(r,c,0),null,label)
  // The scope helper is a pure function of its arguments: the roster is unchanged.
  const before=structuredClone(roster)
  adamCounterDefenseResponderScope(roster,compiled,0)
  assert.deepEqual(roster,before)
})

test('the stock compiler still never schedules a carried base row, and the projection is a pure function',()=>{
  for(const id of TIERS){
    const h=tierHero(rowOf(id),SPEC[id][2])
    const team=lineup(sideHeroes(h))
    assert.equal(team[2].skills.some(s=>s.id===id),false,String(id))
    assert.deepEqual(team[2].skills,[])
  }
  // The projection is a pure function: it returns a new unit and leaves the
  // compiled lineup it was given untouched.
  const h=tierHero(rowOf(502214),20),raw=sideHeroes(h),before=structuredClone(lineup(raw))
  const out=project(h,2,raw)
  assert.equal(out.reason,null)
  assert.notEqual(out.unit,lineup(raw)[2])
  assert.deepEqual(lineup(raw),before)
})
