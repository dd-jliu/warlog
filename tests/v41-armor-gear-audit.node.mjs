import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { equipment } from '../src/dict/equipment.js'
import { effects } from '../src/dict/effects.js'
import { schema } from '../src/schema.js'
import { gearRank, swapGear } from '../src/gear.js'
import { parsePlayers, toPlayer, restoreSimulationInputs } from '../src/players.js'
import { gearOf, baseLogScale, damageTypeOf } from '../src/scalemodel.js'
import { CRIT_CHANCE_CUT, critChanceCut, critDamageShare } from '../src/critmodel.js'
import { lineUp4, builtinModel4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'

const source=readFileSync(new URL('../docs/v41-gear-audit/armor.json',import.meta.url))
const matrix=JSON.parse(source)
const decode=(xs,k)=>Object.fromEntries(xs.map(x=>[x[k],x.attributeId]))
const aPending=[]
const a={gameRevision:matrix.gameRevision,attributes:{},items:matrix.rows.map(r=>{
 for(const x of [...r.levelMilestones,...r.promotionMilestones])aPending.push(x)
 return {...r,equipId:r.id,armyTypeCode:r.armyType,
  highestConfiguredLevel:r.upgradeCap[0]?.highestLevel??null,
  promotionTarget:r.replacement.length?{code:r.replacement[0],equipId:r.replacement[1]}:null,
  baseByTableIndex:decode(r.base,'tableIndex'),levelMilestones:decode(r.levelMilestones,'level'),
  promotionBaseByCode:decode(r.promotionBase,'code'),promotionMilestones:decode(r.promotionMilestones,'code')}
})}
for(const x of aPending) a.attributes[x.attributeId]=x.effects
const byId=new Map(a.items.map(x=>[x.equipId,x]))
const red=[510200,520200,530200], gold=[410200,411200,420200,421200,430200,431200]
const purple=[310200,311200,320200,321200,330200,331200]
const ordered=n=>Array.from({length:n},(_,i)=>i+1)
const numKeys=o=>Object.keys(o).map(Number)
const sha=x=>createHash('sha256').update(x).digest('hex')
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-10,`${x} vs ${y}`)
const contribution=(p,row)=>a.attributes[p[row]]
const authored=(p,n)=>numKeys(p).filter(k=>k<=n).map(k=>p[k]) // Source keys, not a stacking rule.

test('all 21 exact armor IDs and table level ranges join without guessing a slot or upgrading the source',()=>{
 assert.equal(sha(source),'10724ddfcc397c25e29642cd6f4cf5667b074b046b3473e0c6c6de371bc919e1')
 assert.equal(a.gameRevision,'1.0.328')
 assert.deepEqual([...byId.keys()],[110200,120200,130200,210200,220200,230200,...purple,...gold,...red])
 assert.deepEqual([...byId.keys()].sort(),Object.entries(equipment).filter(([,v])=>v.slot===2).map(([k])=>+k).sort())
 const caps={2:null,3:15,4:30,5:40,6:40}
 for(const item of a.items){
  const k=item.equipId
  assert.equal(equipment[k].slot,2)
  assert.equal(equipment[k].quality,item.quality)
  assert.equal(item.highestConfiguredLevel,caps[item.quality])
  assert.deepEqual(numKeys(item.baseByTableIndex),ordered((caps[item.quality]??0)+1))
  assert.deepEqual(numKeys(item.promotionBaseByCode),item.quality>=5?ordered(25):[])
  assert.ok(item.base.every(x=>Number.isSafeInteger(x.attributeId)&&!Object.hasOwn(x,'effects')))
  assert.ok(item.promotionBase.every(x=>Number.isSafeInteger(x.attributeId)&&!Object.hasOwn(x,'effects')))
  for(const field of ['levelMilestones','promotionMilestones'])for(const ref of Object.values(item[field]))assert.ok(a.attributes[ref],k+':'+ref)
 }
 assert.equal(byId.get(510100),undefined)
 assert.deepEqual(matrix.globalPromotionInputs,[0,...ordered(25)])
 assert.equal(matrix.promotionCostAnchors[25],26)
})

test('all red armors have four separate physical level milestones and two separate promotion milestones',()=>{
 for(const id of red){
  const row=byId.get(id)
  assert.deepEqual(row.levelMilestones,{10:20002,20:20002,30:20002,40:20002})
  for(const [i,n] of [10,20,30,40].entries()){
   assert.equal(authored(row.levelMilestones,n-1).length,i)
   assert.equal(authored(row.levelMilestones,n).length,i+1)
   assert.deepEqual(contribution(row.levelMilestones,n),{76058:.1})
  }
  assert.deepEqual(row.promotionMilestones,{5:20008,10:20011,15:20008,20:20011,25:20017})
  assert.deepEqual(contribution(row.promotionMilestones,10),{76058:.2})
  assert.deepEqual(contribution(row.promotionMilestones,20),{76058:.2})
  for(const [n,before,after] of [[5,0,1],[10,1,2],[15,2,3],[20,3,4],[25,4,5]]){
   assert.equal(authored(row.promotionMilestones,n-1).length,before)
   assert.equal(authored(row.promotionMilestones,n).length,after)
  }
  assert.ok(!authored(row.promotionMilestones,24).includes(20017))
  assert.deepEqual(contribution(row.promotionMilestones,25),{50153:.15})
 }
 assert.equal(effects[76058].name,'Physical Damage Resistance')
 assert.equal(effects[76059].name,'Energy Damage Resistance')
 assert.match(effects[50153].name,/chances/i)
 assert.match(effects[50154].name,/damage/i)
})

test('gold and purple scope, exact tier conversion, and monsters-only negative are distinct',()=>{
 for(const id of gold){
  const row=byId.get(id)
  assert.deepEqual(row.levelMilestones,{10:20004,20:20002,30:20004,40:20002})
  assert.deepEqual(contribution(row.levelMilestones,10),{50005:21000})
  assert.deepEqual(contribution(row.levelMilestones,30),{50005:21000})
  assert.deepEqual(row.promotionMilestones,byId.get(red[0]).promotionMilestones)
  assert.deepEqual(row.promotionTarget,[410200,420200,430200].includes(id)?{code:25,equipId:510200}:null)
 }
 for(const id of purple){
  const row=byId.get(id)
  assert.deepEqual(row.levelMilestones,{10:10002,20:10002,30:10002})
  assert.deepEqual(contribution(row.levelMilestones,10),{76053:.02})
  assert.deepEqual(row.promotionMilestones,row.armyTypeCode?{10:10002}:{})
 }
 assert.match(effects[76053].name,/monsters/i)
 assert.deepEqual(gearRank(24),{stars:4,tier:4})
 assert.deepEqual(gearRank(25),{stars:5,tier:0})
})

const effectList=x=>Object.entries(x).map(([effectId,value])=>({effectId:+effectId,value}))
const armor=(id,equipLv,promote)=>({equipId:id,equipLv,promote})
const hero=(id,{gear=[],attributes={},skill=0,hp=3e6}={})=>({id,hp,gear,soldiers:100,
 effects:effectList({50015:12000,50017:1000,50011:0,50012:2,...attributes}),
 skills:skill?[{skillId:skill,skillLv:30,slot:1}]:[]})
const gearRed=armor(510200,40,25), gearBlue=armor(210200,15,0)
const side=(heroes,name='Synthetic',i=0)=>({heroes,power:1e6,name,reportId:'1234567890123456776',side:i})
const compile=h=>lineUp4([h])[0]
const primary=u=>({hp:u.hp,attack:u.attack,def:u.def,res:u.res,critTaken:u.critTaken})
const engines=['v4','v4.1']
const model={...builtinModel4,buffs:0,shields:0,drone:0,counter:0,spread:0,cap:1.35}
const run=(engine,attacker,targets,m={})=>simulate4WithEngine(side([attacker]),side(targets),{...model,...m},1,
 {engineVersion:engine,trace:true,taken:true})
const first=r=>r.trace.find(x=>x.side===0)?.hits[0]
const physical=()=>hero(50015,{skill:501545}), energy=()=>hero(50016,{skill:501645})

test('wire equipment is not an effect, and a synthetic parser/saved round trip does not materialize item rows',()=>{
 assert.deepEqual(Object.values(schema['.protobuf.HeroEquipInfoProto']).map(x=>x[0]),['equipId','equipLv','promote'])
 const raw=schema['.protobuf.LwBattleUnit']
 for(const [tag,k] of [[6,'effects'],[7,'maxHp'],[9,'hpBeforeStart'],[11,'equipInfos']])assert.equal(raw[tag][0],k)
 const heroes=[hero(50006,{gear:[gearRed],attributes:{50017:3100,76058:.4,50153:.15}}),
  ...[50007,50008,50013,50014].map(id=>hero(id))]
 const original=side(heroes)
 const report={id:original.reportId,sides:[original]}
 const saved=parsePlayers(JSON.stringify({players:[toPlayer(report,0)]}))[0]
 const restored=restoreSimulationInputs(saved,report)
 assert.deepEqual(restored.heroes[0].gear,[gearRed])
 assert.deepEqual(restored.heroes[0].effects,heroes[0].effects)
 assert.equal(compile(restored.heroes[0]).res[76058],.4)
 assert.equal(compile(restored.heroes[0]).critTaken.get(50153),.15)
 const missing=parsePlayers(JSON.stringify({players:[{...saved,heroes:[{...saved.heroes[0],gear:[{equipId:510200}]} , ...saved.heroes.slice(1)]}]}))[0]
 assert.deepEqual(missing.heroes[0].gear,[{equipId:510200}])
 assert.equal(compile(hero(50006,{gear:[gearRed]})).critTaken.has(50153),false)
 assert.equal(compile(hero(50006,{gear:[gearRed]})).res[76058],0) // Current fallback, not proof of zero on a wearer.
})

test('both engines consume aggregate physical resistance via the fit, not a second or generic armor effect',()=>{
 const target=hero(50006,{gear:[gearRed],attributes:{76058:.4}})
 const baseline=hero(50006,{gear:[gearRed]})
 const p=compile(target), b=compile(baseline)
 assert.equal(damageTypeOf(50015),0)
 assert.equal(damageTypeOf(50016),1)
 const delta=type=>baseLogScale(p,type,1e6,1e6)-baseLogScale(b,type,1e6,1e6)
 const ratio=Math.exp(delta(0))
 assert.ok(ratio>.96 && ratio<.98)
 assert.equal(delta(1),0)
 assert.ok(delta(null)<0 && delta(null)>delta(0)) // Existing unknown-type fallback; not armor semantics.
 for(const e of engines){
  const a=first(run(e,physical(),[target])), b=first(run(e,physical(),[baseline]))
  assert.ok(a.damage>0 && b.damage>0)
  near(a.damage/b.damage,ratio)
  assert.equal(first(run(e,energy(),[target])).damage,first(run(e,energy(),[baseline])).damage)
  assert.deepEqual(first(run(e,physical(),[target],{scale:0})),first(run(e,physical(),[baseline],{scale:0})))
 }
})

const successive=(seed,n)=>{
 let s=seed
 for(let j=0;j<n;j++)s=(Math.imul(1664525,s)+1013904223)>>>0
 return s/4294967296
}

test('the actual fixed-draw crit cut is a bearer point cut, and separate from crit damage',()=>{
 const base=hero(50006,{gear:[gearRed]})
 const armorCrit=hero(50006,{gear:[gearRed],attributes:{50153:.15}})
 const critDmgOnly=hero(50006,{gear:[gearRed],attributes:{50154:.4}})
 const map=compile(armorCrit).critTaken, cut=CRIT_CHANCE_CUT*.15
 near(critChanceCut(map),.16995)
 assert.equal(critDamageShare(map),1)
 assert.equal(critChanceCut(compile(critDmgOnly).critTaken),0)
 // Exactly one active cast and a weighted locked singleton: arbitration, target, crit, spread.
 assert.equal(compile(physical()).skills[0].rule,null)
 let seed, draw
 for(let k=1;k<5000;k++){
  const r=successive(k,3)
  if(r>.08&&r<.2&&(r+cut)-cut===r){seed=k;draw=r;break}
 }
 assert.ok(seed)
 const caster=rate=>hero(50015,{skill:501545,attributes:{50011:rate}})
 for(const e of engines){
  const m={seed,scale:0}, threshold=draw+cut
  for(const [delta,want] of [[-1e-8,false],[0,false],[1e-8,true]]){
   const h=first(run(e,caster(threshold+delta),[armorCrit],m))
   assert.equal(h.crit,want)
  }
  const clean=first(run(e,caster(threshold+1e-8),[base],m))
  const armor=first(run(e,caster(threshold+1e-8),[armorCrit],m))
  const criticalTaken=first(run(e,caster(threshold+1e-8),[critDmgOnly],m))
  assert.equal(clean.crit,true)
  assert.deepEqual(clean,armor)
  assert.equal(criticalTaken.crit,true)
  near(criticalTaken.damage/clean.damage,critDamageShare(compile(critDmgOnly).critTaken))
  assert.equal(first(run(e,caster(.05),[armorCrit],m)).crit,false)
 }
})

test('gear swaps only change metadata or fitted gear terms; wearer final stats cannot be transferred',()=>{
 const own=hero(50006,{gear:[gearRed],attributes:{50017:3000,76058:.4,50153:.15},hp:4e6})
 const other=hero(50007,{gear:[gearBlue],attributes:{50017:1000,76058:0},hp:2e6})
 const unchanged=structuredClone([own,other]), edited=structuredClone(unchanged)
 const orig=lineUp4(unchanged)
 assert.equal(swapGear(edited,{k:0,m:0},{k:0,m:0}),'same')
 assert.deepEqual(edited,unchanged)
 const twins=structuredClone([own,{...other,gear:[gearRed]}])
 const identical=structuredClone(twins)
 assert.equal(swapGear(twins,{k:0,m:0},{k:1,m:0}),'swapped')
 assert.deepEqual(twins,identical)
 assert.equal(swapGear(edited,{k:0,m:0},{k:1,m:0}),'swapped')
 const after=lineUp4(edited)
 assert.deepEqual(orig.map(primary),after.map(primary))
 assert.notDeepEqual(orig.map(u=>u.gearLevel),after.map(u=>u.gearLevel))
 for(const e of engines)assert.deepEqual(run(e,physical(),edited,{scale:0}),run(e,physical(),unchanged,{scale:0}))
 assert.equal(swapGear(edited,{k:0,m:0},{k:1,m:0}),'swapped')
 assert.deepEqual(edited,unchanged)
 const mixed=[...edited,hero(50008,{gear:[armor(510100,40,25)]})]
 assert.equal(swapGear(mixed,{k:0,m:0},{k:2,m:0}),'type')
 assert.deepEqual(lineUp4(unchanged.slice().reverse()).map(primary),orig.slice().reverse().map(primary))
})

test('the current fitted tier feature recognizes a prefix, not every quality-6 armor',()=>{
 for(const id of red)assert.equal(equipment[id].quality,6)
 assert.deepEqual(red.map(equipId=>gearOf({gear:[armor(equipId,40,25)]}).tier),[1,0,0])
})
