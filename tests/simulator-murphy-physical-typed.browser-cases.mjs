import assert from 'node:assert/strict'
export function makeMurphyPhysicalTypedCases({u,l,f,read,toPlayer,fixtures},key){
  const id=String(1000000000000000971n+BigInt(key)),name='Synthetic Murphy physical typed '+key
  const rows=[[500645,30,1],[500655,30,2],[500625,30,3],[500635,1,4],[500662,1,5],[500663,1,6],[500664,1,7]]
  const pack=Buffer.concat([u(1,id),u(2,8),u(20,8),u(23,0),
    ...[name,'Synthetic Murphy physical typed opponent '+key].map(n=>l(6,l(1,l(2,Buffer.from(n)),u(4,98765)),u(6,8100000),u(14,2500))),
    ...[50006,50009,50022,50021,50014,50010,50016,50017,50014,50012].map((h,k)=>{
      const murphy=k===0
      return l(8,u(1,h),u(2,150),u(3,k+1),u(7,30000000),u(9,30000000),u(10,26),u(13,murphy?500:0),u(16,1),
        u(18,murphy?30:0),u(20,0),u(25,0),
        ...(murphy?rows.map(([sk,lv,pos])=>l(5,u(1,sk),u(2,lv),u(3,pos))):[]),
        l(6,u(1,50015),f(2,10000)),
        ...(murphy&&key===1?[l(6,u(1,76058),f(2,.4))]:[]))
    })])
  const p=toPlayer(read(pack),0)
  for(const h of p.heroes)delete h.soldiers
  fixtures.push(p)
  return [{id,name,key,eligible:key===1,bin:pack.toString('base64')}]
}
export async function checkMurphyPhysicalTypedInBrowser({selectValue,click,evalJs,result,waitUntil,fixtures}){
  const cases=[]
  for(const fixture of fixtures){
    const option=await waitUntil(()=>evalJs('Array.from(document.querySelector("#playerSelect0").options).find(o=>o.textContent.startsWith('+JSON.stringify(fixture.name+' #')+'))?.value'),fixture.key+' selector')
    assert.equal(await selectValue('#playerSelect0',option),option)
    await waitUntil(()=>evalJs('document.querySelector("#versus .vside").textContent.includes('+JSON.stringify(fixture.name)+')'),fixture.key+' lineup')
    assert.equal(await selectValue('#simEngine','v4.1'),'v4.1')
    await selectValue('#language','en')
    await click('#simRun')
    const ready=await waitUntil(async()=>{const r=await result();return r&&r.done&&!r.stale&&r.progress===500&&r},fixture.key+' v4.1',30000)
    assert.equal(ready.model,'synthetic-fit-v4-smoke')
    assert.match(ready.label,/^V4\.1(?:$|[ ·(])/)
    cases.push({key:fixture.key,version:'v4.1',completed:ready.progress})
  }
  return cases
}
