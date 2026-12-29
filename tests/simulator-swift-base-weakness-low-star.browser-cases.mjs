import assert from 'node:assert/strict'
import {checkMarkerInBrowser} from './simulator-scarlett-top.browser-cases.mjs'
// Synthetic browser cases for Swift base Weakness Targeting (501510-501514)
// low-star table projection. Each case carries hero 50015 (Swift, missile
// army) with the Weakness Targeting skill in slot 2; the five-star donor
// FIVE_RATIO=1.1631 and source clock 10000 ms are inherited. EW10+ replaces
// the base family with 501550, so weapon must stay 0-9 for the projection
// to fire.
//
// Expected disclosure (trilingual):
//   en: "A Swift · Weakness Targeting: Star X tactic (skill Lv.Y): pct% of
//        the five-star damage ratio; star tiers replace, never add
//        (skill-table estimate). Source-table ATK buff (stars 2+) not
//        simulated."
//   zh: "A 斯威夫特 · 弱点追踪: X星战术（技能等级Y）：五星伤害系数的pct%...
//        源表ATK增益（2星+）未模拟。"
//   de: "A Swift · Schwachpunkt-Angriffe: Taktik mit X Sternen (Skill-Stufe
//        Y): pct % des 5-Sterne-Schadensverhältnisses... ATK-Puff der
//        Quelltabelle (Sterne 2+) nicht simuliert."
export function makeSwiftBaseWeaknessCases({u,l,f,read,toPlayer,fixtures}){
 return ['star0','star1','star2','star3','star4','ew10','five-star'].map((key,i)=>{
  const tiers={star0:501510,star1:501511,star2:501512,star3:501513,star4:501514}
  const lvCaps={star0:1,star1:1,star2:5,star3:10,star4:20}
  const ranks={star0:1,star1:6,star2:11,star3:16,star4:21,ew10:11,'five-star':26}
  const fiveStar=501515
  const tierKey=key==='ew10'?'star2':key
  const skillId=key==='five-star'?fiveStar:tiers[tierKey],skillLv=key==='five-star'?30:lvCaps[tierKey]
  const ew=key==='ew10'?10:0
  const rank=ranks[key]
  const name='Synthetic Swift Weakness Targeting low-star '+key
  const id=String(1000000000000000860n+BigInt(i))
  const rows=[[skillId,skillLv,2]]
  const pack=Buffer.concat([u(1,id),u(2,8),u(20,8),u(23,0),
   ...[name,'Synthetic Swift WT opponent'].map(n=>l(6,l(1,l(2,Buffer.from(n)),u(4,98765)),u(6,8100000),u(14,2500))),
   ...[50015,50009,50022,50021,50014,50010,50016,50017,50014,50012].map((h,k)=>
    l(8,u(1,h),u(2,150),u(3,k+1),u(7,30000000),u(9,30000000),u(10,k===0?rank:26),u(13,500),u(16,1),
     ...(k===0?[u(18,ew),u(20,0),u(25,0),...rows.map(([sk,lv,sl])=>l(5,u(1,sk),u(2,lv),u(3,sl)))]:[]),
     l(24,u(1,7),l(2,u(6,500))),l(6,u(1,50015),f(2,10000))))])
  const p=toPlayer(read(pack),0); for(const h of p.heroes)delete h.soldiers
  fixtures.push(p)
  return {id,name,key,eligible:i<5,bin:pack.toString('base64')}
 })
}
export const checkSwiftBaseWeakness=opts=>checkMarkerInBrowser(opts,{
 en:/^A Swift · Weakness Targeting: Star \d+ tactic/,
 zh:/^A 斯威夫特 · 弱点追踪: \d+星战术/,
 de:/^A Swift · Schwachpunkt-Angriffe: Taktik mit \d+ Sternen/
},(lines,lang,version,key)=>{
 if(version!=='v4.1'||!['star0','star1','star2','star3','star4'].includes(key))return
 const pct={star0:'45.45%',star1:'59.09%',star2:'59.09%',star3:'77.27%',star4:'77.27%'}[key]
 const star={star0:'0',star1:'1',star2:'2',star3:'3',star4:'4'}[key]
 const terms={
  en:{head:'Star '+star+' tactic',pct,note:'skill-table estimate',atk:'ATK buff'},
  zh:{head:star+'星战术',pct,note:'技能表估算',atk:'未模拟'},
  de:{head:'Taktik mit '+star+' Sternen',pct:pct.replace('%',' %'),note:'Schätzung aus der Skilltabelle',atk:'nicht simuliert'}
 }[lang]
 const hit=lines.find(l=>new RegExp('^A (?:Swift|斯威夫特) · (?:Weakness Targeting|弱点追踪|Schwachpunkt-Angriffe):').test(l))
 assert.ok(hit,key+' '+lang+' rendered line missing')
 assert.ok(hit.includes(terms.head),key+' '+lang+' missing head: '+terms.head)
 assert.ok(hit.includes(terms.pct),key+' '+lang+' missing pct: '+terms.pct)
 assert.ok(hit.includes(terms.note),key+' '+lang+' missing note: '+terms.note)
 assert.ok(hit.includes(terms.atk),key+' '+lang+' missing ATK disclosure: '+terms.atk)
 // Negative control: a wrong text must NOT match.
 const wrongText={en:'bonus shot',zh:'追加攻击',de:'Zusatzschuss'}[lang]
 assert.ok(!hit.includes(wrongText),key+' '+lang+' must not contain wrong text: '+wrongText)
})
