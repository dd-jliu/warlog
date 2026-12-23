import assert from 'node:assert/strict'

// Tiny nonproduction ordinary PvP inputs. Both participants have five real
// unit slots. The missing-EW and locked-level controls invalidate separate proofs.
export function makeScarlettBrowserCases({u,l,f,read,toPlayer,fixtures},marshall=false,adam=false){
 return ['eligible','omitted-ew','locked-level'].map((key,i)=>{
  const id=String(1000000000000000041n+BigInt(i)), name=(adam?'Synthetic Adam base ':marshall?'Synthetic Marshall base ':'Synthetic Scarlett top ')+key
  const pack=Buffer.concat([u(1,id),u(2,8),u(20,8),u(23,0),
   ...[name,'Synthetic Scarlett opponent'].map(n=>l(6,l(1,l(2,Buffer.from(n)),u(4,98765)),u(6,8100000),u(14,2500))),
   ...[adam?[50006,50017,50010,50022,50027]:[50006,50009,50022,marshall?50008:50026,50027],[50007,50010,50016,50017,50014]].flat().map((h,k)=>
    l(8,u(1,h),u(2,k===3&&key==='locked-level'?4:150),u(3,k+1),u(7,30000000),u(9,30000000),u(10,26),u(13,500),u(16,1),
     ...(k===3&&adam?[u(25,0)]:[]),...(k===3&&key!=='omitted-ew'?[u(18,0)]:[]),l(24,u(1,7),l(2,u(6,500))),
     ...(k===3?[l(5,u(1,adam?502215:marshall?500815:502615),u(2,30),u(3,2))]:[]),l(6,u(1,50015),f(2,10000))))])
  const player=toPlayer(read(pack),0)
  assert.equal(player.heroes[3].weapon,0)
  for(const hero of player.heroes)delete hero.soldiers // normal cached BIN restoration
  fixtures.push(player)
  return {id,name,key,bin:pack.toString('base64')}
 })
}
export function checkScarlettInBrowser(opts,marshall=false,adam=false){
 return checkMarkerInBrowser(opts,adam?{zh:/^A .+导弹专属减伤/,en:/^A .+Missile-only damage reduction/,de:/^A .+Raketen-Schadensreduktion/}:marshall?{zh:/^A .+攻击加成已生效.*8 秒.*实战时长尚未验证/,en:/^A .+Attack buff granted.*8 seconds.*unverified/,de:/^A .+Angriffsbonus gewährt.*8 Sekunden.*nicht bestätigt/}:{zh:/^A .+自身减伤已生效.*9 秒.*实战时长尚未验证/,en:/^A .+Self damage reduction was applied.*9 seconds.*unverified/,de:/^A .+Eigene Schadensreduktion wurde gewährt.*9 Sekunden.*nicht bestätigt/})
}
export async function checkMarkerInBrowser({selectValue,click,evalJs,result,waitUntil,fixtures},match,checkNotes,checkRendered){
 const cases=[]
 const notes=()=>evalJs('Array.from(document.querySelectorAll("[data-sim-experimental-notes] li"),x=>{const c=x.parentElement.parentElement,h=c.tagName==="DIV"?c.querySelector(":scope>b"):null;return (h?h.textContent+" ":"")+x.textContent})')
 const score=()=>evalJs('Array.from(document.querySelectorAll("[data-sim-win-count]"),x=>x.dataset.simWinCount)')
 for(const fixture of fixtures){
  const option=await waitUntil(()=>evalJs('Array.from(document.querySelector("#playerSelect0").options).find(o=>o.textContent.startsWith('+JSON.stringify(fixture.name+' #')+'))?.value'),fixture.key+' selector')
  assert.equal(await selectValue('#playerSelect0',option),option)
  await waitUntil(()=>evalJs('document.querySelector("#versus .vside").textContent.includes('+JSON.stringify(fixture.name)+')'),fixture.key+' lineup')
  const shouldApply=fixture.eligible??(fixture.key==='eligible')
  for(const version of (shouldApply?['v4','v4.1']:['v4.1'])){
   assert.equal(await selectValue('#simEngine',version),version)
   await selectValue('#language','en')
   await click('#simRun')
   const ready=await waitUntil(async()=>{const r=await result();return r&&r.done&&!r.stale&&r.progress===500&&r},fixture.key+' '+version,30000)
   assert.equal(ready.model,'synthetic-fit-v4-smoke')
   assert.match(ready.label,version==='v4'?/^V4(?:$|[ ·(])/:/^V4\.1(?:$|[ ·(])/)
   const eligible=version==='v4.1'&&shouldApply, wins=await score()
   const found={}
   for(const [lang,re] of Object.entries(match)){
    await selectValue('#language',lang)
    await waitUntil(()=>evalJs('document.documentElement.lang === '+JSON.stringify(lang)),lang+' rendering')
    const lines=await notes();checkNotes?.(lines,lang,version,fixture.key)
    if(checkRendered)await checkRendered({lang,version,fixture,ready})
    const hits=lines.filter(x=>re.test(x))
    assert.equal(hits.length,eligible?1:0,lines.join(' | '))
    assert.deepEqual(await score(),wins)
    if(eligible)found[lang]=hits[0]
   }
   cases.push({key:fixture.key,version,completed:ready.progress,notes:found})
  }
 }
 return cases
}
