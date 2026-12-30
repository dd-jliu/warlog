// Marshall base Triad Harmony 500800-500804: dedicated checks of the V4.1-only
// table projection (2026-12-29 fixed-formula ruling). Sources, formula, clock,
// compiled values, guards with named abstention reasons, V4 / buffs-off
// abstention, donor and dictionary drift, idempotency, receipt tampering and
// trilingual notes.
import test from 'node:test'
import assert from 'node:assert/strict'
import {heroSkills} from '../src/dict/heroskills.js'
import {heroes} from '../src/dict/heroes.js'
import {skillModel} from '../src/dict/skillmodel.js'
import {skillOf} from '../src/skillmodel.js'
import {skillLevels} from '../src/dict/skilllevels.js'
import {staticState} from '../src/dict/staticstate.js'
import {counterState} from '../src/dict/counterstate.js'
import {builtinModel4,lineUp4,loadoutOf,simulate4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {projectV41MarshallBaseNormalLowStar,isMarshallBaseNormalLowStarReceipt,
  marshallBaseNormalLowStarNotes,marshallBaseNormalLowStarFactor,
  hasMarshallBaseNormalFittedDamageModel} from '../src/sim41-marshall-base-normal-low-star.js'
import {v41MarshallBaseNormalLowStarNotes,simulationScheduleStatus} from '../src/sim41-basic-star-output.js'
import {simulationRulePresentation} from '../src/simulator-rule-notes.js'

const HERO=50008,DONOR=500845,FIVE=500805,FIVE_DR=3.7,FIVE_RATIO=1.1726,CLOCK_MS=1250
const rowOf=id=>heroSkills[HERO].skills.find(s=>s.id===id)
const TIERS=[500800,500801,500802,500803,500804].map(id=>rowOf(id))
const hero=(skills=[],fields={})=>({id:HERO,unitType:1,hp:100_000_000,soldiers:100,gear:[],level:150,
  star:1,weapon:0,effects:[{effectId:50015,value:10000}],skills,...fields})
const carry=(skillId,skillLv,slot=1)=>({skillId,skillLv,slot})
const foe={heroes:[{id:50010,unitType:1,hp:100_000_000,soldiers:100,gear:[],level:150,star:26,weapon:0,
  effects:[{effectId:50015,value:10000}],skills:[carry(501005,30,1),carry(501015,30,2)]}]}
const model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,seed:1397,cap:40}
const run=(h,opts={},m=model)=>simulate4WithEngine({heroes:[h]},foe,m,1,{engineVersion:'v4.1',trace:true,...opts})
const unitOf=h=>lineUp4({heroes:[h]})[0]
const project=(h,unit=unitOf(h))=>projectV41MarshallBaseNormalLowStar(h,unit,0)
const casts=(res,id)=>res.trace.filter(e=>e.heroId===HERO&&e.skillId===id)
const receipts=res=>res.engineExperiment?.applied?.filter(isMarshallBaseNormalLowStarReceipt)??[]
const tierHero=(row,fields={})=>hero([carry(row.id,row.ml)],{star:row.nr,...fields})
const near=(a,b)=>Math.abs(a-b)<=Math.max(1,Math.abs(b))*1e-10

test('the declared dictionary rows match the pinned source for 500800-500805; 500845 is the fitted EW donor',()=>{
  for(const row of TIERS){
    assert.equal(row.g,500800);assert.equal(row.at,1);assert.equal(row.iv,CLOCK_MS);assert.equal(row.cd,CLOCK_MS)
    assert.equal(row.na,1);assert.equal(row.rg,40);assert.equal(row.pr,1);assert.equal(row.dt,2);assert.equal(row.oc,'1')
    for(const k of ['dp','bf','pp','bc','tt','pv','ob','pc','pn','tc','ap','apt','cc','ci','op','fc','tg','tp','bp'])
      assert.equal(row[k],undefined,row.id+' '+k)
    assert.equal(skillOf(row.id),null,String(row.id))
    assert.equal(hasMarshallBaseNormalFittedDamageModel(row.id),false,String(row.id))
    assert.equal(skillLevels[row.id],undefined,String(row.id)+' has no level entry')
  }
  assert.deepEqual(TIERS.map(r=>[r.s??0,r.ml,r.nr,r.dr]),[[0,1,1,1],[1,1,6,1.3],[2,5,11,1.7],[3,10,16,2.2],[4,20,21,2.85]])
  const top=rowOf(FIVE)
  assert.deepEqual([top.g,top.s,top.ml,top.nr,top.dr,top.iv,top.cd,top.dt],[500800,5,30,26,3.7,CLOCK_MS,CLOCK_MS,2])
  assert.equal(skillOf(FIVE),null);assert.equal(hasMarshallBaseNormalFittedDamageModel(FIVE),false)
  assert.equal(skillLevels[FIVE],undefined)
  // The EW replacement family: 500840 owns the donor, and the donor row's own
  // compact fields (dt 1, a dp pair) are NOT the base rows' fields.
  assert.equal(rowOf(500840).g,500840);assert.equal(rowOf(DONOR).g,500840)
  assert.equal(rowOf(DONOR).dt,1);assert.deepEqual(rowOf(DONOR).dp,[[1.9277,0.0629]])
  assert.equal(skillLevels[DONOR],undefined,'the donor ratio is level-invariant by source')
  const donor=skillOf(DONOR)
  assert.deepEqual(donor.heroes,[HERO]);assert.equal(donor.intervalMs,CLOCK_MS);assert.equal(donor.firstCastMs,CLOCK_MS)
  assert.equal(donor.burst,1);assert.equal(donor.castsWithDamage,927)
  assert.equal(donor.damageOverAttack.median,FIVE_RATIO);assert.equal(donor.damageOverAttack.n,679)
  assert.deepEqual(donor.targetRule,{name:'own slot',accuracy:0.825,n:1017})
  assert.deepEqual(donor.buffs,{})
  assert.deepEqual(donor.enemySlots,{1:103,2:164,3:194,4:213,5:343,gorilla:27})
  assert.equal(marshallBaseNormalLowStarFactor(FIVE),null)
  assert.equal(marshallBaseNormalLowStarFactor(DONOR),null)
  assert.equal(marshallBaseNormalLowStarFactor(500840),null)
  assert.equal(marshallBaseNormalLowStarFactor(undefined),null)
  for(const row of TIERS)assert.equal(marshallBaseNormalLowStarFactor(row.id),row.dr/FIVE_DR)
  // Marshall is a tank hero, so the actor guard reads army 'tank'.
  assert.equal(heroes[HERO].army,1)
})

test('each tier copies the donor template, scales the ratio by declared dr and casts on the 1250 ms clock',()=>{
  const donor=loadoutOf({id:HERO,skills:[{skillId:DONOR,skillLv:30}]})[0]
  const donorSnapshot=structuredClone({...donor,state:donor.state,slots:donor.slots})
  for(const row of TIERS){
    const h=tierHero(row),out=project(h)
    assert.equal(out.reason,null,String(row.id))
    const ps=out.unit.skills.at(-1),factor=row.dr/FIVE_DR
    assert.equal(ps.id,row.id);assert.equal(ps.at,CLOCK_MS);assert.equal(ps.every,CLOCK_MS)
    assert.equal(ps.ratio,FIVE_RATIO*factor);assert.equal(ps.enemyCount,1);assert.equal(ps.rule,null)
    assert.equal(ps.shield,null);assert.deepEqual(ps.buffs,[])
    assert.deepEqual(ps.slots,donor.slots);assert.equal(ps.gorilla,donor.gorilla);assert.deepEqual(ps.state,donor.state)
    assert.notEqual(ps.slots,donor.slots);assert.notEqual(ps.state,donor.state)
    // The donor's own dt 1 / dp pair never reach the compiled row.
    assert.equal(ps.dt,undefined);assert.equal(ps.dp,undefined)
    // The donor template itself is never mutated.
    assert.deepEqual({...donor,state:donor.state,slots:donor.slots},donorSnapshot)
    const rc=out.receipt
    assert.equal(isMarshallBaseNormalLowStarReceipt({...rc,side:0}),true)
    assert.deepEqual([rc.kind,rc.skillId,rc.star,rc.skillLv,rc.weapon,rc.clockMs,rc.donorRatio,rc.donorSkillId,
      rc.parentScheduled,rc.evidence,rc.reportVerified,rc.sourceVersion],
      ['marshall-base-normal-low-star',row.id,row.s??0,row.ml,0,CLOCK_MS,FIVE_RATIO,DONOR,true,
        'skill-table-estimate',false,'1.0.328'])
    assert.equal(rc.damageRatioFactor,factor);assert.equal(rc.damageRatio,FIVE_RATIO*factor)
    // Real scheduling and real damage in the engine.
    const res=run(h),events=casts(res,row.id)
    assert.deepEqual(events.slice(0,4).map(e=>e.t),[1250,2500,3750,5000],String(row.id))
    assert.ok(events.every(e=>e.hits.length===1&&e.hits[0].damage>0),String(row.id))
    assert.equal(res.trace.some(e=>e.heroId===HERO&&e.skillId===DONOR),false)
    assert.equal(res.trace.some(e=>e.heroId===HERO&&e.skillId===FIVE),false)
    assert.equal(receipts(res).length,1)
    assert.deepEqual(receipts(res)[0].damageRatio,rc.damageRatio)
    const status=simulationScheduleStatus([{heroes:[h]},foe],res.engineExperiment)[0][0]
    assert.ok(status.scheduled&&!status.omitted.includes(row.id))
  }
  // The projected damage is the fitted donor damage scaled by the tier factor.
  const five=run(hero([carry(DONOR,30)],{weapon:30,star:26}))
  const fiveDamage=casts(five,DONOR)[0].hits[0].damage
  assert.ok(fiveDamage>0)
  for(const row of TIERS){
    const damage=casts(run(tierHero(row)),row.id)[0].hits[0].damage
    assert.ok(near(damage,fiveDamage*row.dr/FIVE_DR),row.id+' damage '+damage)
  }
})

test('actor, weapon, carry, parent, rank, level and already-compiled guards abstain with their reasons',()=>{
  const row=TIERS[2],h=tierHero(row),u=unitOf(h)
  const P='unverified-marshall-base-normal-low-star-',CARRY=P+'carry'
  const cases=[
    // EW1 replaces base 500800 with the 500840 family, so only weapon 0 admits.
    ['weapon 1 (EW1 replaces the base family)',{...h,weapon:1},u,P+'weapon'],
    ['weapon 9',{...h,weapon:9},u,P+'weapon'],
    ['weapon 30',{...h,weapon:30},u,P+'weapon'],
    ['weapon missing',(()=>{const {weapon,...rest}=h;return rest})(),u,P+'weapon'],
    ['weapon string',{...h,weapon:'0'},u,P+'weapon'],
    ['weapon null',{...h,weapon:null},u,P+'weapon'],
    ['wrong hero',{...h,id:50007},u,P+'actor'],
    ['unitType 4',{...h,unitType:4},u,P+'actor'],
    ['level 0',{...h,level:0},u,P+'actor'],
    ['level missing',(()=>{const {level,...rest}=h;return rest})(),u,P+'actor'],
    ['hp mismatch',h,{...u,hp:u.hp+1},P+'actor'],
    ['attack 0',h,{...u,attack:0},P+'actor'],
    ['gorilla unit',h,{...u,gorilla:true},P+'actor'],
    ['target false',h,{...u,target:false},P+'actor'],
    ['air army',h,{...u,army:'air'},P+'actor'],
    ['slot mismatch',h,{...u,slot:2},P+'actor'],
    ['skill level above cap',{...h,skills:[carry(row.id,row.ml+1)]},u,P+'skill-level'],
    ['rank below band',{...h,star:row.nr-1},u,P+'rank'],
    ['rank above band',{...h,star:row.nr+5},u,P+'rank'],
    ['rank missing',(()=>{const {star,...rest}=h;return rest})(),u,P+'rank'],
    ['unknown carry',{...h,skills:[carry(row.id,row.ml),carry(999999,1,2)]},u,CARRY],
    ['duplicate slot',{...h,skills:[carry(row.id,row.ml),carry(500860,1,1)]},u,CARRY],
    ['duplicate skill',{...h,skills:[carry(row.id,row.ml),carry(row.id,row.ml,2)]},u,CARRY],
    ['zero skill level',{...h,skills:[carry(row.id,0)]},u,CARRY],
    ['no parent',{...h,skills:[carry(500830,1)]},u,'missing-or-competing-marshall-base-normal-low-star-parent'],
    ['parent in slot 2',{...h,skills:[carry(row.id,row.ml,2)]},u,CARRY],
    ['EW replacement carried',{...h,skills:[carry(row.id,row.ml),carry(500842,5,2)]},u,'missing-or-competing-marshall-base-normal-low-star-parent'],
    ['second base parent',{...h,skills:[carry(row.id,row.ml),carry(500803,10,2)]},u,'missing-or-competing-marshall-base-normal-low-star-parent'],
    ['top row only',{...h,skills:[carry(FIVE,30)],star:26},u,'missing-or-competing-marshall-base-normal-low-star-parent'],
    ['already projected',h,{...u,skills:[{id:row.id}]},'marshall-base-normal-low-star-parent-already-scheduled'],
    ['donor compiled',h,{...u,skills:[{id:DONOR}]},'marshall-base-normal-low-star-parent-already-scheduled'],
    ['top compiled',h,{...u,skills:[{id:FIVE}]},'marshall-base-normal-low-star-parent-already-scheduled'],
    ['EW row compiled',h,{...u,skills:[{id:500842}]},'marshall-base-normal-low-star-parent-already-scheduled'],
    ['base row compiled',h,{...u,skills:[{id:500801}]},'marshall-base-normal-low-star-parent-already-scheduled'],
  ]
  for(const [name,raw,unit,reason] of cases){
    const out=projectV41MarshallBaseNormalLowStar(raw,unit,0)
    assert.equal(out.receipt,null,name);assert.equal(out.unit,unit,name);assert.equal(out.reason,reason,name)
  }
  // A compiled row of another Marshall group is not this family.
  assert.equal(project(h,{...u,skills:[{id:500812}]}).reason,null)
  // Idempotency: a second call on the projected unit abstains and returns it as-is.
  const first=project(h)
  const again=projectV41MarshallBaseNormalLowStar(h,first.unit,0)
  assert.equal(again.receipt,null);assert.equal(again.reason,'marshall-base-normal-low-star-parent-already-scheduled')
  assert.equal(again.unit,first.unit)
})

test('V4, buffs-off and the other Marshall families are untouched',()=>{
  for(const row of TIERS){
    const h=tierHero(row)
    assert.deepEqual(casts(simulate4({heroes:[h]},foe,model,1,{trace:true}),row.id),[])
    assert.deepEqual(receipts(run(h,{engineVersion:'v4'})),[])
    assert.deepEqual(receipts(run(h,{},{...model,buffs:0})),[])
    assert.deepEqual(casts(run(h,{},{...model,buffs:0}),row.id),[])
  }
  // The fitted EW donor still casts on its own and never produces a base receipt.
  const five=run(hero([carry(DONOR,30)],{weapon:30,star:26}))
  assert.equal(receipts(five).length,0)
  assert.ok(casts(five,DONOR).length>=1,'the fitted donor still casts')
  // The Command Strategy family (500810) and Rapid Start (500820) are never
  // projected by this module.
  for(const [id,lv,slot,star] of [[500812,5,1,13],[500822,5,1,13],[500830,1,1,1]]){
    const res=run(hero([carry(id,lv,slot)],{star}))
    assert.equal(receipts(res).length,0,String(id))
  }
})

test('donor fit drift, a fitted lower row or dictionary drift fails closed and restores cleanly',()=>{
  const h=tierHero(TIERS[2])
  assert.equal(project(h).reason,null)
  const donor=skillOf(DONOR),savedMedian=donor.damageOverAttack.median,savedSlots=donor.enemySlots
  const savedAccuracy=donor.targetRule.accuracy,savedCasts=donor.castsWithDamage
  const dictRow=rowOf(500802),savedDr=dictRow.dr,savedDt=dictRow.dt
  const had=Object.hasOwn(skillModel,'500802'),savedModel=skillModel['500802']
  const savedLevels=skillLevels[DONOR]
  try{
    donor.damageOverAttack.median=savedMedian+0.01
    assert.equal(project(h).reason,'unverified-marshall-base-normal-low-star-source')
    donor.damageOverAttack.median=savedMedian
    donor.enemySlots={...savedSlots,1:104}
    assert.equal(project(h).reason,'unverified-marshall-base-normal-low-star-source')
    donor.enemySlots=savedSlots
    donor.targetRule={...donor.targetRule,accuracy:0.91}
    assert.equal(project(h).reason,'unverified-marshall-base-normal-low-star-source')
    donor.targetRule.accuracy=savedAccuracy
    donor.castsWithDamage=savedCasts+1
    assert.equal(project(h).reason,'unverified-marshall-base-normal-low-star-source')
    donor.castsWithDamage=savedCasts
    assert.equal(project(h).reason,null)
    dictRow.dr=1.71
    assert.equal(project(h).reason,'unverified-marshall-base-normal-low-star-source')
    dictRow.dr=savedDr
    dictRow.dt=1
    assert.equal(project(h).reason,'unverified-marshall-base-normal-low-star-source')
    dictRow.dt=savedDt
    skillLevels[DONOR]=[40,0.3951,1,40]
    assert.equal(project(h).reason,'unverified-marshall-base-normal-low-star-source')
    skillLevels[DONOR]=savedLevels
    skillModel['500802']={...skillOf(DONOR),damageOverAttack:{n:10,p25:0.5,median:0.6,p75:0.7}}
    assert.equal(hasMarshallBaseNormalFittedDamageModel(500802),true)
    assert.equal(project(h).reason,'unverified-marshall-base-normal-low-star-source')
  } finally {
    donor.damageOverAttack.median=savedMedian;donor.enemySlots=savedSlots
    donor.targetRule.accuracy=savedAccuracy;donor.castsWithDamage=savedCasts
    dictRow.dr=savedDr;dictRow.dt=savedDt;skillLevels[DONOR]=savedLevels
    if(had)skillModel['500802']=savedModel;else delete skillModel['500802']
  }
  assert.equal(project(h).reason,null)
  assert.equal(receipts(run(h)).length,1)
})

test('the compiled donor buff state is pinned to exact literals: a positive refit of any of the four fields fails closed',()=>{
  const h=tierHero(TIERS[2]),u=unitOf(h)
  const DONOR_REASON='unverified-marshall-base-normal-low-star-donor'
  const compiled=()=>loadoutOf({id:HERO,skills:[{skillId:DONOR,skillLv:30}]})[0].state
  // The reviewed template: every field positive, so a positivity-only shape
  // guard would let any of these refits through.
  assert.deepEqual(compiled(),{dealt:1.2216,taken:0.5604,staticDealt:1.2969,countered:0.458})
  assert.equal(project(h,u).reason,null)
  const fit=skillOf(DONOR),savedBuffState=fit.buffState
  const savedStatic=staticState[DONOR],savedCounter=counterState[DONOR]
  const cases=[
    ['buffState.dealt',()=>{fit.buffState={...savedBuffState,dealt:1.3}},()=>{fit.buffState=savedBuffState},'dealt',1.3],
    ['buffState.taken',()=>{fit.buffState={...savedBuffState,taken:0.6}},()=>{fit.buffState=savedBuffState},'taken',0.6],
    ['staticDealt',()=>{staticState[DONOR]=[savedStatic[0],1.31]},()=>{staticState[DONOR]=savedStatic},'staticDealt',1.31],
    ['countered',()=>{counterState[DONOR]=[savedCounter[0],0.5]},()=>{counterState[DONOR]=savedCounter},'countered',0.5],
  ]
  try{
    for(const [name,apply,revert,field,value] of cases){
      apply()
      // The perturbation really reaches the compiled template, and stays positive:
      // this is exactly the seam a positivity-only guard left open.
      const state=compiled()
      assert.equal(state[field],value,name+' reaches the compiled donor state')
      assert.ok(state.dealt>0&&state.taken>0&&state.staticDealt>0&&state.countered>=0,
        name+' keeps every state field positive')
      const out=projectV41MarshallBaseNormalLowStar(h,u,0)
      assert.equal(out.receipt,null,name)
      assert.equal(out.unit,u,name)
      assert.equal(out.reason,DONOR_REASON,name)
      revert()
      assert.deepEqual(compiled(),{dealt:1.2216,taken:0.5604,staticDealt:1.2969,countered:0.458},
        name+' restored')
      assert.equal(projectV41MarshallBaseNormalLowStar(h,u,0).reason,null,name+' restored projects again')
    }
    // A buff state removed entirely also fails closed.
    fit.buffState=undefined
    assert.deepEqual(compiled(),{dealt:1,taken:1,staticDealt:1.2969,countered:0.458})
    assert.equal(projectV41MarshallBaseNormalLowStar(h,u,0).reason,DONOR_REASON,'buffState removed')
  } finally {
    fit.buffState=savedBuffState;staticState[DONOR]=savedStatic;counterState[DONOR]=savedCounter
  }
  assert.deepEqual(compiled(),{dealt:1.2216,taken:0.5604,staticDealt:1.2969,countered:0.458},'restored donor state')
  assert.equal(project(h,u).reason,null,'restored donor state projects')
  assert.equal(receipts(run(h)).length,1,'restored donor state schedules')
  // The new fit-level pins are exact too: a refit that moves the cast counts abstains.
  const savedCasts=fit.casts,savedCasters=fit.casters,savedHits=fit.hits,savedCrit=fit.critHits
  try{
    for(const [field,value] of [['casts',1064],['casters',52],['hits',926],['critHits',247]]){
      const before=fit[field];fit[field]=value
      assert.equal(projectV41MarshallBaseNormalLowStar(h,u,0).reason,
        'unverified-marshall-base-normal-low-star-source','donor fit drift: '+field)
      fit[field]=before
    }
  } finally { fit.casts=savedCasts;fit.casters=savedCasters;fit.hits=savedHits;fit.critHits=savedCrit }
  assert.equal(project(h,u).reason,null,'restored donor fit')
})

test('receipt validation rejects tampered math; the trilingual notes disclose the inherited donor limits',()=>{
  const h=tierHero(TIERS[4]),rc={...project(h).receipt,side:0}
  assert.equal(isMarshallBaseNormalLowStarReceipt(rc),true)
  const tampered=[
    {...rc,damageRatioFactor:99},{...rc,damageRatio:rc.damageRatio+1e-9},{...rc,damageRatio:0.5},
    {...rc,donorRatio:1.1727},{...rc,donorSkillId:500805},{...rc,weapon:1},{...rc,clockMs:9090},
    {...rc,star:3},{...rc,skillLv:21},{...rc,skillLv:0},{...rc,skillId:500805},{...rc,skillId:500845},
    {...rc,heroId:50007},{...rc,side:2},{...rc,slot:6},{...rc,slot:1.5},
    {...rc,parentScheduled:false},{...rc,evidence:'direct-report'},{...rc,reportVerified:true},
    {...rc,sourceVersion:'1.0.329'},{...rc,sourceNote:rc.sourceNote+' '},{...rc,kind:'marshall-low-star-normal'},
    null,undefined,42,'receipt'
  ]
  for(const bad of tampered)assert.equal(isMarshallBaseNormalLowStarReceipt(bad),false,JSON.stringify(bad))
  for(const lang of ['en','de','zh']){
    const [note]=marshallBaseNormalLowStarNotes([rc,{...rc,side:3},{...rc,skillId:FIVE}],lang)
    assert.ok(note.startsWith('A '+(heroes[HERO][lang]??heroes[HERO].name)+' · '),lang)
    assert.match(note,{en:/77\.03% of the donor damage ratio/,de:/77\.03 % des Donor-Schadensverhältnisses/,zh:/donor 伤害系数的77\.03%/}[lang])
    assert.match(note,{en:/fitted EW five-star 500845 ratio 1\.1726 scaled by declared dr \/ 3\.7 on the declared 1250 ms source clock/,
      de:/angepasste EW-5-Sterne-Verhältnis 1\.1726 von 500845, skaliert mit deklariertem dr \/ 3\.7 auf dem deklarierten Quell-Takt von 1250 ms/,
      zh:/EW 五星 500845 的拟合值 1\.1726，按声明 dr \/ 3\.7 缩放，使用声明的 1250 ms 源表时钟/}[lang])
    assert.match(note,{en:/inherited from the EW donor and was not validated for the base rows/,
      de:/stammt vom Donor und wurde für die Basiszeilen nicht validiert/,
      zh:/取自 EW donor，未针对基础行验证/}[lang])
    assert.match(note,{en:/no base native positive cohort exists/,de:/native positive Basis-Kohorte existiert nicht/,
      zh:/不存在基础原生正样本/}[lang])
    assert.match(note,{en:/The donor row declares dt 1 and a dp pair that the base rows do not carry; neither is copied\./,
      de:/Die Donor-Zeile deklariert dt 1 und ein dp-Paar, das die Basiszeilen nicht tragen; beides wird nicht übernommen\./,
      zh:/donor 行声明 dt 1 与一组 dp 参数，基础行并不携带，二者均不复制。/}[lang])
    assert.match(note,{en:/Weapon 0 only: EW1 replaces the base family with 500840\./,
      de:/Nur Waffe 0: EW1 ersetzt die Basisfamilie durch 500840\./,
      zh:/仅限专武 0 级：EW1 起基础系列被 500840 替换。/}[lang])
    assert.match(note,{en:/Fixed star-tier reference value/,
      de:/Fester Sternen-Referenzwert/,zh:/固定星级参考值/}[lang])
    assert.match(note,{en:/Not report-confirmed\./,de:/Nicht durch Kampfberichte bestätigt\./,zh:/未经战报确认。/}[lang])
    assert.deepEqual(v41MarshallBaseNormalLowStarNotes([rc],lang),[note])
    const view=simulationRulePresentation({engineApplied:[rc]},lang)
    assert.deepEqual(view.sides[0],[note.slice(2)]);assert.equal(view.hasUnlisted,false)
  }
  assert.equal(marshallBaseNormalLowStarNotes([rc],'fr').length,1)
})
