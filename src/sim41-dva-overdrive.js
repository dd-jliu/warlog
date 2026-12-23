// Overdrive's opening declaration is distinct from its fitted payment. No new damage,
// target fallback, posthumous payment or Storm Surge state is generated here.
import {heroes} from './dict/heroes.js'
import {heroSkills} from './dict/heroskills.js'
import {skillOf} from './skillmodel.js'
import {skillName} from './dict/skillnames.js'
import {read,hasNoncombinedOpening,isOriginalPlayerBattle} from './read.js'
import {originalOpeningWire,originalOpeningPositiveHp} from './opening-wire.js'
import {standaloneOpeningSource,boundToOpenedSource,contradictsBoundOpening,contradictsBoundPlayerBattle} from './gorilla-entry-source.js'
import {agreesDvaUnitSource} from './dva-unit-source.js'
import {makeEwActorOrigin} from './sim41-ew-actor-origin.js'
const HERO=50017, SKILL=501775, MS=1144, KIND='dva-overdrive-opening', own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const fitted=skillOf(SKILL), source=heroSkills[HERO]?.skills?.find(s=>s.id===SKILL)
const sourceOK=source?.g===501770&&source.s===5&&source.nr===26&&source.at===1&&source.iv===90000&&source.dr===3.7&&
  fitted?.heroes?.length===1&&fitted.heroes[0]===HERO&&fitted.firstCastMs===MS&&fitted.intervalMs===null&&
  fitted.enemySlots?.[1]===47&&fitted.enemySlots?.[2]===48&&fitted.enemySlots?.gorilla===43&&fitted.enemyTargets?.[3]===43&&fitted.damageOverAttack?.median===1.9876
export const isDvaOverdriveCarry=h=>own(h,'id')===HERO&&own(h,'weapon')===30&&own(h,'star')===26&&Array.isArray(own(h,'skills'))&&h.skills.some(x=>own(x,'skillId')===SKILL)
// Restrict this positive statistic to a complete seven-family EW30 intake. The
// order of encoded records and the relative slots of the three additions are
// not inferred from the source table's list order. Unknown additions stay stock.
const cores=[501755,501765,501725,501735]
const extras=new Map([[501745,[501740,30]],[501780,[501780,1]],[501785,[501780,1]],[SKILL,[501770,30]]])
const legal=(rows,ew)=>{
  if(ew!==30||!Array.isArray(rows)||rows.length!==7)return false
  const families=new Set(),slots=new Set()
  for(let k=0;k<rows.length;k++){
    const r=own(rows,k),id=own(r,'skillId'),lv=own(r,'skillLv'),slot=own(r,'slot'),i=cores.indexOf(id)
    const extra=extras.get(id)
    if(i<0&&!extra||!Number.isSafeInteger(slot)||!Number.isSafeInteger(lv)||lv<1||slots.has(slot))return false
    const family=i>=0?id:extra[0], ceiling=i>=0?(id===501735?1:40):extra[1]
    if(families.has(family)||lv>ceiling||(i>=0?slot!==i+1:slot<5||slot>7))return false
    families.add(family);slots.add(slot)
  }
  return families.size===7&&slots.size===7
}
const owner=makeEwActorOrigin({heroId:HERO,sourceOK,candidate:isDvaOverdriveCarry,allowed:legal})
const browserProofs=new WeakMap()
const sameSelection=(p,id,side)=>own(p,'reportId')===id&&Object.is(own(p,'side'),side)
function selectionFits(p,view,r){
 return !!p&&[0,1].includes(own(p,'side'))&&own(p,'reportId')===own(r,'id')&&
  standaloneOpeningSource(p,view,r)&&!contradictsBoundOpening(p,8)&&!contradictsBoundPlayerBattle(p,view,r)&&boundToOpenedSource(p,view,r)!==false
}
export function dvaOverdriveReport(p,view,bytes,selected=p){
 try{
  if(!p||!selected||!view||!bytes&&!hasNoncombinedOpening(view))return null
  const r=bytes?read(bytes,{openingWire:true}):view,side=own(p,'side'),id=own(p,'reportId')
  if(!hasNoncombinedOpening(r)||!isOriginalPlayerBattle(view,r)||!sameSelection(selected,id,side)||![p,selected].every(q=>selectionFits(q,view,r)))return null
  const caster=Array.isArray(p.heroes)&&p.heroes.some(isDvaOverdriveCarry)?owner.attestPositive(p,view,bytes,selected):null
  const handle=Object.freeze({});browserProofs.set(handle,{p,selected,r,view,side,id,caster});return handle
 }catch{return null}
}
function origin(p,input){
 const b=browserProofs.get(input),r=b?.r??input,view=b?.view??r,selected=b?.selected??p
 if(!p||!r||!hasNoncombinedOpening(r)||!isOriginalPlayerBattle(view,r)||
  (b?b.p!==p||![p,selected].every(q=>sameSelection(q,b.id,b.side)):boundToOpenedSource(p,r)!==true)||
  ![p,selected].every(q=>selectionFits(q,view,r)))return null
 return {p,r,view,selected,caster:b?b.caster:r}
}

function frontOrCaster(o,slot,forCaster=false){
 const {r,view,p,selected}=o,side=p.side,idx=side*5+slot
 const h=own(own(p,'heroes'),slot-1),id=own(h,'id')
 if(!heroes[id]||!Number.isSafeInteger(id)||!Array.isArray(p.heroes)||p.heroes.length!==5)return null
 const key={reportId:r.id,side,slot,heroId:id},hp=originalOpeningPositiveHp(r,key)
 if(!Number.isSafeInteger(hp)||hp<=0||!agreesDvaUnitSource(view,r,key,forCaster))return null
 const valid=(x,unit)=>!!x&&own(x,unit?'heroId':'id')===id&&own(x,'hp')===hp&&
  (!('unitType' in x)||own(x,'unitType')===1)&&(!('summonId' in x)||own(x,'summonId')===0)&&
  (!('unitIndex' in x)||own(x,'unitIndex')===idx)
 for(const q of new Set([p,selected])){
   const rows=own(q,'heroes');if(!Array.isArray(rows)||rows.length!==5||rows.filter(v=>v?.id===id).length!==1||!valid(own(rows,slot-1),false))return null
 }
 for(const v of new Set([r,view])){
   const w=originalOpeningWire(v,key),sideRow=own(v.sides,side),hh=own(own(sideRow,'heroes'),slot-1),units=own(v,'units')
   if(hasNoncombinedOpening(v)&&(!w||!['absent','present'].includes(w.summon?.status)||w.summon.status==='present'&&w.summon.value!==0||originalOpeningPositiveHp(v,key)!==hp))return null
   if(!valid(hh,false)||own(hh,'unitIndex')!==idx||!Array.isArray(units))return null
   const list=units.filter(x=>x?.index===idx),pos=units.indexOf(list[0])
   if(list.length!==1||own(units,pos)!==list[0]||own(list[0],'index')!==idx||own(list[0],'unitType')!==1||!valid(list[0],true))return null
 }
 return {id,hp,slot}
}
const proofs=new WeakSet()
const incumbent=sk=>sk?.id===SKILL&&sk.at===MS&&sk.every===Infinity&&sk.ratio===1.9876&&sk.enemyCount===3&&
 sk.slots?.[1]===47&&sk.slots?.[2]===48&&Object.keys(sk.slots).length===2&&sk.gorilla===43&&sk.rule===null&&!sk.shield&&Array.isArray(sk.buffs)&&sk.buffs.length===0
export function dvaOpeningScopes(pair,sources,teams){
 const out=[null,null]
 if(!Array.isArray(sources)||sources.length!==2||!pair?.some(p=>p?.heroes?.some(isDvaOverdriveCarry)))return out
 try{
  const origins=pair.map((p,j)=>origin(p,sources[j]))
  if(origins.some(o=>!o))return out
  for(const [side,o] of origins.entries()){
   const scope=owner.positiveScope(o.p,o.caster);if(!scope)continue
   const h=frontOrCaster(o,scope.slot,true),front=[1,2].map(slot=>frontOrCaster(origins[1-side],slot))
   if(!h||front.some(t=>!t)||front[0].id===front[1].id)continue
   const matches=(u,t)=>u?.id===t.id&&u.slot===t.slot&&u.hp===t.hp&&u.gorilla===false&&u.target!==false
   if(!matches(teams[side]?.[h.slot-1],h)||front.some(t=>!matches(teams[1-side]?.[t.slot-1],t)))continue
   const skills=teams[side][h.slot-1].skills,rows=skills.filter(sk=>sk.id===SKILL);if(rows.length!==1||!incumbent(rows[0]))continue
   const issued=Object.freeze({side,slot:h.slot,heroId:HERO,skillId:SKILL,castAtMs:0,nominalImpactMs:MS,
    regularFront:Object.freeze(front.map(t=>Object.freeze({slot:t.slot,heroId:t.id})))})
   proofs.add(issued);out[side]=issued
  }
 }catch{return [null,null]}
 return out
}
export const isDvaOpeningScope=x=>proofs.has(x)
export const isDvaOpeningReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&x.skillId===SKILL&&x.weapon===30&&x.castAtMs===0&&x.nominalImpactMs===MS&&
 [0,1].includes(x.side)&&Number.isSafeInteger(x.slot)&&x.slot>=1&&x.slot<=5&&Number.isSafeInteger(x.casts)&&x.casts>0&&x.evidence==='source-tooltip-estimate'&&x.reportVerified===false
export function dvaOpeningReceipt(scope,casts){
 return isDvaOpeningScope(scope)&&Number.isSafeInteger(casts)&&casts>0?{kind:KIND,side:scope.side,slot:scope.slot,heroId:HERO,skillId:SKILL,
  weapon:30,castAtMs:0,nominalImpactMs:MS,casts,sourceVersion:'1.0.328',evidence:'source-tooltip-estimate',reportVerified:false}:null
}
export function dvaOpeningNotes(rows,lang){
 const label={en:'Modeled cast at the start against the two front heroes. Damage still resolves at about 1.14 s if the attack lands; Gorilla hits are unchanged.',
 zh:'模拟在开场向两名前排英雄施放。若攻击命中，仍在约 1.14 秒结算伤害；猩猩承伤不变。',
 de:'Im Modell wirkt DVA die Fähigkeit zu Kampfbeginn auf die zwei vorderen Helden. Treffer werden weiter nach etwa 1,14 s abgerechnet; Gorilla-Treffer bleiben unverändert.'}
 const l=['en','de','zh'].includes(lang)?lang:'en',name=skillName(SKILL,l).replace(/<[^>]*>/g,'').trim()
 return (rows??[]).filter(isDvaOpeningReceipt).map(x=>'AB'[x.side]+' DVA · '+name+(l==='zh'?'：':': ')+label[l])
}
