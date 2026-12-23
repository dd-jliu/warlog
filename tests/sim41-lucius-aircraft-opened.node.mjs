import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { schema } from '../src/schema.js'
import { read } from '../src/read.js'
import { toPlayer,restoreSimulationInputs } from '../src/players.js'
import { init } from '../src/player-card.js'
import { builtinModel4 } from '../src/sim4.js'
import { simulate4WithEngine,simulate4AsyncWithEngine } from '../src/sim41.js'
import { progressEngineHtml } from '../src/simulator-progress.js'
import { isLuciusAircraftExcludedReceipt } from '../src/sim41-lucius-aircraft-scope.js'

const uint=x=>{let v=BigInt(x);const out=[];while(v>127n){out.push(Number(v&127n)|128);v>>=7n};return [...out,Number(v)]}
const msg=(name,rows)=>rows.flatMap(([field,v])=>{
 const [tag,[,wire,sub]]=Object.entries(schema['.protobuf.'+name]).find(([,s])=>s[0]===field)
 if(wire===11){const d=msg(sub.slice('.protobuf.'.length),v);return [...uint(+tag*8+2),...uint(d.length),...d]}
 if(wire===2){const f=new Uint8Array(4);new DataView(f.buffer).setFloat32(0,v,true);return [...uint(+tag*8+5),...f]}
 assert.ok(wire===3||wire===5)
 return [...uint(+tag*8),...uint(v)]
})
function input(weapon=15,skillId=weapon===30?502165:502155){
 const side=[['user',[]],['totalHeroPower',2_000_000]],army=[50006,50009,50022,50021,50018,50008,50013,50016,50017,50027]
 const units=army.map((id,i)=>['units',[
  ['heroId',id],['index',i+1],['unitType',1],['hpBeforeStart',30_000_000],
  ['maxHp',30_000_000],['effects',[['effectId',50015],['value',100000]]],
  ...(id===50021?[['weaponLevel',weapon],['skillInfos',[['skillId',skillId],['skillLv',30],['slot',2]]]]:[])
 ]])
 const bytes=Uint8Array.from(msg('LwBattleReport',[['uuid',1111111111111111111n],['type',8],['version',8],['player',side],['player',side],...units]))
 const original=read(bytes), selected=[0,1].map(side=>init(toPlayer(original,side)))
 // Same saved working-copy path as the real Simulator host. Only left report already open.
 const pair=selected.map(({player,h},i)=>restoreSimulationInputs({...player,heroes:h.slice()},i===0?original:null))
 return {pair,original}
}
const model={...builtinModel4,cap:9.1,seed:1397}
const options={engineVersion:'v4.1',taken:true,support:true,trace:true,allowSavedOpeningAssumption:true}
const remove=({engineRules,engineExperiment,...other})=>other
test('Simulator-handoff path: read, save, restore, then public sync and async Alpha guard only an admitted opened original',async()=>{
 for(const weapon of [10,29,30]){
   const f=input(weapon)
   const baseline=simulate4WithEngine(...f.pair,model,1,options)
   const verified=simulate4WithEngine(...f.pair,model,1,{...options,openedReports:[f.original,null]})
   assert.ok(verified.engineRules.luciusAircraftExcludedRecipients>0)
   const receipts=verified.engineExperiment.applied.filter(isLuciusAircraftExcludedReceipt)
   assert.equal(receipts.length,1)
   assert.equal(receipts[0].excludedRecipients,verified.engineRules.luciusAircraftExcludedRecipients)
   assert.deepEqual(verified.engineExperiment.applied.filter(row=>!isLuciusAircraftExcludedReceipt(row)),
     baseline.engineExperiment.applied)
   assert.deepEqual(remove(verified),remove(baseline)) // no damage in the narrow synthetic fixture
   const async=await simulate4AsyncWithEngine(...f.pair,model,1,{...options,openedReports:[f.original,null]},{pause:async()=>{}})
   assert.deepEqual(async,verified)
   const host=readFileSync(new URL('../src/ui.js',import.meta.url),'utf8')
   assert.match(host,/cache\.get\(player\.reportId\)\?\?null/)
   assert.match(host,/simulate4AsyncWithEngine\([^\n]*openedReports/)
 }
})
test('unverified ordinary context and unsupported or changed carry keep complete public output identical; V4 stays unchanged',async()=>{
 const f=input(), baseline=simulate4WithEngine(...f.pair,model,1,options)
 for(const original of [null,{...f.original,type:undefined},{...f.original,type:24},
  {...f.original,version:7},{...f.original,id:'other'}]){
  assert.deepEqual(simulate4WithEngine(...f.pair,model,1,{...options,openedReports:[original,null]}),baseline)
 }
 const spoof={...options,luciusAirOnlyScopes:[{side:0,slot:4,skillId:502155,weapon:15,originals:[50006,50009,50022,50021,50018]}]}
 assert.deepEqual(simulate4WithEngine(...f.pair,model,1,spoof),baseline)
 const unsupported=input(9,502155)
 assert.deepEqual(simulate4WithEngine(...unsupported.pair,model,1,{...options,openedReports:[unsupported.original,null]}),
   simulate4WithEngine(...unsupported.pair,model,1,options))
 const edited=f.pair.map(s=>({...s,heroes:[...s.heroes]}))
 ;[edited[0].heroes[0],edited[0].heroes[1]]=[edited[0].heroes[1],edited[0].heroes[0]]
 assert.deepEqual(await simulate4AsyncWithEngine(...edited,model,1,{...options,openedReports:[f.original,null]}),
   simulate4WithEngine(...edited,model,1,options))
 const v4={...options,engineVersion:'v4'}
 assert.deepEqual(simulate4WithEngine(...f.pair,model,1,{...v4,openedReports:[f.original,null]}),simulate4WithEngine(...f.pair,model,1,v4))
})
test('Progress describes this as a narrow recipient correction in Chinese, English and German',()=>{
 for(const [lang,p] of [['zh','不再发给已确认的坦克或导弹英雄'],['en','with an authenticated original ordinary PvP lineup'],['de','passender Originalaufstellung eines normalen PvP-Kampfs']]){
  const block=progressEngineHtml(lang).match(/<p data-progress-lucius-aircraft>([^<]+)<\/p>/)
  assert.ok(block,lang)
  assert.ok(block[1].includes(p),block[1])
 }
})
