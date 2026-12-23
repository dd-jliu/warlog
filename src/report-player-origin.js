// Only the two participant rows are inspected. Values are kept in process, never
// added to a report, a saved Player, a trace or a log. This does not inspect outcomes.
const REPORT='.protobuf.LwBattleReport', SIDE='.protobuf.LwBattlePlayerStat', USER='.protobuf.ReportPlayerInfo'
const uidText=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true})
const lengthWidth=n=>{let w=1;for(;n>=128;n=Math.floor(n/128))w++;return w}
const bytesField=(tag,expected,tagBytes,lengthBytes,payloadBytes)=>tag===expected&&tagBytes===1&&lengthBytes===lengthWidth(payloadBytes)
export function playerOriginObserver(bytes){
 const linked=new WeakSet(),sides=new WeakMap(),ids=new WeakMap()
 let badRoot=false
 return {
  kind(name,lvl){return !lvl&&name===REPORT?1:lvl===1&&name===SIDE?2:lvl===2&&name===USER?3:0},
  field(kind,o,key,tag,raw,v,start,tagEnd,headerEnd,end){
   if(kind===1&&key==='player'){
    if(!v||typeof v!=='object'||!bytesField(tag,50n,tagEnd-start,headerEnd-tagEnd,end-headerEnd))badRoot=true
    else linked.add(v)
   }else if(kind===2&&(key==='user'||key==='monsterId')){
    const row=sides.get(o)??{bad:false,user:null,monster:false}
    if(key==='user'){
     if(row.user||!v||typeof v!=='object'||!bytesField(tag,10n,tagEnd-start,headerEnd-tagEnd,end-headerEnd))row.bad=true
     else row.user=v
    }else{
     // Absence or a single canonical zero means no monster. A wrapped or
     // otherwise malformed zero must not authorize an ordinary player battle.
     if(row.monster||tag!==224n||tagEnd-start!==2||raw!==0n||end-tagEnd!==1)row.bad=true
     row.monster=true
    }
    sides.set(o,row)
   }else if(kind===3&&key==='uid'){
    if(ids.has(o)||!bytesField(tag,10n,tagEnd-start,headerEnd-tagEnd,end-headerEnd)){ids.set(o,false);return}
    try{ids.set(o,uidText.decode(bytes.subarray(headerEnd,end))||null)}catch{ids.set(o,false)}
   }
  },
  finish(players){
   if(badRoot||!Array.isArray(players)||players.length!==2)return null
   const pair=[]
   for(const p of players){
    const row=sides.get(p)
    if(!linked.has(p)||!row||row.bad||!row.user||p.user!==row.user)return null
    const id=ids.get(row.user)
    if(id===false)return null
    pair.push(id??null)
   }
   return Object.freeze(pair)
  }
 }
}
// Missing at both sources proves only the player kind. A one-sided missing ID
// is not corroboration. Never use a display name or server as an account ID.
export const samePlayerOrigin=(a,b)=>Array.isArray(a)&&a.length===2&&Array.isArray(b)&&b.length===2&&a[0]===b[0]&&a[1]===b[1]
