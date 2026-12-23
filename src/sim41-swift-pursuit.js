// Swift's explicitly carried Winning Pursuit components share a source parent, not a clock.
// Source-estimated ordering only. No new damage model, target selector or Burn handling.
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {heroSkills} from './dict/heroskills.js'
import {hasNoncombinedOpening,read} from './read.js'
import {originalOpeningWire,originalOpeningActorLevel} from './opening-wire.js'
import {standaloneOpeningSource,contradictsBoundOpening} from './gorilla-entry-source.js'

const HERO=50015,PARENT=501555,STATE=501562,SHOT=501561,KIND='swift-pursuit-parent'
const links=new WeakMap()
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
const source=heroSkills[HERO]?.skills??[]
const def=id=>source.find(s=>s.id===id)
const sourceOK=[STATE,SHOT].every(id=>def(id)?.g===id&&def(id)?.tt===6&&def(id)?.tp===501550&&def(id)?.tg===501550)&&
 def(STATE).at===2&&def(STATE).bf==='501515|501521'&&def(SHOT).at===1&&def(SHOT).oc==='7'&&
 def(SHOT).op==='501520'&&def(PARENT)?.g===501550&&def(PARENT)?.s===5

export const isSwiftPursuitCarry=h=>h?.id===HERO&&Number.isInteger(h.weapon)&&h.weapon>=10&&h.weapon<=30&&
 h.star===26&&Array.isArray(h.skills)&&h.skills.some(s=>s?.skillId===STATE||s?.skillId===SHOT)

// The report may omit a modeled parent; in that case no present child invents one.
// Never add an unobserved skill. Core and supplemental IDs are not inferred from list length.
function allowed(rows,ew) {
 if(!Array.isArray(rows)||!rows.length||new Set(rows.map(r=>r.slot)).size!==rows.length||
    new Set(rows.map(r=>r.skillId)).size!==rows.length)return false
 const core=[501545,PARENT,501525,501535]
 const ids=[...core,STATE,...(ew>=20?[501560]:[]),...(ew===30?[SHOT]:[])]
 return rows.every(r=>ids.includes(r.skillId)&&Number.isSafeInteger(r.slot)&&r.slot>=1&&
  (core.includes(r.skillId)?r.slot===core.indexOf(r.skillId)+1:(r.slot>=5&&r.slot<=7))&&
  Number.isSafeInteger(r.skillLv)&&r.skillLv>=1&&r.skillLv<=(core.includes(r.skillId)&&r.skillId!==501535 ? 30+Math.floor(ew/3) : def(r.skillId).ml))
}

function verified(p,r,view=r) {
 if(!sourceOK||!p||!hasNoncombinedOpening(r)||own(r,'type')!==8||own(r,'version')!==8||
  own(view,'type')!==8||own(view,'version')!==8||!standaloneOpeningSource(p,view,r)||contradictsBoundOpening(p,8)||
  typeof own(p,'reportId')!=='string'||p.reportId!==own(r,'id')||own(view,'id')!==r.id||![0,1].includes(own(p,'side'))||own(p,'heroes')?.length!==5||
  !Array.isArray(r.units)||!r.sides?.every(s=>s?.npc===false&&s.monster===0&&s.heroes?.length===5))return null
 const a=p.heroes.filter(h=>h?.id===HERO)
 if(a.length!==1||!isSwiftPursuitCarry(a[0]))return null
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
 return {slot,ew,ids:w.skillCarry.rows.map(s=>s.skillId)}
}

// Reuse only already-opened bytes; an explicitly conflicting displayed source is not replaced.
export function swiftPursuitReport(player,view,bytes,selected=player) {
 try{
  if(!view||selected?.reportId!==player?.reportId||selected.side!==player.side||
     contradictsBoundOpening(selected,8)||!player?.heroes?.some(isSwiftPursuitCarry))return null
  const r=bytes?read(bytes,{openingWire:true}):view
  if(!standaloneOpeningSource(selected,view,r))return null
  // Enhanced views retain independent immutable actor fields. Matching mutable
  // projections cannot repair different original bytes. Plain views retain the
  // normal displayed projection checks and require actual re-decoded cached bytes.
  const agrees=p=>verified(p,r,view)&&(view===r||!hasNoncombinedOpening(view)||verified(p,view))
  return agrees(player)&&(selected===player||agrees(selected))?r:null
 }catch{return null}
}

export function linkSwiftPursuit(p,r,team) {
 const scope=verified(p,r)
 if(!scope)return null
 const u=team[scope.slot-1]
 if(u?.id!==HERO||u.army!=='missile'||u.gorilla!==false||u.slot!==scope.slot||u.hp!==p.heroes[u.slot-1].hp)return null
 const children=scope.ids.filter(id=>id===STATE||id===SHOT), idx=id=>u.skills.findIndex(s=>s.id===id)
 const parent=idx(PARENT),cc=children.map(idx)
 if(!cc.length||cc.some(i=>i<0)||u.skills.filter(s=>children.includes(s.id)).length!==cc.length||
    (parent>=0&&!scope.ids.includes(PARENT)))return null
 const stock=(s,id)=>s?.id===id&&s.at===9090&&s.every===9090&&s.shield===null&&
  (id===STATE?s.ratio===0&&s.enemyCount===0&&s.buffs?.length===2&&s.buffs[0].id===501515&&s.buffs[1].id===501521:
    id===SHOT?s.ratio===2.9308&&s.enemyCount===1&&s.buffs?.length===0:
    s.ratio>0&&s.enemyCount===3&&s.buffs?.length===0)
 if(!cc.every((i,k)=>stock(u.skills[i],children[k]))||(parent>=0&&!stock(u.skills[parent],PARENT)))return null
 // Private identity, not a writable property on the player or a caller-provided fixture.
 links.set(u,{parent,children:new Set(cc)})
 return {kind:KIND,slot:u.slot,heroId:HERO,skillId:PARENT,weapon:scope.ew,children,parentScheduled:parent>=0,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328'}
}
export const swiftPursuitLink=u=>links.get(u)
export const isSwiftPursuitReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&x.skillId===PARENT&&[0,1].includes(x.side)&&
 typeof x.parentScheduled==='boolean'&&Array.isArray(x.children)&&x.children.length>0&&x.children.every(id=>id===STATE||id===SHOT)
export function swiftPursuitNotes(xs,lang) {
 const l=['en','de','zh'].includes(lang)?lang:'en'
 const label=skillName(SHOT,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
 return (xs??[]).filter(isSwiftPursuitReceipt).map(x=>{
  const msg=x.parentScheduled
   ? {en:'Carried effects wait for Swift’s own tactic instead of a separate timer (skill-table estimate).',
      de:'Mitgeführte Zusatzeffekte folgen Swifts eigener Taktik statt einem separaten Timer (Schätzung aus der Skilltabelle).',
      zh:'已携带的效果必须等本人的战技实际释放，不再独立按时触发（技能表估算）。'}[l]
   : {en:'Not scheduled: this Swift has no scheduled parent tactic (skill-table estimate).',
      de:'Nicht eingeplant: Für diesen Swift ist die auslösende Taktik nicht eingeplant (Schätzung aus der Skilltabelle).',
      zh:'未安排触发：这名斯威夫特没有已安排释放的对应战技（技能表估算）。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+msg
 })
}
