// WL490 proof-only. No simulator import, new read, live maximum, target choice,
// scheduled action, or serialized field. Only a future independently reviewed
// handler could consume this authenticated opening receipt.
import {hasNoncombinedOpening,isOriginalPlayerBattle,sameLuciusAidReportOrigin} from './read.js'
import {currentLuciusAidHpSelection} from './players.js'
import {originalOpeningActorLevel} from './opening-wire.js'
import {agreesLuciusAidHpWire,hasLuciusAidHpWireWitness,luciusAidOriginalOpeningHp} from './lucius-aid-hp-wire.js'
const BAD=Symbol('non-data')
const plain=x=>x!==null&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype
const own=(x,k)=>{if(!x||typeof x!=='object')return BAD;const d=Object.getOwnPropertyDescriptor(x,k);return d?(Object.hasOwn(d,'value')?d.value:BAD):undefined}
const integer=x=>Number.isSafeInteger(x)&&x>=0
const primitive=x=>x===undefined||x===null||typeof x==='string'||typeof x==='boolean'||typeof x==='number'&&Number.isFinite(x)
function array(x,length=null,limit=512){
 if(!Array.isArray(x)||Object.getPrototypeOf(x)!==Array.prototype)return null
 const n=own(x,'length')
 if(!integer(n)||n>limit||(length!==null&&length!==n)||Reflect.ownKeys(x).length!==n+1)return null
 const a=[]
 for(let i=0;i<n;i++){const d=Object.getOwnPropertyDescriptor(x,String(i));if(!d||!Object.hasOwn(d,'value'))return null;a.push(d.value)}
 return a
}
const keys={skills:['slot','skillId','skillLv'],gear:['equipId','equipLv','promote'],effects:['effectId','value'],strength:['slot','lv']}
function records(x,kind){
 const items=array(x),out=[]
 if(!items)return null
 for(const item of items){
  if(!plain(item))return null
  const p=keys[kind].map(k=>own(item,k))
  if(p.some(v=>!primitive(v)))return null
  if(kind==='skills'&&(!p.every(integer)||p[1]<=0||p[2]<=0))return null
  if(kind==='gear'&&(!integer(p[0])||!integer(p[1])||p[0]<=0||p[2]!==undefined&&!integer(p[2])))return null
  if(kind==='effects'&&(!integer(p[0])||p[0]<=0||typeof p[1]!=='number'||!Number.isFinite(p[1])))return null
  if(kind==='strength'&&!p.every(integer))return null
  out.push(p)
 }
 return out
}
function hint(h){
 const v=own(h,'reportHp')
 if(!plain(v)||Reflect.ownKeys(v).length!==2)return null
 const p=[own(v,'opening'),own(v,'max')]
 return p.every(x=>typeof x==='string'&&/^(?:0|[1-9][0-9]{0,15})$/.test(x)&&integer(Number(x)))&&
  Number(p[0])===own(h,'hp')&&Number(p[1])>0&&Number(p[0])<=Number(p[1])?p:null
}
function projectedSoldiers(h){
 const s=own(h,'soldiers')
 if(s===undefined)return undefined
 if(Array.isArray(s)){
  const rows=array(s);if(!rows)return BAD
  let n=0
  for(const x of rows){const a=typeof x==='number'?x:own(x,'total');if(!Number.isSafeInteger(a)||a<0)return BAD;n+=a}
  return Number.isSafeInteger(n)?n>0?n:undefined:BAD
 }
 return Number.isFinite(s)&&s>0?s:BAD
}
function projectHero(h){
 if(!plain(h))return null
 const scalar=['id','level','star','weapon','hp'].map(k=>own(h,k))
 if(!scalar.every(integer)||scalar[0]<=0||scalar[1]<=0||scalar[2]<=0)return null
 const hp=hint(h),skills=records(own(h,'skills'),'skills'),gear=records(own(h,'gear'),'gear'),effects=records(own(h,'effects'),'effects'),
  wp=own(h,'wp'),strength=records(own(h,'weaponStrengthen'),'strength')
 if(!hp||!skills?.length||!gear||!effects||!strength||wp!==undefined&&!integer(wp))return null
 const soldiers=projectedSoldiers(h)
 if(soldiers===BAD)return null
 return [...scalar,hp,skills,gear,effects,wp,strength,soldiers]
}
function roster(x){
 const list=array(x,5),rows=list?.map(projectHero)
 return rows?.every(Boolean)&&new Set(rows.map(r=>r[0])).size===5?rows:null
}
const equal=(a,b)=>Array.isArray(a)&&Array.isArray(b)?a.length===b.length&&a.every((v,i)=>equal(v,b[i])):Object.is(a,b)
function originalHero(report,side,slot,row){
 const sides=array(own(report,'sides'),2),s=sides?.[side],hs=array(own(s,'heroes'),5),units=array(own(report,'units'),10)
 if(!s||!hs||!units||own(s,'npc')!==false||own(s,'monster')!==0)return null
 const h=hs[slot-1],project=projectHero(h),idx=side*5+slot
 const matches=units.filter(u=>own(u,'index')===idx),u=matches[0]
 if(!project||matches.length!==1||!plain(u)||!plain(h)||own(h,'unitIndex')!==idx||own(h,'maxHp')!==row.max||
    own(u,'unitType')!==1||own(u,'heroId')!==row.id||own(u,'hp')!==row.opening||own(u,'maxHp')!==row.max||
    own(u,'level')!==row.level||own(u,'rankLv')!==row.rank||own(u,'weapon')!==row.weapon||
    own(u,'awakenLv')!==0||own(u,'summonId')!==0||
    project[0]!==row.id||project[1]!==row.level||project[2]!==row.rank||project[3]!==row.weapon||
    project[4]!==row.opening||!equal(project[5],[String(row.opening),String(row.max)])||
    project[9]!== (row.weaponPower===null?undefined:row.weaponPower)||
    !Object.is(project[9],own(u,'wp'))||!equal(project[10],records(own(u,'weaponStrengthen'),'strength')))return null
 const actor=row.actor
 if(actor.skillCarry?.status!=='present'||!equal(project[6],records(actor.skillCarry.rows,'skills'))||
    !equal(project[6],records(own(u,'skills'),'skills'))||
    !equal(project[7],records(actor.projection.gear,'gear'))||
    !equal(project[8],records(actor.projection.effects,'effects'))||
    !equal(project[8],records(own(u,'effects'),'effects')))return null
 return project
}
// Non-authoritative opening values, only after trusted creation lineage. The
// existing parent module alone can register/retrieve a current opaque receipt.
export function luciusAidOpeningCandidate(context,prepared,view,opened,selected){
 try{
  const source=currentLuciusAidHpSelection(context,prepared,selected)
  if(!source||!sameLuciusAidReportOrigin(source,view)||!sameLuciusAidReportOrigin(view,opened))return null
  // All object graphs above are known to their actual creation modules and
  // have been checked by identity before any reflection below.
  const reportId=own(selected,'reportId'),side=own(selected,'side'),projection=roster(own(prepared,'heroes'))
  if(!projection||projection.filter(x=>x[0]===50021).length!==1||
    own(view,'id')!==reportId||own(opened,'id')!==reportId||own(view,'type')!==8||own(opened,'type')!==8||
    own(view,'version')!==8||own(opened,'version')!==8||!hasNoncombinedOpening(opened)||
    !isOriginalPlayerBattle(view,opened)||!agreesLuciusAidHpWire(view,opened))return null
  for(const p of [selected,prepared])if(own(p,'gorilla')!=null||own(p,'droneUnit')!=null)return null
  const all=[]
  for(let j=0;j<2;j++)for(let k=1;k<=5;k++){
   const h=array(own(array(own(opened,'sides'),2)?.[j],'heroes'),5)?.[k-1]
   const who={reportId,side:j,slot:k,heroId:own(h,'id')},row=luciusAidOriginalOpeningHp(opened,reportId,j,k,who.heroId)
   if(!row||originalOpeningActorLevel(opened,who)!==row.level)return null
   const p=originalHero(opened,j,k,row),q=originalHero(view,j,k,row),r=originalHero(source,j,k,row)
   if(!p||!q||!r||!equal(p,q)||!equal(p,r)||(j===side&&!equal(p,projection[k-1])))return null
   if(j===side)all.push(Object.freeze({slot:k,heroId:row.id,openingHp:row.opening,maxHp:row.max}))
  }
  return Object.freeze({kind:'lucius-aid-original-opening-hp',rows:Object.freeze(all)})
 }catch{return null}
}
