import test from 'node:test'
import assert from 'node:assert/strict'
import {make,carry,identity,scalar,speed,float} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {builtinModel4,simulate4,loadoutOf,lineUp4} from '../src/sim4.js'
import {heroSkills} from '../src/dict/heroskills.js'
import {skillOf} from '../src/skillmodel.js'
import {skillName} from '../src/dict/skillnames.js'
import {isLuciusKnightsSpiritReceipt,luciusKnightsSpiritNotes,luciusKnightsSpiritMarkers,projectV41LuciusKnightsSpirit} from '../src/sim41-lucius-knights-spirit-ii.js'
import {simulationScheduleStatus,v41LuciusKnightsSpiritNotes} from '../src/sim41-basic-star-output.js'

const HERO=50021,FIVE=502115,STAT=76052
const ids=[50006,50009,50022,50021,50014,50010,50016,50017,50014,50012]
const model={...builtinModel4,buffs:1,shields:1,counter:0,defScale:0,scale:0,spread:0,seed:11,cap:78}
const sourceRows=heroSkills[HERO].skills
const rowOf=id=>sourceRows.find(s=>s.id===id)
// Tier table comes from the real dictionary rows, not from memory.
const TIERS={}
for(const id of [502110,502111,502112,502113,502114,502115]){
 const r=rowOf(id)
 TIERS[r.s??0]={rank:r.nr,parent:id,lv:r.ml,ml:r.ml,markers:String(r.bf).split('|').map(Number)}
}
const PRIMARY_SLOTS=[[1,4],[2,3],[3,5],[4,3],[5,2]]
const EXTRA_SLOTS=[[1,2],[2,1],[3,5],[4,1],[5,2]]
function fixture({side=0,star=2,level=null,rank=null,rows=null,slot=3,ew=0,heroLevel=150}={}){
 const t=TIERS[star]
 if(!t)throw new RangeError('fixture: unknown star '+star)
 const j=side*5+slot-1,lv=level??t.lv
 const list=rows??[[t.parent,lv,2]]
 const bytes=make({j,heroId:HERO,unitIds:ids,mode:8,rank:rank??t.rank,opening:identity(ew,0,0),
  hpOffset:10000000,fields:scalar(2,heroLevel),carries:list.flatMap(s=>carry(...s)),effect:speed(float(2,1000),50015)})
 const r=read(bytes,{openingWire:true}),p=r.sides.map((_,k)=>toPlayer(r,k))
 return {r,p,side,slot,ew}
}
const run=(f,opts={},m=model,n=1)=>simulate4WithEngine(...f.p,m,n,
 {engineVersion:'v4.1',trace:true,openedReports:[f.r,f.r],...opts})
const receipt=(x,side=0)=>x.engineExperiment?.applied?.find(t=>t.kind==='lucius-base-low-star-tactic'&&t.side===side)
const asEntries=map=>[...map]

test('declared dictionary rows give real tiers; 502115 is the fitted donor',()=>{
 assert.deepEqual(Object.keys(TIERS).map(Number).sort((a,b)=>a-b),[0,1,2,3,4,5])
 for(const [star,t] of Object.entries(TIERS)){
  const r=rowOf(t.parent)
  assert.equal(r.g,502110)
  assert.equal(r.s??0,Number(star))
  assert.equal(r.nr,t.rank)
  assert.equal(r.ml,t.ml)
  assert.equal(r.dr,1,'every tier declares dr 1: no per-star amount exists')
  assert.equal(r.at,2);assert.equal(r.iv,10000);assert.equal(r.cd,10000)
  assert.equal(r.rg,40);assert.equal(r.pr,2);assert.equal(r.dt,4)
  if(Number(star)!==5)assert.deepEqual(luciusKnightsSpiritMarkers(t.parent),t.markers)
 }
 assert.deepEqual(TIERS[0].markers,[502110])
 assert.deepEqual(TIERS[1].markers,[502111])
 assert.deepEqual(TIERS[2].markers,[502112,502116])
 assert.deepEqual(TIERS[3].markers,[502113,502117])
 assert.deepEqual(TIERS[4].markers,[502114,502118])
 assert.deepEqual(TIERS[5].markers,[502115,502119])
 assert.equal(luciusKnightsSpiritMarkers(FIVE),null,'the five-star donor is never projected')
 assert.equal(luciusKnightsSpiritMarkers(502150),null)
 assert.equal(luciusKnightsSpiritMarkers(undefined),null)
 assert.equal(skillName(502112,'en'),"Knight's Spirit")
 assert.equal(skillName(502112,'zh'),'骑士精神')
 assert.equal(skillName(502112,'de'),'Ritterlichkeit')
 for(const id of [502110,502111,502112,502113,502114])assert.equal(skillOf(id),null,'no fitted lower-star row')
 const measured=skillOf(FIVE)
 assert.deepEqual(measured.heroes,[HERO])
 assert.equal(measured.firstCastMs,9090)
 assert.equal(measured.buffs['502115'].durationMs,17490)
 assert.equal(measured.buffs['502115'].effects[STAT].value,0.1561)
 assert.equal(measured.buffs['502119'].durationMs,17477)
 assert.equal(measured.buffs['502119'].effects[STAT].value,0.15)
 const donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 assert.equal(donor.id,FIVE);assert.equal(donor.at,9090);assert.equal(donor.every,10000)
 assert.equal(donor.ratio,0);assert.equal(donor.enemyCount,0);assert.equal(donor.rule,null);assert.equal(donor.shield,null)
 assert.equal(donor.buffs.length,2)
})

test('five-star 502115 is untouched: no low-star receipt, V4.1 equals V4',()=>{
 const f=fixture({star:5})
 const raw=f.p[0].heroes[2]
 assert.equal(raw.star,26)
 assert.deepEqual(raw.skills,[{skillId:FIVE,skillLv:30,slot:2}])
 const v41=run(f),v4=run(f,{engineVersion:'v4'})
 assert.equal(receipt(v41,0),undefined)
 assert.equal(v41.engineExperiment.applied.some(isLuciusKnightsSpiritReceipt),false)
 assert.deepEqual(v41.trace,v4.trace)
})

for(const star of [0,1,2,3,4])test('tier '+star+': real rank, declared markers, fitted amounts, no extra lane below two stars',()=>{
 const t=TIERS[star],f=fixture({star}),raw=f.p[0].heroes[2]
 assert.equal(raw.star,t.rank)
 assert.deepEqual(raw.skills,[{skillId:t.parent,skillLv:t.lv,slot:2}])
 assert.equal(raw.weapon,0)
 const res=run(f),rc=receipt(res,0)
 assert.ok(rc,'expected low-star receipt')
 assert.equal(isLuciusKnightsSpiritReceipt(rc),true)
 assert.equal(rc.skillId,t.parent);assert.equal(rc.star,star);assert.equal(rc.skillLv,t.lv)
 assert.equal(rc.slot,3)
 assert.deepEqual(rc.markers,t.markers)
 assert.equal(rc.primaryValue,0.1561)
 assert.equal(rc.extraValue,t.markers.length===2?0.15:null)
 assert.equal(rc.clockMs,10000);assert.equal(rc.firstCastMs,9090)
 assert.equal(rc.evidence,'skill-table-estimate');assert.equal(rc.reportVerified,false)
 assert.equal(rc.sourceVersion,'1.0.328')
 assert.match(rc.sourceNote,/declared source rows carry dr 1 at every tier/)
 assert.match(rc.sourceNote,/Skill-table estimate, not report-confirmed/)
 // The carried lower-star skill is no longer reported as omitted.
 const status=simulationScheduleStatus([f.p[0],f.p[1]],res.engineExperiment)
 assert.equal(status[0][2].omitted.includes(t.parent),false)
})

test('projection adds exactly one tactic with donor cadence, recipients and declared marker ids',()=>{
 for(const star of [0,2,4]){
  const t=TIERS[star],f=fixture({star})
  const rawHero=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
  assert.equal(unit.skills.length,0,'the lower-star tactic has no stock compile')
  const out=projectV41LuciusKnightsSpirit(rawHero,unit,2)
  assert.ok(out.receipt);assert.equal(out.reason,null)
  assert.equal(out.unit.skills.length,1)
  const ps=out.unit.skills[0],donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
  assert.equal(ps.id,t.parent);assert.equal(ps.at,9090);assert.equal(ps.every,10000)
  assert.equal(ps.ratio,0);assert.equal(ps.enemyCount,0);assert.equal(ps.rule,null);assert.equal(ps.shield,null)
  assert.deepEqual(ps.state,donor.state)
  assert.equal(ps.buffs.length,t.markers.length)
  assert.deepEqual(ps.buffs.map(b=>b.id),t.markers)
  assert.deepEqual(asEntries(ps.buffs[0].slots),PRIMARY_SLOTS)
  assert.deepEqual(asEntries(ps.buffs[0].effects),[[STAT,0.1561]])
  assert.equal(ps.buffs[0].every,17490);assert.equal(ps.buffs[0].count,5)
  if(t.markers.length===2){
   assert.deepEqual(asEntries(ps.buffs[1].slots),EXTRA_SLOTS)
   assert.deepEqual(asEntries(ps.buffs[1].effects),[[STAT,0.15]])
   assert.equal(ps.buffs[1].every,17477);assert.equal(ps.buffs[1].count,2)
  }
  const again=projectV41LuciusKnightsSpirit(rawHero,out.unit,2)
  assert.equal(again.receipt,null)
  assert.equal(again.reason,'lucius-knights-spirit-parent-already-scheduled')
 }
})

test('unverified lower-star carries abstain to the stock forecast with explicit reasons',()=>{
 const t2=TIERS[2],t3=TIERS[3]
 const cases=[
  ['competing-low-parents',{star:2,rows:[[t2.parent,t2.lv,2],[t3.parent,t3.lv,3]]},'missing-or-competing-lucius-knights-spirit-low-star-parent'],
  ['low-plus-five',{star:2,rows:[[t2.parent,t2.lv,2],[FIVE,30,3]]},'missing-or-competing-lucius-knights-spirit-low-star-parent'],
  ['five-only',{star:5},'missing-or-competing-lucius-knights-spirit-low-star-parent'],
  ['no-parent',{star:2,rows:[[502130,1,2]]},'missing-or-competing-lucius-knights-spirit-low-star-parent'],
  ['ew-family-carried',{star:2,rows:[[t2.parent,t2.lv,2],[502155,30,3]]},'missing-or-competing-lucius-knights-spirit-low-star-parent'],
  ['duplicate-parent-skill',{star:2,rows:[[t2.parent,t2.lv,2],[t2.parent,t2.lv,3]]},'unverified-lucius-knights-spirit-low-star-carry'],
  ['unknown-carry',{star:2,rows:[[t2.parent,t2.lv,2],[999999,1,3]]},'unverified-lucius-knights-spirit-low-star-carry'],
  ['duplicate-slot',{star:2,rows:[[t2.parent,t2.lv,2],[502130,1,2]]},'unverified-lucius-knights-spirit-low-star-carry'],
  ['zero-skill-level',{star:2,rows:[[t2.parent,0,2]]},'unverified-lucius-knights-spirit-low-star-carry'],
  ['empty-carry',{star:2,rows:[]},'unverified-lucius-knights-spirit-low-star-carry'],
  ['wrong-carry-slot',{star:2,rows:[[t2.parent,t2.lv,1]]},'unverified-lucius-knights-spirit-low-star-carry'],
  ['too-high-level-2star',{star:2,level:6},'unverified-lucius-knights-spirit-skill-level'],
  ['too-high-level-0star',{star:0,level:2},'unverified-lucius-knights-spirit-skill-level'],
  ['too-high-level-4star',{star:4,level:21},'unverified-lucius-knights-spirit-skill-level'],
  ['wrong-rank-low',{star:2,rank:6},'unverified-lucius-knights-spirit-rank'],
  ['wrong-rank-high',{star:3,rank:21},'unverified-lucius-knights-spirit-rank'],
  ['zero-star-rank-low',{star:0,rank:0},'unverified-lucius-knights-spirit-rank'],
  ['weapon-10',{star:2,ew:10},'unverified-lucius-knights-spirit-weapon'],
  ['weapon-30',{star:2,ew:30},'unverified-lucius-knights-spirit-weapon'],
 ]
 for(const [name,opts,expected] of cases){
  const f=fixture(opts)
  const raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
  const out=projectV41LuciusKnightsSpirit(raw,unit,2)
  assert.equal(out.receipt,null,name)
  assert.equal(out.unit,unit,name)
  assert.equal(out.reason,expected,name)
  const res=run(f)
  assert.equal(receipt(res,0),undefined,name)
  assert.equal(res.engineExperiment.applied.some(isLuciusKnightsSpiritReceipt),false,name)
  const stock=simulate4(...f.p,model,1,{trace:true})
  assert.deepEqual(res.trace,stock.trace,name)
  const status=simulationScheduleStatus([f.p[0],f.p[1]],res.engineExperiment)
  const carried=raw.skills?.find(s=>s.skillId>=502110&&s.skillId<=502114)?.skillId
  if(carried)assert.equal(status[0][2].omitted.includes(carried),true,name)
 }
 // Actor mismatches fail closed with the actor reason.
 const f=fixture({star:2}),raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
 const actor=[
  [raw,unit,0],[raw,{...unit,army:'missile'},2],[raw,{...unit,gorilla:true},2],
  [raw,{...unit,target:false},2],[raw,{...unit,hp:unit.hp+1},2],[raw,{...unit,attack:0},2],
  [raw,{...unit,slot:0},2],[raw,{...unit,slot:6},2],[{...raw,id:50006},unit,2],
  [{...raw,unitType:4},unit,2],[{...raw,level:0},unit,2],
 ]
 for(const [r,u,i] of actor)
  assert.equal(projectV41LuciusKnightsSpirit(r,u,i).reason,'unverified-lucius-knights-spirit-actor')
 // A tampered receipt is rejected by the predicate.
 const f2=fixture({star:2}),rc=receipt(run(f2),0)
 for(const patch of [{primaryValue:0.2},{extraValue:0.2},{markers:[502112]},{clockMs:9090},{firstCastMs:10000},
  {skillLv:6},{star:3},{sourceNote:'x'},{reportVerified:true},{evidence:'report'}]){
  assert.equal(isLuciusKnightsSpiritReceipt({...rc,...patch}),false,JSON.stringify(patch))
 }
 assert.equal(isLuciusKnightsSpiritReceipt(rc),true)
})

test('buffs-off keeps the stock forecast',()=>{
 const f=fixture({star:2}),res=run(f,{},{...model,buffs:0})
 assert.equal(receipt(res,0),undefined)
 assert.deepEqual(res.trace,simulate4(...f.p,{...model,buffs:0},1,{trace:true}).trace)
})

test('rule notes are localized and disclose the five-star inheritance',()=>{
 const f=fixture({star:2}),rc=receipt(run(f),0)
 for(const lang of ['en','de','zh']){
  const notes=luciusKnightsSpiritNotes([rc],lang)
  assert.equal(notes.length,1,lang)
  assert.match(notes[0],new RegExp('^A '+(lang==='zh'?'卢修斯':lang==='de'?'Lucius':'Lucius')+' · '),lang)
  assert.match(notes[0],/15\.61/,lang)
  assert.match(notes[0],/15/,lang)
  assert.deepEqual(v41LuciusKnightsSpiritNotes([rc],lang),notes,lang)
 }
 assert.match(luciusKnightsSpiritNotes([rc],'en')[0],/skill-table estimate/)
 assert.match(luciusKnightsSpiritNotes([rc],'zh')[0],/技能表估算/)
 assert.match(luciusKnightsSpiritNotes([rc],'de')[0],/Schätzung aus der Skilltabelle/)
 assert.deepEqual(luciusKnightsSpiritNotes([{...rc,kind:'other'}],'en'),[])
 assert.deepEqual(luciusKnightsSpiritNotes(null,'en'),[])
})
