// Overdrive's opening declaration is distinct from its fitted payment. No new damage,
// target fallback, posthumous payment or Storm Surge state is generated here.
import {heroes} from './dict/heroes.js'
import {heroSkills} from './dict/heroskills.js'
import {skillOf} from './skillmodel.js'
import {skillName} from './dict/skillnames.js'
import {read,hasNoncombinedOpening,isOriginalPlayerBattle} from './read.js'
import {originalOpeningWire,originalOpeningPositiveHp,hasTenRegularOpening,originalOpeningActorLevel} from './opening-wire.js'
import {standaloneOpeningSource,boundToOpenedSource,contradictsBoundOpening,contradictsBoundPlayerBattle} from './gorilla-entry-source.js'
import {agreesDvaUnitSource,agreesDvaStormSource} from './dva-unit-source.js'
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
  const handle=Object.freeze({})
  let storm=false
  try {storm=!!bytes&&r!==view&&stormRoster({p,selected,r,view})}catch{}
  browserProofs.set(handle,{p,selected,r,view,side,id,caster,storm});return handle
 }catch{return null}
}
function origin(p,input){
 const b=browserProofs.get(input),r=b?.r??input,view=b?.view??r,selected=b?.selected??p
 if(!p||!r||!hasNoncombinedOpening(r)||!isOriginalPlayerBattle(view,r)||
  (b?b.p!==p||![p,selected].every(q=>sameSelection(q,b.id,b.side)):boundToOpenedSource(p,r)!==true)||
  ![p,selected].every(q=>selectionFits(q,view,r)))return null
 return {p,r,view,selected,caster:b?b.caster:r,storm:b?b.storm:r===view&&p===selected}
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
const stormProofs=new WeakMap()
const fiveAircraft=new Set([50017,50018,50019,50020,50027])
const sourceSkill=(id,skill)=>heroSkills[id]?.skills?.find(r=>r.id===skill)
const rowsEqual=(a,b,keys)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&
 Array.from({length:a.length},(_,i)=>i).every(i=>{
  const x=own(a,i),y=own(b,i);return x&&y&&keys.every(k=>Object.is(own(x,k),own(y,k)))
 })
// Verify all ten independently captured opening identities and rows; then
// match both the selected and prepared Player to their actual original side.
function stormRoster({p,selected,r,view}){
 if(!hasTenRegularOpening(r)||!agreesDvaStormSource(r,view)||
    ![r,view].every(x=>x.units?.length===10&&x.sides?.length===2))return false
 for(const side of [0,1]){
  const hs=r.sides[side]?.heroes
  if(hs?.length!==5||new Set(hs.map(h=>h.id)).size!==5)return false
  for(let i=0;i<5;i++){
   const h=hs[i],id=h?.id,idx=side*5+i+1,key={reportId:r.id,side,slot:i+1,heroId:id}
   const w=originalOpeningWire(r,key),hp=originalOpeningPositiveHp(r,key),level=originalOpeningActorLevel(r,key)
   if(!w||!Number.isSafeInteger(hp)||hp<=0||!Number.isSafeInteger(level)||level<31||
      w.rank.status!=='present'||!Number.isSafeInteger(w.rank.value)||w.rank.value<1||w.rank.value>26||
      w.weapon.status!=='present'||!Number.isSafeInteger(w.weapon.value)||w.weapon.value<0||w.weapon.value>30||w.awakening.status!=='present'||w.awakening.value!==0||
      !(w.summon.status==='absent'||w.summon.status==='present'&&w.summon.value===0)||
      w.skillCarry.status!=='present'||!w.projection||w.projection.hp!==hp||
      !Array.isArray(w.projection.gear)||w.projection.gear.some(e=>!Number.isSafeInteger(e.equipId)||e.equipId<=0)||
      !Array.isArray(w.projection.effects)||!w.projection.effects.length||
      w.projection.effects.some(e=>!Number.isSafeInteger(e.effectId)||!Number.isFinite(e.value))||
      new Set(w.projection.effects.map(e=>e.effectId)).size!==w.projection.effects.length||
      new Set(w.skillCarry.rows.map(s=>s.slot)).size!==w.skillCarry.rows.length||
      new Set(w.skillCarry.rows.map(s=>s.skillId)).size!==w.skillCarry.rows.length||
      !w.skillCarry.rows.every(s=>Number.isSafeInteger(s.slot)&&s.slot>=1&&s.slot<=8&&Number.isSafeInteger(s.skillLv)&&s.skillLv>=1&&s.skillLv<=40&&sourceSkill(id,s.skillId)))return false
   const conforms=(v,unit=false)=>v&&own(v,unit?'heroId':'id')===id&&own(v,'hp')===hp&&own(v,'level')===level&&
     own(v,unit?'rankLv':'star')===w.rank.value&&own(v,'weapon')===w.weapon.value&&
     (!('unitType' in v)||own(v,'unitType')===1)&&(!('summonId' in v)||own(v,'summonId')===0)&&
     (!('awakenLv' in v)||own(v,'awakenLv')===0)&&
     rowsEqual(own(v,'skills'),w.skillCarry.rows,['slot','skillId','skillLv'])&&
     rowsEqual(own(v,'effects'),w.projection.effects,['effectId','value'])&&
     (unit||rowsEqual(own(v,'gear'),w.projection.gear,['equipId','equipLv','promote']))
   for(const v of new Set([r,view])){
    const roster=v.sides[side]?.heroes,units=v.units.filter(u=>u?.index===idx)
    if(roster?.length!==5||own(roster[i],'unitIndex')!==idx||!conforms(roster[i])||
       units.length!==1||own(units[0],'unitType')!==1||!conforms(units[0],true))return false
   }
   if(side===p.side)for(const q of new Set([p,selected])){
    if(q.heroes?.length!==5||q.side!==side||!conforms(q.heroes[i])||
      ('unitIndex' in q.heroes[i]&&own(q.heroes[i],'unitIndex')!==idx))return false
   }
  }
 }
 return true
}

// The independently captured all-ten byte/typed-roster check is source-only.
// A different producer can reuse this comparison, never the Overdrive scope.
export {stormRoster as agreesExactDvaTenSourceRoster}

function stormScope(o,other,side,h,teams,opening){
 if(![o,other].every(x=>x.storm&&stormRoster(x)))return null
 const owner=teams[side]?.[h.slot-1],normal=owner?.skills.filter(s=>s.id===501755)
 if(normal?.length!==1||normal[0].at!==1650||normal[0].every!==1350||
    owner.skills.filter(s=>sourceSkill(owner.id,s.id)?.na===1).length!==1||
    owner.skills.filter(s=>s.id===501765).length!==1||owner.skills.find(s=>s.id===501765)?.at!==9090)return null
 if(teams.some(t=>t.length!==5)||teams[side].some(u=>u.army!=='air'||!fiveAircraft.has(u.id))||
    new Set(teams[side].map(u=>u.id)).size!==5||
    teams.some(t=>t.some(u=>u.id===50021||u.skills.some(sk=>sk.buffs?.some(b=>b.effects?.has(75650))))))return null
 // Both actual selected rosters must match their enhanced original typed carries,
 // normalized opening effects and positive HP. Unknown skill sources abstain.
 for(const x of [o,other]){
  const j=x===o?side:1-side
  for(let i=0;i<5;i++){
   const raw=x.p.heroes[i],u=teams[j][i],w=originalOpeningWire(x.r,{reportId:x.r.id,side:x.p.side,slot:i+1,heroId:raw?.id})
   if(!w||!raw||!u||u.id!==raw.id||u.slot!==i+1||u.target===false||u.gorilla!==false||
      originalOpeningPositiveHp(x.r,{reportId:x.r.id,side:x.p.side,slot:i+1,heroId:raw.id})!==u.hp||raw.hp!==u.hp||
      w.rank.status!=='present'||w.rank.value!==raw.star||
      w.weapon.status!=='present'||w.weapon.value!==raw.weapon||
      w.awakening.status!=='present'||w.awakening.value!==0||
      w.skillCarry.status!=='present'||!rowsEqual(raw.skills,w.skillCarry.rows,['slot','skillId','skillLv'])||
      new Set(raw.skills.map(r=>r.slot)).size!==raw.skills.length||
      new Set(raw.skills.map(r=>r.skillId)).size!==raw.skills.length||
      !rowsEqual(raw.gear,w.projection?.gear,['equipId','equipLv','promote'])||
      !rowsEqual(raw.effects,w.projection?.effects,['effectId','value'])||
      !raw.skills.every(r=>{const d=sourceSkill(raw.id,r.skillId);return d&&!(raw.id!==HERO&&String(d.bf??'').split('|').some(x=>x==='501742'||x==='502124'))}))return null
   if(raw.id===HERO&&j===side&&(w.attackSpeed.status!=='unobserved'||raw.effects.some(e=>e.effectId===75650)))return null
  }
 }
 return Object.freeze({side,slot:h.slot,normalIndex:owner.skills.indexOf(normal[0]),opening,
  prepared:Object.freeze(teams.map(t=>Object.freeze([...t]))),
  normal:normal[0]})
}
export const stormScopeOf=x=>stormProofs.get(x)??null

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
   try {
    const storm=stormScope(o,origins[1-side],side,h,teams,issued)
    if(storm)stormProofs.set(issued,storm)
   }catch{/* narrower Storm Surge evidence must never alter WL-391 admission */}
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
