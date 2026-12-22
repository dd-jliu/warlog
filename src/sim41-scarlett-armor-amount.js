// Gold Scarlett: correct the amount of an existing allied Armored Shell grant.
// This does not resolve adjacency, add her own static DEF, or schedule a cast.
import { heroSkills } from './dict/heroskills.js'
import { heroes } from './dict/heroes.js'
import { skillName } from './dict/skillnames.js'
import { skillOf } from './skillmodel.js'
import { heroArmy } from './lookup.js'
import { originalOpeningActorLevel } from './opening-wire.js'
import { matchBaseOpening } from './sim41-base-marker-opening.js'

const HERO=50026, SKILL=502625, STAT=75251, KIND='scarlett-ally-armor-amount'
// Pinned lw_hero[50026].skills_unlock_lv = vExt[78], independently of skill rank.
const UNLOCK=[1,5,21,31]
const ids=[502605,502615,SKILL,502635], grants=new WeakMap()
const def=heroSkills[HERO]?.skills.find(row=>row.id===SKILL), fit=skillOf(SKILL), marker=fit?.buffs?.[SKILL]
const tuple=(v,a)=>Array.isArray(v)&&v.length===a.length&&a.every((x,k)=>v[k]===x)
const exactMap=(m,entries)=>m instanceof Map&&m.size===entries.length&&entries.every(([k,v])=>m.get(k)===v)
const sourceOK=def?.g===502620&&def.s===5&&def.nr===26&&def.ml===30&&def.at===2&&
 def.dp?.length===2&&tuple(def.dp[0],[.6,.005])&&tuple(def.dp[1],[.3,.0025])&&
 def.pp?.length===1&&tuple(def.pp[0],[STAT,.6,.005])&&
 fit?.heroes?.length===1&&fit.heroes[0]===HERO&&fit.firstCastMs===264&&fit.intervalMs===null&&
 fit.casts===30&&fit.castsWithDamage===0&&fit.hits===0&&Object.keys(fit.buffs??{}).length===1&&
 marker?.n===30&&marker.removes===0&&marker.durationMs===100000263&&marker.perCast===1&&
 marker.on?.ally===30&&marker.on.self===0&&marker.on.enemy===0&&marker.on.other===0&&
 marker.effects?.[STAT]?.n===30&&marker.effects[STAT].value===.375&&Object.keys(marker.effects).length===1
export function isScarlettArmorCarry(h){
 if(!sourceOK||h?.id!==HERO||h.star!==26||h.weapon!==0||!Array.isArray(h.skills))return false
 const seen=new Set()
 for(const s of h.skills){
  if(!Number.isInteger(s?.slot)||s.slot<1||s.slot>4||seen.has(s.slot)||s.skillId!==ids[s.slot-1]||
   !Number.isInteger(s.skillLv)||s.skillLv<1||s.skillLv>(s.slot===4?1:s.slot===3?29:30))return false
  seen.add(s.slot)
 }
 return seen.has(3)
}
export function openedScarlettArmor(player,report){
 // No clock modification: accept existing unobserved, typed zero, or typed +10% states;
 // malformed/unknown and contradictory originals still abstain.
 const options={explicitZeroAwakening:true}
 const proof=matchBaseOpening(player,report,isScarlettArmorCarry,options)||
  matchBaseOpening(player,report,isScarlettArmorCarry,{...options,expectMeasuredTacticSpeed:true})
 if(!proof)return null
 const {slot}=proof,side=player.side,saved=player.heroes[slot-1],raw=report.sides[side].heroes[slot-1]
 const unit=report.units.find(u=>u.index===side*5+slot)
 const level=originalOpeningActorLevel(report,{reportId:player.reportId,side,slot,heroId:HERO})
 if(!Number.isSafeInteger(level)||![saved,raw,unit].every(h=>h?.level===level)||
    !saved.skills.every(s=>level>=UNLOCK[s.slot-1]))return null
 return proof
}
function stockCast(caster){
 const family=caster?.skills?.filter(s=>s.id>=502620&&s.id<=SKILL), c=family?.[0], b=c?.buffs?.[0]
 return caster?.id===HERO&&caster.army==='tank'&&caster.gorilla===false&&caster.target!==false&&
  family?.length===1&&c.id===SKILL&&c.at===264&&c.every===Infinity&&c.ratio===0&&c.enemyCount===0&&
  c.gorilla===0&&c.rule===null&&c.shield===null&&c.slots&&Object.keys(c.slots).length===0&&
  Array.isArray(c.buffs)&&c.buffs.length===1&&b?.id===SKILL&&b.every===100000263&&b.count===1&&b.selfWeight===0&&b.onEnemy===false&&
  exactMap(b.slots,[[4,24],[5,6]])&&exactMap(b.effects,[[STAT,.375]])?c:null
}
export function scarlettArmorScopes(sides,reports,compiled){
 if(!Array.isArray(reports)||reports.length!==2)return [null,null]
 return sides.map((player,side)=>{
  const proof=openedScarlettArmor(player,reports[side]), team=compiled[side]
  if(!proof||team?.length!==5||!team.every((u,i)=>u?.id===player.heroes[i].id&&
   heroArmy(u.id)===u.army&&['tank','air','missile'].includes(u.army)&&
   u.slot===i+1&&u.hp===player.heroes[i].hp&&u.gorilla===false&&u.target!==false))return null
  const caster=team[proof.slot-1],cast=stockCast(caster)
  if(!cast)return null
  const level=player.heroes[proof.slot-1].skills.find(s=>s.slot===3).skillLv
  const scope=Object.freeze({side,slot:proof.slot,level,amountBps:3000+25*level})
  grants.set(scope,{caster,cast,buff:cast.buffs[0],team:[...team],ids:team.map(u=>u.id)})
  return scope
 })
}
export function usesScarlettArmor(scope,side,caster,cast,buff,recipient,k){
 const p=grants.get(scope)
 return !!(p&&scope.side===side&&p.caster===caster&&caster.slot===scope.slot&&p.cast===cast&&
  p.buff===buff&&stockCast(caster)===cast&&recipient&&recipient!==caster&&p.team[k]===recipient&&
  p.ids[k]===recipient.id&&heroArmy(recipient.id)===recipient.army&&recipient.slot===k+1&&
  recipient.gorilla===false&&recipient.target!==false)
}
export function scarlettArmorReceipt(scope,count){
 if(!grants.has(scope)||!Number.isSafeInteger(count)||count<=0)return null
 return {kind:KIND,side:scope.side,slot:scope.slot,heroId:HERO,skillId:SKILL,effectId:5026250,markerId:SKILL,
  statId:STAT,level:scope.level,stockBps:3750,amountBps:scope.amountBps,grants:count,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328'}
}
export function isScarlettArmorReceipt(r){
 return r?.kind===KIND&&r.heroId===HERO&&r.skillId===SKILL&&r.effectId===5026250&&r.markerId===SKILL&&
  r.statId===STAT&&(r.side===0||r.side===1)&&Number.isInteger(r.slot)&&r.slot>=1&&r.slot<=5&&
  Number.isInteger(r.level)&&r.level>=1&&r.level<30&&r.stockBps===3750&&r.amountBps===3000+25*r.level&&
  Number.isSafeInteger(r.grants)&&r.grants>0&&r.evidence==='skill-table-estimate'&&
  r.reportVerified===false&&r.sourceVersion==='1.0.328'
}
export function scarlettArmorNotes(applied,language){
 const lang=['zh','de'].includes(language)?language:'en'
 return (applied??[]).filter(isScarlettArmorReceipt).map(r=>{
  const pct=new Intl.NumberFormat(lang,{maximumFractionDigits:2}).format(r.amountBps/100)+'%'
  const note=lang==='zh'?`队友获得了防御加成。按技能表估算，等级 ${r.level} 的加成为 ${pct}；尚未经实战验证。`:
   lang==='de'?`Ein Verbündeter erhielt einen Verteidigungsbonus. Laut Fähigkeitstabelle beträgt er auf Stufe ${r.level} ${pct}; nicht im Kampf bestätigt.`:
   `An ally gained a defense buff. At level ${r.level}, the skill table gives ${pct}; not verified in battle.`
  return 'AB'[r.side]+' '+(heroes[HERO]?.[lang]??heroes[HERO]?.name??'Scarlett')+' · '+skillName(SKILL,lang)+': '+note
 })
}
