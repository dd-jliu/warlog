import {checkMarkerInBrowser} from './simulator-scarlett-top.browser-cases.mjs'
// Synthetic cached ordinary openings only; no external endpoint or historical result.
export function makeScarlettArmorCases({u,l,f,read,toPlayer,fixtures}){
 return ['eligible','omitted-ew','max-level','locked-level'].map((key,i)=>{
  const id=String(1000000000000000151n+BigInt(i)),name='Synthetic Scarlett armor '+key
  const pack=Buffer.concat([u(1,id),u(2,8),u(20,8),u(23,0),
   ...[name,'Synthetic armor opponent'].map(n=>l(6,l(1,l(2,Buffer.from(n)),u(4,98765)),u(6,8100000),u(14,2500))),
   ...[50006,50009,50026,50021,50014,50007,50010,50016,50017,50014].map((h,k)=>
    l(8,u(1,h),u(2,k===2&&key==='locked-level'?20:150),u(3,k+1),u(7,30000000),u(9,30000000),u(10,26),u(13,500),u(16,1),
     ...(k===2?[u(20,0),u(25,0),l(5,u(1,502625),u(2,key==='max-level'?30:1),u(3,3))]:[]),
     ...(k===2&&key!=='omitted-ew'?[u(18,0)]:[]),l(24,u(1,7),l(2,u(6,500))),l(6,u(1,50015),f(2,10000))))])
  const p=toPlayer(read(pack),0)
  for(const hero of p.heroes)delete hero.soldiers
  fixtures.push(p);return {id,name,key,bin:pack.toString('base64')}
 })
}
export const checkScarlettArmor=opts=>checkMarkerInBrowser(opts,{
 zh:/^A .+队友获得了防御加成.*等级 1.*30\.25%.*尚未/,
 en:/^A .+An ally gained a defense buff.*level 1.*30\.25%.*not verified/,
 de:/^A .+Ein Verbündeter erhielt einen Verteidigungsbonus.*Stufe 1.*30,25%.*nicht im Kampf bestätigt/})
