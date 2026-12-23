import assert from 'node:assert/strict'
import {checkMarkerInBrowser} from './simulator-scarlett-top.browser-cases.mjs'
// Four synthetic original BINs plus the standard comparator fit the five-entry local cache.
export function makeMarshallStageCases({u,l,f,read,toPlayer,fixtures}){
 return [['ew0',0],['ew29',29],['ew30',30],['omitted',29]].map(([key,ew],i)=>{
  const name='Synthetic Marshall unlock '+key,id=String(1000000000000000891n+BigInt(i))
  const rows=[[ew===0?500805:500845,30,1],[ew<10?500815:500855,30,2],[500825,30,3],[500835,1,4],
   ...(ew>=20?[[500860,1,5]]:[]),[500861,1,12],[500862,1,10]]
  const pack=Buffer.concat([u(1,id),u(2,8),u(20,8),u(23,0),
   ...[name,'Synthetic Marshall opponent'].map(n=>l(6,l(1,l(2,Buffer.from(n)),u(4,98765)),u(6,8100000),u(14,2500))),
   ...[50008,50009,50022,50021,50014,50010,50016,50017,50014,50012].map((h,k)=>
    l(8,u(1,h),u(2,150),u(3,k+1),u(7,30000000),u(9,30000000),u(10,26),u(13,500),u(16,1),
     ...(k===0?[...(key==='omitted'?[]:[u(18,ew)]),u(20,0),u(25,0),...rows.map(([sk,lv,slot])=>l(5,u(1,sk),u(2,lv),u(3,slot)))]:[]),
     l(24,u(1,7),l(2,u(6,500))),l(6,u(1,50015),f(2,10000))))])
  const p=toPlayer(read(pack),0)
  for(const h of p.heroes)delete h.soldiers
  fixtures.push(p)
  return{id,name,key,eligible:key==='ew0'||key==='ew29',bin:pack.toString('base64')}
 })
}
export const checkMarshallStage=opts=>checkMarkerInBrowser(opts,{
 en:/^A Marshall · .+the effect unlocks at Lv\. 30/,zh:/^A 马歇尔 · .+效果需 30 级解锁/,de:/^A Marshall · .+erst auf Stufe 30 freigeschaltet/
},(lines,lang,version,key)=>{
 const opening={zh:'本次试用首攻调整：',en:'Opening attack timing adjusted:',de:'Zeitpunkt des ersten Angriffs geändert:'}[lang]
 // These fixtures contain no eligible DVA or McGregor. A stage veto must never be shown as an opening-clock change.
 assert.ok(!lines.some(line=>line.startsWith(opening)),key+' '+lang+' '+lines.join(' | '))
 if(version!=='v4.1'||!['ew0','ew29'].includes(key))return
 const lv=key.slice(2), expected=lang==='en'?'Lv. '+lv:lang==='zh'?'专武为 '+lv+' 级':'Stufe '+lv+';'
 assert.ok(lines.some(x=>x.includes(expected)),key+' '+lang+' '+lines.join(' | '))
})
