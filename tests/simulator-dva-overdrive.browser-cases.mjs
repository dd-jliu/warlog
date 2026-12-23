import assert from 'node:assert/strict'
import {checkMarkerInBrowser} from './simulator-scarlett-top.browser-cases.mjs'
// Every selection is a local synthetic report. Select a backed opponent rather than a detached saved snapshot.
export function makeOverdriveBrowserCases({u,l,f,read,toPlayer,fixtures}){
 return [['lawful',30],['ew29',29],['missing-hp',30],['missing-carry',30]].map(([key,ew],i)=>{
  const name='Synthetic DVA Overdrive '+key,id=String(1000000000000000951n+BigInt(i))
  const rows=[[501755,30,1],[501765,30,2],[501725,30,3],[501735,1,4],[501745,1,5],[501785,1,6],...(key==='missing-carry'?[]:[[501775,1,7]])]
  const pack=Buffer.concat([u(1,id),u(2,8),u(20,8),u(23,0),
   ...[name,'Synthetic DVA original opponent'].map(n=>l(6,l(1,l(2,Buffer.from(n)),u(4,98765)),u(6,8100000),u(14,2500))),
   ...[50006,50009,50017,50021,50014,50010,50016,50018,50009,50012].map((h,k)=>
    l(8,u(1,h),u(2,150),u(3,k+1),u(7,30000000),...(k===2&&key==='missing-hp'?[]:[u(9,29999990+k)]),u(10,26),u(13,500),u(16,1),
     ...(k===2?[u(18,ew),u(20,0),u(25,0),...rows.map(([sk,lv,pos])=>l(5,u(1,sk),u(2,lv),u(3,pos)))]:[]),
     l(24,u(1,7),l(2,u(6,500))),l(6,u(1,50015),f(2,10000))))])
  const player=toPlayer(read(pack),0);for(const h of player.heroes)delete h.soldiers;fixtures.push(player)
  return{id,name,key,eligible:key==='lawful',bin:pack.toString('base64')}
 })
}
export async function checkOverdriveInBrowser(opts){
 const {selectValue,evalJs,waitUntil}=opts
 const value=await waitUntil(()=>evalJs('Array.from(document.querySelector("#playerSelect1").options).find(o=>o.textContent.startsWith("Synthetic cached Marshall #"))?.value'),'selected opponent with its own cached original')
 assert.equal(await selectValue('#playerSelect1',value),value)
 await waitUntil(()=>evalJs('Array.from(document.querySelectorAll("#versus .vside")).some(e=>e.textContent.includes("Synthetic cached Marshall"))'),'opponent applied')
 const cases=await checkMarkerInBrowser(opts,{en:/^A DVA .+Modeled cast at the start.+1\.14 s/,zh:/^A DVA .+模拟在开场.+1\.14 秒/,de:/^A DVA .+Im Modell.+1,14 s/})
 // The reverse duel is selected through the ordinary picker, not by relabelling a result.
 const choose=async(j,prefix)=>{
  const id='#playerSelect'+j
  const val=await waitUntil(()=>evalJs('Array.from(document.querySelector('+JSON.stringify(id)+').options).find(o=>o.textContent.startsWith('+JSON.stringify(prefix)+'))?.value'),id+' reverse fixture')
  assert.equal(await selectValue(id,val),val)
 }
 await choose(0,'Synthetic cached Marshall #');await choose(1,'Synthetic DVA Overdrive lawful #')
 await waitUntil(()=>evalJs('document.querySelectorAll("#versus .vside")[1]?.textContent.includes("Synthetic DVA Overdrive lawful")'),'DVA moved to output side B')
 for(const version of ['v4','v4.1']){
  assert.equal(await selectValue('#simEngine',version),version)
  await selectValue('#language','en');await opts.click('#simRun')
  const result=await waitUntil(async()=>{const r=await opts.result();return r&&r.done&&!r.stale&&r.progress===500&&r},'reverse '+version,30000)
  assert.equal(result.model,'synthetic-fit-v4-smoke')
  const scores=await evalJs('Array.from(document.querySelectorAll("[data-sim-win-count]"),x=>x.dataset.simWinCount)'),found={}
  for(const [lang,re] of Object.entries({en:/^B DVA .+Modeled cast at the start.+1\.14 s/,zh:/^B DVA .+模拟在开场.+1\.14 秒/,de:/^B DVA .+Im Modell.+1,14 s/})){
   await selectValue('#language',lang);await waitUntil(()=>evalJs('document.documentElement.lang === '+JSON.stringify(lang)),lang+' reversed rendering')
   const hits=(await evalJs('Array.from(document.querySelectorAll("[data-sim-experimental-notes] li"),x=>{const c=x.parentElement.parentElement,h=c.tagName==="DIV"?c.querySelector(":scope>b"):null;return (h?h.textContent+" ":"")+x.textContent})')).filter(x=>re.test(x))
   assert.equal(hits.length,version==='v4.1'?1:0);if(hits.length)found[lang]=hits[0]
   assert.deepEqual(await evalJs('Array.from(document.querySelectorAll("[data-sim-win-count]"),x=>x.dataset.simWinCount)'),scores)
  }
  cases.push({key:'lawful-reversed',version,completed:result.progress,notes:found})
 }
 return cases
}
