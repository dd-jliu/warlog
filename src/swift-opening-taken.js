// Swift's opening Reduce Damage Taken (76050), read from the original unit only.
// An omitted stat says nothing about whether the opening value already contains
// the later effect. Keep only a bit per regular roster slot, not the packet, UID,
// other stat values, action log, or settlement. Ordinary and enhanced UI decodes
// get independent witnesses; changing a decoded projection cannot create one.
const originals=new WeakMap(),players=new WeakMap()
const ALL=0x3ff
const bit=(bits,index)=>Number.isInteger(index)&&index>=1&&index<=10&&(bits&(1<<(index-1)))!==0
// Bind only ten eligibility bits, never the report (or player/settlement data).
// An independently opened player with the same visible +0 can have a malformed
// original. A JSON restore has no private fact; runtime still requires both
// real opened sources. A known fact may become stricter, never stronger.
export function bindSwiftOpeningPlayer(p,r){
 const side=Object.getOwnPropertyDescriptor(p,'side')?.value
 const mask=side===0?0x1f:side===1?0x3e0:0
 players.set(p,(players.get(p)??ALL)&(originals.get(r)??0)&mask)
}
export function keepSwiftOpeningOnCopy(target,...sources){
 if(sources.some(p=>players.has(p)))players.set(target,sources.reduce((v,p)=>v&(players.get(p)??ALL),players.get(target)??ALL))
 return target
}
export const boundSwiftOpeningAgrees=(p,index)=>!players.has(p)||bit(players.get(p),index)
const own=(o,k)=>!!o&&Object.hasOwn(o,k)
const width=n=>{let w=1;for(;n>=128;n=Math.floor(n/128))w++;return w}
const idField=(tag,expected,raw,v,t,h,p)=>tag===expected&&t===width(Number(tag))&&h===0&&
  typeof raw==='bigint'&&raw>=0n&&raw<=0x7fffffffn&&v===Number(raw)&&p===width(v)
const msg=(tag,expected,t,h,p)=>tag===expected&&t===width(Number(tag))&&p>=0&&h===width(p)
export function swiftOpeningZeroObserver(){
 const unknownId=new WeakSet(),unknownValue=new WeakSet(),badUnits=new WeakSet()
 let badEnvelope=false
 return {
  row(o,k,tag,raw,v,t,h,p,inside){
   if(!inside||tag<8n||tag>0xffffffffn){unknownId.add(o);return}
   if(k==='effectId'&&(own(o,k)||!idField(tag,8n,raw,v,t,h,p)))unknownId.add(o)
   if(k==='value'&&(own(o,k)||tag!==21n||t!==1||h!==0||p!==4||!Number.isFinite(v)))unknownValue.add(o)
  },
  unit(o,k,tag,raw,v,t,h,p,inside){
   if(!inside||tag<8n||tag>0xffffffffn){badUnits.add(o);return}
   const id=k==='heroId'?8n:k==='index'?24n:k==='unitType'?128n:null
   if(id!==null&&(own(o,k)||!idField(tag,id,raw,v,t,h,p)))badUnits.add(o)
   if(k==='effects'&&(!msg(tag,50n,t,h,p)||!v||typeof v!=='object'))badUnits.add(o)
  },
  envelope(tag,t,h,p,inside){
   if(!inside||!msg(tag,66n,t,h,p))badEnvelope=true
  },
  finish(report,units){
   if(badEnvelope||!Array.isArray(units))return
   let bits=0
   for(const u of units){
    if(u?.heroId!==50015||u.unitType!==1||!Number.isInteger(u.index)||u.index<1||u.index>10||
       badUnits.has(u)||!Array.isArray(u.effects)||units.filter(x=>x?.index===u.index).length!==1)continue
    if(u.effects.some(e=>!e||typeof e!=='object'||!own(e,'effectId')||unknownId.has(e)))continue
    const hits=u.effects.filter(e=>e.effectId===76050)
    if(hits.length===1&&!unknownValue.has(hits[0])&&own(hits[0],'value')&&Object.is(hits[0].value,0))bits|=1<<(u.index-1)
   }
   if(bits)originals.set(report,bits)
  }
 }
}
export const showsSwiftOpeningTakenZero=(r,index)=>bit(originals.get(r)??0,index)
