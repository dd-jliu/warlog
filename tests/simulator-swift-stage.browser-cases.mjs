import assert from 'node:assert/strict'
// The production report cache retains five BINs. The two invocations below each use
// a separate profile with at most four stage fixtures plus the existing comparator.
import {checkMarkerInBrowser} from './simulator-scarlett-top.browser-cases.mjs'
export function makeSwiftStageCases({u,l,f,read,toPlayer,fixtures},controls=false){
 return [['ew0',0],['ew9',9],['ew10',10],['ew29',29],['ew30',30],['omitted',0],['duel',29],['saved-only',9]].filter(([key])=>!controls?key.startsWith('ew')&&key!=='ew30':['ew30','omitted','duel','saved-only'].includes(key)).map(([key,ew],i)=>{
  const name='Synthetic Swift stage '+key,id=String(1000000000000000850n+BigInt(i))
  const rows=[[ew===0?501505:501545,30,1],[ew<10?501515:501555,30,2],[501525,30,3],[501535,1,4],
   ...(ew>=20?[[501560,1,5]]:[]),[501562,1,12],[501561,1,10]]
  const pack=Buffer.concat([u(1,id),u(2,key==='duel'?24:8),u(20,8),u(23,0),
   ...[name,'Synthetic Swift opponent'].map(n=>l(6,l(1,l(2,Buffer.from(n)),u(4,98765)),u(6,8100000),u(14,2500))),
   ...[50015,50009,50022,50021,50014,50010,50016,50017,50014,50012].map((h,k)=>
    l(8,u(1,h),u(2,150),u(3,k+1),u(7,30000000),u(9,30000000),u(10,26),u(13,500),u(16,1),
     ...(k===0?[...(key==='omitted'?[]:[u(18,ew)]),u(20,0),u(25,0),...rows.map(([sk,lv,sl])=>l(5,u(1,sk),u(2,lv),u(3,sl)))]:[]),
     l(24,u(1,7),l(2,u(6,500))),l(6,u(1,50015),f(2,10000))))])
  const p=toPlayer(read(pack),0); for(const h of p.heroes)delete h.soldiers
  fixtures.push(p);return {id,name,key,eligible:['ew0','ew9','ew10','ew29'].includes(key),bin:key==='saved-only'?undefined:pack.toString('base64')}
 })
}
export const checkSwiftStage=opts=>checkMarkerInBrowser(opts,{en:/^A Swift · Weapon Lv\./,zh:/^A 斯威夫特 · 此专武等级/,de:/^A Swift · Waffenstufe/},
 (lines,lang,version,key)=>{
  if(version!=='v4.1'||!['ew0','ew9','ew10','ew29'].includes(key))return
  const both=['ew0','ew9'].includes(key),level=key.slice(2)
  const fragment=lang==='zh'?(both?'追加攻击和自身增益':'追加攻击，'):lang==='de'?(both?'Zusatzschuss und Selbstverstärkung':'Zusatzschuss noch'):(both?'bonus shot and self-buff':'bonus shot not')
  assert.ok(lines.some(x=>x.includes(level)&&x.includes(fragment)),key+' '+lang+' '+lines.join(' | '))
 })
