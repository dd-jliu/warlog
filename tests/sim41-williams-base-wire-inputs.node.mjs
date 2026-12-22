import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {builtinModel4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {scalar,float,carry,speed} from '../scripts/fixtures/gold17-support-opening.mjs'

const ids=[50006,50009,50022,50021,50008,50010,50016,50017,50014,50012]
const m=(n,b)=>[...scalar(1,n*8+2).slice(1),...scalar(1,b.length).slice(1),...b]
const f32=Math.fround(.1),near=f32+Number.EPSILON
const model={...builtinModel4,cap:21,seed:27,buffs:1,shields:1,scale:0,spread:0,counter:0}
// Every packet is constructed here, with no report files or fetched originals.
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
function refuses(side,opts) {
  const q=battle(side,opts)
  assert.deepEqual(q.cast,[]);assert.deepEqual(q.v4(),[]);assert.deepEqual(q.res,q.stock())
}
test('report-only two-star Iron Will cannot borrow rank, EW, summon or speed from coherently edited projections',()=>{
  for(const side of [0,1]) {
    for(const n of [6,10,15,16])refuses(side,{rank:scalar(10,n),edit:setRank(11)})
    refuses(side,{weapon:scalar(18,30),edit:setField('weapon',0)})
    refuses(side,{summon:scalar(20,911),edit:setField('summonId',0)})
    for(const [raw,normalized] of [[.5,f32],[.1,0],[0,f32],[.1,near],[.1,.1],[-0,0],[0,-0]])
      refuses(side,{fx:speed(float(2,raw),75750),edit:setSpeed(normalized)})
    for(let i=0;i<3;i++)refuses(side,{edit:({records})=>{records[i].summonId=12}})
  }
})
test('raw missing, duplicate, malformed and ambiguous stage/rate decline even if normalized to an allowed value',()=>{
  for(const side of [0,1]){
    for(const [key,field,normal,edit] of [['rank',10,11,setRank(11)],['weapon',18,0,setField('weapon',0)],
      ['summon',20,0,setField('summonId',0)],['awake',25,0,setField('awakenLv',0)]]){
      const samples=[scalar(field,2**32+normal),float(field,normal),[...scalar(field,normal),...scalar(field,normal)]]
      if(key!=='summon')samples.push([])
      for(const row of samples)refuses(side,{[key]:row,edit})
    }
    const row=(payload,id=75750)=>speed(payload,id)
    for(const fx of [[],row([],75750),row(float(2,.1),75650),row(scalar(2,0)),
      row(float(2,NaN)),row(float(2,-0)),row(float(2,.1001)),
      row([...float(2,0),...float(2,0)]),[...row(float(2,0)),...row(float(2,.1))],
      [ ...row(float(2,0)), ...m(6,[...float(1,75750),...float(2,0)]) ]])
      refuses(side,{fx,edit:setSpeed(0)})
  }
})
test('legal addressed original keeps its exact clock after reordering or gear changes, not a ten-regular-only rule',()=>{
  for(const side of [0,1])for(const rank of [11,15])for(const summon of [[],scalar(20,0)])
    for(const [v,t] of [[0,10000],[f32,9090]]) {
      const q=battle(side,{rank:scalar(10,rank),summon,fx:speed(float(2,v),75750),gorilla:true,
        edit:({actor,p})=>{actor.gear=[{equipId:51001,equipLv:40,promote:0}];[p.heroes[0],p.heroes[2]]=[p.heroes[2],p.heroes[0]]}})
      assert.deepEqual(q.cast,[t,t*2]);assert.deepEqual(q.v4(),[])
      const row=q.res.engineExperiment.applied.find(s=>s.skillId===500712)
      assert.equal(row.slot,1); assert.equal(row.defenseBps,2550); assert.equal(row.windowMs,8000)
    }
})
test('all displayed awakening/EW facts must agree; omission is allowed only on optional awakening projections',()=>{
  for(const side of [0,1]){
    for(const key of ['awakenLv','weapon'])for(let i=0;i<3;i++){
      for(const value of [1,'0',null,undefined,-0])refuses(side,{edit:({records})=>{records[i][key]=value}})
      refuses(side,{edit:({records})=>{
        const h=records[i];delete h[key];Object.setPrototypeOf(h,{[key]:0})
      }})
      if(key==='weapon'||i===2)refuses(side,{edit:({records})=>{delete records[i][key]}})
    }
    const explicit=battle(side,{edit:({actor,origin})=>{actor.awakenLv=origin.awakenLv=0}})
    assert.deepEqual(explicit.cast,[9090,18180])
    const absent=battle(side,{edit:({actor,origin})=>{delete actor.awakenLv;delete origin.awakenLv}})
    assert.deepEqual(absent.cast,[9090,18180]);assert.deepEqual(absent.v4(),[])
  }
})
