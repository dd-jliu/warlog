// Williams base Iron Will two-star (500712): the 2026-12-29 fixed-formula
// ruling replaced the report-only estimate with a table-only projection. The
// projection reads the selected roster actor alone: its rank, weapon, carry
// and an explicit opening tactic-speed writer decide; the report wire, the
// awakening field and the summon field are never read. Every packet is
// constructed here, with no report files or fetched originals.
import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {builtinModel4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {isWilliamsBaseIronWillFrontLowStarReceipt as isTable} from '../src/sim41-williams-base-iron-will-front-low-star.js'
import {scalar,float,carry,speed} from '../scripts/fixtures/gold17-support-opening.mjs'

const ids=[50006,50009,50022,50021,50008,50010,50016,50017,50014,50012]
const m=(n,b)=>[...scalar(1,n*8+2).slice(1),...scalar(1,b.length).slice(1),...b]
const f32=Math.fround(.1),near=f32+Number.EPSILON
const model={...builtinModel4,cap:21,seed:27,buffs:1,shields:1,scale:0,spread:0,counter:0}
function battle(side,opts={}) {
  const j=5*side+2
  const data=[...scalar(1,1234567890123456789n),...scalar(2,8),...scalar(20,8),
    ...m(6,m(1,[])),...m(6,m(1,[]))]
  for(let i=0;i<10;i++) data.push(...m(8,[...scalar(1,i===j?50007:ids[i]),...scalar(3,i+1),
    ...scalar(16,1),...scalar(7,100000+i),...scalar(9,90000+i),
    ...(i===j?[...scalar(2,31),...carry(500712,1,2),...(opts.rank??scalar(10,11)),
      ...(opts.weapon??scalar(18,0)),...(opts.summon??scalar(20,0)),
      ...(opts.awake??scalar(25,0)),...(opts.fx??speed(float(2,.1),75750))]:[])]))
  if(opts.gorilla)data.push(...m(8,[...scalar(1,1000000),...scalar(3,13+side),
    ...scalar(16,4),...scalar(7,40000),...scalar(9,39000)]))
  const report=read(Uint8Array.from(data),{openingWire:true})
  const ps=report.sides.map((_,k)=>toPlayer(report,k)),p=ps[side]
  const actor=p.heroes[2],origin=report.sides[side].heroes[2],unit=report.units.find(u=>u.index===j+1)
  const records=[actor,origin,unit]
  opts.edit?.({records,actor,origin,unit,p})
  const run=(ver,withOriginal=true)=>simulate4WithEngine(...ps,model,1,{engineVersion:ver,trace:true,
    support:true,openedReports:withOriginal?[report,report]:[]})
  const cast=o=>o.trace.filter(e=>e.heroId===50007&&e.skillId===500712).map(e=>e.t)
  const res=run('v4.1')
  return {res,cast:cast(res),stock:()=>run('v4.1',false),v4:()=>cast(run('v4'))}
}
const setRank=n=>({actor,origin,unit})=>{actor.star=origin.star=unit.rankLv=n}
const setField=(key,n)=>({records})=>{for(const r of records)r[key]=n}
const setSpeed=value=>({records})=>{for(const r of records)r.effects=[{effectId:75750,value}]}
const setActor=(key,value)=>({actor})=>{actor[key]=value}
const rowOf=q=>q.res.engineExperiment.applied.find(isTable)

test('the table-only two-star Iron Will reads the selected actor: rank, weapon and the explicit speed writer decide',()=>{
  for(const side of [0,1]) {
    // Rank window 11..15 on the selected actor.
    for(const rank of [11,12,13,14,15]){
      const q=battle(side,{rank:scalar(10,rank)})
      assert.deepEqual(q.cast,[9090,18180],'rank '+rank);assert.deepEqual(q.v4(),[])
      assert.deepEqual([rowOf(q).slot,rowOf(q).skillId,rowOf(q).defenseBps,rowOf(q).buffDurationMs,rowOf(q).clockMs],[3,500712,2550,8000,9090])
    }
    for(const rank of [6,10,16,21])assert.deepEqual(battle(side,{rank:scalar(10,rank)}).cast,[],'rank '+rank)
    // A wire rank that contradicts the game is irrelevant once the selected roster says 11.
    for(const n of [6,10,15,16])assert.deepEqual(battle(side,{rank:scalar(10,n),edit:setRank(11)}).cast,[9090,18180],'wire rank '+n)
    // Weapon 0..9 only: the base family is replaced from EW10.
    for(const weapon of [0,1,9])assert.deepEqual(battle(side,{weapon:scalar(18,weapon)}).cast,[9090,18180],'weapon '+weapon)
    for(const weapon of [10,30])assert.deepEqual(battle(side,{weapon:scalar(18,weapon)}).cast,[],'weapon '+weapon)
    for(const value of [10,30,1.5,'0',null,undefined]){
      const q=battle(side,{edit:setActor('weapon',value)})
      assert.deepEqual(q.cast,[],'actor weapon '+String(value));assert.deepEqual(q.res,q.stock())
    }
    // The explicit opening writer: absent or zero keeps 10000 ms, exactly +10% gives 9090 ms.
    // near is one double ulp above the float32 image of +10%: it rounds to the
    // same float32 writer value.
    for(const [value,clock] of [[0,10000],[-0,10000],[f32,9090],[.1,9090],[near,9090]]){
      const q=battle(side,{edit:setSpeed(value)})
      assert.deepEqual(q.cast,[clock,clock*2],'speed '+String(value))
      assert.equal(rowOf(q).clockMs,clock)
    }
    for(const value of [.5,.10002,.1001]){
      const q=battle(side,{edit:setSpeed(value)})
      assert.deepEqual(q.cast,[],'speed '+String(value));assert.deepEqual(q.res,q.stock())
    }
    // Summon and awakening fields are not read.
    for(const edit of [setField('summonId',0),setField('awakenLv',0),setField('awakenLv',1),setField('summonId',12)]){
      const q=battle(side,{edit})
      assert.deepEqual(q.cast,[9090,18180]);assert.deepEqual(q.res,q.stock())
    }
    // No opened report is needed: the run without reports is identical.
    const q=battle(side)
    assert.deepEqual(q.res,q.stock())
  }
})
test('the report wire is never read: raw missing, duplicate, malformed and ambiguous fields give the selected-roster result',()=>{
  for(const side of [0,1]){
    for(const [key,field,normal,edit] of [['rank',10,11,setRank(11)],['weapon',18,0,setField('weapon',0)],
      ['summon',20,0,setField('summonId',0)],['awake',25,0,setField('awakenLv',0)]]){
      const samples=[scalar(field,2**32+normal),float(field,normal),[...scalar(field,normal),...scalar(field,normal)]]
      if(key!=='summon')samples.push([])
      for(const row of samples){
        const q=battle(side,{[key]:row,edit})
        assert.deepEqual(q.res,q.stock(),key+' '+JSON.stringify(row))
        assert.deepEqual(q.cast,[9090,18180],key+' '+JSON.stringify(row))
      }
    }
    const row=(payload,id=75750)=>speed(payload,id)
    for(const fx of [[],row([],75750),row(float(2,.1),75650),row(scalar(2,0)),
      row(float(2,NaN)),row(float(2,-0)),row(float(2,.1001)),
      row([...float(2,0),...float(2,0)]),[...row(float(2,0)),...row(float(2,.1))],
      [ ...row(float(2,0)), ...m(6,[...float(1,75750),...float(2,0)]) ]]){
      const q=battle(side,{fx,edit:setSpeed(0)})
      assert.deepEqual(q.res,q.stock(),JSON.stringify(fx))
      assert.deepEqual(q.cast,[10000,20000],JSON.stringify(fx))
    }
  }
})
test('a legal selected actor keeps its exact clock after reordering or gear changes',()=>{
  for(const side of [0,1])for(const rank of [11,15])for(const summon of [[],scalar(20,0)])
    for(const [v,t] of [[0,10000],[f32,9090]]) {
      const q=battle(side,{rank:scalar(10,rank),summon,fx:speed(float(2,v),75750),gorilla:true,
        edit:({actor,p})=>{actor.gear=[{equipId:51001,equipLv:40,promote:0}];[p.heroes[0],p.heroes[2]]=[p.heroes[2],p.heroes[0]]}})
      assert.deepEqual(q.cast,[t,t*2]);assert.deepEqual(q.v4(),[])
      const row=rowOf(q)
      assert.equal(row.slot,1); assert.equal(row.defenseBps,2550); assert.equal(row.buffDurationMs,8000)
      assert.equal(row.clockMs,t)
    }
})
test('the selected actor weapon must be a real 0..9 integer; awakening facts are not read',()=>{
  for(const side of [0,1]){
    for(const value of [1,'0',null,undefined,-0,1.5,10]){
      const q=battle(side,{edit:({records})=>{for(const r of records)r.weapon=value}})
      assert.deepEqual(q.cast,value===1||value===-0?[9090,18180]:[],'weapon '+String(value))
    }
    for(const key of ['awakenLv'])for(let i=0;i<3;i++){
      for(const value of [1,'0',null,undefined,-0]){
        const q=battle(side,{edit:({records})=>{records[i][key]=value}})
        assert.deepEqual(q.cast,[9090,18180],key+' '+String(value))
      }
    }
    const explicit=battle(side,{edit:({actor,origin})=>{actor.awakenLv=origin.awakenLv=0}})
    assert.deepEqual(explicit.cast,[9090,18180])
    const absent=battle(side,{edit:({actor,origin})=>{delete actor.awakenLv;delete origin.awakenLv}})
    assert.deepEqual(absent.cast,[9090,18180]);assert.deepEqual(absent.v4(),[])
  }
})
