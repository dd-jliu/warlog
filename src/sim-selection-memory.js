// Device-local references only: never store a name, lineup, or report payload.
export const simulationSelectionStorageKey='warlog.sim-selection.v1'
const valid=id=>typeof id==='string'&&/^\d{19}:[01]$/.test(id)
export function simulatorSnapshotIdentity(p){
 return (p?.side===0||p?.side===1)&&typeof p.reportId==='string'&&/^\d{19}$/.test(p.reportId)
  ?p.reportId+':'+p.side:''
}
// Legacy imports accepted numeric IDs. Keep them manually selectable without
// pretending an unsafe 19-digit JS number is an exact report reference.
export function simulatorManualPickKey(p){
 return simulatorSnapshotIdentity(p)||(typeof p?.key==='string'&&p.key?'legacy:'+p.key:'')
}
export function readSimulationSelections(){
 try{
  const saved=JSON.parse(globalThis.localStorage.getItem(simulationSelectionStorageKey))
  return [0,1].map(i=>Array.isArray(saved)&&saved.length===2&&valid(saved[i])?saved[i]:null)
 }catch{return [null,null]}
}
export function writeSimulationSelection(i,p){
 if(i!==0&&i!==1)return
 const value=p===null?null:simulatorSnapshotIdentity(p)
 if(value==='')return
 try{
  const saved=readSimulationSelections()
  saved[i]=value
  globalThis.localStorage.setItem(simulationSelectionStorageKey,JSON.stringify(saved))
 }catch{/* Selection still works when storage is denied or full. */}
}
export function resolveSimulationSelection(id,snapshots){
 if(!valid(id))return null
 const matches=snapshots.filter(p=>simulatorSnapshotIdentity(p)===id)
 return matches.length===1?matches[0]:null
}

export const simulationEngineStorageKey='warlog.sim-engine.v1'
export const isSimulatorEngine=engine=>engine==='v4'||engine==='v4.1'
export function readSimulationEngine(){
 try{
  const saved=globalThis.localStorage.getItem(simulationEngineStorageKey)
  if(isSimulatorEngine(saved))return saved
 }catch{/* First visit and inaccessible storage have the same default. */}
 return 'v4'
}
export function writeSimulationEngine(engine){
 if(!isSimulatorEngine(engine))return
 try{globalThis.localStorage.setItem(simulationEngineStorageKey,engine)}catch{}
}
