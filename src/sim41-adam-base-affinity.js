// V4.1: deny only 5022150's existing 502225 numerical write to a known
// non-self regular Tank/Air. The PvP effect has two writes to this ID:
// positional Missile and unfiltered self. Never redirect, grant or retime.
import { heroSkills } from './dict/heroskills.js'
import { heroes } from './dict/heroes.js'
import { skillName } from './dict/skillnames.js'
import { heroArmy } from './lookup.js'
import { skillOf } from './skillmodel.js'
import { castIntervalOf } from './castinterval.js'
import { matchBaseOpening } from './sim41-base-marker-opening.js'

const HERO=50022, CAST=502215, MARKER=502225, STAT=76050, KIND='adam-base-missile-ally-exclusion'
const admitted=new WeakMap()
const allowed=[502205,CAST,502225,502235]
const def=heroSkills[HERO]?.skills.find(row=>row.id===CAST), fit=skillOf(CAST), cadence=castIntervalOf(CAST)
const exactMap=(m,entries)=>m instanceof Map&&m.size===entries.length&&entries.every(([k,v])=>m.get(k)===v)
const numerical=fit?.buffs?.[MARKER]
// The compact hero row is NOT the expanded PvP effect; pin against drift
// but never read its alternate marker IDs as the actual recipient clauses.
const sourceOK=def?.g===502210&&def.nr===26&&def.s===5&&def.ml===30&&def.at===2&&!def.tt&&
 def.cd===10000&&def.iv===10000&&def.bf==='502215|502225|502214|502224'&&
 def.pc==='7|7|1|1'&&def.pn==='2|2|1|1'&&def.tc==='0|2|0|0'&&heroArmy(HERO)==='missile'&&
 fit?.heroes?.length===1&&fit.heroes[0]===HERO&&fit.firstCastMs===9090&&fit.intervalMs===9090&&
 cadence?.from==='table'&&cadence.ms===10000&&numerical?.n===8&&numerical.removes===0&&
 numerical.durationMs===16954&&numerical.perCast===2&&numerical.effects?.[STAT]?.n===8&&
 numerical.effects[STAT].value===.11&&Object.keys(numerical.effects).length===1
export function isAdamBaseCarry(h){
 if(!sourceOK||h?.id!==HERO||h.star!==26||h.weapon!==0||!Array.isArray(h.skills))return false
 const slots=new Set()
 for(const s of h.skills){
  if(!Number.isInteger(s?.slot)||s.slot<1||s.slot>4||allowed[s.slot-1]!==s.skillId||
   slots.has(s.slot)||!Number.isInteger(s.skillLv)||s.skillLv<1||s.skillLv>(s.slot===4?1:30)||
   (s.slot===2&&s.skillLv!==30))return false
  slots.add(s.slot)
 }
 return slots.has(2)
}
// Deliberately use the strict zero-awakening variant of the common proof.
export function openedAdamBase(input,report){
 return matchBaseOpening(input,report,isAdamBaseCarry,{explicitZeroAwakening:true})
}
function stockCast(u){
 const possible=u?.skills?.filter(s=>(s.id>=502210&&s.id<=502215)||(s.id>=502250&&s.id<=502255))
 const c=possible?.[0], b=c?.buffs?.[0]
 return u?.id===HERO&&u.army==='missile'&&u.target!==false&&u.gorilla===false&&possible?.length===1&&
  c.id===CAST&&c.at===9090&&c.every===10000&&c.ratio===0&&c.enemyCount===0&&c.gorilla===0&&
  c.rule===null&&c.shield===null&&c.buffs?.length===1&&b?.id===MARKER&&b.onEnemy===false&&
  b.count===2&&b.selfWeight===2&&b.every===16954&&exactMap(b.slots,[[1,2],[2,4]])&&
  exactMap(b.effects,[[STAT,.11]])?c:null
}
export function adamBaseScopes(players,reports,compiled){
 if(!Array.isArray(reports)||reports.length!==2)return [null,null]
 return players.map((player,side)=>{
  const receipt=openedAdamBase(player,reports[side]), team=compiled[side]
  if(!receipt||team?.length!==5||!team.every((u,k)=>u?.id===player.heroes[k].id&&
   u.slot===k+1&&u.hp===player.heroes[k].hp&&u.gorilla===false&&u.target!==false))return null
  const caster=team[receipt.slot-1],cast=stockCast(caster)
  if(!cast)return null
  const scope=Object.freeze({side,slot:receipt.slot})
  admitted.set(scope,{caster,cast,marker:cast.buffs[0],recipients:[...team],ids:team.map(u=>u.id)})
  return scope
 })
}
export function excludesAdamBaseAlly(scope,side,caster,cast,marker,target,k){
 const p=admitted.get(scope)
 if(!p||scope.side!==side||p.caster!==caster||caster.slot!==scope.slot||p.cast!==cast||
    p.marker!==marker||stockCast(caster)!==cast||p.recipients[k]!==target||target===caster||
    target.id!==p.ids[k]||target.slot!==k+1||target.gorilla!==false||target.target===false)return false
 const army=heroArmy(target.id)
 return target.army===army&&(army==='tank'||army==='air')
}
export function adamBaseReceipt(scope,exclusions){
 return admitted.has(scope)&&Number.isSafeInteger(exclusions)&&exclusions>0?
  {kind:KIND,side:scope.side,slot:scope.slot,heroId:HERO,skillId:CAST,effectId:5022150,markerId:MARKER,statId:STAT,
   exclusions,sourceVersion:'1.0.328',evidence:'skill-table-estimate',reportVerified:false}:null
}
export function isAdamBaseReceipt(r){
 return r?.kind===KIND&&r.heroId===HERO&&r.skillId===CAST&&r.effectId===5022150&&r.markerId===MARKER&&r.statId===STAT&&
  (r.side===0||r.side===1)&&Number.isInteger(r.slot)&&r.slot>=1&&r.slot<=5&&Number.isSafeInteger(r.exclusions)&&r.exclusions>0&&
  r.sourceVersion==='1.0.328'&&r.evidence==='skill-table-estimate'&&r.reportVerified===false
}
const notes={
 zh:'按技能表，其他坦克和飞机队友不会获得导弹专属减伤；不改变亚当自身的效果。',
 en:'The skill table excludes other Tank and Aircraft allies from the Missile-only damage reduction. Adam’s own effect is unchanged.',
 de:'Laut Fähigkeitstabelle erhalten andere Panzer- und Flugzeugverbündete nicht die Raketen-Schadensreduktion. Adams eigener Effekt bleibt unverändert.'
}
export function adamBaseNotes(rows,language){
 const lang=Object.hasOwn(notes,language)?language:'en'
 return (rows??[]).filter(isAdamBaseReceipt).map(r=>'AB'[r.side]+' '+(heroes[HERO][lang]??heroes[HERO].name)+
  ' · '+skillName(CAST,lang)+(lang==='zh'?'：':': ')+notes[lang])
}
