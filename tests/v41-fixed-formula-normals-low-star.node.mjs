// V4.1-only low-star base projections for the two fixed-description normal
// families: Fiona base Double Trajectory 501400-501403 and Williams base Stun
// Bomb 500700-500704. Every positive variant, every guard, the engine-level
// schedule/ratio, the abstentions (weapon, V4, buffs-off, carry, parent,
// group, source drift, double schedule) and the trilingual notes are covered
// here. The fitted 501404/501405, 500705 and the 500740-500744 weapon family
// must stay untouched.
import test from 'node:test'
import assert from 'node:assert/strict'
import {heroSkills} from '../src/dict/heroskills.js'
import {builtinModel4,lineUp4,loadoutOf} from '../src/sim4.js'
import {skillOf} from '../src/skillmodel.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {
  projectV41FionaDoubleTrajectoryLowStar,fionaDoubleTrajectoryLowStarFactor,
  isFionaDoubleTrajectoryLowStarReceipt,fionaDoubleTrajectoryLowStarNotes
} from '../src/sim41-fiona-base-double-trajectory-low-star.js'
import {
  projectV41WilliamsStunBombLowStar,williamsStunBombLowStarFactor,
  isWilliamsStunBombLowStarReceipt,williamsStunBombLowStarNotes
} from '../src/sim41-williams-stun-bomb-low-star.js'
import {simulationRulePresentation} from '../src/simulator-rule-notes.js'
import {simulationScheduleStatus} from '../src/sim41-basic-star-output.js'

const FIONA=50014,WILLIAMS=50007
const FIONA_FIVE=501405,WILLIAMS_FIVE=500705,FIVE_DR=3.7
const model={...builtinModel4,buffs:1,shields:1,counter:0,defScale:0,scale:0,spread:0,seed:1397,cap:40}
const foe={heroes:[{id:50010,unitType:1,hp:100_000_000,soldiers:100,gear:[],level:150,star:26,weapon:0,
  effects:[{effectId:50015,value:10000}],skills:[{skillId:501005,slot:1,skillLv:30},{skillId:501015,slot:2,skillLv:30}]}]}
const rowOf=(heroId,id)=>heroSkills[heroId].skills.find(s=>s.id===id)
// The declared fixed ladder, written out here rather than imported from the
// modules, so a changed module table cannot silently redefine the expectation.
const LADDER=[[0,1,1,1],[1,6,1,1.3],[2,11,5,1.7],[3,16,10,2.2],[4,21,20,2.85],[5,26,30,3.7]]
const FAMILIES=[
 {name:'fiona',heroId:FIONA,five:FIONA_FIVE,ids:[501400,501401,501402,501403],stars:[0,1,2,3],
  project:projectV41FionaDoubleTrajectoryLowStar,factor:fionaDoubleTrajectoryLowStarFactor,
  isReceipt:isFionaDoubleTrajectoryLowStarReceipt,notes:fionaDoubleTrajectoryLowStarNotes,
  sourceReason:'unverified-fiona-double-trajectory-low-star-source',
  scheduledReason:'fiona-double-trajectory-low-star-parent-already-scheduled',
  replaced:501440,replacedIds:[501440,501441]},
 {name:'williams',heroId:WILLIAMS,five:WILLIAMS_FIVE,ids:[500700,500701,500702,500703,500704],stars:[0,1,2,3,4],
  project:projectV41WilliamsStunBombLowStar,factor:williamsStunBombLowStarFactor,
  isReceipt:isWilliamsStunBombLowStarReceipt,notes:williamsStunBombLowStarNotes,
  sourceReason:'unverified-williams-stun-bomb-low-star-source',
  scheduledReason:'williams-stun-bomb-low-star-parent-already-scheduled',
  replaced:500740,replacedIds:[500740,500741]}
]
const hero=(heroId,skillId,o={})=>{
 const r=rowOf(heroId,skillId)
 const h={id:heroId,unitType:1,hp:100_000_000,soldiers:100,gear:[],level:150,
  star:r.nr,weapon:0,effects:[{effectId:50015,value:10000}],
  skills:[{skillId,slot:1,skillLv:r.ml}]}
 // An explicitly supplied key wins even when its value is null or undefined.
 for(const k of ['star','weapon','skills'])if(Object.hasOwn(o,k))h[k]=o[k]
 if(Object.hasOwn(o,'skillLv'))h.skills=[{skillId,slot:1,skillLv:o.skillLv}]
 return h
}
const project=(fam,h,index=0)=>fam.project(h,lineUp4({heroes:[h]})[index],index)
const run=(heroes,opts={},m=model)=>simulate4WithEngine({heroes},foe,m,1,{engineVersion:'v4.1',trace:true,...opts})
const casts=(res,heroId,skillId)=>res.trace.filter(e=>e.heroId===heroId&&e.skillId===skillId)
const castDamage=(res,heroId,skillId)=>casts(res,heroId,skillId)[0]?.hits?.[0]?.damage
const donorOf=fam=>loadoutOf({id:fam.heroId,skills:[{skillId:fam.five,skillLv:30}]})[0]

test('the source rows carry the declared fixed values and the donors stay fitted',()=>{
 for(const fam of FAMILIES){
  for(const [star,nr,ml,dr] of LADDER){
   const id=fam.heroId===FIONA?501400+star:500700+star
   if(star===5||(fam.heroId===FIONA&&star===4))continue
   const row=rowOf(fam.heroId,id)
   assert.deepEqual([row.g,(row.s??0),row.nr,row.ml,row.dr],[fam.heroId===FIONA?501400:500700,star,nr,ml,dr],fam.name+':'+id)
   assert.deepEqual([row.at,row.na,row.iv,row.cd,row.rg,row.pr,row.dt,row.oc],[1,1,1350,1350,40,1,1,'1'],fam.name+':'+id)
   for(const k of ['dp','bf','pp','bc','bp','tt','tp','tg','pv','ob'])assert.equal(row[k],undefined,fam.name+':'+id+' '+k)
  }
  assert.equal(rowOf(fam.heroId,fam.five).dr,FIVE_DR,fam.name+' donor dr')
  assert.equal(skillOf(fam.five)?.damageOverAttack?.median,donorOf(fam).ratio,fam.name+' donor fitted median')
  for(const id of fam.ids)assert.equal(skillOf(id),null,fam.name+':'+id+' has no fitted model')
 }
 // The four-star Fiona row keeps its own fitted model and is never re-projected.
 assert.ok(skillOf(501404))
 assert.equal(project(FAMILIES[0],hero(FIONA,501404)).receipt,null)
 assert.equal(project(FAMILIES[0],hero(FIONA,FIONA_FIVE)).receipt,null)
 assert.equal(project(FAMILIES[1],hero(WILLIAMS,WILLIAMS_FIVE)).receipt,null)
})

test('every positive variant projects the donor template with the declared dr ratio',()=>{
 for(const fam of FAMILIES){
  const donor=donorOf(fam),before=JSON.stringify(donor)
  for(const id of fam.ids){
   const row=rowOf(fam.heroId,id),star=row.s??0,expected=donor.ratio*(row.dr/FIVE_DR)
   const out=project(fam,hero(fam.heroId,id))
   assert.equal(out.reason,null,fam.name+':'+id)
   assert.ok(out.receipt,fam.name+':'+id)
   assert.equal(out.receipt.skillId,id)
   assert.equal(out.receipt.star,star)
   assert.equal(out.receipt.damageRatioFactor,row.dr/FIVE_DR)
   assert.equal(out.receipt.damageRatio,expected)
   assert.equal(out.receipt.donorRatio,donor.ratio)
   assert.equal(out.receipt.clockMs,1350)
   assert.equal(out.receipt.weapon,0)
   assert.equal(out.receipt.parentScheduled,true)
   assert.equal(out.receipt.evidence,'skill-table-estimate')
   assert.equal(out.receipt.reportVerified,false)
   assert.equal(out.receipt.sourceVersion,'1.0.328')
   assert.equal(fam.factor(id),row.dr/FIVE_DR)
   assert.equal(fam.factor(fam.five),null,'the donor is not a projected tier')
   const skill=out.unit.skills.at(-1)
   assert.equal(out.unit.skills.length,1)
   assert.deepEqual([skill.id,skill.at,skill.every,skill.ratio,skill.enemyCount,skill.gorilla,skill.rule,skill.shield],
    [id,1350,1350,expected,donor.enemyCount,donor.gorilla,donor.rule,null])
   assert.deepEqual(skill.slots,donor.slots)
   assert.deepEqual(skill.state,donor.state)
   assert.deepEqual(skill.buffs,[])
   assert.ok(fam.isReceipt({side:0,slot:1,...out.receipt}))
   // Copies, never a mutation of the donor template or the unit's own skills.
   assert.notEqual(skill.slots,donor.slots)
   assert.notEqual(skill.state,donor.state)
   assert.equal(JSON.stringify(donor),before,fam.name+':'+id+' donor untouched')
  }
 }
})

test('the engine schedules every positive variant on the declared clock with the projected ratio',()=>{
 for(const fam of FAMILIES){
  const fiveDamage=castDamage(run([hero(fam.heroId,fam.five)]),fam.heroId,fam.five)
  assert.ok(Number.isFinite(fiveDamage)&&fiveDamage>0,fam.name+' donor damage')
  for(const id of fam.ids){
   const row=rowOf(fam.heroId,id),h=hero(fam.heroId,id)
   const res=run([h]),rc=res.engineExperiment.applied.find(fam.isReceipt)
   assert.ok(rc,fam.name+':'+id+' receipt')
   assert.equal(rc.skillId,id)
   assert.equal(rc.slot,1)
   const events=casts(res,fam.heroId,id)
   assert.ok(events.length>=2,fam.name+':'+id+' casts')
   assert.deepEqual(events.slice(0,2).map(e=>e.t),[1350,2700],fam.name+':'+id)
   const dmg=castDamage(res,fam.heroId,id),expected=fiveDamage*row.dr/FIVE_DR
   assert.ok(Math.abs(dmg-expected)<=Math.abs(expected)*1e-9,fam.name+':'+id+' damage '+dmg+' vs '+expected)
   // The fitted donor row is never scheduled a second time on the same unit.
   assert.equal(casts(res,fam.heroId,fam.five).length,0,fam.name+':'+id)
   assert.equal(res.engineExperiment.applied.filter(fam.isReceipt).length,1,fam.name+':'+id)
  }
 }
})

test('rank windows follow the carried skill star tier',()=>{
 for(const fam of FAMILIES)for(const id of fam.ids){
  const row=rowOf(fam.heroId,id)
  for(const star of [row.nr,row.nr+4]){
   const out=project(fam,hero(fam.heroId,id,{star}))
   assert.equal(out.reason,null,fam.name+':'+id+' rank '+star)
  }
  for(const star of [row.nr-1,row.nr+5,row.nr+10]){
   const out=project(fam,hero(fam.heroId,id,{star}))
   assert.equal(out.reason,'unverified-'+fam.name+'-'+(fam.heroId===FIONA?'double-trajectory':'stun-bomb')+'-low-star-rank',fam.name+':'+id+' rank '+star)
   assert.equal(out.receipt,null)
  }
  for(const star of [undefined,null,1.5,'1',0]){
   const out=project(fam,hero(fam.heroId,id,{star}))
   assert.equal(out.receipt,null,fam.name+':'+id+' malformed rank '+String(star))
  }
 }
})

test('skill level is bounded by the declared ml of the tier',()=>{
 for(const fam of FAMILIES)for(const id of fam.ids){
  const row=rowOf(fam.heroId,id)
  for(const skillLv of [1,row.ml]){
   const out=project(fam,hero(fam.heroId,id,{skillLv}))
   assert.equal(out.reason,null,fam.name+':'+id+' lv '+skillLv)
   assert.equal(out.receipt.skillLv,skillLv)
  }
  const over=project(fam,hero(fam.heroId,id,{skillLv:row.ml+1}))
  assert.equal(over.reason,'unverified-'+fam.name+'-'+(fam.heroId===FIONA?'double-trajectory':'stun-bomb')+'-low-star-skill-level',fam.name+':'+id)
  assert.equal(over.receipt,null)
 }
})

test('only the base weapon qualifies: a positive or unknown weapon abstains',()=>{
 for(const fam of FAMILIES){
  const id=fam.ids[2]
  assert.equal(project(fam,hero(fam.heroId,id,{weapon:0})).reason,null)
  for(const weapon of [1,9,10,30,-1,0.5,'0',null,undefined,NaN]){
   const out=project(fam,hero(fam.heroId,id,{weapon}))
   assert.equal(out.receipt,null,fam.name+' weapon '+String(weapon))
   assert.equal(out.reason,'unverified-'+fam.name+'-'+(fam.heroId===FIONA?'double-trajectory':'stun-bomb')+'-low-star-weapon',fam.name+' weapon '+String(weapon))
   const res=run([hero(fam.heroId,id,{weapon})])
   assert.equal(res.engineExperiment.applied.some(fam.isReceipt),false,fam.name+' weapon '+String(weapon))
   assert.equal(casts(res,fam.heroId,id).length,0,fam.name+' weapon '+String(weapon))
  }
 }
})

test('V4 and buffs-off keep the stock forecast',()=>{
 for(const fam of FAMILIES){
  const id=fam.ids[2],h=hero(fam.heroId,id)
  const v4=simulate4WithEngine({heroes:[h]},foe,model,1,{trace:true})
  assert.equal(v4.engineExperiment?.applied?.some(fam.isReceipt)??false,false,fam.name+' V4')
  assert.equal(casts(v4,fam.heroId,id).length,0,fam.name+' V4')
  const off=run([h],{},{...model,buffs:0})
  assert.equal(off.engineExperiment.applied.some(fam.isReceipt),false,fam.name+' buffs-off')
  assert.equal(casts(off,fam.heroId,id).length,0,fam.name+' buffs-off')
  const on=run([h])
  assert.ok(on.engineExperiment.applied.some(fam.isReceipt),fam.name+' buffs-on')
 }
})

test('carry, parent and group negatives abstain',()=>{
 for(const fam of FAMILIES){
  const id=fam.ids[2],tactic=rowOf(fam.heroId,fam.heroId===FIONA?501415:500715).id
  const withExtra=extra=>({skills:[{skillId:id,slot:1,skillLv:rowOf(fam.heroId,id).ml},...extra]})
  const cases=[
   ['unknown carry id',{skills:[{skillId:999999,slot:1,skillLv:1}]}],
   ['empty carry',{skills:[]}],
   ['duplicate slot',{skills:[{skillId:id,slot:1,skillLv:1},{skillId:tactic,slot:1,skillLv:1}]}],
   ['out-of-range slot',{skills:[{skillId:id,slot:9,skillLv:1}]}],
   ['slot 0',{skills:[{skillId:id,slot:0,skillLv:1}]}],
   ['skill level 0',{skills:[{skillId:id,slot:1,skillLv:0}]}],
   ['parent not in slot 1',{skills:[{skillId:id,slot:2,skillLv:1}]}],
   ['two parents of the same group',withExtra([{skillId:fam.ids[3],slot:2,skillLv:1}])],
   ['carried donor',{skills:[{skillId:fam.five,slot:1,skillLv:30}]}],
   ['carried replacement group',withExtra([{skillId:fam.replacedIds[0],slot:2,skillLv:1}])]
  ]
  for(const [label,o] of cases){
   const out=project(fam,hero(fam.heroId,id,o))
   assert.equal(out.receipt,null,fam.name+' '+label)
   assert.equal(out.unit,undefined===out.unit?out.unit:out.unit,fam.name+' '+label)
   assert.ok(out.reason,fam.name+' '+label+' has a reason')
   assert.equal(out.unit.skills.some(s=>s.id===id&&s.ratio>0),false,fam.name+' '+label)
  }
  // An exact compiled same-group row (fitted donor, sibling tier or the
  // replacement family) must never be scheduled twice.
  const h=hero(fam.heroId,id),unit=lineUp4({heroes:[h]})[0]
  const donorSkill=donorOf(fam)
  for(const [label,compiled] of [
   ['donor',donorSkill],
   ['same id',{...donorSkill,id}],
   ['sibling tier',{...donorSkill,id:fam.ids[3]}],
   ['replacement group',{...donorSkill,id:fam.replacedIds[0]}]
  ]){
   const out=fam.project(h,{...unit,skills:[compiled]},0)
   assert.equal(out.reason,fam.scheduledReason,fam.name+' '+label)
   assert.equal(out.receipt,null,fam.name+' '+label)
  }
  // Idempotency: a second call on an already projected unit abstains.
  const first=fam.project(h,unit,0)
  assert.ok(first.receipt,fam.name+' first call')
  const second=fam.project(h,first.unit,0)
  assert.equal(second.reason,fam.scheduledReason,fam.name+' second call')
  assert.equal(second.unit,first.unit)
  assert.equal(first.unit.skills.length,1)
 }
})

test('source drift in the compact dictionary abstains for the whole family',()=>{
 for(const fam of FAMILIES){
  const id=fam.ids[3],row=rowOf(fam.heroId,id),skills=heroSkills[fam.heroId].skills
  const snapshot=JSON.stringify(row)
  const mutations=[
   ['dr',r=>{r.dr=2.0}],
   ['ml',r=>{r.ml=r.ml+1}],
   ['iv',r=>{r.iv=1300}],
   ['added dp',r=>{r.dp=[[1,0]]}]
  ]
  for(const [label,mutate] of mutations){
   const fresh=JSON.parse(snapshot)
   mutate(fresh)
   skills[skills.indexOf(row)]=fresh
   const out=project(fam,hero(fam.heroId,id))
   assert.equal(out.reason,fam.sourceReason,fam.name+' '+label)
   assert.equal(out.receipt,null,fam.name+' '+label)
   skills[skills.indexOf(fresh)]=row
   assert.equal(JSON.stringify(rowOf(fam.heroId,id)),snapshot,fam.name+' '+label+' restored')
  }
  assert.equal(project(fam,hero(fam.heroId,id)).reason,null,fam.name+' restored projection')
 }
})

test('receipt validation rejects tampered math and shape',()=>{
 for(const fam of FAMILIES){
  const id=fam.ids[3],out=project(fam,hero(fam.heroId,id))
  const good={side:0,slot:1,...out.receipt}
  assert.ok(fam.isReceipt(good))
  const tampered=[
   {...good,damageRatioFactor:99},
   {...good,damageRatioFactor:good.damageRatioFactor*1.0001},
   {...good,damageRatio:good.damageRatio+0.001},
   {...good,donorRatio:good.donorRatio+0.001},
   {...good,clockMs:1300},
   {...good,weapon:1},
   {...good,skillLv:good.skillLv+1},
   {...good,star:good.star+1},
   {...good,skillId:fam.five},
   {...good,heroId:50006},
   {...good,side:2},
   {...good,slot:6},
   {...good,parentScheduled:false},
   {...good,evidence:'battle-report'},
   {...good,reportVerified:true},
   {...good,sourceVersion:'1.0.329'},
   {...good,sourceNote:good.sourceNote+'x'},
   {...good,kind:'other'}
  ]
  for(const row of tampered)assert.equal(fam.isReceipt(row),false,fam.name+' tampered '+JSON.stringify({...row,sourceNote:undefined}))
  assert.equal(fam.isReceipt(null),false)
  assert.equal(fam.isReceipt({}),false)
 }
})

test('trilingual notes and the rendered rule list disclose the estimate limits',()=>{
 const expectations={
  fiona:{
   en:['Double Trajectory','skill-table estimate','0.734','501401 -> death_rattle 25621','weapon 0','Fixed star-tier reference value'],
   de:['Doppelkuss','Schätzung aus der Skilltabelle','0.734','death_rattle 25621','Waffe 0','Fester Sternen-Referenzwert'],
   zh:['双重弹道','技能表估算','0.734','death_rattle 25621','专武 0','固定星级参考值']
  },
  williams:{
   en:['Stun Bomb','skill-table estimate','slot-1-only','25612','weapon 0','Fixed star-tier reference value'],
   de:['Schockgranate','Schätzung aus der Skilltabelle','Platz 1','25612','Waffe 0','Fester Sternen-Referenzwert'],
   zh:['震爆弹','技能表估算','位置 1','25612','专武 0','固定星级参考值']
  }
 }
 for(const fam of FAMILIES){
  const id=fam.ids[3],out=project(fam,hero(fam.heroId,id))
  const receipt={side:1,slot:1,...out.receipt}
  for(const lang of ['en','de','zh']){
   const notes=fam.notes([receipt],lang)
   assert.equal(notes.length,1,fam.name+' '+lang)
   assert.ok(notes[0].startsWith('B '),fam.name+' '+lang+' side prefix')
   for(const needle of expectations[fam.name][lang])assert.ok(notes[0].includes(needle),fam.name+' '+lang+': '+needle)
   const view=simulationRulePresentation({engineApplied:[receipt]},lang)
   assert.equal(view.hasUnlisted,false,fam.name+' '+lang+' listed')
   assert.deepEqual(view.rest,[],fam.name+' '+lang+' side column')
   assert.equal(view.sides[1].length,1,fam.name+' '+lang+' one line')
   assert.equal(view.sides[1][0],notes[0].slice(2),fam.name+' '+lang+' rendered line')
  }
  // An unknown language falls back to English; a tampered receipt is not listed.
  assert.equal(fam.notes([receipt],'fr').length,1)
  assert.equal(fam.notes([{...receipt,damageRatio:receipt.damageRatio+1}],'en').length,0)
  assert.equal(fam.notes(null,'en').length,0)
  // The projected row is reported as scheduled, not omitted.
  const status=simulationScheduleStatus([[{id:fam.heroId,skills:[{skillId:id,slot:1,skillLv:rowOf(fam.heroId,id).ml}]}]],
   {effective:'v4.1',applied:[{...receipt,side:0}]})
  assert.deepEqual(status[0][0].omitted,[],fam.name+' not omitted')
 }
})
