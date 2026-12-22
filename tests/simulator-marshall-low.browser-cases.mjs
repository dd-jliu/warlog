import assert from 'node:assert/strict'
import {checkMarkerInBrowser} from './simulator-scarlett-top.browser-cases.mjs'

// Fresh in-memory protobuf only. Compare two exact low ranks with explicit zero speed with the
// absent-speed control under the same cached-BIN browser path as normal users.
export function makeMarshallLowBrowserCases({u,l,f,read,toPlayer,fixtures}){
 return ['zero-star','one-star','missing-speed','duel'].map((key,i)=>{
  const one=key==='one-star',id=String(1000000000000000061n+BigInt(i)),name='Synthetic Marshall '+key
  const pack=Buffer.concat([u(1,id),u(2,key==='duel'?24:8),u(20,8),u(23,0),
   ...[name,'Synthetic Marshall opponent'].map(n=>l(6,l(1,l(2,Buffer.from(n)),u(4,98765)),u(6,8100000),u(14,2500))),
   ...[50006,50009,50022,50008,50027,50006,50010,50016,50017,50014].map((h,k)=>
     l(8,u(1,h),u(2,150),u(3,k+1),u(7,30000000),u(9,30000000),u(10,k===3?(one?6:1):26),u(13,500),u(16,1),
       ...(k===3?[u(18,0),u(25,0),u(20,0),l(5,u(1,one?500811:500810),u(2,1),u(3,2)),
         ...(key==='missing-speed'?[]:[l(6,u(1,75750),f(2,0))])]:[]),
       l(24,u(1,7),l(2,u(6,500))),l(6,u(1,50015),f(2,10000))))])
  const player=toPlayer(read(pack),0)
  assert.equal(player.heroes[3].id,50008)
  for(const hero of player.heroes)delete hero.soldiers
  fixtures.push(player)
  if(i===0) fixtures.push(toPlayer(read(pack),1))
  return {id,name,key,bin:pack.toString('base64')}
 })
}
export const marshallLowNotes={
 eligible:({key})=>['zero-star','one-star'].includes(key),
 matches:({key})=>{
  const sec=key==='one-star'?7:6
  return {en:new RegExp('^A .+living allied heroes gain \\+6\\.15% attack for '+sec+' seconds'),
   zh:new RegExp('^A .+存活的己方英雄获得 \\+6\\.15% 攻击，持续 '+sec+' 秒'),
   de:new RegExp('^A .+'+sec+' Sekunden lang \\+6,15\\s*% Angriff')}
 }
}

export async function checkMarshallLowInBrowser({fixtures,...opts}){
 const all=[]
 const name='Synthetic Marshall opponent'
 const option=await opts.waitUntil(()=>opts.evalJs('Array.from(document.querySelector("#playerSelect1").options).find(o=>o.textContent.startsWith('+JSON.stringify(name+' #')+'))?.value'),'Marshall ordinary opponent')
 assert.equal(await opts.selectValue('#playerSelect1',option),option)
 for(const fixture of fixtures){
  const key=marshallLowNotes.eligible(fixture)?'eligible':'missing-speed'
  const rows=await checkMarkerInBrowser({...opts,fixtures:[{...fixture,key}]},marshallLowNotes.matches(fixture))
  all.push(...rows.map(row=>({...row,key:fixture.key})))
 }
 return all
}
