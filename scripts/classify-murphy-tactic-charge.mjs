// Offline diagnostic only. This file is not imported by the Simulator. The
// constructed-fixture contract deliberately accepts only explicit synthetic facts;
// the separate retained-trace adapter never treats model declarations as game grants.
import {isMurphyDeclaration} from '../src/sim41-murphy-tactic-declaration.js'
import {gorillaHp,supportOf} from '../src/sim4.js'
const HERO=50006,PARENT=500655,CHILD=500663,MARKER=500641,GROUP=500640
const int=Number.isSafeInteger
const finite=Number.isFinite
const key=x=>typeof x==='string'&&/^[a-z][a-z0-9_-]{0,40}$/i.test(x)
const fail=reason=>({status:'unknown',reason,actualGrant:false,consumption:false,damageChanged:false,fitChanged:false,reportVerified:false})
const normalOwners=new Map([[500605,50006],[500645,50006],[501405,50014]])
const unit=u=>!!u&&key(u.id)&&int(u.hero)&&u.hero>0&&[0,1].includes(u.side)&&int(u.slot)&&u.slot>=1&&u.slot<=5&&u.kind==='original-regular'
const ownerIs=u=>unit(u)&&u.hero===HERO
const positive=n=>finite(n)&&n>0
// Array iteration helpers skip holes. A missing original slot is not zero HP
// and cannot prove that a complete model snapshot was observed.
function dense(a,n=a?.length){
 if(!Array.isArray(a)||a.length!==n||n>20000)return false
 for(let i=0;i<n;i++){
   const d=Object.getOwnPropertyDescriptor(a,i)
   if(!d||!Object.hasOwn(d,'value'))return false
 }
 return true
}
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const checkContext=x=>x&&['attackerBuild','attackerLive','targetBuild','targetLiveWithoutCharge','modeBuffs','fit','ratio','reference'].every(k=>hash(x[k]))&&positive(x.attack)&&finite(x.defense)&&x.defense>=0
// Exactly three potential regular holders narrows an unordered candidate set
// IF the child can include the caster and all are eligible. It never proves
// actual grants, recipient ordering, projectile arrival, charge count or damage.
export function sourceEligibility(x){
 if(x?.kind!=='constructed-source-estimate'||!ownerIs(x.owner)||x.weapon!==30||x.rank!==26||
    x.parent!==PARENT||x.child!==CHILD||x.childLevel!==1||!Array.isArray(x.living)||x.living.length!==3||
    ![...x.living].every(v=>unit(v)&&v.side===x.owner.side)||new Set(x.living.map(v=>v.id)).size!==3||
    new Set(x.living.map(v=>v.slot)).size!==3||!x.living.some(v=>v.id===x.owner.id&&v.hero===HERO&&v.slot===x.owner.slot)||
    x.support!=='none'||x.ownerCount!==1||x.living.filter(v=>v.hero===HERO).length!==1)return fail('not-unique-three-regular-source-scope')
 return {status:'source-eligibility-only',candidateIds:x.living.map(v=>v.id).sort(),sourceMarker:MARKER,nominalCount:3,
  sourceLayerCap:3,sourceMagnitude:.75,sourceNoOrdinaryExpiry:true,
  requiresAssumption:['caster-is-eligible','all-three-eligible','position9-and-count-application'],actualGrant:false,consumption:false,damageChanged:false,fitChanged:false,reportVerified:false}
}
// Narrow typed explicit-observation fixture, not a population-wide reducer.
// Three completed distinct recipients must actually be declared and attested
// in the P3 ledger. All start with known zero group stacks; at most one
// charge each, no competing normal or other-writer episode. Multi-layer and
// no-consume subsets remain future separate contracts.
export function classifyTacticCharge(x){
 if(x?.schema!=='warlog/murphy-tactic-charge-fixture-v1'||x.evidence!=='constructed-fixture'||x.game!=='1.0.328'||
  x.mode!==8||x.complete!==true||x.ordered!==true||!ownerIs(x.owner)||x.weapon!==30||
  x.rank!==26||!int(x.parentLevel)||x.parentLevel<1||x.parentLevel>40||x.childLevel!==1||
  x.sourceCarriesAttested!==true||x.groupInitiallyEmpty!==true||x.competingWriterObservedAbsent!==true||
  x.pendingUnknownPacketAbsent!==true||x.supportAbsent!==true||!Array.isArray(x.recipients)||x.recipients.length!==3||
  !Array.isArray(x.rows)||x.rows.length>512)return fail('missing-complete-source-and-empty-group')
 const o=x.owner, ids=new Set(),slots=new Set(),recipients=new Map()
 for(const r of x.recipients){
  if(!unit(r)||r.side!==o.side||ids.has(r.id)||slots.has(r.slot)||r.slot===o.slot&&(r.id!==o.id||r.hero!==o.hero)||r.id===o.id&&(r.slot!==o.slot||r.hero!==o.hero))return fail('nonunique-or-wrong-side-recipient')
  ids.add(r.id);slots.add(r.slot);recipients.set(r.id,{u:r,grant:null,release:null,impact:null,consumed:false})
 }
 // One typed original actor per ID and per side/slot, including hostile
 // actors repeated in three different windows. Contradictions fail closed.
 const byId=new Map(),byPlace=new Map()
 const bind=u=>{const place=u.side+':'+u.slot, old=byId.get(u.id)
   if(old&&(old.hero!==u.hero||old.side!==u.side||old.slot!==u.slot)||
      byPlace.has(place)&&byPlace.get(place)!==u.id)return false
   byId.set(u.id,u);byPlace.set(place,u.id);return true}
 if(!bind(o)||x.recipients.some(r=>!bind(r)))return fail('conflicting-original-recipient-identity')
 const events=new Set(),packets=new Set(),observations=[]
 let parent=null,groupApplication=null,lastOrder=null,lastMs=-1,awaiting=null
 for(const e of x.rows){
  if(!e||!key(e.id)||events.has(e.id)||!int(e.order)||e.order<0||lastOrder!==null&&e.order!==lastOrder+1||!int(e.ms)||e.ms<0||e.ms<lastMs)return fail('duplicate-gap-or-unordered-event')
  events.add(e.id);lastOrder=e.order;lastMs=e.ms
  if(awaiting&&e.kind!=='consume')return fail('pending-impact-decrement-missing')
  if(e.kind==='parent'){
   if(parent||e.actor!==o.id||e.side!==o.side||e.skill!==PARENT||e.effect!==PARENT*10||e.level!==x.parentLevel||e.source!=='observed-parent-cast')return fail('wrong-own-parent')
   parent=e.id;continue
  }
  if(e.kind==='grant'){
   const v=recipients.get(e.target)
   if(!parent||!v||v.grant||e.livingAtGrant!==true||e.actor!==o.id||e.parent!==parent||e.child!==CHILD||e.effect!==CHILD*10||e.marker!==MARKER||e.group!==GROUP||
     !key(e.application)||groupApplication!==null&&e.application!==groupApplication||e.before!==0||e.after!==1||e.layers!==1||
     e.source!=='attested-parent-linked-stack-application')return fail('grant-not-attributed-one-empty-layer')
   groupApplication=e.application;v.grant=e.id;continue
  }
  const v=recipients.get(e.target)
  if(!v||!v.grant||v.consumed)return fail('recipient-or-grant-missing-or-already-consumed')
  if(e.kind==='release'){
   if(v.release||v.impact||!unit(e.attacker)||e.actor!==e.attacker.id||e.attacker.side===o.side||e.attacker.id===o.id||e.attacker.id===v.u.id||
      e.attackerAliveAtRelease!==true||e.originalCarry!==true||!bind(e.attacker)||e.attackerRank!==26||!int(e.attackerWeapon)||
      (e.skill===500645?e.attackerWeapon<1||e.attackerWeapon>29:e.attackerWeapon!==0)||
      normalOwners.get(e.skill)!==e.attacker.hero||e.effect!==e.skill*10||e.level!==30||e.source!=='observed-hostile-normal-release')return fail('not-single-known-hostile-normal')
   v.release=e;continue
  }
  if(e.kind==='impact'){
   const r=v.release
   if(!r||v.impact||e.cast!==r.id||e.actor!==r.attacker.id||e.skill!==r.skill||e.effect!==r.effect||e.level!==r.level||
    !key(e.packet)||packets.has(e.packet)||e.count!==1||e.completePacket!==true||e.recipientAliveAtImpact!==true||e.nonperiodicNonrecoil!==true||e.source!=='attributed-single-direct-physical'||
    !positive(e.damage)||e.critical!==false||e.absorbed!==0||e.countBefore!==1||!checkContext(e.context))return fail('positive-unique-packet-not-proved')
   v.impact=e;awaiting=v;packets.add(e.packet);continue
  }
  if(e.kind==='consume'){
   if(awaiting!==v||!v.impact||e.actor!==o.id||e.grant!==v.grant||e.impact!==v.impact.id||e.packet!==v.impact.packet||
     e.marker!==MARKER||e.group!==GROUP||e.before!==1||e.after!==0||e.source!=='attested-impact-linked-stack-decrement')return fail('not-the-explicit-same-owner-decrement')
   v.consumed=true;awaiting=null
   observations.push({recipient:v.u.id,grant:v.grant,impact:v.impact.id,packet:v.impact.packet,before:1,after:0})
   continue
  }
  return fail('unrepresented-interleaving')
 }
 if(!parent||awaiting||[...recipients.values()].some(v=>!v.grant||!v.consumed))return fail('incomplete-three-recipient-isolated-ledger')
 return {status:'synthetic-ledger-only',marker:MARKER,group:GROUP,parent,application:groupApplication,observations,
  actualGrant:false,consumption:false,explicitSyntheticDecrements:observations.length,
  damageChanged:false,fitChanged:false,reportVerified:false}
}

// A read-only adapter for the *retained modeled trace*, never a typed P3/P2
// source. It doesn't authenticate who actually held/consumed a game charge.
// Whole-batch engineRules counters are intentionally not used. Windows stop at
// the next same-side declaration for reading convenience, not at expiry.
const writers=new Set([500660,500661,500662,CHILD])
const sourceSlots=(p,slot,hasParent)=>{
 const h=p.heroes[slot-1], rows=h?.skills
 if(h?.id!==HERO||h.star!==26||h.weapon!==30||!int(h.level)||h.level<31||
    p.heroes.filter(v=>v?.id===HERO).length!==1||!Array.isArray(rows))return false
 const core=[500645,PARENT,500625,500635], extra=[500662,CHILD,500664]
 if(rows.length!==(hasParent?7:6))return false
 const ids=new Set(),places=new Set()
 for(const s of rows){
   const i=core.indexOf(s?.skillId)
   if(!int(s?.skillLv)||s.skillLv<1||!int(s.slot)||ids.has(s.skillId)||places.has(s.slot)||
      (i>=0?(s.slot!==i+1||s.skillLv>(i===3?1:40)):(!extra.includes(s.skillId)||s.skillLv!==1||s.slot<5||s.slot>7)))return false
   ids.add(s.skillId);places.add(s.slot)
 }
 return ids.has(PARENT)===hasParent&&[...core.filter(id=>id!==PARENT),...extra].every(id=>ids.has(id))
}
const modeledIdentity=(p,i)=>({id:'side'+i.side+'-slot'+i.slot,hero:p.heroes[i.slot-1].id,side:i.side,slot:i.slot,kind:'original-regular'})
const modelLayout=p=>{
 if(!dense(p?.heroes,5)||p.heroes.some(v=>!int(v?.id)||v.id<=0||!finite(v.hp)||v.hp<0))return null
 const g=gorillaHp(p.gorilla)>0,drone=Array.isArray(p.droneUnit?.skills)
 // Missing/contradictory support HP is not proof of no support. This is
 // constrained to the layout the model compiles, not the game's roster.
 const gh=p.gorilla?.hp??p.gorilla?.maxHp
 const knownGorilla=!p.gorilla||(finite(gh)&&gh>=0)||typeof gh==='string'&&/^\d+$/.test(gh)&&finite(Number(gh))
 try{
   if(drone&&!dense(p.droneUnit.skills))return null
   const compiled=supportOf(p),support=new Map()
   if(compiled.length!==Number(g)+Number(drone))return null
   for(const u of compiled){
     if(![6,7].includes(u.slot)||support.has(u.slot)||!int(u.id)||u.id<=0||
        u.id===HERO||p.heroes.some(h=>h.id===u.id)||!dense(u.skills))return null
     // Gorilla has no modeled cast inventory; a drone occupies slot 7 even
     // when its position in the compact HP array is index 5. Bind by the
     // compiled slot, not by indexing that array with slot-1.
     if(u.slot===6&&(!g||u.target!==true)||u.slot===7&&(!drone||u.target!==false))return null
     const skills=new Set(u.skills.map(sk=>sk.id))
     if([...skills].some(id=>!int(id)||id<=0))return null
     support.set(u.slot,{id:u.id,skills})
   }
   return {length:5+compiled.length,gorilla:g,drone,knownGorilla,support}
 }catch{return null}
}
function boundModeledEvent(e,p,layout){
 if(e.slot<=5)return p.heroes[e.slot-1].id===e.heroId
 const support=layout.support.get(e.slot)
 return !!support&&support.id===e.heroId&&support.skills.has(e.skillId)
}
const positiveModelNormal=(e,p)=>{
 const h=p.heroes[e.slot-1], expected=normalOwners.get(e.skillId)
 const rows=Array.isArray(h?.skills)?h.skills.filter(s=>s?.skillId===e.skillId):[]
 return !!expected&&h?.id===expected&&e.heroId===expected&&h.star===26&&int(h.weapon)&&
   (e.skillId===500645?h.weapon>=1&&h.weapon<=29:h.weapon===0)&&rows.length===1&&rows[0].skillLv===30
}
export function diagnoseRetainedMurphyCharge(x){
 if(x?.kind!=='warlog/murphy-tactic-retained-model-trace-v1'||
   !dense(x.players,2)||
   x.result?.engineExperiment?.effective!=='v4.1'||!dense(x.result?.engineExperiment?.applied)||
   !Array.isArray(x.result?.trace)||x.result.trace.length>20000||!dense(x.result.trace))return fail('not-bounded-retained-alpha-trace')
 const players=x.players, layout=players.map(modelLayout),trace=x.result.trace
 if(layout.some(v=>!v))return fail('invalid-modeled-layout')
 const receipts=x.result.engineExperiment.applied.filter(isMurphyDeclaration)
 if(!receipts.length||new Set(receipts.map(r=>r.side)).size!==receipts.length||
   receipts.some(r=>!sourceSlots(players[r.side],r.slot,r.parentScheduled)))return fail('no-matching-wl382-declaration-receipt')
 const bySide=new Map(receipts.map(r=>[r.side,r]))
 const eventsBySide=[[],[]], declarationIndices=[[],[]]
 let last=-1
 for(const [i,e] of trace.entries()){
   if(!e||!finite(e.t)||e.t<0||e.t<last||![0,1].includes(e.side)||!int(e.slot)||e.slot<1||e.slot>7||
      !int(e.heroId)||e.heroId<=0||!int(e.skillId)||e.skillId<=0||!boundModeledEvent(e,players[e.side],layout[e.side])||
      !dense(e.hits)||!dense(e.hp,2)||
      e.hp.some((row,j)=>!dense(row,layout[j].length)||row.some(n=>!finite(n)||n<0)))return fail('unordered-or-unbound-modeled-event')
   last=e.t
   if(e.slot<=5&&e.heroId===HERO&&writers.has(e.skillId))eventsBySide[e.side].push({index:i,at:e.t,slot:e.slot,skillId:e.skillId})
   if(e.modeledTrigger!=='own-ally-grant'||e.skillId!==CHILD)continue
   const r=bySide.get(e.side),parent=trace[i-1]
   if(!r?.parentScheduled||r.slot!==e.slot||e.heroId!==HERO||e.modeledParentSkillId!==PARENT||
      !parent||parent.skillId!==PARENT||parent.heroId!==HERO||parent.slot!==e.slot||parent.side!==e.side||parent.t!==e.t||
      parent.hits.length!==0||e.hits.length!==0||
      e.hp.some((h,j)=>h.some((v,k)=>v!==parent.hp[j][k])))return fail('child-without-exact-modeled-own-parent')
   declarationIndices[e.side].push(i)
   if(declarationIndices[e.side].length>128)return fail('retained-declaration-window-limit')
 }
 const windows=[]
 for(const r of receipts){
   const p=players[r.side],other=players[1-r.side],l=layout[r.side],decls=declarationIndices[r.side]
   const carriedWriters=p.heroes.flatMap((h,k)=>(Array.isArray(h.skills)?h.skills:[])
     .filter(s=>h.id===HERO&&writers.has(s?.skillId)&&!(k+1===r.slot&&s.skillId===CHILD))
     .map(s=>({slot:k+1,skillId:s.skillId})))
   for(const [j,i] of decls.entries()){
     const e=trace[i],hp=e.hp[r.side],end=decls[j+1]??trace.length
     const living=p.heroes.flatMap((h,k)=>hp[k]>0?[modeledIdentity(p,{side:r.side,slot:k+1})]:[])
     const support=!l.knownGorilla? 'unknown' : l.gorilla&&hp[5]>0?'gorilla':'none'
     const eligibility=sourceEligibility({kind:'constructed-source-estimate',owner:modeledIdentity(p,r),weapon:30,rank:26,
       parent:PARENT,child:CHILD,childLevel:1,living,support,ownerCount:1})
     const candidateSlots=eligibility.status==='source-eligibility-only'?living.map(u=>u.slot):[]
     const candidateHits=[]
     for(let k=i+1;k<end;k++){
       const hitEvent=trace[k]
       if(hitEvent.side===r.side||hitEvent.slot>5||!positiveModelNormal(hitEvent,other)||hitEvent.hits.length!==1)continue
       const h=hitEvent.hits[0],slot=h?.slot
       if(!candidateSlots.includes(slot)||!(trace[k-1].hp[r.side][slot-1]>0)||
          !positive(h.damage)||h.crit!==false||h.absorbed!==0)continue
       candidateHits.push({index:k,at:hitEvent.t,attackerSide:hitEvent.side,attackerSlot:hitEvent.slot,
         skillId:hitEvent.skillId,recipientSlot:slot,evidence:'modeled-hit-candidate-not-observed-packet'})
     }
     windows.push({side:r.side,ownerSlot:r.slot,modeledParentIndex:i-1,modeledDeclarationIndex:i,modeledDeclarationAt:e.t,
       sourceEligibility:eligibility.status,sourceEligibilityReason:eligibility.reason??null,
       candidateSlots,assumptions:eligibility.requiresAssumption??[],scope:'source-only-unordered-candidates',
       competingCarriedWriters:carriedWriters,
       priorPossibleWriterCount:eventsBySide[r.side].filter(v=>v.index<i).length,
       possibleWriterEventsBeforeNextDeclaration:eventsBySide[r.side].filter(v=>v.index>i&&v.index<end),
       modeledHostileAutoCandidates:candidateHits,
       actualLayerState:'unresolved',actualLayerOwner:'unresolved',actualGrant:false,consumption:false,comparisonReady:false})
   }
 }
 windows.sort((a,b)=>a.modeledDeclarationIndex-b.modeledDeclarationIndex)
 return {status:'retained-modeled-trace-only',scope:'first-retained-trace-not-batch',sourceVersion:'1.0.328',
   marker:MARKER,group:GROUP,owners:receipts.map(r=>({side:r.side,slot:r.slot,parentScheduled:r.parentScheduled,
     declarationsInRetainedTrace:declarationIndices[r.side].length})),windows,
   actualGrant:false,consumption:false,damageChanged:false,fitChanged:false,reportVerified:false,
   limitations:['no-typed-actual-grant','shared-marker-group-overlap-unresolved','no-packet-linked-layer-decrement','no-fitted-ratio-calibration']}
}
