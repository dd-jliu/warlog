// Pinned 1.0.328 ordinary/EW0 support rows sharing the four hero unlock levels.
// A rank admits a variant; it does not unlock the hero's skill slot.
import {originalOpeningActorLevel,originalOpeningWire} from './opening-wire.js'

const unlock=[1,5,21,31]
const baseByHero=new Map([[50006,500600],[50007,500700],[50008,500800],[50021,502100],
 [50022,502200],[50026,502600],[50027,502700]])
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined

// Called only AFTER the existing stage, actor, skill-rank, clock and speed proofs.
// Lookup by original identity, not current fight position: Williams 500712
// supports a deliberately rearranged selection from an otherwise matching report.
export function admitsSupportUnlock(actor,player,report,manual=false){
 const id=own(actor,'id'),base=baseByHero.get(id)
 const rank=own(actor,'star'),star=Math.floor((rank-1)/5),rows=own(actor,'skills')
 if(!base||!Number.isSafeInteger(rank)||!Array.isArray(rows)||!rows.length||rows.length>4)return false
 const slots=new Set()
 for(const row of rows){
   const slot=own(row,'slot')
   if(!Number.isSafeInteger(slot)||slot<1||slot>4||slots.has(slot)||
     own(row,'skillId')!==base+10*(slot-1)+star||(id===50006&&slot===4&&rank<21))return false
   slots.add(slot)
 }
 if(!slots.has(2))return false
 let level=own(actor,'level')
 if(manual){
   // Legacy explicit non-report Williams input need not carry an original
   // packet. Preserve that contract if level is absent; never ignore a stated level.
   if(id!==50007||star!==2||(player&&'reportId' in player))return false
   if(!('level' in actor))return true
 }else{
   const side=own(player,'side'),reportId=own(player,'reportId')
   if(typeof reportId!=='string'||!reportId||own(report,'id')!==reportId||(side!==0&&side!==1))return false
   const source=report?.sides?.[side]?.heroes
   if(!Array.isArray(source)||source.length!==5||!player.heroes?.includes(actor)||
     source.filter(h=>h?.id===id).length!==1)return false
   const slot=source.findIndex(h=>h?.id===id)+1,index=5*side+slot
   const units=report.units?.filter(u=>u?.index===index),origin=source[slot-1]
   if(units?.length!==1||units[0].heroId!==id||origin.unitIndex!==index||
      ('unitIndex' in actor&&actor.unitIndex!==index))return false
   const identity={reportId,side,slot,heroId:id}
   level=originalOpeningActorLevel(report,identity)
   const carry=originalOpeningWire(report,identity)?.skillCarry
   if(!Number.isSafeInteger(level)||![actor,origin,units[0]].every(h=>own(h,'level')===level)||
     carry?.status!=='present'||carry.rows.length!==rows.length||
     !carry.rows.every((r,i)=>['skillId','skillLv','slot'].every(k=>r[k]===own(rows[i],k))))return false
 }
 return Number.isSafeInteger(level)&&[...slots].every(slot=>level>=unlock[slot-1])
}
