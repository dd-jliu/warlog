import test from 'node:test'
import assert from 'node:assert/strict'
import {simulationSelectionStorageKey as pkey,simulationEngineStorageKey as ekey,readSimulationSelections,writeSimulationSelection,resolveSimulationSelection,simulatorSnapshotIdentity,simulatorManualPickKey,readSimulationEngine,writeSimulationEngine} from '../src/sim-selection-memory.js'

const a={reportId:'1000000000000000001',side:0,key:'collision',name:'Not stored',heroes:[{id:50007}]}
const b={...a,side:1,gorilla:{id:123},key:'Gold key changed'}
const sameDisplay={...a,reportId:'1000000000000000002'}

test('store references only, independent sides and clear, fail closed for exact storage format',()=>{
 const data=new Map()
 globalThis.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
 assert.deepEqual(readSimulationSelections(),[null,null])
 assert.equal(data.size,0)
 writeSimulationSelection(0,a);writeSimulationSelection(1,b)
 const idA=simulatorSnapshotIdentity(a),idB=simulatorSnapshotIdentity(b)
 assert.deepEqual(readSimulationSelections(),[idA,idB])
 assert.equal(data.get(pkey),JSON.stringify([idA,idB]))
 writeSimulationSelection(0,{...a,reportId:Number(a.reportId)})
 assert.deepEqual(readSimulationSelections(),[idA,idB])
 writeSimulationSelection(0,null)
 assert.deepEqual(readSimulationSelections(),[null,idB])
 for (const raw of ['{}','null','[1,2]',JSON.stringify([idA,idB,'extra']),'[broken']){
  data.set(pkey,raw)
  assert.deepEqual(readSimulationSelections(),[null,null])
 }
})

test('report ID and side beat collisions and rekeys; absent or ambiguous references stay blank',()=>{
 assert.equal(resolveSimulationSelection(simulatorSnapshotIdentity(a),[sameDisplay,b,a]),a)
 assert.equal(resolveSimulationSelection(simulatorSnapshotIdentity(b),[sameDisplay,b,a]),b)
 assert.equal(resolveSimulationSelection(simulatorSnapshotIdentity(a),[sameDisplay,b]),null)
 assert.equal(resolveSimulationSelection(simulatorSnapshotIdentity(a),[a,{...a}]),null)
})

test('legacy numeric records still have a distinct manual key but no persistent exact reference',()=>{
 const legacy={...a,reportId:Number(a.reportId)}
 assert.equal(simulatorSnapshotIdentity(legacy),'')
 assert.equal(simulatorManualPickKey(legacy),'legacy:collision')
 assert.notEqual(simulatorManualPickKey(legacy),simulatorManualPickKey(a))
 assert.equal(resolveSimulationSelection(simulatorSnapshotIdentity(a),[legacy]),null)
})

test('engine enum is read-only on hydration and invalid values are never written',()=>{
 const data=new Map()
 globalThis.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
 assert.equal(readSimulationEngine(),'v4')
 assert.equal(data.size,0)
 for(const value of ['bad','V4.1',' v4','"v4.1"']){
  data.set(ekey,value)
  assert.equal(readSimulationEngine(),'v4')
  writeSimulationEngine(value)
  assert.equal(data.get(ekey),value)
 }
 for(const v of ['v4.1','v4']){writeSimulationEngine(v);assert.equal(readSimulationEngine(),v)}
})

test('denied or full storage cannot stop simulator selection',()=>{
 Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('denied')}})
 assert.deepEqual(readSimulationSelections(),[null,null])
 assert.doesNotThrow(()=>writeSimulationSelection(0,a))
 assert.equal(readSimulationEngine(),'v4')
 assert.doesNotThrow(()=>writeSimulationEngine('v4.1'))
 Object.defineProperty(globalThis,'localStorage',{configurable:true,writable:true,value:{
  getItem:()=>null,setItem:()=>{throw Error('full')}
 }})
 assert.doesNotThrow(()=>writeSimulationSelection(0,a))
 assert.doesNotThrow(()=>writeSimulationEngine('v4.1'))
})
