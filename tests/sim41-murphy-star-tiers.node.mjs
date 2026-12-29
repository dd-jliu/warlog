import test from 'node:test'
import assert from 'node:assert/strict'
import {make,carry,identity,scalar,speed,float} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {builtinModel4,simulate4,loadoutOf,lineUp4} from '../src/sim4.js'
import {heroSkills} from '../src/dict/heroskills.js'
import {heroes} from '../src/dict/heroes.js'
import {skillModel} from '../src/dict/skillmodel.js'
import {skillOf} from '../src/skillmodel.js'
import {skillName} from '../src/dict/skillnames.js'
import {hasMurphyFittedDamageModel,isMurphyLowStarReceipt,murphyLowStarNotes,murphyLowStarFactor,projectV41MurphyLowStar} from '../src/sim41-murphy-low-star.js'
import {simulationScheduleStatus,v41MurphyLowStarNotes} from '../src/sim41-basic-star-output.js'
import {isMurphyBaseNormalLowStarReceipt} from '../src/sim41-murphy-base-normal-low-star.js'

const HERO=50006,FIVE=500645
const ids=[50009,50022,50021,50014,50010,50016,50017,50014,50012,50008]
const model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,seed:11,cap:78}
// Tier table comes from the real dictionary rows, not from memory: declared
// dr 1/1.3/1.7/2.2/2.85 for 500640-500644 against five-star dr 3.7. Tiers
// replace, never sum; 500645 is the fitted five-star donor.
const sourceRows=heroSkills[HERO].skills
const rowOf=id=>sourceRows.find(s=>s.id===id)
const TIERS={}
for(const id of [500640,500641,500642,500643,500644,500645]){
 const r=rowOf(id)
 TIERS[r.s??0]={rank:r.nr,parent:id,lv:r.ml,ml:r.ml,dr:r.dr}
}
const FIVE_DR=rowOf(FIVE).dr,FIVE_RATIO=1.2207
const near=(a,b)=>Math.abs(a-b)<=1e-12
function fixture({side=0,star=0,level=null,rank=null,rows=null,slot=3,ew=1,heroLevel=150}={}){
 const t=TIERS[star]
 if(!t)throw new RangeError('fixture: unknown star '+star)
 const j=side*5+slot-1,lv=level??t.lv
 const list=rows??[[t.parent,lv,1]]
 const bytes=make({j,heroId:HERO,unitIds:ids,mode:8,rank:rank??t.rank,opening:identity(ew,0,0),
  hpOffset:10000000,fields:scalar(2,heroLevel),carries:list.flatMap(s=>carry(...s)),effect:speed(float(2,1000),50015)})
 const r=read(bytes,{openingWire:true}),p=r.sides.map((_,k)=>toPlayer(r,k))
 return {r,p,side,slot,ew}
}
const run=(f,opts={},m=model,n=1)=>simulate4WithEngine(...f.p,m,n,
 {engineVersion:'v4.1',trace:true,openedReports:[f.r,f.r],...opts})
const receipt=(x,side=0)=>x.engineExperiment?.applied?.find(t=>t.kind==='murphy-low-star-normal'&&t.side===side)
const relative=(actual,expected)=>assert.ok(Math.abs(actual-expected)<=Math.max(1,Math.abs(expected))*1e-10,actual+' vs '+expected)
const parentHits=(res,skillId,side=0)=>res.trace.filter(e=>e.side===side&&e.heroId===HERO&&e.skillId===skillId&&e.hits.length)

let cachedDonor
function donorFirst(){
 if(cachedDonor!==undefined)return cachedDonor
 const hit=parentHits(run(fixture({star:5})),FIVE)[0].hits[0].damage
 cachedDonor=hit
 return hit
}

test('declared dictionary rows give real tiers; 500645 is the fitted donor; 500640/500641 marker keys are not fitted models',()=>{
 assert.equal(FIVE_DR,3.7)
 assert.deepEqual(Object.keys(TIERS).map(Number).sort((a,b)=>a-b),[0,1,2,3,4,5])
 for(const [star,t] of Object.entries(TIERS)){
  const r=rowOf(t.parent)
  assert.equal(r.g,500640)
  assert.equal(r.s??0,Number(star))
  assert.equal(r.nr,t.rank)
  assert.equal(r.ml,t.ml)
  assert.equal(r.dr,t.dr)
  assert.equal(r.at,1);assert.equal(r.iv,1600);assert.equal(r.cd,1600);assert.equal(r.na,1)
  assert.equal(r.rg,40);assert.equal(r.pr,1);assert.equal(r.dt,1);assert.equal(r.oc,'1')
  assert.deepEqual(r.dp,[[2.4679,0.0814]])
 }
 assert.deepEqual([...new Set(Object.values(TIERS).map(t=>t.dr))].sort((a,b)=>a-b),[1,1.3,1.7,2.2,2.85,3.7])
 assert.equal(TIERS[4].parent,500644);assert.equal(TIERS[4].rank,21);assert.equal(TIERS[4].lv,20);assert.equal(TIERS[4].ml,20)
 assert.equal(TIERS[5].parent,FIVE);assert.equal(TIERS[5].rank,26);assert.equal(TIERS[5].lv,30);assert.equal(TIERS[5].ml,30)
 assert.equal(heroes[HERO].name,'Murphy')
 assert.equal(skillName(500642,'en'),'Cannon Fire II')
 assert.equal(skillName(500642,'de'),'Panzerbeschuss II')
 assert.equal(skillName(500642,'zh'),'坦克炮击Ⅱ型')
 const measured=skillOf(FIVE)
 assert.deepEqual(measured.heroes,[HERO])
 assert.equal(measured.intervalMs,1600)
 assert.equal(measured.damageOverAttack.n,729)
 assert.equal(measured.damageOverAttack.median,1.2207)
 assert.deepEqual(measured.targetRule,{name:'left 3 -> 1, right 2 -> 2',accuracy:0.67,n:698})
 const donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 assert.equal(donor.id,FIVE);assert.equal(donor.ratio,FIVE_RATIO)
 assert.equal(donor.at,1600);assert.equal(donor.every,1600);assert.equal(donor.enemyCount,1)
 assert.equal(donor.rule,null)
 assert.equal(donor.shield,null);assert.deepEqual(donor.buffs,[])
 assert.deepEqual(donor.slots,{1:383,2:236,3:39,4:31,5:9});assert.equal(donor.gorilla,294)
 assert.deepEqual(donor.state,{dealt:1.1569,taken:0.4085,staticDealt:1.281,countered:0.3032})
 assert.equal(murphyLowStarFactor(FIVE),null)
 assert.equal(murphyLowStarFactor(500600),null)
 assert.equal(murphyLowStarFactor(500660),null)
 assert.equal(murphyLowStarFactor(undefined),null)
 for(const [star,t] of Object.entries(TIERS)){
  if(Number(star)===5)continue
  assert.ok(near(murphyLowStarFactor(t.parent),t.dr/FIVE_DR),star)
 }
 // Pseudo/marker entries are judged by damageOverAttack, not by key presence.
 assert.equal(skillModel['500640'],undefined)
 assert.equal(skillOf(500640),null)
 for(const id of [500640,500641,500642,500643,500644])assert.equal(hasMurphyFittedDamageModel(id),false,String(id))
 assert.equal(hasMurphyFittedDamageModel(FIVE),true)
 const marker640=skillOf(500660).buffs?.['500640']
 assert.ok(marker640)
 assert.equal(Object.hasOwn(marker640,'damageOverAttack'),false)
 assert.equal(marker640.n,255);assert.equal(marker640.removes,0);assert.equal(marker640.durationMs,100013286)
 assert.deepEqual(marker640.effects,{});assert.deepEqual(marker640.enemySlots,{})
 const marker641=skillOf(500661).buffs?.['500640']
 assert.ok(marker641);assert.equal(Object.hasOwn(marker641,'damageOverAttack'),false)
 assert.equal(marker641.n,269);assert.equal(marker641.durationMs,100018666)
 for(const id of [500662,500663]){
  const m=skillOf(id).buffs?.['500641']
  assert.ok(m,id);assert.equal(Object.hasOwn(m,'damageOverAttack'),false)
  assert.deepEqual(m.effects,{});assert.deepEqual(m.enemySlots,{})
 }
})

test('a 500640 pseudo entry without damageOverAttack is not a model and does not block; a fitted row does',()=>{
 const f=fixture({star:0}),raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
 assert.equal(hasMurphyFittedDamageModel(500640),false)
 assert.ok(projectV41MurphyLowStar(raw,unit,2).receipt)
 const had=Object.hasOwn(skillModel,'500640'),saved=skillModel['500640']
 try{
  skillModel['500640']={heroes:[HERO],n:255,removes:0,durationMs:100013286,enemyTargets:{}}
  assert.equal(hasMurphyFittedDamageModel(500640),false)
  assert.ok(projectV41MurphyLowStar(raw,unit,2).receipt,'pseudo entry must not block projection')
  const res=run(f),rc=receipt(res,0)
  assert.ok(rc);assert.equal(rc.skillId,500640)
 } finally { if(had)skillModel['500640']=saved; else delete skillModel['500640'] }
 const had2=Object.hasOwn(skillModel,'500642'),saved2=skillModel['500642']
 try{
  skillModel['500642']={...skillOf(FIVE),damageOverAttack:{n:10,p25:0.5,median:0.6,p75:0.7}}
  assert.equal(hasMurphyFittedDamageModel(500642),true)
  const g=fixture({star:2}),r2=g.p[0].heroes[2],u2=lineUp4(g.p[0])[2]
  assert.equal(projectV41MurphyLowStar(r2,u2,2).reason,'unverified-murphy-low-star-source')
 } finally { if(had2)skillModel['500642']=saved2; else delete skillModel['500642'] }
 assert.ok(projectV41MurphyLowStar(raw,unit,2).receipt)
})

test('five-star 500645 is untouched: fitted ratio final, no low-star receipt, V4.1 equals V4',()=>{
 const f=fixture({star:5})
 const raw=f.p[0].heroes[2]
 assert.equal(raw.star,26)
 assert.deepEqual(raw.skills,[{skillId:FIVE,skillLv:30,slot:1}])
 assert.equal(raw.weapon,1)
 const v41=run(f),v4=run(f,{engineVersion:'v4'})
 assert.equal(receipt(v41,0),undefined)
 assert.equal(v41.engineExperiment.applied.some(isMurphyLowStarReceipt),false)
 assert.deepEqual(v41.trace,v4.trace)
 const a=parentHits(v41,FIVE)[0],b=parentHits(v4,FIVE)[0]
 assert.equal(a.t,1600);assert.equal(b.t,1600)
 assert.equal(a.hits[0].damage,b.hits[0].damage,'five-star fitted ratio must not receive a tier factor')
 assert.ok(a.hits[0].damage>0)
 assert.ok(donorFirst()>0)
})

for(const star of [0,1,2,3,4]) test('tier '+star+': real rank, declared 1600 ms clock, tier-replaced ratio, no child or marker',()=>{
 const t=TIERS[star],f=fixture({star}),raw=f.p[0].heroes[2]
 // Real fixture proof: rank and carried row are the dictionary tier, never the 5-star template.
 assert.equal(raw.star,t.rank)
 assert.deepEqual(raw.skills,[{skillId:t.parent,skillLv:t.lv,slot:1}])
 assert.equal(raw.weapon,1)
 const res=run(f),rc=receipt(res,0)
 assert.ok(rc,'expected low-star receipt')
 assert.equal(isMurphyLowStarReceipt(rc),true)
 assert.equal(res.engineExperiment.applied.filter(r=>r.kind==='murphy-low-star-normal'&&r.side===0).length,1)
 assert.equal(rc.skillId,t.parent);assert.equal(rc.star,star);assert.equal(rc.skillLv,t.lv)
 assert.equal(rc.slot,3);assert.equal(rc.weapon,1);assert.equal(rc.donorRatio,FIVE_RATIO);assert.equal(rc.clockMs,1600)
 assert.equal(rc.parentScheduled,true)
 assert.equal(rc.evidence,'skill-table-estimate');assert.equal(rc.reportVerified,false)
 assert.equal(rc.sourceVersion,'1.0.328')
 assert.match(rc.sourceNote,/fitted 5-star 500645 ratio 1\.2207/)
 assert.match(rc.sourceNote,/Target selection inherits the fitted five-star 500645 slot\/Gorilla weights and buff state \(rule null: fitted target-rule accuracy 0\.67 is below the 0\.9 threshold\) and was not separately validated for lower stars/)
 assert.match(rc.sourceNote,/EW1 replaces base 500600 with the 500640 family, and all 30 reverse lw_hero_unique_weapon rows for hero 50006 list 500640 from EW1/)
 assert.match(rc.sourceNote,/500640 buff key in the 500660\/500661 skill-model buff maps has no damageOverAttack and is not a fitted model/)
 assert.match(rc.sourceNote,/500641 id shared by the 1-star skill and the 500662\/500663 marker is not aliased/)
 assert.match(rc.sourceNote,/Not independently cross-checked against the 1\.0\.328 tables_lua archive/)
 assert.match(rc.sourceNote,/Skill-table estimate, not report-confirmed/)
 assert.ok(near(rc.damageRatioFactor,t.dr/FIVE_DR),'tier factor '+rc.damageRatioFactor)
 relative(rc.damageRatio,FIVE_RATIO*t.dr/FIVE_DR)
 // Explicitly not an accumulated tier: 4-star is 2.85/3.7, not (1+1.3+1.7+2.2)/3.7.
 if(star===4)assert.ok(rc.damageRatioFactor<(1+1.3+1.7+2.2)/FIVE_DR)
 const parents=parentHits(res,t.parent)
 assert.ok(parents.length>=6)
 assert.deepEqual(parents.slice(0,6).map(e=>e.t),[1600,3200,4800,6400,8000,9600])
 for(const e of parents.slice(0,6)){assert.equal(e.hits.length,1);assert.ok(e.hits.every(h=>h.hpAfter>0))}
 assert.equal(res.trace.filter(e=>e.heroId===HERO).every(e=>e.skillId===t.parent),true,
  'no buff, marker or child event may be projected')
 assert.equal(res.trace.some(e=>e.heroId===HERO&&e.skillId===FIVE),false,'500645 is never borrowed for a low-star parent')
 for(const child of [500660,500661,500662,500663])assert.equal(res.trace.some(e=>e.skillId===child),false,'child '+child)
 if(t.parent!==500641)assert.equal(res.trace.some(e=>e.skillId===500641),false)
 relative(parents[0].hits[0].damage,donorFirst()*t.dr/FIVE_DR)
})

test('fixture refuses unknown star tiers instead of falling back to the five-star template',()=>{
 for(const star of [6,9,-1,1.5,null,'x','unknown']){
  assert.throws(()=>fixture({star}),RangeError)
  assert.throws(()=>fixture({star}),/fixture: unknown star/)
 }
 assert.equal(fixture({star:5}).p[0].heroes[2].star,26)
 assert.equal(fixture({star:4}).p[0].heroes[2].star,21)
 assert.equal(fixture({star:4}).p[0].heroes[2].skills[0].skillId,500644)
 assert.equal(fixture({star:4}).p[0].heroes[2].skills[0].skillLv,20)
})

test('projection adds exactly one normal with donor slots/gorilla/state and no buff, shield, marker or child',()=>{
 const f=fixture({star:4})
 const rawHero=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
 assert.equal(unit.skills.length,0)
 const out=projectV41MurphyLowStar(rawHero,unit,2)
 assert.ok(out.receipt);assert.equal(out.reason,null)
 assert.equal(out.unit.skills.length,1)
 const ps=out.unit.skills[0],donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 assert.equal(ps.id,500644);assert.equal(ps.at,1600);assert.equal(ps.every,1600)
 relative(ps.ratio,FIVE_RATIO*2.85/FIVE_DR)
 assert.equal(ps.enemyCount,1);assert.equal(ps.rule,null);assert.equal(ps.shield,null)
 assert.deepEqual(ps.buffs,[]);assert.deepEqual(ps.slots,donor.slots);assert.equal(ps.gorilla,donor.gorilla)
 assert.deepEqual(ps.state,donor.state)
 for(const k of ['bf','op','fc','tt'])assert.equal(ps[k],undefined)
 const again=projectV41MurphyLowStar(rawHero,out.unit,2)
 assert.equal(again.receipt,null);assert.equal(again.reason,'murphy-low-star-parent-already-scheduled')
 // Runtime never schedules the same parent twice at one clock.
 const res=run(f)
 const events=res.trace.filter(e=>e.side===0&&e.heroId===HERO&&e.skillId===500644)
 assert.ok(events.length>0)
 assert.equal(new Set(events.map(e=>e.t)).size,events.length)
 assert.equal(res.trace.filter(e=>e.side===0&&e.heroId===HERO&&e.skillId===FIVE).length,0)
})

test('weapon gate derived from the EW1 replacement list admits 1..30 and fails closed otherwise',()=>{
 for(const ew of [1,9,10,30]){
  const f=fixture({star:2,ew}),res=run(f),rc=receipt(res,0)
  assert.ok(rc,'EW'+ew)
  assert.equal(isMurphyLowStarReceipt(rc),true)
  assert.equal(rc.weapon,ew)
  assert.deepEqual(parentHits(res,TIERS[2].parent).slice(0,2).map(e=>e.t),[1600,3200])
  assert.equal(res.trace.filter(e=>e.heroId===HERO).every(e=>e.skillId===TIERS[2].parent),true)
 }
 for(const ew of [0,31]){
  const f=fixture({star:2,ew}),res=run(f)
  assert.equal(receipt(res,0),undefined,'EW'+ew)
  assert.equal(res.engineExperiment.applied.some(isMurphyLowStarReceipt),false,'EW'+ew)
  const stock=simulate4(...f.p,model,1,{trace:true})
  assert.deepEqual(res.trace,stock.trace,'EW'+ew)
  const status=simulationScheduleStatus([f.p[0],f.p[1]],res.engineExperiment)
  assert.equal(status[0][2].omitted.includes(500642),true,'EW'+ew)
 }
 const f=fixture({star:2}),raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
 for(const bad of [0,31,-1,1.5,'5',null,undefined,NaN]){
  assert.equal(projectV41MurphyLowStar({...raw,weapon:bad},unit,2).reason,'unverified-murphy-low-star-weapon',String(bad))
 }
 const {weapon:_removed,...noWeapon}=raw
 assert.equal(projectV41MurphyLowStar(noWeapon,unit,2).reason,'unverified-murphy-low-star-weapon')
})

test('unverified parents, levels, ranks and carries abstain to the stock forecast',()=>{
 const cases=[
  ['too-high-level',{star:2,level:6},'unverified-murphy-low-star-skill-level'],
  ['too-high-level-1star',{star:1,level:2},'unverified-murphy-low-star-skill-level'],
  ['wrong-rank-low',{star:2,rank:6},'unverified-murphy-low-star-rank'],
  ['wrong-rank-high',{star:3,rank:21},'unverified-murphy-low-star-rank'],
  ['zero-star-rank-low',{star:0,rank:0},'unverified-murphy-low-star-rank'],
  ['no-parent',{star:2,rows:[[500660,1,1]]},'missing-or-competing-murphy-low-star-parent'],
  ['base-only',{star:2,rows:[[500600,1,1]]},'missing-or-competing-murphy-low-star-parent'],
  ['both-parents',{star:2,rows:[[500642,5,1],[500643,10,2]]},'missing-or-competing-murphy-low-star-parent'],
  ['low-plus-five',{star:2,rows:[[500642,5,1],[FIVE,30,2]]},'missing-or-competing-murphy-low-star-parent'],
  ['five-only',{star:5,rows:[[FIVE,30,1]]},'missing-or-competing-murphy-low-star-parent'],
  ['unknown-carry',{star:2,rows:[[500642,5,1],[999999,1,2]]},'unverified-murphy-low-star-carry'],
  ['duplicate-skill',{star:2,rows:[[500642,5,1],[500642,5,2]]},'unverified-murphy-low-star-carry'],
  ['duplicate-slot',{star:2,rows:[[500642,5,1],[500660,1,1]]},'unverified-murphy-low-star-carry'],
  ['zero-skill-level',{star:2,rows:[[500642,0,1]]},'unverified-murphy-low-star-carry'],
 ]
 for(const [name,opts,expected] of cases){
  const f=fixture(opts)
  const raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
  const out=projectV41MurphyLowStar(raw,unit,2)
  assert.equal(out.receipt,null,name)
  assert.equal(out.unit,unit,name)
  assert.equal(out.reason,expected,name)
  const res=run(f)
  assert.equal(receipt(res,0),undefined,name)
  assert.equal(res.engineExperiment.applied.some(isMurphyLowStarReceipt),false,name)
  const stock=simulate4(...f.p,model,1,{trace:true})
  assert.deepEqual(res.trace,stock.trace,name)
  const status=simulationScheduleStatus([f.p[0],f.p[1]],res.engineExperiment)
  const carried=raw.skills?.find(s=>s.skillId>=500640&&s.skillId<=500644)?.skillId
  if(carried)assert.equal(status[0][2].omitted.includes(carried),true,name)
 }
 // Actor mismatches and malformed inputs fail closed with the actor reason.
 const f=fixture({star:2}),raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
 const actor=[
  [raw,unit,0],[raw,{...unit,army:'air'},2],[raw,{...unit,gorilla:true},2],
  [raw,{...unit,target:false},2],[raw,{...unit,hp:unit.hp+1},2],[raw,{...unit,attack:0},2],
  [raw,{...unit,slot:0},2],[raw,{...unit,slot:6},2],[{...raw,id:50007},unit,2],
  [{...raw,unitType:4},unit,2],
 ]
 for(const [r,u,i] of actor)
  assert.equal(projectV41MurphyLowStar(r,u,i).reason,'unverified-murphy-low-star-actor')
 // Already-scheduled guards (the five-star donor or the same family) abstain.
 assert.equal(projectV41MurphyLowStar(raw,{...unit,skills:[{id:FIVE}]},2).reason,'murphy-low-star-parent-already-scheduled')
 assert.equal(projectV41MurphyLowStar(raw,{...unit,skills:[{id:500642}]},2).reason,'murphy-low-star-parent-already-scheduled')
 // A carried inert charge child is not a competing or already-scheduled parent.
 const withChild=projectV41MurphyLowStar(raw,{...unit,skills:[{id:500660},{id:500662}]},2)
 assert.ok(withChild.receipt)
 assert.equal(withChild.receipt.skillId,500642)
 assert.equal(isMurphyLowStarReceipt({...withChild.receipt,side:0}),true)
})

test('donor, dictionary or fitted-model drift fails closed to the stock forecast',()=>{
 const f=fixture({star:2}),raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
 assert.ok(projectV41MurphyLowStar(raw,unit,2).receipt)
 const measured=skillOf(FIVE),savedMedian=measured.damageOverAttack.median,savedRule=measured.targetRule
 try{
  measured.damageOverAttack.median=savedMedian+0.01
  assert.equal(projectV41MurphyLowStar(raw,unit,2).reason,'unverified-murphy-low-star-donor')
  measured.damageOverAttack.median=savedMedian
  measured.targetRule={...savedRule,accuracy:0.95}
  assert.equal(projectV41MurphyLowStar(raw,unit,2).reason,'unverified-murphy-low-star-donor')
 } finally { measured.damageOverAttack.median=savedMedian;measured.targetRule=savedRule }
 assert.ok(projectV41MurphyLowStar(raw,unit,2).receipt)
 const dictRow=rowOf(500642),saved={dr:dictRow.dr,ml:dictRow.ml,iv:dictRow.iv,cd:dictRow.cd,dp:dictRow.dp}
 try{
  dictRow.dr=1.71
  assert.equal(projectV41MurphyLowStar(raw,unit,2).reason,'unverified-murphy-low-star-source')
  dictRow.dr=saved.dr;dictRow.ml=saved.ml+1
  assert.equal(projectV41MurphyLowStar(raw,unit,2).reason,'unverified-murphy-low-star-source')
  dictRow.ml=saved.ml;dictRow.iv=1601
  assert.equal(projectV41MurphyLowStar(raw,unit,2).reason,'unverified-murphy-low-star-source')
  dictRow.iv=saved.iv;dictRow.cd=1601
  assert.equal(projectV41MurphyLowStar(raw,unit,2).reason,'unverified-murphy-low-star-source')
  dictRow.cd=saved.cd;dictRow.dp=[[2.4679,0.0815]]
  assert.equal(projectV41MurphyLowStar(raw,unit,2).reason,'unverified-murphy-low-star-source')
  dictRow.dp=saved.dp;dictRow.bf='500641'
  assert.equal(projectV41MurphyLowStar(raw,unit,2).reason,'unverified-murphy-low-star-source')
  delete dictRow.bf;dictRow.op='501520'
  assert.equal(projectV41MurphyLowStar(raw,unit,2).reason,'unverified-murphy-low-star-source')
  delete dictRow.op;dictRow.fc=1
  assert.equal(projectV41MurphyLowStar(raw,unit,2).reason,'unverified-murphy-low-star-source')
  delete dictRow.fc;dictRow.tt=6
  assert.equal(projectV41MurphyLowStar(raw,unit,2).reason,'unverified-murphy-low-star-source')
  delete dictRow.tt
  // An unrelated extra key must not silently disable the projection.
  dictRow.extra=1
  assert.ok(projectV41MurphyLowStar(raw,unit,2).receipt)
 } finally { dictRow.dr=saved.dr;dictRow.ml=saved.ml;dictRow.iv=saved.iv;dictRow.cd=saved.cd;dictRow.dp=saved.dp;delete dictRow.bf;delete dictRow.op;delete dictRow.fc;delete dictRow.tt;delete dictRow.extra }
 assert.ok(projectV41MurphyLowStar(raw,unit,2).receipt)
 const fiveRow=rowOf(FIVE),savedFive=fiveRow.dr
 try{
  fiveRow.dr=3.71
  assert.equal(projectV41MurphyLowStar(raw,unit,2).reason,'unverified-murphy-low-star-source')
 } finally { fiveRow.dr=savedFive }
 assert.ok(projectV41MurphyLowStar(raw,unit,2).receipt)
})

test('schedule status includes the projected low-star normal; omitted without it',()=>{
 const f=fixture({star:2})
 const admitted=run(f)
 const sched=simulationScheduleStatus([f.p[0],f.p[1]],admitted.engineExperiment)
 assert.equal(sched[0][2].scheduled,true)
 assert.equal(sched[0][2].omitted.includes(500642),false)
 const g=fixture({star:2,rank:6})
 const abstain=run(g)
 const sched2=simulationScheduleStatus([g.p[0],g.p[1]],abstain.engineExperiment)
 assert.equal(sched2[0][2].omitted.includes(500642),true)
})

for(const lang of ['en','de','zh']) test('notes are complete for low tiers: '+lang,()=>{
 const label=skillName(500642,lang)
 const cases=[
  {star:0,re:{en:/27\.03% of the five-star damage ratio; star tiers replace, never add \(skill-table estimate\)/,
   de:/27\.03 % des 5-Sterne-Schadensverhältnisses; Sternstufen ersetzen, addieren nie/,
   zh:/27\.03%.*星级层级替换而不累加.*技能表估算/}},
  {star:2,re:{en:/Star 2 normal \(skill Lv\.5\): 45\.95% of the five-star damage ratio/,
   de:/Standardangriff mit 2 Sternen \(Skill-Stufe 5\): 45\.95 %/,
   zh:/2星普攻（技能等级5）：五星伤害系数的45\.95%/}},
  {star:4,re:{en:/Star 4 normal \(skill Lv\.20\): 77\.03% of the five-star damage ratio/,
   de:/Standardangriff mit 4 Sternen \(Skill-Stufe 20\): 77\.03 %/,
   zh:/4星普攻（技能等级20）：五星伤害系数的77\.03%/}},
 ]
 for(const {star,re} of cases){
  const res=run(fixture({star})),applied=res.engineExperiment.applied
  const lines=murphyLowStarNotes(applied,lang)
  assert.ok(lines.length>0)
  assert.ok(lines[0].includes(label),'dictionary skill name must appear: '+label)
  assert.ok(lines[0].includes(heroes[HERO][lang]??heroes[HERO].name))
  const injected=v41MurphyLowStarNotes(applied,lang)
  assert.ok(injected.includes(lines[0]),'UI note injection must include the low-star line')
  assert.match(injected.find(s=>re[lang].test(s))??'',re[lang])
 }
 assert.deepEqual(murphyLowStarNotes(run(fixture({star:5})).engineExperiment.applied,lang),[])
})

test('receipt validator rejects tampered shapes and keeps 500641 id collision isolated',()=>{
 const rc=receipt(run(fixture({star:2})),0)
 assert.equal(isMurphyLowStarReceipt(rc),true)
 for(const tamper of [
  {kind:'williams-low-star-normal'},
  {skillId:FIVE},
  {skillId:500643,star:3,skillLv:10},
  {skillId:500641,star:1},
  {skillId:500641,star:0},
  {star:3},
  {skillLv:6},
  {weapon:0},
  {weapon:31},
  {weapon:1.5},
  {slot:0},
  {slot:6},
  {heroId:50015},
  {side:2},
  {donorRatio:3},
  {clockMs:9090},
  {parentScheduled:false},
  {evidence:'measured'},
  {reportVerified:true},
  {damageRatioFactor:0},
  {damageRatioFactor:0.5},
  {damageRatio:0},
  {damageRatio:1},
  {sourceVersion:'1.0.301'},
  {sourceNote:''},
  {sourceNote:'measured-from-battle-reports'},
  {sourceNote:undefined},
 ]) assert.equal(isMurphyLowStarReceipt({...rc,...tamper}),false,JSON.stringify(tamper))
 // A genuine 500641 receipt validates only at its declared star tier 1.
 const one=receipt(run(fixture({star:1})),0)
 assert.equal(one.skillId,500641);assert.equal(one.star,1)
 assert.equal(isMurphyLowStarReceipt(one),true)
 assert.equal(isMurphyLowStarReceipt({...one,star:0}),false)
 assert.equal(isMurphyLowStarReceipt({...one,skillId:500642,star:2}),false)
 assert.equal(isMurphyLowStarReceipt({...one,skillId:500640,star:0}),false)
})

test('both sides and mixed five-star keep isolated receipts',()=>{
 const low=fixture({star:0,side:0}),high=fixture({star:4,side:1})
 const pair={p:[low.p[0],high.p[1]],r:[low.r,high.r]}
 const res=run({...low,p:pair.p},{openedReports:pair.r})
 assert.equal(receipt(res,0)?.skillId,500640);assert.equal(receipt(res,0)?.star,0)
 assert.equal(receipt(res,1)?.skillId,500644);assert.equal(receipt(res,1)?.star,4)
 assert.deepEqual(parentHits(res,500640,0).slice(0,2).map(e=>e.t),[1600,3200])
 assert.deepEqual(parentHits(res,500644,1).slice(0,2).map(e=>e.t),[1600,3200])
 const five=fixture({star:5,side:1})
 const mixed={p:[low.p[0],five.p[1]],r:[low.r,five.r]}
 const out=run({...low,p:mixed.p},{openedReports:mixed.r})
 assert.equal(receipt(out,0)?.skillId,500640)
 assert.equal(receipt(out,1),undefined)
 assert.equal(out.engineExperiment.applied.some(r=>r.kind==='murphy-low-star-normal'&&r.side===1),false)
 assert.equal(parentHits(out,FIVE,1)[0].t,1600)
 assert.ok(parentHits(out,FIVE,1)[0].hits[0].damage>0)
 assert.equal(parentHits(out,500640,0)[0].t,1600)
})

test('charge children 500660-500663 keep their existing inert timers and 500641 marker isolation',()=>{
 const expected={500660:{at:3200,every:3200},500661:{at:9090,every:9090},500662:{at:3200,every:3200},500663:{at:9090,every:9090}}
 for(const id of [500660,500661,500662,500663]){
  const l=loadoutOf({id:HERO,skills:[{skillId:id,skillLv:1}]})
  assert.equal(l.length,1,'loadout '+id)
  const s=l[0]
  assert.equal(s.id,id);assert.equal(s.at,expected[id].at,'at '+id);assert.equal(s.every,expected[id].every,'every '+id)
  assert.equal(s.ratio,0);assert.equal(s.enemyCount,0)
  assert.deepEqual(s.slots,{});assert.equal(s.gorilla,0);assert.equal(s.rule,null)
  assert.deepEqual(s.state,{dealt:1,taken:1,staticDealt:1,countered:0})
  assert.deepEqual(s.buffs,[]);assert.equal(s.shield,null)
  // Alone, the child is not a low-star parent; V4 and V4.1 traces stay identical.
  const f=fixture({star:2,rows:[[id,1,1]]})
  const raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
  assert.equal(projectV41MurphyLowStar(raw,unit,2).reason,'missing-or-competing-murphy-low-star-parent',id)
  const res=run(f)
  assert.equal(res.engineExperiment.applied.some(isMurphyLowStarReceipt),false,id)
  assert.deepEqual(res.trace,simulate4(...f.p,model,1,{trace:true}).trace,id)
  assert.equal(res.trace.some(e=>e.skillId===500641),false,id)
 }
 const f=fixture({star:2,rows:[[500642,5,1],[500662,1,2],[500663,1,3]]})
 const raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
 assert.deepEqual(unit.skills.map(s=>s.id).sort(),[500662,500663])
 const out=projectV41MurphyLowStar(raw,unit,2)
 assert.ok(out.receipt)
 assert.equal(out.receipt.skillId,500642)
 assert.equal(isMurphyLowStarReceipt({...out.receipt,side:0}),true)
 assert.equal(out.unit.skills.filter(s=>s.id===500642).length,1)
 assert.equal(out.unit.skills.length,3)
 const parent=out.unit.skills.find(s=>s.id===500642)
 assert.equal(parent.bf,undefined);assert.deepEqual(parent.buffs,[]);assert.equal(parent.shield,null)
 for(const id of [500662,500663]){
  const child=out.unit.skills.find(s=>s.id===id)
  assert.ok(child,id);assert.equal(child.at,expected[id].at,id);assert.equal(child.every,expected[id].every,id)
  assert.equal(child.ratio,0);assert.equal(child.enemyCount,0);assert.deepEqual(child.buffs,[],id)
  assert.equal(child.bf,undefined,id)
 }
 const res=run(f),rc=receipt(res,0)
 assert.ok(rc);assert.equal(rc.skillId,500642);assert.equal(isMurphyLowStarReceipt(rc),true)
 assert.ok(parentHits(res,500642).length>0)
 assert.equal(res.trace.some(e=>e.skillId===500641),false,'500641 must never become a cast or a parent')
 assert.equal(res.trace.filter(e=>e.heroId===HERO&&e.skillId===500662).every(e=>e.hits.length===0),true)
 assert.equal(res.trace.filter(e=>e.heroId===HERO&&e.skillId===500663).every(e=>e.hits.length===0),true)
})

test('base 500600-500605 at EW1 and other Murphy families are untouched by the EW low-star module',()=>{
 // The base rows are projected by the separate base-normal table module
 // (sim41-murphy-base-normal-low-star.js) at weapon 0 only; at EW1 the base
 // family is replaced by 500640 and nothing is projected here.
 for(let star=0;star<=4;star++){
  const id=500600+star,r=rowOf(id)
  const res=run(fixture({star,rank:r.nr,rows:[[id,r.ml,1]],ew:0}))
  assert.equal(receipt(res,0),undefined,'base '+id)
  assert.equal(res.engineExperiment.applied.some(isMurphyLowStarReceipt),false,'base '+id)
  assert.ok(res.engineExperiment.applied.some(isMurphyBaseNormalLowStarReceipt),'base '+id)
 }
 for(let star=0;star<=5;star++){
  const id=500600+star,r=rowOf(id)
  const f=fixture({star,rank:r.nr,rows:[[id,r.ml,1]]})
  const raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
  assert.equal(projectV41MurphyLowStar(raw,unit,2).receipt,null,'base '+id)
  const res=run(f)
  assert.equal(receipt(res,0),undefined,'base '+id)
  assert.equal(res.engineExperiment.applied.some(isMurphyLowStarReceipt),false,'base '+id)
  assert.deepEqual(res.trace,simulate4(...f.p,model,1,{trace:true}).trace,'base '+id)
 }
 for(const id of [500610,500615,500620,500625,500630,500635,500650,500655,500660,500661,500662,500663]){
  const r=rowOf(id),star=r.s??0
  const f=fixture({star,rank:r.nr,rows:[[id,r.ml,1]]})
  const raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
  assert.equal(projectV41MurphyLowStar(raw,unit,2).receipt,null,id)
  const res=run(f)
  assert.equal(receipt(res,0),undefined,id)
  assert.equal(res.engineExperiment.applied.some(isMurphyLowStarReceipt),false,id)
  assert.deepEqual(res.trace,simulate4(...f.p,model,1,{trace:true}).trace,id)
 }
 const five=fixture({star:5})
 const res=run(five)
 assert.equal(res.engineExperiment.applied.some(isMurphyLowStarReceipt),false)
 assert.ok(parentHits(res,FIVE).length>0)
})

test('sync/async parity, per-run isolation and V4 fallback for low-star carries',async()=>{
 const f=fixture({star:4,side:0})
 const opts={engineVersion:'v4.1',openedReports:[f.r,f.r],trace:true}
 const sync=run(f,{},model,6),async=await simulate4AsyncWithEngine(...f.p,model,6,opts)
 assert.deepEqual(sync,async)
 const first=run(f,{},model,1),again=run(f,{},model,1)
 assert.deepEqual(first.trace,again.trace)
 const v4=run(f,{engineVersion:'v4'},model,2)
 const stock=simulate4(...f.p,model,2,{trace:true})
 assert.deepEqual(v4,stock)
 assert.equal(v4.trace.some(e=>e.skillId===TIERS[4].parent),false,'V4 does not schedule the low-star parent')
 assert.ok(run(f).trace.some(e=>e.skillId===TIERS[4].parent&&e.t===1600))
 assert.deepEqual(simulate4WithEngine(...f.p,model,1,{engineVersion:'v4',trace:true}),
  simulate4(...f.p,model,1,{engineVersion:'v4',trace:true}))
})

test('low-star guard: old 500605 and new 500642 competing replacement parents abstain',()=>{
 const t=TIERS[2]
 const f=fixture({star:2,rows:[[t.parent,t.lv,1],[500605,30,2]]})
 const res=run(f)
 assert.equal(receipt(res,0),undefined)
 assert.equal(res.engineExperiment.applied.some(isMurphyLowStarReceipt),false)
 const stock=simulate4(...f.p,model,1,{trace:true})
 assert.deepEqual(res.trace,stock.trace)
})

test('low-star guard: Lv0 original actor abstains to stock',()=>{
 const f=fixture({star:2,heroLevel:0})
 const res=run(f)
 assert.equal(receipt(res,0),undefined)
 assert.equal(res.engineExperiment.applied.some(isMurphyLowStarReceipt),false)
 const stock=simulate4(...f.p,model,1,{trace:true})
 assert.deepEqual(res.trace,stock.trace)
})

test('low-star guard: carry slot99 abstains; canonical slot1 still projects',()=>{
 const f=fixture({star:2,rows:[[TIERS[2].parent,TIERS[2].lv,99]]})
 const res=run(f)
 assert.equal(receipt(res,0),undefined)
 assert.equal(res.engineExperiment.applied.some(isMurphyLowStarReceipt),false)
 const stock=simulate4(...f.p,model,1,{trace:true})
 assert.deepEqual(res.trace,stock.trace)
 assert.ok(receipt(run(fixture({star:2})),0),'legal slot1 control must project')
})

test('low-star guard: tampered factor 99 fails receipt math and never displays 9900%',()=>{
 const rc=receipt(run(fixture({star:2})),0)
 assert.ok(rc)
 const tampered={...rc,damageRatioFactor:99,damageRatio:rc.donorRatio*99}
 assert.equal(isMurphyLowStarReceipt(tampered),false)
 assert.equal(isMurphyLowStarReceipt({...rc,damageRatio:rc.damageRatio*1.5}),false)
 for(const lang of ['en','de','zh'])assert.equal(murphyLowStarNotes([tampered],lang).length,0)
})

test('low-star guard: four-star estimate is disclosed as a fixed reference, not level coverage',()=>{
 const ratios=[]
 for(const level of [1,5,10,20]){
  const res=run(fixture({star:4,level})),rc=receipt(res,0)
  assert.ok(rc,'star 4 Lv.'+level)
  ratios.push(rc.damageRatio)
  for(const lang of ['en','de','zh']){
   const lines=murphyLowStarNotes(res.engineExperiment.applied,lang)
   assert.ok(lines.length>0)
   const re={en:/fixed star-tier reference value/i,de:/fester Sternen-Referenzwert/i,zh:/固定星级参考值/}[lang]
   assert.match(lines[0],re)
  }
 }
 assert.equal(new Set(ratios).size,1)
})
