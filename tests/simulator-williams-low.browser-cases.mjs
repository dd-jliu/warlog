import assert from 'node:assert/strict'
import {checkMarkerInBrowser} from './simulator-scarlett-top.browser-cases.mjs'

// Fresh in-memory protobuf only. Compare exact speed zero and +10% with the
// absent-speed control under the same cached-BIN browser path as normal users.
export function makeWilliamsLowBrowserCases({u,l,f,read,toPlayer,fixtures}){
 return ['zero-star','one-star','missing-speed','locked-slot'].map((key,i)=>{
  const one=key==='one-star',id=String(1000000000000000051n+BigInt(i)),name='Synthetic Williams '+key
  const pack=Buffer.concat([u(1,id),u(2,8),u(20,8),u(23,0),
   ...[name,'Synthetic Williams opponent'].map(n=>l(6,l(1,l(2,Buffer.from(n)),u(4,98765)),u(6,8100000),u(14,2500))),
   ...[50006,50009,50022,50007,50027,50008,50010,50016,50017,50014].map((h,k)=>
     l(8,u(1,h),u(2,k===3&&key==='locked-slot'?4:150),u(3,k+1),u(7,30000000),u(9,30000000),u(10,k===3?(one?6:1):26),u(13,500),u(16,1),
       ...(k===3?[u(18,0),u(25,0),u(20,0),l(5,u(1,one?500711:500710),u(2,1),u(3,2)),
         ...(key==='missing-speed'?[]:[l(6,u(1,75750),f(2,one?.1:0))])]:[]),
       l(24,u(1,7),l(2,u(6,500))),l(6,u(1,50015),f(2,10000))))])
  const player=toPlayer(read(pack),0)
  assert.equal(player.heroes[3].id,50007)
  for(const hero of player.heroes)delete hero.soldiers
  fixtures.push(player)
  return {id,name,key,bin:pack.toString('base64')}
 })
}
export const williamsLowNotes={
 eligible:({key})=>key==='zero-star'||key==='one-star',
 matches:({key})=>{
  const n=key==='one-star'?'25':'15'
  return {en:new RegExp('^A .+living front-row heroes gain \\+'+n+'\\.5% defense for 6 seconds'),
   zh:new RegExp('^A .+存活前排英雄获得 \\+'+n+'\\.5% 防御，持续 6 秒'),
   de:new RegExp('^A .+6 Sekunden lang \\+'+n+',5\\s*% Verteidigung')}
 }
}

export async function checkWilliamsLowInBrowser({fixtures,...opts}){
 const all=[]
 for(const fixture of fixtures){
  const key=williamsLowNotes.eligible(fixture)?'eligible':'missing-speed'
  const rows=await checkMarkerInBrowser({...opts,fixtures:[{...fixture,key}]},williamsLowNotes.matches(fixture))
  all.push(...rows.map(row=>({...row,key:fixture.key})))
 }
 return all
}
