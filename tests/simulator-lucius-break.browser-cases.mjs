import assert from 'node:assert/strict'
import {heroSkills} from '../src/dict/heroskills.js'
export function makeLuciusBreakBrowserCases({u,l,f,read,toPlayer,fixtures}){
 const names=['lawful','opponent','speed','earlier','missing-cache']
 return names.map((key,i)=>{
  const id=String(1000000000000000901n+BigInt(i)),name='Synthetic Lucius break '+key,ew=key==='earlier'?29:30
  const owner=key==='opponent'?50007:50021,ids=[owner,50009,50022,50010,50012,50006,50016,50017,50014,50012]
  const rows=(h,k)=>k===0&&owner===50021?[[502145,30,1],[ew===30?502165:502155,30,2],[502125,30,3],[502135,1,4],[ew===30?502190:502180,1,5],[502170,1,6]]:
   [[heroSkills[h].skills.find(s=>s.s===5&&s.na===1)?.id??heroSkills[h].skills[0].id,30,1]]
  const bin=Buffer.concat([u(1,id),u(2,8),u(20,8),u(23,0),
   ...[name,'Synthetic break original other '+key].map((n,j)=>l(6,l(1,l(2,Buffer.from(n)),u(4,98100+i*2+j)),u(6,8100000),u(14,500))),
   ...ids.map((h,k)=>{
    const hp=k===0?(owner===50021?600000:10000000):k>=5?1000000:0
    return l(8,u(1,h),u(2,150),u(3,k+1),u(7,hp),u(9,hp),u(10,26),u(13,k===0?500:0),u(16,1),
      u(18,k===0&&owner===50021?ew:0),u(20,0),u(25,0),...rows(h,k).map(([sk,lv,pos])=>l(5,u(1,sk),u(2,lv),u(3,pos))),
      // The ordinary browser uses builtinModel4.scale=1; this opponent
      // must exhaust the native 21,523 aid shield even after target scaling.
      l(6,u(1,50015),f(2,k===0&&owner===50007?600000:10000)),
      ...(k===0&&owner===50021?[l(6,u(1,75650),f(2,key==='speed'?.06:0))]:[]))
   })])
  const p=toPlayer(read(bin),0)
  assert.equal(p.heroes[0].id,owner)
  for(const h of p.heroes)delete h.soldiers
  fixtures.push(p);return {id,name,key,bin:key==='missing-cache'?null:bin.toString('base64')}
 })
}
export async function checkLuciusBreakInBrowser({selectValue,click,evalJs,result,waitUntil,fixtures}){
 const rows=[]
 const pick=async (j,key)=>{
  const name=fixtures.find(x=>x.key===key).name
  const v=await waitUntil(()=>evalJs('Array.from(document.querySelector("#playerSelect'+j+'").options).find(o=>o.textContent.startsWith('+JSON.stringify(name+' #')+'))?.value'),key+' option')
  assert.equal(await selectValue('#playerSelect'+j,v),v)
  await waitUntil(()=>evalJs('document.querySelectorAll("#versus .vside")['+j+']?.textContent.includes('+JSON.stringify(name)+')'),key+' lineup')
 }
 const note=()=>evalJs('Array.from(document.querySelectorAll("[data-sim-experimental-notes] li"),x=>x.textContent)')
 const regex={en:/Actual shortened normals in this trial: ([0-9]+)\./,zh:/本批已实际缩短普攻 ([0-9]+) 次/,de:/Tatsächlich verkürzte Standardangriffe: ([0-9]+)\./}
 const execute=async(key,side,version,eligible)=>{
   await pick(1-side,'opponent');await pick(side,key)
   await selectValue('#simEngine',version);await selectValue('#language','en')
   await click('#simRun')
   const r=await waitUntil(async()=>{const v=await result();return v&&v.done&&!v.stale&&v.progress===500&&v},key+' '+side+' '+version,30000)
   const scores=await evalJs('Array.from(document.querySelectorAll("[data-sim-win-count]"),x=>x.dataset.simWinCount)')
   assert.match(r.label,version==='v4'?/^V4(?:$|[ ·(])/:/^V4\.1(?:$|[ ·(])/)
   assert.equal(r.scopeHidden,version==='v4')
   const counts={}
   for(const [lang,re] of Object.entries(regex)){
     await selectValue('#language',lang);await waitUntil(()=>evalJs('document.documentElement.lang === '+JSON.stringify(lang)),lang+' locale')
     const lines=await note(),cs=lines.flatMap(line=>{const m=line.match(re);return m?[Number(m[1])]:[]})
     assert.equal(cs.length,eligible?1:0,key+' '+side+' '+version+' '+lang+' '+JSON.stringify(lines))
     if(eligible){assert.ok(cs[0]>0);counts[lang]=cs[0]}
     assert.deepEqual(await evalJs('Array.from(document.querySelectorAll("[data-sim-win-count]"),x=>x.dataset.simWinCount)'),scores)
   }
   if(eligible)assert.equal(new Set(Object.values(counts)).size,1)
   rows.push({key,side,version,battles:r.progress,actualShortenedRepeats:counts})
 }
 for(const side of [0,1]){
  await execute('lawful',side,'v4',false)
  await execute('lawful',side,'v4.1',true)
 }
 for(const key of ['speed','earlier','missing-cache'])await execute(key,0,'v4.1',false)
 return rows
}
