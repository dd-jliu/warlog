// Source classifier for six fixed EW corrections; four use it in ordinary runtime.
// The two Lucius team-window gates are held pending WL496. A retained weapon or
// a missing/edited rank is not proof of a playable enhancement below 5 stars.
// Stock compiled skills, all other rules and saved input data stay untouched.
import { read, isOriginalPlayerBattle } from './read.js'
import { originalEwAdmissionActor } from './opening-wire.js'
import { standaloneOpeningSource, contradictsBoundPlayerBattle } from './gorilla-entry-source.js'
import { heroSkills } from './dict/heroskills.js'

const specs = new Map([
 [500955,[50009,10,30]], [501362,[50013,30,30]], [501755,[50017,1,30]],
 [502255,[50022,10,30]], [502155,[50021,10,29]], [502165,[50021,30,30]]
])
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const ownOptional=(o,k,v)=>o&&typeof o==='object'&&(!(k in o)||Object.is(own(o,k),v))
const pos=n=>Number.isSafeInteger(n)&&n>0
const typed=(f,n)=>f?.status==='present'&&Object.is(f.value,n)
const actorId=h=>own(h,'id')
function dataRows(rows){
 if(!Array.isArray(rows)||rows.length>64)return null
 const copy=Array.from({length:rows.length},(_,i)=>own(rows,i))
 return copy.every(x=>x!=null&&typeof x==='object')?copy:null
}
function carryRows(actor) {
 const rows=dataRows(own(actor,'skills'))
 if(!rows?.length)return null
 const ids=new Set(),slots=new Set(),clean=[]
 for(const s of rows){
  const skillId=own(s,'skillId'),skillLv=own(s,'skillLv'),slot=own(s,'slot')
  if(!pos(skillId)||!pos(skillLv)||!Number.isSafeInteger(slot)||slot<0||ids.has(skillId)||slots.has(slot))return null
  ids.add(skillId); slots.add(slot); clean.push({skillId,skillLv,slot})
 }
 return clean
}
const sameRows=(a,b)=>a&&b&&a.length===b.length&&a.every((s,i)=>['skillId','skillLv','slot'].every(k=>s[k]===own(b[i],k)))
const regular=(h,type=1)=>!!h&&ownOptional(h,'unitType',type)&&ownOptional(h,'summonId',0)
function selectedSpec(actor,player) {
 const id=actorId(actor)
 if(![50009,50013,50017,50022,50021].includes(id))return null
 const rows=carryRows(actor),weapon=own(actor,'weapon')
 const lineup=dataRows(own(player,'heroes')??(Array.isArray(player)?player:undefined))
 if(!lineup||!rows||!regular(actor)||!Object.is(own(actor,'star'),26)||
    !Number.isSafeInteger(weapon)||!lineup.includes(actor)||lineup.filter(h=>actorId(h)===id).length!==1)return null
 const matched=rows.filter(s=>specs.get(s.skillId)?.[0]===id)
 if(matched.length!==1)return null
 const skill=matched[0],spec=specs.get(skill.skillId)
 if(weapon<spec[1]||weapon>spec[2])return null
 // Keep other established stage/level and compiled-skill constraints in the
 // individual modifiers. The 501362 supplemental source has only level 1.
 if(skill.skillId===501362&&skill.skillLv!==1)return null
 const catalog=heroSkills[id]?.skills??[]
 const group=catalog.find(s=>s.id===skill.skillId)?.g
 if(!group||rows.filter(s=>catalog.some(x=>x.g===group&&x.id===s.skillId)).length!==1)return null
 return {id,weapon,rows,skill:skill.skillId}
}
function authenticated(actor,player,report,expected){
 const side=own(player,'side'),reportId=own(player,'reportId')
 if((side!==0&&side!==1)||typeof reportId!=='string'||own(report,'id')!==reportId||
    own(report,'type')!==8||own(report,'version')!==8||
    !standaloneOpeningSource(player,report,report)||!isOriginalPlayerBattle(report)||
    contradictsBoundPlayerBattle(player,report))return null
 const {id,weapon,rows}=expected
 const source=dataRows(own(own(own(report,'sides'),side),'heroes'))
 if(!Array.isArray(source)||source.length!==5||source.filter(h=>actorId(h)===id).length!==1)return null
 const hits=[]
 for(let i=0;i<5;i++){
  const wire=originalEwAdmissionActor(report,{reportId,side,slot:i+1,heroId:id})
  if(wire)hits.push({wire,i})
 }
 if(hits.length!==1)return null
 const {wire,i}=hits[0],index=side*5+i+1,orig=own(source,i)
 if(!typed(wire.rank,26)||!typed(wire.weapon,weapon)||
    !(wire.summon.status==='absent'||typed(wire.summon,0))||wire.skillCarry.status!=='present'||
    !sameRows(rows,wire.skillCarry.rows)||
    !ownOptional(actor,'unitIndex',index)||actorId(orig)!==id||!regular(orig)||
    own(orig,'unitIndex')!==index||own(orig,'star')!==26||own(orig,'weapon')!==weapon||!sameRows(rows,carryRows(orig)))return null
 const units=dataRows(own(report,'units')),matches=units?units.filter(x=>own(x,'index')===index):[]
 const u=matches[0]
 if(matches.length!==1||own(u,'heroId')!==id||own(u,'unitType')!==1||!regular(u)||
    own(u,'rankLv')!==26||own(u,'weapon')!==weapon||!sameRows(rows,carryRows(u)))return null
 return index
}

// A browser handle records both offered views and its exact issued identity.
// An unreadable offer is deliberately *not* converted into no offer.
const offered=new WeakMap()
export function browserFixedEwAdmission(player,view,bytes,selected=player){
 if(view==null)return null
 // Most squads need no extra re-decode. This check is only an allocation
 // optimization; the selected-engine boundary still checks the supplied
 // normal opened view and never substitutes this predicate for provenance.
 if(!dataRows(own(player,'heroes'))?.some(h=>
   carryRows(h)?.some(s=>specs.get(s.skillId)?.[0]===actorId(h))))return null
 const token=Object.freeze({})
 let original=null
 try {original=bytes?read(bytes):view}catch{}
 offered.set(token,{player,selected,view,original,id:own(player,'reportId'),side:own(player,'side')})
 return token
}
function againstOffer(actor,player,source,spec){
 const token=offered.get(source)
 if(!token)return !!authenticated(actor,player,source,spec)
 const {id,side,view,original}=token
 // Read these own data fields before invoking the older envelope
 // helpers, which assume ordinary decoded reports rather than accessors.
 if(!original||own(player,'reportId')!==id||own(player,'side')!==side||
    [view,original].some(r=>own(r,'id')!==id||own(r,'type')!==8||own(r,'version')!==8)||
    !standaloneOpeningSource(player,view,original)||!isOriginalPlayerBattle(view,original))return false
 for(const p of new Set([player,token.player,token.selected])){
  if(own(p,'reportId')!==id||own(p,'side')!==side)return false
  const h=dataRows(own(p,'heroes'))?.find(x=>actorId(x)===spec.id),s=selectedSpec(h,p)
  if(!s||s.skill!==spec.skill||s.weapon!==spec.weapon||!sameRows(s.rows,spec.rows))return false
  const index=authenticated(h,p,view,s)
  if(!index||authenticated(h,p,original,s)!==index)return false
 }
 return true
}
export function admitsFixedEwRule(player,actor,opts,side,exactSkill){
 try{
  const spec=selectedSpec(actor,player)
  if(!spec||(exactSkill!==undefined&&exactSkill!==spec.skill))return false
  const options=['openedReports','fixedEwAdmissionReports']
  for(const key of options){
   if(opts&&key in opts&&!Object.hasOwn(Object.getOwnPropertyDescriptor(opts,key)??{},'value'))return false
   const list=own(opts,key)
   if(list==null)continue
   if(!Array.isArray(list)||list.length!==2)return false
   if(side in list&&!Object.hasOwn(Object.getOwnPropertyDescriptor(list,side)??{},'value'))return false
   const source=own(list,side)
   if(source!=null&&!againstOffer(actor,player,source,spec))return false
  }
  return true
 }catch{return false}
}
