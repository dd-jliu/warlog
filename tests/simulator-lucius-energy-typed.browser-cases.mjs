import assert from 'node:assert/strict'
export function makeLuciusEnergyTypedCases({u,l,f,read,toPlayer,fixtures},key){
  const id=String(1000000000000000951n+BigInt(key)),name='Synthetic Lucius energy typed '+key
  const pack=Buffer.concat([u(1,id),u(2,8),u(20,8),u(23,0),
    ...[name,'Synthetic Lucius energy typed opponent '+key].map(n=>l(6,l(1,l(2,Buffer.from(n)),u(4,98765)),u(6,8100000),u(14,2500))),
    ...[50021,50009,50022,50010,50012,50006,50016,50017,50014,50012].map((h,k)=>{
      const lucius=k===0
      const skills=lucius?[[502105,25],[502115,30],[502125,28],[502135,1]]:[]
      return l(8,u(1,h),u(2,150),u(3,k+1),u(7,30000000),u(9,30000000),u(10,26),u(13,lucius?500:0),u(16,1),
        u(18,lucius?30:0),u(20,0),u(25,0),
        ...skills.map(([sk,lv],slot)=>l(5,u(1,sk),u(2,lv),u(3,slot+1))),
        l(6,u(1,50015),f(2,10000)),
        ...(lucius&&key===1?[l(6,u(1,76059),f(2,.4))]:[]))
    })])
  const p=toPlayer(read(pack),0)
  for(const h of p.heroes)delete h.soldiers
  fixtures.push(p)
  return [{id,name,key,eligible:key===1,bin:pack.toString('base64')}]
}
export async function checkLuciusEnergyTypedInBrowser({selectValue,click,evalJs,result,waitUntil,fixtures}){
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
