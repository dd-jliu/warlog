// Marshall base Rapid Start 500820-500824: dedicated checks of the V4.1-only
// table projection (2026-12-29 fixed-formula ruling). Stage A amount helpers and
// receipts, Stage A2 same-family donor template, the first description parameter
// that must never be scheduled, guards with named abstention reasons, the 76050
// collider safety gate, V4 / buffs-off abstention, donor and source drift,
// idempotency, receipt tampering, trilingual notes and the R-04 style two-arm
// engine proof of the allied damage reduction.
import test from 'node:test'
import assert from 'node:assert/strict'
import {heroSkills} from '../src/dict/heroskills.js'
import {heroes} from '../src/dict/heroes.js'
import {skillModel} from '../src/dict/skillmodel.js'
import {skillOf} from '../src/skillmodel.js'
import {builtinModel4,lineUp4,simulate4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {projectV41MarshallBaseRapidStartLowStar,isMarshallBaseRapidStartLowStarReceipt,
  marshallBaseRapidStartLowStarNotes,marshallBaseRapidStartLowStarAllyAmount,
  marshallBaseRapidStartLowStarFirstParamAmount,marshallBaseRapidStartLowStarSafe} from '../src/sim41-marshall-base-rapid-start-low-star.js'
import {marshallRapidStartRecipient} from '../src/v41-marshall-rapid-start.js'
import {v41MarshallBaseRapidStartLowStarNotes,simulationScheduleStatus} from '../src/sim41-basic-star-output.js'
import {simulationRulePresentation} from '../src/simulator-rule-notes.js'
import {TAKEN_STATE_EXPONENT} from '../src/buffmodel.js'

const HERO=50008,STAT=76050,DONOR=500825
const rowOf=id=>heroSkills[HERO].skills.find(s=>s.id===id)
// star, raw rank floor, skill-level cap, ob code, dp[0] base, dp[1] base.
const SPEC={500820:[0,1,1,807,0.09,0.04],500821:[1,6,1,810,0.12,0.05],500822:[2,11,5,812,0.15,0.06],
  500823:[3,16,10,814,0.18,0.07],500824:[4,21,20,816,0.21,0.08]}
const TIERS=Object.keys(SPEC).map(Number).map(rowOf)
const hero=(id,skills=[],fields={})=>({id,unitType:1,hp:1_000_000_000,soldiers:100,gear:[],level:150,
  star:1,weapon:0,effects:[{effectId:50015,value:10000}],skills,...fields})
const carry=(skillId,skillLv,slot=1)=>({skillId,skillLv,slot})
const roster=h=>({heroes:[hero(50009),hero(50022),h,hero(50021),hero(50006)]})
const foe={heroes:[50010,50016,50017,50014,50012].map(id=>hero(id))}
const model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,seed:19,cap:40}
const runPair=(pair,opts={},m=model)=>simulate4WithEngine(pair[0],pair[1],m,1,{engineVersion:'v4.1',trace:true,...opts})
const run=(side,opts={},m=model)=>runPair([side,foe],opts,m)
const unitOf=h=>lineUp4({heroes:[hero(50009),hero(50022),h,hero(50021),hero(50006)]})[2]
const project=(h,unit=unitOf(h))=>projectV41MarshallBaseRapidStartLowStar(h,unit,2)
const casts=(res,id)=>res.trace.filter(e=>e.heroId===HERO&&e.skillId===id)
const receipts=res=>res.engineExperiment?.applied?.filter(isMarshallBaseRapidStartLowStarReceipt)??[]
// The family carries the four core rows in slots 1-4; Rapid Start is slot 2.
const tierHero=(row,lv=row.ml,fields={})=>hero(HERO,[carry(500830,1,1),carry(row.id,lv,2)],
  {star:row.nr,...fields})

test('the declared compact rows match the pinned source; bf is the row own id and the donor is a marker entry',()=>{
  for(const row of TIERS){
    const [star,nr,cap,ob,firstBase,allyBase]=SPEC[row.id]
    assert.deepEqual([row.g,row.s??0,row.nr,row.ml,row.at,row.iv,row.dr,row.pr,row.bf,row.oc,row.ob],
      [500820,star,nr,cap,2,90000,1,1,String(row.id),'1',ob],String(row.id))
    assert.deepEqual(row.dp,[[firstBase,0.002],[allyBase,0.001]],String(row.id))
    for(const k of ['cd','na','tt','tp','tg','pv','dt','rg','pc','pn','tc','pp','bc','bp','ap','apt','cc','ci','op','fc','ty'])
      assert.equal(row[k],undefined,row.id+' '+k)
    assert.equal(skillOf(row.id),null,String(row.id)+' has no fitted lower row')
  }
  // Unlike the Scarlett family, this family's compact bf is the row's own id,
  // so the marker id taken from the carried row and the bf entry agree.
  assert.equal(new Set(TIERS.map(r=>r.bf)).size,TIERS.length)
  for(const row of TIERS)assert.equal(row.bf,String(row.id),String(row.id))
  const top=rowOf(DONOR)
  assert.deepEqual([top.g,top.s,top.ml,top.nr,top.iv,top.ob,top.bf],[500820,5,30,26,90000,818,'500825'])
  assert.deepEqual(top.dp,[[0.24,0.002],[0.09,0.001]])
  // The fitted top is a marker entry: no damage model at all.
  const fit=skillOf(DONOR)
  assert.deepEqual(fit.heroes,[HERO]);assert.equal(fit.casts,53);assert.equal(fit.casters,53)
  assert.equal(fit.castsWithDamage,0);assert.equal(fit.intervalMs,null);assert.equal(fit.firstCastMs,264)
  assert.equal(fit.burst,1);assert.equal(fit.hits,0);assert.equal(fit.targetRule,null)
  assert.equal(fit.damageOverAttack.median,null);assert.equal(fit.buffState.taken,null)
  assert.deepEqual(Object.keys(fit.buffs),['500825'])
  assert.deepEqual(fit.buffs['500825'].allySlots,{1:7,2:33,3:1,4:8,5:4})
  assert.deepEqual(fit.buffs['500825'].effects,{76050:{n:53,value:0.126}})
  assert.deepEqual(fit.buffs['500825'].on,{self:0,ally:53,enemy:0,other:0})
  assert.equal(fit.buffs['500825'].durationMs,100000263)
  // The table formula does NOT reproduce the fitted top amount: this is the
  // disclosed assumption, not a derived equality.
  assert.notEqual(0.09+0.001*30,0.126)
  assert.notEqual(0.24+0.002*30,0.126)
  assert.equal(heroes[HERO].army,1)
})

test('the fixed formulas are exact per star and level, and never invent a top or out-of-band value',()=>{
  for(const row of TIERS){
    const [star,nr,cap,ob,firstBase,allyBase]=SPEC[row.id]
    assert.equal(marshallBaseRapidStartLowStarFirstParamAmount(row.id,1),firstBase+0.002)
    assert.equal(marshallBaseRapidStartLowStarFirstParamAmount(row.id,cap),firstBase+0.002*cap)
    assert.equal(marshallBaseRapidStartLowStarAllyAmount(row.id,1),allyBase+0.001)
    assert.equal(marshallBaseRapidStartLowStarAllyAmount(row.id,cap),allyBase+0.001*cap)
    // The first parameter and the marker amount are different branches.
    assert.notEqual(marshallBaseRapidStartLowStarFirstParamAmount(row.id,1),
      marshallBaseRapidStartLowStarAllyAmount(row.id,1))
    for(const bad of [0,cap+1,-1,1.5,'1',undefined,NaN]){
      assert.equal(marshallBaseRapidStartLowStarFirstParamAmount(row.id,bad),null,row.id+' first '+String(bad))
      assert.equal(marshallBaseRapidStartLowStarAllyAmount(row.id,bad),null,row.id+' ally '+String(bad))
    }
  }
  // The five-star row belongs to the report-gated top correction, not here.
  for(const fn of [marshallBaseRapidStartLowStarFirstParamAmount,marshallBaseRapidStartLowStarAllyAmount])
    for(const id of [DONOR,500826,500810,500800,undefined,NaN,7])assert.equal(fn(id,1),null,String(id))
})

test('each tier schedules one ally-only marker at the fitted donor offset with the dp[1] amount',()=>{
  for(const row of TIERS){
    const [star,nr,cap,ob,firstBase,allyBase]=SPEC[row.id]
    for(const lv of new Set([1,cap])){
      const ally=allyBase+0.001*lv,first=firstBase+0.002*lv
      const h=tierHero(row,lv),u=unitOf(h),out=project(h,u)
      assert.equal(out.reason,null,row.id+' Lv'+lv)
      assert.equal(out.unit.skills.length,u.skills.length+1,'one appended row')
      const ps=out.unit.skills.at(-1)
      assert.deepEqual([ps.id,ps.at,ps.every,ps.ratio,ps.enemyCount,ps.shield,ps.gorilla,ps.rule],
        [row.id,264,Infinity,0,0,null,0,null])
      assert.deepEqual(ps.slots,{});assert.deepEqual(ps.state,{dealt:1,taken:1,staticDealt:1,countered:0})
      assert.deepEqual(ps.buffs,[{id:row.id,every:100000263,count:1,onEnemy:false,
        slots:new Map([[1,7],[2,33],[3,1],[4,8],[5,4]]),selfWeight:0,effects:new Map([[STAT,ally]])}])
      // The marker amount is the dp[1] value, never the dp[0] value.
      assert.notEqual(ps.buffs[0].effects.get(STAT),first)
      const rc=out.receipt
      assert.equal(isMarshallBaseRapidStartLowStarReceipt({...rc,side:0}),true)
      assert.deepEqual([rc.kind,rc.basis,rc.skillId,rc.star,rc.skillLv,rc.weapon,rc.effectId,rc.markerId,
        rc.compactBf,rc.buffStat,rc.allyAmount,rc.firstParamAmount,rc.firstParamScheduled,rc.obCode,
        rc.donorSkillId,rc.donorAmount,rc.donorLevel,rc.firstMs,rc.repeats,rc.durationMs,rc.recipientCount,
        rc.selfWeight,rc.allySlotWeights,rc.compactIvMs,rc.parentScheduled,rc.evidence,rc.reportVerified,
        rc.sourceVersion],
        ['marshall-base-rapid-start-low-star-tactic','table-projected-marshall-rapid-start',row.id,star,lv,0,
          row.id*10,row.id,row.id,STAT,ally,first,false,ob,DONOR,0.126,30,264,false,100000263,1,0,
          '1:7,2:33,3:1,4:8,5:4',90000,true,'skill-table-estimate',false,'1.0.328'])
      for(const side of [0,1]){
        const pair=side===0?[roster(h),foe]:[foe,roster(h)]
        const res=runPair(pair),events=casts(res,row.id)
        // Once at 264 ms, never repeated on the compact 90000 ms interval.
        assert.deepEqual(events.map(e=>e.t),[264],row.id+' Lv'+lv+' side '+side)
        assert.deepEqual(events.map(e=>e.hits),[[]],'a damage-reduction marker deals no damage')
        assert.equal(receipts(res).length,1)
        assert.deepEqual([receipts(res)[0].side,receipts(res)[0].slot,receipts(res)[0].allyAmount],
          [side,3,ally])
      }
      const status=simulationScheduleStatus([roster(h),foe],run(roster(h)).engineExperiment)[0][2]
      assert.ok(status.scheduled&&!status.omitted.includes(row.id),row.id+' counts as scheduled')
    }
  }
})

test('the first description parameter is disclosed but never scheduled, and no static write is invented',()=>{
  const row=TIERS[4],h=tierHero(row,20),u=unitOf(h)
  const out=project(h,u)
  assert.equal(out.reason,null)
  const ps=out.unit.skills.at(-1)
  assert.equal(ps.buffs.length,1)
  assert.equal(ps.buffs[0].count,1)
  assert.equal(ps.buffs[0].selfWeight,0)
  // The projected row writes stat 76050 once, at the dp[1] amount; the dp[0]
  // amount never appears in a scheduled effect.
  const written=[...ps.buffs[0].effects]
  assert.deepEqual(written.map(([k])=>k),[STAT])
  assert.equal(written[0][1],marshallBaseRapidStartLowStarAllyAmount(row.id,20))
  assert.notEqual(written[0][1],marshallBaseRapidStartLowStarFirstParamAmount(row.id,20))
  // Nothing else on the unit changes: opening totals, the existing rows and the
  // raw hero dictionary are all left as supplied (no mutation, no static write).
  assert.equal(out.unit.def,u.def)
  assert.equal(out.unit.effects,u.effects)
  assert.deepEqual(out.unit.skills.slice(0,-1),u.skills)
  assert.equal(h.skills.length,2)
  assert.equal(out.receipt.firstParamScheduled,false)
  assert.ok(out.receipt.firstParamAmount>out.receipt.allyAmount)
  // The out-of-battle property code is carried on the receipt and never written.
  assert.equal(out.receipt.obCode,816)
})

test('actor, weapon, carry, parent, rank, level, compiled-row and donor guards abstain with their reasons',()=>{
  const row=TIERS[2],h=tierHero(row),u=unitOf(h)
  const P='unverified-marshall-base-rapid-start-low-star-',CARRY=P+'carry'
  const cases=[
    // Group 500820 is base-retained, so no weapon level is rejected for being
    // positive; only an unknown, negative or out-of-range value abstains.
    ['weapon -1',{...h,weapon:-1},u,P+'weapon'],
    ['weapon 31',{...h,weapon:31},u,P+'weapon'],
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
    ['skill level above cap',{...h,skills:[carry(500830,1,1),carry(row.id,row.ml+1,2)]},u,P+'skill-level'],
    ['zero skill level',{...h,skills:[carry(row.id,0,2)]},u,CARRY],
    ['rank below band',{...h,star:row.nr-1},u,P+'rank'],
    ['rank above band',{...h,star:row.nr+5},u,P+'rank'],
    ['rank missing',(()=>{const {star,...rest}=h;return rest})(),u,P+'rank'],
    ['unknown carry',{...h,skills:[carry(row.id,row.ml,2),carry(999999,1,1)]},u,CARRY],
    ['duplicate slot',{...h,skills:[carry(row.id,row.ml,2),carry(500830,1,2)]},u,CARRY],
    ['duplicate skill',{...h,skills:[carry(row.id,row.ml,2),carry(row.id,row.ml,1)]},u,CARRY],
    ['parent in slot 1',{...h,skills:[carry(row.id,row.ml,1)]},u,CARRY],
    ['no parent',{...h,skills:[carry(500830,1,1)]},u,'missing-or-competing-marshall-base-rapid-start-low-star-parent'],
    ['two parents in the family',{...h,skills:[carry(row.id,row.ml,2),carry(500820,1,4)]},u,
      'missing-or-competing-marshall-base-rapid-start-low-star-parent'],
    ['top row only',{...h,skills:[carry(DONOR,30,2)],star:26},u,'missing-or-competing-marshall-base-rapid-start-low-star-parent'],
    ['already projected',h,{...u,skills:[{id:row.id}]},'marshall-base-rapid-start-low-star-parent-already-scheduled'],
    ['top compiled',h,{...u,skills:[{id:DONOR}]},'marshall-base-rapid-start-low-star-parent-already-scheduled'],
  ]
  for(const [name,raw,unit,reason] of cases){
    const out=projectV41MarshallBaseRapidStartLowStar(raw,unit,2)
    assert.equal(out.receipt,null,name);assert.equal(out.unit,unit,name);assert.equal(out.reason,reason,name)
  }
  // The base-retained weapon rule: every real weapon level admits the row.
  for(const weapon of [0,1,9,10,20,30]){
    const out=project(tierHero(row,row.ml,{weapon}))
    assert.equal(out.reason,null,'weapon '+weapon)
    assert.equal(out.receipt.weapon,weapon,'weapon '+weapon)
  }
  // A compiled row of another Marshall group is not this family.
  assert.equal(project(h,{...u,skills:[{id:500812}]}).reason,null)
  // Idempotent: re-projecting the projected unit abstains and returns it as-is.
  const first=project(h),again=projectV41MarshallBaseRapidStartLowStar(h,first.unit,2)
  assert.equal(again.receipt,null);assert.equal(again.reason,'marshall-base-rapid-start-low-star-parent-already-scheduled')
  assert.equal(again.unit,first.unit)
})

test('the 76050 collider gate and the single-carrier gate fail closed',()=>{
  const row=TIERS[2],h=tierHero(row),u=unitOf(h)
  // teams is an array of sides, each side an array of compiled units.
  const clean=[[{skills:[{buffs:[]}]}],[{skills:[{buffs:[{effects:new Map([[75151,0.1]])}]}]}]]
  assert.equal(marshallBaseRapidStartLowStarSafe(clean),true)
  // A second compiled 76050 writer anywhere on either side vetoes the projection.
  const writer=[{skills:[{buffs:[{effects:new Map([[STAT,0.1]])}]}]}]
  assert.equal(marshallBaseRapidStartLowStarSafe([clean[0],writer]),false)
  assert.equal(marshallBaseRapidStartLowStarSafe([clean[1],writer]),false)
  assert.equal(marshallBaseRapidStartLowStarSafe([[{skills:[{buffs:[{effects:new Map()}]}]}],writer]),false)
  // A malformed compiled row is not a licence to project.
  assert.equal(marshallBaseRapidStartLowStarSafe([[{skills:[{buffs:undefined}]}]]),false)
  assert.equal(marshallBaseRapidStartLowStarSafe([[{skills:[{buffs:[{}]}]}]]),false)
  assert.equal(marshallBaseRapidStartLowStarSafe([]),false)
  assert.equal(marshallBaseRapidStartLowStarSafe(undefined),false)
  // More than one actor carrying a 500820-group row vetoes the projection: two
  // concurrent 76050 writers do not multiply, the last-iterated one wins.
  const second=hero(HERO,[carry(500830,1,1),carry(500821,1,2)],{star:6})
  assert.equal(marshallBaseRapidStartLowStarSafe(clean,[h]),true)
  assert.equal(marshallBaseRapidStartLowStarSafe(clean,[h,second]),false)
  assert.equal(marshallBaseRapidStartLowStarSafe(clean,[h,hero(50009)]),true)
  // End to end: an ally whose compiled row writes 76050 keeps this projection
  // inert, so the second writer is never overwritten or doubled.
  const withAdam=roster(h)
  withAdam.heroes[1]={...withAdam.heroes[1],star:26,skills:[carry(502255,30,1)]}
  const res=runPair([withAdam,foe])
  assert.equal(receipts(res).length,0,'a second 76050 writer vetoes the projection')
  assert.deepEqual(casts(res,row.id),[],'no marker cast is scheduled')
  // Without that writer the same lineup projects.
  const plain=runPair([roster(h),foe])
  assert.equal(receipts(plain).length,1)
  assert.deepEqual(casts(plain,row.id).map(e=>e.t),[264])
})

// The narrowed gate (R-5). The engine merges the buffs ONE UNIT carries into one
// map keyed by effect id (src/sim41-core.js:221-236), so a compiled 76050 writer
// only collides with the projected grant when both can land on the same unit.
// The projected grant is an own-side buff with the donor weights 1:7,2:33,3:1,
// 4:8,5:4 and self weight 0, so its candidate recipients are every unit of the
// caster's side at an index 0..4 that the engine's pool can reach.
const mkBuff=(entries,extra={})=>({effects:new Map(entries),onEnemy:false,slots:new Map(),selfWeight:0,...extra})
const mkUnit=(...buffs)=>({skills:[{buffs}]})
const side=(n,at=null,buff=null)=>Array.from({length:n},(_,i)=>i===at?mkUnit(buff):mkUnit())
const CARRIER=tierHero(TIERS[2])
const OTHER=hero(50009)
const rawFlat=[CARRIER,OTHER],rawSides=[[CARRIER],[OTHER]]

test('a fully shaped 76050 writer that can reach a projected candidate recipient still abstains',()=>{
  // Self-only writer standing on a candidate index of the caster's own side.
  assert.equal(marshallBaseRapidStartLowStarSafe(
    [side(5,2,mkBuff([[STAT,0.1]],{selfWeight:1})),side(5)],rawFlat,rawSides),false)
  // Ally writer on the caster's own side whose slots cover a candidate index.
  assert.equal(marshallBaseRapidStartLowStarSafe(
    [side(5,2,mkBuff([[STAT,0.1]],{slots:new Map([[1,5]])})),side(5)],rawFlat,rawSides),false)
  // Enemy-side writer on the far side whose own-side slots cannot reach the
  // caster's side at all.
  assert.equal(marshallBaseRapidStartLowStarSafe(
    [side(5),side(5,2,mkBuff([[STAT,0.1]],{selfWeight:1}))],rawFlat,rawSides),true)
  // The same far-side writer with an enemy-targeting buff does reach the caster's
  // side, and its slot 3 lands on a candidate index.
  assert.equal(marshallBaseRapidStartLowStarSafe(
    [side(5),side(5,2,mkBuff([[STAT,0.1]],{onEnemy:true,slots:new Map([[3,5]])}))],rawFlat,rawSides),false)
  // A writer that carries a second effect as well is still one 76050 writer.
  assert.equal(marshallBaseRapidStartLowStarSafe(
    [side(5,0,mkBuff([[STAT,0.1],[75151,0.2]],{selfWeight:3})),side(5)],rawFlat,rawSides),false)
  // A buff that does not write 76050 is not a writer, whatever it targets.
  assert.equal(marshallBaseRapidStartLowStarSafe(
    [side(5,2,mkBuff([[75151,0.1]],{selfWeight:1})),side(5)],rawFlat,rawSides),true)
})

test('a fully shaped 76050 writer that cannot reach any projected candidate recipient lets the projection apply',()=>{
  // Same side, but the only unit it can reach sits outside the donor slot
  // weights: index 6 is beyond slot 5, so no projected grant can land there.
  assert.equal(marshallBaseRapidStartLowStarSafe(
    [side(7,6,mkBuff([[STAT,0.1]],{selfWeight:1})),side(5)],rawFlat,rawSides),true)
  // The same writer with an ally slot weight that only covers index 6.
  assert.equal(marshallBaseRapidStartLowStarSafe(
    [side(7,6,mkBuff([[STAT,0.1]],{slots:new Map([[7,9]])})) ,side(5)],rawFlat,rawSides),true)
  // The far side of the battle is a different unit map: nothing it writes own-side
  // can ever land on the caster's side.
  assert.equal(marshallBaseRapidStartLowStarSafe(
    [side(5),side(5,0,mkBuff([[STAT,0.1]],{slots:new Map([[1,5],[2,5],[3,5],[4,5],[5,5]])}))],rawFlat,rawSides),true)
  // A writer on a side with no carrier at all is not on the caster's side either.
  assert.equal(marshallBaseRapidStartLowStarSafe(
    [side(5),side(5,4,mkBuff([[STAT,0.1]],{selfWeight:1}))],rawFlat,rawSides),true)
})

test('an unreadable writer targeting shape, an unknown caster side or a second carrier still abstains',()=>{
  const withWriter=extra=>[side(5,2,mkBuff([[STAT,0.1]],extra)),side(5)]
  // Unknown shape must never mean allow, even on a unit that is not a candidate.
  for(const bad of [{slots:undefined},{slots:{1:5}},{slots:new Map([[1,'5']])},
    {slots:new Map([[1,-5]])},{onEnemy:'no'},{onEnemy:undefined},{selfWeight:NaN},{selfWeight:'1'}]){
    assert.equal(marshallBaseRapidStartLowStarSafe(
      [side(7,6,mkBuff([[STAT,0.1]],{selfWeight:1,...bad})),side(5)],rawFlat,rawSides),false,JSON.stringify(bad))
    assert.equal(marshallBaseRapidStartLowStarSafe(withWriter(bad),rawFlat,rawSides),false,JSON.stringify(bad))
  }
  // Without the per-side raw heroes the caster side is unknown: whole-battle rule.
  assert.equal(marshallBaseRapidStartLowStarSafe([side(5),side(5,2,mkBuff([[STAT,0.1]],{selfWeight:1}))],rawFlat),false)
  assert.equal(marshallBaseRapidStartLowStarSafe([side(5),side(5,2,mkBuff([[STAT,0.1]],{selfWeight:1}))],rawFlat,undefined),false)
  // A per-side list that does not agree with the flat list is not trusted.
  assert.equal(marshallBaseRapidStartLowStarSafe([side(5),side(5,2,mkBuff([[STAT,0.1]],{selfWeight:1}))],
    rawFlat,[[OTHER],[CARRIER]]),false)
  assert.equal(marshallBaseRapidStartLowStarSafe([side(5),side(5,2,mkBuff([[STAT,0.1]],{selfWeight:1}))],
    rawFlat,[[CARRIER]]),false)
  // A second 500820-group carrier anywhere still abstains, narrowed or not.
  const second=hero(HERO,[carry(500830,1,1),carry(500821,1,2)],{star:6})
  assert.equal(marshallBaseRapidStartLowStarSafe([side(5),side(5,2,mkBuff([[STAT,0.1]],{selfWeight:1}))],
    [CARRIER,second],[[CARRIER],[second]]),false)
  // No carrier at all keeps the whole-battle rule: nothing is narrowed by guess.
  assert.equal(marshallBaseRapidStartLowStarSafe([side(5),side(5,2,mkBuff([[STAT,0.1]],{selfWeight:1}))],
    [OTHER],[[OTHER],[]]),false)
})

test('the narrowed verdict does not depend on unit order, skill order or which side is scanned first',()=>{
  const writer=mkBuff([[STAT,0.1]],{selfWeight:1})
  // Same-side candidate writer: abstains wherever it stands in the side array.
  for(const at of [0,1,2,3,4])
    assert.equal(marshallBaseRapidStartLowStarSafe([side(5,at,writer),side(5)],rawFlat,rawSides),false,'own side '+at)
  // Far-side writer: allows wherever it stands.
  for(const at of [0,1,2,3,4])
    assert.equal(marshallBaseRapidStartLowStarSafe([side(5),side(5,at,writer)],rawFlat,rawSides),true,'far side '+at)
  // Non-candidate writer on a long side: allows wherever it stands.
  for(const at of [5,6])
    assert.equal(marshallBaseRapidStartLowStarSafe([side(7,at,writer),side(5)],rawFlat,rawSides),true,'beyond weights '+at)
  // Skill order inside a unit and the side order of the argument do not matter.
  const two=(first,second)=>({skills:[{buffs:[first]},{buffs:[second]}]})
  const quiet=mkBuff([[75151,0.1]],{selfWeight:1})
  const a=[side(5),side(5)],b=[side(5),side(5)]
  a[0][2]=two(writer,quiet);b[0][2]=two(quiet,writer)
  assert.equal(marshallBaseRapidStartLowStarSafe(a,rawFlat,rawSides),false)
  assert.equal(marshallBaseRapidStartLowStarSafe(b,rawFlat,rawSides),false)
  // The carrier side is read from the raw heroes, not from the order of the
  // compiled sides: swapping which side holds the carrier swaps the verdict.
  const far=[side(5),side(5,2,writer)]
  assert.equal(marshallBaseRapidStartLowStarSafe(far,rawFlat,rawSides),true)
  assert.equal(marshallBaseRapidStartLowStarSafe(far,[OTHER,CARRIER],[[OTHER],[CARRIER]]),false)
})

test('end to end, a 76050 writer on the far side no longer costs the low-star estimate',()=>{
  const row=TIERS[2],h=tierHero(row)
  // Adam's 502255 writes 76050 with own-side slots 1 and 2 and a self weight, so
  // it can only ever land on his own side. With Adam on the far side the
  // projected grant on Marshall's side has no competing writer.
  const foeAdam={heroes:[hero(50010),{...hero(50022),star:26,skills:[carry(502255,30,1)]},
    hero(50017),hero(50014),hero(50012)]}
  const res=runPair([roster(h),foeAdam])
  assert.equal(receipts(res).length,1,'the projection applies beside a far-side writer')
  assert.deepEqual(casts(res,row.id).map(e=>e.t),[264])
  // The same writer on Marshall's own side still vetoes it: slots 1 and 2 of that
  // side are candidate recipients of the projected grant.
  const ownAdam=roster(h)
  ownAdam.heroes[1]={...ownAdam.heroes[1],star:26,skills:[carry(502255,30,1)]}
  assert.equal(receipts(runPair([ownAdam,foeAdam])).length,0,'an own-side writer still vetoes')
})

test('the fitted five-star 500825 and the existing report-gated recipient path are untouched',()=>{
  const five=run(roster(hero(HERO,[carry(500830,1,1),carry(DONOR,30,2)],{star:26})))
  assert.equal(receipts(five).length,0,'the fitted top is never a table receipt')
  assert.deepEqual(casts(five,DONOR).map(e=>e.t),[264],'the fitted top keeps its own stock cast')
  // The existing recipient correction is unchanged: an unqualified input returns
  // the incumbent draw, exactly as before this module existed.
  const prior=2
  assert.equal(marshallRapidStartRecipient({incumbentIndex:prior},false),prior)
  const qualified={incumbentIndex:prior,mode:8,openingRankVerified:true,at:264,
    heroId:HERO,casterRegular:true,skillId:DONOR,markerId:DONOR,markerEffects:new Map([[STAT,0.126]]),
    onEnemy:false,count:1,originals:[1,2,3,4,5].map(index=>({regular:true,slot:index,index:index-1,
      attack:1000+index,hp:1000,rankUnchanged:true}))}
  assert.equal(marshallRapidStartRecipient(qualified,false),prior)
  assert.equal(marshallRapidStartRecipient(qualified,true),4,'the unique highest opening ATK ally')
  assert.equal(marshallRapidStartRecipient({...qualified,skillId:500824},true),prior)
})

test('V4, buffs-off and the other Marshall families are untouched',()=>{
  for(const row of TIERS){
    const h=tierHero(row)
    assert.deepEqual(casts(simulate4(roster(h),foe,model,1,{trace:true}),row.id),[],'V4 schedules nothing')
    assert.deepEqual(receipts(run(roster(h),{engineVersion:'v4'})),[],'engine v4')
    assert.deepEqual(receipts(run(roster(h),{},{...model,buffs:0})),[],'buffs off')
    assert.deepEqual(casts(run(roster(h),{},{...model,buffs:0}),row.id),[],'no cast with buffs off')
  }
  // The Command Strategy family (500810-500814) and the Triad Harmony normal
  // (500800-500804) are never projected by this module.
  for(const [id,lv,slot,star] of [[500812,5,2,13],[500802,5,1,13],[500830,1,1,1]]){
    const res=run(roster(hero(HERO,[carry(500830,1,1),carry(id,lv,slot)],{star})))
    assert.equal(receipts(res).length,0,String(id))
  }
})

test('source and donor drift fail closed, and the projection returns to normal once restored',()=>{
  const row=TIERS[3],h=tierHero(row),u=unitOf(h)
  assert.equal(project(h,u).reason,null)
  const hadFit=Object.hasOwn(skillModel,String(DONOR)),savedFit=skillModel[String(DONOR)]
  const marker=savedFit.buffs[DONOR]
  const withMarker=(patch)=>({...savedFit,buffs:{[DONOR]:{...marker,...patch}}})
  try{
    for(const [name,fit] of [['offset',{...savedFit,firstCastMs:300}],['casts',{...savedFit,casts:52}],
      ['clock',{...savedFit,intervalMs:90000}],['lifetime',withMarker({durationMs:90000})],
      ['ally slots',withMarker({allySlots:{1:7,2:33}})],['effect value',withMarker({effects:{76050:{n:53,value:0.12}}})],
      ['effect stat',withMarker({effects:{75251:{n:53,value:0.126}}})],
      ['recipient branch',withMarker({on:{...marker.on,ally:52}})]]){
      skillModel[String(DONOR)]=fit
      assert.equal(projectV41MarshallBaseRapidStartLowStar(h,u,2).reason,
        'unverified-marshall-base-rapid-start-low-star-source','donor drift: '+name)
    }
  } finally {
    if(hadFit)skillModel[String(DONOR)]=savedFit;else delete skillModel[String(DONOR)]
  }
  assert.equal(project(h,u).reason,null,'restored fit')
  // A fitted lower row appears: the row must never be projected twice.
  const had=Object.hasOwn(skillModel,String(row.id)),saved=skillModel[String(row.id)]
  try{
    skillModel[String(row.id)]={heroes:[HERO],intervalMs:null,firstCastMs:264,buffs:{}}
    assert.equal(skillOf(row.id).heroes[0],HERO)
    assert.equal(projectV41MarshallBaseRapidStartLowStar(h,u,2).reason,
      'unverified-marshall-base-rapid-start-low-star-source')
  } finally { if(had)skillModel[String(row.id)]=saved;else delete skillModel[String(row.id)] }
  assert.equal(project(h,u).reason,null,'restored dictionary')
  // Compact-row drift: a changed amount pair, ob code or marker id is no longer
  // the audited source.
  const target=rowOf(row.id),savedDp=JSON.parse(JSON.stringify(target.dp)),savedNr=target.nr
  const savedOb=target.ob,savedBf=target.bf
  try{
    target.dp[1]=[0.09,0.001]
    assert.equal(projectV41MarshallBaseRapidStartLowStar(h,u,2).reason,
      'unverified-marshall-base-rapid-start-low-star-source')
    target.dp=savedDp;target.nr=savedNr+1
    assert.equal(projectV41MarshallBaseRapidStartLowStar(h,u,2).reason,
      'unverified-marshall-base-rapid-start-low-star-source')
    target.nr=savedNr;target.ob=savedOb+1
    assert.equal(projectV41MarshallBaseRapidStartLowStar(h,u,2).reason,
      'unverified-marshall-base-rapid-start-low-star-source')
    target.ob=savedOb;target.bf='500820'
    assert.equal(projectV41MarshallBaseRapidStartLowStar(h,u,2).reason,
      'unverified-marshall-base-rapid-start-low-star-source')
  } finally { target.dp=savedDp;target.nr=savedNr;target.ob=savedOb;target.bf=savedBf }
  assert.equal(project(h,u).reason,null,'restored compact row')
})

test('receipt validation rejects tampered math; the trilingual notes disclose every open branch',()=>{
  const row=TIERS[0],rc={...project(tierHero(row,1)).receipt,side:0}
  assert.equal(isMarshallBaseRapidStartLowStarReceipt(rc),true)
  const tampered=[
    {...rc,allyAmount:0.05},{...rc,allyAmount:0.0410000001},{...rc,firstParamAmount:0.094},
    {...rc,firstParamAmount:0.09},{...rc,firstParamScheduled:true},{...rc,obCode:808},
    {...rc,effectId:500820},{...rc,markerId:500830},{...rc,compactBf:'500820'},{...rc,compactBf:500821},
    {...rc,buffStat:75251},{...rc,durationMs:90000},{...rc,firstMs:9090},
    {...rc,repeats:true},{...rc,recipientCount:2},{...rc,selfWeight:1},{...rc,allySlotWeights:'1:8'},
    {...rc,compactIvMs:10000},{...rc,weapon:-1},{...rc,weapon:31},{...rc,star:1},{...rc,skillLv:2},
    {...rc,donorAmount:0.12},{...rc,donorSkillId:500820},{...rc,donorLevel:29},{...rc,skillId:DONOR},
    {...rc,heroId:50007},{...rc,side:2},{...rc,slot:0},{...rc,parentScheduled:false},
    {...rc,evidence:'opened-exact-carry'},{...rc,reportVerified:true},{...rc,sourceVersion:'1.0.327'},
    {...rc,sourceNote:rc.sourceNote+'.'},{...rc,basis:'other'},
    {...rc,kind:'marshall-base-rapid-start-low-star-normal'},null,undefined,7,'receipt'
  ]
  for(const bad of tampered)assert.equal(isMarshallBaseRapidStartLowStarReceipt(bad),false,JSON.stringify(bad))
  for(const lang of ['en','de','zh']){
    const [note]=marshallBaseRapidStartLowStarNotes([rc,{...rc,side:3},{...rc,skillId:DONOR}],lang)
    assert.ok(note.startsWith('A '+(heroes[HERO][lang]??heroes[HERO].name)+' · '),lang)
    assert.match(note,{
      en:/Star 0 tactic \(skill Lv\.1\): grants one allied hero -4\.1% damage taken \(skill-table estimate\)\. The first description parameter 9\.2% is a static self cooldown-speed property that is never scheduled as a cast\./,
      de:/Taktik mit 0 Sternen \(Skill-Stufe 1\): gewährt einem verbündeten Helden -4,1\s?% erlittenen Schaden \(Schätzung aus der Skilltabelle\)\. Der erste Beschreibungsparameter 9,2\s?% ist eine statische Eigen-Eigenschaft der Abklingzeit und wird nie als Einsatz eingeplant\./,
      zh:/0星战技（技能等级1）：为一名友军提供 -4\.1% 受到伤害（技能表估算）。首个说明参数 9\.2% 为自身冷却速度的静态属性，不会作为施放安排。/}[lang])
    assert.match(note,{en:/Which dp pair is the marker amount is an assumption/,
      de:/Welches dp-Paar der Markerwert ist, ist eine Annahme/,
      zh:/哪一组 dp 是标记数值属于假设/}[lang])
    assert.match(note,{en:/measured 0\.126, while this formula gives 0\.12 at the five-star top and dp\[0\] would give 0\.30/,
      de:/maß 0\.126, während diese Formel am Fünf-Sterne-Top 0\.12 ergibt und dp\[0\] 0\.30 ergäbe/,
      zh:/实测 0\.126，而该公式在五星顶端给出 0\.12、dp\[0\] 则给出 0\.30/}[lang])
    assert.match(note,{en:/out-of-battle property code 807 has no engine reader and is not modeled/,
      de:/Außerhalb-des-Kampfes-Code 807 hat keinen Engine-Leser und wird nicht modelliert/,
      zh:/局外属性代码 807 在引擎中无读取方，未建模/}[lang])
    assert.match(note,{en:/not adjacency proof and not conditioned on the caster's own slot/,
      de:/kein Nachweis der Nachbarschaft und nicht auf den eigenen Platz des Wirkenden bedingt/,
      zh:/不是相邻性证明，也未以施放者自身位置为条件/}[lang])
    assert.match(note,{en:/the compact 90000 ms interval was not adopted/,
      de:/das kompakte Intervall von 90000 ms wurde nicht übernommen/,
      zh:/紧凑 90000 ms 间隔未被采用/}[lang])
    assert.match(note,{en:/This family is base-retained: no exclusive-weapon family replaces it, so the row is admitted at every weapon level 0-30\./,
      de:/Diese Familie bleibt basis-erhalten: keine Spezialwaffen-Familie ersetzt sie, daher wird die Zeile auf jeder Waffenstufe 0-30 zugelassen\./,
      zh:/本系列为 base-retained：无专武系列替换它，因此该行在专武 0–30 级均被接纳。/}[lang])
    assert.match(note,{en:/No opened report is required\./,de:/Kein geöffneter Bericht erforderlich\./,
      zh:/无需已打开战报。/}[lang])
    assert.match(note,{en:/Not report-confirmed\./,de:/Nicht durch Kampfberichte bestätigt\./,
      zh:/未经战报确认。/}[lang])
    assert.deepEqual(v41MarshallBaseRapidStartLowStarNotes([rc],lang),[note])
    const view=simulationRulePresentation({engineApplied:[rc]},lang)
    assert.deepEqual(view.sides[0],[note.slice(2)]);assert.equal(view.hasUnlisted,false)
  }
  assert.equal(marshallBaseRapidStartLowStarNotes([rc],'fr').length,1)
})

// R-04 style engine proof. The cases above prove the scheduled *shape* of the
// marker (one ally grant at 264 ms, the right amount, no damage) on a fixture
// whose foes deal nothing and whose defScale is 0. This case proves the
// *effect*: with real foe damage and a non-zero defScale, the marker lowers the
// damage its recipient takes in the engine, and changes nothing else. Every foe
// skill below draws its targets deterministically - one slot only, or a count
// that covers the whole weighted pool - so no hit depends on the random stream,
// and the one extra draw the marker cast makes at 264 ms cannot move any number
// in the fight.
const GRANT_ALLIES=[50009,50022,HERO,50021,50006]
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
// Foe hits on one slot, keyed by cast moment and casting skill. Several foe
// skills share a cast moment, and the engine draws which of the tied casts runs
// first from the random stream, so a per-index comparison would compare
// different skills across the two arms. The cast moment plus skill id is stable.
const grantHitsOn=(res,slot)=>{
  const out=new Map()
  for(const e of res.trace)if(e.side===1)for(const h of e.hits)if(h.slot===slot)out.set(e.t+'|'+e.skillId,h.damage)
  return out
}
// lv null: the Rapid Start row is not carried at all; the family then has no parent.
const grantMarshall=(row,lv)=>grantHero(HERO,lv===null
  ?[carry(500830,1,1)]
  :[carry(500830,1,1),carry(row.id,lv,2)],{star:row.nr})

test('in the engine the ally marker lowers the damage its recipient takes, and changes nothing else',()=>{
  for(const row of TIERS){
    const [star,nr,cap,ob,firstBase,allyBase]=SPEC[row.id]
    const ally=marshallBaseRapidStartLowStarAllyAmount(row.id,cap)
    const on=grantRun(grantMarshall(row,cap)),off=grantRun(grantMarshall(row,null))
    const abstain=grantRun(grantMarshall(row,cap+1))
    const label=row.id+' Lv'+cap

    // The arms differ in the projection and in nothing else: the same weapon,
    // the same seed, the same lineups, the same compiled units. Carrying the
    // Rapid Start row adds exactly one appended skill row and nothing more.
    assert.deepEqual(lineUp4(grantSide(grantMarshall(row,cap))),lineUp4(grantSide(grantMarshall(row,null))),label)
    const unit=lineUp4(grantSide(grantMarshall(row,cap)))[2]
    const projected=projectV41MarshallBaseRapidStartLowStar(grantMarshall(row,cap),unit,2)
    assert.equal(projected.reason,null,label)
    assert.equal(projected.unit.skills.length,unit.skills.length+1,label)
    assert.deepEqual(projected.unit.skills.slice(0,-1),unit.skills,label)
    // Every other V4.1 projection fires identically in both arms.
    const mine=res=>res.engineExperiment.applied.filter(isMarshallBaseRapidStartLowStarReceipt)
    assert.deepEqual(mine(on).map(r=>r.skillId),[row.id],label)
    assert.deepEqual(mine(off),[],label)
    assert.deepEqual(mine(abstain),[],label)
    assert.deepEqual(on.engineExperiment.applied.filter(r=>!isMarshallBaseRapidStartLowStarReceipt(r)),
      off.engineExperiment.applied,label+' other projections')
    assert.deepEqual(abstain.engineExperiment.applied,off.engineExperiment.applied,label+' abstain arm')
    // One marker cast, at 264 ms, dealing nothing.
    assert.deepEqual(casts(on,row.id).map(e=>e.t),[264],label)
    assert.deepEqual(casts(on,row.id).map(e=>e.hits),[[]],label)

    const tOn=grantTaken(on),tOff=grantTaken(off)
    // The grant reaches exactly one ally. The donor slot weights are not
    // conditioned on the caster's own position, so the recipient may be any of
    // the five allied slots, Marshall's own slot 3 included.
    const lowered=[1,2,3,4,5].filter(s=>tOn[s-1]<tOff[s-1])
    assert.equal(lowered.length,1,label+' exactly one slot takes less: '+JSON.stringify([tOn,tOff]))
    const recipient=lowered[0]
    // Every non-recipient is untouched, to the bit.
    for(const s of [1,2,3,4,5])if(s!==recipient)
      assert.equal(tOn[s-1],tOff[s-1],label+' slot '+s+' is not a recipient')
    // The damage really is lower, and by exactly the share the model applies to
    // a taken effect: (1 - ally amount) at the measured taken-state exponent.
    assert.ok(tOn[recipient-1]<tOff[recipient-1],label)
    const onHits=grantHitsOn(on,recipient),offHits=grantHitsOn(off,recipient)
    assert.deepEqual([...onHits.keys()].sort(),[...offHits.keys()].sort(),label+' same foe casts on the recipient')
    assert.ok(onHits.size>0,label+' the recipient is actually hit')
    const expected=Math.pow(1-ally,TAKEN_STATE_EXPONENT)
    for(const [key,damage] of onHits)
      assert.ok(Math.abs(damage/offHits.get(key)-expected)<1e-12,label+' hit '+key+' ratio '+damage/offHits.get(key))
    // Control: when the family abstains the delta disappears completely.
    assert.deepEqual(grantTaken(abstain),tOff,label+' abstention restores the control numbers')
    // The grant is the cause: a smaller carried level grants less and lowers less.
    const lower=grantTaken(grantRun(grantMarshall(row,1)))
    if(cap>1){
      assert.ok(lower[recipient-1]>tOn[recipient-1],label+' Lv1 lowers less than Lv'+cap)
      assert.ok(lower[recipient-1]<tOff[recipient-1],label+' Lv1 still lowers')
      for(const s of [1,2,3,4,5])if(s!==recipient)assert.equal(lower[s-1],tOff[s-1],label+' Lv1 slot '+s)
    } else {
      assert.deepEqual(lower,tOn,label+' Lv1 is the cap')
    }
  }
})

test('the base-retained weapon rule holds in the engine: weapon 30 still projects and lowers damage',()=>{
  const row=TIERS[3],cap=row.ml
  const withWeapon=w=>grantRun(grantHero(HERO,[carry(500830,1,1),carry(row.id,cap,2)],{star:row.nr,weapon:w}))
  const off=grantRun(grantMarshall(row,null))
  for(const weapon of [0,10,30]){
    const on=withWeapon(weapon)
    assert.equal(receipts(on).length,1,'weapon '+weapon)
    assert.equal(receipts(on)[0].weapon,weapon,'weapon '+weapon)
    assert.deepEqual(casts(on,row.id).map(e=>e.t),[264],'weapon '+weapon)
    const tOn=grantTaken(on),tOff=grantTaken(off)
    const lowered=[1,2,3,4,5].filter(s=>tOn[s-1]<tOff[s-1])
    assert.equal(lowered.length,1,'weapon '+weapon+' exactly one recipient')
    for(const s of [1,2,3,4,5])if(s!==lowered[0])
      assert.equal(tOn[s-1],tOff[s-1],'weapon '+weapon+' slot '+s)
  }
})
