import assert from 'node:assert/strict'
import {checkMarkerInBrowser} from './simulator-scarlett-top.browser-cases.mjs'
export function makeSwiftCases({u,l,f,read,toPlayer,fixtures},mitigationControls=false){
 // The real report cache keeps five originals. Exercise the boundary set in a
 // separate browser run rather than changing retention or losing a control.
 const keys=mitigationControls?['eligible','state-only','existing-reduction','noncanonical-zero']:
  ['eligible','state-only','no-parent','duel','unknown-awakening']
 return keys.map((key,i)=>{
  const ew=key==='state-only'?20:30,name='Synthetic Swift pursuit '+key,id=String(1000000000000000811n+BigInt(i))
  const rows=[[501545,30,1],...(key==='no-parent'?[]:[[501555,30,2]]),[501525,30,3],[501535,1,4],[501560,1,5],
   ...(ew===30?[[501561,1,6]]:[]),[501562,1,7]]
  const pack=Buffer.concat([u(1,id),u(2,key==='duel'?24:8),u(20,8),u(23,0),
   ...[name,'Synthetic Swift opponent'].map(n=>l(6,l(1,l(2,Buffer.from(n)),u(4,98765)),u(6,8100000),u(14,2500))),
   ...[50015,50009,50022,50021,50014,50010,50016,50017,50014,50012].map((h,k)=>
    l(8,u(1,h),u(2,150),u(3,k+1),u(7,30000000),u(9,30000000),u(10,26),u(13,500),u(16,1),
     ...(k===0?[u(18,ew),u(20,0),...(key==='unknown-awakening'?[]:[u(25,0)]),...rows.map(([sk,lv,sl])=>l(5,u(1,sk),u(2,lv),u(3,sl)))]:[]),
     ...(k!==0?[]:key==='eligible'?[l(6,u(1,76050),f(2,0))]:
       key==='existing-reduction'?[l(6,u(1,76050),f(2,.05))]:
       key==='noncanonical-zero'?[l(6,u(1,76050),f(2,.05),f(2,0))]:[]),
     l(24,u(1,7),l(2,u(6,500))),l(6,u(1,50015),f(2,10000))))])
  const p=toPlayer(read(pack),0); for(const h of p.heroes)delete h.soldiers
  fixtures.push(p);return {id,name,key,eligible:!['duel','unknown-awakening'].includes(key),bin:pack.toString('base64')}
 })
}
export const checkSwift=opts=>checkMarkerInBrowser(opts,{en:/^A Swift · Winning Pursuit: (Carried effects wait|Not scheduled)/,zh:/^A 斯威夫特 · 乘胜追击: (已携带的效果|未安排触发)/,de:/^A Swift · Nachsetzen: (Mitgeführte Zusatzeffekte|Nicht eingeplant)/}, (lines,lang,version,key)=>{
 const text={en:/10% ATK.*more than four stacks are unverified/,zh:/攻击再增加10%.*超过四层未经实战验证/,de:/um weitere 10 %.*mehr als vier Stapel sind nicht bestätigt/}[lang]
 assert.equal(lines.filter(line=>text.test(line)).length,
   version==='v4.1'&&['eligible','state-only','existing-reduction','noncanonical-zero'].includes(key)?1:0,'wrong Swift stack disclosure: '+key+' '+lang+' '+version+' | '+lines.join(' | '))
 const mitig={en:/5%.*before shields.*does not stack/,zh:/护盾吸收前减少5%.*不叠加/,de:/5 %.*vor Schilden.*Nicht stapelbar/}[lang]
 assert.equal(lines.filter(line=>mitig.test(line)).length,
   version==='v4.1'&&key==='eligible'?1:0,'wrong Swift self-mitigation disclosure: '+key+' '+lang+' '+version+' | '+lines.join(' | '))

})
