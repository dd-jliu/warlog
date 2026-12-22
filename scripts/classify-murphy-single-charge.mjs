// Offline evidence contract. No reader, simulator, Fit, filesystem or network dependency.
// This is an intentionally narrow first admissible slice, not a general combat reducer.
import {heroSkills} from '../src/dict/heroskills.js'

const schema='warlog/murphy-single-charge-fixture-v1', MURPHY=50006, MARKER=500640
const int=Number.isSafeInteger
const id=v=>typeof v==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,47}$/.test(v)
const hex=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
const is=(v,lo,hi)=>int(v)&&v>=lo&&v<=hi
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k))
const keys=s=>s.split(' ')
const unknown=(reason,at)=>({status:'unknown',reason,...(int(at)?{order:at}:{})})
const unit=u=>exact(u,keys('key kind hero side slot'))&&id(u.key)&&u.kind==='original-regular'&&
 int(u.hero)&&Object.hasOwn(heroSkills,u.hero)&&is(u.side,0,1)&&is(u.slot,1,5)
// Keep skill and owner paired. A tactic, child, familiar-looking name or same target does not qualify.
const basicOwners=new Map([[500605,50006],[500645,50006],[501405,50014]])
const sameUnit=(x,y)=>x.key===y.key&&x.kind===y.kind&&x.hero===y.hero&&x.side===y.side&&x.slot===y.slot
const fingerprints=keys('attackerBuild targetBuild attackerLive targetLiveWithoutCharge modeBuffs fitRevision ratioRevision referenceRevision')
const comparisonFields=[...fingerprints,'attack','defense']
const context=c=>exact(c,comparisonFields)&&fingerprints.every(k=>hex(c[k]))&&
 Number.isFinite(c.attack)&&c.attack>0&&Number.isFinite(c.defense)&&c.defense>=0
const fields={
 parent:'actor skill effect level source',
 grant:'actor target parent child effect marker source before after layers',
 release:'actor target skill effect level source',
 impact:'actor target cast skill effect level packet count damage critical absorbed countBefore source context',
 consume:'actor target impact packet grant marker source before after'
}
const header=keys('kind id order ms')
const keyed=(row,k)=>exact(row,[...header,...keys(fields[k])])

// Every event is an externally attested, typed fact in the synthetic contract.
// A reader cannot produce these fields merely by assigning an ordinal to raw rows.
export function classifyMurphySingleCharge(x){
 const shape=keys('schema evidence game mode complete ordered living startingCharges parentNormalPhase owner recipient attacker weaponLevel child attackerWeaponLevel attackSkill opening rows')
 if(!exact(x,shape)||x.schema!==schema||x.evidence!=='constructed-fixture'||x.game!=='1.0.328'||
    x.mode!==8||x.complete!==true||x.ordered!==true||x.living!==true||x.startingCharges!==0||
    x.parentNormalPhase!==0||!Array.isArray(x.rows)||!x.rows.length||x.rows.length>512)return unknown('missing-complete-ordered-slice')
 const o=x.owner,t=x.recipient,a=x.attacker
 if(!unit(o)||!unit(t)||!unit(a)||o.hero!==MURPHY||basicOwners.get(x.attackSkill)!==a.hero||o.side!==t.side||o.side===a.side||
    t.slot>2||a.key===o.key||a.key===t.key||((o.slot===t.slot||o.key===t.key||o.hero===t.hero)&&!sameUnit(o,t)))
  return unknown('unverified-original-identities')
 const normal=x.child===500660, parentId=normal?500645:500655
 if(!(normal||x.child===500661)||!is(x.weaponLevel,normal?1:10,29)||
    !(x.attackSkill===500645?is(x.attackerWeaponLevel,1,29):x.attackerWeaponLevel===0))
  return unknown('unproven-weapon-or-packet-branch')
 const op=x.opening
 if(!exact(op,keys('source ownerKey ownerRank parentId parentLv childId childLv attackerKey attackerRank attackId attackLv'))||
    op.source!=='matched-original-carries'||op.ownerKey!==o.key||op.ownerRank!==26||op.parentId!==parentId||op.parentLv!==30||
    op.childId!==x.child||op.childLv!==1||op.attackerKey!==a.key||op.attackerRank!==26||op.attackId!==x.attackSkill||op.attackLv!==30)
  return unknown('unmatched-original-carry-levels')
 // Only the exact five-star physical Cannon Fire variants and base Double Trajectory are whitelisted.
 // The record additionally has to prove one positively delivered packet, not just one declaration.
 const seen=new Set(), packets=new Set(), result=[]
 let parent=null,parentCasts=0,grant=null,release=null,pending=null,consumed=false,ms=-1,previous=null
 for(const r of x.rows){
  if(!r||!Object.hasOwn(fields,r.kind)||!keyed(r,r.kind)||!id(r.id)||seen.has(r.id)||
     !is(r.order,0,Number.MAX_SAFE_INTEGER)||previous!==null&&r.order!==previous+1||
     !is(r.ms,0,Number.MAX_SAFE_INTEGER)||r.ms<ms)
   return unknown('unexpected-row-duplicate-or-order-gap',r?.order)
  seen.add(r.id);previous=r.order;ms=r.ms
  if(pending&&r.kind!=='consume')return unknown('missing-linked-decrement',r.order)
  if(release&&r.kind!=='impact')return unknown('ambiguous-or-unsettled-release',r.order)
  if(r.kind==='parent'){
   if(grant||r.actor!==o.key||r.source!=='observed-parent-cast'||r.skill!==parentId||r.effect!==parentId*10||r.level!==30||
      ++parentCasts>(normal?2:1))return unknown('unmatched-parent-activation',r.order)
   if(parentCasts===(normal?2:1))parent=r.id
  }else if(r.kind==='grant'){
   if(grant||!parent||r.parent!==parent||r.actor!==o.key||r.target!==t.key||r.child!==x.child||r.effect!==x.child*10||
      r.marker!==MARKER||r.source!=='parent-linked-stack-application'||r.before!==0||r.after!==1||r.layers!==1)
    return unknown('unbound-grant-duplicate-or-layers',r.order)
   grant=r.id
  }else if(r.kind==='release'){
   if(r.actor!==a.key||r.target!==t.key||r.skill!==x.attackSkill||r.effect!==x.attackSkill*10||
      r.level!==30||r.source!=='observed-hostile-normal-release')return unknown('unknown-or-nonnormal-release',r.order)
   release=r.id
  }else if(r.kind==='impact'){
   const active=grant!==null&&!consumed
   if(!release||r.cast!==release||r.actor!==a.key||r.target!==t.key||r.skill!==x.attackSkill||r.effect!==x.attackSkill*10||
      r.level!==30||!id(r.packet)||packets.has(r.packet)||r.count!==1||r.source!=='attributed-single-direct-physical'||
      !Number.isFinite(r.damage)||r.damage<=0||r.critical!==false||r.absorbed!==0||r.countBefore!==(active?1:0))
    return unknown('impact-not-a-unique-qualified-packet',r.order)
   if(!context(r.context))return unknown('incomplete-comparison-key',r.order)
   release=null;packets.add(r.packet)
   // Exclude the charge itself, hit result, time, event IDs and packet identity;
   // only otherwise identical noncritical, unshielded hits may join this stratum.
   const comparisonKey=JSON.stringify([schema,x.game,x.mode,o.hero,o.side,o.slot,x.weaponLevel,x.child,
    a.hero,a.side,a.slot,x.attackerWeaponLevel,x.attackSkill,r.effect,r.level,t.hero,t.side,t.slot,
    ...comparisonFields.map(k=>r.context[k])])
   result.push({impact:r.id,packet:r.packet,before:active?1:0,after:0,comparisonKey})
   if(active)pending=r
  }else{
   if(!pending||consumed||r.grant!==grant||r.impact!==pending.id||r.packet!==pending.packet||r.actor!==o.key||
      r.target!==t.key||r.marker!==MARKER||r.source!=='impact-linked-stack-decrement'||r.before!==1||r.after!==0)
    return unknown('decrement-not-attributed-to-the-first-hit',r.order)
   pending=null;consumed=true
  }
 }
 if(!consumed||release||pending)return unknown('incomplete-activation-impact-or-consumption')
 const charged=result.find(r=>r.before===1)
 const controls=result.filter(r=>r.before===0&&r.comparisonKey===charged.comparisonKey).map(r=>r.impact)
 return {status:'synthetic-ledger-only',grant,chargedImpact:charged.impact,matchingUncharged:controls,observations:result}
}
