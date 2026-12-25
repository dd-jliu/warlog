// V4.1-only bounded Lucius aid link. Preserve the fitted multi-holder proxy
// when recipient ordering cannot be established; only a sole living regular
// holder with no competing target support can receive the linked grant.
import {heroSkills} from './dict/heroskills.js'
import {weaponSkillCaps} from './dict/weaponcaps.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {loadoutOf} from './sim4.js'
import {skillOf} from './skillmodel.js'
import {makeEwActorOrigin} from './sim41-ew-actor-origin.js'
import {luciusAidOpeningCandidate} from './lucius-aid-hp-proof.js'
const HERO=50021,PARENT=502145,KIND='lucius-aid-own-second-basic'
const ruleFor=w=>Number.isSafeInteger(w)&&w>=1&&w<=30?
  {child:w===30?502190:502180,marker:w===30?502123:502121,history:w===30?18715:21200,
    team:w===30?502165:w>=10?502155:502115}:null
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const good=n=>Number.isFinite(n)&&n>0
const one=(xs,id)=>{const a=xs.filter(x=>x?.id===id);return a.length===1?a[0]:null}
const catalog=new Map((heroSkills[HERO]?.skills??[]).map(d=>[d.id,d]))
const p=catalog.get(PARENT)
const sourceOK=p?.g===502140&&p.s===5&&p.nr===26&&p.na===1&&p.at===1&&p.iv===1000&&p.cd===1000&&
  [1,30].every(w=>{const r=ruleFor(w),d=catalog.get(r.child);return d?.g===r.child&&d.ml===1&&d.at===2&&
    d.tt===6&&(!Object.hasOwn(d,'pv')||Number(d.pv)===8)&&d.tp===502140&&d.tg===502140&&d.iv===1000&&
    d.cd===1000&&d.bf===String(r.marker)})
export const isLuciusAidParentCarry=h=>own(h,'id')===HERO&&own(h,'star')===26&&!!ruleFor(own(h,'weapon'))&&
  Array.isArray(own(h,'skills'))&&h.skills.some(s=>own(s,'skillId')===ruleFor(h.weapon).child)
// All expected non-parent families at exact EW stage must corroborate the
// carry. Only the exact five-star basic may be absent; no lower-star borrow.
function allowed(rows,ew){
 const r=ruleFor(ew),cap=weaponSkillCaps[ew]
 if(!r||!Number.isSafeInteger(cap)||!Array.isArray(rows))return false
 const core=[PARENT,r.team,502125,502135],extra=[r.child,...(ew>=20?[502170]:[])]
 const count=core.length+extra.length
 if(![count,count-1].includes(rows.length))return false
 const ids=new Set(),slots=new Set()
 for(let i=0;i<rows.length;i++){
  const row=own(rows,i),id=own(row,'skillId'),lv=own(row,'skillLv'),slot=own(row,'slot'),c=core.indexOf(id)
  if(!Number.isSafeInteger(slot)||!Number.isSafeInteger(lv)||lv<1||ids.has(id)||slots.has(slot))return false
  if(c>=0?(slot!==c+1||lv>(c===3?1:cap)):(!extra.includes(id)||lv!==1||slot<5||slot>count))return false
  ids.add(id);slots.add(slot)
 }
 return [...core.slice(1),...extra].every(id=>ids.has(id))
}
// Parent-module private mint. No exported direct receipt writer. Opening
// proof needs the actual current existing browser handle and legal carried parent.
const openingReceipts=new WeakMap()
function checkOpening(handle,context,player,view,opened,selected){
 const result=luciusAidOpeningCandidate(context,player,view,opened,selected)
 if(!result)return null // all known identity checks BEFORE existing scope accesses
 const scope=origin.negativeScope(player,handle)
 return scope?.ids.includes(PARENT)?result:null
}
function recordOpening(handle,context,player,view,opened,selected){
 if(checkOpening(handle,context,player,view,opened,selected))openingReceipts.set(player,{handle,context,view,opened,selected})
}
const origin=makeEwActorOrigin({heroId:HERO,sourceOK,candidate:isLuciusAidParentCarry,allowed,proofOnlyWitness:recordOpening})
export function luciusAidParentReport(player,view,bytes,selected=player,context=null){
 openingReceipts.delete(player)
 return origin.attest(player,view,bytes,selected,context)
}
export function luciusAidOpeningHpProof(player,handle){
 try{const r=openingReceipts.get(player)
 if(!r||r.handle!==handle)return null
 const result=checkOpening(r.handle,r.context,player,r.view,r.opened,r.selected)
 if(!result)openingReceipts.delete(player)
 return result
 }catch{openingReceipts.delete(player);return null}
}
const authorized=new WeakMap()
const sameMap=(a,b)=>a instanceof Map&&b instanceof Map&&a.size===b.size&&[...a].every(([k,v])=>Object.is(b.get(k),v))
const sameValues=(a,b)=>a&&b&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&Object.is(a[k],b[k]))
function normal(s,n){
 return [s,n].every(x=>x?.id===PARENT&&x.at===1000&&x.every===1000&&good(x.ratio)&&x.enemyCount===1&&x.shield===null&&Array.isArray(x.buffs)&&x.buffs.length===0)&&
 s.ratio===n.ratio&&s.rule===n.rule&&s.gorilla===n.gorilla&&sameValues(s.slots,n.slots)&&sameValues(s.state,n.state)
}
function aid(s,n,r){
 const row=skillOf(r.child),stock=row?.shields,marker=row?.buffs?.[r.marker]
 if(row?.heroes?.length!==1||row.heroes[0]!==HERO||!stock||!marker||stock.n!==marker.n||!good(stock.n)||
    Object.keys(marker.effects??{}).length!==0||Object.keys(row.buffs??{}).length!==1||
    stock.durationMs!==marker.durationMs||![3000,r.history].includes(stock.durationMs))return false
 if(![s,n].every(x=>x?.id===r.child&&x.at===2000&&x.every===1000&&x.ratio===0&&x.enemyCount===0&&x.rule===null&&x.gorilla===0&&
   Object.keys(x.slots??{}).length===0&&Array.isArray(x.buffs)&&x.buffs.length===0&&x.shield&&
   x.shield.perCast===stock.perCast&&x.shield.perAttack===stock.perAttack&&good(x.shield.perCast)&&good(x.shield.perAttack)))return false
 return s.shield.every===3000&&[3000,r.history].includes(n.shield.every)&&sameValues(s.state,n.state)&&
   sameMap(s.shield.slots,n.shield.slots)&&s.shield.total===n.shield.total&&s.shield.slots.size===5&&
   [...s.shield.slots].every(([k,w])=>Number.isSafeInteger(k)&&k>=1&&k<=5&&good(w)&&w===stock.slots[k])&&
   [...s.shield.slots.values()].reduce((sum,w)=>sum+w,0)===s.shield.total
}
export function armLuciusAidParent(player,proof,team){
 try{
   if(!Array.isArray(team))return null
   for(const u of team)if(u?.id===HERO)authorized.delete(u)
   if(!player||!proof)return null
   const scope=origin.negativeScope(player,proof),u=scope&&team[scope.slot-1],raw=scope&&player.heroes[scope.slot-1]
   if(!u||u.id!==HERO||u.army!=='air'||u.gorilla!==false||u.target===false||u.slot!==scope.slot||u.hp!==raw.hp||
      !good(u.hp)||!good(u.attack)||!Array.isArray(u.skills))return null
   const r=ruleFor(scope.ew),has=scope.ids.includes(PARENT),native=loadoutOf(raw)
   const c=one(u.skills,r.child),n=one(native,r.child),parent=one(u.skills,PARENT),pn=one(native,PARENT)
   if(!aid(c,n,r)||u.skills.filter(s=>catalog.get(s?.id)?.na===1).length!==Number(has)||
      (has&&!normal(parent,pn))||(!has&&(parent||pn)))return null
   authorized.set(u,{child:c,nativeChild:n,parent,nativeParent:pn,rule:r,hp:u.hp,slot:u.slot,attack:u.attack})
   return {kind:KIND,slot:u.slot,heroId:HERO,skillId:PARENT,children:[r.child],weapon:scope.ew,parentScheduled:has,
     evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328'}
 }catch{return null}
}
// Recheck the mutable lineup, including the exact native payload, before use.
export function luciusAidParentLink(u){
 try{
  const v=authorized.get(u)
  if(!v||u.id!==HERO||u.army!=='air'||u.gorilla!==false||u.target===false||u.hp!==v.hp||u.slot!==v.slot||
     u.attack!==v.attack||!Array.isArray(u.skills)||one(u.skills,v.rule.child)!==v.child||
     u.skills.filter(s=>catalog.get(s?.id)?.na===1).length!==Number(!!v.parent)||
     !aid(v.child,v.nativeChild,v.rule))return null
  return !v.parent||one(u.skills,PARENT)===v.parent&&normal(v.parent,v.nativeParent)?v:null
 }catch{return null}
}
// Called only with the current scheduler's own side, not assumed opening HP.
// Other living regular heroes or a live target-bearing support are ambiguous.
export function soleLuciusAidHolder(team,hp,heroCount,owner){
 if(!Number.isSafeInteger(owner)||owner<0||owner>=heroCount||!(hp[owner]>0))return false
 return team.every((u,k)=>k===owner||u.target===false||!(hp[k]>0))
}
export const isLuciusAidParentReceipt=x=>{
 const r=ruleFor(x?.weapon)
 return !!r&&x.kind===KIND&&x.heroId===HERO&&x.skillId===PARENT&&[0,1].includes(x.side)&&
   Number.isSafeInteger(x.slot)&&x.slot>=1&&x.slot<=5&&Array.isArray(x.children)&&x.children.length===1&&
   own(x.children,0)===r.child&&typeof x.parentScheduled==='boolean'&&x.evidence==='skill-table-estimate'&&
   x.reportVerified===false&&x.sourceVersion==='1.0.328'
}
export function luciusAidParentNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 const text={
  en:['If Lucius is the sole living regular holder and no targetable support competes, his own every second completed normal attack grants the existing 3-second fitted aid shield. Other lineups retain the estimated shield forecast.','No independent aid shield is scheduled for a verified carry without its normal attack.'],
  de:['Ist Lucius der einzige lebende reguläre Empfänger ohne konkurrierende Zieleinheit, gewährt jeder zweite ausgeführte Standardangriff seinen bisherigen geschätzten 3-Sekunden-Hilfsschild. Sonst bleibt der bisherige Schätzwert.','Ohne verifizierten Standardangriff wird kein eigenständiger Hilfsschild eingeplant.'],
  zh:['仅当 Lucius 为唯一存活常规受益英雄且无存活可被攻击的支援单位时，每完成两次自身普攻触发已有的三秒辅助护盾估算。其他阵容保留原护盾估算。','已核对携带列表没有对应普攻，不再独立触发辅助护盾。']
 }
 return (xs??[]).filter(isLuciusAidParentReceipt).map(x=>'AB'[x.side]+' '+(heroes[HERO]?.[l]??heroes[HERO]?.name)+' · '+
  skillName(x.children[0],l).replace(/<[^>]*>/g,'').trim()+': '+text[l][x.parentScheduled?0:1])
}
