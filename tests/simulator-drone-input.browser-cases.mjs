import assert from 'node:assert/strict'

// Called by the synthetic-only, offline normal Worker browser harness with --drone-input.
export async function checkDroneInputInBrowser({selectValue,click,evalJs,result,waitUntil,marshalName}) {
  const cases=[]
  const reading=()=>evalJs(`(() => {
    const area=document.querySelector('[data-sim-run-battles]')
    return {snapshot:{n:area.dataset.simRunBattles,seed:area.querySelector('.sim-result-meta > div:last-child dd').textContent.replace(/[^0-9]/g,''),
      wins:[...area.querySelectorAll('[data-sim-win-count]')].map(e=>e.dataset.simWinCount),
      hits:[...document.querySelector('[data-sim-stats] .gs-sub').nextElementSibling.querySelectorAll('.gs-body b')].map(x=>x.textContent)},
      notes:[...document.querySelectorAll('[data-drone-missing-attack]')].map(e=>[e.dataset.droneMissingAttack,e.textContent])}
  })()`)
  const select=async(side,name)=>{
    const selector='#playerSelect'+side
    const option=await waitUntil(()=>evalJs('Array.from(document.querySelector('+JSON.stringify(selector)+').options)'+
      '.find(o=>o.textContent.startsWith('+JSON.stringify(name+' #')+'))?.value'),name+' in selector')
    assert.equal(await selectValue(selector,option),option)
    await waitUntil(()=>evalJs('document.querySelectorAll("#versus .vside")['+side+'].textContent.includes('+JSON.stringify(name)+')'),name+' selected')
  }
  for(const version of ['v4','v4.1']){
    assert.equal(await selectValue('#simEngine',version),version)
    for(const [a,b,flag,positive] of [['Missing',marshalName,'a',1],[marshalName,'Missing','b',0],['No attack skill','Explicit zero',null,null]]){
      await select(0,a);await select(1,b)
      assert.equal(await evalJs('document.querySelectorAll("[data-drone-missing-attack]").length'),0,'switching players clears the previous result, including its note')
      await click('#simRun')
      const row=await waitUntil(async()=>{const r=await result();return r&&r.done&&!r.stale&&r.progress===500&&r},a+' vs '+b,30000)
      assert.equal(row.model,'synthetic-fit-v4-smoke');assert.match(row.label,version==='v4'?/^V4(?:$|[ ·(])/:/^V4\.1(?:$|[ ·(])/)
      const copy={zh:'无人机攻击力未知，本次未计算其技能的直接伤害。',en:'Drone attack power is unknown. Its direct skill damage was not calculated.',
        de:'Der Angriffswert der Drohne ist unbekannt. Der direkte Schaden ihrer Fähigkeiten wurde nicht berechnet.'}
      const {snapshot}=await reading()
      assert.equal(snapshot.n,'500')
      snapshot.hits.forEach((v,j)=>j===positive?assert.notEqual(v,'0'):assert.equal(v,'0'))
      for (const [lang,expected] of Object.entries(copy)) {
        await selectValue('#language',lang)
        const r=await waitUntil(async()=>{const r=await reading();return (!flag||r.notes[0]?.[1].includes(expected))&&r},lang+' drone note')
        assert.deepEqual(r.notes,flag?[[flag,flag.toUpperCase()+' · '+expected]]:[])
        assert.deepEqual(r.snapshot,snapshot,'changing language must not rerun or alter results')
      }
      if(flag==='a'){
        // A pending engine selection does not relabel an already completed run.
        await selectValue('#simEngine',version==='v4'?'v4.1':'v4')
        assert.equal((await result()).stale,true)
        assert.deepEqual((await reading()).notes,[[flag,'A · '+copy.de]])
        assert.deepEqual((await reading()).snapshot,snapshot)
        await selectValue('#simEngine',version)
      }
      cases.push({version,a,b,flag,hits:snapshot.hits,locales:['zh','en','de']})
    }
  }
  return cases
}
