import test from 'node:test'
import assert from 'node:assert/strict'
import {sourceEligibility,classifyTacticCharge} from '../scripts/classify-murphy-tactic-charge.mjs'
const u=(id,hero,side,slot)=>({id,hero,side,slot,kind:'original-regular'})
const owner=u('murphy',50006,0,1),recipients=[owner,u('ally2',50007,0,2),u('ally3',50009,0,5)]
const attacker=u('enemy',50014,1,1)
const ctx={attack:1000,defense:800,...Object.fromEntries(['attackerBuild','attackerLive','targetBuild','targetLiveWithoutCharge','modeBuffs','fit','ratio','reference'].map((x,i)=>[x,(i+1).toString(16).repeat(64)]))}
function fixture(){
 const x={schema:'warlog/murphy-tactic-charge-fixture-v1',evidence:'constructed-fixture',game:'1.0.328',mode:8,complete:true,ordered:true,
   owner,weapon:30,rank:26,parentLevel:40,childLevel:1,sourceCarriesAttested:true,groupInitiallyEmpty:true,competingWriterObservedAbsent:true,
   pendingUnknownPacketAbsent:true,supportAbsent:true,recipients,rows:[]}
 const add=(id,ms,kind,fields)=>x.rows.push({id,order:x.rows.length,ms,kind,...fields})
 add('parent',9090,'parent',{actor:owner.id,side:0,skill:500655,effect:5006550,level:40,source:'observed-parent-cast'})
 for(const [i,t] of recipients.entries())add('grant'+i,9090,'grant',{actor:owner.id,target:t.id,parent:'parent',child:500663,effect:5006630,
  marker:500641,group:500640,application:'application',livingAtGrant:true,before:0,after:1,layers:1,source:'attested-parent-linked-stack-application'})
 for(const [i,t] of recipients.entries()){
   const ms=9300+i*100
   add('release'+i,ms,'release',{actor:attacker.id,attacker,attackerAliveAtRelease:true,originalCarry:true,attackerRank:26,attackerWeapon:0,target:t.id,skill:501405,effect:5014050,level:30,source:'observed-hostile-normal-release'})
   add('impact'+i,ms+5,'impact',{actor:attacker.id,target:t.id,skill:501405,effect:5014050,level:30,cast:'release'+i,packet:'packet'+i,
      count:1,completePacket:true,recipientAliveAtImpact:true,nonperiodicNonrecoil:true,source:'attributed-single-direct-physical',damage:25,critical:false,absorbed:0,countBefore:1,context:ctx})
   add('consume'+i,ms+5,'consume',{actor:owner.id,target:t.id,grant:'grant'+i,impact:'impact'+i,packet:'packet'+i,marker:500641,
      group:500640,before:1,after:0,source:'attested-impact-linked-stack-decrement'})
 }
 return structuredClone(x)
}
test('exactly three living regular recipients is source-only eligibility, never actual grant',()=>{
 const x={kind:'constructed-source-estimate',owner,weapon:30,rank:26,parent:500655,child:500663,childLevel:1,living:recipients,support:'none',ownerCount:1}
 const out=sourceEligibility(x);assert.equal(out.status,'source-eligibility-only');assert.equal(out.actualGrant,false);assert.equal(out.consumption,false);assert.equal(out.damageChanged,false)
 for(const alt of [{living:[...recipients,u('fourth',50010,0,4)]},{living:recipients.slice(0,2)},{support:'gorilla'},{ownerCount:2},{child:500662},{weapon:29}])assert.equal(sourceEligibility({...x,...alt}).status,'unknown')
})
test('complete same-owner triple P3 and explicit impact-linked decrements support only synthetic ledger',()=>{
 const out=classifyTacticCharge(fixture());assert.equal(out.status,'synthetic-ledger-only');assert.equal(out.observations.length,3);assert.equal(out.damageChanged,false);assert.equal(out.reportVerified,false)
 assert.ok(out.observations.every(v=>v.before===1&&v.after===0))
})
test('same-clock order is independently attested; timestamps alone and arbitrary identity do not prove parent',()=>{
 const x=fixture();assert.equal(classifyTacticCharge(x).status,'synthetic-ledger-only')
 x.rows[1].order=0;assert.equal(classifyTacticCharge(x).status,'unknown')
 const y=fixture();y.rows[1].parent='foreign';assert.equal(classifyTacticCharge(y).status,'unknown')
})
test('reject unknown overlap, partial/mixed markers, or unproved grant and group stack',()=>{
 const changes=[x=>x.complete=false,x=>x.ordered=false,x=>x.competingWriterObservedAbsent=false,x=>x.groupInitiallyEmpty=false,
  x=>x.pendingUnknownPacketAbsent=false,x=>x.supportAbsent=false,x=>x.weapon=29,x=>x.rows[1].child=500662,
  x=>x.rows[1].marker=500640,x=>x.rows[1].actor='other_murphy',x=>delete x.rows[1].before,
  x=>x.rows[1].after=2,x=>x.rows[1].layers=2,x=>x.rows[1].livingAtGrant=false,x=>x.rows[2].target=x.rows[1].target,x=>x.rows[3].application='other',
  x=>x.recipients[2].slot=x.recipients[1].slot]
 for(const change of changes){const x=fixture();change(x);assert.equal(classifyTacticCharge(x).status,'unknown')}
})
test('P3 plus damage or remove-like field alone never proves consumption; reject unqualified packet',()=>{
 const changes=[x=>x.rows.splice(6,1),x=>delete x.rows[6].grant,x=>x.rows[6].actor='enemy',
  x=>x.rows[6].impact='wrong',x=>x.rows[6].packet='wrong',x=>x.rows[6].after=1,
  x=>x.rows[5].count=2,x=>x.rows[5].damage=0,x=>x.rows[5].absorbed=25,x=>x.rows[5].critical=true,
  x=>x.rows[5].cast='unrelated',x=>x.rows[5].source='periodic',x=>delete x.rows[5].context.reference,
  x=>x.rows[4].skill=501415,x=>x.rows[4].actor='other',x=>x.rows[4].attackerWeapon=30,x=>x.rows[4].originalCarry=false,x=>x.rows[4].attackerAliveAtRelease=false,x=>x.rows[5].completePacket=false,x=>x.rows[5].recipientAliveAtImpact=false,x=>x.rows[5].nonperiodicNonrecoil=false,x=>x.rows[5].actor='other']
 for(const change of changes){const x=fixture();change(x);assert.equal(classifyTacticCharge(x).status,'unknown')}
})

// These are generated wire inputs, never report files. The retained-trace adapter
// exercises a real modeled WL382 declaration without making it a game P3.
import {diagnoseRetainedMurphyCharge} from '../scripts/classify-murphy-tactic-charge.mjs'
import {scalar,carry,identity,speed,float} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read as readWire} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {builtinModel4,simulate4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'

const msg=(tag,body)=>{const a=scalar(tag,0).slice(0,-1);a[a.length-1]+=2;return [...a,...scalar(1,body.length).slice(1),...body]}
const king=50006,pid=500655,cid=500663
function battle({side=0,count=3,orphan=false,gorilla=false}={}){
 const ids=[50007,50009,50022,50010,50012,50007,50009,50022,50010,50012]
 const own=side*5, foe=(1-side)*5
 const rows=[[500645,30,1],...(orphan?[]:[[pid,40,2]]),[500625,32,3],[500635,1,4],[500662,1,5],[cid,1,6],[500664,1,7]]
 const living=[0,2,4,1,3].slice(0,count)
 const bytes=Uint8Array.from([...scalar(1,1987654321234567890n),...scalar(2,8),...scalar(20,8),...msg(6,msg(1,[])),...msg(6,msg(1,[])),
  ...Array.from({length:10},(_,k)=>{
    const hero=k===own?king:k===foe?50014:ids[k],hp=Math.floor(k/5)!==side||living.includes(k%5)?100000000:0
    return msg(8,[...scalar(1,hero),...scalar(3,k+1),...scalar(16,1),...scalar(7,hp),...scalar(9,hp),
     ...scalar(2,150),...scalar(10,26),...identity(k===own?30:0,0,0),...speed(float(2,800),50015),
     ...(k===own?rows.flatMap(s=>carry(...s)):k===foe?carry(501405,30,1):[])])
  }).flat(),...(gorilla?msg(8,[...scalar(1,1000000),...scalar(2,50),...scalar(3,side===0?13:14),...scalar(16,4),
   ...scalar(7,100000000),...scalar(9,100000000)]):[])])
 const report=readWire(bytes,{openingWire:true}),players=report.sides.map((_,j)=>toPlayer(report,j))
 const model={...builtinModel4,seed:40079,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,cap:25}
 const opts={trace:true,taken:true,bucketMs:2033,openedReports:[report,report]}
 const run=(version='v4.1',trials=1)=>simulate4WithEngine(...players,model,trials,{...opts,engineVersion:version})
 return {players,model,opts,run,side}
}
const inspect=(f,result=f.run())=>diagnoseRetainedMurphyCharge({kind:'warlog/murphy-tactic-retained-model-trace-v1',players:f.players,result})
test('identity mapping and sparse or overlapping synthetic ledgers fail closed',()=>{
 const changes=[
  x=>{x.rows[7].attacker={...x.rows[7].attacker,slot:2}},
  x=>{x.rows[7].attacker={...x.rows[7].attacker,id:'forged'};x.rows[7].actor='forged'},
  x=>{x.rows[5].cast=x.rows[7].id},x=>x.rows[6].group=500641,
  x=>{x.rows.splice(2,0,{id:'normal_writer',order:2,ms:9090,kind:'grant',actor:'murphy',group:500640,marker:500641,child:500662});x.rows.forEach((v,i)=>v.order=i)}
 ]
 for(const change of changes){const x=fixture();change(x);assert.equal(classifyTacticCharge(x).status,'unknown')}
 const sparse={kind:'constructed-source-estimate',owner,weapon:30,rank:26,parent:500655,child:500663,childLevel:1,living:[owner,,recipients[2]],support:'none',ownerCount:1}
 assert.equal(sourceEligibility(sparse).status,'unknown')
 const multiple={...sparse,living:[owner,u('other',50006,0,2),recipients[2]]}
 assert.equal(sourceEligibility(multiple).status,'unknown')
 const result=classifyTacticCharge(fixture())
 assert.equal(result.explicitSyntheticDecrements,3);assert.equal(result.actualGrant,false);assert.equal(result.consumption,false)
})
test('real synthetic Alpha first retained trace: source candidate eligibility, normal-hit candidates and overlap never certify a charge',()=>{
 let totalHits=0
 for(const side of [0,1]){
  const f=battle({side}),r=f.run('v4.1',3),before=structuredClone(r),playersBefore=structuredClone(f.players)
  const out=inspect(f,r)
  assert.equal(out.status,'retained-modeled-trace-only');assert.equal(out.scope,'first-retained-trace-not-batch')
  assert.equal(out.owners[0].declarationsInRetainedTrace,2)
  assert.equal(r.engineRules.murphyTacticDeclarationsBySide[side],6)
  assert.equal(out.windows.length,2)
  assert.deepEqual(out.windows.map(x=>x.modeledDeclarationAt),[9090,18180])
  for(const w of out.windows){
   assert.equal(w.side,side);assert.deepEqual(w.candidateSlots,[1,3,5])
   assert.equal(w.sourceEligibility,'source-eligibility-only')
   assert.ok(w.competingCarriedWriters.some(y=>y.skillId===500662))
   assert.equal(w.actualLayerOwner,'unresolved');assert.equal(w.actualLayerState,'unresolved')
   assert.equal(w.actualGrant,false);assert.equal(w.consumption,false);assert.equal(w.comparisonReady,false)
   for(const h of w.modeledHostileAutoCandidates){
    assert.equal(h.attackerSide,1-side);assert.equal(h.skillId,501405);assert.equal(h.evidence,'modeled-hit-candidate-not-observed-packet')
    assert.ok(w.candidateSlots.includes(h.recipientSlot));assert.ok(h.at>=w.modeledDeclarationAt);totalHits++
   }
  }
  assert.ok(out.windows[1].priorPossibleWriterCount>out.windows[0].priorPossibleWriterCount)
  assert.equal(out.actualGrant,false);assert.equal(out.consumption,false);assert.equal(out.reportVerified,false)
  assert.deepEqual(r,before);assert.deepEqual(f.players,playersBefore)
  assert.deepEqual(f.run('v4.1',3),before)
  assert.deepEqual(f.run('v4'),simulate4(...f.players,f.model,1,{trace:true,taken:true,bucketMs:2033}))
 }
 assert.ok(totalHits>0)
})
test('no parent, insufficient source candidates and live Gorilla keep modeled ownership and consumption unresolved',()=>{
 const f=battle({orphan:true}),out=inspect(f)
 assert.equal(out.status,'retained-modeled-trace-only')
 assert.deepEqual(out.owners,[{side:0,slot:1,parentScheduled:false,declarationsInRetainedTrace:0}])
 assert.deepEqual(out.windows,[])
 for(const opts of [{count:1},{count:2},{count:4},{count:5},{gorilla:true}]){
  const g=battle(opts),o=inspect(g)
  assert.equal(o.status,'retained-modeled-trace-only',JSON.stringify(opts))
  assert.ok(o.windows.length>0,JSON.stringify(opts))
  assert.ok(o.windows.every(w=>w.sourceEligibility==='unknown'&&w.candidateSlots.length===0&&w.modeledHostileAutoCandidates.length===0))
  assert.equal(o.actualGrant,false);assert.equal(o.consumption,false)
 }
})
test('retained adapter fails on wrong engine, absent source receipt, missing/inconsistent parent or malformed trace',()=>{
 const f=battle(),result=f.run(),out=inspect(f,result),idx=out.windows[0].modeledDeclarationIndex
 const changes=[
  r=>delete r.trace,r=>r.engineExperiment.effective='v4',r=>r.engineExperiment.applied=[],
  r=>r.trace[idx].modeledParentSkillId=500645,r=>r.trace[idx-1].skillId=500645,
  r=>r.trace[idx-1].t++,r=>r.trace[idx].hp[0][0]++,r=>delete r.trace[idx].hp[1][0],
  r=>r.trace[idx].side=2,r=>r.trace[idx].heroId=50007
 ]
 for(const change of changes){const r=structuredClone(result);change(r);assert.equal(inspect(f,r).status,'unknown')}
 const bad=structuredClone(f.players);bad[0].heroes[0].weapon=29;assert.equal(inspect({...f,players:bad},result).status,'unknown')
 const sparse=structuredClone(f.players);delete sparse[0].heroes[2];assert.equal(inspect({...f,players:sparse},result).status,'unknown')
})
test('an offered positive-modeled normal is not a suitable candidate after an ambiguous hit or unknown source',()=>{
 const f=battle(),result=f.run(),out=inspect(f,result)
 const cand=out.windows.flatMap(w=>w.modeledHostileAutoCandidates)
 assert.ok(cand.length>0)
 const i=cand[0].index
 for(const change of [h=>h.damage=0,h=>h.crit=true,h=>h.absorbed=1,h=>h.slot=6]){
  const r=structuredClone(result);change(r.trace[i].hits[0]);const a=inspect(f,r)
  assert.equal(a.status,'retained-modeled-trace-only')
  assert.ok(a.windows.every(w=>w.modeledHostileAutoCandidates.every(y=>y.index!==i)))
 }
 const multi=structuredClone(result);multi.trace[i].hits.push({...multi.trace[i].hits[0]})
 assert.ok(inspect(f,multi).windows.every(w=>w.modeledHostileAutoCandidates.every(y=>y.index!==i)))
 const typed=structuredClone(f.players);typed[1].heroes[0].skills[0].skillLv=29
 assert.ok(inspect({...f,players:typed},result).windows.every(w=>w.modeledHostileAutoCandidates.every(y=>y.index!==i)))
})
test('a known non-targetable drone does not become an additional eligible regular holder',()=>{
 const f=battle();f.players[0].droneUnit={id:1000,attack:0,skills:[]}
 const r=f.run(),out=inspect(f,r)
 assert.equal(out.status,'retained-modeled-trace-only')
 assert.ok(out.windows.length>0)
 for(const w of out.windows)assert.deepEqual(w.candidateSlots,[1,3,5])
 assert.equal(out.consumption,false)
})
test('review: sparse selected players fail closed, not throw',()=>{
 const f=battle(),r=f.run(); const players=structuredClone(f.players); delete players[1];
 const value=inspect({...f,players},r);assert.equal(value.status,'unknown');
});
test('review: sparse declaration owner HP rows fail closed',()=>{
 const f=battle(),r=f.run(),idx=inspect(f,r).windows[0].modeledDeclarationIndex; delete r.trace[idx].hp[0];
 const value=inspect(f,r);assert.equal(value.status,'unknown');
});
test('review: sparse declaration opposing HP rows fail closed',()=>{
 const f=battle(),r=f.run(),idx=inspect(f,r).windows[0].modeledDeclarationIndex; delete r.trace[idx].hp[1];
 const value=inspect(f,r);assert.equal(value.status,'unknown');
});
test('review: fabricated support writer cannot be bound to nonexistent slot6',()=>{
 const f=battle(),r=f.run(),idx=inspect(f,r).windows[0].modeledDeclarationIndex;
 const fake={...structuredClone(r.trace[idx]),slot:6,skillId:500662,hits:[]};delete fake.modeledTrigger;delete fake.modeledParentSkillId;
 r.trace.splice(idx+1,0,fake);const value=inspect(f,r);assert.equal(value.status,'unknown');
});
test('review: synthetic negative battle clock is not an attested chronological event',()=>{
 const x=fixture();x.rows[0].ms=-1;assert.equal(classifyTacticCharge(x).status,'unknown');
});
test('review: batch counters cannot alter retained status or writer candidate windows',()=>{
 for(const side of [0,1]){
  const f=battle({side}),r=f.run('v4.1',5),baseline=inspect(f,r);
  assert.equal(baseline.owners[0].declarationsInRetainedTrace,2);
  assert.equal(r.engineRules.murphyTacticDeclarationsBySide[side],10);
  const forged=structuredClone(r);forged.engineRules={murphyTacticDeclarationsBySide:[123456789,9999]};
  assert.deepEqual(inspect(f,forged),baseline);
  delete forged.engineRules;assert.deepEqual(inspect(f,forged),baseline);
  assert.ok(baseline.windows.every(w=>w.actualGrant===false&&w.consumption===false&&w.comparisonReady===false&&w.actualLayerOwner==='unresolved'));
 }
});
test('both top-level holes, sparse HP/hits/receipts and unknown support actor slots abstain',()=>{
 for(const side of [0,1]){
  const f=battle({side}),r=f.run(),idx=inspect(f,r).windows[0].modeledDeclarationIndex
  for(const i of [0,1]){
   const players=structuredClone(f.players);delete players[i];assert.equal(inspect({...f,players},r).status,'unknown')
   const out=structuredClone(r);delete out.trace[idx].hp[i];assert.equal(inspect(f,out).status,'unknown')
  }
  for(const slot of [6,7]){
   const out=structuredClone(r),fake={...structuredClone(r.trace[idx]),slot,skillId:500662,hits:[]}
   delete fake.modeledTrigger;delete fake.modeledParentSkillId;out.trace.splice(idx+1,0,fake)
   assert.equal(inspect(f,out).status,'unknown')
  }
  const sparseHits=structuredClone(r);sparseHits.trace[idx].hits.length=1
  assert.equal(inspect(f,sparseHits).status,'unknown')
  const sparseReceipts=structuredClone(r);sparseReceipts.engineExperiment.applied.length+=1
  assert.equal(inspect(f,sparseReceipts).status,'unknown')
 }
})
test('actual compiled slot7 drone cast is accepted with or without a targetable Gorilla; invented actor or action is rejected',()=>{
 for(const side of [0,1])for(const gorilla of [false,true]){
  const f=battle({side,gorilla})
  f.players[side].droneUnit={id:1000,attack:800,skills:[{skillId:700105,skillLv:34}]}
  const r=f.run(),out=inspect(f,r),at=r.trace.findIndex(e=>e.side===side&&e.slot===7)
  assert.ok(at>=0);assert.equal(r.trace[at].heroId,1000);assert.equal(r.trace[at].skillId,700105)
  assert.equal(out.status,'retained-modeled-trace-only');assert.ok(out.windows.length>0)
  assert.ok(out.windows.every(w=>w.actualGrant===false&&w.actualLayerOwner==='unresolved'&&!w.consumption&&
   (gorilla?w.candidateSlots.length===0:w.candidateSlots.join(',')==='1,3,5')))
  for(const change of [e=>e.slot=6,e=>e.heroId=50006,e=>e.skillId=500662]){
   const bad=structuredClone(r);change(bad.trace[at]);assert.equal(inspect(f,bad).status,'unknown')
  }
  if(gorilla){
   const bad=structuredClone(r),fake={...bad.trace[at],slot:6,heroId:f.players[side].gorilla.id}
   bad.trace.splice(at+1,0,fake);assert.equal(inspect(f,bad).status,'unknown')
  }
 }
})
test('complete synthetic slice may start at arbitrary nonnegative event ordinal and at battle clock zero',()=>{
 const x=fixture();x.rows.forEach(e=>e.order+=7);x.rows[0].ms=0
 const o=classifyTacticCharge(x);assert.equal(o.status,'synthetic-ledger-only');assert.equal(o.explicitSyntheticDecrements,3)
 for(const ms of [-1,-999]){
  const bad=fixture();bad.rows[0].ms=ms;assert.equal(classifyTacticCharge(bad).status,'unknown')
 }
})
test('oversized sparse metadata or unsupported compiled Murphy-shaped drone abstains',()=>{
 const f=battle(),result=f.run(),r=structuredClone(result)
 r.engineExperiment.applied.length=20001
 assert.equal(inspect(f,r).status,'unknown')
 f.players[0].droneUnit={id:50006,attack:800,skills:[{skillId:500662,skillLv:1}]}
 assert.equal(inspect(f).status,'unknown')
})
