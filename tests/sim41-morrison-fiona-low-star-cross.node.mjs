// Cross-family checks for the two replayed base-tactic low-star families
// (Morrison 502010-502014 and Fiona 501410-501414) and the guarded low-star
// census the progress copy states. Counts are derived from the module tier
// tables and the source dictionary, never from the copy itself.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {heroSkills} from '../src/dict/heroskills.js'
import {builtinModel4,lineUp4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {isFionaLowStarReceipt,projectV41FionaLowStar} from '../src/sim41-fiona-low-star.js'
import {isMorrisonLowStarReceipt} from '../src/sim41-morrison-low-star.js'
import {progressEngineHtml} from '../src/simulator-progress.js'

const root=fileURLToPath(new URL('../',import.meta.url))
const read=f=>readFileSync(root+f,'utf8')
const model={...builtinModel4,buffs:1,shields:1,counter:0,defScale:0,scale:0,spread:0,seed:1397,cap:40}
const foe={heroes:[{id:50010,unitType:1,hp:100_000_000,soldiers:100,gear:[],level:150,star:26,weapon:0,
  effects:[{effectId:50015,value:10000}],skills:[{skillId:501005,slot:1,skillLv:30},{skillId:501015,slot:2,skillLv:30}]}]}
const run=(heroes,opts={})=>simulate4WithEngine({heroes},foe,model,1,{engineVersion:'v4.1',trace:true,...opts})
const casts=(res,heroId,skillId)=>res.trace.filter(e=>e.heroId===heroId&&e.skillId===skillId)
const castDamage=(res,heroId,skillId)=>casts(res,heroId,skillId)[0]?.hits?.[0]?.damage
const rowOf=(heroId,id)=>heroSkills[heroId].skills.find(s=>s.id===id)
const hero=(heroId,normalId,tacticId,o={})=>{
 const r=rowOf(heroId,tacticId)
 return {id:heroId,unitType:1,hp:100_000_000,soldiers:100,gear:[],level:150,star:r.nr,weapon:o.weapon??0,
  effects:[{effectId:50015,value:10000}],
  skills:[{skillId:normalId,slot:1,skillLv:30},{skillId:tacticId,slot:2,skillLv:r.ml},...(o.extra??[])]}
}

const FIONA=50014,FIONA_NORMAL=501405,FIONA_FIVE=501415,FIONA_DR=3.7
const MORRISON=50020,MORRISON_NORMAL=502000,MORRISON_FIVE=502015,MORRISON_DR=2.2

test('Fiona lower tiers really schedule on the declared clock, deal the five-star damage times the tier factor and respect the weapon boundary',()=>{
 const five=run([hero(FIONA,FIONA_NORMAL,FIONA_FIVE)])
 const fiveDamage=castDamage(five,FIONA,FIONA_FIVE)
 assert.ok(Number.isFinite(fiveDamage)&&fiveDamage>0)
 assert.equal(five.engineExperiment.applied.some(isFionaLowStarReceipt),false)
 for(const [id,dr] of [[501410,1],[501411,1.3],[501412,1.7],[501413,2.2],[501414,2.85]]){
  const h=hero(FIONA,FIONA_NORMAL,id)
  const out=projectV41FionaLowStar(h,lineUp4({heroes:[h]})[0],0)
  assert.equal(out.reason,null,String(id))
  const res=run([h]),rc=res.engineExperiment.applied.find(isFionaLowStarReceipt)
  assert.ok(rc,'expected Fiona low-star receipt '+id)
  assert.equal(rc.skillId,id);assert.equal(rc.clockMs,10000)
  const events=casts(res,FIONA,id)
  assert.ok(events.length>=2,String(id))
  // Real scheduling on the declared 10000 ms clock, not the donor's 9090 ms.
  assert.deepEqual(events.slice(0,2).map(e=>e.t),[10000,20000],String(id))
  assert.equal(events.some(e=>e.t===9090),false,String(id))
  // Real damage: five-star cast damage times the declared dr ratio.
  const dmg=castDamage(res,FIONA,id),expected=fiveDamage*dr/FIONA_DR
  assert.ok(Math.abs(dmg-expected)<=Math.abs(expected)*1e-9,String(id)+' damage '+dmg+' vs '+expected)
  assert.equal(res.trace.some(e=>e.heroId===FIONA&&e.skillId===FIONA_FIVE),false,String(id))
 }
 // Exclusive-weapon boundary, end to end: weapon 0..9 keeps the projection,
  // weapon 10+ (the 501450 replacement) never schedules the base tier.
 for(const weapon of [0,9]){
  const res=run([hero(FIONA,FIONA_NORMAL,501412,{weapon})])
  assert.ok(res.engineExperiment.applied.some(isFionaLowStarReceipt),'weapon '+weapon)
  assert.ok(casts(res,FIONA,501412).length>=2,'weapon '+weapon)
 }
 for(const weapon of [10,30]){
  const res=run([hero(FIONA,FIONA_NORMAL,501412,{weapon})])
  assert.equal(res.engineExperiment.applied.some(isFionaLowStarReceipt),false,'weapon '+weapon)
  assert.equal(casts(res,FIONA,501412).length,0,'weapon '+weapon)
 }
 // A carried weapon tactic or the EW20+ specialist contradicts the base tier.
 for(const extra of [501455,501465,501470]){
  const h=hero(FIONA,FIONA_NORMAL,501412,{extra:[{skillId:extra,slot:3,skillLv:1}]})
  const out=projectV41FionaLowStar(h,lineUp4({heroes:[h]})[0],0)
  assert.equal(out.reason,'missing-or-competing-fiona-low-star-parent',String(extra))
  assert.equal(out.receipt,null,String(extra))
 }
})

test('both replayed families project and schedule together in one lineup',()=>{
 const res=run([hero(MORRISON,MORRISON_NORMAL,502012),hero(FIONA,FIONA_NORMAL,501412)])
 const kinds=res.engineExperiment.applied.filter(t=>isMorrisonLowStarReceipt(t)||isFionaLowStarReceipt(t))
 assert.deepEqual(kinds.map(t=>t.kind+':'+t.skillId).sort(),
  ['fiona-low-star-tactic:501412','morrison-low-star-tactic:502012'])
 assert.ok(casts(res,MORRISON,502012).length>=2)
 assert.ok(casts(res,FIONA,501412).length>=2)
 assert.deepEqual(casts(res,MORRISON,502012).slice(0,2).map(e=>e.t),[10000,20000])
 assert.deepEqual(casts(res,FIONA,501412).slice(0,2).map(e=>e.t),[10000,20000])
})

// The guarded low-star census: every module tier table that is wired into the
// V4.1 schedule, minus the five-star rows the parent guard can never project.
const MODULES=[
 ['src/sim41-carlie-low-star.js','projectV41CarlieLowStar'],
 ['src/sim41-williams-low-star.js','projectV41WilliamsLowStar'],
 ['src/sim41-lucius-low-star.js','projectV41LuciusLowStar'],
 ['src/sim41-mcgregor-low-star.js','projectV41McGregorLowStar'],
 ['src/sim41-murphy-low-star.js','projectV41MurphyLowStar'],
 ['src/sim41-swift-base-low-star.js','projectV41SwiftBaseLowStar'],
 ['src/sim41-tesla-low-star.js','projectV41TeslaLowStar'],
 ['src/sim41-kimberly-low-star.js','projectV41KimberlyLowStar'],
 ['src/sim41-lucius-knights-spirit-ii.js','projectV41LuciusKnightsSpirit'],
 ['src/sim41-fiona-low-star.js','projectV41FionaLowStar'],
 ['src/sim41-morrison-low-star.js','projectV41MorrisonLowStar'],
 ['src/sim41-swift-pursuit.js','projectV41SwiftLowStar']
]
function tierIds(src){
 const start=src.indexOf('const LOW_STARS={')
 assert.ok(start>=0,'LOW_STARS table')
 let depth=0,i=src.indexOf('{',start)
 for(let j=i;j<src.length;j++){
  if(src[j]==='{')depth++
  else if(src[j]==='}'){depth--;if(depth===0){i=j;break}}
 }
 return [...src.slice(start,i).matchAll(/(\d{6})\s*:\s*\{/g)].map(m=>Number(m[1]))
}
test('the progress copy counts the effective guarded low-star rows: 59 (34 normals, 25 tactics) across ten heroes',()=>{
 const sim41=read('src/sim41.js'),output=read('src/sim41-basic-star-output.js')
 const normals=[],tactics=[],heroes=new Set(),excluded=[]
 for(const [file,project] of MODULES){
  const src=read(file)
  assert.ok(sim41.includes(project),file+' is wired into the V4.1 schedule')
  const heroId=Number(/const HERO\s*=\s*(\d+)/.exec(src)[1])
  for(const id of tierIds(src)){
   const row=rowOf(heroId,id)
   assert.ok(row,String(id)+' is a source row')
   // A five-star row is in a tier table but can never produce a receipt.
   if((row.s??0)===5){excluded.push(id);continue}
   // Classified by the source row, not by a module label: only a row that
   // declares na (a basic attack) is a normal; everything else is a tactic.
   ;(row.na===1?normals:tactics).push(id)
   heroes.add(heroId)
  }
 }
 assert.deepEqual(excluded,[500905],'only the Kimberly five-star row is listed but never projected')
 // The Tesla rows are tactics in the source: no na, pr 2, a 10000 ms clock.
 for(const id of [501610,501611,501612,501613,501614]){
  const row=rowOf(50016,id)
  assert.equal(row.na,undefined,String(id));assert.equal(row.pr,2,String(id));assert.equal(row.iv,10000,String(id))
  assert.ok(tactics.includes(id),String(id)+' counts as a tactic')
 }
 assert.equal(normals.length,34,'normals')
 assert.equal(tactics.length,25,'tactics')
 assert.equal(normals.length+tactics.length,59,'total')
 assert.equal(heroes.size,10,'heroes')
 for(const id of [502010,502011,502012,502013,502014,501410,501411,501412,501413,501414])
  assert.ok([...normals,...tactics].includes(id),String(id)+' is counted')
 for(const [lang,copy] of [
  ['zh',['合计 59 个变体（34 个普攻、25 个战技）','莫里森 5 个基础战技（穿甲射击 502010–502014）','此通用审计不包含上述十个英雄的独立低星估算系列。']],
  ['en',['These 59 variants (34 normals, 25 tactics)','five Morrison base Armor-Piercing Shot tactics (502010–502014)','the ten heroes with separately guarded low-star families above']],
  ['de',['Diese 59 Varianten (34 Standardangriffe, 25 Taktiken)','fünf Morrison-Basistaktiken „Panzerbrechender Schuss“ (502010–502014)','die zehn oben genannten Helden mit separat abgesicherten Niedrigstern-Familien']]
 ]){
  const html=progressEngineHtml(lang)
  for(const needle of copy)assert.ok(html.includes(needle),lang+': '+needle)
  // The copy never claims a count the census does not support.
  assert.doesNotMatch(html,/合计 (?:44|54|55|60) 个变体|These (?:44|54|55|60) variants|Diese (?:44|54|55|60) Varianten/,lang)
 }
})
