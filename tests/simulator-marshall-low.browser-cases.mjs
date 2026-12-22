import assert from 'node:assert/strict'
import {checkMarkerInBrowser} from './simulator-scarlett-top.browser-cases.mjs'

// Fresh in-memory protobuf only. Compare two exact low ranks with explicit zero speed with the
// absent-speed control under the same cached-BIN browser path as normal users.
export function makeMarshallLowBrowserCases({u,l,f,read,toPlayer,fixtures},mid=false){
 return (mid?['two-star','three-star','four-star','missing-speed','duel']:['zero-star','one-star','missing-speed','duel']).map((key,i)=>{
  const star=mid?(i>=3?2:i+2):(i===1?1:0), lv=[1,1,5,10,20][star],id=String(1000000000000000061n+BigInt(i)),name='Synthetic Marshall '+key
  const pack=Buffer.concat([u(1,id),u(2,key==='duel'?24:8),u(20,8),u(23,0),
   ...[name,'Synthetic Marshall opponent'].map(n=>l(6,l(1,l(2,Buffer.from(n)),u(4,98765)),u(6,8100000),u(14,2500))),
   ...[50006,50009,50022,50008,50027,50006,50010,50016,50017,50014].map((h,k)=>
     l(8,u(1,h),u(2,150),u(3,k+1),u(7,30000000),u(9,30000000),u(10,k===3?1+star*5:26),u(13,500),u(16,1),
       ...(k===3?[u(18,0),u(25,0),u(20,0),l(5,u(1,500810+star),u(2,lv),u(3,2)),
         ...(key==='missing-speed'?[]:[l(6,u(1,75750),f(2,0))])]:[]),
       l(24,u(1,7),l(2,u(6,500))),l(6,u(1,50015),f(2,10000))))])
  const player=toPlayer(read(pack),0)
  assert.equal(player.heroes[3].id,50008)
  for(const hero of player.heroes)delete hero.soldiers
  fixtures.push(player)
  if(i===0) fixtures.push(toPlayer(read(pack),1))
  return {id,name,key,star,bin:pack.toString('base64')}
 })
}
export const marshallLowNotes={
 eligible:({key})=>!['missing-speed','duel'].includes(key),
 matches:({key,star})=>{
  if(star>=2){
   const bps=[675,1050,1200][star-2],sec=star===4?8:7
   const note=(lang,txt)=>new RegExp('^A .+'+new Intl.NumberFormat(lang,{style:'percent',maximumFractionDigits:2}).format(bps/10000).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+txt,'u')
   return {en:note('en',' attack for '+sec+' seconds.*Attack applied; the \\+10% crit-rate effect is not simulated'),
    zh:note('zh',' 攻击，持续 '+sec+' 秒.*已计入攻击加成；未模拟 \\+10% 暴击率'),
    de:note('de',' Angriff.*Angriff ist berücksichtigt; \\+10 % Krit-Chance werden nicht simuliert')}
  }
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
