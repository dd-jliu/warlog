// Cross-family checks for the replayed base-tactic low-star families
// (Morrison 502010-502014 and Fiona 501410-501414) and the guarded low-star
// census the progress copy states, including the Stetmann 501010-501014 rows.
// Counts are derived from the module tier tables and the source dictionary,
// never from the copy itself.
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
 ['src/sim41-swift-base-weakness-low-star.js','projectV41SwiftBaseWeaknessLowStar'],
 ['src/sim41-carlie-inferno-blaze-low-star.js','projectV41CarlieInfernoBlazeLowStar'],
 ['src/sim41-tesla-low-star.js','projectV41TeslaLowStar'],
 ['src/sim41-tesla-chain-low-star.js','projectV41TeslaChainLowStar'],
 ['src/sim41-kimberly-low-star.js','projectV41KimberlyLowStar'],
 ['src/sim41-lucius-knights-spirit-ii.js','projectV41LuciusKnightsSpirit'],
 ['src/sim41-fiona-low-star.js','projectV41FionaLowStar'],
 ['src/sim41-morrison-low-star.js','projectV41MorrisonLowStar'],
 ['src/sim41-schuyler-low-star.js','projectV41SchuylerLowStar'],
 ['src/sim41-stetmann-low-star.js','projectV41StetmannLowStar'],
 ['src/sim41-schuyler-blast-frenzy-low-star.js','projectV41SchuylerBlastFrenzyLowStar'],
 ['src/sim41-dva-steel-barrage-low-star.js','projectV41DvaSteelBarrageLowStar'],
 ['src/sim41-sarah-airspace-low-star.js','projectV41SarahAirspaceLowStar'],
 ['src/sim41-williams-base-iron-will-low-star.js','projectV41WilliamsBaseIronWillLowStar'],
 ['src/sim41-swift-pursuit.js','projectV41SwiftLowStar'],
 ['src/sim41-fiona-base-double-trajectory-low-star.js','projectV41FionaDoubleTrajectoryLowStar'],
 ['src/sim41-williams-stun-bomb-low-star.js','projectV41WilliamsStunBombLowStar'],
 ['src/sim41-murphy-base-normal-low-star.js','projectV41MurphyBaseNormalLowStar'],
 ['src/sim41-dva-base-normal-low-star.js','projectV41DvaBaseNormalLowStar'],
 ['src/sim41-kimberly-base-barrage-low-star.js','projectV41KimberlyBaseBarrageLowStar'],
 ['src/sim41-scarlett-armor-low-star.js','projectV41ScarlettArmorLowStar'],
 ['src/sim41-marshall-base-normal-low-star.js','projectV41MarshallBaseNormalLowStar'],
 ['src/sim41-marshall-base-rapid-start-low-star.js','projectV41MarshallBaseRapidStartLowStar'],
 ['src/sim41-mcgregor-unyielding-low-star.js','projectV41McGregorUnyieldingLowStar'],
 ['src/sim41-adam-counter-defense-low-star.js','projectV41AdamCounterDefenseLowStar']
]
// A tier row can never produce a receipt when it is the module's own donor:
// every module passes that id to lowStarParentRow as `five`, which rejects it.
// This is derived from the module source, never from the row's star index: the
// Schuyler family projects 501804/501805 above its three-star 501803 donor, so
// a five-star row is not automatically unprojectable.
function donorId(src){
 const used=/five:([A-Za-z_]\w*)/.exec(src)
 assert.ok(used,'module passes a donor id to lowStarParentRow')
 const declared=new RegExp('(?:const|,|;)\\s*'+used[1]+'\\s*=\\s*(\\d+)').exec(src)
 assert.ok(declared,'module declares its donor constant '+used[1])
 return Number(declared[1])
}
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
test('the progress copy counts the effective guarded low-star rows: 150 (68 normals, 82 tactics) across seventeen heroes',()=>{
 const sim41=read('src/sim41.js'),output=read('src/sim41-basic-star-output.js')
 const normals=[],tactics=[],heroes=new Set(),excluded=[]
 for(const [file,project] of MODULES){
  const src=read(file)
  assert.ok(sim41.includes(project),file+' is wired into the V4.1 schedule')
  const heroId=Number(/const HERO\s*=\s*(\d+)/.exec(src)[1])
  const donor=donorId(src)
  for(const id of tierIds(src)){
   const row=rowOf(heroId,id)
   assert.ok(row,String(id)+' is a source row')
   // The module's own donor is in a tier table but can never produce a receipt.
   if(id===donor){excluded.push(id);continue}
   // Classified by the source row, not by a module label: only a row that
   // declares na (a basic attack) is a normal; everything else is a tactic.
   ;(row.na===1?normals:tactics).push(id)
   heroes.add(heroId)
  }
 }
 assert.deepEqual(excluded,[500905],'only the Kimberly donor row is listed but never projected')
 // The Tesla rows are tactics in the source: no na, pr 2, a 10000 ms clock.
 for(const id of [501610,501611,501612,501613,501614]){
  const row=rowOf(50016,id)
  assert.equal(row.na,undefined,String(id));assert.equal(row.pr,2,String(id));assert.equal(row.iv,10000,String(id))
  assert.ok(tactics.includes(id),String(id)+' counts as a tactic')
 }
 // The Tesla Lightning Chain rows are normals in the source: na 1, pr 1, a
 // 1350 ms clock.
 for(const id of [501600,501601,501602,501603,501604]){
  const row=rowOf(50016,id)
  assert.equal(row.na,1,String(id));assert.equal(row.pr,1,String(id));assert.equal(row.iv,1350,String(id))
  assert.ok(normals.includes(id),String(id)+' counts as a normal')
 }
 // The Swift base Weakness Targeting rows are tactics in the source: no na,
 // pr 2, a 10000 ms clock.
 for(const id of [501510,501511,501512,501513,501514]){
  const row=rowOf(50015,id)
  assert.equal(row.na,undefined,String(id));assert.equal(row.pr,2,String(id));assert.equal(row.iv,10000,String(id))
  assert.ok(tactics.includes(id),String(id)+' counts as a tactic')
 }
 // The Carlie base Inferno Blaze rows are tactics in the source: no na, pr 2,
 // a 10000 ms clock and the declared same-rank enemy marker (bf/bc).
 for(const id of [501910,501911,501912,501913,501914]){
  const row=rowOf(50019,id)
  assert.equal(row.na,undefined,String(id));assert.equal(row.pr,2,String(id));assert.equal(row.iv,10000,String(id))
  assert.equal(row.bf,String(id),String(id));assert.equal(row.bc,'1',String(id))
  assert.ok(tactics.includes(id),String(id)+' counts as a tactic')
 }
 // The fitted five-star 501915 is the donor of that family, not a projected tier.
 assert.equal([...normals,...tactics].includes(501915),false)

 // The DVA base Steel Barrage rows are tactics in the source: no na, pr 2, a
 // 10000 ms clock and no declared buff, marker or child.
 for(const id of [501710,501711,501712,501713,501714]){
  const row=rowOf(50017,id)
  assert.equal(row.na,undefined,String(id));assert.equal(row.pr,2,String(id));assert.equal(row.iv,10000,String(id))
  for(const k of ['bf','bc','dp'])assert.equal(row[k],undefined,String(id)+' '+k)
  assert.ok(tactics.includes(id),String(id)+' counts as a tactic')
 }
 // The fitted five-star 501715 is the donor of that family, not a projected tier.
 assert.equal([...normals,...tactics].includes(501715),false)

 // The Sarah base Airspace Supremacy rows are tactics in the source: no na, pr
 // 2, a 10000 ms clock, the declared own-id ally marker (bf) and troop
 // condition 3, and the declared dp damage/buff parameter pairs.
 for(const id of [502710,502711,502712,502713,502714]){
  const row=rowOf(50027,id)
  assert.equal(row.na,undefined,String(id));assert.equal(row.pr,2,String(id));assert.equal(row.iv,10000,String(id))
  assert.equal(row.bf,String(id),String(id));assert.equal(row.tc,'3',String(id))
  assert.equal(row.dp.length,3,String(id))
  assert.ok(tactics.includes(id),String(id)+' counts as a tactic')
 }
 // The fitted five-star 502715 is the donor of that family, not a projected tier.
 assert.equal([...normals,...tactics].includes(502715),false)

 // The Williams base Iron Will three- and four-star rows are tactics in the
 // source: no na, pr 2, a 10000 ms clock, the declared own-id marker (bf), no
 // position code (source pos_condition 0) and the declared dp amount/duration
 // pairs. The zero-, one- and two-star rows stay with their own proof-gated
 // estimates and are not counted here.
 for(const id of [500713,500714]){
  const row=rowOf(50007,id)
  assert.equal(row.na,undefined,String(id));assert.equal(row.pr,2,String(id));assert.equal(row.iv,10000,String(id))
  assert.equal(row.bf,String(id),String(id));assert.equal(row.pc,undefined,String(id));assert.equal(row.pn,undefined,String(id))
  assert.equal(row.dp.length,2,String(id))
  assert.ok(tactics.includes(id),String(id)+' counts as a tactic')
 }
 for(const id of [500710,500711,500712,500715])assert.equal([...normals,...tactics].includes(id),false,String(id)+' is not a projected tier here')

 // The Murphy base Cannon Fire rows are normals in the source: na 1, pr 1, a
 // 1600 ms clock, no dp/bf/pp. The fitted top 500605 is not a projected tier.
 for(const id of [500600,500601,500602,500603,500604]){
  const row=rowOf(50006,id)
  assert.equal(row.na,1,String(id));assert.equal(row.pr,1,String(id));assert.equal(row.iv,1600,String(id))
  assert.equal(row.dp,undefined,String(id));assert.equal(row.bf,undefined,String(id));assert.equal(row.pp,undefined,String(id))
  assert.ok(normals.includes(id),String(id)+' counts as a normal')
 }
 assert.equal([...normals,...tactics].includes(500605),false,'500605 is not a projected tier here')

 // The DVA base Vortex Missile rows are normals in the source: na 1, pr 1, a
 // 1350 ms clock, dt 2, oc "4" and no dp/bf/pp. The fitted top 501705 and the
 // EW donor 501755 are not projected tiers.
 for(const id of [501700,501701,501702,501703,501704]){
  const row=rowOf(50017,id)
  assert.equal(row.na,1,String(id));assert.equal(row.pr,1,String(id));assert.equal(row.iv,1350,String(id))
  assert.equal(row.dt,2,String(id));assert.equal(row.oc,'4',String(id))
  assert.equal(row.dp,undefined,String(id));assert.equal(row.bf,undefined,String(id));assert.equal(row.pp,undefined,String(id))
  assert.ok(normals.includes(id),String(id)+' counts as a normal')
 }
 for(const id of [501705,501755])assert.equal([...normals,...tactics].includes(id),false,String(id)+' is not a projected tier here')
 // The Scarlett base Armored Shell rows are tactics in the source: no na, pr 1
 // and a compact iv of 90000 ms that was never resolved as a real clock. The bf
 // entry is the constant family id "502620", not a reliable top marker id, and
 // the row declares both the static self property pp and the ally grant dp.
 for(const [id,[star,nr,cap,selfBase,allyBase]] of [[502620,[0,1,1,0.1,0.05]],[502621,[1,6,1,0.2,0.1]],
   [502622,[2,11,5,0.3,0.15]],[502623,[3,16,10,0.4,0.2]],[502624,[4,21,20,0.5,0.25]]]){
  const row=rowOf(50026,id)
  assert.equal(row.na,undefined,String(id));assert.equal(row.pr,1,String(id));assert.equal(row.iv,90000,String(id))
  assert.equal(row.g,502620,String(id));assert.equal(row.s??0,star,String(id));assert.equal(row.nr,nr,String(id));assert.equal(row.ml,cap,String(id))
  assert.equal(row.bf,'502620',String(id)+' is the constant family id, not the carried marker id')
  assert.deepEqual(row.pp,[[75251,selfBase,0.005]],String(id))
  assert.deepEqual(row.dp,[[selfBase,0.005],[allyBase,0.0025]],String(id))
  assert.ok(tactics.includes(id),String(id)+' counts as a tactic')
 }
 // The fitted five-star 502625 is the donor of that family, not a projected tier.
 assert.equal([...normals,...tactics].includes(502625),false,'502625 is the donor row')

 // The Fiona base Double Trajectory and Williams base Stun Bomb rows are
 // normals in the source: na 1, pr 1, a 1350 ms clock and no dp/bf/pp.
 for(const [heroId,ids] of [[50014,[501400,501401,501402,501403]],[50007,[500700,500701,500702,500703,500704]]]){
  for(const id of ids){
   const row=rowOf(heroId,id)
   assert.equal(row.na,1,String(id));assert.equal(row.pr,1,String(id));assert.equal(row.iv,1350,String(id))
   assert.equal(row.dp,undefined,String(id));assert.equal(row.bf,undefined,String(id));assert.equal(row.pp,undefined,String(id))
   assert.ok(normals.includes(id),String(id)+' counts as a normal')
  }
 }
 // The fitted 501404/501405 and 500705 rows are not projected tiers here.
 for(const id of [501404,501405,500705])assert.equal([...normals,...tactics].includes(id),false,String(id)+' is not a projected tier here')

 // The Kimberly base Barrage Strike rows are tactics in the source: no na,
 // pr 2, a 10000 ms clock, no dp/bf and no configured EW packet pair. The
 // fitted top 500915 is not a projected tier.
 for(const id of [500910,500911,500912,500913,500914]){
  const row=rowOf(50009,id)
  assert.equal(row.na,undefined,String(id));assert.equal(row.pr,2,String(id));assert.equal(row.iv,10000,String(id))
  assert.equal(row.dp,undefined,String(id));assert.equal(row.bf,undefined,String(id))
  assert.ok(tactics.includes(id),String(id)+' counts as a tactic')
 }
 assert.equal([...normals,...tactics].includes(500915),false,'500915 is not a projected tier here')

 // The Marshall base Triad Harmony rows are normals in the source: na 1, pr 1,
 // a 1250 ms clock, dt 2, oc "1" and no dp/bf/pp. The fitted top 500805 and the
 // EW donor 500845 are not projected tiers.
 for(const id of [500800,500801,500802,500803,500804]){
  const row=rowOf(50008,id)
  assert.equal(row.na,1,String(id));assert.equal(row.pr,1,String(id));assert.equal(row.iv,1250,String(id))
  assert.equal(row.dt,2,String(id));assert.equal(row.oc,'1',String(id))
  assert.equal(row.dp,undefined,String(id));assert.equal(row.bf,undefined,String(id));assert.equal(row.pp,undefined,String(id))
  assert.ok(normals.includes(id),String(id)+' counts as a normal')
 }
 for(const id of [500805,500845])assert.equal([...normals,...tactics].includes(id),false,String(id)+' is not a projected tier here')
 // The Marshall base Rapid Start rows are tactics in the source: no na, pr 1, a
 // compact iv of 90000 ms that was never resolved as a real clock, the row's own
 // bf marker id, the out-of-battle code ob and the two dp parameter pairs.
 for(const [id,[star,nr,cap,ob,firstBase,allyBase]] of [[500820,[0,1,1,807,0.09,0.04]],[500821,[1,6,1,810,0.12,0.05]],
   [500822,[2,11,5,812,0.15,0.06]],[500823,[3,16,10,814,0.18,0.07]],[500824,[4,21,20,816,0.21,0.08]]]){
  const row=rowOf(50008,id)
  assert.equal(row.na,undefined,String(id));assert.equal(row.pr,1,String(id));assert.equal(row.iv,90000,String(id))
  assert.equal(row.g,500820,String(id));assert.equal(row.s??0,star,String(id));assert.equal(row.nr,nr,String(id));assert.equal(row.ml,cap,String(id))
  assert.equal(row.bf,String(id),String(id)+' carries its own marker id, not a family constant')
  assert.equal(row.ob,ob,String(id))
  assert.deepEqual(row.dp,[[firstBase,0.002],[allyBase,0.001]],String(id))
  assert.ok(tactics.includes(id),String(id)+' counts as a tactic')
 }
 // The fitted five-star 500825 is the donor of that family, not a projected tier.
 assert.equal([...normals,...tactics].includes(500825),false,'500825 is the donor row')

 // The McGregor base Unyielding Heart rows are tactics in the source: no na, pr 2,
 // a 10000 ms clock, the declared own-id marker pair (bf), pc "0|0", oc "0|0"
 // and no dp. The fitted five-star 501315 is the donor of that family, not a
 // projected tier.
 for(const id of [501310,501311,501312,501313,501314]){
  const row=rowOf(50013,id)
  assert.equal(row.na,undefined,String(id));assert.equal(row.pr,2,String(id));assert.equal(row.iv,10000,String(id))
  assert.equal(row.bf,String(id)+'|'+String(id+10),String(id))
  assert.equal(row.pc,'0|0',String(id));assert.equal(row.oc,'0|0',String(id))
  assert.equal(row.dp,undefined,String(id))
  assert.ok(tactics.includes(id),String(id)+' counts as a tactic')
 }
 assert.equal([...normals,...tactics].includes(501315),false,'501315 is the donor row')

 // The Adam base Counter Defense rows are tactics in the source: no na, at 2,
 // pr 2, a 10000 ms clock and the declared marker pairs (bf). The fitted
 // five-star 502215 is the donor of that family, not a projected tier.
 for(const id of [502210,502211,502212,502213,502214]){
  const row=rowOf(50022,id)
  assert.equal(row.na,undefined,String(id));assert.equal(row.at,2,String(id));assert.equal(row.pr,2,String(id));assert.equal(row.iv,10000,String(id))
  assert.equal(row.bf.split('|')[0],String(id),String(id))
  assert.ok(tactics.includes(id),String(id)+' counts as a tactic')
 }
 assert.equal([...normals,...tactics].includes(502215),false,'502215 is the donor row')

 assert.equal(normals.length,68,'normals')
 assert.equal(tactics.length,82,'tactics')
 assert.equal(normals.length+tactics.length,150,'total')
 assert.equal(heroes.size,17,'heroes')
 assert.ok(heroes.has(50022),'Adam is a census hero')
 for(const id of [502010,502011,502012,502013,502014,501410,501411,501412,501413,501414,
  501800,501801,501802,501804,501805,501810,501811,501812,501813,501814])
  assert.ok([...normals,...tactics].includes(id),String(id)+' is counted')
 // The fitted 501803 donor is not a projected tier and must not be counted.
 assert.equal([...normals,...tactics].includes(501803),false)
 for(const id of [501800,501801,501802,501804,501805])assert.ok(normals.includes(id),String(id)+' counts as a normal')
 // The Stetmann rows are tactics in the source: no na, pr 2, a 10000 ms clock.
 for(const id of [501010,501011,501012,501013,501014]){
  const row=rowOf(50010,id)
  assert.equal(row.na,undefined,String(id));assert.equal(row.pr,2,String(id));assert.equal(row.iv,10000,String(id))
  assert.ok(tactics.includes(id),String(id)+' counts as a tactic')
 }
 // The fitted 501015 donor is not a projected tier and must not be counted.
 assert.equal([...normals,...tactics].includes(501015),false)
 // The Schuyler Blast Frenzy rows are tactics in the source: no na, pr 3, a
 // 10000 ms clock and the declared own-id control marker (bf/bc/bp).
 for(const id of [501810,501811,501812,501813,501814]){
  const row=rowOf(50018,id)
  assert.equal(row.na,undefined,String(id));assert.equal(row.pr,3,String(id));assert.equal(row.iv,10000,String(id))
  assert.equal(row.bf,String(id),String(id));assert.equal(row.bc,'2',String(id));assert.equal(row.bp,'20',String(id))
  assert.ok(tactics.includes(id),String(id)+' counts as a tactic')
 }
 // The fitted five-star 501815 is the donor of that family, not a projected tier.
 assert.equal([...normals,...tactics].includes(501815),false)
 for(const [lang,copy] of [
  ['zh',['Murphy 5 个基础普攻（坦克炮击 500600–500604）','金伯利 5 个基础战技（弹幕轰炸 500910–500914）','Scarlett 5 个基础战技（锻钢装甲 502620–502624）','DVA 5 个基础普攻（涡流飞弹 501700–501704）','Marshall 5 个基础普攻（三重奏 500800–500804）','Marshall 5 个基础战技（快速启动 500820–500824）','麦格雷戈 5 个基础战技（矢志不渝 501310–501314）','Adam 5 个基础战技（防守反击 502210–502214）','合计 150 个变体（68 个普攻、82 个战技）','特斯拉 5 个基础普攻（闪电链接 501600–501604）','莫里森 5 个基础战技（穿甲射击 502010–502014）','斯凯勒 5 个基础普攻（能量炮轰 501800–501802、501804–501805）','斯台特曼 5 个基础战技（闪电奔涌 501010–501014）','斯凯勒 5 个基础战技（轰炸天际 501810–501814）','卡莉 5 个基础战技（炽焰弥漫 501910–501914）','DVA 5 个基础战技（钢铁雨帘 501710–501714）','Sarah 5 个基础战技（空域压制 502710–502714）','Williams 2 个基础战技（钢铁之心 500713–500714）','Fiona 4 个基础普攻（双重弹道 501400–501403）','Williams 5 个基础普攻（震爆弹 500700–500704）','此通用审计不包含上述十七位英雄的独立低星估算系列。']],
  ['en',['and five Murphy base Cannon Fire attacks (500600–500604)','five Kimberly base Barrage Strike tactics (500910–500914)','five Scarlett base Armored Shell tactics (502620–502624)','five DVA base Vortex Missile attacks (501700–501704)','five Marshall base Triad Harmony attacks (500800–500804)','five Marshall base Rapid Start tactics (500820–500824)','five McGregor base Unyielding Heart tactics (501310–501314)','five Adam base Counter Defense tactics (502210–502214)','These 150 variants (68 normals, 82 tactics)','five Tesla base Lightning Chain attacks (501600–501604)','five Morrison base Armor-Piercing Shot tactics (502010–502014)','five Schuyler base Power Barrage attacks (501800–501802, 501804–501805)','five Stetmann base Lightning Rush tactics (501010–501014)','five Schuyler base Blast Frenzy tactics (501810–501814)','five Carlie base Inferno Blaze tactics (501910–501914)','five DVA base Steel Barrage tactics (501710–501714)','five Sarah base Airspace Supremacy tactics (502710–502714)','two Williams base Iron Will tactics (500713–500714)','four Fiona base Double Trajectory attacks (501400–501403)','five Williams base Stun Bomb attacks (500700–500704)','the seventeen heroes with separately guarded low-star families above']],
  ['de',['fünf Murphy-Basisangriffe „Panzerbeschuss“ (500600–500604)','fünf Kimberly-Basistaktiken „Raketenhagel“ (500910–500914)','fünf Scarlett-Basistaktiken „Gepanzerte Hülle“ (502620–502624)','fünf DVA-Basisangriffe „Hurrikan-Raketen“ (501700–501704)','fünf Marshall-Basisangriffe „Trio-Schlag“ (500800–500804)','fünf Marshall-Basistaktiken „Schnell starten“ (500820–500824)','fünf McGregor-Basistaktiken „Standhaftigkeit“ (501310–501314)','fünf Adam-Basistaktiken „Gegenangriff“ (502210–502214)','Diese 150 Varianten (68 Standardangriffe, 82 Taktiken)','fünf Tesla-Basisangriffe „Kettenblitz“ (501600–501604)','fünf Morrison-Basistaktiken „Panzerbrechender Schuss“ (502010–502014)','fünf Schuyler-Basisangriffe „Energiebeschuss“ (501800–501802, 501804–501805)','fünf Stetmann-Basistaktiken „Kugelblitzsturm“ (501010–501014)','fünf Schuyler-Basistaktiken „Ultra Bombardierung“ (501810–501814)','fünf Carlie-Basistaktiken „Pyro-Chaos“ (501910–501914)','fünf DVA-Basistaktiken „Stahlhagel“ (501710–501714)','fünf Sarah-Basistaktiken „Luftüberlegenheit“ (502710–502714)','zwei Williams-Basistaktiken „Erhöht die Verteidigung der Vorderreihe“ (500713–500714)','vier Fiona-Basisangriffe „Doppelkuss“ (501400–501403)','fünf Williams-Basisangriffe „Schockgranate“ (500700–500704)','die siebzehn oben genannten Helden mit separat abgesicherten Niedrigstern-Familien']]
 ]){
  const html=progressEngineHtml(lang)
  for(const needle of copy)assert.ok(html.includes(needle),lang+': '+needle)
  // The copy never claims a count the census does not support.
  assert.doesNotMatch(html,/合计 (?:44|54|55|59|60|64|69|74|79|84|89|94|99|101) 个变体|These (?:44|54|55|59|60|64|69|74|79|84|89|94|99|101) variants|Diese (?:44|54|55|59|60|64|69|74|79|84|89|94|99|101) Varianten/,lang)
 }
 // Anti-regression (WL-414): every ID range the guarded row prints must be
 // ordered and name projected tiers of the hero that owns them. A typo such as
 // 501910-501514 (501514 is Swift's four-star row, not Carlie's, and the range
 // is reversed) or a range that leaks a five-star donor row fails here in
 // every language.
 const projected=new Set([...normals,...tactics])
 for(const lang of ['zh','en','de']){
  const html=progressEngineHtml(lang)
  const title={zh:'低星技能表估算（条件规则）',en:'Guarded low-star table estimates',de:'Bedingte Schätzungen niedriger Sternstufen'}[lang]
  const start=html.indexOf(title);assert.ok(start>=0,lang+' guarded row title')
  const end=html.indexOf('</p>',start);assert.ok(end>start,lang+' guarded row body')
  const ranges=[...html.slice(start,end).matchAll(/(\d{6})[–-](\d{6})/g)].map(m=>[Number(m[1]),Number(m[2])])
  assert.ok(ranges.length>0,lang+' guarded row prints ID ranges')
  for(const [from,to] of ranges){
   assert.ok(from<=to,lang+': range order '+from+'-'+to)
   for(let id=from;id<=to;id++){
    assert.ok(rowOf(Math.floor(id/100)+45000,id),lang+': '+id+' is a source row')
    assert.ok(projected.has(id),lang+': '+id+' in printed range '+from+'-'+to+' is a projected tier')
   }
  }
  for(const wrong of ['501910–501514','501910-501514','501910–501915','501910-501915'])
   assert.equal(html.includes(wrong),false,lang+': wrong Carlie Inferno Blaze range '+wrong)
  assert.equal(html.includes('501910–501914'),true,lang+': Carlie Inferno Blaze range 501910–501914')
 }
})
