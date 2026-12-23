// Marshall's two Ultimate Reset components are introduced together at exclusive weapon level 30.
// This negative rule is independent of the unresolved EW30 trigger, cooldown reset and grant timing.
import {heroes} from './dict/heroes.js'
import {heroSkills} from './dict/heroskills.js'
import {skillName} from './dict/skillnames.js'
import {makeEwActorOrigin} from './sim41-ew-actor-origin.js'
import {stageVetoIndexes} from './sim41-ew-stage-veto.js'

const HERO=50008, RESET=500861, OFFENSE=500862, NAME='marshall-stage-veto'
const gates=new Map([[RESET,30],[OFFENSE,30]])
const rowFor=id=>heroSkills[HERO]?.skills?.find(row=>row.id===id)
// 1.0.328: unique-weapon row 50008030 adds both families. The compiled table
// has different action types for their shared localized name. Never merge them.
const sourceOK=[[RESET,5],[OFFENSE,2]].every(([id,action])=>{
 const row=rowFor(id)
 return row?.g===id&&row.ml===1&&row.tt===6&&row.tp===500850&&row.tg===500850&&row.at===action
})
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
export const isMarshallStageCarry=h=>h?.id===HERO&&Number.isSafeInteger(h.weapon)&&!Object.is(h.weapon,-0)&&h.weapon>=0&&h.weapon<30&&
 h.star===26&&Array.isArray(h.skills)&&h.skills.some(s=>gates.has(s?.skillId))
function legalCoCarries(rows,ew) {
 if(!Array.isArray(rows)||!rows.length)return false
 const core=[ew===0?500805:500845,ew<10?500815:500855,500825,500835]
 const other=new Set([RESET,OFFENSE,...(ew>=20?[500860]:[])])
 return rows.every(row=>{
  const id=own(row,'skillId'),lv=own(row,'skillLv'),slot=own(row,'slot'),i=core.indexOf(id)
  return Number.isSafeInteger(lv)&&lv>0&&Number.isSafeInteger(slot)&&
    (i>=0?slot===i+1&&lv<=(i===3?1:30+Math.floor(ew/3)):other.has(id)&&lv===1&&slot>=5)
 })
}
const origin=makeEwActorOrigin({heroId:HERO,sourceOK,candidate:isMarshallStageCarry,allowed:legalCoCarries})
export const marshallStageReport=origin.attest

const incumbent=s=>s?.at===25350&&s.every===90000&&s.ratio===0&&s.enemyCount===0&&s.shield===null&&
 Array.isArray(s.buffs)&&(s.id===RESET?s.buffs.length===0:s.id===OFFENSE&&s.buffs.length===2&&
 s.buffs.some(b=>b?.id===500832&&b.onEnemy===false)&&s.buffs.some(b=>b?.id===5008320&&b.onEnemy===false))
export function applyMarshallStageVeto(p,source,team) {
 let scope
 try {scope=origin.negativeScope(p,source)} catch {return null}
 if(!scope)return null
 const u=team[scope.slot-1]
 if(u?.id!==HERO||u.army!=='tank'||u.gorilla!==false||u.slot!==scope.slot||u.hp!==p.heroes[u.slot-1].hp)return null
 const indexes=new Set(stageVetoIndexes(scope.wire.weapon,scope.wire.skillCarry,u.skills,gates))
 if(!indexes.size||[...indexes].some(i=>!incumbent(u.skills[i])))return null
 const children=u.skills.filter((_,i)=>indexes.has(i)).map(s=>s.id)
 return {unit:{...u,skills:u.skills.filter((_,i)=>!indexes.has(i))},receipt:{
  kind:NAME,slot:u.slot,heroId:HERO,weapon:scope.ew,children,
  evidence:'opened-exact-carry',reportVerified:false,sourceVersion:'1.0.328'}}
}
export const isMarshallStageReceipt=x=>x?.kind===NAME&&x.heroId===HERO&&[0,1].includes(x.side)&&
 Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&Number.isSafeInteger(x.weapon)&&x.weapon>=0&&x.weapon<30&&
 x.evidence==='opened-exact-carry'&&x.reportVerified===false&&x.sourceVersion==='1.0.328'&&Array.isArray(x.children)&&
 x.children.length>=1&&x.children.length<=2&&new Set(x.children).size===x.children.length&&Array.from(x.children).every(id=>gates.has(id))
export function marshallStageNotes(xs,lang) {
 const l=['en','de','zh'].includes(lang)?lang:'en'
 const label=skillName(RESET,l).replace(/<[^>]*>/g,'').trim()
 return (xs??[]).filter(isMarshallStageReceipt).map(x=>{
  const actor=heroes[HERO][l]??heroes[HERO].name
  const msg={en:'This weapon is Lv. '+x.weapon+'; the effect unlocks at Lv. 30 and was not scheduled.',
   zh:'此专武为 '+x.weapon+' 级，效果需 30 级解锁，本次不触发。',
   de:'Diese Waffe ist Stufe '+x.weapon+'; der Effekt wird erst auf Stufe 30 freigeschaltet und wurde nicht eingeplant.'}[l]
  return 'AB'[x.side]+' '+actor+' · '+label+ (l==='zh'?'：':': ')+msg
 })
}
