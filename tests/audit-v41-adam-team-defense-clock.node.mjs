import test from 'node:test'
import assert from 'node:assert/strict'
import { inspectOldAdamDefense } from '../scripts/audit-v41-adam-team-defense-clock.mjs'

const u=n=>{const out=[];let x=BigInt(n);while(x>=128n){out.push(Number(x&127n)|128);x>>=7n};return Buffer.from([...out,Number(x)])}
const v=(f,n)=>Buffer.concat([u(f*8),u(n)])
const l=(f,parts)=>{const bytes=Buffer.concat(parts);return Buffer.concat([u(f*8+2),u(bytes.length),bytes])}
const f=(i,x)=>{const bytes=Buffer.alloc(4);bytes.writeFloatLE(x);return Buffer.concat([u(i*8+5),bytes])}
const target=(i,mark)=>l(7,[v(1,i),...(mark?[mark]:[])])
const marker=({id=502272,end=18574,stat=75251,value=.1,remove=0}={})=>
  l(6,[v(1,id),l(2,[v(1,stat),f(2,value)]),v(4,remove),v(5,end)])
const act=(phase,order,time,targets,effect=5022550)=>l(2,[
  v(1,55),v(2,order),v(3,time),v(4,1),v(5,phase),v(6,502255),...targets,v(15,effect)
])
function battle(actions,{level=37,ew=29,bonus=[],cut=25000}={}){
 const heroes=Array.from({length:10},(_,k)=>l(8,[v(1,k===0?50022:50006+k),v(3,k+1),
   v(4,1234567890123456790n+BigInt(k)),v(16,1),
   ...(k===0?[v(18,ew),l(5,[v(1,502255),v(2,level),v(3,2)]),...bonus]:[])
 ]))
 return Buffer.concat([v(1,1234567890123456789n),v(2,8),l(6,[l(1,[v(3,1)])]),l(6,[l(1,[v(3,2)])]),
   ...heroes,l(12,actions),v(16,cut),v(20,8)])
}
const declared=act(1,8,9090,[target(2),target(13),target(6)])
const positive=act(3,9,9354,[target(2,marker()),target(6,marker()),target(13,marker())])
test('only ordered typed friendly original recipients with the unique exact 75251 marker are scored',()=>{
 const r=inspectOldAdamDefense(battle([declared,positive]))
 assert.equal(r.verifiedOwners,1)
 assert.equal(r.packets,1)
 assert.deepEqual(r.byLevel,{37:{entries:1,matched:1,stockExact:0,deltaMs:{9220:1},fromP1Ms:{264:1}}})
 assert.deepEqual(r.excluded,{'recipient-marker-or-expiry-unverified':1,'nonregular-recipient':1})
})
test('unverified carry, ambiguous duplicate/earlier application, wrong effect or marker and removal never become anchors',()=>{
 for(const b of [
   battle([declared,positive,positive]),
   battle([declared,act(3,7,9090,[target(2,marker())])]),
   battle([declared,act(3,9,9354,[target(2,marker())],5022150)]),
   battle([declared,act(3,9,9354,[target(2,marker({id:502225}))])]),
   battle([declared,act(3,9,9354,[target(2,marker({remove:1}))])]),
   battle([declared,act(3,9,9354,[target(2,marker({stat:76050}))])]),
   battle([declared,positive],{ew:9}),
   battle([declared,positive],{cut:9354}),
   battle([declared,positive],{bonus:[l(5,[v(1,502215),v(2,37),v(3,4)])]})
 ]){ const r=inspectOldAdamDefense(b); assert.equal(r.verifiedOwners,0); assert.deepEqual(r.byLevel,{}) }
})
