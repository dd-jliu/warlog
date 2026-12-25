// Carlie's existing Inferno Blaze II follow-up can be issued by her own tactic.
// Pinned 1.0.328: generic AND PvP trigger 6; triggerParam=501950. Do not copy
// this interpretation to heroes whose PvP trigger differs, or to the 501922 grant.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {loadoutOf} from './sim4.js'
import {makeEwActorOrigin} from './sim41-ew-actor-origin.js'
import {carlieLowStarNotes} from './sim41-carlie-low-star.js'

const HERO=50019,PARENT=501955,CHILD=501961,KIND='carlie-followup-parent'
const links=new WeakMap()
const def=id=>heroSkills[HERO]?.skills?.find(s=>s.id===id)
const child=def(CHILD),parent=def(PARENT)
// The pinned 1.0.328 source has PvP trigger 6; the shipped compact row lacks
// its optional pv field. Reject an explicitly different future value.
const sourceOK=child?.g===CHILD&&child.ml===1&&child.tt===6&&(!Object.hasOwn(child,'pv')||child.pv===6)&&child.tp===501950&&child.tg===501950&&
 child.at===1&&child.bf==='501922'&&parent?.g===501950&&parent.s===5&&parent.nr===26
export const hasCarlieFollowup=h=>h?.id===HERO&&h.star===26&&Number.isInteger(h.weapon)&&h.weapon>=10&&h.weapon<=30&&Array.isArray(h.skills)&&h.skills.some(s=>s?.skillId===CHILD)
const core=[501905,PARENT,501945,501935]
function carryAllowed(rows,ew) {
 if(!Array.isArray(rows)||!rows.length||new Set(rows.map(r=>r.slot)).size!==rows.length||
  new Set(rows.map(r=>r.skillId)).size!==rows.length)return false
 const extras=[501960,CHILD,...(ew>=20?[501962]:[]),...(ew===30?[501963]:[])]
 return rows.some(r=>r.skillId===CHILD)&&rows.every(r=>{
  if(!Number.isSafeInteger(r.slot)||!Number.isSafeInteger(r.skillLv)||r.skillLv<1)return false
  const k=core.indexOf(r.skillId)
  return k<0 ? extras.includes(r.skillId)&&r.slot>=5&&r.slot<=8&&r.skillLv===1
   : r.slot===k+1&&r.skillLv<=(k===3?1:30+Math.floor(ew/3))
 })
}
// The shared gate authenticates a carried actor; it never creates a Carlie action.
// A matching report ID alone cannot authorize an enhanced or a plain cached view.
const origin=makeEwActorOrigin({heroId:HERO,sourceOK,candidate:hasCarlieFollowup,allowed:carryAllowed})
export const carlieFollowupReport=origin.attest
// Fail closed if a selected source or its cached display becomes malformed.
export function linkCarlieFollowup(p,proof,team) {
 try { return linkFor(p,proof,team) } catch { return null }
}
function linkFor(p,proof,team){
 if(!Array.isArray(team))return null
 // Retained scratch lineups may be rebound. A failed second proof must not retain
 // an old authorization for this hero.
 for(const actor of team)if(actor?.id===HERO)links.delete(actor)
 if(!p||!proof)return null
 const scope=origin.negativeScope(p,proof),u=scope&&team[scope.slot-1]
 if(!scope||u?.id!==HERO||u.army!=='air'||u.gorilla!==false||u.slot!==scope.slot||u.hp!==p.heroes[scope.slot-1].hp)return null
 if(!Array.isArray(u.skills))return null
 for(let i=0;i<u.skills.length;i++)if(!Object.hasOwn(u.skills,i)||!Object.hasOwn(u.skills[i]??{},'id'))return null
 const slots=id=>u.skills.flatMap((s,i)=>s.id===id?[i]:[]), parents=slots(PARENT), children=slots(CHILD)
 if(children.length!==1||parents.length!==(scope.ids.includes(PARENT)?1:0))return null
 // Compare against the actual selected level's untouched native action. Timing may change;
 // target weights, Gorilla share, ratio, mitigation normalization and payload may not.
 const native=loadoutOf(p.heroes[scope.slot-1])
 const same=(a,b)=>a&&b&&Object.keys(a).length===Object.keys(b).length&&
   Object.keys(a).every(k=>Object.hasOwn(b,k)&&Object.is(a[k],b[k]))
 const stock=(s,id)=>{
   const n=native.find(row=>row.id===id)
   return n&&s?.id===id&&[s,n].every(x=>x.at===9090&&x.every===9090&&x.shield===null&&
     Array.isArray(x.buffs)&&x.buffs.length===0&&x.rule===null&&
     (id===CHILD?x.enemyCount===1&&x.ratio===1.7236:x.enemyCount===6&&Number.isFinite(x.ratio)&&x.ratio>0))&&
     s.ratio===n.ratio&&s.gorilla===n.gorilla&&same(s.slots,n.slots)&&same(s.state,n.state)
 }
 if(!stock(u.skills[children[0]],CHILD)||(parents.length&&!stock(u.skills[parents[0]],PARENT)))return null
 links.set(u,{parent:parents[0]??-1,children:new Set(children)})
 return {kind:KIND,slot:u.slot,heroId:HERO,skillId:PARENT,children:[CHILD],weapon:scope.ew,parentScheduled:parents.length===1,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328'}
}
export const carlieFollowupLink=unit=>links.get(unit)
const receiptKeys=['kind','heroId','side','slot','skillId','children','parentScheduled','weapon','evidence','reportVerified','sourceVersion']
export const isCarlieFollowupReceipt=x=>x&&typeof x==='object'&&receiptKeys.every(k=>Object.hasOwn(x,k))&&x.kind===KIND&&x.heroId===HERO&&[0,1].includes(x.side)&&Number.isSafeInteger(x.slot)&&
 x.slot>=1&&x.slot<=5&&x.skillId===PARENT&&Array.isArray(x.children)&&x.children.length===1&&Object.hasOwn(x.children,0)&&x.children[0]===CHILD&&typeof x.parentScheduled==='boolean'&&
 Number.isInteger(x.weapon)&&x.weapon>=10&&x.weapon<=30&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&x.sourceVersion==='1.0.328'
export function carlieFollowupNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (xs??[]).filter(isCarlieFollowupReceipt).map(x=>{
  const text=x.parentScheduled
   ?{en:'The follow-up shot waits for Carlie’s own tactic (skill-table estimate).',de:'Der Folgeschuss wartet auf Carlies eigene Taktik (Schätzung aus der Skilltabelle).',zh:'追加攻击在卡莉自己的战技释放后触发（按技能表估算）。'}[l]
   :{en:'No follow-up shot: Carlie’s own tactic is absent (skill-table estimate).',de:'Kein Folgeschuss: Carlies eigene Taktik fehlt (Schätzung aus der Skilltabelle).',zh:'未安排追加攻击：卡莉没有携带对应战技（按技能表估算）。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+skillName(CHILD,l)+': '+text
 }).concat(carlieLowStarNotes(xs,l))
}
