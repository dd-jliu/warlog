import assert from 'node:assert/strict'
import {MURPHY_DECLARATION} from './wl519-r3-copy-control.mjs'
import {checkMarkerInBrowser} from './simulator-scarlett-top.browser-cases.mjs'
export function makeMurphyTacticCases({u,l,f,read,toPlayer,fixtures}){
  return ['eligible','no-parent','ew29','wrong-child-level','duel'].map((key,i)=>{
    const ew=key==='ew29'?29:30,name='Synthetic Murphy tactic '+key,id=String(1000000000000000991n+BigInt(i))
    const rows=[[500645,30,1],...(key==='no-parent'?[]:[[500655,30,2]]),[500625,30,3],[500635,1,4],[500662,1,5],[500663,key==='wrong-child-level'?2:1,6],[500664,1,7]]
    const pack=Buffer.concat([u(1,id),u(2,key==='duel'?24:8),u(20,8),u(23,0),
      ...[name,'Synthetic other Murphy side'].map(n=>l(6,l(1,l(2,Buffer.from(n)),u(4,98765)),u(6,8100000),u(14,2500))),
      ...[50006,50009,50022,50021,50014,50010,50016,50017,50014,50012].map((h,k)=>
       l(8,u(1,h),u(2,150),u(3,k+1),u(7,30000000),u(9,30000000),u(10,26),u(13,500),u(16,1),
         ...(k===0?[u(18,ew),u(20,0),u(25,0),...rows.map(([sk,lv,pos])=>l(5,u(1,sk),u(2,lv),u(3,pos)))]:[]),
         l(24,u(1,7),l(2,u(6,500))),l(6,u(1,50015),f(2,10000))))])
    const p=toPlayer(read(pack),0);for(const h of p.heroes)delete h.soldiers
    fixtures.push(p);return {id,name,key,eligible:i<2,bin:pack.toString('base64')}
  })
}
export const checkMurphyTactic=opts=>checkMarkerInBrowser(opts,{
  en:/^A Murphy .+: (One follow-up is counted when|No independent follow-up is counted)/,
  zh:/^A 墨菲 .+: (模拟中，墨菲|没有携带对应战技)/,
  de:/^A Murphy .+: (Im Modell zählt ein Folgeeffekt|Ohne die zugehörige Taktik)/
},(lines,lang,version,key)=>{
  const absent={en:/No independent follow-up is counted/,zh:/不单独记后续触发/,de:/kein eigenständiger Folgeeffekt/}[lang]
  assert.ok(!lines.filter(x=>/Murphy|墨菲/.test(x)).some(x=>/<\/?color\b/i.test(x)))
  const effect=MURPHY_DECLARATION[lang]
  const active=key==='eligible'&&version==='v4.1',noParent=key==='no-parent'&&version==='v4.1'
  assert.equal(lines.filter(x=>x.endsWith(effect[0])).length,active?1:0)
  assert.equal(lines.filter(x=>x.endsWith(effect[1])).length,noParent?1:0)
  assert.ok(!lines.filter(x=>/Murphy|墨菲/.test(x)).some(x=>/\b5006(?:41|63|55)\b/.test(x)))
  assert.equal(lines.some(x=>absent.test(x)),key==='no-parent'&&version==='v4.1')
})
