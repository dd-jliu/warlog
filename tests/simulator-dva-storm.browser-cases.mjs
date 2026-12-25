import assert from 'node:assert/strict'
import {heroSkills} from '../src/dict/heroskills.js'
export function makeStormBrowserCases({u,l,f,read,toPlayer,fixtures}){
 const allAir=[50018,50019,50017,50020,50027],ground=[50006,50009,50022,50013,50014]
 return ['lawful','opponent','mixed','speed','rear-edited','missing-cache'].map((key,i)=>{
  const name='Synthetic DVA Storm '+key,id=String(1000000000000000991n+BigInt(i))
  const ids=(key==='opponent'?ground:key==='mixed'?[...allAir.slice(0,4),50006]:allAir).concat([50010,50016,50018,50009,50012])
  const rows=h=>h===50017?[[501755,30,1],[501765,30,2],[501725,30,3],[501735,1,4],[501745,1,5],[501785,1,6],[501775,1,7]]:
   [[heroSkills[h].skills.find(s=>s.s===5&&s.at===3)?.id??heroSkills[h].skills[0].id,1,1]]
  const bin=Buffer.concat([u(1,id),u(2,8),u(20,8),u(23,0),
   ...[name,'Synthetic Storm original other '+key].map((n,j)=>l(6,l(1,l(2,Buffer.from(n)),u(4,98700+i*2+j)),u(6,8100000),u(14,2500))),
   ...ids.map((h,k)=>l(8,u(1,h),u(2,150),u(3,k+1),u(7,30000000),u(9,29999990+k),u(10,26),u(13,500),u(16,1),
    u(18,h===50017?30:0),u(20,0),u(25,0),...rows(h).map(([sk,lv,pos])=>l(5,u(1,sk),u(2,lv),u(3,pos))),
    l(24,u(1,7),l(2,u(6,500))),l(6,u(1,50015),f(2,1000)),...(key==='speed'&&h===50017?[l(6,u(1,75650),f(2,.2))]:[])))])
  const player=toPlayer(read(bin),0);for(const h of player.heroes)delete h.soldiers
  if(key==='rear-edited')player.heroes[4].effects[0].value++
  fixtures.push(player);return {id,name,key,bin:key==='missing-cache'?null:bin.toString('base64')}
 })
}
export async function checkStormInBrowser({selectValue,click,evalJs,result,waitUntil,fixtures}){
 const rows=[]
 const pick=async (j,key)=>{
  const name=fixtures.find(x=>x.key===key).name
  const val=await waitUntil(()=>evalJs('Array.from(document.querySelector("#playerSelect'+j+'").options).find(o=>o.textContent.startsWith('+JSON.stringify(name+' #')+'))?.value'),key+' option')
  assert.equal(await selectValue('#playerSelect'+j,val),val)
  await waitUntil(()=>evalJs('document.querySelectorAll("#versus .vside")['+j+']?.textContent.includes('+JSON.stringify(name)+')'),key+' lineup')
 }
 const note=()=>evalJs('Array.from(document.querySelectorAll("[data-sim-experimental-notes] li"),x=>x.textContent)')
 const regex={en:/Actual shortened normal attacks: ([0-9]+)\./,zh:/本批已缩短的实际普攻：([0-9]+) 次/,de:/Tatsächlich verkürzte Normalangriffe: ([0-9]+)\./}
 const execute=async(key,side,version,eligible)=>{
  await pick(1-side,'opponent');await pick(side,key);await selectValue('#simEngine',version);await selectValue('#language','en')
  await click('#simRun');const r=await waitUntil(async()=>{const x=await result();return x&&x.done&&!x.stale&&x.progress===500&&x},key+' '+side+' '+version,30000)
  const scores=await evalJs('Array.from(document.querySelectorAll("[data-sim-win-count]"),x=>x.dataset.simWinCount)')
  const observed={}
  const opener={en:/Modeled cast at the start/,zh:/模拟在开场/,de:/Im Modell wirkt/}
  for(const [lang,re] of Object.entries(regex)){
   await selectValue('#language',lang);await waitUntil(()=>evalJs('document.documentElement.lang === '+JSON.stringify(lang)),lang+' locale')
   const lines=await note(),hits=lines.flatMap(line=>{const m=line.match(re);return m?[Number(m[1])]:[]})
   assert.equal(lines.filter(line=>opener[lang].test(line)).length,version==='v4.1'&&key!=='missing-cache'?1:0,key+' existing opening receipt '+lang)
   assert.equal(hits.length,eligible?1:0,key+' '+side+' '+version+' '+lang+' '+JSON.stringify(await note()))
   if(eligible){assert.ok(hits[0]>0);observed[lang]=hits[0]}
   assert.deepEqual(await evalJs('Array.from(document.querySelectorAll("[data-sim-win-count]"),x=>x.dataset.simWinCount)'),scores)
  }
  if(eligible)assert.equal(new Set(Object.values(observed)).size,1)
  rows.push({key,side,version,battles:r.progress,actualShortenedRepeats:observed})
 }
 for(const side of [0,1]){
  await execute('lawful',side,'v4',false)
  await execute('lawful',side,'v4.1',true)
 }
 for(const key of ['mixed','speed','rear-edited','missing-cache'])await execute(key,0,'v4.1',false)
 return rows
}
