import test from 'node:test'
import assert from 'node:assert/strict'
import {make,carry,identity,scalar,speed,float} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {builtinModel4,loadoutOf,lineUp4} from '../src/sim4.js'
import {heroSkills} from '../src/dict/heroskills.js'
import {heroes} from '../src/dict/heroes.js'
import {skillModel} from '../src/dict/skillmodel.js'
import {skillOf} from '../src/skillmodel.js'
import {skillName} from '../src/dict/skillnames.js'
import {hasMcGregorFittedDamageModel,isMcGregorLowStarReceipt,mcgregorLowStarNotes,mcgregorLowStarFactor,projectV41McGregorLowStar} from '../src/sim41-mcgregor-low-star.js'
import {simulationScheduleStatus,v41McGregorLowStarNotes} from '../src/sim41-basic-star-output.js'

const HERO=50013,FIVE=501345,FIVE_DR=3.7,FIVE_RATIO=0.6519884180315648
const ids=[50009,50022,50021,50014,50010,50016,50017,50014,50012,50008]
const model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,seed:11,cap:78}
// Tier table comes from the real dictionary rows, not from memory: declared
// dr 1/1.3/1.7/2.2/2.85 for 501340-501344 against five-star dr 3.7. Tiers
// replace, never sum; 501345 is the fitted five-star donor.
const sourceRows=heroSkills[HERO].skills
const rowOf=id=>sourceRows.find(s=>s.id===id)
const TIERS={}
for(const id of [501340,501341,501342,501343,501344,501345]){
 const r=rowOf(id)
 TIERS[r.s??0]={rank:r.nr,parent:id,lv:r.ml,ml:r.ml,dr:r.dr}
}
const near=(a,b)=>Math.abs(a-b)<=1e-12
const BASE_KEYS=['id','g','ml','nr','at','iv','cd','na','dr','rg','pr','dt','oc']
function fixture({side=0,star=0,level=null,rank=null,rows=null,slot=3,ew=1,heroLevel=150}={}){
 const t=TIERS[star]
 if(!t)throw new RangeError('fixture: unknown star '+star)
 const j=side*5+slot-1,lv=level??t.lv
 const list=rows??[[t.parent,lv,1]]
 const bytes=make({j,heroId:HERO,unitIds:ids,mode:8,rank:rank??t.rank,opening:identity(ew,0,0),
  hpOffset:10000000,fields:scalar(2,heroLevel),carries:list.flatMap(s=>carry(...s)),effect:speed(float(2,1000),50015)})
 const r=read(bytes,{openingWire:true}),p=r.sides.map((_,k)=>toPlayer(r,k))
 return {r,p,side,slot,ew,parent:t.parent}
}
const run=(f,opts={},m=model,n=1)=>simulate4WithEngine(...f.p,m,n,
 {engineVersion:'v4.1',trace:true,openedReports:[f.r,f.r],...opts})
const receipt=(x,side=0)=>x.engineExperiment?.applied?.find(t=>t.kind==='mcgregor-low-star-normal'&&t.side===side)
const events=(res,skillId,side=0)=>res.trace.filter(e=>e.side===side&&e.heroId===HERO&&e.skillId===skillId)
const direct=(f,{raw,unit,index}={})=>projectV41McGregorLowStar(raw??f.p[f.side].heroes[f.slot-1],
 unit??lineUp4(f.p[f.side])[f.slot-1],index??f.slot-1)

test('declared dictionary rows give real tiers; 501345 is the fitted donor; no lower-star row has a fitted model',()=>{
 assert.equal(FIVE_DR,3.7)
 assert.deepEqual(Object.keys(TIERS).map(Number).sort((a,b)=>a-b),[0,1,2,3,4,5])
 for(const [star,t] of Object.entries(TIERS)){
  const r=rowOf(t.parent)
  assert.equal(r.g,501340)
  assert.equal(r.s??0,Number(star))
  assert.equal(r.nr,t.rank)
  assert.equal(r.ml,t.ml)
  assert.equal(r.dr,t.dr)
  assert.equal(r.at,1);assert.equal(r.iv,1350);assert.equal(r.cd,1350);assert.equal(r.na,1)
  assert.equal(r.rg,40);assert.equal(r.pr,1);assert.equal(r.dt,1);assert.equal(r.oc,'1')
  // The pinned rows carry no dp, bf or child field; an exact key set keeps
  // any future source change a fail-closed abstention instead of a silent read.
  const keys=Number(star)===0?BASE_KEYS:[...BASE_KEYS,'s']
  assert.deepEqual(Reflect.ownKeys(r).sort(),[...keys].sort(),String(t.parent))
  assert.equal(r.dp,undefined);assert.equal(r.bf,undefined)
 }
 assert.deepEqual([...new Set(Object.values(TIERS).map(t=>t.dr))].sort((a,b)=>a-b),[1,1.3,1.7,2.2,2.85,3.7])
 assert.equal(TIERS[4].parent,501344);assert.equal(TIERS[4].rank,21);assert.equal(TIERS[4].lv,20);assert.equal(TIERS[4].ml,20)
 assert.equal(TIERS[5].parent,FIVE);assert.equal(TIERS[5].rank,26);assert.equal(TIERS[5].lv,30);assert.equal(TIERS[5].ml,30)
 assert.equal(heroes[HERO].name,'McGregor')
 assert.equal(heroes[HERO].zh,'麦格雷戈')
 assert.equal(skillName(501342,'en'),'Relentless Assault')
 assert.equal(skillName(501342,'de'),'Unerbittlicher Angriff')
 assert.equal(skillName(501342,'zh'),'陷阵之志')
 const measured=skillOf(FIVE)
 assert.deepEqual(measured.heroes,[HERO])
 assert.equal(measured.intervalMs,1350)
 assert.equal(measured.firstCastMs,1350)
 assert.equal(measured.damageOverAttack.n,754)
 assert.equal(measured.damageOverAttack.median,0.6965)
 const donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 assert.equal(donor.id,FIVE);assert.equal(donor.ratio,FIVE_RATIO)
 assert.equal(donor.at,1350);assert.equal(donor.every,1350);assert.equal(donor.enemyCount,1)
 assert.equal(donor.rule,null)
 assert.equal(donor.shield,null);assert.deepEqual(donor.buffs,[])
 assert.deepEqual(donor.slots,{1:36,2:32,3:16,4:25,5:5});assert.equal(donor.gorilla,33)
 assert.deepEqual(donor.state,{dealt:1.0853,taken:0.401,staticDealt:1.2986,countered:0.28})
 assert.equal(mcgregorLowStarFactor(FIVE),null)
 assert.equal(mcgregorLowStarFactor(501300),null)
 assert.equal(mcgregorLowStarFactor(501370),null)
 assert.equal(mcgregorLowStarFactor(501375),null)
 assert.equal(mcgregorLowStarFactor(undefined),null)
 for(const [star,t] of Object.entries(TIERS)){
  if(Number(star)===5)continue
  assert.ok(near(mcgregorLowStarFactor(t.parent),t.dr/FIVE_DR),star)
 }
 for(const id of [501340,501341,501342,501343,501344]){
  assert.equal(skillModel[String(id)],undefined,String(id))
  assert.equal(skillOf(id),null,String(id))
  assert.equal(hasMcGregorFittedDamageModel(id),false,String(id))
 }
 assert.equal(hasMcGregorFittedDamageModel(FIVE),true)
})

test('every lower-star tier projects on both sides, casts with damage at the declared 1350 ms clock, and stays absent in V4',()=>{
 let positive=0
 for(const star of [0,1,2,3,4])for(const side of [0,1]){
  const f=fixture({star,side}),t=TIERS[star]
  const trial=direct(f)
  assert.ok(trial.receipt,[t.parent,side].join(':'))
  const factor=t.dr/FIVE_DR
  assert.equal(trial.receipt.skillId,t.parent)
  assert.equal(trial.receipt.star,star)
  assert.equal(trial.receipt.skillLv,t.lv)
  assert.equal(trial.receipt.weapon,1)
  assert.equal(trial.receipt.clockMs,1350)
  assert.equal(trial.receipt.damageRatioFactor,factor)
  assert.equal(trial.receipt.damageRatio,FIVE_RATIO*factor)
  assert.equal(trial.receipt.donorRatio,FIVE_RATIO)
  assert.equal(trial.receipt.parentScheduled,true)
  assert.equal(trial.receipt.evidence,'skill-table-estimate')
  assert.equal(trial.receipt.reportVerified,false)
  assert.equal(trial.receipt.sourceVersion,'1.0.328')
  const added=trial.unit.skills.find(s=>s.id===t.parent)
  assert.equal(added.at,1350);assert.equal(added.every,1350)
  assert.equal(added.ratio,FIVE_RATIO*factor)
  assert.equal(added.enemyCount,1);assert.equal(added.rule,null);assert.equal(added.shield,null)
  assert.deepEqual(added.buffs,[])
  const res=run(f),rc=receipt(res,side)
  assert.ok(rc,[t.parent,side].join(':'))
  assert.equal(isMcGregorLowStarReceipt({...rc,side}),true)
  const ev=events(res,t.parent,side)
  assert.ok(ev.some(e=>e.hits.some(h=>h.damage>0)),[t.parent,side].join(':'))
  assert.equal(ev[0].t,1350,'declared source clock, which is also the donor 1350 ms opening')
  const stock=simulate4WithEngine(...f.p,model,1,{engineVersion:'v4',trace:true})
  assert.equal(events(stock,t.parent,side).length,0)
  assert.ok(!stock.engineExperiment?.applied?.some(x=>x.kind==='mcgregor-low-star-normal'))
  positive++
 }
 assert.equal(positive,10)
})

test('replaced and competing families abstain, and the parent must sit in its canonical source slot',()=>{
 const f=fixture({star:2})
 const cases=[
  ['base-501300-carried',[[501342,5,1],[501302,5,2]],'missing-or-competing-mcgregor-low-star-parent'],
  ['ew30-501375-carried',[[501342,5,1],[501375,30,2]],'missing-or-competing-mcgregor-low-star-parent'],
  ['ew30-501370-carried',[[501342,5,1],[501370,1,2]],'missing-or-competing-mcgregor-low-star-parent'],
  ['two-parents',[[501342,5,1],[501343,10,2]],'missing-or-competing-mcgregor-low-star-parent'],
  ['five-star-parent',[[501345,30,1]],'missing-or-competing-mcgregor-low-star-parent'],
  ['no-parent',[[501355,30,1]],'missing-or-competing-mcgregor-low-star-parent'],
  ['wrong-parent-slot',[[501342,5,2]],'unverified-mcgregor-low-star-carry'],
  ['unknown-carry',[[501342,5,1],[999999,1,2]],'unverified-mcgregor-low-star-carry'],
  ['duplicate-slot',[[501342,5,1],[501355,30,1]],'unverified-mcgregor-low-star-carry'],
  ['duplicate-skill',[[501342,5,1],[501342,5,2]],'unverified-mcgregor-low-star-carry'],
  ['zero-skill-level',[[501342,0,1]],'unverified-mcgregor-low-star-carry'],
  ['slot-out-of-range',[[501342,5,9]],'unverified-mcgregor-low-star-carry'],
 ]
 for(const [name,rows,reason] of cases){
  const g=fixture({star:2,rows})
  const out=direct(g)
  assert.equal(out.receipt,null,name)
  assert.equal(out.reason,reason,name)
  assert.deepEqual(out.unit,lineUp4(g.p[g.side])[g.slot-1],name+' must not change the unit')
 }
 // The five-star family keeps its own native path and never gains a receipt.
 const five=fixture({star:5,rank:26,ew:20})
 assert.equal(direct(five).reason,'missing-or-competing-mcgregor-low-star-parent')
 const res=run(five)
 assert.equal(receipt(res,0),undefined)
 assert.ok(events(res,FIVE,0).some(e=>e.hits.some(h=>h.damage>0)))
 const stock=simulate4WithEngine(...five.p,model,1,{engineVersion:'v4',trace:true})
 assert.ok(events(stock,FIVE,0).some(e=>e.hits.some(h=>h.damage>0)))
})

test('the weapon gate admits EW1..EW29 only',()=>{
 const f=fixture({star:1})
 for(const ew of [1,15,29]){
  const g=fixture({star:1,ew})
  assert.ok(direct(g).receipt,'ew '+ew)
  assert.equal(direct(g).receipt.weapon,ew)
 }
 for(const [name,mutate] of [
  ['ew0',raw=>({...raw,weapon:0})],
  ['ew30',raw=>({...raw,weapon:30})],
  ['ew31',raw=>({...raw,weapon:31})],
  ['negative',raw=>({...raw,weapon:-1})],
  ['fractional',raw=>({...raw,weapon:1.5})],
  ['string',raw=>({...raw,weapon:'1'})],
  ['missing',raw=>{const r={...raw};delete r.weapon;return r}],
 ]){
  const out=direct(f,{raw:mutate(f.p[f.side].heroes[f.slot-1])})
  assert.equal(out.receipt,null,name)
  assert.equal(out.reason,'unverified-mcgregor-low-star-weapon',name)
 }
})

test('rank and skill level must match the declared tier',()=>{
 const f=fixture({star:2}),raw=f.p[f.side].heroes[f.slot-1]
 assert.ok(direct(f).receipt)
 assert.ok(direct(f,{raw:{...raw,star:11}}).receipt)
 assert.ok(direct(f,{raw:{...raw,star:15}}).receipt)
 for(const [name,star] of [['too-low',10],['too-high',16],['zero',0],['fractional',12.5],['string','12'],['beyond-tiers',26]]){
  const out=direct(f,{raw:{...raw,star}})
  assert.equal(out.receipt,null,name)
  assert.equal(out.reason,'unverified-mcgregor-low-star-rank',name)
 }
 const missing={...raw};delete missing.star
 assert.equal(direct(f,{raw:missing}).reason,'unverified-mcgregor-low-star-rank')
 // Declared ml for 501342 is 5; one level above abstains.
 const high=fixture({star:2,level:6})
 assert.equal(direct(high).reason,'unverified-mcgregor-low-star-skill-level')
 const low=fixture({star:2,level:1})
 assert.equal(low.p[low.side].heroes[low.slot-1].skills[0].skillLv,1)
 assert.ok(direct(low).receipt)
})

test('a contradictory original actor abstains',()=>{
 const f=fixture({star:3}),raw=f.p[f.side].heroes[f.slot-1],unit=lineUp4(f.p[f.side])[f.slot-1]
 const cases=[
  ['raw-id',{raw:{...raw,id:50006},unit}],
  ['unit-id',{raw,unit:{...unit,id:50006}}],
  ['army',{raw,unit:{...unit,army:'tank'}}],
  ['gorilla',{raw,unit:{...unit,gorilla:true}}],
  ['slot-index',{raw,unit,index:0}],
  ['slot-range',{raw,unit:{...unit,slot:9},index:8}],
  ['hp-mismatch',{raw,unit:{...unit,hp:unit.hp+1}}],
  ['untargetable',{raw,unit:{...unit,target:false}}],
  ['unit-type',{raw:{...raw,unitType:2},unit}],
  ['level-zero',{raw:{...raw,level:0},unit}],
  ['level-missing',{raw:(()=>{const r={...raw};delete r.level;return r})(),unit}],
  ['level-fractional',{raw:{...raw,level:150.5},unit}],
  ['hp-not-positive',{raw:{...raw,hp:0},unit:{...unit,hp:0}}],
 ]
 for(const [name,args] of cases){
  const out=direct(f,args)
  assert.equal(out.receipt,null,name)
  assert.equal(out.reason,'unverified-mcgregor-low-star-actor',name)
 }
})

test('source drift and donor drift fail closed',()=>{
 const f=fixture({star:1}),row=rowOf(501341)
 const withRow=(mutate,fn)=>{
  const snapshot={...row}
  try{ mutate(row); return fn() } finally { Object.assign(row,snapshot);for(const k of Object.keys(row))if(!(k in snapshot))delete row[k] }
 }
 withRow(r=>{r.dr=1.4},()=>assert.equal(direct(f).reason,'unverified-mcgregor-low-star-source'))
 withRow(r=>{r.iv=1000},()=>assert.equal(direct(f).reason,'unverified-mcgregor-low-star-source'))
 withRow(r=>{r.cd=1000},()=>assert.equal(direct(f).reason,'unverified-mcgregor-low-star-source'))
 withRow(r=>{r.na=0},()=>assert.equal(direct(f).reason,'unverified-mcgregor-low-star-source'))
 withRow(r=>{r.bf='501330'},()=>assert.equal(direct(f).reason,'unverified-mcgregor-low-star-source'))
 withRow(r=>{delete r.oc},()=>assert.equal(direct(f).reason,'unverified-mcgregor-low-star-source'))
 assert.ok(direct(f).receipt,'restored source must project again')
 // A lower-star row that gains a fitted damage model is no longer unmeasured.
 const had=Object.hasOwn(skillModel,'501341')
 try{
  skillModel['501341']={...skillOf(FIVE),damageOverAttack:{n:10,p25:0.5,median:0.6,p75:0.7}}
  assert.equal(hasMcGregorFittedDamageModel(501341),true)
  assert.equal(direct(f).reason,'unverified-mcgregor-low-star-source')
 } finally { if(had)skillModel['501341']=skillModel['501341']; else delete skillModel['501341'] }
 assert.ok(direct(f).receipt)
 // A drifted five-star donor abstains instead of projecting a new ratio.
 const five=skillModel[String(FIVE)],median=five.damageOverAttack.median
 try{
  five.damageOverAttack.median=1.5
  assert.equal(direct(f).reason,'unverified-mcgregor-low-star-donor')
 } finally { five.damageOverAttack.median=median }
 assert.ok(direct(f).receipt)
})

test('an already scheduled parent abstains',()=>{
 const f=fixture({star:4}),first=direct(f)
 assert.ok(first.receipt)
 assert.equal(direct(f,{unit:first.unit}).reason,'mcgregor-low-star-parent-already-scheduled')
 const unit=lineUp4(f.p[f.side])[f.slot-1]
 assert.equal(direct(f,{unit:{...unit,skills:[{id:FIVE}]}}).reason,'mcgregor-low-star-parent-already-scheduled')
 assert.equal(direct(f,{unit:{...unit,skills:[{id:501341}]}}).reason,'mcgregor-low-star-parent-already-scheduled')
 assert.equal(direct(f,{unit:{...unit,skills:[{id:501345}]}}).reason,'mcgregor-low-star-parent-already-scheduled')
 // A compiled EW30 501370-group skill is unreachable here: carrying one
 // alongside the parent is refused earlier by the raw-carry replacedGroups
 // guard, and the EW30 first-normal rule only retimes an existing skill.
})

test('receipt validation rejects tampering and the notes render in three languages',()=>{
 const f=fixture({star:3}),trial=direct(f)
 const rc={...trial.receipt,side:0}
 assert.equal(isMcGregorLowStarReceipt(rc),true)
 const pct=Math.round(rc.damageRatioFactor*10000)/100
 const tampers=[
  {kind:'other'},{heroId:50006},{side:2},{side:-1},{slot:0},{slot:6},{slot:2.5},
  {skillId:501345},{skillId:501300},{skillId:501370},{star:2},{star:4},
  {skillLv:0},{skillLv:11},{skillLv:1.5},
  {weapon:0},{weapon:30},{weapon:1.5},
  {damageRatioFactor:99},{damageRatioFactor:rc.damageRatioFactor+1e-9},
  {damageRatio:rc.damageRatio+1e-9},{damageRatio:0},
  {donorRatio:rc.donorRatio+1e-9},{clockMs:1000},{clockMs:1350.5},
  {parentScheduled:false},{evidence:'report-confirmed'},{reportVerified:true},
  {sourceVersion:'1.0.329'},{sourceNote:'short'},
 ]
 for(const tamper of tampers){
  const bad={...rc,...tamper}
  assert.equal(isMcGregorLowStarReceipt(bad),false,JSON.stringify(tamper))
  for(const lang of ['en','de','zh'])assert.equal(mcgregorLowStarNotes([bad],lang).length,0,JSON.stringify(tamper))
 }
 for(const lang of ['en','de','zh']){
  const lines=mcgregorLowStarNotes([rc],lang)
  assert.equal(lines.length,1,lang)
  const line=lines[0]
  assert.ok(line.startsWith('A '+(heroes[HERO][lang]??heroes[HERO].name)+' · '),lang)
  assert.ok(line.includes(skillName(rc.skillId,lang).replace(/<[^>]*>/g,'')),lang+' label')
  const head={
   en:'Star 3 normal (skill Lv.10): '+pct+'% of the five-star damage ratio',
   de:'Standardangriff mit 3 Sternen (Skill-Stufe 10): '+pct+' % des 5-Sterne-Schadensverhältnisses',
   zh:'3星普攻（技能等级10）：五星伤害系数的'+pct+'%',
  }[lang]
  assert.ok(line.includes(head),lang+' head: '+line)
  const scope={
   en:'the source front priority and the Fury 501330 marker are not modeled',
   de:'die vordere Priorität der Quelle und der Fury-Marker 501330 werden nicht modelliert',
   zh:'未模拟源表的前排优先与 Fury 501330 标记',
  }[lang]
  assert.ok(line.includes(scope),lang+' scope: '+line)
  const fixed={
   en:'Fixed star-tier reference value',
   de:'Fester Sternen-Referenzwert',
   zh:'固定星级参考值',
  }[lang]
  assert.ok(line.includes(fixed),lang+' fixed-reference disclosure')
  assert.deepEqual(v41McGregorLowStarNotes([rc],lang),lines,lang+' wrapper')
 }
 assert.deepEqual(mcgregorLowStarNotes([rc],'fr'),mcgregorLowStarNotes([rc],'en'))
 assert.deepEqual(mcgregorLowStarNotes(null,'en'),[])
 assert.deepEqual(mcgregorLowStarNotes([rc],'en').length,1)
})

test('the omission surface stops reporting the projected skill and the notes reach the rule list',()=>{
 const f=fixture({star:2})
 const res=run(f)
 const schedule=simulationScheduleStatus(f.p,res.engineExperiment)
 const entry=schedule[f.side][f.slot-1]
 assert.ok(entry.scheduled)
 assert.ok(!entry.omitted.includes(501342),'projected parent must not be reported as omitted')
 const before=simulationScheduleStatus(f.p,{effective:'v4',applied:[]})
 assert.ok(before[f.side][f.slot-1].omitted.includes(501342),'the stock engine still omits it')
 const applied=res.engineExperiment.applied
 assert.equal(v41McGregorLowStarNotes(applied,'en').length,1)
 assert.equal(v41McGregorLowStarNotes(applied,'de').length,1)
 assert.equal(v41McGregorLowStarNotes(applied,'zh').length,1)
})

test('the EW30 501370 family and the base 501300 family keep their own paths',()=>{
 const ew30=fixture({star:5,rank:26,ew:30,rows:[[501375,30,1]]})
 const res=run(ew30)
 assert.equal(receipt(res,0),undefined)
 assert.ok(events(res,501375,0).some(e=>e.hits.some(h=>h.damage>0)))
 const base=fixture({star:0,rank:1,ew:0,rows:[[501300,1,1]]})
 const out=run(base)
 assert.equal(receipt(out,0),undefined)
 // EW0 fails the weapon gate before the replacement-parent check.
 assert.equal(direct(base).reason,'unverified-mcgregor-low-star-weapon')
 const withWeapon=fixture({star:0,rank:1,ew:1,rows:[[501300,1,1]]})
 assert.equal(direct(withWeapon).reason,'missing-or-competing-mcgregor-low-star-parent')
})
