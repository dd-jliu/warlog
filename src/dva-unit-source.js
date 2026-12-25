// An in-memory comparison of displayed vs separately opened pre-battle inputs.
// Ordinary reads gain no general opening-wire authority. Keep only the four
// regular front positions and any DVA, not raw reports, accounts or outcomes.
const witnesses=new WeakMap(),stormWitnesses=new WeakMap()
const front=['index','unitType','heroId','summonId','hpBeforeStart']
const actor=[...front,'heroLevel','rankLv','weaponLevel','awakenLv','skillInfos','effects','equipInfos']
const fields=new Set(actor)
const same=(a,b)=>a instanceof Uint8Array&&b instanceof Uint8Array&&(a===b||a.length===b.length&&a.every((v,i)=>v===b[i]))
const validPos=i=>Number.isSafeInteger(i)&&i>=1&&i<=10

export function dvaUnitSourceObserver(bytes){
 const ranges=new WeakMap()
 function pack(parts,keys){
  if(!parts||parts.get('hpBeforeStart')?.length!==1||keys.some(k=>parts.has(k)&&parts.get(k)===null))return null
  let size=0
  for(const key of keys)for(const [a,b] of parts.get(key)??[])if((size+=b-a)>65536)return null
  const out=new Uint8Array(size);let offset=0
  // Different ordering of unlike fields is immaterial. Duplicates and the
  // exact encoding of each same-field entry remain visible to the comparison.
  for(const key of keys)for(const [a,b] of parts.get(key)??[]){out.set(bytes.subarray(a,b),offset);offset+=b-a}
  return out
 }
 return {
  field(unit,key,start,end){
   if(!fields.has(key))return
   let f=ranges.get(unit);if(!f)ranges.set(unit,f=new Map())
   if(!f.has(key))f.set(key,[])
   const list=f.get(key);if(!list)return
   if(list.length>=1024){f.set(key,null);return} // no complete bounded witness
   list.push([start,end])
  },
  finish(report,units){
   const kept=new Map(),seen=new Set()
   for(const u of units??[]){
    const idx=u.index
    if(!validPos(idx))continue
    if(seen.has(idx)){kept.set(idx,null);continue}
    seen.add(idx)
    const isFront=(idx-1)%5<2,isDva=u.heroId===50017
    if(!isFront&&!isDva)continue
    if(u.unitType!==1){kept.set(idx,null);continue}
    const f=ranges.get(u)
    kept.set(idx,{id:u.heroId,front:pack(f,front),actor:isDva?pack(f,actor):null})
   }
   if(kept.size)witnesses.set(report,kept)
   // An additional bounded receipt for Storm roster corroboration. Ordinary
   // views must also carry a witness when selected as the opponent of DVA.
   // Preserve the original four-front/DVA receipt unchanged.
   if(units?.length!==10)return
   const complete=new Map();let total=0
   for(const u of units){
    const idx=u.index,parts=ranges.get(u)
    if(!validPos(idx)||complete.has(idx)||u.unitType!==1||(u.summonId??0)!==0||!parts||
       ['index','unitType','heroId','hpBeforeStart','heroLevel','rankLv','weaponLevel','awakenLv'].some(k=>parts.get(k)?.length!==1)||
       parts.has('summonId')&&parts.get('summonId')?.length!==1)return
    const packed=pack(parts,actor)
    if(!packed||(total+=packed.length)>262144)return
    complete.set(idx,{id:u.heroId,packed})
   }
   if(complete.size===10)stormWitnesses.set(report,complete)

  }
 }
}

// Positive ID/side and the actual typed HP are checked separately against the
// enhanced source. Byte agreement rejects differing raw copies that happened
// to yield the same mutable normalization (including max-HP fallbacks).
export function agreesDvaUnitSource(a,b,{side,slot,heroId},forCaster=false){
 if(![0,1].includes(side)||!Number.isSafeInteger(slot)||slot<1||slot>5)return false
 const idx=side*5+slot,x=witnesses.get(a)?.get(idx),y=witnesses.get(b)?.get(idx),key=forCaster?'actor':'front'
 return !!x&&!!y&&x.id===heroId&&y.id===heroId&&same(x[key],y[key])
}

// A boolean only: the private exact pre-battle spans never leave this module.
export function agreesDvaStormSource(a,b){
 const x=stormWitnesses.get(a),y=stormWitnesses.get(b)
 return x?.size===10&&y?.size===10&&[...x].every(([i,v])=>{
  const w=y.get(i);return w?.id===v.id&&same(v.packed,w.packed)
 })
}
