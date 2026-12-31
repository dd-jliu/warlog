import test from 'node:test'
import assert from 'node:assert/strict'
import {make,carry,identity,scalar,speed,float} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {builtinModel4,simulate4,loadoutOf,lineUp4} from '../src/sim4.js'
import {heroSkills} from '../src/dict/heroskills.js'
import {skillOf} from '../src/skillmodel.js'
import {isWilliamsLowStarReceipt,williamsLowStarNotes,williamsLowStarFactor,projectV41WilliamsLowStar} from '../src/sim41-williams-low-star.js'
import {simulationScheduleStatus,v41WilliamsOverwhelmNotes} from '../src/sim41-basic-star-output.js'

const HERO=50007,FIVE=500745
const ids=[50006,50009,50022,50021,50014,50010,50016,50017,50014,50012]
const model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,seed:11,cap:78}
// Tier table comes from the real dictionary rows, not from memory: declared
// dr 1/1.3/1.7/2.2/2.85 for 500740-500744 against five-star dr 3.7. Tiers
// replace, never sum; 500745 is the fitted five-star donor.
const sourceRows=heroSkills[HERO].skills
const rowOf=id=>sourceRows.find(s=>s.id===id)
const TIERS={}
for(const id of [500740,500741,500742,500743,500744,500745]){
 const r=rowOf(id)
 TIERS[r.s??0]={rank:r.nr,parent:id,lv:r.ml,ml:r.ml,dr:r.dr}
}
const FIVE_DR=rowOf(FIVE).dr,FIVE_RATIO=0.7701591153187067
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
const receipt=(x,side=0)=>x.engineExperiment?.applied?.find(t=>t.kind==='williams-low-star-normal'&&t.side===side)
const relative=(actual,expected)=>assert.ok(Math.abs(actual-expected)<=Math.max(1,Math.abs(expected))*1e-10,actual+' vs '+expected)
const parentHits=(res,skillId,side=0)=>res.trace.filter(e=>e.side===side&&e.heroId===HERO&&e.skillId===skillId&&e.hits.length)

let cachedDonor
function donorFirst() {
 if(cachedDonor!==undefined)return cachedDonor
 const hit=parentHits(run(fixture({star:5})),FIVE)[0].hits[0].damage
 cachedDonor=hit
 return hit
}

test('declared dictionary rows give real tiers; 500745 is the fitted donor',()=>{
 assert.equal(FIVE_DR,3.7)
 assert.deepEqual(Object.keys(TIERS).map(Number).sort((a,b)=>a-b),[0,1,2,3,4,5])
 for(const [star,t] of Object.entries(TIERS)){
  const r=rowOf(t.parent)
  assert.equal(r.g,500740)
  assert.equal(r.s??0,Number(star))
  assert.equal(r.nr,t.rank)
  assert.equal(r.ml,t.ml)
  assert.equal(r.dr,t.dr)
  assert.equal(r.at,1);assert.equal(r.iv,1350);assert.equal(r.cd,1350);assert.equal(r.na,1)
 }
 assert.deepEqual([...new Set(Object.values(TIERS).map(t=>t.dr))].sort((a,b)=>a-b),[1,1.3,1.7,2.2,2.85,3.7])
 assert.equal(TIERS[4].parent,500744);assert.equal(TIERS[4].rank,21);assert.equal(TIERS[4].lv,20);assert.equal(TIERS[4].ml,20)
 assert.equal(TIERS[5].parent,FIVE);assert.equal(TIERS[5].rank,26);assert.equal(TIERS[5].lv,30);assert.equal(TIERS[5].ml,30)
 const measured=skillOf(FIVE)
 assert.deepEqual(measured.heroes,[HERO])
 assert.equal(measured.damageOverAttack.n,380)
 assert.equal(measured.damageOverAttack.median,0.9312)
 const donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 assert.equal(donor.id,FIVE);assert.equal(donor.ratio,FIVE_RATIO)
 assert.equal(donor.at,1350);assert.equal(donor.every,1350);assert.equal(donor.enemyCount,1)
 assert.equal(typeof donor.rule,'function');assert.equal(donor.rule.name,'odd 1 / even 2')
 assert.equal(donor.shield,null);assert.deepEqual(donor.buffs,[])
 assert.deepEqual(donor.slots,{1:231,2:248,3:12,4:19,5:9});assert.equal(donor.gorilla,32)
 assert.deepEqual(donor.state,{dealt:1.1278,taken:0.4485,staticDealt:1.3103,countered:0.4842})
 assert.equal(williamsLowStarFactor(FIVE),null)
 assert.equal(williamsLowStarFactor(500700),null)
 assert.equal(williamsLowStarFactor(undefined),null)
 for(const [star,t] of Object.entries(TIERS)) {
  if(Number(star)===5)continue
  assert.ok(near(williamsLowStarFactor(t.parent),t.dr/FIVE_DR),star)
 }
})

test('five-star 500745 is untouched: fitted ratio final, no low-star receipt, V4.1 equals V4',()=>{
 const f=fixture({star:5})
 const raw=f.p[0].heroes[2]
 assert.equal(raw.star,26)
 assert.deepEqual(raw.skills,[{skillId:FIVE,skillLv:30,slot:1}])
 assert.equal(raw.weapon,1)
 const v41=run(f),v4=run(f,{engineVersion:'v4'})
 assert.equal(receipt(v41,0),undefined)
 assert.equal(v41.engineExperiment.applied.some(isWilliamsLowStarReceipt),false)
 assert.deepEqual(v41.trace,v4.trace)
 const a=parentHits(v41,FIVE)[0],b=parentHits(v4,FIVE)[0]
 assert.equal(a.t,1350);assert.equal(b.t,1350)
 assert.equal(a.hits[0].damage,b.hits[0].damage,'five-star fitted ratio must not receive a tier factor')
 assert.ok(a.hits[0].damage>0)
 assert.ok(donorFirst()>0)
})

for(const star of [0,1,2,3,4]) test('tier '+star+': real rank, declared 1350 ms clock, tier-replaced ratio, no child',()=>{
 const t=TIERS[star],f=fixture({star}),raw=f.p[0].heroes[2]
 // Real fixture proof: rank, unit weapon and carried row are the dictionary tier, never the 5-star template.
 assert.equal(raw.star,t.rank)
 assert.deepEqual(raw.skills,[{skillId:t.parent,skillLv:t.lv,slot:1}])
 assert.equal(raw.weapon,1)
 const res=run(f),rc=receipt(res,0)
 assert.ok(rc,'expected low-star receipt')
 assert.equal(isWilliamsLowStarReceipt(rc),true)
 assert.equal(rc.skillId,t.parent);assert.equal(rc.star,star);assert.equal(rc.skillLv,t.lv)
 assert.equal(rc.slot,3);assert.equal(rc.weapon,1);assert.equal(rc.donorRatio,FIVE_RATIO);assert.equal(rc.clockMs,1350)
 assert.equal(rc.parentScheduled,true)
 assert.equal(rc.evidence,'skill-table-estimate');assert.equal(rc.reportVerified,false)
 assert.equal(rc.sourceVersion,'1.0.328')
 assert.match(rc.sourceNote,/fitted 5-star 500745 ratio 0\.7701591153187067/)
 assert.match(rc.sourceNote,/Target selection inherits the fitted five-star 500745 target rule \(odd 1 \/ even 2, fitted accuracy 0\.934\) and its slot\/Gorilla weights and buff state, and was not separately validated for lower stars/)
 assert.match(rc.sourceNote,/Not independently cross-checked against the 1\.0\.328 tables_lua archive/)
 assert.match(rc.sourceNote,/Skill-table estimate, not report-confirmed/)
 assert.ok(near(rc.damageRatioFactor,t.dr/FIVE_DR),'tier factor '+rc.damageRatioFactor)
 relative(rc.damageRatio,FIVE_RATIO*t.dr/FIVE_DR)
 // Explicitly not an accumulated tier: 4-star is 2.85/3.7, not (1+1.3+1.7+2.2)/3.7.
 if(star===4)assert.ok(rc.damageRatioFactor<(1+1.3+1.7+2.2)/FIVE_DR)
 const parents=parentHits(res,t.parent)
 assert.ok(parents.length>=6)
 assert.deepEqual(parents.slice(0,6).map(e=>e.t),[1350,2700,4050,5400,6750,8100])
 for(const e of parents.slice(0,6)){assert.equal(e.hits.length,1);assert.ok(e.hits.every(h=>h.hpAfter>0))}
 assert.equal(res.trace.filter(e=>e.heroId===HERO).every(e=>e.skillId===t.parent),true,
  'no buff, marker or child event may be projected')
 relative(parents[0].hits[0].damage,donorFirst()*t.dr/FIVE_DR)
})

test('fixture refuses unknown star tiers instead of falling back to the five-star template',()=>{
 for(const star of [6,9,-1,1.5,null,'x']){
  assert.throws(()=>fixture({star}),RangeError)
  assert.throws(()=>fixture({star}),/fixture: unknown star/)
 }
 assert.equal(fixture({star:5}).p[0].heroes[2].star,26)
 assert.equal(fixture({star:4}).p[0].heroes[2].star,21)
 assert.equal(fixture({star:4}).p[0].heroes[2].skills[0].skillId,500744)
})

test('projection adds exactly one normal with donor slots/state and no buff, shield or child',()=>{
 const f=fixture({star:4})
 const rawHero=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
 assert.equal(unit.skills.length,0)
 const out=projectV41WilliamsLowStar(rawHero,unit,2)
 assert.ok(out.receipt);assert.equal(out.reason,null)
 assert.equal(out.unit.skills.length,1)
 const ps=out.unit.skills[0],donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 assert.equal(ps.id,500744);assert.equal(ps.at,1350);assert.equal(ps.every,1350)
 relative(ps.ratio,FIVE_RATIO*2.85/FIVE_DR)
 assert.equal(ps.enemyCount,1);assert.equal(ps.rule,donor.rule);assert.equal(ps.shield,null)
 assert.deepEqual(ps.buffs,[]);assert.deepEqual(ps.slots,donor.slots);assert.equal(ps.gorilla,donor.gorilla)
 assert.deepEqual(ps.state,donor.state)
 const again=projectV41WilliamsLowStar(rawHero,out.unit,2)
 assert.equal(again.receipt,null);assert.equal(again.reason,'williams-low-star-parent-already-scheduled')
})

test('weapon gate derived from the EW1 replacement list admits 1..30 and fails closed otherwise',()=>{
 for(const ew of [1,9,10,30]){
  const f=fixture({star:2,ew}),res=run(f),rc=receipt(res,0)
  assert.ok(rc,'EW'+ew)
  assert.equal(isWilliamsLowStarReceipt(rc),true)
  assert.equal(rc.weapon,ew)
  assert.deepEqual(parentHits(res,TIERS[2].parent).slice(0,2).map(e=>e.t),[1350,2700])
  assert.equal(res.trace.filter(e=>e.heroId===HERO).every(e=>e.skillId===TIERS[2].parent),true)
 }
 for(const ew of [0,31]){
  const f=fixture({star:2,ew}),res=run(f)
  assert.equal(receipt(res,0),undefined,'EW'+ew)
  assert.equal(res.engineExperiment.applied.some(isWilliamsLowStarReceipt),false,'EW'+ew)
  assert.deepEqual(res.trace,simulate4(...f.p,model,1,{trace:true}).trace,'EW'+ew)
  const raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
  assert.equal(projectV41WilliamsLowStar(raw,unit,2).reason,'unverified-williams-low-star-weapon','EW'+ew)
 }
 const f=fixture({star:2}),raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
 const {weapon:_,...noWeapon}=raw
 for(const bad of [-1,1.5,'10',undefined,null])
  assert.equal(projectV41WilliamsLowStar({...raw,weapon:bad},unit,2).reason,
   'unverified-williams-low-star-weapon',String(bad))
 assert.equal(projectV41WilliamsLowStar(noWeapon,unit,2).reason,'unverified-williams-low-star-weapon')
})

test('unverified low-star casts abstain to the stock forecast with explicit reasons',()=>{
 const t2=TIERS[2],t3=TIERS[3]
 const cases=[
  ['competing-low-parents',{star:2,rows:[[t2.parent,t2.lv,1],[t3.parent,t3.lv,2]]},'missing-or-competing-williams-low-star-parent'],
  ['low-plus-five',{star:2,rows:[[t2.parent,t2.lv,1],[FIVE,30,2]]},'missing-or-competing-williams-low-star-parent'],
  ['five-only',{star:5},'missing-or-competing-williams-low-star-parent'],
  ['no-parent',{star:2,rows:[[500712,1,1]]},'missing-or-competing-williams-low-star-parent'],
  ['duplicate-parent-skill',{star:2,rows:[[t2.parent,t2.lv,1],[t2.parent,t2.lv,2]]},'unverified-williams-low-star-carry'],
  ['unknown-carry',{star:2,rows:[[t2.parent,t2.lv,1],[999999,1,2]]},'unverified-williams-low-star-carry'],
  ['duplicate-slot',{star:2,rows:[[t2.parent,t2.lv,1],[500712,1,1]]},'unverified-williams-low-star-carry'],
  ['zero-skill-level',{star:2,rows:[[t2.parent,0,1]]},'unverified-williams-low-star-carry'],
  ['empty-carry',{star:2,rows:[]},'unverified-williams-low-star-carry'],
  ['too-high-level-2star',{star:2,level:6},'unverified-williams-low-star-skill-level'],
  ['too-high-level-0star',{star:0,level:2},'unverified-williams-low-star-skill-level'],
  ['too-high-level-4star',{star:4,level:21},'unverified-williams-low-star-skill-level'],
  ['wrong-rank-low',{star:2,rank:6},'unverified-williams-low-star-rank'],
  ['wrong-rank-high',{star:3,rank:21},'unverified-williams-low-star-rank'],
  ['zero-star-rank-low',{star:0,rank:0},'unverified-williams-low-star-rank'],
  ['weapon-0',{star:2,ew:0},'unverified-williams-low-star-weapon'],
  ['weapon-31',{star:2,ew:31},'unverified-williams-low-star-weapon'],
 ]
 for(const [name,opts,expected] of cases){
  const f=fixture(opts)
  const raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
  const out=projectV41WilliamsLowStar(raw,unit,2)
  assert.equal(out.receipt,null,name)
  assert.equal(out.unit,unit,name)
  assert.equal(out.reason,expected,name)
  const res=run(f)
  assert.equal(receipt(res,0),undefined,name)
  assert.equal(res.engineExperiment.applied.some(isWilliamsLowStarReceipt),false,name)
  const stock=simulate4(...f.p,model,1,{trace:true})
  assert.deepEqual(res.trace,stock.trace,name)
  const status=simulationScheduleStatus([f.p[0],f.p[1]],res.engineExperiment)
  const carried=raw.skills?.find(s=>s.skillId>=500740&&s.skillId<=500744)?.skillId
  if(carried)assert.equal(status[0][2].omitted.includes(carried),true,name)
 }
 // Actor mismatches and malformed inputs fail closed with the actor reason.
 const f=fixture({star:2}),raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
 const actor=[
  [raw,unit,0], [raw,{...unit,army:'missile'},2], [raw,{...unit,gorilla:true},2],
  [raw,{...unit,target:false},2], [raw,{...unit,hp:unit.hp+1},2], [raw,{...unit,attack:0},2],
  [raw,{...unit,slot:0},2], [raw,{...unit,slot:6},2], [{...raw,id:50006},unit,2],
  [{...raw,unitType:4},unit,2],
 ]
 for(const [r,u,i] of actor)
  assert.equal(projectV41WilliamsLowStar(r,u,i).reason,'unverified-williams-low-star-actor')
})

test('donor or dictionary drift fails closed to the stock forecast',()=>{
 const f=fixture({star:2}),raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
 assert.ok(projectV41WilliamsLowStar(raw,unit,2).receipt)
 const measured=skillOf(FIVE),savedMedian=measured.damageOverAttack.median
 try{
  measured.damageOverAttack.median=savedMedian+0.01
  assert.equal(projectV41WilliamsLowStar(raw,unit,2).reason,'unverified-williams-low-star-donor')
 } finally { measured.damageOverAttack.median=savedMedian }
 assert.ok(projectV41WilliamsLowStar(raw,unit,2).receipt)
 const dictRow=rowOf(500742),saved={dr:dictRow.dr,ml:dictRow.ml,iv:dictRow.iv}
 try{
  dictRow.dr=1.71
  assert.equal(projectV41WilliamsLowStar(raw,unit,2).reason,'unverified-williams-low-star-source')
  dictRow.dr=saved.dr;dictRow.ml=saved.ml+1
  assert.equal(projectV41WilliamsLowStar(raw,unit,2).reason,'unverified-williams-low-star-source')
  dictRow.ml=saved.ml;dictRow.iv=1351
  assert.equal(projectV41WilliamsLowStar(raw,unit,2).reason,'unverified-williams-low-star-source')
  dictRow.iv=saved.iv;dictRow.extra=1
  assert.equal(projectV41WilliamsLowStar(raw,unit,2).reason,'unverified-williams-low-star-source')
 } finally { dictRow.dr=saved.dr;dictRow.ml=saved.ml;dictRow.iv=saved.iv;delete dictRow.extra }
 assert.ok(projectV41WilliamsLowStar(raw,unit,2).receipt)
 const fiveRow=rowOf(FIVE),savedFive=fiveRow.dr
 try{
  fiveRow.dr=3.71
  assert.equal(projectV41WilliamsLowStar(raw,unit,2).reason,'unverified-williams-low-star-source')
 } finally { fiveRow.dr=savedFive }
 assert.ok(projectV41WilliamsLowStar(raw,unit,2).receipt)
})

test('schedule status includes the projected low-star normal; omitted without it',()=>{
 const f=fixture({star:2})
 const admitted=run(f)
 const sched=simulationScheduleStatus([f.p[0],f.p[1]],admitted.engineExperiment)
 assert.equal(sched[0][2].scheduled,true)
 assert.equal(sched[0][2].omitted.includes(500742),false)
 const g=fixture({star:2,rank:6})
 const abstain=run(g)
 const sched2=simulationScheduleStatus([g.p[0],g.p[1]],abstain.engineExperiment)
 assert.equal(sched2[0][2].omitted.includes(500742),true)
})

for(const lang of ['en','de','zh']) test('notes are complete for low tiers: '+lang,()=>{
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
  const lines=williamsLowStarNotes(applied,lang)
  assert.ok(lines.length>0)
  const injected=v41WilliamsOverwhelmNotes(applied,lang)
  assert.ok(injected.includes(lines[0]),'UI note injection must include the low-star line')
  assert.match(injected.find(s=>re[lang].test(s))??'',re[lang])
  const targetRe={en:/Target selection inherits the five-star 500745 target rule \(odd 1 \/ even 2\)/,
   de:/Die Zielauswahl übernimmt die Zielregel des 5-Sterne-Angriffs 500745 \(ungerade 1 \/ gerade 2\)/,
   zh:/目标选择沿用五星 500745 的目标规则（奇数位 1 \/ 偶数位 2）/}[lang]
  assert.match(injected.find(s=>targetRe.test(s))??'',targetRe)
 }
 assert.deepEqual(williamsLowStarNotes(run(fixture({star:5})).engineExperiment.applied,lang),[])
})

test('receipt validator rejects tampered shapes',()=>{
 const rc=receipt(run(fixture({star:2})),0)
 assert.equal(isWilliamsLowStarReceipt(rc),true)
 for(const tamper of [
  {kind:'carlie-low-star-normal'},
  {skillId:500745},
  {skillId:500743,star:3,skillLv:10},
  {star:3},
  {skillLv:6},
  {weapon:0},
  {weapon:31},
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
 ]) assert.equal(isWilliamsLowStarReceipt({...rc,...tamper}),false,JSON.stringify(tamper))
})

test('both sides and mixed five-star keep isolated receipts',()=>{
 const low=fixture({star:0,side:0}),high=fixture({star:4,side:1})
 const pair={p:[low.p[0],high.p[1]],r:[low.r,high.r]}
 const res=run({...low,p:pair.p},{openedReports:pair.r})
 assert.equal(receipt(res,0)?.skillId,500740);assert.equal(receipt(res,0)?.star,0)
 assert.equal(receipt(res,1)?.skillId,500744);assert.equal(receipt(res,1)?.star,4)
 assert.deepEqual(parentHits(res,500740,0).slice(0,2).map(e=>e.t),[1350,2700])
 assert.deepEqual(parentHits(res,500744,1).slice(0,2).map(e=>e.t),[1350,2700])
 const five=fixture({star:5,side:1})
 const mixed={p:[low.p[0],five.p[1]],r:[low.r,five.r]}
 const out=run({...low,p:mixed.p},{openedReports:mixed.r})
 assert.equal(receipt(out,0)?.skillId,500740)
 assert.equal(receipt(out,1),undefined)
 assert.equal(out.engineExperiment.applied.some(r=>r.kind==='williams-low-star-normal'&&r.side===1),false)
 assert.equal(parentHits(out,FIVE,1)[0].t,1350)
 assert.ok(parentHits(out,FIVE,1)[0].hits[0].damage>0)
 assert.equal(parentHits(out,500740,0)[0].t,1350)
})

test('base 500700-500705 and other EW families 500750/500770/500780 are untouched',()=>{
 for(const star of [0,1,2,3,4,5]){
  const id=500700+star,baseRow=rowOf(id),f=fixture({star,rows:[[id,baseRow.ml,1]]})
  const res=run(f)
  assert.equal(receipt(res,0),undefined,'base '+id)
  assert.equal(res.engineExperiment.applied.some(isWilliamsLowStarReceipt),false,'base '+id)
  assert.deepEqual(res.trace,simulate4(...f.p,model,1,{trace:true}).trace,'base '+id)
  const raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
  assert.equal(projectV41WilliamsLowStar(raw,unit,2).receipt,null,'base '+id)
 }
 for(const id of [500750,500755,500770,500775]){
  const r=rowOf(id),star=r.s??0
  const f=fixture({star,rows:[[id,r.ml,1]]})
  const res=run(f)
  assert.equal(receipt(res,0),undefined,id+' low-star receipt')
  assert.equal(res.engineExperiment.applied.some(isWilliamsLowStarReceipt),false,id)
  assert.deepEqual(res.trace,simulate4(...f.p,model,1,{trace:true}).trace,id)
  const raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
  assert.equal(projectV41WilliamsLowStar(raw,unit,2).receipt,null,id)
 }
 // Existing 500780 suppression still removes only the inert child; no low-star receipt.
 const f=fixture({star:5,ew:10,rows:[[FIVE,30,1],[500780,1,2]]})
 const res=run(f)
 assert.equal(res.engineExperiment.applied.some(isWilliamsLowStarReceipt),false)
 assert.equal(res.engineExperiment.applied.some(r=>r.kind==='williams-overwhelm-clock-suppression'),true)
 assert.equal(res.trace.some(e=>e.skillId===500780),false)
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
 assert.ok(run(f).trace.some(e=>e.skillId===TIERS[4].parent&&e.t===1350))
 assert.deepEqual(simulate4WithEngine(...f.p,model,1,{engineVersion:'v4',trace:true}),
  simulate4(...f.p,model,1,{engineVersion:'v4',trace:true}))
})

test('low-star guard: old 500705 and new 500742 competing replacement parents abstain',()=>{
 const t=TIERS[2]
 const f=fixture({star:2,rows:[[t.parent,t.lv,1],[500705,30,2]]})
 const res=run(f)
 assert.equal(receipt(res,0),undefined)
 assert.equal(res.engineExperiment.applied.some(isWilliamsLowStarReceipt),false)
 const stock=simulate4(...f.p,model,1,{trace:true})
 assert.deepEqual(res.trace,stock.trace)
})

test('low-star guard: Lv0 original actor abstains to stock',()=>{
 const f=fixture({star:2,heroLevel:0})
 const res=run(f)
 assert.equal(receipt(res,0),undefined)
 assert.equal(res.engineExperiment.applied.some(isWilliamsLowStarReceipt),false)
 const stock=simulate4(...f.p,model,1,{trace:true})
 assert.deepEqual(res.trace,stock.trace)
})

test('low-star guard: carry slot99 abstains; canonical slot1 still projects',()=>{
 const f=fixture({star:2,rows:[[TIERS[2].parent,TIERS[2].lv,99]]})
 const res=run(f)
 assert.equal(receipt(res,0),undefined)
 assert.equal(res.engineExperiment.applied.some(isWilliamsLowStarReceipt),false)
 const stock=simulate4(...f.p,model,1,{trace:true})
 assert.deepEqual(res.trace,stock.trace)
 assert.ok(receipt(run(fixture({star:2})),0),'legal slot1 control must project')
})

test('low-star guard: tampered factor 99 fails receipt math and never displays 9900%',()=>{
 const rc=receipt(run(fixture({star:2})),0)
 assert.ok(rc)
 const tampered={...rc,damageRatioFactor:99,damageRatio:rc.donorRatio*99}
 assert.equal(isWilliamsLowStarReceipt(tampered),false)
 assert.equal(isWilliamsLowStarReceipt({...rc,damageRatio:rc.damageRatio*1.5}),false)
 for(const lang of ['en','de','zh'])assert.equal(williamsLowStarNotes([tampered],lang).length,0)
})

test('low-star guard: four-star estimate is disclosed as a fixed reference, not level coverage',()=>{
 const ratios=[]
 for(const level of [1,5,10,20]){
  const res=run(fixture({star:4,level})),rc=receipt(res,0)
  assert.ok(rc,'star 4 Lv.'+level)
  ratios.push(rc.damageRatio)
  for(const lang of ['en','de','zh']){
   const lines=williamsLowStarNotes(res.engineExperiment.applied,lang)
   assert.ok(lines.length>0)
   const re={en:/fixed star-tier reference value/i,de:/fester Sternen-Referenzwert/i,zh:/固定星级参考值/}[lang]
   assert.match(lines[0],re)
  }
 }
 assert.equal(new Set(ratios).size,1)
})
