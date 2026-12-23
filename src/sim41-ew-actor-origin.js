// Shared ordinary-v8, actor-local opening proof. Each policy owns its browser tokens.
// An exact carried row is evidence for that row, not proof that missing families are absent.
import {hasNoncombinedOpening,read} from './read.js'
import {originalOpeningWire,originalOpeningActorLevel} from './opening-wire.js'
import {standaloneOpeningSource,contradictsBoundOpening,boundToOpenedSource} from './gorilla-entry-source.js'

const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const typed=(f,n)=>f?.status==='present'&&Object.is(f.value,n)
const zero=o=>!('awakenLv' in o)||Object.is(own(o,'awakenLv'),0)
const ordinaryUnit=o=>!!o&&(!('unitType' in o)||Object.is(own(o,'unitType'),1))&&
 (!('summonId' in o)||Object.is(own(o,'summonId'),0))
// A hole is not an owned row. Array#every skips holes and an inherited value is
// not evidence from the selected or displayed actor.
const ownRow=(o,k)=>{const d=Object.getOwnPropertyDescriptor(o,k);return !!d&&'value' in d}
const optionalRows=(o,k)=>{
 if(!(k in o))return []
 if(!ownRow(o,k))return null
 const v=own(o,k)
 return v===undefined||v===null?[]:v
}
const rowEq=(a,b,keys)=>{
 if(!Array.isArray(a)||!Array.isArray(b)||a.length!==b.length)return false
 for(let i=0;i<a.length;i++){
  const x=own(a,i),y=own(b,i)
  if(!x||!y||typeof x!=='object'||typeof y!=='object'||!keys.every(k=>
   (!(k in x)||ownRow(x,k))&&(!(k in y)||ownRow(y,k))&&Object.is(own(x,k),own(y,k))))return false
 }
 return true
}
export function makeEwActorOrigin({heroId:HERO, sourceOK, candidate, allowed}) {
  function verified(p,r,view=r) {
   if(!sourceOK||!p||!hasNoncombinedOpening(r)||own(r,'type')!==8||own(r,'version')!==8||
    own(view,'type')!==8||own(view,'version')!==8||!standaloneOpeningSource(p,view,r)||contradictsBoundOpening(p,8)||
    typeof own(p,'reportId')!=='string'||p.reportId!==own(r,'id')||own(view,'id')!==r.id||![0,1].includes(own(p,'side'))||own(p,'heroes')?.length!==5||
    !Array.isArray(r.units)||!r.sides?.every(s=>s?.npc===false&&s.monster===0&&s.heroes?.length===5))return null
   const a=p.heroes.filter(h=>h?.id===HERO)
   if(a.length!==1||!candidate(a[0]))return null
   const h=a[0],slot=p.heroes.indexOf(h)+1,index=p.side*5+slot,who={reportId:r.id,side:p.side,slot,heroId:HERO}
   const w=originalOpeningWire(r,who),level=originalOpeningActorLevel(r,who),ew=h.weapon
   if(!w||!typed(w.weapon,ew)||!typed(w.rank,26)||!typed(w.awakening,0)||
    !(w.summon?.status==='absent'||typed(w.summon,0))||w.skillCarry?.status!=='present'||
    !allowed(w.skillCarry.rows,ew)||!Number.isSafeInteger(level)||level<31)return null
   const proj=w.projection
   const conform=(v,unit=false)=>ordinaryUnit(v)&&zero(v)&&own(v,unit?'heroId':'id')===HERO&&
    (!unit||(own(v,'index')===index&&Object.is(own(v,'unitType'),1)&&
      Object.is(own(v,'awakenLv'),0)&&Object.is(own(v,'summonId'),0)))&&own(v,'level')===level&&
    Object.is(own(v,'weapon'),ew)&&Object.is(own(v,unit?'rankLv':'star'),26)&&
    Number.isSafeInteger(proj?.hp)&&proj.hp>0&&own(v,'hp')===proj.hp&&
    rowEq(optionalRows(v,'effects'),proj.effects??[],['effectId','value'])&&
    (unit||rowEq(optionalRows(v,'gear'),proj.gear??[],['equipId','equipLv','promote']))&&
    rowEq(own(v,'skills'),w.skillCarry.rows,['slot','skillId','skillLv'])
   if(own(p.heroes,slot-1)!==h||!conform(h)||('unitIndex' in h&&own(h,'unitIndex')!==index))return null
   for(const orig of new Set([r,view])){
     const sides=own(orig,'sides'),sideRow=own(sides,p.side)
     const heroes=own(sideRow,'heroes'),units=own(orig,'units')
     if(!Array.isArray(sides)||!Array.isArray(heroes)||!Array.isArray(units))return null
     const u=units.filter(x=>x?.index===index),pos=units.findIndex(x=>x?.index===index)
     if(u.length!==1||own(units,pos)!==u[0]||heroes.length!==5||heroes.filter(x=>x?.id===HERO).length!==1||heroes[slot-1]?.id!==HERO||
        own(heroes,slot-1)!==heroes[slot-1]||own(heroes[slot-1],'unitIndex')!==index||!conform(heroes[slot-1])||
        u[0].heroId!==HERO||!Object.is(own(u[0],'unitType'),1)||!conform(u[0],true))return null
   }
   return {slot,ew,ids:w.skillCarry.rows.map(s=>s.skillId),wire:w}
  }

  // Reuse only already-opened bytes; an explicitly conflicting displayed source is not replaced.
  function reportFor(player,view,bytes,selected=player) {
   try{
    if(!view||selected?.reportId!==player?.reportId||selected.side!==player.side||
       contradictsBoundOpening(selected,8)||!player?.heroes?.some(candidate))return null
    const r=bytes?read(bytes,{openingWire:true}):view
    if(!standaloneOpeningSource(selected,view,r))return null
    // Enhanced views retain independent immutable actor fields. Matching mutable
    // projections cannot repair different original bytes. Plain views retain the
    // normal displayed projection checks and require actual re-decoded cached bytes.
    const agrees=p=>verified(p,r,view)&&(view===r||!hasNoncombinedOpening(view)||verified(p,view,view))
    return agrees(player)&&(selected===player||agrees(selected))?r:null
   }catch{return null}
  }

  const negativeReports=new WeakMap()
  function attest(player,view,bytes,selected=player){
   const r=reportFor(player,view,bytes,selected)
   if(!r||[player,selected].some(p=>boundToOpenedSource(p,view,r)===false))return null
   // A browser proof belongs to this particular player, selection and displayed
   // report; a bare or JSON-cloned handle cannot be reused as approval.
   const handle=Object.freeze({})
   negativeReports.set(handle,{player,r,view,selected})
   return handle
  }

  function negativeScope(p,source) {
   if(!p||!source)return null
   const browser=negativeReports.get(source),r=browser?.r??source
   if(browser){
    if(browser.player!==p)return null
    const {selected,view}=browser
    const agrees=q=>verified(q,r,view)&&(view===r||!hasNoncombinedOpening(view)||verified(q,view,view))
    if(!agrees(p)||(selected!==p&&!agrees(selected)))return null
   }else if(boundToOpenedSource(p,r)!==true)return null
   return verified(p,r,r)
  }
  return Object.freeze({verified,reportFor,attest,negativeScope})
}
