import test from 'node:test'
import assert from 'node:assert/strict'
import { compareGorillaRiotDenominators as compare } from '../scripts/gorilla-riot-outgoing-contrast.mjs'
const fixed={sameEffectiveDamageContext:true,randomFactorRatio:[1,1],randomFactorBasis:'controlled-roll'}
const bounded={sameEffectiveDamageContext:true,randomFactorRatio:[.99,1.01],randomFactorBasis:'independent-random-factor-bound'}
const shot=(curr,overall,gross,over={})=>({
 mode:8,version:8,kind:'ordered-ordinary-normal',heroId:1000000,unitType:4,skillId:800004,effectId:8000040,
 originalActor:true,actorIdentity:'synthetic-exact-gorilla',carrySlot:2,skillLevel:12,
 p11Bound:true,sameKeyP1P2:true,singlePositiveP2:true,counter:false,
 target:{unitType:1,original:true,opponent:true,identity:'synthetic-exact-regular-opponent',linkedToDeclaration:true},
 damage:{channel:'gross-p2',amount:gross,error:0,unclipped:true},
 attackProperties:{52012:curr,52014:overall},crit:{applied:false,verified:true,factor:1},...over
})
const a=shot(100,300,200), b=shot(100,390,260)
test('a same-carry gross comparison can separate the two supplied attack properties locally',()=>{
 assert.deepEqual(compare(a,b,fixed),{status:'local-contrast-only',compatibleProperty:52014,
    actual:[1.3,1.3],byField:{52012:[1,1],52014:[1.3,1.3]}})
 const reverse=compare(a,shot(130,300,260),fixed)
 assert.equal(reverse.compatibleProperty,52012)
})
test('equal HP-capped credit can hide a separating gross difference and cannot be substituted',()=>{
 const cap=x=>({...x,damage:{...x.damage,amount:Math.min(150,x.damage.amount),channel:'hp-capped-credit'}})
 assert.equal(cap(a).damage.amount,cap(b).damage.amount)
 assert.equal(compare(cap(a),cap(b),fixed).status,'abstain')
 assert.equal(compare(a,{...b,damage:{...b.damage,channel:'shield-debit'}},fixed).status,'abstain')
 assert.equal(compare(a,{...b,damage:{...b.damage,unclipped:false}},fixed).status,'abstain')
})
test('proportional movement and overlapping nuisance intervals cannot identify the denominator',()=>{
 assert.equal(compare(a,shot(120,360,240),fixed).status,'not-separating')
 assert.equal(compare(a,b,{...bounded,randomFactorRatio:[.8,1.25]}).status,'not-separating')
 assert.equal(compare(a,b,{...bounded,randomFactorBasis:'builtin-spread'}).status,'abstain')
 assert.equal(compare(a,b,{...bounded,randomFactorBasis:'controlled-roll'}).status,'abstain')
})
test('wrong skill variant or level, unverified status, wrong mode, and changed context are not controls',()=>{
 for(const delta of [
  {skillId:800005,effectId:8000050},{skillLevel:13},{skillLevel:26},{unitType:1},
  {mode:9},{counter:true},{p11Bound:false},{originalActor:false},{sameKeyP1P2:false},{singlePositiveP2:false},
  {actorIdentity:'other-gorilla'},{target:{...b.target,unitType:4}},{target:{...b.target,identity:'other-target'}},
 ])assert.equal(compare(a,{...b,...delta},fixed).status,'abstain',JSON.stringify(delta))
 assert.equal(compare(a,b,{...fixed,sameEffectiveDamageContext:false}).status,'abstain')
})
test('an omitted crit flag cannot stand for noncrit; marked crit works only with equal attested effective multipliers',()=>{
 const make=(x,f,verified=true)=>({...x,crit:{applied:true,verified,factor:f}})
 for(const bad of [{},{verified:true,factor:1},{applied:false,verified:false,factor:1}])
  assert.equal(compare(a,{...b,crit:bad},fixed).status,'abstain')
 assert.equal(compare(make(a,1.8),make(b,1.9),fixed).status,'abstain')
 assert.equal(compare(make(a,1.8),make(b,1.8,false),fixed).status,'abstain')
 assert.equal(compare(make(a,1.8),make(b,1.8),fixed).compatibleProperty,52014)
})
test('independent tolerance admits a contained measurement but never forces the nearest answer',()=>{
 assert.equal(compare(a,{...b,damage:{...b.damage,error:1}},bounded).status,'local-contrast-only')
 assert.equal(compare(a,{...b,damage:{...b.damage,error:5}},bounded).status,'inconclusive-observation')
 assert.equal(compare(a,shot(100,390,320),bounded).status,'neither-hypothesis')
 assert.equal(compare(a,{...b,attackProperties:{52012:0,52014:390}},bounded).status,'abstain')
})
