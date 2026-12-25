import assert from 'node:assert/strict'
const specs=[[50009,500955,10,30,2,'Kimberly','projectile entries'],[50013,501362,30,1,7,'McGregor','self damage reduction'],
 [50017,501755,1,30,1,'DVA','Opening attack timing adjusted'],[50022,502255,20,36,2,'Adam','team defense buff lasts'],
 [50021,502155,10,30,2,'Lucius','team shield lasts 8 seconds'],[50021,502165,30,30,2,'Lucius','team shield lasts 8 seconds']]
export function makeFixedEwCases({u,l,f,read,toPlayer,fixtures},group){
 return specs.slice(group*2,group*2+2).flatMap(([hero,sk,ew,lv,slot,label,phrase],i)=>[false,true].map((locked,j)=>{
  const id=String(1000000000000000651n+BigInt(i*2+j)),name='Synthetic EW qualification '+label+' '+sk+' '+(locked?'contradictory':'valid')
  const ids=[50006,50009,50022,50021,50014,50010,50016,50017,50018,50012,50013,50019].filter(h=>h!==hero).slice(0,10);ids[2]=hero
  const pack=Buffer.concat([u(1,id),u(2,8),u(20,8),u(23,0),
    ...[name,'Synthetic gate opponent'].map(n=>l(6,l(1,l(2,Buffer.from(n)),u(4,98765)),u(6,8100000),u(14,2500))),
    ...ids.map((h,k)=>l(8,u(1,h),u(2,150),u(3,k+1),u(7,30000000),u(9,30000000),u(10,k===2&&locked?21:26),
       u(13,500),u(16,1),u(18,k===2?ew:0),u(25,0),u(20,0),
       ...(k===2?[l(5,u(1,sk),u(2,lv),u(3,slot))]:[]),l(24,u(1,7),l(2,u(6,500))),l(6,u(1,50015),f(2,10000))))])
  const p=toPlayer(read(pack),0)
  assert.equal(p.heroes[2].star,locked?21:26)
  // Browser saved selection explicitly claims 26. The original bytes (which
  // are actually opened by the normal restoration path) contradict that.
  if(locked)p.heroes[2].star=26
  for(const h of p.heroes)delete h.soldiers
  fixtures.push(p);return {id,name,key:sk+':'+(locked?'locked':'valid'),locked,held:hero===50021,label,phrase,bin:pack.toString('base64')}
 }))
}
export async function checkFixedEwCases({selectValue,click,evalJs,result,waitUntil,fixtures}){
 const cases=[]
 for(const f of fixtures){
  const value=await waitUntil(()=>evalJs('Array.from(document.querySelector("#playerSelect0").options).find(o=>o.textContent.startsWith('+JSON.stringify(f.name+' #')+'))?.value'),f.key+' selector')
  await selectValue('#playerSelect0',value)
  await waitUntil(()=>evalJs('document.querySelector("#versus .vside").textContent.includes('+JSON.stringify(f.name)+')'),f.key+' lineup')
  await selectValue('#simEngine','v4.1');await selectValue('#language','en');await click('#simRun')
  const ready=await waitUntil(async()=>{const r=await result();return r&&r.done&&!r.stale&&r.progress===500&&r},f.key,30000)
  assert.equal(ready.model,'synthetic-fit-v4-smoke')
  const text=await evalJs('document.querySelector("[data-sim-experimental-notes]")?.textContent??""')
  const expected=f.held||!f.locked // WL496 preserves the two canonical Lucius windows, not source legality
  assert.equal(text.includes(f.phrase)&&text.includes(f.label),expected,f.key+': '+text)
  cases.push({key:f.key,completed:ready.progress,receipt:expected,held:f.held})
 }
 return cases
}
