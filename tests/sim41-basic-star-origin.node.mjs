import test from 'node:test'
import assert from 'node:assert/strict'
import {make, carry, identity, scalar as u, float, speed} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {builtinModel4} from '../src/sim4.js'
import {v41BasicStarCandidates} from '../src/sim41-basic-star-rules.js'
import {browserBasicStarOrigin} from '../src/sim41-basic-star-origin.js'
import {originalOpeningActorLevel as actorLevel} from '../src/opening-wire.js'

const candidates=v41BasicStarCandidates(),model={...builtinModel4,cap:5,seed:322,scale:0}
const level=n=>u(2,n),one=id=>carry(id,1,1)
function msg(n,data){const tag=u(n,0).slice(0,-1);tag[tag.length-1]+=2;return [...tag,...u(1,data.length).slice(1),...data]}
const gorilla=msg(8,[...u(1,1000000),...level(50),...u(3,16),...u(16,4),...u(7,9000),...u(9,9000)])
function fixture(c,side,kind) {
  const pos=side*5+2, id=c.heroId, donor=c.donorSkillId, sk=c.skillId
  const fields={zero:level(0),coherentLevel:level(0),selectedLevel:level(0),levelOne:level(1),
    absent:[],duplicate:[...level(0),...level(150)],wrongWire:float(2,0),manualZero:level(0),savedZero:level(0),
    selectedAlternate:level(150),allAlternate:level(150),gear:level(0),reorder:level(0),foreign:level(0),
    summon:level(0),cloned:level(0),ambiguous:level(0),combined:level(0),slotAddress:level(0)}
  const skillRows={allAlternate:one(donor),selectedAlternate:one(donor),unknownCarry:[],duplicateSlot:[...one(donor),...one(donor)],
    malformedCarry:msg(5,[...u(1,donor),...u(2,1),...u(2,1),...u(3,1)]),
    duplicateBasic:[...one(donor),...carry(donor,1,2)],unknownOther:[...one(donor),...carry(99,1,3)],rawSlot2:carry(donor,1,2),badRank:carry(donor,0,1),stock:one(donor)}
  const originalIds=Array.from({length:10},(_,k)=>[50006,50007,50008,50009,50011][k%5])
  if(kind==='ambiguous')originalIds[side*5+3]=id
  const identityCase=['canonicalIds','selectedSummon','originalSummon','decodedSummon','originalType','decodedType','selectedString','originalSignedZero','originalInherited','selectedInherited','decodedAbsent','decodedInherited','views-originalSummon','views-decodedSummon','views-originalType','views-sourceOnlySummon','views-foreignId','views-wrongMode','views-selectedAlternative','views-privateNull','views-viewNull'].includes(kind)
  const bytes=Uint8Array.from([...make({j:pos,heroId:id,rank:(sk%10)*5+1,unitIds:originalIds,
    opening:identity(c.native?0:1,0,kind==='summon'?20:0),carries:skillRows[kind]??one(sk),
    fields:identityCase?level(0):fields[kind]??level(150),effect:speed(float(2,1000),50015)}),...(side?gorilla:[]),...(kind==='combined'?u(23,1):[])])
  const r=read(bytes,{openingWire:true}), p=r.sides.map((_,k)=>toPlayer(r,k))
  const sel=p[side].heroes[2], from=r.sides[side].heroes[2], unit=r.units.find(u=>u.index===pos+1)
  if(['allAlternate','selectedAlternate','unknownCarry','duplicateSlot','malformedCarry','duplicateBasic','unknownOther','rawSlot2','badRank'].includes(kind)) {
    for(const h of (kind==='selectedAlternate'?[sel]:[sel,from,unit])) h.skills=[{skillId:sk,skillLv:1,slot:1}]
  }
  if(kind==='selectedLevel')sel.level=150
  if(kind==='coherentLevel')for(const h of [sel,from,unit])h.level=150
  if(kind==='reorder')[p[side].heroes[0],p[side].heroes[2]]=[sel,p[side].heroes[0]]
  if(kind==='gear')sel.gear=[{equipId:1,equipLv:0,promote:0}]
  if(kind==='slotAddress')sel.unitIndex=pos // off by one
  if(kind==='foreign')p[side].reportId='1111111111111111111'
  if(kind==='manualZero'){delete p[side].reportId;delete p[side].side}
  const separate=kind.startsWith('views-')
  const view=separate?read(bytes):r, viewHero=view.sides[side].heroes[2], viewUnit=view.units.find(x=>x.index===pos+1)
  if(kind==='canonicalIds')for(const h of [sel,from]){h.unitType=1;h.summonId=0}
  const bad={selectedSummon:[sel,'summonId',911],originalSummon:[from,'summonId',911],
    decodedSummon:[unit,'summonId',911],originalType:[from,'unitType',2],decodedType:[unit,'unitType',2],
    selectedString:[sel,'summonId','0'],originalSignedZero:[from,'summonId',-0],
    'views-originalSummon':[viewHero,'summonId',911],'views-decodedSummon':[viewUnit,'summonId',911],
    'views-originalType':[viewHero,'unitType',2],'views-sourceOnlySummon':[unit,'summonId',911],
    'views-foreignId':[view,'id','1111111111111111111'],'views-wrongMode':[view,'type',24]}
  if(bad[kind]){const [who,key,v]=bad[kind];who[key]=v}
  if(kind==='originalInherited'||kind==='selectedInherited'){
    const who=kind==='originalInherited'?from:sel
    Object.setPrototypeOf(who,Object.create(Object.getPrototypeOf(who),{summonId:{value:0}}))
  }
  if(kind==='decodedAbsent')delete unit.summonId
  if(kind==='decodedInherited'){delete unit.unitType;Object.setPrototypeOf(unit,{unitType:1})}
  if(kind==='views-selectedAlternative')viewHero.skills=[{skillId:donor,skillLv:1,slot:1}]
  const emitted = kind==='stock'?donor:sk
  const run=(engine='v4.1',attest=true)=>{
    const reports=!attest||kind==='savedZero'?[]:kind==='cloned'?[structuredClone(r),structuredClone(r)]:[r,r]
    const priv=attest&&separate?{basicStarOriginReports:kind==='views-privateNull'?[null,null]:[r,r],
      basicStarOriginViews:kind==='views-viewNull'?[null,null]:[view,view]}:{}
    const sim=simulate4WithEngine(...p,model,1,{engineVersion:engine,trace:true,openedReports:reports,...priv})
    const cast=sim.trace.filter(e=>e.side===side&&e.heroId===id&&e.skillId===emitted)
    const notes=sim.engineExperiment?.applied??[]
    return {cast:cast.map(e=>e.t),damage:cast.flatMap(e=>e.hits.map(h=>h.damage)),trace:sim.trace,notes}
  }
  return {r, sel, p, bytes, run}
}
function checkAll(kind,veto) {
  let total=0
  for(const c of candidates)for(const side of [0,1]){
    const f=fixture(c,side,kind), base=f.run('v4.1',false), a=f.run()
    if(kind!=='stock' && c.heroId===50022 && c.skillId>=502240 && c.skillId<=502244){
      assert.deepEqual(base.cast,[]); assert.deepEqual(base.damage,[]); assert.deepEqual(a,base)
      assert.ok(!a.notes.some(n=>n.kind==='basic-star-addition'&&n.skillId===c.skillId&&n.side===side))
      assert.deepEqual(f.run('v4'),f.run('v4',false))
      continue // retained gear/provenance cannot revive a locked source-only projection
    }
    assert.ok(base.cast.length && base.damage.some(n=>n>0),kind+' '+c.skillId)
    if(veto){
      assert.deepEqual(a.cast,[]);assert.deepEqual(a.damage,[])
      assert.ok(!a.notes.some(n=>n.kind==='basic-star-addition'&&n.skillId===c.skillId&&n.side===side))
    }else assert.deepEqual(a,base,kind+' '+c.skillId+' side '+side)
    assert.deepEqual(f.run('v4'),f.run('v4',false))
    total+=base.cast.length
  }
  assert.equal(total,kind==='stock'?304:264)
}
for(const kind of ['zero','coherentLevel','allAlternate','gear','reorder','canonicalIds'])
  test('positive immutable contradiction vetoes only the extra projection: '+kind,()=>checkAll(kind,true))
for(const kind of ['levelOne','valid','absent','duplicate','wrongWire','unknownCarry','duplicateSlot','malformedCarry',
    'duplicateBasic','unknownOther','rawSlot2','badRank','selectedLevel','selectedAlternate','manualZero','savedZero','foreign',
    'summon','cloned','ambiguous','combined','slotAddress','stock',
    'selectedSummon','originalSummon','decodedSummon','originalType','decodedType','selectedString','originalSignedZero','originalInherited','selectedInherited','decodedAbsent',
    'decodedInherited','views-originalSummon','views-decodedSummon','views-originalType','views-sourceOnlySummon','views-foreignId','views-wrongMode','views-selectedAlternative','views-privateNull','views-viewNull'])
  test('unknown, valid, native or selected-only alternative retains complete traces: '+kind,()=>checkAll(kind,false))
test('private original-reader reuses only available matching ordinary bytes; no global receipt or mandatory original',()=>{
  const c=candidates[0], f=fixture(c,0,'zero'), publicCopy=read(f.bytes)
  const who={reportId:f.r.id,side:0,slot:3,heroId:c.heroId}
  assert.equal(browserBasicStarOrigin(f.p[0],f.r,f.bytes),f.r)
  assert.equal(actorLevel(publicCopy,who),null)
  const privateCopy=browserBasicStarOrigin(f.p[0],publicCopy,f.bytes)
  assert.equal(actorLevel(privateCopy,who),0);assert.equal(actorLevel(publicCopy,who),null)
  assert.equal(browserBasicStarOrigin(f.p[0],publicCopy,null),null)
  assert.equal(browserBasicStarOrigin({...f.p[0],reportId:'foreign'},publicCopy,f.bytes),null)
  assert.equal(browserBasicStarOrigin(f.p[0],publicCopy,Uint8Array.of(255)),null)
  assert.equal(browserBasicStarOrigin({reportId:f.r.id,heroes:[]},publicCopy,f.bytes),null)
  assert.equal(candidates.length,38)
})
