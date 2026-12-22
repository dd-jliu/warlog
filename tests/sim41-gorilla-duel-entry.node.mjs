import test from 'node:test'
import assert from 'node:assert/strict'
import {gorillaOpening,s,m,countRow,troop} from '../scripts/fixtures/gorilla-opening.mjs'
import {read,gorillaEntryOf,hasNoncombinedOpening} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {builtinModel4} from '../src/sim4.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {browserGorillaEntryReport,isGorillaEntry} from '../src/sim41-gorilla-entry.js'
import {troopInputDifferences} from '../src/simulator-troop-input.js'
import {originalOpeningWire} from '../src/opening-wire.js'
import {float} from '../scripts/fixtures/gold17-support-opening.mjs'
const model={...builtinModel4,cap:1,seed:945}
function make(mode,owner,opts={}){
  const bin=gorillaOpening({mode,owner,...opts}),plain=read(bin),source=read(bin,{deploymentWire:true})
  const ps=[0,1].map(j=>toPlayer(plain,j))
  return {bin,plain,source,ps}
}
function run(ps,version,reports){
  return simulate4WithEngine(...ps,model,8,{engineVersion:version,gorillaEntryReports:reports,
    troops:true,trace:true,taken:true,support:true})
}
test('type 24 and type 8 independently use the same reported entry inputs, without transferring hero proofs or mode effects',async()=>{
  for(const mode of [8,24])for(const owner of [0,1])for(const flip of [false,true]){
    const x=make(mode,owner),player=x.ps[owner],pair=flip?[...x.ps].reverse():x.ps,j=flip?1-owner:owner
    const saved=JSON.stringify(player),r=browserGorillaEntryReport(player,x.plain,x.bin)
    assert.equal(r.type,mode);assert.equal(r.version,8);assert.equal(hasNoncombinedOpening(r),false)
    assert.equal(originalOpeningWire(r,{reportId:r.id,side:owner,slot:1,heroId:player.heroes[0].id}),null)
    assert.equal(gorillaEntryOf(player,r),50);assert.equal(gorillaEntryOf(JSON.parse(saved),x.plain),null)
    const proofs=[null,null];proofs[j]=r
    const old=run(pair,'v4.1'),actual=run(pair,'v4.1',proofs),v4=run(pair,'v4',proofs)
    assert.equal(old.troopsStart[j],850);assert.equal(actual.troopsStart[j],550);assert.equal(actual.troopsStart[1-j],600)
    assert.equal(old.wins[j],8);assert.equal(actual.wins[1-j],8)
    for(const k of ['damage','taken','damageSupport','takenSupport','trace','seconds'])assert.deepEqual(actual[k],old[k])
    assert.deepEqual(actual.engineExperiment.applied.filter(isGorillaEntry),[{kind:'gorilla-deployed-opening',side:j,capacity:350,entry:50}])
    assert.deepEqual(troopInputDifferences(pair,actual,8),[]);assert.deepEqual(v4,run(pair,'v4'));assert.equal(JSON.stringify(player),saved)
    const asyncRun=await simulate4AsyncWithEngine(...pair,model,8,{engineVersion:'v4.1',gorillaEntryReports:proofs,troops:true,trace:true,taken:true,support:true})
    assert.deepEqual(asyncRun,actual)
  }
})
test('same ID and six matching units do not authorize a different original report type in either direction',()=>{
  for(const owner of [0,1])for(const [a,b] of [[8,24],[24,8]]){
    const x=make(a,owner),y=make(b,owner),p=x.ps[owner]
    assert.equal(JSON.stringify(p),JSON.stringify(y.ps[owner])) // mode is not added to persisted records
    assert.equal(browserGorillaEntryReport(p,x.plain,y.bin),null)
    assert.equal(browserGorillaEntryReport(p,x.source,y.bin),null) // previously typed is not an excuse to ignore contradictory bytes
    assert.equal(gorillaEntryOf(p,x.plain,y.source),null);assert.equal(gorillaEntryOf(p,y.source),null)
    const wrong=[null,null];wrong[owner]=y.source;assert.deepEqual(run(x.ps,'v4.1',wrong),run(x.ps,'v4.1'))
    const saved=JSON.parse(JSON.stringify(p));assert.equal(browserGorillaEntryReport(saved,x.plain,y.bin),null)
    // The browser spreads the selected player while restoring inputs. Retain the source of the selection.
    assert.equal(browserGorillaEntryReport(saved,y.plain,y.bin,p),null)
    x.plain.type=b // mutable selected header cannot borrow the cached type
    assert.equal(browserGorillaEntryReport(saved,x.plain,y.bin),null)
    x.source.type=b;assert.equal(gorillaEntryOf(saved,x.source),null)
    assert.equal(browserGorillaEntryReport(saved,structuredClone(y.plain),y.bin),null)
    // Corrupt the selected ID/version coherently as well: still not the original header.
    y.plain.version=9;assert.equal(browserGorillaEntryReport(saved,y.plain,y.bin),null)
  }
})
test('Duel availability is not a general mode gate: preserve unsupported, ambiguous, edited, no-G and explicit-zero cases',()=>{
  for(const owner of [0,1]){
    for(const mode of [0,7,9,23,25]){const x=make(mode,owner);assert.equal(browserGorillaEntryReport(x.ps[owner],x.plain,x.bin),null)}
    for(const opt of [{header:[s(23,1)]},{header:[s(23,0),s(23,0)]},{header:[s(2,24)]},{header:[s(2,8)]},
      {header:[s(20,8)]},{header:[s(20,24)]},{addG:false},
      {sideFields:(j,f)=>j===owner?{...f,types:m(12,countRow(3015,550))}:f},
      {sideFields:(j,f)=>j===owner?{...f,entry:s(14,549)}:f},
      {unitFields:(j,k,f)=>j===owner&&k===6?{...f,counts:null}:f},
      {extraUnits:[m(8,s(3,15),s(16,4),s(1,1000001),troop(3014,15))]}]){
      const x=make(24,owner,opt),p=x.ps[owner];assert.equal(browserGorillaEntryReport(p,x.plain,x.bin),null)
      const pr=[null,null];pr[owner]=x.source;assert.deepEqual(run(x.ps,'v4.1',pr),run(x.ps,'v4.1'))
    }
    const good=make(24,owner);for(const edit of [u=>u.heroes.reverse(),u=>u.gorilla.hp--,
      u=>u.gorilla.soldiers--,u=>u.soldiers--,u=>u.heroes[0].gear.push({equipId:1})]){
      const p=structuredClone(good.ps[owner]);edit(p);assert.equal(browserGorillaEntryReport(p,good.plain,good.bin),null)
    }
    for(const opts of [{actual:0},{actual:0,regular:0},{actual:50,optionalRows:false}]){
      const x=make(24,owner,opts),p=x.ps[owner],report=browserGorillaEntryReport(p,x.plain,x.bin)
      assert.equal(gorillaEntryOf(p,report),opts.actual)
      const pr=[null,null];pr[owner]=report;assert.equal(run(x.ps,'v4.1',pr).troopsStart[owner],p.soldiers)
    }
  }
})
test('nonzero damage, HP timeline, cast times and mode-specific buff inputs survive the count-only correction',()=>{
  for(const mode of [8,24])for(const owner of [0,1]){
    const x=make(mode,owner,{unitFields:(j,k,f)=>{
      if(!(j===1&&k===4)&&!(j===0&&k===3))return f
      const attack=mode===24?53:31
      return {...f,carry:m(5,s(1,j===1?502005:500705),s(2,30),s(3,1)),
        effects:m(6,s(1,50015),Buffer.from(float(2,attack)))}
    }})
    const proofs=[null,null];proofs[owner]=x.source
    const calc=reports=>simulate4WithEngine(...x.ps,{...model,cap:3},8,{engineVersion:'v4.1',
      gorillaEntryReports:reports,troops:true,trace:true,bucketMs:500,taken:true,support:true})
    const before=calc([]),after=calc(proofs)
    assert.equal(after.troopsStart[owner],550);assert.equal(before.troopsStart[owner],850)
    assert.ok(after.trace.length>=2);assert.ok(after.damage.flat().some(n=>n>0))
    assert.ok(after.series.buckets.some(b=>b.hp.flat().some(h=>h>0&&h<3000)))
    for(const k of ['damage','taken','damageSupport','takenSupport','trace','series','seconds'])assert.deepEqual(before[k],after[k])
  }
})
test('both Duel sides can be proved independently; one malformed Gorilla count does not cancel its opponent',()=>{
  for(const malformed of [false,true]){
    const x=make(24,0,{sideFields:(j,f)=>j===1?{...f,types:m(12,countRow(3014,625)),entry:s(14,625)}:f,
      extraUnits:[m(8,s(1,1000000),s(3,14),s(16,4),s(7,4000),s(9,3000),s(13,350),
        malformed?m(24,s(1,3015),m(2,countRow(3014,25))):troop(3014,25))]})
    const proofs=x.ps.map(p=>browserGorillaEntryReport(p,x.plain,x.bin))
    assert.ok(proofs[0]);assert.equal(Boolean(proofs[1]),!malformed)
    const result=run(x.ps,'v4.1',proofs)
    assert.deepEqual(result.troopsStart,[550,malformed?950:625])
    assert.deepEqual(result.engineExperiment.applied.filter(isGorillaEntry).map(r=>[r.side,r.entry]),
      malformed?[[0,50]]:[[0,50],[1,25]])
    assert.deepEqual(run(x.ps,'v4',proofs),run(x.ps,'v4'))
  }
})
test('a type-24 wrapper cannot claim a single battle via absent or zero combine flag or a replacement cached BIN',()=>{
  const inner=gorillaOpening({id:2234567890123456789n,mode:24,actual:25,regular:50})
  const round=m(22,m(1,inner),s(2,1)),combined=m(21,m(1,m(1,m(1,Buffer.from('other'))),s(14,275)),s(7,1))
  const shapes=[[combined],[round],[combined,round],[m(21)],[m(22)],[s(21,0)],[s(22,0)],[round,round],[combined,combined]]
  for(const owner of [0,1])for(const flag of [[],[s(23,0)]])for(const shape of shapes){
    const wrapper=make(24,owner,{header:[...shape,...flag]}),ok=make(24,owner),p=ok.ps[owner]
    const copied=JSON.parse(JSON.stringify(p))
    assert.equal(gorillaEntryOf(p,wrapper.source),null);assert.equal(gorillaEntryOf(copied,wrapper.plain,ok.source),null)
    assert.equal(browserGorillaEntryReport(copied,wrapper.plain,ok.bin),null)
    assert.equal(browserGorillaEntryReport(copied,ok.plain,wrapper.bin),null)
    assert.equal(browserGorillaEntryReport(copied,ok.plain,ok.bin,wrapper.ps[owner]),null)
    const proofs=[null,null];proofs[owner]=wrapper.source
    assert.deepEqual(run(wrapper.ps,'v4.1',proofs),run(wrapper.ps,'v4.1'))
  }
  // Existing type-8 structural handling is not expanded or reinterpreted here.
  const eight=make(8,0,{header:[round,s(23,0)]})
  assert.equal(gorillaEntryOf(eight.ps[0],eight.source),50)
})
