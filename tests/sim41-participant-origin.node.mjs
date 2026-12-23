import test from 'node:test'
import assert from 'node:assert/strict'
import {read,isOriginalPlayerBattle} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {swiftFixture} from '../scripts/fixtures/swift-stage-opening.mjs'
import {make,identity,carry,scalar,speed,float} from '../scripts/fixtures/gold17-support-opening.mjs'
import {swiftPursuitReport,swiftVetoReport,isSwiftPursuitReceipt,isSwiftStageVetoReceipt,linkSwiftPursuit,swiftPursuitLink} from '../src/sim41-swift-pursuit.js'
import {marshallStageReport,isMarshallStageReceipt} from '../src/sim41-marshall-stage.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {simulate4,builtinModel4,lineUp4} from '../src/sim4.js'

// Synthetic: header, two independently constructed raw participant records, then
// the same 10-hero opening. No stored accounts, replays or outcome data.
const enc=new TextEncoder()
const vari=n=>{const a=[];while(n>=128){a.push(128+(n%128));n=Math.floor(n/128)}return [...a,n]}
const msg=(tag,bytes)=>[...vari(tag*8+2),...vari(bytes.length),...bytes]
const str=(tag,x)=>msg(tag,[...enc.encode(x)])
const side=(uid=null,name=null,server=null)=>msg(1,[...(uid===null?[]:str(1,uid)),...(name===null?[]:str(2,name)),...(server===null?[]:scalar(5,server))])
const roster=[50006,50009,50022,50021,50014,50010,50016,50017,50014,50012]
const header=[...scalar(1,1234567890123456789n),...scalar(2,8),...scalar(20,8)]
const blank=[...msg(6,side()),...msg(6,side())]
const headerFor=(bytes,left,right)=>{
 assert.deepEqual([...bytes.slice(0,header.length+blank.length)],[...header,...blank])
 return Uint8Array.from([...header,...msg(6,left),...msg(6,right),...bytes.slice(header.length+blank.length)])
}
const variant=(bytes,idx,fields,other=side('synthetic-other'))=>idx===0?headerFor(bytes,fields,other):headerFor(bytes,other,fields)
const picks=[
 {id:'Swift EW9 negative',make:i=>swiftFixture({side:i,stage:9}).bytes,issue:swiftVetoReport,option:'swiftVetoReports',rule:isSwiftStageVetoReceipt},
 {id:'Swift EW30 positive',make:i=>swiftFixture({side:i,stage:30}).bytes,issue:swiftPursuitReport,option:'swiftPursuitReports',rule:isSwiftPursuitReceipt},
 {id:'Marshall EW29 negative',make:i=>make({j:i*5+1,unitIds:roster,heroId:50008,rank:26,hpOffset:10000000,
   opening:identity(29,0,0),fields:scalar(2,150),effect:speed(float(2,1000),50015),carries:[[500845,30,1],[500855,30,2],[500825,30,3],[500835,1,4],[500860,1,5],[500861,1,6],[500862,1,7]].flatMap(x=>carry(...x))}),
  issue:marshallStageReport,option:'marshallStageReports',rule:isMarshallStageReceipt}]
const model={...builtinModel4,buffs:1,cap:21,seed:3,spread:0}
function setup(lane,i,viewBytes,cached,enhanced,restored){
 const v=read(viewBytes,{openingWire:enhanced}),pp=v.sides.map((_,k)=>toPlayer(v,k))
 if(restored)pp[i]=structuredClone(pp[i])
 const selected=structuredClone(pp[i]),issue=(s=selected)=>lane.issue(pp[i],v,cached,s)
 const run=(handle,engineVersion='v4.1')=>{
  const sources=[null,null];sources[i]=handle
  return simulate4WithEngine(...pp,model,1,{engineVersion,trace:true,offlineSwiftBurnTrace:true,[lane.option]:sources})
 }
 return {v,pp,selected,issue,run,receipts:o=>(o.engineExperiment?.applied??[]).filter(lane.rule)}
}

test('two original player rows, immutable by side; exact account identifiers if present; never names',()=>{
 const b=picks[1].make(0),known=side('account-synthetic-A','display-one',1),renamed=side('account-synthetic-A','changed display',5),changed=side('account-synthetic-B','display-one',1)
 for(const i of [0,1])for(const enhanced of [false,true]){
  const r=x=>read(variant(b,i,x),{openingWire:enhanced})
  assert.equal(isOriginalPlayerBattle(r(known),r(renamed)),true)
  assert.equal(isOriginalPlayerBattle(r(known),r(changed)),false)
  assert.equal(isOriginalPlayerBattle(r(changed),r(known)),false)
  assert.equal(isOriginalPlayerBattle(r(known),r(side(null,'display-one',1))),false)
  assert.equal(isOriginalPlayerBattle(r(side()),r(side(null,'different',7))),true)
  assert.equal(isOriginalPlayerBattle(r(side('same')),structuredClone(r(side('same')))),false)
  const long='synthetic-'+('ß'.repeat(80))
  assert.ok(isOriginalPlayerBattle(r(side(long)),r(side(long))));assert.equal(isOriginalPlayerBattle(r(side(long)),r(side(long+'!'))),false)
  assert.ok(!JSON.stringify(r(known)).includes('account-synthetic-A'))
 }
})

test('duplicated, missing, malformed, monster or noncanonical explicit participant markers never certify',()=>{
 const b=picks[1].make(0)
 for(const i of [0,1])for(const enhanced of [false,true]){
  const good=read(variant(b,i,side()),{openingWire:enhanced})
  const explicitZero=read(variant(b,i,[...side(),...scalar(28,0)]),{openingWire:enhanced})
  assert.ok(isOriginalPlayerBattle(good,explicitZero))
  const falseSide=[
   [],scalar(28,0),[...side(),...scalar(28,17)],[...side(),...side()],
   [...scalar(1,1),...side()], [...side(),...scalar(28,0),...scalar(28,0)], [...side(),224,1,128,0],
   [...side(),...scalar(28,4294967296n)], [...side(),...msg(28,[])],
   [138,0,0], [10,128,0], msg(1,[...str(1,'x'),...str(1,'x')]),msg(1,[...scalar(1,1),...str(1,'x')]),
   msg(1,[10,128,0]),msg(1,[10,1,255])]
  for(const f of falseSide){
   const bad=read(variant(b,i,f),{openingWire:enhanced})
   // A bad projection cannot be laundered into a proof after parsing.
   bad.sides[i].npc=false;bad.sides[i].monster=0
   assert.equal(isOriginalPlayerBattle(good,bad),false)
   assert.equal(isOriginalPlayerBattle(bad,good),false)
  }
 }
})

for(const lane of picks)test(lane.id+': actual engine abstains on real byte-level PvE/PvP mismatches, UID conflicts and partial identity',()=>{
 for(const i of [0,1])for(const enhanced of [false,true])for(const restored of [false,true]){
  const bytes=lane.make(i),on=(fields)=>variant(bytes,1-i,fields)
  const human=side('synthetic-opponent'),other=side('some-other-opponent'),anon=side(),npc=[]
  for(const [a,b,allow] of [[human,human,true],[anon,anon,true],[human,npc,false],[npc,human,false],[npc,npc,false],[human,other,false],[other,human,false],[anon,human,false],[human,anon,false]]){
   const f=setup(lane,i,on(a),on(b),enhanced,restored),token=f.issue()
   assert.equal(!!token,allow)
   const result=f.run(token),rs=f.receipts(result)
   assert.equal(rs.length,+allow)
   if(lane===picks[1]&&allow){
    assert.equal(rs[0].attackStackStep,.1)
    assert.ok(result.trace.some(e=>e.hits?.some(h=>h.swiftBurnCandidate)))
   }
   if(!allow)assert.deepEqual(result,f.run(null))
   assert.deepEqual(f.run(token,'v4'),simulate4(...f.pp,model,1,{trace:true}))
  }
 }
})

for(const lane of picks)test(lane.id+': mutable displayed labels cannot repair a bad original or keep a stale engine handle',()=>{
 for(const i of [0,1])for(const enhanced of [false,true])for(const restored of [false,true]){
  const bytes=lane.make(i),op=1-i
  for(const kind of ['npc','monster','sparse-side','inherited-side','inherited-flag','accessor','sparse-other-heroes']){
   // Create a genuine supported handle first. Make the displayed projection
   // contradict it; the consumed result must be stock even for a fresh read.
   const f=setup(lane,i,bytes,bytes,enhanced,restored),t=f.issue();assert.ok(t)
   const s=f.v.sides[op],ss=f.v.sides
   if(kind==='npc')s.npc=true
   if(kind==='monster')s.monster=1
   if(kind==='sparse-side')delete ss[op]
   if(kind==='inherited-side'){delete ss[op];Object.setPrototypeOf(ss,Object.assign(Object.create(Array.prototype),{[op]:s}))}
   if(kind==='inherited-flag'){delete s.npc;Object.setPrototypeOf(s,{npc:false})}
   if(kind==='accessor')Object.defineProperty(s,'npc',{get(){throw Error('must not invoke projection accessor')}})
   if(kind==='sparse-other-heroes')delete s.heroes[4]
   assert.equal(f.issue(),null);assert.deepEqual(f.run(t),f.run(null))
  }
  // Opponent was an NPC at parse time: pre-issue projection edits cannot change that.
  const npc=variant(bytes,op,[]),g=setup(lane,i,npc,variant(bytes,op,side()),enhanced,restored)
  g.v.sides[op].npc=false;g.v.sides[op].monster=0
  assert.equal(g.issue(),null)
  // Separately selected same-ID record can be proven to have another account or NPC opponent.
  const bound=setup(lane,i,variant(bytes,op,side('id-a')),variant(bytes,op,side('id-a')),enhanced,restored)
  for(const alt of [side('id-b'),[],side()]){
   const origin=read(variant(bytes,op,alt),{openingWire:true}),wrong=toPlayer(origin,i)
   assert.equal(bound.issue(wrong),null)
  }
 }
})

test('Swift positive alone preserves an equivalent same-side restored consumer; it cannot borrow a different issuer, carry, source or changed selection',()=>{
 const lane=picks[1]
 for(const i of [0,1])for(const enhanced of [false,true]){
  const bytes=variant(lane.make(i),1-i,side('exact-test')),f=setup(lane,i,bytes,bytes,enhanced,false)
  const proof=f.issue(),p=structuredClone(f.pp[i]),original=f.pp[i]
  const attempt=x=>{f.pp[i]=x;return f.run(proof)}
  assert.equal(f.receipts(attempt(p)).length,1)
  const wrong=structuredClone(p);wrong.heroes[2].weapon--
  assert.equal(f.receipts(attempt(wrong)).length,0)
  assert.equal(f.receipts(attempt(toPlayer(read(variant(lane.make(i),1-i,side('not-the-account'))),i))).length,0)
  const q=structuredClone(p);q.side=1-i;assert.equal(f.receipts(attempt(q)).length,0)
  const team=lineUp4(p,model)
  assert.ok(linkSwiftPursuit(p,proof,team,null,i));assert.ok(swiftPursuitLink(team[2]))
  original.heroes[2].weapon--
  assert.equal(f.receipts(attempt(p)).length,0)
  assert.equal(linkSwiftPursuit(p,proof,team,null,i),null);assert.equal(swiftPursuitLink(team[2]),undefined)
  original.heroes[2].weapon++;f.selected.heroes[2].skills.pop()
  assert.equal(f.receipts(attempt(p)).length,0)
 }
})

// Both sides really own an eligible actor. Re-proving each independently is
// insufficient if the selection can switch sides after the handle was minted.
function heroFields(bytes){
 let i=0
 const number=()=>{let value=0n,k=0n,b;do{b=bytes[i++];value|=BigInt(b&127)<<k;k+=7n}while(b>=128);return value}
 const out=[]
 while(i<bytes.length){
  const start=i,tag=number(),type=Number(tag&7n)
  if(type===0)number();else if(type===2){const n=Number(number());i+=n}else throw Error('unexpected fixture field')
  if((tag>>3n)===8n)out.push([...bytes.slice(start,i)])
 }
 assert.equal(out.length,10);return out
}
for(const lane of picks)test(lane.id+': an issued source side cannot drift in a valid mirror matchup',()=>{
 const bytes=Uint8Array.from([...header,...msg(6,side('synthetic-left')),...msg(6,side('synthetic-right')),
  ...heroFields(lane.make(0)).slice(0,5).flat(),...heroFields(lane.make(1)).slice(5).flat()])
 for(const i of [0,1])for(const enhanced of [false,true])for(const restored of [false,true]){
  for(const k of ['unchanged','clone','selection-cross','issuer-cross','both-cross','consumer-cross','changed-ids']){
   const f=setup(lane,i,bytes,bytes,enhanced,restored),token=f.issue(),p=f.pp[i],op=f.pp[1-i]
   assert.ok(token)
   if(k==='clone')f.pp[i]=structuredClone(p)
   if(k==='selection-cross'||k==='both-cross')Object.assign(f.selected,structuredClone(op))
   if(k==='issuer-cross'||k==='both-cross')Object.assign(p,structuredClone(op))
   if(k==='consumer-cross')f.pp[i]=structuredClone(op)
   if(k==='changed-ids'){p.reportId+='1';f.selected.reportId=p.reportId}
   const good=k==='unchanged'||(k==='clone'&&lane===picks[1])
   const o=f.run(token)
   assert.equal(f.receipts(o).length,Number(good),k)
   if(!good)assert.deepEqual(o,f.run(null),k)
  }
 }
})

test('a fresh player taken from the opposite original side cannot be relabelled before issuance; a legitimate same-side selection is unchanged',()=>{
 for(const lane of picks){
  const bytes=Uint8Array.from([...header,...msg(6,side('synthetic-left')),...msg(6,side('synthetic-right')),
   ...heroFields(lane.make(0)).slice(0,5).flat(),...heroFields(lane.make(1)).slice(5).flat()])
  for(const i of [0,1])for(const enhanced of [false,true]){
   const f=setup(lane,i,bytes,bytes,enhanced,false),v=f.v
   const other=toPlayer(v,1-i),honest=toPlayer(v,i)
   Object.assign(other,structuredClone(honest))
   assert.ok(f.issue(honest))
   assert.equal(f.issue(other),null)
   assert.equal(lane.issue(other,v,bytes,honest),null)
  }
 }
})
