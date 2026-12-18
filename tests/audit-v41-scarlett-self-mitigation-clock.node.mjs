import test from 'node:test'
import assert from 'node:assert/strict'
import { inspectScarlettSelfClock } from '../scripts/audit-v41-scarlett-self-mitigation-clock.mjs'

const u=n=>{const out=[];let x=BigInt(n);while(x>=128n){out.push(Number(x&127n)|128);x>>=7n};return Buffer.from([...out,Number(x)])}
const v=(f,n)=>Buffer.concat([u(f*8),u(n)])
const l=(f,parts)=>{const bytes=Buffer.concat(parts);return Buffer.concat([u(f*8+2),u(bytes.length),bytes])}
const f=(i,x)=>{const b=Buffer.alloc(4);b.writeFloatLE(x);return Buffer.concat([u(i*8+5),b])}
const poison=Buffer.from([255])
const target=(i,...marks)=>l(7,[v(1,i),l(3,[poison]),...marks])
const marker=({id=502615,end=18090,stat=76050,value=.24,remove=0}={})=>
  l(6,[v(1,id),l(2,[v(1,stat),f(2,value)]),v(4,remove),v(5,end)])
const otherMarker=id=>l(6,[v(1,id),v(2,1)]) // If sibling data is decoded, this wrong wire type would fail.
const act=(phase,order,time,targets,{id=55,effect=5026150,skill=502615,actor=1}={})=>l(2,[
  v(1,id),v(2,order),v(3,time),v(4,actor),v(5,phase),v(6,skill),...targets,v(15,effect)
])
function battle(actions,{mode=8,bonus=[],replacement=null}={}){
 const heroes=Array.from({length:10},(_,k)=>l(8,[v(1,k===0?50026:50006+k),v(3,k+1),
   v(4,1234567890123456790n+BigInt(k)),l(9,[poison]),v(16,1),
   ...(k===0?[l(5,[v(1,502615),v(2,30),v(3,2)]),...bonus]:[])
 ]))
 return Buffer.concat([v(1,1234567890123456789n),v(2,mode),l(6,[]),l(6,[]),...heroes,
   l(12,[...actions,...(replacement?[replacement]:[])]),l(16,[poison]),v(20,8)])
}
const p1=act(1,8,9090,[target(1),target(2)])
const p3=act(3,9,9090,[target(1,marker()),target(2,otherMarker(502600),otherMarker(502635))])

test('positive self marker carries ordered explicit P1, T, and untouched E; unneeded fields and sibling markers are not read',()=>{
 const r=inspectScarlettSelfClock(battle([p1,p3]))
 assert.equal(r.qualifiedOwners,1)
 assert.equal(r.acceptedOwners,1)
 assert.equal(r.eligibleP1,1)
 assert.equal(r.candidateP3,1)
 assert.deepEqual(r.pairs,[{issue:9090,T:9090,E:18090}])
 assert.deepEqual(r.excluded,{})
})

test('mode 11, 24 and unspecified mode never project detail for the ordinary cohort',()=>{
 for(const mode of [0,11,24]){
   const r=inspectScarlettSelfClock(battle([poison],{mode}))
   assert.equal(r.ordinary,false)
   assert.deepEqual(r.pairs,[])
 }
})

test('preserves late relative-like E as well as an absolute raw clock; no E>T prefilter',()=>{
 const late=act(1,8,18180,[target(1)])
 for(const end of [9000,27180]){
   const r=inspectScarlettSelfClock(battle([late,act(3,9,18180,[target(1,marker({end}))])]))
   assert.deepEqual(r.pairs,[{issue:18180,T:18180,E:end}])
 }
})

test('ambiguous repeats, unmatched P1 or slot, and wrong effect never pair',()=>{
 const wrong=[
   [p1,p3,p3],
   [p1,act(3,7,9090,[target(1,marker())])],
   [p3,p1],
   [p3],
   [act(1,8,9090,[target(2)]),p3],
   [p1,act(3,9,9090,[target(1,marker())],{effect:5026140})],
   [p1,act(3,9,0,[target(1,marker())])],
   [p1,p3,act(1,10,9090,[target(1)],{id:56}),act(3,11,9090,[target(1,marker())],{id:56})]
 ]
 for(const event of wrong) assert.deepEqual(inspectScarlettSelfClock(battle(event)).pairs,[])
})

test('wrong marker, remove, wrong stat, duplicate address, and off-owner additions do not qualify',()=>{
 for(const targets of [
   [target(1,otherMarker(502600),otherMarker(502635))],
   [target(1,marker({remove:1}))],
   [target(1,marker({stat:75251}))],
   [target(1,marker()),target(1)],
   [target(1,marker(),marker())],
   [target(2,marker())],
   [target(1,marker({end:0}))],
   [target(1,marker({value:-.24}))],
   [target(1,marker()),target(2,marker())]
 ]) assert.deepEqual(inspectScarlettSelfClock(battle([p1,act(3,9,9090,targets)])).pairs,[])
})

test('overlapping skill family or replaced slot cannot establish the exact carry',()=>{
 const replaced=l(2,[v(4,3),v(5,8),l(13,[v(3,1),l(9,[poison])])])
 const lower=l(5,[v(1,502614),v(2,30),v(3,3)])
 for(const opt of [{bonus:[lower]},{replacement:replaced}]){
   const r=inspectScarlettSelfClock(battle([p1,p3],opt))
   assert.equal(r.qualifiedOwners,0)
   assert.deepEqual(r.pairs,[])
 }
})
