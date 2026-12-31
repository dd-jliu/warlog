import test from 'node:test'
import assert from 'node:assert/strict'
import {make,carry,identity,scalar,speed,float} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {builtinModel4,simulate4,loadoutOf,lineUp4} from '../src/sim4.js'
import {heroSkills} from '../src/dict/heroskills.js'
import {skillOf} from '../src/skillmodel.js'
import {skillName} from '../src/dict/skillnames.js'
import {isLuciusLowStarReceipt,luciusLowStarNotes,luciusLowStarFactor,projectV41LuciusLowStar} from '../src/sim41-lucius-low-star.js'
import {simulationScheduleStatus,v41LuciusLowStarNotes} from '../src/sim41-basic-star-output.js'
import {applyV41LuciusAidShieldWindow,isV41LuciusAidShieldWindow,lineUp41} from '../src/sim41-lucius-aid-shield-window.js'
import {openedLuciusAirOnlyScopes} from '../src/sim41-lucius-aircraft-scope.js'
import {isLuciusBasePrimaryCarry} from '../src/sim41-lucius-base-primary-window.js'

const HERO=50021,FIVE=502145
const ids=[50006,50009,50022,50021,50014,50010,50016,50017,50014,50012]
const model={...builtinModel4,buffs:1,shields:1,counter:0,defScale:0,scale:0,spread:0,seed:11,cap:78}
// Tier table comes from the real dictionary rows, not from memory: declared
// dr 1/1.3/1.7/2.2/2.85 for 502140-502144 against five-star dr 3.7. Tiers
// replace, never sum; 502145 is the fitted five-star donor.
const sourceRows=heroSkills[HERO].skills
const rowOf=id=>sourceRows.find(s=>s.id===id)
const TIERS={}
for(const id of [502140,502141,502142,502143,502144,502145]){
 const r=rowOf(id)
 TIERS[r.s??0]={rank:r.nr,parent:id,lv:r.ml,ml:r.ml,dr:r.dr}
}
const FIVE_DR=rowOf(FIVE).dr,FIVE_RATIO=0.5401745763361471
const near=(a,b)=>Math.abs(a-b)<=1e-12
function fixture({side=0,star=2,level=null,rank=null,rows=null,slot=3,ew=1,heroLevel=150}={}){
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
const receipt=(x,side=0)=>x.engineExperiment?.applied?.find(t=>t.kind==='lucius-low-star-normal'&&t.side===side)
const relative=(actual,expected)=>assert.ok(Math.abs(actual-expected)<=Math.max(1,Math.abs(expected))*1e-10,actual+' vs '+expected)
const parentHits=(res,skillId,side=0)=>res.trace.filter(e=>e.side===side&&e.heroId===HERO&&e.skillId===skillId&&e.hits.length)

let cachedDonor
function donorFirst(){
 if(cachedDonor!==undefined)return cachedDonor
 const hit=parentHits(run(fixture({star:5})),FIVE)[0].hits[0].damage
 cachedDonor=hit
 return hit
}

test('declared dictionary rows give real tiers; 502145 is the fitted donor',()=>{
 assert.equal(FIVE_DR,3.7)
 assert.deepEqual(Object.keys(TIERS).map(Number).sort((a,b)=>a-b),[0,1,2,3,4,5])
 for(const [star,t] of Object.entries(TIERS)){
  const r=rowOf(t.parent)
  assert.equal(r.g,502140)
  assert.equal(r.s??0,Number(star))
  assert.equal(r.nr,t.rank)
  assert.equal(r.ml,t.ml)
  assert.equal(r.dr,t.dr)
  assert.equal(r.at,1);assert.equal(r.iv,1000);assert.equal(r.cd,1000);assert.equal(r.na,1)
  assert.equal(r.rg,40);assert.equal(r.pr,1);assert.equal(r.dt,1);assert.equal(r.oc,'1')
  assert.deepEqual(r.dp,[[1.5392,0.0518],[2,0],[0.03,0],[3,0]])
 }
 assert.deepEqual([...new Set(Object.values(TIERS).map(t=>t.dr))].sort((a,b)=>a-b),[1,1.3,1.7,2.2,2.85,3.7])
 assert.equal(TIERS[4].parent,502144);assert.equal(TIERS[4].rank,21);assert.equal(TIERS[4].lv,20);assert.equal(TIERS[4].ml,20)
 assert.equal(TIERS[5].parent,FIVE);assert.equal(TIERS[5].rank,26);assert.equal(TIERS[5].lv,30);assert.equal(TIERS[5].ml,30)
 assert.equal(skillName(502142,'en'),'Lightning Triple Strike II')
 assert.equal(skillName(502142,'de'),'Dreifacher Blitzschlag II')
 assert.equal(skillName(502142,'zh'),'闪电三连击Ⅱ型')
 const measured=skillOf(FIVE)
 assert.deepEqual(measured.heroes,[HERO])
 assert.equal(measured.intervalMs,1000)
 assert.equal(measured.damageOverAttack.n,1826)
 assert.equal(measured.damageOverAttack.median,0.7014)
 assert.deepEqual(measured.targetRule,{name:'odd 1 / even 2',accuracy:0.593,n:1884})
 const donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 assert.equal(donor.id,FIVE);assert.equal(donor.ratio,FIVE_RATIO)
 assert.equal(donor.at,1000);assert.equal(donor.every,1000);assert.equal(donor.enemyCount,1)
 assert.equal(donor.rule,null)
 assert.equal(donor.shield,null);assert.deepEqual(donor.buffs,[])
 assert.deepEqual(donor.slots,{1:873,2:845,3:60,4:69,5:37});assert.equal(donor.gorilla,455)
 // dealt/taken are the refitted buffState (147-report pool); staticDealt/countered are unchanged.
 assert.deepEqual(donor.state,{dealt:1.0704,taken:0.4054,staticDealt:1.2357,countered:0.0745})
 assert.equal(luciusLowStarFactor(FIVE),null)
 assert.equal(luciusLowStarFactor(502100),null)
 assert.equal(luciusLowStarFactor(502180),null)
 assert.equal(luciusLowStarFactor(undefined),null)
 for(const [star,t] of Object.entries(TIERS)){
  if(Number(star)===5)continue
  assert.ok(near(luciusLowStarFactor(t.parent),t.dr/FIVE_DR),star)
 }
})

test('five-star 502145 is untouched: fitted ratio final, no low-star receipt, V4.1 equals V4',()=>{
 const f=fixture({star:5})
 const raw=f.p[0].heroes[2]
 assert.equal(raw.star,26)
 assert.deepEqual(raw.skills,[{skillId:FIVE,skillLv:30,slot:1}])
 assert.equal(raw.weapon,1)
 const v41=run(f),v4=run(f,{engineVersion:'v4'})
 assert.equal(receipt(v41,0),undefined)
 assert.equal(v41.engineExperiment.applied.some(isLuciusLowStarReceipt),false)
 assert.deepEqual(v41.trace,v4.trace)
 const a=parentHits(v41,FIVE)[0],b=parentHits(v4,FIVE)[0]
 assert.equal(a.t,1000);assert.equal(b.t,1000)
 assert.equal(a.hits[0].damage,b.hits[0].damage,'five-star fitted ratio must not receive a tier factor')
 assert.ok(a.hits[0].damage>0)
 assert.ok(donorFirst()>0)
})

for(const star of [0,1,2,3,4]) test('tier '+star+': real rank, declared 1000 ms clock, tier-replaced ratio, no child',()=>{
 const t=TIERS[star],f=fixture({star}),raw=f.p[0].heroes[2]
 // Real fixture proof: rank, unit weapon and carried row are the dictionary tier, never the 5-star template.
 assert.equal(raw.star,t.rank)
 assert.deepEqual(raw.skills,[{skillId:t.parent,skillLv:t.lv,slot:1}])
 assert.equal(raw.weapon,1)
 const res=run(f),rc=receipt(res,0)
 assert.ok(rc,'expected low-star receipt')
 assert.equal(isLuciusLowStarReceipt(rc),true)
 assert.equal(rc.skillId,t.parent);assert.equal(rc.star,star);assert.equal(rc.skillLv,t.lv)
 assert.equal(rc.slot,3);assert.equal(rc.weapon,1);assert.equal(rc.donorRatio,FIVE_RATIO);assert.equal(rc.clockMs,1000)
 assert.equal(rc.parentScheduled,true)
 assert.equal(rc.evidence,'skill-table-estimate');assert.equal(rc.reportVerified,false)
 assert.equal(rc.sourceVersion,'1.0.328')
 assert.match(rc.sourceNote,/fitted 5-star 502145 ratio 0\.5401745763361471/)
 assert.match(rc.sourceNote,/Target selection inherits the fitted five-star 502145 slot\/Gorilla weights and buff state \(rule null: fitted target-rule accuracy 0\.593 is below the 0\.9 threshold\) and was not separately validated for lower stars/)
 assert.match(rc.sourceNote,/EW1 replaces base 502100 with the 502140 family, and all 30 reverse lw_hero_unique_weapon rows for hero 50021 list 502140 from EW1/)
 assert.match(rc.sourceNote,/No child skill, buff or marker is projected; the 502180\/502190 aid shield is not extended to low-star parents/)
 assert.match(rc.sourceNote,/Not independently cross-checked against the 1\.0\.328 tables_lua archive/)
 assert.match(rc.sourceNote,/Skill-table estimate, not report-confirmed/)
 assert.ok(near(rc.damageRatioFactor,t.dr/FIVE_DR),'tier factor '+rc.damageRatioFactor)
 relative(rc.damageRatio,FIVE_RATIO*t.dr/FIVE_DR)
 // Explicitly not an accumulated tier: 4-star is 2.85/3.7, not (1+1.3+1.7+2.2)/3.7.
 if(star===4)assert.ok(rc.damageRatioFactor<(1+1.3+1.7+2.2)/FIVE_DR)
 const parents=parentHits(res,t.parent)
 assert.ok(parents.length>=6)
 assert.deepEqual(parents.slice(0,6).map(e=>e.t),[1000,2000,3000,4000,5000,6000])
 for(const e of parents.slice(0,6)){assert.equal(e.hits.length,1);assert.ok(e.hits.every(h=>h.hpAfter>0))}
 assert.equal(res.trace.filter(e=>e.heroId===HERO).every(e=>e.skillId===t.parent),true,
  'no buff, marker or child event may be projected')
 assert.equal(res.trace.some(e=>e.heroId===HERO&&e.skillId===FIVE),false,'502145 is never borrowed for a low-star parent')
 relative(parents[0].hits[0].damage,donorFirst()*t.dr/FIVE_DR)
})

test('fixture refuses unknown star tiers instead of falling back to the five-star template',()=>{
 for(const star of [6,9,-1,1.5,null,'x','unknown']){
  assert.throws(()=>fixture({star}),RangeError)
  assert.throws(()=>fixture({star}),/fixture: unknown star/)
 }
 assert.equal(fixture({star:5}).p[0].heroes[2].star,26)
 assert.equal(fixture({star:4}).p[0].heroes[2].star,21)
 assert.equal(fixture({star:4}).p[0].heroes[2].skills[0].skillId,502144)
 assert.equal(fixture({star:4}).p[0].heroes[2].skills[0].skillLv,20)
})

test('projection adds exactly one normal with donor slots/gorilla/state and no buff, shield or child',()=>{
 const f=fixture({star:4})
 const rawHero=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
 assert.equal(unit.skills.length,0)
 const out=projectV41LuciusLowStar(rawHero,unit,2)
 assert.ok(out.receipt);assert.equal(out.reason,null)
 assert.equal(out.unit.skills.length,1)
 const ps=out.unit.skills[0],donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 assert.equal(ps.id,502144);assert.equal(ps.at,1000);assert.equal(ps.every,1000)
 relative(ps.ratio,FIVE_RATIO*2.85/FIVE_DR)
 assert.equal(ps.enemyCount,1);assert.equal(ps.rule,null);assert.equal(donor.rule,null)
 assert.equal(ps.shield,null)
 assert.deepEqual(ps.buffs,[]);assert.deepEqual(ps.slots,donor.slots);assert.equal(ps.gorilla,donor.gorilla)
 assert.deepEqual(ps.state,donor.state)
 const again=projectV41LuciusLowStar(rawHero,out.unit,2)
 assert.equal(again.receipt,null);assert.equal(again.reason,'lucius-low-star-parent-already-scheduled')
})

test('weapon gate derived from the EW1 replacement list admits 1..30 and fails closed otherwise',()=>{
 for(const ew of [1,9,10,30]){
  const f=fixture({star:2,ew}),res=run(f),rc=receipt(res,0)
  assert.ok(rc,'EW'+ew)
  assert.equal(isLuciusLowStarReceipt(rc),true)
  assert.equal(rc.weapon,ew)
  assert.deepEqual(parentHits(res,TIERS[2].parent).slice(0,2).map(e=>e.t),[1000,2000])
  assert.equal(res.trace.filter(e=>e.heroId===HERO).every(e=>e.skillId===TIERS[2].parent),true)
 }
 for(const ew of [0,31]){
  const f=fixture({star:2,ew}),res=run(f)
  assert.equal(receipt(res,0),undefined,'EW'+ew)
  assert.equal(res.engineExperiment.applied.some(isLuciusLowStarReceipt),false,'EW'+ew)
  assert.deepEqual(res.trace,simulate4(...f.p,model,1,{trace:true}).trace,'EW'+ew)
  const raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
  assert.equal(projectV41LuciusLowStar(raw,unit,2).reason,'unverified-lucius-low-star-weapon','EW'+ew)
 }
 const f=fixture({star:2}),raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
 const {weapon:_,...noWeapon}=raw
 for(const bad of [-1,1.5,'10',undefined,null])
  assert.equal(projectV41LuciusLowStar({...raw,weapon:bad},unit,2).reason,
   'unverified-lucius-low-star-weapon',String(bad))
 assert.equal(projectV41LuciusLowStar(noWeapon,unit,2).reason,'unverified-lucius-low-star-weapon')
})

test('unverified low-star casts abstain to the stock forecast with explicit reasons',()=>{
 const t2=TIERS[2],t3=TIERS[3]
 const cases=[
  ['competing-low-parents',{star:2,rows:[[t2.parent,t2.lv,1],[t3.parent,t3.lv,2]]},'missing-or-competing-lucius-low-star-parent'],
  ['low-plus-five',{star:2,rows:[[t2.parent,t2.lv,1],[FIVE,30,2]]},'missing-or-competing-lucius-low-star-parent'],
  ['five-only',{star:5},'missing-or-competing-lucius-low-star-parent'],
  ['no-parent',{star:2,rows:[[502130,1,1]]},'missing-or-competing-lucius-low-star-parent'],
  ['duplicate-parent-skill',{star:2,rows:[[t2.parent,t2.lv,1],[t2.parent,t2.lv,2]]},'unverified-lucius-low-star-carry'],
  ['unknown-carry',{star:2,rows:[[t2.parent,t2.lv,1],[999999,1,2]]},'unverified-lucius-low-star-carry'],
  ['duplicate-slot',{star:2,rows:[[t2.parent,t2.lv,1],[502130,1,1]]},'unverified-lucius-low-star-carry'],
  ['zero-skill-level',{star:2,rows:[[t2.parent,0,1]]},'unverified-lucius-low-star-carry'],
  ['empty-carry',{star:2,rows:[]},'unverified-lucius-low-star-carry'],
  ['too-high-level-2star',{star:2,level:6},'unverified-lucius-low-star-skill-level'],
  ['too-high-level-0star',{star:0,level:2},'unverified-lucius-low-star-skill-level'],
  ['too-high-level-4star',{star:4,level:21},'unverified-lucius-low-star-skill-level'],
  ['wrong-rank-low',{star:2,rank:6},'unverified-lucius-low-star-rank'],
  ['wrong-rank-high',{star:3,rank:21},'unverified-lucius-low-star-rank'],
  ['zero-star-rank-low',{star:0,rank:0},'unverified-lucius-low-star-rank'],
  ['weapon-0',{star:2,ew:0},'unverified-lucius-low-star-weapon'],
  ['weapon-31',{star:2,ew:31},'unverified-lucius-low-star-weapon'],
 ]
 for(const [name,opts,expected] of cases){
  const f=fixture(opts)
  const raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
  const out=projectV41LuciusLowStar(raw,unit,2)
  assert.equal(out.receipt,null,name)
  assert.equal(out.unit,unit,name)
  assert.equal(out.reason,expected,name)
  const res=run(f)
  assert.equal(receipt(res,0),undefined,name)
  assert.equal(res.engineExperiment.applied.some(isLuciusLowStarReceipt),false,name)
  const stock=simulate4(...f.p,model,1,{trace:true})
  assert.deepEqual(res.trace,stock.trace,name)
  const status=simulationScheduleStatus([f.p[0],f.p[1]],res.engineExperiment)
  const carried=raw.skills?.find(s=>s.skillId>=502140&&s.skillId<=502144)?.skillId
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
  assert.equal(projectV41LuciusLowStar(r,u,i).reason,'unverified-lucius-low-star-actor')
})

test('low-star parent never triggers the aid shield window; 502180/502190 keep existing behavior',()=>{
 // 502180 (pre-EW30 branch) carried with a 2-star parent.
 const f=fixture({star:2,ew:29,rows:[[502142,5,1],[502180,1,2]]})
 const raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
 const direct=applyV41LuciusAidShieldWindow(raw,unit)
 assert.equal(direct.unit,unit)
 assert.equal(direct.applied,null)
 assert.equal(direct.reason,'unverified-lucius-aid-carry')
 const child=unit.skills.find(s=>s.id===502180)
 assert.ok(child,'502180 must still compile from the carry')
 assert.equal(child.at,2000);assert.equal(child.every,1000)
 assert.equal(child.ratio,0);assert.equal(child.enemyCount,0)
 assert.deepEqual(child.buffs,[])
 assert.ok(child.shield&&child.shield.perCast>0&&child.shield.perAttack>0)
 assert.equal(child.shield.every,3000)
 assert.equal(lineUp41(f.p[0])[2].skills.find(s=>s.id===502180).shield.every,3000)
 assert.ok(child.shield.slots instanceof Map&&child.shield.slots.size>0)
 assert.ok(child.shield.total>0)
 const res=run(f)
 assert.equal(isV41LuciusAidShieldWindow(res.engineExperiment.applied.find(x=>x.kind==='lucius-aid-shield-window')),false)
 assert.equal(res.engineExperiment.applied.some(x=>x.kind==='lucius-aid-shield-window'),false)
 assert.equal(res.engineExperiment.applied.some(x=>x.kind==='lucius-team-shield-window'),false)
 assert.equal(res.engineExperiment.applied.some(x=>x.basis==='observed-nominal-lucius-team-marker-window'),false)
 assert.deepEqual(res.engineExperiment.applied.filter(x=>!isLuciusLowStarReceipt(x)),[])
 assert.equal(receipt(res,0)?.skillId,502142)
 const v4=run(f,{engineVersion:'v4'})
 const track=(r)=>r.trace.filter(e=>e.heroId===HERO&&e.skillId===502180).map(e=>[e.t,e.hits.length,e.absorbed??null])
 assert.deepEqual(track(res),track(v4),'the existing 502180 shield schedule must be unchanged')
 assert.ok(track(res).length>10)
 // 502190 (EW30 branch) carried with a 3-star parent.
 const g=fixture({star:3,ew:30,rows:[[502143,10,1],[502190,1,2]]})
 const graw=g.p[0].heroes[2],gunit=lineUp4(g.p[0])[2]
 const directG=applyV41LuciusAidShieldWindow(graw,gunit)
 assert.equal(directG.unit,gunit);assert.equal(directG.applied,null)
 assert.equal(directG.reason,'unverified-lucius-aid-carry')
 const gchild=gunit.skills.find(s=>s.id===502190)
 assert.ok(gchild&&gchild.shield&&gchild.shield.every===3000)
 assert.equal(lineUp41(g.p[0])[2].skills.find(s=>s.id===502190).shield.every,3000)
 const gres=run(g)
 assert.equal(gres.engineExperiment.applied.some(x=>x.kind==='lucius-aid-shield-window'),false)
 assert.equal(gres.engineExperiment.applied.some(x=>x.kind==='lucius-team-shield-window'),false)
 assert.equal(receipt(gres,0)?.skillId,502143)
 const gv4=run(g,{engineVersion:'v4'})
 const trackG=(r)=>r.trace.filter(e=>e.heroId===HERO&&e.skillId===502190).map(e=>[e.t,e.hits.length,e.absorbed??null])
 assert.deepEqual(trackG(gres),trackG(gv4))
})

test('low-star normal is scheduled once: no double scheduling with the parent or a child',()=>{
 const f=fixture({star:2,rows:[[502142,5,1],[502180,1,2]]})
 const raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
 assert.deepEqual(unit.skills.map(s=>s.id),[502180])
 const out=projectV41LuciusLowStar(raw,unit,2)
 assert.ok(out.receipt)
 assert.deepEqual(out.unit.skills.map(s=>s.id).sort(),[502142,502180])
 assert.equal(out.unit.skills.filter(s=>s.id===502142).length,1)
 assert.equal(out.unit.skills.filter(s=>s.id===FIVE).length,0)
 const res=run(f)
 const casts=parentHits(res,502142)
 const times=casts.map(e=>e.t)
 assert.deepEqual(times.slice(0,4),[1000,2000,3000,4000])
 assert.equal(new Set(times).size,times.length,'each 1000 ms tick must cast the normal once')
 for(const e of casts)assert.equal(e.hits.length,1)
 assert.equal(res.trace.filter(e=>e.heroId===HERO&&e.skillId===502142).length,casts.length)
})

test('other Lucius rules are unchanged on low-star carries',()=>{
 // No team/base/aircraft receipt on a low-star carry, and every other event is the V4 forecast.
 const f=fixture({star:2,ew:1,rows:[[502142,5,1],[502110,1,2],[502115,1,3]]})
 const raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
 assert.equal(isLuciusBasePrimaryCarry(raw),false)
 assert.deepEqual(openedLuciusAirOnlyScopes([f.p[0],f.p[1]],[f.r,f.r]),[])
 const res=run(f)
 const kinds=res.engineExperiment.applied.map(x=>x.kind??x.basis)
 assert.deepEqual(kinds,['lucius-low-star-normal'])
 for(const bad of ['lucius-team-shield-window','lucius-aid-shield-window','lucius-base-primary-window','lucius-aircraft-recipient-excluded'])
  assert.equal(res.engineExperiment.applied.some(x=>x.kind===bad),false,bad)
 const stock=simulate4(...f.p,model,1,{trace:true})
 // Compare the full event schedule of every other skill; hp snapshots legitimately move when the projected normal deals damage.
 const schedule=r=>r.trace.filter(e=>!(e.heroId===HERO&&e.skillId===502142)).map(e=>[e.t,e.side,e.slot,e.heroId,e.skillId,e.hits.length])
 assert.deepEqual(schedule(res),schedule(stock))
 // A 5-star team tactic keeps its own team window receipt when paired with a low-star normal.
 const g=fixture({star:2,ew:10,rows:[[502142,5,1],[502155,30,2]]})
 const gres=run(g)
 // The fitted team shield and markers are already the nominal 8000 ms, so neither team rule
 // applies on any carry.
 assert.equal(gres.engineExperiment.applied.some(x=>x.kind==='lucius-team-shield-window'),false)
 assert.equal(gres.engineExperiment.applied.some(x=>x.basis==='observed-nominal-lucius-team-marker-window'),false)
 assert.equal(receipt(gres,0)?.skillId,502142)
 // The same team tactic with the five-star normal gives the same team receipts.
 const h=fixture({star:5,ew:10,rows:[[502145,30,1],[502155,30,2]]})
 const hres=run(h)
 const teamRows=r=>r.engineExperiment.applied.filter(x=>!isLuciusLowStarReceipt(x))
 assert.deepEqual(teamRows(gres),teamRows(hres))
})

test('donor or dictionary drift fails closed to the stock forecast',()=>{
 const f=fixture({star:2}),raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
 assert.ok(projectV41LuciusLowStar(raw,unit,2).receipt)
 const measured=skillOf(FIVE),savedMedian=measured.damageOverAttack.median,savedRule=measured.targetRule
 try{
  measured.damageOverAttack.median=savedMedian+0.01
  assert.equal(projectV41LuciusLowStar(raw,unit,2).reason,'unverified-lucius-low-star-donor')
  measured.damageOverAttack.median=savedMedian
  measured.targetRule={...savedRule,accuracy:0.95}
  assert.equal(projectV41LuciusLowStar(raw,unit,2).reason,'unverified-lucius-low-star-donor')
 } finally { measured.damageOverAttack.median=savedMedian;measured.targetRule=savedRule }
 assert.ok(projectV41LuciusLowStar(raw,unit,2).receipt)
 const dictRow=rowOf(502142),saved={dr:dictRow.dr,ml:dictRow.ml,iv:dictRow.iv,dp:dictRow.dp}
 try{
  dictRow.dr=1.71
  assert.equal(projectV41LuciusLowStar(raw,unit,2).reason,'unverified-lucius-low-star-source')
  dictRow.dr=saved.dr;dictRow.ml=saved.ml+1
  assert.equal(projectV41LuciusLowStar(raw,unit,2).reason,'unverified-lucius-low-star-source')
  dictRow.ml=saved.ml;dictRow.iv=1010
  assert.equal(projectV41LuciusLowStar(raw,unit,2).reason,'unverified-lucius-low-star-source')
  dictRow.iv=saved.iv;dictRow.dp=[[1.5392,0.0518],[2,0],[0.03,1],[3,0]]
  assert.equal(projectV41LuciusLowStar(raw,unit,2).reason,'unverified-lucius-low-star-source')
  dictRow.dp=saved.dp;dictRow.tp=502180
  assert.equal(projectV41LuciusLowStar(raw,unit,2).reason,'unverified-lucius-low-star-source')
  dictRow.tp=undefined
  // An unrelated extra key must not silently disable the projection.
  dictRow.extra=1
  assert.ok(projectV41LuciusLowStar(raw,unit,2).receipt)
 } finally { dictRow.dr=saved.dr;dictRow.ml=saved.ml;dictRow.iv=saved.iv;dictRow.dp=saved.dp;delete dictRow.tp;delete dictRow.extra }
 assert.ok(projectV41LuciusLowStar(raw,unit,2).receipt)
 const fiveRow=rowOf(FIVE),savedFive=fiveRow.dr
 try{
  fiveRow.dr=3.71
  assert.equal(projectV41LuciusLowStar(raw,unit,2).reason,'unverified-lucius-low-star-source')
 } finally { fiveRow.dr=savedFive }
 assert.ok(projectV41LuciusLowStar(raw,unit,2).receipt)
})

test('schedule status includes the projected low-star normal; omitted without it',()=>{
 const f=fixture({star:2})
 const admitted=run(f)
 const sched=simulationScheduleStatus([f.p[0],f.p[1]],admitted.engineExperiment)
 assert.equal(sched[0][2].scheduled,true)
 assert.equal(sched[0][2].omitted.includes(502142),false)
 const g=fixture({star:2,rank:6})
 const abstain=run(g)
 const sched2=simulationScheduleStatus([g.p[0],g.p[1]],abstain.engineExperiment)
 assert.equal(sched2[0][2].omitted.includes(502142),true)
})

for(const lang of ['en','de','zh']) test('notes are complete for low tiers: '+lang,()=>{
 const label=skillName(502142,lang)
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
  const lines=luciusLowStarNotes(applied,lang)
  assert.ok(lines.length>0)
  assert.ok(lines[0].includes(label),'dictionary skill name must appear: '+label)
  const injected=v41LuciusLowStarNotes(applied,lang)
  assert.ok(injected.includes(lines[0]),'UI note injection must include the low-star line')
  assert.match(injected.find(s=>re[lang].test(s))??'',re[lang])
 }
 assert.deepEqual(luciusLowStarNotes(run(fixture({star:5})).engineExperiment.applied,lang),[])
})

test('receipt validator rejects tampered shapes',()=>{
 const rc=receipt(run(fixture({star:2})),0)
 assert.equal(isLuciusLowStarReceipt(rc),true)
 for(const tamper of [
  {kind:'williams-low-star-normal'},
  {skillId:FIVE},
  {skillId:502143,star:3,skillLv:10},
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
 ]) assert.equal(isLuciusLowStarReceipt({...rc,...tamper}),false,JSON.stringify(tamper))
})

test('both sides and mixed five-star keep isolated receipts',()=>{
 const low=fixture({star:0,side:0}),high=fixture({star:4,side:1})
 const pair={p:[low.p[0],high.p[1]],r:[low.r,high.r]}
 const res=simulate4WithEngine(...pair.p,model,1,{engineVersion:'v4.1',trace:true,openedReports:pair.r})
 assert.equal(receipt(res,0)?.skillId,502140);assert.equal(receipt(res,0)?.star,0)
 assert.equal(receipt(res,1)?.skillId,502144);assert.equal(receipt(res,1)?.star,4)
 assert.deepEqual(parentHits(res,502140,0).slice(0,2).map(e=>e.t),[1000,2000])
 assert.deepEqual(parentHits(res,502144,1).slice(0,2).map(e=>e.t),[1000,2000])
 const five=fixture({star:5,side:1})
 const mixed={p:[low.p[0],five.p[1]],r:[low.r,five.r]}
 const out=simulate4WithEngine(...mixed.p,model,1,{engineVersion:'v4.1',trace:true,openedReports:mixed.r})
 assert.equal(receipt(out,0)?.skillId,502140)
 assert.equal(receipt(out,1),undefined)
 assert.equal(out.engineExperiment.applied.some(r=>r.kind==='lucius-low-star-normal'&&r.side===1),false)
 assert.equal(parentHits(out,FIVE,1)[0].t,1000)
 assert.ok(parentHits(out,FIVE,1)[0].hits[0].damage>0)
 assert.equal(parentHits(out,502140,0)[0].t,1000)
})

test('base 502100-502105 and other Lucius families are untouched',()=>{
 for(const id of [502100,502101,502102,502103,502104,502105]){
  const r=rowOf(id),f=fixture({star:r.s??0,rank:r.nr,rows:[[id,r.ml,1]]})
  const raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
  assert.equal(projectV41LuciusLowStar(raw,unit,2).receipt,null,'base '+id)
  const res=run(f)
  assert.equal(receipt(res,0),undefined,'base '+id)
  assert.equal(res.engineExperiment.applied.some(isLuciusLowStarReceipt),false,'base '+id)
  assert.deepEqual(res.trace,simulate4(...f.p,model,1,{trace:true}).trace,'base '+id)
 }
 for(const id of [502110,502115,502150,502155,502160,502165,502170]){
  const r=rowOf(id),f=fixture({star:r.s??0,rank:r.nr,rows:[[id,r.ml,1]]})
  const raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
  assert.equal(projectV41LuciusLowStar(raw,unit,2).receipt,null,id)
  const res=run(f)
  assert.equal(receipt(res,0),undefined,id)
  assert.equal(res.engineExperiment.applied.some(isLuciusLowStarReceipt),false,id)
 }
 for(const id of [502180,502190]){
  const f=fixture({star:2,ew:id===502190?30:1,rows:[[id,1,1]]})
  const raw=f.p[0].heroes[2],unit=lineUp4(f.p[0])[2]
  assert.equal(projectV41LuciusLowStar(raw,unit,2).receipt,null,id)
  const res=run(f)
  assert.equal(res.engineExperiment.applied.some(isLuciusLowStarReceipt),false,id)
  assert.deepEqual(res.trace,simulate4(...f.p,model,1,{trace:true}).trace,id)
 }
})

test('five-star Lucius aid and team routes still emit their existing receipts',()=>{
 const aidF=fixture({star:5,ew:29,rows:[[502145,30,1],[502180,1,2]]})
 const aidRes=run(aidF)
 assert.equal(aidRes.engineExperiment.applied.some(x=>x.kind==='lucius-aid-shield-window'),true)
 assert.equal(aidRes.engineExperiment.applied.some(isLuciusLowStarReceipt),false)
 const ew30=fixture({star:5,ew:30,rows:[[502145,30,1],[502190,1,2]]})
 assert.equal(run(ew30).engineExperiment.applied.some(x=>x.kind==='lucius-aid-shield-window'),true)
 const team=fixture({star:5,ew:10,rows:[[502145,30,1],[502155,30,2]]})
 const teamRes=run(team)
 assert.equal(teamRes.engineExperiment.applied.some(x=>x.kind==='lucius-team-shield-window'),false)
 assert.equal(teamRes.engineExperiment.applied.some(isLuciusLowStarReceipt),false)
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
 assert.ok(run(f).trace.some(e=>e.skillId===TIERS[4].parent&&e.t===1000))
 assert.deepEqual(simulate4WithEngine(...f.p,model,1,{engineVersion:'v4',trace:true}),
  simulate4(...f.p,model,1,{engineVersion:'v4',trace:true}))
})

test('low-star guard: old 502105 and new 502142 competing replacement parents abstain',()=>{
 const t=TIERS[2]
 const f=fixture({star:2,rows:[[t.parent,t.lv,1],[502105,30,2]]})
 const res=run(f)
 assert.equal(receipt(res,0),undefined)
 assert.equal(res.engineExperiment.applied.some(isLuciusLowStarReceipt),false)
 const stock=simulate4(...f.p,model,1,{trace:true})
 assert.deepEqual(res.trace,stock.trace)
})

test('low-star guard: Lv0 original actor abstains to stock',()=>{
 const f=fixture({star:2,heroLevel:0})
 const res=run(f)
 assert.equal(receipt(res,0),undefined)
 assert.equal(res.engineExperiment.applied.some(isLuciusLowStarReceipt),false)
 const stock=simulate4(...f.p,model,1,{trace:true})
 assert.deepEqual(res.trace,stock.trace)
})

test('low-star guard: carry slot99 abstains; canonical slot1 still projects',()=>{
 const f=fixture({star:2,rows:[[TIERS[2].parent,TIERS[2].lv,99]]})
 const res=run(f)
 assert.equal(receipt(res,0),undefined)
 assert.equal(res.engineExperiment.applied.some(isLuciusLowStarReceipt),false)
 const stock=simulate4(...f.p,model,1,{trace:true})
 assert.deepEqual(res.trace,stock.trace)
 assert.ok(receipt(run(fixture({star:2})),0),'legal slot1 control must project')
})

test('low-star guard: tampered factor 99 fails receipt math and never displays 9900%',()=>{
 const rc=receipt(run(fixture({star:2})),0)
 assert.ok(rc)
 const tampered={...rc,damageRatioFactor:99,damageRatio:rc.donorRatio*99}
 assert.equal(isLuciusLowStarReceipt(tampered),false)
 assert.equal(isLuciusLowStarReceipt({...rc,damageRatio:rc.damageRatio*1.5}),false)
 for(const lang of ['en','de','zh'])assert.equal(luciusLowStarNotes([tampered],lang).length,0)
})

test('low-star guard: four-star estimate is disclosed as a fixed reference, not level coverage',()=>{
 const ratios=[]
 for(const level of [1,5,10,20]){
  const res=run(fixture({star:4,level})),rc=receipt(res,0)
  assert.ok(rc,'star 4 Lv.'+level)
  ratios.push(rc.damageRatio)
  for(const lang of ['en','de','zh']){
   const lines=luciusLowStarNotes(res.engineExperiment.applied,lang)
   assert.ok(lines.length>0)
   const re={en:/fixed star-tier reference value/i,de:/fester Sternen-Referenzwert/i,zh:/固定星级参考值/}[lang]
   assert.match(lines[0],re)
  }
 }
 assert.equal(new Set(ratios).size,1)
 assert.ok(Math.abs(ratios[0]-0.41608042)<1e-7,ratios[0])
})
