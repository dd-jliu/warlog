import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {carry,scalar,speed,float,identity} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read,hasNoncombinedOpening} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {builtinModel4,simulate4,simulate4Async} from '../src/sim4.js'
import {simulate4WithEngine,simulate4AsyncWithEngine,makeV41DemoPair} from '../src/sim41.js'
import {originalOpeningWire,originalEwAdmissionActor} from '../src/opening-wire.js'
import {browserFixedEwAdmission,admitsFixedEwRule} from '../src/sim41-fixed-ew-admission.js'
const goldens=JSON.parse(readFileSync(new URL('./fixtures/wl464-goldens.json',import.meta.url)))
const canonicalHeld=JSON.parse(readFileSync(new URL('./fixtures/wl495-canonical-lucius-held-goldens.json',import.meta.url)))
const heldLucius=c=>c[0]===50021&&[502155,502165].includes(c[1])
// The fitted lifetime of each of these skills' window markers is already the nominal one, so
// their window rules admit nothing and emit no receipt.
const alreadyExact=c=>[501362,502255,502155,502165].includes(c[1])
const hex=v=>createHash('sha256').update(v).digest('hex')
const M={...builtinModel4,buffs:1,shields:1,cap:25,seed:322,scale:0,spread:0,counter:0}
const cases=[[50009,500955,10,30,2],[50013,501362,30,1,7],[50017,501755,1,30,1],[50022,502255,20,36,2],[50021,502155,10,30,2],[50021,502165,30,30,2]]
const vi=n=>{const out=[]; for(;n>127;n=Math.floor(n/128))out.push(n%128+128); return [...out,n]}
const msg=(tag,arr)=>[...vi(tag*8+2),...vi(arr.length),...arr]
function packet(c,side,{rank=[26],rawRank=null,ew=c[2],extraCarry=[],support=false,slot=3,duplicateActor=false,mode=8,reportId=1234567890123456789n}={}){
  const [hero,skill,_,lv,carrySlot]=c, j=side*5+slot-1, ids=[50006,50009,50022,50021,50014,50010,50016,50017,50018,50012,50013,50019].filter(h=>h!==hero).slice(0,10)
  ids[j]=hero
  if(duplicateActor)ids[side*5+(j%5+1)%5]=hero
  return Uint8Array.from([...scalar(1,reportId),...scalar(2,mode),...scalar(20,8),...msg(6,msg(1,[])),...msg(6,msg(1,[])),
  ...ids.flatMap((id,k)=>msg(8,[...scalar(1,id),...scalar(2,150),...scalar(3,k+1),...scalar(16,1),...scalar(7,10100000+k),...scalar(9,10090000+k),...identity(k===j?ew:0,0,0),...(k===j&&rawRank?rawRank:(k===j?rank:[26]).flatMap(r=>scalar(10,r))),...speed(float(2,1000),50015),...(k===j?[...carry(skill,lv,carrySlot),...extraCarry]:[])])),
  ...(support?msg(8,[...scalar(1,150001),...scalar(3,13+side),...scalar(16,4),...scalar(7,9000),...scalar(9,9000)]):[])])
}
function selected(r){return [0,1].map(side=>toPlayer(r,side))}
function trial(p,opts={},m=M){return simulate4WithEngine(...p,m,1,{engineVersion:'v4.1',trace:true,...opts})}
const receipt=(x,c,side)=>x.engineExperiment?.applied?.filter(v=>v.heroId===c[0]&&v.skillId===c[1]&&v.side===side)??[]
const first=(x,c,side)=>x.trace.find(v=>v.heroId===c[0]&&v.skillId===c[1]&&v.side===side)?.t
const dig=v=>hex(JSON.stringify(v,(_k,x)=>x instanceof Map?{__map:[...x]}:x instanceof Set?{__set:[...x]}:typeof x==='bigint'?{__bigint:String(x)}:x))
test('576 independent exact whole-result golden traces: four active fixed gates and two canonical held Lucius paths',async()=>{
assert.equal(canonicalHeld.historicalOnExact,192);assert.deepEqual(canonicalHeld.historicalOnMismatch,[])
let n=0
for(const c of cases)for(const side of [0,1])for(const state of ['low','unknown','contradiction','validFive']){
 const bytes=packet(c,side,{rank:[state==='validFive'?26:21]}), r=read(bytes,{openingWire:true}),v=read(bytes)
 for(const shape of ['manual','saved','opened','cached-ui']){
  const view=shape==='cached-ui'?v:r
  let pair=selected(view)
  if(shape==='manual')for(const val of pair){delete val.reportId;delete val.side}
  if(shape==='saved')pair=JSON.parse(JSON.stringify(pair))
  const h=pair[side].heroes[2];if(state==='unknown')delete h.star;if(state==='contradiction')h.star=26
  const opts={engineVersion:'v4.1',trace:true,...(shape==='opened'||shape==='cached-ui'?{openedReports:[view,view]}:{})}
  const keep=state==='validFive'||state==='contradiction'&&(shape==='manual'||shape==='saved')
  for(const seed of [322,77,1189]){
   const model={...M,seed},raw=structuredClone(pair)
   const actual=simulate4WithEngine(...pair,model,1,opts),expected=goldens.canonical[n++]
   assert.equal(dig(actual),heldLucius(c)?expected.on:expected.expected,JSON.stringify({skill:c[1],side,state,shape,seed,receipt:receipt(actual,c,side)}))
   assert.equal(receipt(actual,c,side).length>0,keep&&!alreadyExact(c)); assert.deepEqual(pair,raw)
   assert.deepEqual(simulate4WithEngine(...pair,model,1,{...opts,engineVersion:'v4'}),simulate4(...pair,model,1,{trace:true}))
   if(seed===322){
    assert.deepEqual(await simulate4AsyncWithEngine(...pair,model,1,opts,{}),actual)
    const simple={...opts,trace:false}
    assert.deepEqual(await simulate4AsyncWithEngine(...pair,model,1,simple,{}),simulate4WithEngine(...pair,model,1,simple))
   }
  }
 }
}
assert.equal(n,576)
})
test('mixed mirror and genuine fixed Lab controls',()=>{
const mirrorFixtures=[]
for(const side of [0,1])for(const c of cases){
 // Generate two synthetic actors with the same hero ID, one per opposing side, and different rank proofs.
 const vbits=[...scalar(1,1234567890123456789n),...scalar(2,8),...scalar(20,8),...msg(6,msg(1,[])),...msg(6,msg(1,[]))]
 const ids=[50006,50009,50022,50021,50014,50010,50016,50017,50018,50012,50013,50019].filter(h=>h!==c[0]).slice(0,10)
 for(let k=0;k<10;k++){
  const isActor=k%5===2, which=Math.floor(k/5)
  vbits.push(...msg(8,[...scalar(1,isActor?c[0]:ids[k]),...scalar(2,150),...scalar(3,k+1),...scalar(16,1),...scalar(7,10100000+k),...scalar(9,10090000+k),...identity(isActor?c[2]:0,0,0),...scalar(10,isActor&&which===side?21:26),...speed(float(2,1000),50015),...(isActor?carry(c[1],c[3],c[4]):[])]))
 }
 const r=read(Uint8Array.from(vbits),{openingWire:true}),pair=selected(r),opts={engineVersion:'v4.1',trace:true,openedReports:[r,r]}
 const actual=simulate4WithEngine(...pair,M,1,opts)
 const expected=goldens.mirror[mirrorFixtures.length]
 const preserved=heldLucius(c)?canonicalHeld.mirror.find(x=>x.skill===c[1]&&x.lowSide===side):null
 if(heldLucius(c))assert.ok(preserved)
 assert.equal(dig(actual),heldLucius(c)?preserved.expected:expected.expected)
 assert.equal(receipt(actual,c,side).length>0,false)
 assert.equal(receipt(actual,c,1-side).length>0,!alreadyExact(c))
 mirrorFixtures.push(actual)
}
const demoPair=makeV41DemoPair({hero:'dva',side:0})
const demonstration=simulate4WithEngine(...demoPair,M,1,{engineVersion:'v4.1',trace:true})
assert.equal(dig(demonstration),goldens.lab)
})

test('both DVA first-normal paths obey rank, original proof, and stage without removing native casts',()=>{
 const c=cases[2]
 for(const side of [0,1])for(const rank of [21,26])for(const fallback of [false,true]){
  const bytes=packet(c,side,{rank:[rank],extraCarry:fallback?carry(999999,1,22):[]}),r=read(bytes,{openingWire:true}), p=selected(r)
  for(const flag of [false,true]){
   const x=trial(p,{openedReports:[r,r],allowOpeningSpeedAssumption:flag}),on=rank===26&&(!fallback||flag)
   assert.equal(first(x,c,side),on?1650:675)
   assert.equal(receipt(x,c,side).length,Number(on))
   if(fallback&&on)assert.equal(receipt(x,c,side)[0].evidence,'opening-speed-assumption')
   const times=x.trace.filter(e=>e.heroId===c[0]&&e.side===side&&e.skillId===c[1]).map(e=>e.t)
   assert.ok(times.length>1);assert.equal(times[1]-times[0],1350)
  }
 }
 for(const side of [0,1])for(const ew of [0,1,5,10,20,29,30,31,undefined,'1']){
  const p=selected(read(packet(c,side))),h=p[side].heroes[2]
  if(ew===undefined)delete h.weapon;else h.weapon=ew
  const on=typeof ew==='number'&&ew>=1&&ew<=30
  const x=trial(p)
  assert.equal(first(x,c,side),on?1650:675)
  assert.equal(receipt(x,c,side).length,Number(on))
 }
})

for(const c of cases)test('typed own rank, exact source and opaque-cache boundary for '+c[1],()=>{
 for(const side of [0,1]){
  const bytes=packet(c,side,{slot:5,support:true}),r=read(bytes,{openingWire:true}),v=read(bytes),p=selected(v)
  const who={reportId:r.id,heroId:c[0],side,slot:5}
  assert.equal(originalOpeningWire(v,who),null);assert.equal(hasNoncombinedOpening(v),false)
  assert.equal(originalEwAdmissionActor(v,who).rank.value,26)
  const h=p[side].heroes[4]
  const select=row=>[0,1].map(s=>s===side?row:null)
  const proves=(h,p,source)=>admitsFixedEwRule(p,h,{fixedEwAdmissionReports:select(source)},side,c[1])
  const clean=browserFixedEwAdmission(p[side],v,bytes)
  assert.ok(proves(h,p[side],clean));assert.equal(receipt(trial(p,{openedReports:[v,v],fixedEwAdmissionReports:select(clean)}),c,side).length>0,!alreadyExact(c))
  // Reorder only, modify unrelated gear, maintain original address.
  ;[p[side].heroes[0],p[side].heroes[4]]=[h,p[side].heroes[0]]
  h.gear.push({equipId:999,equipLv:1,promote:0})
  assert.ok(proves(h,p[side],clean))
  assert.ok(receipt(trial(p,{openedReports:[v,v],fixedEwAdmissionReports:select(clean)}),c,side).every(e=>e.slot===1))
  const other=p[1-side],old=h.unitIndex
  h.unitIndex=other.heroes[4].unitIndex;assert.equal(proves(h,p[side],clean),false);if(old===undefined)delete h.unitIndex;else h.unitIndex=old
  for(const [name,value] of [['absent',undefined],['numeric-low',21],['string','26'],['null',null],['outside',27],['NaN',NaN]]){
   if(name==='absent')delete h.star;else h.star=value
   assert.equal(proves(h,p[side],null),false,name)
   assert.equal(receipt(trial(p),c,side).length,0,name)
  }
  let reads=0;delete h.star;Object.defineProperty(h,'star',{get(){reads++;return 26},configurable:true})
  assert.equal(proves(h,p[side],null),false);assert.equal(reads,0)
  delete h.star;Object.setPrototypeOf(h,{star:26});assert.equal(proves(h,p[side],null),false)
  Object.setPrototypeOf(h,Object.prototype);h.star=26
  assert.ok(proves(h,p[side],clean))
  const originalType=v.type;let observed=0
  Object.defineProperty(v,'type',{get(){observed++;return 8},configurable:true})
  assert.equal(proves(h,p[side],clean),false);assert.equal(observed,0)
  Object.defineProperty(v,'type',{value:originalType,writable:true,configurable:true,enumerable:true})
  assert.ok(proves(h,p[side],clean))
  v.sides[side].heroes[4].star=21;assert.equal(proves(h,p[side],clean),false);v.sides[side].heroes[4].star=26
  h.skills[0].skillLv++;assert.equal(proves(h,p[side],clean),false);h.skills[0].skillLv--
  const key=p[side].reportId;p[side].reportId='1111111111111111111';assert.equal(proves(h,p[side],clean),false);p[side].reportId=key
  for(const variant of [
    {rank:[]},{rank:[21]},{rank:[26,26]},
    {rawRank:[85,26,0,0,0]},{ew:31},
    {extraCarry:carry(c[1],c[3],8)},{extraCarry:carry(c[1],c[3],c[4])},
    {duplicateActor:true},{mode:24},{reportId:999999999999999999n}
  ]){
   const b=packet(c,side,{slot:5,support:true,...variant}),view=read(b)
   // Mutating normalized rows cannot repair the original typed rank or stage.
   const sourceHero=view.sides[side].heroes[4],sourceUnit=view.units.find(x=>x.index===who.side*5+5)
   sourceHero.star=26;sourceHero.weapon=c[2];sourceHero.skills=structuredClone(h.skills)
   sourceUnit.rankLv=26;sourceUnit.weapon=c[2];sourceUnit.skills=structuredClone(h.skills)
   assert.equal(proves(h,p[side],view),false,JSON.stringify(variant,(_,x)=>typeof x==='bigint'?String(x):x))
   assert.equal(proves(h,p[side],browserFixedEwAdmission(p[side],v,b)),false)
  }
  assert.equal(proves(h,p[side],structuredClone(v)),false)
  assert.equal(proves(h,p[side],{verified:true,rank:26}),false)
  assert.equal(proves(h,p[side],browserFixedEwAdmission(p[side],v,Uint8Array.of(0xff))),false)
  assert.equal(admitsFixedEwRule(other,other.heroes[2],{fixedEwAdmissionReports:select(clean)},side,c[1]),false)
  // Real supported EW stage endpoints, plus unchanged existing per-level restrictions.
  const allowed=c[1]===501755?[1,5,10,20,29,30]:c[1]===502155?[10,20,29]:c[1]===501362||c[1]===502165?[30]:[10,20,29,30]
  for(const ew of [0,1,5,10,20,29,30,31]){
   h.weapon=ew;assert.equal(admitsFixedEwRule(p[side],h,{},side,c[1]),allowed.includes(ew))
  }
 }
})

test('Held Lucius team switches preserve canonical forecast; the source classifier and legacy aid remain separate',()=>{
 for(const c of cases.slice(4))for(const side of [0,1])for(const rank of [21,26])for(const buffs of [0,1])for(const shields of [0,1]){
  const r=read(packet(c,side,{rank:[rank]})),p=selected(r),x=trial(p,{openedReports:[r,r]},{...M,buffs,shields})
  assert.equal(admitsFixedEwRule(p[side],p[side].heroes[2],{openedReports:[r,r]},side,c[1]),rank===26)
   assert.equal(receipt(x,c,side).length,0) // WL496: both modeled windows are already exact in the fitted dictionary
 }
 for(const side of [0,1])for(const ew of [1,30])for(const rank of [1,21,26]){
  const aid=ew===1?502180:502190,c=[50021,502145,ew,30,1]
  const r=read(packet(c,side,{rank:[rank],extraCarry:carry(aid,1,5)})),p=selected(r),x=trial(p,{openedReports:[r,r]})
  assert.ok(x.trace.some(e=>e.skillId===aid&&e.side===side))
  assert.ok(x.engineExperiment.applied.some(e=>e.skillId===aid&&e.side===side))
 }
})
