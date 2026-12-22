import assert from 'node:assert/strict'
import {checkMarkerInBrowser} from './simulator-scarlett-top.browser-cases.mjs'

// A genuine mixed fixture exercises BOTH independent selectors on the same side.
// The only generated binary data is an opening, not an actual saved battle.
export function makeSarahBrowserCases({u,l,f,read,toPlayer,fixtures}){
 return ['eligible','omitted-ew','max-level'].map((key,i)=>{
  const id=String(1000000000000000071n+BigInt(i)), name='Synthetic Sarah submax '+key
  const pack=Buffer.concat([u(1,id),u(2,8),u(20,8),u(23,0),
    ...[name,'Synthetic Sarah opponent'].map(n=>l(6,l(1,l(2,Buffer.from(n)),u(4,98765)),u(6,8100000),u(14,2500))),
    ...[50006,50017,50010,50022,50027,50007,50010,50016,50017,50014].map((h,k)=>
      l(8,u(1,h),u(2,150),u(3,k+1),u(7,30000000),u(9,30000000),u(10,26),u(13,500),u(16,1),
        ...(k===3||k===4?[u(25,0)]:[]),...(k===3||(k===4&&key!=='omitted-ew')?[u(18,0)]:[]),
        l(24,u(1,7),l(2,u(6,500))),...(k===3?[l(5,u(1,502215),u(2,30),u(3,2))]:[]),
        ...(k===3&&key==='eligible'?[l(5,u(1,502225),u(2,30),u(3,3))]:[]),
        ...(k===4?[l(5,u(1,502715),u(2,key==='max-level'?30:20),u(3,2))]:[]),
        l(6,u(1,50015),f(2,10000))))])
  const p=toPlayer(read(pack),0)
  for(const hero of p.heroes)delete hero.soldiers // normal local report restoration
  fixtures.push(p);return {id,name,key,bin:pack.toString('base64')}
 })
}
export const checkSarahInBrowser=opts=>checkMarkerInBrowser(opts,
  {zh:/^A .+等级 20.*14%.*10 秒/,en:/^A .+level 20.*\+14% ATK.*10 seconds/,de:/^A .+Stufe 20.*10 Sekunden.*\+14\s*%/},
  (lines,lang,version,key)=>{
    // Adam must keep its own receipt even when Sarah fails her gate.
    const re={zh:/^A .+导弹专属减伤/,en:/^A .+Missile-only damage reduction/,de:/^A .+Raketen-Schadensreduktion/}[lang]
    assert.equal(lines.filter(x=>re.test(x)).length,version==='v4.1'?1:0,'Adam '+lang+' '+key)
    // Both original Adam carries are Lv30 only in the positive mixed case.
    const amount={zh:/30 级减伤标记取 13% 而非 11%/,en:/13% mitigation modifier instead of 11%/,de:/13 % statt 11 %/}[lang]
    assert.equal(lines.filter(x=>amount.test(x)).length,version==='v4.1'&&key==='eligible'?1:0,'Adam amount '+lang+' '+key)
    const window={zh:/减伤持续 8\.8 秒，而非 16\.954 秒/,en:/mitigation window at 8\.8 seconds instead of 16\.954/,de:/Schadensminderung 8,8 statt 16,954 Sekunden/}[lang]
    assert.equal(lines.filter(x=>window.test(x)).length,version==='v4.1'&&key==='eligible'?1:0,'Adam window '+lang+' '+key)
    const old={zh:/空军友军的攻击增益生效后持续 10 秒/,en:/When applied, the Aircraft ally attack buff lasts 10 seconds/,de:/Wird der Angriffsbonus für Luftwaffen-Verbündete gewährt/}[lang]
    assert.equal(lines.filter(x=>old.test(x)).length,version==='v4.1'&&key!=='eligible'?1:0,'old Sarah window '+key)
  })
