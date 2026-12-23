import assert from 'node:assert/strict'
import {checkMarkerInBrowser} from './simulator-scarlett-top.browser-cases.mjs'
export function makeCarlieCases({u,l,f,read,toPlayer,fixtures}){
 return ['eligible','ew10','no-parent','duel','unknown-awakening'].map((key,i)=>{
  const ew=key==='ew10'?10:30,name='Synthetic Carlie follow-up '+key,id=String(1000000000000000961n+BigInt(i))
  const rows=[[501905,30,1],...(key==='no-parent'?[]:[[501955,30,2]]),[501945,30,3],[501935,1,4],[501960,1,5],[501961,1,6],...(ew>=20?[[501962,1,7]]:[]),...(ew===30?[[501963,1,8]]:[])]
  const pack=Buffer.concat([u(1,id),u(2,key==='duel'?24:8),u(20,8),u(23,0),
   ...[name,'Synthetic Carlie opponent'].map(n=>l(6,l(1,l(2,Buffer.from(n)),u(4,98765)),u(6,8100000),u(14,2500))),
   ...[50019,50009,50022,50021,50014,50010,50016,50017,50014,50012].map((h,k)=>
    l(8,u(1,h),u(2,150),u(3,k+1),u(7,30000000),u(9,30000000),u(10,26),u(13,500),u(16,1),
     ...(k===0?[u(18,ew),u(20,0),...(key==='unknown-awakening'?[]:[u(25,0)]),...rows.map(([sk,lv,sl])=>l(5,u(1,sk),u(2,lv),u(3,sl)))]:[]),
     l(24,u(1,7),l(2,u(6,500))),l(6,u(1,50015),f(2,10000))))])
  const p=toPlayer(read(pack),0); for(const h of p.heroes)delete h.soldiers
  fixtures.push(p);return {id,name,key,eligible:i<3,bin:pack.toString('base64')}
 })
}
export const checkCarlie=opts=>checkMarkerInBrowser(opts,{en:/^A Carlie · Inferno Blaze II: (The follow-up|No follow-up)/,zh:/^A 卡莉 · 炽焰弥漫II型: (追加攻击|未安排追加攻击)/,de:/^A Carlie · Pyro-Chaos II: (Der Folgeschuss|Kein Folgeschuss)/},(lines,lang,version,key)=>{
 const no={en:/^A Carlie · Inferno Blaze II: No follow-up shot/,de:/^A Carlie · Pyro-Chaos II: Kein Folgeschuss/,zh:/^A 卡莉 · 炽焰弥漫II型: 未安排追加攻击/}[lang]
 assert.equal(lines.filter(l=>no.test(l)).length,version==='v4.1'&&key==='no-parent'?1:0)
 assert.ok(!lines.some(l=>/Opening attack timing adjusted: A Carlie/.test(l)))
})
