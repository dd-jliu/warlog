import test from 'node:test'
import assert from 'node:assert/strict'
import { gorillaOpening } from '../scripts/fixtures/gorilla-opening.mjs'
import { read } from '../src/read.js'
import { toPlayer } from '../src/players.js'
import { builtinModel4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { troopInputDifferences as compare, troopInputNotes } from '../src/simulator-troop-input.js'
import { simulatorResultHtml } from '../src/simulator-result.js'
import { simStats } from '../src/stats.js'
const valid={wins:[200,200,100]}, exp={effective:'v4.1',applied:[]}
const side=(q={},j=0)=>{const r=read(gorillaOpening({owner:j,...q}),{deploymentWire:true});return {r,p:[0,1].map(k=>toPlayer(r,k))}}
const render=(p,out,lang)=>simulatorResultHtml({wins:out.wins,seconds:out.seconds,modelId:'fixture',seed:1234,
 schedule:[[],[]],statsHtml:simStats(p,out),troopInputDifferences:compare(p,out,8)},lang)
test('actual completed engine inputs vs saved entry; scorer/HP settlement do not change',()=>{
 for(const owner of [0,1])for(const flip of [false,true])for(const [kind,version] of [
   ['original','v4.1'],['saved','v4.1'],['edited','v4.1'],['saved','v4'],['original','v4']]){
   const {r,p}=side({},owner);if(kind==='edited')p[owner].heroes.reverse()
   const pair=flip?[...p].reverse():p, j=flip?1-owner:owner
   const proofs=pair.map((s,k)=>k===j&&kind!=='saved'?r:null)
   const sim=simulate4WithEngine(...pair,{...builtinModel4,cap:1,seed:1234},8,{engineVersion:version,gorillaEntryReports:proofs,troops:true,taken:true,support:true})
   const before=structuredClone(sim),p0=structuredClone(pair)
   const proven=kind==='original'&&version==='v4.1', wanted=proven?[]:[{side:j,selected:850,saved:550}]
   assert.deepEqual(compare(pair,sim,8),wanted);assert.equal(sim.troopsStart[j],proven?550:850)
   assert.equal(sim.wins[proven?1-j:j],8)
   for(const lang of ['en','zh','de']){
     const html=render(pair,sim,lang),txt=troopInputNotes(wanted,lang)
     assert.equal(html.includes('data-sim-troop-input-side'),!proven)
     if(!proven){assert.ok(html.indexOf('data-sim-troop-input-side')<html.indexOf('data-sim-experimental-notes'));assert.match(txt[0].text,/850.*550/)}
     const band=html.match(/data-sim-troop-settlement="unavailable">([^<]+)</)
     assert.ok(band&&!/[0-9]/.test(band[1]),'old simulated settlement band preserved')
   }
   assert.deepEqual(sim,before);assert.deepEqual(pair,p0)
 }
})
test('compares by current simulator side, suppresses only corrected side and incomplete batches',()=>{
 const x=[side().p[0],side({},1).p[1]]
 const want=[{side:0,selected:850,saved:550},{side:1,selected:850,saved:550}]
 assert.deepEqual(compare(x,valid,500),want)
 for(const j of [0,1])assert.deepEqual(compare(x,{...valid,engineExperiment:{...exp,applied:[{kind:'gorilla-deployed-opening',side:j}]}},500),[want[1-j]])
 for(const sim of [{},null,{wins:[499,0,0]},{wins:Array(3)},{wins:[501,-1,0]},{wins:['500',0,0]},
   {wins:[500,0]}, {...valid,engineExperiment:{effective:'v4.1'}},{...valid,engineExperiment:{effective:'v4',applied:[]}}])
   assert.deepEqual(compare(x,sim,500),[])
 assert.deepEqual(compare([side({cap:50}).p[0],x[1]],valid,500),[want[1]])
})
test('unknown, manual, implausible and nonliving selected inputs remain silent; do not infer missing zero',()=>{
 const {p}=side(),a=p[0]
 for(const edit of [u=>delete u.reportId,u=>u.reportId=1234567890123456800,u=>u.reportId='manual',u=>u.reportId='0234567890123456789',u=>u.side='0',
   u=>delete u.v,u=>u.heroes.pop(),u=>delete u.heroes[2],u=>u.heroes[0].id=u.heroes[2].id,u=>u.heroes[0].hp=0,
   u=>u.heroes[0].unitType=4,u=>u.gorilla=null,u=>u.gorilla.id=u.heroes[3].id,u=>u.gorilla.summonId=1,
   u=>u.gorilla.hp=0,u=>u.gorilla.soldiers=0,u=>delete u.gorilla.soldiers,
   u=>delete u.heroes[0].soldiers,u=>u.heroes[0].soldiers=NaN,u=>u.heroes[0].soldiers=0.1,u=>u.heroes[0].soldiers='100',
   u=>u.heroes[0].soldiers=-1,u=>u.heroes[0].soldiers=Number.MAX_SAFE_INTEGER,u=>u.maxSoldierCount=549,
   u=>u.soldiers=499,u=>u.soldiers=850,u=>u.soldiers=1000,u=>u.soldiers='550',u=>delete u.soldiers]){
   const edited=structuredClone(a);edit(edited);assert.deepEqual(compare([edited,p[1]],valid,500),[])
 }
 const zero=structuredClone(a);zero.heroes[0].soldiers=0;assert.deepEqual(compare([zero,p[1]],valid,500),[{side:0,selected:750,saved:550}])
 assert.deepEqual(troopInputNotes([{side:0,selected:'<svg>',saved:550},null,{side:2,selected:850,saved:550}],'en'),[])
})
test('legacy living Gorilla HP mirrors supportOf; do not warn on unverifiable HP or zero entry',()=>{
 for(const owner of [0,1])for(const version of ['v4','v4.1']){
  for(const [hp,maxHp,included,expected] of [
    [3000,4000,true,true],['3000',4000,true,true],[undefined,3000,true,true],[undefined,'3000',true,true],
    [0,3000,false,false],['0',3000,false,false],['invalid',3000,false,false],[undefined,undefined,false,false],
    [1.5,3000,true,false],['1.5',3000,false,false],[Number.MAX_SAFE_INTEGER+1,4000,true,false],[Infinity,4000,false,false]]){
    const {p}=side({},owner), g=p[owner].gorilla
    if(hp!==undefined)g.hp=hp;else delete g.hp
    if(maxHp!==undefined)g.maxHp=maxHp;else delete g.maxHp
    const sim=simulate4WithEngine(...p,{...builtinModel4,cap:1,seed:1234},4,{engineVersion:version,troops:true})
    assert.equal(sim.troopsStart[owner],included?850:500)
    assert.deepEqual(compare(p,sim,4),expected?[{side:owner,selected:850,saved:550}]:[])
  }
  const {p}=side({},owner);p[owner].soldiers=0;p[owner].heroes.forEach(h=>h.soldiers=0)
  const sim=simulate4WithEngine(...p,{...builtinModel4,cap:1,seed:1234},4,{engineVersion:version,troops:true})
  assert.equal(sim.troopsStart[owner],350);assert.deepEqual(compare(p,sim,4),[])
 }
})
