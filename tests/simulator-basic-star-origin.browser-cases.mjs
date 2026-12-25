import assert from 'node:assert/strict'
// Browser fixtures originate here; no saved players, reports or live requests.
export function makeBasicOriginCases({u,l,f,read,toPlayer,fixtures,lockedOnly=false}){
 const existing=lockedOnly?[]:['valid','raw-zero','field-absent','selected-alternate','saved-only','selected-level','selected-summon'].map((key,i)=>{
  const id=String(1000000000000000211n+BigInt(i)),name='Synthetic Sarah basic '+key
  const pack=Buffer.concat([u(1,id),u(2,8),u(20,8),u(23,0),
    ...[name,'Synthetic basic opponent'].map(n=>l(6,l(1,l(2,Buffer.from(n)),u(4,98765)),u(6,8100000),u(14,2500))),
    ...[50006,50009,50027,50021,50014,50007,50010,50016,50017,50014].map((h,k)=>
      l(8,u(1,h),...(k===2&&key==='field-absent'?[]:[u(2,k===2&&['raw-zero','selected-level','saved-only','selected-summon'].includes(key)?0:150)]),
        u(3,k+1),u(7,30000000),u(9,30000000),u(10,k===2?6:26),u(13,500),u(16,1),u(18,0),u(25,0),u(20,0),
        ...(k===2?[l(5,u(1,key==='selected-alternate'?502705:502701),u(2,1),u(3,1))]:[]),
        l(24,u(1,7),l(2,u(6,500))),l(6,u(1,50015),f(2,10000))))])
  const p=toPlayer(read(pack),0)
  for(const hero of p.heroes)delete hero.soldiers
  if(key==='selected-level')p.heroes[2].level=150
  if(key==='selected-summon')p.heroes[2].summonId=911
  if(key==='selected-alternate')p.heroes[2].skills=[{skillId:502701,skillLv:1,slot:1}]
  fixtures.push(p);return {id,name,key,...(key==='saved-only'?{}:{bin:pack.toString('base64')})}
 })
 if(!lockedOnly)return existing
 // Keep this suite independent: the real legacy BIN migration intentionally retains only five.
 const locked=[[50022,502242,1,1,'Adam'],[50007,500742,1,1,'Williams'],
   [50021,502142,1,1,'Lucius'],[50015,501552,10,2,'Swift']].map(([hero,sk,ew,slot,label],i)=>{
  const id=String(1000000000000000225n+BigInt(i)),name='Synthetic locked '+label
  const pack=Buffer.concat([u(1,id),u(2,8),u(20,8),u(23,0),
    ...[name,'Synthetic gate opponent'].map(n=>l(6,l(1,l(2,Buffer.from(n)),u(4,98765)),u(6,8100000),u(14,2500))),
    ...[50006,50009,hero,50019,50014,50008,50010,50016,50017,50013].map((h,k)=>
     l(8,u(1,h),u(2,150),u(3,k+1),u(7,30000000),u(9,30000000),u(10,k===2?11:26),
       u(13,500),u(16,1),u(18,k===2?ew:0),u(25,0),u(20,0),
       ...(k===2?[l(5,u(1,sk),u(2,5),u(3,slot)),...(hero===50015?[l(5,u(1,501562),u(2,1),u(3,5))]:[])]:[]),l(24,u(1,7),l(2,u(6,500))),l(6,u(1,50015),f(2,10000))))])
  const p=toPlayer(read(pack),0)
  assert.ok(p.heroes[2].skills.some(x=>x.skillId===sk&&x.skillLv===5)); assert.equal(p.heroes[2].weapon,ew)
  if(hero===50015)assert.ok(p.heroes[2].skills.some(x=>x.skillId===501562&&x.skillLv===1))
  for(const h of p.heroes)delete h.soldiers
  fixtures.push(p);return {id,name,key:'locked-'+label,locked:label,guarded:hero!==50022,skillId:sk,bin:pack.toString('base64')}
 })
 return [...existing,...locked]
}
export async function checkBasicOrigin({selectValue,click,evalJs,result,waitUntil,fixtures}){
 const cases=[]
 for(const f of fixtures){
  const value=await waitUntil(()=>evalJs('Array.from(document.querySelector("#playerSelect0").options).find(o=>o.textContent.startsWith('+JSON.stringify(f.name+' #')+'))?.value'),f.key+' selector')
  await selectValue('#playerSelect0',value)
  await waitUntil(()=>evalJs('document.querySelector("#versus .vside").textContent.includes('+JSON.stringify(f.name)+')'),f.key+' lineup')
  for(const version of f.key==='valid'||f.guarded?['v4','v4.1']:['v4.1']){
   await selectValue('#simEngine',version);await selectValue('#language','en');await click('#simRun')
   const ready=await waitUntil(async()=>{const r=await result();return r&&r.done&&!r.stale&&r.progress===500&&r},f.key+' '+version,30000)
   assert.equal(ready.model,'synthetic-fit-v4-smoke')
   const ns=await evalJs('Array.from(document.querySelectorAll("[data-sim-experimental-notes] li"),x=>{const c=x.parentElement.parentElement,h=c.tagName==="DIV"?c.querySelector(":scope>b"):null;return (h?h.textContent+" ":"")+x.textContent})')
   const wanted=!f.locked&&version==='v4.1'&&f.key!=='raw-zero'
   const guarded=f.guarded&&version==='v4.1'
   if(f.locked){
    if(guarded){
     assert.equal(ns.filter(n=>n.startsWith('A ')&&n.includes(f.locked)&&n.toLowerCase().includes('skill-table estimate')).length,1,f.key+': '+ns.join(' | '))
     const selector='.sim-result-omissions [data-skill="'+f.skillId+'"]'
     assert.equal(await evalJs('document.querySelector('+JSON.stringify(selector)+')===null'),true,f.key+' has scheduled exact carried skill')
    }else{
     assert.equal(ns.filter(n=>n.startsWith('A ')).length,0,f.key+': '+ns.join(' | '))
     assert.ok((await evalJs('Array.from(document.querySelectorAll(".sim-result-omissions"),x=>x.textContent).join(" ")')).includes(f.locked),f.key+' has no scheduled cast')
    }
   }
   assert.equal(ns.filter(n=>n.includes('#502701')&&n.startsWith('A ')).length,wanted?1:0,f.key+': '+ns.join(' | '))
   cases.push({key:f.key,version,completed:ready.progress,receipt:wanted,guardedReceipt:!!guarded})
  }
 }
 return cases
}
