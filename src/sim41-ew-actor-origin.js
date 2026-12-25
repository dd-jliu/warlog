// Shared ordinary-v8, actor-local opening proof. Each policy owns its browser tokens.
// An exact carried row is evidence for that row, not proof that missing families are absent.
import {hasNoncombinedOpening,read,isOriginalPlayerBattle} from './read.js'
import {originalOpeningWire,originalOpeningActorLevel} from './opening-wire.js'
import {standaloneOpeningSource,contradictsBoundOpening,boundToOpenedSource,contradictsBoundPlayerBattle} from './gorilla-entry-source.js'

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
export function makeEwActorOrigin({heroId:HERO, sourceOK, candidate, allowed, additionalWitness=null,proofOnlyWitness=null}) {
  function verified(p,r,view=r) {
   if(!sourceOK||!p||!hasNoncombinedOpening(r)||own(r,'type')!==8||own(r,'version')!==8||
    own(view,'type')!==8||own(view,'version')!==8||!standaloneOpeningSource(p,view,r)||contradictsBoundOpening(p,8)||
    !isOriginalPlayerBattle(view,r)||contradictsBoundPlayerBattle(p,view,r)||
    typeof own(p,'reportId')!=='string'||p.reportId!==own(r,'id')||own(view,'id')!==r.id||![0,1].includes(own(p,'side'))||own(p,'heroes')?.length!==5||
    !Array.isArray(r.units))return null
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
    const agrees=p=>{
     const v=verified(p,r,view)
     return v&&(view===r||!hasNoncombinedOpening(view)||verified(p,view,view))?v:null
    }
    const actor=agrees(player)
    return actor&&(selected===player||agrees(selected))?{r,slot:actor.slot}:null
   }catch{return null}
  }

  // The positive parent and the stage-only veto use separate opaque handles.
  // Keep the displayed report and both selections until the engine consumes
  // the handle: a detached cached re-decode cannot attest to a changed UI.
  const positiveReports=new WeakMap(),negativeReports=new WeakMap()
  function issue(tokens,strictBinding,player,view,bytes,selected=player,proofOnlyContext=null){
   const proof=reportFor(player,view,bytes,selected)
   if(!proof||(strictBinding&&[player,selected].some(p=>boundToOpenedSource(p,view,proof.r)===false)))return null
   const {r,slot}=proof,handle=Object.freeze({})
   // Failure of an optional, narrower policy never invalidates the existing
   // positive parent link. Remember it at issuance; check every actor again at use.
   const extraAtIssue=!strictBinding&&additionalWitness?
    additionalWitness(r,view,own(player,'side')*5+slot,true,[player,selected]):false
   // Side and report ID are values at issuance, not references into two
   // mutable Player objects that could both switch sides in a mirror lineup.
   tokens.set(handle,{player,r,view,selected,extraAtIssue,issuedSide:own(player,'side'),issuedId:own(player,'reportId')})
   // Narrow optional opening provenance only; exact existing token already
   // issued. The callback never changes this established parent return.
   if(strictBinding&&proofOnlyContext&&proofOnlyWitness){try{proofOnlyWitness(handle,proofOnlyContext,player,view,r,selected)}catch{}}
   return handle
  }
  function scope(tokens,strictBinding,p,source){
   if(!p||!source)return null
   const browser=tokens.get(source),r=browser?.r??source
   if(browser){
    const {player,selected,view}=browser
    // Existing positive receipts also apply to an equivalent restored player
    // on the same side. Re-prove the current object, issuer and selection
    // individually; negative-only receipts keep their stricter object binding.
    if(strictBinding&&player!==p)return null
    if(strictBinding&&[p,selected].some(q=>boundToOpenedSource(q,view,r)===false))return null
    const agrees=q=>verified(q,r,view)&&(view===r||!hasNoncombinedOpening(view)||verified(q,view,view))
    for(const q of new Set([p,player,selected])){
     if(!Object.is(own(q,'side'),browser.issuedSide)||own(q,'reportId')!==browser.issuedId||!agrees(q))return null
    }
   }else if(strictBinding&&boundToOpenedSource(p,r)!==true)return null
   const result=verified(p,r,r)
   if(result&&!strictBinding&&additionalWitness)result.extra=(!browser||browser.extraAtIssue===true)&&
    additionalWitness(r,browser?.view??r,p.side*5+result.slot,!!browser,browser?[p,browser.player,browser.selected]:[p])
   return result
  }
  return Object.freeze({attest:(...a)=>issue(negativeReports,true,...a),
    negativeScope:(p,s)=>scope(negativeReports,true,p,s),
    attestPositive:(...a)=>issue(positiveReports,false,...a),
    positiveScope:(p,s)=>scope(positiveReports,false,p,s)})
}
