import test from 'node:test'
import assert from 'node:assert/strict'
import {classifyMurphySingleCharge as read} from '../scripts/classify-murphy-single-charge.mjs'

const unit=(key,hero,side,slot)=>({key,kind:'original-regular',hero,side,slot})
const hash=n=>n.toString(16).padStart(64,'a')
const c={attackerBuild:hash(1),targetBuild:hash(2),attackerLive:hash(3),targetLiveWithoutCharge:hash(4),
 modeBuffs:hash(5),fitRevision:hash(6),ratioRevision:hash(7),referenceRevision:hash(8),attack:10000,defense:1000}
function fixture({side=0,ew=12,child=500660,hostile=500605,self=false}={}){
 const owner=unit('owner',50006,side,self?1:3),recipient=self?{...owner}:unit('ally',50007,side,2)
 const attacker=unit('foe',hostile===501405?50014:50006,1-side,4),target=recipient.key,actor=attacker.key,atk=hostile
 const parentId=child===500660?500645:500655
 const x={schema:'warlog/murphy-single-charge-fixture-v1',evidence:'constructed-fixture',game:'1.0.328',mode:8,
  complete:true,ordered:true,living:true,startingCharges:0,parentNormalPhase:0,owner,recipient,attacker,weaponLevel:ew,
  child,attackerWeaponLevel:hostile===500645?15:0,attackSkill:hostile,rows:[],
  opening:{source:'matched-original-carries',ownerKey:owner.key,ownerRank:26,parentId,parentLv:30,childId:child,childLv:1,attackerKey:actor,attackerRank:26,attackId:hostile,attackLv:30}}
 function packet(id,countBefore,damage){
  x.rows.push({kind:'release',id:'cast'+id,actor,target,skill:atk,effect:atk*10,level:30,source:'observed-hostile-normal-release'},
   {kind:'impact',id:'hit'+id,actor,target,cast:'cast'+id,skill:atk,effect:atk*10,level:30,packet:'packet'+id,count:1,damage,
    critical:false,absorbed:0,countBefore,source:'attributed-single-direct-physical',context:{...c}})
 }
 function parent(id){x.rows.push({kind:'parent',id,actor:owner.key,skill:parentId,effect:parentId*10,level:30,source:'observed-parent-cast'})}
 packet('Before',0,40)
 if(child===500660)parent('first')
 parent('actual')
 x.rows.push({kind:'grant',id:'g',actor:owner.key,target,parent:'actual',child,effect:child*10,marker:500640,
  source:'parent-linked-stack-application',before:0,after:1,layers:1})
 packet('Charged',1,34)
 x.rows.push({kind:'consume',id:'d',actor:owner.key,target,impact:'hitCharged',packet:'packetCharged',grant:'g',marker:500640,
  source:'impact-linked-stack-decrement',before:1,after:0})
 packet('After',0,39)
 // Equal millisecond timestamps are intentional. The explicit capture ordinal, not timestamp, establishes order.
 x.rows.forEach((r,k)=>Object.assign(r,{order:10+k,ms:100+Math.floor(k/3)}))
 return x
}
const r=(x,id)=>x.rows.find(r=>r.id===id)
const renumber=x=>x.rows.forEach((r,i)=>Object.assign(r,{order:i,ms:i}))
const verifyNo=(mutator,opts)=>{
 const x=fixture(opts);mutator(x);const before=structuredClone(x),o=read(x)
 assert.equal(o.status,'unknown',mutator.toString());assert.ok(o.reason);assert.equal(o.observations,undefined)
 assert.deepEqual(x,before)
}
test('exact original normal-pair or tactic parent → one observed stack → first joined impact/decrement; same-time rows follow ordinal',()=>{
 for(const side of [0,1])for(const self of [false,true])for(const hostile of [500605,500645,501405])
 for(const [child,ew] of [[500660,1],[500660,9],[500660,29],[500661,10],[500661,29]]){
  const x=fixture({side,self,hostile,child,ew}),before=structuredClone(x),o=read(x)
  assert.equal(o.status,'synthetic-ledger-only');assert.equal(o.grant,'g');assert.equal(o.chargedImpact,'hitCharged')
  assert.deepEqual(o.observations.map(v=>[v.impact,v.before,v.after]),[['hitBefore',0,0],['hitCharged',1,0],['hitAfter',0,0]])
  assert.deepEqual(o.matchingUncharged,['hitBefore','hitAfter']);assert.deepEqual(x,before)
  assert.equal(JSON.stringify(o).includes('multiplier'),false)
 }
})
test('attest actual parent, original EW and recipient; never upgrade an inert timer, a parent guess or a numerical buff to a charge',()=>{
 const bad=[
  x=>{x.rows=x.rows.filter(r=>r.id!=='first');renumber(x)},x=>{x.rows=x.rows.filter(r=>r.id!=='actual');renumber(x)},
  x=>{r(x,'g').parent='first'},x=>{r(x,'actual').kind='child-timer'},x=>{r(x,'g').source='scheduled-child-clock'},
  x=>{r(x,'actual').source='predicted-cast'},x=>{r(x,'actual').skill=500660},x=>{r(x,'actual').level=29},
  x=>{r(x,'g').actor='other'},x=>{r(x,'g').target='other'},x=>{r(x,'g').child=500661},
  x=>{r(x,'g').effect=5006550},x=>{r(x,'g').marker=500615},x=>{r(x,'g').marker=500641},
  x=>{r(x,'g').layers=2},x=>{r(x,'g').before=1},x=>{r(x,'g').after=2},
  x=>{x.rows.splice(x.rows.indexOf(r(x,'g'))+1,0,{...r(x,'g'),id:'secondGrant'});renumber(x)},
  x=>{x.child=500662},x=>{x.weaponLevel=0},x=>{x.weaponLevel=30},x=>{x.recipient.slot=3},
  x=>{x.owner.rank=26},x=>{x.opening.ownerRank=25},x=>{x.opening.parentLv=29},x=>{x.opening.childId=500663},
  x=>{x.opening.ownerKey='someone-else'},x=>{x.attackerWeaponLevel=30},x=>{x.attacker.hero=50014},x=>{x.attackSkill=501415},x=>{x.parentNormalPhase=1},
  x=>{x.game='future'},x=>{x.mode=24},x=>{x.evidence='report'},x=>{x.startingCharges=null},
  x=>{x.startingCharges=2},x=>{x.complete=false},x=>{x.ordered=false},x=>{x.living=false},
  x=>{x.recipient.kind='gorilla'},x=>{x.attacker.kind='summon'},x=>{x.attacker.side=x.owner.side},
  x=>{x.owner.hero=50007},x=>{x.recipient.key=x.owner.key},x=>{x.recipient.hero=x.owner.hero}
 ]; for(const f of bad)verifyNo(f)
 verifyNo(x=>{x.weaponLevel=9},{ew:10,child:500661})
})
test('require an attributable positive single direct normal on this target and a separate exact decrement; reject ambiguous death, shielding, crit and duplicate packets',()=>{
 for(const f of [
  x=>{r(x,'castCharged').skill=500655},x=>{r(x,'castCharged').effect=5006450},x=>{r(x,'castCharged').target='other'},
  x=>{r(x,'hitCharged').cast='castBefore'},x=>{r(x,'hitCharged').actor=x.owner.key},x=>{r(x,'hitCharged').target='other'},
  x=>{r(x,'hitCharged').source='damage-total'},x=>{r(x,'hitCharged').effect=5006550},x=>{r(x,'hitCharged').count=2},
  x=>{r(x,'hitCharged').critical=true},x=>{r(x,'hitCharged').absorbed=1},x=>{r(x,'hitCharged').damage=0},
  x=>{r(x,'hitCharged').damage=NaN},x=>{r(x,'hitCharged').countBefore=0},x=>{r(x,'hitAfter').packet='packetCharged'},
  x=>{r(x,'d').packet='packetBefore'},x=>{r(x,'d').impact='hitAfter'},x=>{r(x,'d').grant='foreign'},
  x=>{r(x,'d').source='net-hp-shield-loss'},x=>{r(x,'d').marker=500641},x=>{r(x,'d').target='other'},x=>{r(x,'d').after=1},
  x=>{r(x,'d').before=2},x=>{x.rows=x.rows.filter(r=>r.id!=='d');renumber(x)},
  x=>{r(x,'d').id='g'},x=>{r(x,'d').order=r(x,'hitCharged').order},x=>{r(x,'d').ms=1},
  x=>{r(x,'d').order+=2},x=>{x.rows.splice(2,0,{kind:'death',id:'dead'});renumber(x)},
  x=>{x.rows=x.rows.slice(0,x.rows.indexOf(r(x,'d')))},x=>{r(x,'hitAfter').countBefore=1}
 ])verifyNo(f)
})
test('whole comparison key is mandatory; pre/post controls match only identical strata, not equal observed damage',()=>{
 const x=fixture(),baseline=read(x).observations[1].comparisonKey
 for(const field of Object.keys(c)){
  verifyNo(y=>{delete r(y,'hitBefore').context[field]})
  const y=fixture();r(y,'hitBefore').context[field]=typeof c[field]==='number'?c[field]+1:hash(999)
  const o=read(y);assert.equal(o.status,'synthetic-ledger-only');assert.deepEqual(o.matchingUncharged,['hitAfter'],field)
  assert.notEqual(o.observations[0].comparisonKey,baseline)
 }
 for(const v of [1,34,567.8]){r(x,'hitCharged').damage=v;const o=read(x);assert.equal(o.observations[1].comparisonKey,baseline);assert.deepEqual(o.matchingUncharged,['hitBefore','hitAfter'])}
 const z=fixture();for(const id of ['hitBefore','hitAfter'])r(z,id).context.referenceRevision=hash(81)
 assert.deepEqual(read(z).matchingUncharged,[])
 for(const y of [fixture({ew:13}),fixture({side:1}),fixture({self:true}),fixture({hostile:500645}),fixture({child:500661})])
  assert.notEqual(read(y).observations[1].comparisonKey,baseline)
})
