import test from 'node:test'
import assert from 'node:assert/strict'
import {gorillaOpening as bytesOf, s, m, troop, countRow} from '../scripts/fixtures/gorilla-opening.mjs'
import {read,gorillaEntryOf,hasNoncombinedOpening} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {builtinModel4} from '../src/sim4.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {browserGorillaEntryReport,gorillaEntryNotes,isGorillaEntry} from '../src/sim41-gorilla-entry.js'
const model={...builtinModel4,cap:1,seed:945}, fields={troops:true,trace:true,taken:true,support:true}
function setup(opts={}){
  const bytes=bytesOf(opts),plain=read(bytes),source=read(bytes,{deploymentWire:true}),p=[0,1].map(j=>toPlayer(plain,j))
  return {bytes,plain,source,p}
}
function run(p,version,reports,runs=8,extra={}){
  return simulate4WithEngine(...p,model,runs,{...fields,engineVersion:version,gorillaEntryReports:reports,...extra})
}
test('both original and simulator sides: only Alpha substitutes a reconciled #24 count at the cap',async()=>{
  for(const owner of [0,1])for(const flip of [false,true]){
    const x=setup({owner}),player=x.p[owner],pair=flip?[...x.p].reverse():x.p,j=flip?1-owner:owner
    const before=structuredClone(x.p),proof=[null,null]
    proof[j]=browserGorillaEntryReport(player,x.plain,x.bytes)
    assert.ok(proof[j]);assert.equal(hasNoncombinedOpening(proof[j]),false) // isolated from hero rules
    assert.equal(gorillaEntryOf(player,proof[j]),50);assert.equal(player.gorilla.soldiers,350)
    const stock=run(pair,'v4.1'),out=run(pair,'v4.1',proof)
    assert.equal(stock.troopsStart[j],850);assert.equal(out.troopsStart[j],550);assert.equal(out.troopsStart[1-j],600)
    assert.deepEqual(out.troops,out.troopsStart);assert.deepEqual(stock.troops,stock.troopsStart)
    assert.equal(stock.wins[j],8);assert.equal(out.wins[1-j],8);assert.equal(out.wins[j],0)
    assert.deepEqual(stock.damage,out.damage);assert.deepEqual(stock.taken,out.taken);assert.deepEqual(stock.trace,out.trace)
    assert.deepEqual(run(pair,'v4',proof),run(pair,'v4'));assert.deepEqual(x.p,before)
    const ex=out.engineExperiment.applied.filter(isGorillaEntry);assert.deepEqual(ex,[{kind:'gorilla-deployed-opening',side:j,capacity:350,entry:50}])
    for(const lang of ['en','zh','de'])assert.match(gorillaEntryNotes(ex,lang)[0],/50.*350/)
    const asyncOut=await simulate4AsyncWithEngine(...pair,model,8,{...fields,engineVersion:'v4.1',gorillaEntryReports:proof})
    assert.deepEqual(asyncOut,out)
  }
})
test('proof requires real original bytes and the selected unmodified side; no fetch or persistence',()=>{
  const {p,bytes,plain,source}=setup(),[a,b]=p
  assert.equal(browserGorillaEntryReport(a,source),source)
  for(const r of [null,plain,structuredClone(source),read(bytes,{openingWire:true})])assert.equal(gorillaEntryOf(a,r),null)
  assert.equal(browserGorillaEntryReport(a,plain),null)
  assert.equal(browserGorillaEntryReport(b,plain,bytes),null)
  assert.equal(browserGorillaEntryReport(a,plain,Uint8Array.of(0)),null)
  for(const edit of [v=>v.heroes.reverse(),v=>v.heroes[2].hp++,v=>v.heroes[1].gear.push({equipId:1}),
    v=>v.heroes[0].soldiers--,v=>v.heroes[1].skills=[{skillId:1}],v=>v.name+='x',v=>v.gorilla.soldiers--,
    v=>v.gorilla.hp--,v=>v.gorilla.id++,v=>v.soldiers--,v=>v.side=1,v=>v.reportId='2234567890123456789',
    v=>v.gorilla.unitType=2,v=>v.gorilla.summonId=12,v=>v.gorilla.unitIndex=14,v=>v.heroes[0].unitIndex=2,v=>v.heroes[3].summonId=9]){
    const edited=structuredClone(a);edit(edited)
    assert.equal(gorillaEntryOf(edited,source),null)
    assert.deepEqual(run([edited,b],'v4.1',[source,null]),run([edited,b],'v4.1'))
  }
  assert.deepEqual(run(p,'v4.1',[null,source]),run(p,'v4.1'))
  const savedAgain=JSON.parse(JSON.stringify(a));assert.deepEqual(savedAgain.gorilla.soldiers,350)
  assert.equal(gorillaEntryOf(savedAgain,source),50)
  // Matching bytes still authorize exact saved contents, never saved contents alone.
  const drift=setup();drift.source.units.find(u=>u.index===13).soldierBeforeStart[0].total=49
  assert.equal(gorillaEntryOf(drift.p[0],drift.source),null)
})
test('all six openings, same-type list and side #14 must be explicitly proved; no residual filling',()=>{
  const f=(slot,k,value)=>(j,n,r)=>j===0&&n===slot?{...r,[k]:value}:r
  const z=(k,v)=>(j,r)=>j===0?{...r,[k]:v}:r
  const bad=[
    {unitFields:f(6,'counts',null)},{unitFields:f(3,'counts',null)},
    {unitFields:f(6,'counts',m(24,s(1,3015),m(2,countRow(3014,50))))},
    {unitFields:f(6,'counts',m(24,m(2,countRow(3014,50))))},
    {unitFields:f(6,'counts',m(24,s(1,3014),s(1,3014),m(2,countRow(3014,50))))},
    {unitFields:f(6,'counts',m(24,s(1,3014),m(2,countRow(3014,50),s(6,50))))},
    {unitFields:f(6,'counts',m(24,s(1,3014),m(2,s(1,3014))))},
    {unitFields:f(6,'counts',[troop(3014,20),troop(3014,30)])},
    {unitFields:f(6,'counts',m(24,s(1,3014),m(2,s(1,3014),s(6,-1))))},
    {unitFields:f(6,'counts',m(24,s(1,3014),m(2,s(1,3014),s(6,4294967346n))))},
    {unitFields:f(6,'counts',m(24,s(1,3014),m(2,s(1,3014),m(6,Buffer.of(50)))))},
    {unitFields:f(6,'counts',m(24,s(1,3014),m(2,s(1,3014),Buffer.from([48,178,0]))))},
    {unitFields:f(6,'counts',m(24,s(1,3014),m(2,s(1,3014),Buffer.from([176,0,50]))))},
    {unitFields:f(6,'counts',m(24,s(1,3014),m(2,s(1,3014),s(6,50)),m(2,countRow(3014,50))))},
    {unitFields:f(6,'capacity',[s(13,350),s(13,350)])},{unitFields:f(3,'capacity',s(13,99))},
    {unitFields:f(6,'capacity',null)},{unitFields:f(6,'capacity',s(13,49))},
    {unitFields:f(4,'id',s(1,50006))},{unitFields:f(3,'summon',s(20,2))},
    {unitFields:f(6,'summon',[s(20,0),s(20,0)])},
    {sideFields:z('entry',null)},{sideFields:z('entry',s(14,551))},{sideFields:z('entry',[s(14,550),s(14,550)])},
    {sideFields:z('cap',s(13,549))},{sideFields:z('types',m(12,countRow(3015,550)))},
    {sideFields:z('types',[m(12,countRow(3014,500)),m(12,countRow(3014,50))])},
    {sideFields:z('types',m(12,s(1,3014),s(6,550),s(6,550)))},
    {header:[s(23,1)]},{header:[s(23,0),s(23,0)]},{header:[s(2,8)]},
    {header:[s(20,24)]},{sideFields:z('monster',s(28,999))},
    {extraUnits:[m(8,s(3,13),s(16,4),s(1,1000000))]}
  ]
  for(const [i,opt] of bad.entries()){
    const x=setup(opt)
    assert.equal(gorillaEntryOf(x.p[0],x.source),null,'case '+i)
    assert.deepEqual(run(x.p,'v4.1',[x.source,null]),run(x.p,'v4.1'), 'case '+i)
  }
})
test('explicit zero, absent optional side rows and multiple soldier types; no projected survivors',()=>{
  for(const opt of [{actual:0},{actual:0,regular:0},{optionalRows:false},
    {unitFields:(j,slot,f)=>!j&&slot===6?{...f,counts:[troop(3014,25),troop(3015,25)]}:f,
     sideFields:(j,f)=>!j?{...f,types:[m(12,countRow(3014,525)),m(12,countRow(3015,25))]}:f}]){
    const x=setup(opt),entry=opt.actual??50,reported=x.p[0].soldiers
    assert.equal(gorillaEntryOf(x.p[0],x.source),entry)
    const r=run(x.p,'v4.1',[x.source,null])
    assert.equal(r.troopsStart[0],reported)
    assert.equal(r.troops[0],reported)
    assert.equal(r.survivors,undefined);assert.equal(r.unavailable,undefined)
    // All-zero eligibility keeps the prior living-actor fallback; two living sides reach cap.
    if(reported===0)assert.equal(r.seconds,1)
  }
  for(const q of [{addG:false},{cap:50}]){
    const x=setup(q);assert.equal(gorillaEntryOf(x.p[0],x.source),null)
    assert.deepEqual(run(x.p,'v4.1',[x.source,null]),run(x.p,'v4.1'))
  }
})
const floatField=(k,value)=>{const b=Buffer.alloc(5);b[0]=k*8+5;b.writeFloatLE(value,1);return b}
const exactDrone=(j=0,more={})=>m(8,...Object.values({id:s(1,1000),lv:s(2,100),idx:s(3,11+j),type:s(16,2),
  carry:m(5,s(1,700105),s(2,34),s(3,1)),atk:m(6,s(1,50082),floatField(2,70000)), ...more}))
test('only the unchanged original deployed support lineup certifies a side; real selected-engine contrast',()=>{
  const absent=setup(), injected=structuredClone(absent.p)
  injected[0].droneUnit={id:1000,level:100,attack:70000,skills:[{slot:1,skillId:700105,skillLv:34}]}
  assert.equal(gorillaEntryOf(injected[0],absent.source),null)
  assert.equal(browserGorillaEntryReport(injected[0],absent.plain,absent.bytes),null)
  const rejected=run(injected,'v4.1',[absent.source,null]),stock=run(injected,'v4.1')
  assert.deepEqual(rejected,stock);assert.equal(rejected.troopsStart[0],850);assert.equal(rejected.wins[0],8)
  for(const rows of [null,troop(3014,0)])for(const owner of [0,1]){
    const x=setup({owner,extraUnits:[exactDrone(owner,{counts:rows})]}), good=x.p[owner], opponent=x.p[1-owner]
    assert.equal(good.droneUnit.attack,70000);assert.equal(good.droneUnit.skills[0].skillId,700105)
    assert.equal(gorillaEntryOf(good,x.source),50);assert.ok(browserGorillaEntryReport(good,x.plain,x.bytes))
    const out=run([good,opponent],'v4.1',[x.source,null]);assert.equal(out.troopsStart[0],550)
    assert.equal(out.wins[1],8)
    for(const edit of [u=>delete u.droneUnit, u=>u.droneUnit.id++,u=>u.droneUnit.level--,
      u=>u.droneUnit.skills[0].skillLv--,u=>u.droneUnit.skills[0].skillId++,u=>u.droneUnit.attack++,
      u=>u.droneUnit.skills[0].slot++,u=>u.droneUnit.effects=[{effectId:50151,value:.4}],
      u=>u.droneUnit.gear=[{equipId:51001,equipLv:40}],u=>u.gorilla.gear=[{equipId:51001,equipLv:40}],
      u=>u.heroes[0].awakenLv=1]){
      const e=structuredClone(good);edit(e)
      assert.equal(browserGorillaEntryReport(e,x.plain,x.bytes),null)
      assert.equal(gorillaEntryOf(e,x.source),null)
      assert.deepEqual(run([e,opponent],'v4.1',[x.source,null]),run([e,opponent],'v4.1'))
    }
    const display=structuredClone(good);display.heroes[0].name='display-only';assert.equal(gorillaEntryOf(display,x.source),50)
  }
  for(const edit of [r=>r.units.find(u=>u.index===11).skills[0].skillLv++,
     r=>r.units.find(u=>u.index===11).effects[0].value++,r=>r.units.find(u=>u.index===11).unitType=4,
     r=>r.units.find(u=>u.index===11).gear=[{equipId:51001}],
     r=>r.units.find(u=>u.index===11).soldierBeforeStart=[{soldierId:3014,total:15}],
     r=>r.units.splice(r.units.findIndex(u=>u.index===11),1),
     r=>r.units.push({...r.units[0],index:19}),r=>r.units.push({...r.units[0],index:11})]){
    const x=setup({extraUnits:[exactDrone()]});edit(x.source);edit(x.plain)
    assert.equal(gorillaEntryOf(x.p[0],x.source),null);assert.equal(browserGorillaEntryReport(x.p[0],x.plain,x.bytes),null)
  }
})
test('unassigned/ambiguous positive deployments do not vanish from the side total',()=>{
  for(const extra of [exactDrone(0,{counts:troop(3014,15)}),exactDrone(0,{type:s(16,4),counts:troop(3014,15)}),
    exactDrone(0,{counts:s(24,0)}),exactDrone(0,{counts:m(24,s(1,3015),m(2,countRow(3014,0)))}),
    exactDrone(0,{counts:[troop(3014,0),troop(3014,0)]}),exactDrone(0,{idx:s(3,15),counts:troop(3014,15)}),
    exactDrone(0,{idx:s(3,15),counts:s(24,0)}),[exactDrone(),exactDrone()],
    exactDrone(0,{atk:m(6,s(1,50082),s(2,70000))}),exactDrone(0,{carry:m(5,s(1,700105),s(2,34),s(2,35),s(3,1))}),
    exactDrone(0,{lv:[s(2,100),s(2,100)]}),exactDrone(0,{type:[s(16,4),s(16,2)]}),
    exactDrone(0,{atk:[m(6,s(1,50082),floatField(2,70000)),m(6,s(1,50082),floatField(2,69000))]})]){
    const x=setup({extraUnits:[extra]})
    assert.equal(gorillaEntryOf(x.p[0],x.source),null)
    assert.deepEqual(run(x.p,'v4.1',[x.source,null]),run(x.p,'v4.1'))
  }
  const other=setup({extraUnits:[exactDrone(1,{counts:troop(3014,15)})]})
  assert.equal(gorillaEntryOf(other.p[0],other.source),50) // positive count belongs only to the other side
})
test('the deployment path pins the published drone caliber, so a projection default cannot move a captured key',()=>{
  const apart=exactDrone(0,{fin:m(6,s(1,50099),floatField(2,90000))})
  const x=setup({extraUnits:[apart]})
  const off=x.p[0], armed=toPlayer(x.plain,0,{droneFinalAttack:true})
  assert.equal(off.droneUnit.attack,70000)
  assert.equal(armed.droneUnit.attack,90000,'the authored row carries 50082 and 50099 apart')
  // Both the record's key and the recomputed source key come from the base caliber, so the side the
  // report projects still certifies.
  assert.equal(gorillaEntryOf(off,x.source),50)
  assert.ok(browserGorillaEntryReport(off,x.plain,x.bytes))
  // Only an armed player breaks pairing, and it breaks it closed: no entry, no certified run.
  assert.equal(gorillaEntryOf(armed,x.source),null)
  assert.deepEqual(run([armed,x.p[1]],'v4.1',[x.source,null]),run([armed,x.p[1]],'v4.1'))
})
