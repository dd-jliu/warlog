import assert from 'node:assert/strict'
import {skillName} from '../src/dict/skillnames.js'
// Private, in-memory ordinary PvP inputs only. Four exact BINs + the runner's
// original Marshall fixture fit the genuine five-BIN migration budget.
export function makeAdamEwMitigationCases({u,l,f,read,toPlayer,fixtures}){
 const own=[50013,50015,50022,50017,50016],opp=[50006,50007,50008,50009,50010]
 return [['amount-window',10,26,26],['duration-only',30,37,37],['invalid-stage',9,26,26],['mismatched-level',20,36,33]].map(([key,ew,lv,twin],i)=>{
  const id=String(1000000000000000791n+BigInt(i)),name='Synthetic Adam EW '+key
  const pack=Buffer.concat([u(1,id),u(2,8),u(20,8),u(23,0),
   ...[name,'Synthetic Adam EW neutral'].map((n,j)=>l(6,l(1,l(2,Buffer.from(n)),u(4,98700+i*2+j)),u(6,8100000),u(14,2500))),
   ...[...own,...opp].map((h,k)=>l(8,u(1,h),u(2,150),u(3,k+1),u(7,30000000),u(9,29999990+k),u(10,26),
    u(13,500),u(16,1),u(18,k===2?ew:0),u(25,0),u(20,0),
    ...(k===2?[[502245,lv,1],[502255,lv,2],[502265,twin,3],[502235,1,4]].map(([s,v,n])=>l(5,u(1,s),u(2,v),u(3,n))):[]),
    l(24,u(1,7),l(2,u(6,500))),l(6,u(1,50015),f(2,1000))))])
  const report=read(pack),player=toPlayer(report,0)
  for(const hero of player.heroes)delete hero.soldiers
  fixtures.push(player)
  if(i===0){const neutral=toPlayer(report,1);fixtures.push({...neutral,reportId:'1000000000000000799'})}
  return {id,name,key,ew,lv,bin:pack.toString('base64')}
 })
}
export async function checkAdamEwMitigationCases({selectValue,click,evalJs,result,waitUntil,fixtures}){
 const keys=await waitUntil(()=>evalJs(`new Promise((resolve,reject)=>{const r=indexedDB.open("warlog.reports");r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,q=db.transaction("bins","readonly").objectStore("bins").getAllKeys();q.onerror=()=>{db.close();reject(q.error)};q.onsuccess=()=>{db.close();resolve(q.result)}}})`),'retained Adam synthetic BIN keys')
 assert.deepEqual([...keys].sort(),['1000000000000000004',...fixtures.map(x=>x.id)].sort(),'exact five cached BINs')
 assert.equal(await evalJs('localStorage.getItem("warlog.reports.v1")'),null)
 const choose=async(side,name)=>{
  const val=await waitUntil(()=>evalJs('Array.from(document.querySelector("#playerSelect'+side+'").options).find(o=>o.textContent.startsWith('+JSON.stringify(name+' #')+'))?.value'),name+' selector')
  assert.equal(await selectValue('#playerSelect'+side,val),val)
  await waitUntil(()=>evalJs('document.querySelectorAll("#versus .vside")['+side+']?.textContent.includes('+JSON.stringify(name)+')'),name+' chosen')
 }
 const locales=['en','zh','de'],cases=[]
 const clean=(id,l)=>skillName(id,l).replace(/<[^>]*>/g,'').trim()
 const amount={en:/mitigation modifier .+? for (\d+) retained grants/,zh:/(\d+) 次已有授予的减伤标记从/,de:/Minderungswert .+? bei (\d+) beibehaltenen Gewährungen/}
 const window={en:/mitigation window .+? for (\d+) retained grants/,zh:/(\d+) 次已有授予的减伤持续时间从/,de:/Minderungsdauer .+? bei (\d+) beibehaltenen Gewährungen/}
 const check=async(f,side,version)=>{
  await choose(side,f.name);await choose(1-side,'Synthetic Adam EW neutral')
  await selectValue('#simEngine',version);await selectValue('#language','en');await click('#simRun')
  const ready=await waitUntil(async()=>{const r=await result();return r&&r.done&&!r.stale&&r.progress===500&&r},f.key+' '+version+' '+side,30000)
  assert.equal(ready.scopeHidden,version==='v4');assert.equal(ready.model,'synthetic-fit-v4-smoke')
  assert.ok(ready.label.startsWith(version==='v4'?'V4':'V4.1 Alpha'))
  const wantAmount=version==='v4.1'&&f.key==='amount-window',wantWindow=version==='v4.1'&&['amount-window','duration-only'].includes(f.key)
  const scores=await evalJs('Array.from(document.querySelectorAll("[data-sim-win-count]"),x=>x.dataset.simWinCount)'),counts={},omissions={}
  for(const lang of locales){
   await selectValue('#language',lang);await waitUntil(()=>evalJs('document.documentElement.lang === '+JSON.stringify(lang)),lang+' Adam locale')
   const rows=await evalJs('Array.from(document.querySelectorAll("[data-sim-rule-groups] ul"),u=>[...u.querySelectorAll("li")].map(x=>x.textContent))')
   const A=rows[side].filter(t=>t.includes(clean(502255,lang))&&amount[lang].test(t)),W=rows[side].filter(t=>t.includes(clean(502255,lang))&&window[lang].test(t))
   assert.equal(A.length,wantAmount?1:0,f.key+' '+lang+' amount: '+JSON.stringify(rows));assert.equal(W.length,wantWindow?1:0,f.key+' '+lang+' window: '+JSON.stringify(rows))
   assert.equal(rows[1-side].filter(t=>amount[lang].test(t)||window[lang].test(t)).length,0)
   const terms={en:[`EW Lv. ${f.ew}`,`skill Lv. ${f.lv}`,'lineup slot 3','not battle-report-verified','front-row Missile allies','enemy lineup may differ','Lv. 37 changes only the window'],zh:[`专武 ${f.ew} 级`,`技能 ${f.lv} 级`,'阵容位置 3','非实战战报验证','前排常规导弹友军','对方阵容可不同','37级仅调整持续时间'],de:[`Spezialwaffe Stufe ${f.ew}`,`Fertigkeitsstufe ${f.lv}`,'Aufstellungsplatz 3','nicht durch Kampfberichte bestätigt','Raketenverbündete in der ersten Reihe','gegnerische Aufstellung darf abweichen','Stufe 37 ändert nur die Dauer']}[lang]
   for(const text of [...A,...W]){assert.ok(text.includes(clean(502265,lang)));for(const term of terms)assert.ok(text.includes(term),term)}
   const c=[...A.map(t=>Number(t.match(amount[lang])[1])),...W.map(t=>Number(t.match(window[lang])[1]))]
   for(const n of c)assert.ok(Number.isSafeInteger(n)&&n>0&&n<=500*2*Math.floor(180000/9090))
   if(c.length===2)assert.equal(c[0],c[1]);counts[lang]=c
   const om=await evalJs('Array.from(document.querySelectorAll("[data-sim-omissions] [data-skill]"),e=>[e.dataset.skill,e.textContent])')
   if(['amount-window','duration-only'].includes(f.key))assert.ok(!om.some(([id])=>[502255,502265,502235].map(String).includes(id)))
   omissions[lang]=om
   assert.equal((await result()).progress,500);assert.deepEqual(await evalJs('Array.from(document.querySelectorAll("[data-sim-win-count]"),x=>x.dataset.simWinCount)'),scores)
  }
  assert.deepEqual(counts.en,counts.zh);assert.deepEqual(counts.en,counts.de)
  if(wantAmount&&side===0)assert.deepEqual(omissions,cases.at(-1).omissions)
  cases.push({key:f.key,side,version,completed:ready.progress,counts,omissions})
 }
 for(const f of fixtures){
  if(f.key==='amount-window'){await check(f,0,'v4');await check(f,0,'v4.1');await check(f,1,'v4.1')}
  else if(f.key==='duration-only'){await check(f,0,'v4.1');await check(f,1,'v4.1')}
  else await check(f,0,'v4.1')
 }
 await click('nav a[href="/progress"]');await waitUntil(()=>evalJs('Boolean(document.querySelector("[data-progress-adam-ew-mitigation]"))'),'Adam EW Progress')
 for(const lang of locales){
  await selectValue('#language',lang);await waitUntil(()=>evalJs('document.documentElement.lang === '+JSON.stringify(lang)),lang+' Progress locale')
  const text=await evalJs('document.querySelector("[data-progress-adam-ew-mitigation]").textContent')
  for(const term of {en:['EW Lv. 10–30','Lv. 37 window only','No new scheduled cast'],zh:['专武10–30级','37级仅持续时间','不新增技能施放'],de:['Spezialwaffe Stufe 10–30','Stufe 37 nur Dauer','Kein zusätzlicher Einsatz']}[lang])assert.ok(text.includes(term),lang+' '+term)
 }
 return cases.map(({omissions,...r})=>({...r,omissionLocales:Object.keys(omissions)}))
}
