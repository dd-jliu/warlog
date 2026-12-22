import assert from 'node:assert/strict'
import {gorillaOpening,s,m,countRow} from '../scripts/fixtures/gorilla-opening.mjs'
import {checkMarkerInBrowser} from './simulator-scarlett-top.browser-cases.mjs'

export function makeGorillaEntryCases({read,toPlayer,fixtures},duel=false){
  // The actual browser cache retains five reports. Each cohort runs in a fresh private profile.
  const keys=duel?['champions-duel','duel-edited']:['eligible','ambiguous','edited','saved-only','equal','saved-hp-string','saved-max-only','saved-zero']
  return keys.map((key,i)=>{
    const id=String(1000000000000000091n+BigInt(i)),name='Synthetic Gorilla entry '+key
    const bin=gorillaOpening({id,mode:['champions-duel','duel-edited'].includes(key)?24:8,cap:key==='equal'?50:350,sideFields:(j,f)=>({...f,
      identity:m(1,m(2,Buffer.from(j?'Synthetic bench opponent':name)),s(4,98765)),
      power:s(6,8100000),cap:null,
      types:!j&&key==='ambiguous'?m(12,countRow(3015,550)):f.types})})
    const p=toPlayer(read(bin),0)
    // Existing local BIN restoration supplies these fields on the normal page.
    const saved=key.startsWith('saved-')
    if(!saved)for(const h of p.heroes)delete h.soldiers
    if(['edited','duel-edited'].includes(key))p.heroes.reverse()
    if(key==='saved-hp-string')p.gorilla.hp=String(p.gorilla.hp)
    if(key==='saved-max-only')delete p.gorilla.hp
    if(key==='saved-zero'){p.soldiers=0;for(const h of p.heroes)h.soldiers=0}
    fixtures.push(p);return {id,name,key,eligible:['eligible','champions-duel'].includes(key),bin:saved?null:bin.toString('base64')}
  })
}
export async function checkGorillaEntryInBrowser(opts){
  const readout=()=>opts.evalJs(`(()=>{
    const seed=document.querySelector('.sim-result-meta > div:last-child dd').textContent.replace(/[^0-9]/g,'');
    return {seed,rows:[...document.querySelectorAll('[data-sim-troop-input-side]')].map(e=>[e.dataset.simTroopInputSide,e.textContent]),
      band:document.querySelector('[data-sim-troop-settlement]').textContent}
  })()`)
  const seeds=new Map(), rendered=[]
  const receipt=await checkMarkerInBrowser(opts,{
  en:/^A: The Gorilla entered with 50 troops; its capacity of 350/,
  zh:/^A 的 Gorilla 按实际入场的 50 名士兵计算，而不是带兵上限 350/,
  de:/^A: Für den Gorilla zählen 50 angetretene Soldaten statt der Kapazität von 350/
},undefined,async({lang,version,fixture})=>{
    const cur=await readout(),run=fixture.key+':'+version
    assert.match(cur.seed,/^\d+$/);if(seeds.has(run))assert.equal(cur.seed,seeds.get(run));else seeds.set(run,cur.seed)
    const expected=!['equal','saved-zero'].includes(fixture.key)&&(!fixture.eligible||version==='v4')
    assert.equal(cur.rows.length,expected?1:0,run+' '+lang+' '+JSON.stringify(cur.rows))
    if(expected){
      const [[side,line]]=cur.rows;assert.equal(side,'0')
      assert.match(line,/850.*550/);assert.match(line,{zh:/编辑阵容.*未经核实/,en:/Lineup edits.*unverified/,de:/Änderungen.*nicht bestätigt/}[lang])
    }
    assert.doesNotMatch(cur.band,/[0-9]/)
    rendered.push({run,lang,warning:expected})
  })
  return receipt.map(c=>({...c,seed:seeds.get(c.key+':'+c.version),localizedInputChecks:rendered.filter(x=>x.run===c.key+':'+c.version).length}))
}
