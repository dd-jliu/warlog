// Murphy EW30 Power Armor: declaration only. The child currently has no
// consumable combat payload. Its original no-op clock remains in the RNG draw;
// publishing that clock as a cast is what is corrected (see the Alpha core).
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {loadoutOf} from './sim4.js'
import {makeEwActorOrigin} from './sim41-ew-actor-origin.js'

const HERO=50006,PARENT=500655,CHILD=500663,KIND='murphy-tactic-declaration'
const def=id=>heroSkills[HERO]?.skills?.find(s=>s.id===id)
const child=def(CHILD),parent=def(PARENT)
const sourceOK=child?.g===CHILD&&child.ml===1&&child.tt===6&&
  (!Object.hasOwn(child,'pv')||child.pv===6)&&child.tp===500650&&child.tg===500650&&child.at===2&&child.bf==='500641'&&
  parent?.g===500650&&parent.s===5&&parent.nr===26&&parent.at===2&&parent.bf==='500615'
const cores=[500645,PARENT,500625,500635],extras=[500662,CHILD,500664]
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
export const isMurphyTacticCarry=h=>own(h,'id')===HERO&&own(h,'star')===26&&own(h,'weapon')===30&&
  Array.isArray(own(h,'skills'))&&h.skills.some(s=>own(s,'skillId')===CHILD)
// Ordinary five-star replacement family only. The sole supported missing row
// is the exact parent (so a positively carried child cannot cast by itself).
function allowed(rows,ew) {
  if(ew!==30||!Array.isArray(rows)||![6,7].includes(rows.length))return false
  const ids=new Set(),slots=new Set()
  for(let i=0;i<rows.length;i++){
    const r=own(rows,i),id=own(r,'skillId'),lv=own(r,'skillLv'),slot=own(r,'slot'),c=cores.indexOf(id)
    if(!Number.isSafeInteger(slot)||!Number.isSafeInteger(lv)||lv<1||ids.has(id)||slots.has(slot))return false
    if(c>=0 ? (slot!==c+1||lv>(c===3?1:40)) : (!extras.includes(id)||lv!==1||slot<5||slot>7))return false
    ids.add(id);slots.add(slot)
  }
  return [...cores.filter(id=>id!==PARENT),...extras].every(id=>ids.has(id))
}
const origin=makeEwActorOrigin({heroId:HERO,sourceOK,candidate:isMurphyTacticCarry,allowed})
export const murphyTacticReport=origin.attest
const authorized=new WeakMap()
const empty=o=>o&&[Object.prototype,null].includes(Object.getPrototypeOf(o))&&Reflect.ownKeys(o).length===0
const exactClock=s=>s?.at===9090&&s.every===9090&&s.ratio===0&&s.enemyCount===0&&s.shield===null&&
  s.rule===null&&s.gorilla===0&&empty(s.slots)
const one=(xs,id)=>{const a=xs.filter(x=>x?.id===id);return a.length===1?a[0]:null}
const inert=s=>exactClock(s)&&s.id===CHILD&&Array.isArray(s.buffs)&&s.buffs.length===0
const copyMap=(a,b)=>a instanceof Map&&b instanceof Map&&a.size===b.size&&[...a].every(([k,v])=>Object.is(b.get(k),v))
function safeParent(s,n,lv) {
  if(![s,n].every(x=>exactClock(x)&&x.id===PARENT&&Array.isArray(x.buffs)&&x.buffs.length===1))return false
  const a=s.buffs[0],b=n.buffs[0]
  if(![a,b].every(x=>x?.id===500615&&x.onEnemy===false&&x.effects instanceof Map&&x.effects.size===1&&x.effects.get(76051)>0))return false
  // Existing measured parent and independently supported Alpha window/amount
  // remain untouched. Unknown selector, clock or effect changes must abstain.
  return a.count===b.count&&a.selfWeight===b.selfWeight&&copyMap(a.slots,b.slots)&&
    (a.every===b.every&&copyMap(a.effects,b.effects)||
      lv===40&&a.every===8000&&b.every===26280&&b.effects.get(76051)===.311&&[.311,.320].includes(a.effects.get(76051)))
}
export function armMurphyDeclaration(p,proof,team) {
  try {
    if(!Array.isArray(team))return null
    for(const a of team)if(a?.id===HERO)authorized.delete(a)
    if(!proof||!p)return null
    const scope=origin.negativeScope(p,proof),u=scope&&team[scope.slot-1],raw=scope&&p.heroes[scope.slot-1]
    if(!u||u.id!==HERO||u.army!=='tank'||u.gorilla!==false||u.target===false||u.slot!==scope.slot||u.hp!==raw.hp||!Array.isArray(u.skills))return null
    for(let i=0;i<u.skills.length;i++)if(!own(u.skills,i)||!Number.isSafeInteger(own(u.skills[i],'id')))return null
    const native=loadoutOf(raw),c=one(u.skills,CHILD),pRow=one(u.skills,PARENT),has=scope.ids.includes(PARENT)
    const n=one(native,PARENT),lv=raw.skills.find(s=>s.skillId===PARENT)?.skillLv
    if(!inert(c)||!inert(one(native,CHILD))||u.skills.filter(s=>s.id===PARENT).length!==Number(has)||
       (has&&!safeParent(pRow,n,lv)))return null
    authorized.set(u,{child:c,parent:pRow,template:n,lv,slot:u.slot,hp:u.hp})
    return {kind:KIND,slot:u.slot,heroId:HERO,skillId:PARENT,children:[CHILD],weapon:30,parentScheduled:has,
      evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328'}
  } catch {return null}
}
// A scratch lineup can be reused by tooling. Never turn a later positive
// damage/buff payload into a hidden event based on an earlier no-op receipt.
export function murphyDeclarationLink(u){
  try {
    const v=authorized.get(u)
    if(!v||u.id!==HERO||u.army!=='tank'||u.gorilla!==false||u.target===false||u.slot!==v.slot||u.hp!==v.hp||!Array.isArray(u.skills))return null
    for(let i=0;i<u.skills.length;i++)if(!own(u.skills,i)||!Number.isSafeInteger(own(u.skills[i],'id')))return null
    return inert(v.child)&&one(u.skills,CHILD)===v.child&&
      u.skills.filter(s=>s.id===PARENT).length===Number(!!v.parent)&&
      (!v.parent||one(u.skills,PARENT)===v.parent&&safeParent(v.parent,v.template,v.lv))?v:null
  } catch {return null}
}
const receiptKeys=['kind','heroId','side','slot','skillId','children','parentScheduled','weapon','evidence','reportVerified','sourceVersion']
export const isMurphyDeclaration=x=>x&&typeof x==='object'&&receiptKeys.every(k=>Object.hasOwn(x,k))&&x.kind===KIND&&x.heroId===HERO&&[0,1].includes(x.side)&&
  Number.isSafeInteger(x.slot)&&x.slot>=1&&x.slot<=5&&x.skillId===PARENT&&x.weapon===30&&
  Array.isArray(x.children)&&x.children.length===1&&own(x.children,0)===CHILD&&typeof x.parentScheduled==='boolean'&&
  x.evidence==='skill-table-estimate'&&x.reportVerified===false&&x.sourceVersion==='1.0.328'
export function murphyDeclarationNotes(xs,lang) {
  const l=['en','de','zh'].includes(lang)?lang:'en'
  const text={
    zh:["模拟中，墨菲每次亲自施放战技且确实为本方存活常规英雄施加防护时，计一次后续触发（不是每名受益者各计一次）。这只是模拟中的判定；不模拟减伤层的施加或消耗。依据技能表估算（1.0.328），未经实战战报验证。","没有携带对应战技，不单独记后续触发。依据技能表估算（1.0.328），未经实战战报验证；不模拟减伤层的施加或消耗。"],
    en:["One follow-up is counted when Murphy's own simulated tactic cast grants protection to a living regular hero on his side (not once per recipient). This is a simulation-only condition; charge application and consumption are not simulated. Skill-table estimate (1.0.328), not verified in battle reports.","No independent follow-up is counted: Murphy did not carry its parent tactic. Skill-table estimate (1.0.328), not verified in battle reports; charge application and consumption are not simulated."],
    de:["Im Modell zählt ein Folgeeffekt pro eigenem Taktikeinsatz, der einem lebenden regulären Helden auf Murphys Seite Schutz gewährt (nicht je Empfänger). Das ist nur eine Modellbedingung; Vergabe und Verbrauch von Ladungen werden nicht simuliert. Fertigkeitstabellen-Schätzung (1.0.328), nicht durch Kampfberichte bestätigt.","Ohne die zugehörige Taktik von Murphy wird kein eigenständiger Folgeeffekt gezählt. Fertigkeitstabellen-Schätzung (1.0.328), nicht durch Kampfberichte bestätigt; Vergabe und Verbrauch von Ladungen werden nicht simuliert."]
  }
  const label=skillName(CHILD,l).replace(/<[^>]*>/g,'').trim()
  return (xs??[]).filter(isMurphyDeclaration).map(x=>'AB'[x.side]+' '+(heroes[HERO]?.[l]??heroes[HERO]?.name)+' · '+label+': '+text[l][x.parentScheduled?0:1])
}
