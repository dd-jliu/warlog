// V4.1: deny only 5022150's existing 502225 numerical write to a known
// non-self regular Tank/Air. A narrower twin-Lv30 gate also corrects the
// retained numerical grant's amount and duration. The PvP effect has two writes to this ID:
// positional Missile and unfiltered self. Never redirect, invent a grant or retime the cast.
import { heroSkills } from './dict/heroskills.js'
import { heroes } from './dict/heroes.js'
import { skillName } from './dict/skillnames.js'
import { heroArmy } from './lookup.js'
import { skillOf, durationFamilyFits, durationFamilyHas } from './skillmodel.js'
import { castIntervalOf } from './castinterval.js'
import { matchBaseOpening } from './sim41-base-marker-opening.js'

const HERO=50022, CAST=502215, MARKER=502225, STAT=76050, KIND='adam-base-missile-ally-exclusion'
// The fitted 502225 row of the pool is the 7000 + 60 x level family (7420 and 7600 ms in the
// frozen pool) and its median, 7600 ms, is the level-10 value its fitted 11% names
// (0.10 + 0.001 x 10). That median is what the uncorrected engine uses for every level.
const FITTED_BASE_MS=7000, FITTED_PER_LEVEL_MS=60, STOCK_MS=7600, STOCK_LEVEL=10
const admitted=new WeakMap()
const allowed=[502205,CAST,502225,502235]
const def=heroSkills[HERO]?.skills.find(row=>row.id===CAST), fit=skillOf(CAST), cadence=castIntervalOf(CAST)
const exactMap=(m,entries)=>m instanceof Map&&m.size===entries.length&&entries.every(([k,v])=>m.get(k)===v)
const numerical=fit?.buffs?.[MARKER]
const passive=heroSkills[HERO]?.skills.find(row=>row.id===MARKER)
const tuple=passive?.pp?.[0]
const amountSourceOK=passive?.g===502220&&passive.s===5&&passive.nr===26&&passive.ml===30&&passive.at===3&&
 passive.tt===3&&passive.apt===1&&passive.pp?.length===1&&tuple?.length===3&&
 tuple[0]===STAT&&tuple[1]===.1&&tuple[2]===.001&&!skillOf(MARKER)
const AMOUNT_KIND='adam-base-mitigation-amount', WINDOW_KIND='adam-base-mitigation-window'
// Pinned 1.0.328 lw_buff[502225].buff_time -> vExt[115] = [7000,60] ms.
// The base action independently declares the same (seconds) pair. Fail closed
// for duration alone if the compact row drifts; do not disable the amount rule.
export const ADAM_BASE_WINDOW_MS=def?.dp?.length===1&&def.dp[0]?.length===2&&
 def.dp[0][0]===7&&def.dp[0][1]===.06 ? 7000+60*30 : null
export const ADAM_BASE_NOMINAL=(100+30)/1000
// The compact hero row is NOT the expanded PvP effect; pin against drift
// but never read its alternate marker IDs as the actual recipient clauses.
const sourceOK=def?.g===502210&&def.nr===26&&def.s===5&&def.ml===30&&def.at===2&&!def.tt&&
 def.cd===10000&&def.iv===10000&&def.bf==='502215|502225|502214|502224'&&
 def.pc==='7|7|1|1'&&def.pn==='2|2|1|1'&&def.tc==='0|2|0|0'&&heroArmy(HERO)==='missile'&&
 fit?.heroes?.length===1&&fit.heroes[0]===HERO&&fit.firstCastMs===9090&&fit.intervalMs===9090&&
 cadence?.from==='table'&&cadence.ms===10000&&numerical?.n===8&&numerical.removes===0&&
 numerical.perCast===2&&numerical.effects?.[STAT]?.n===8&&
 numerical.effects[STAT].value===.11&&Object.keys(numerical.effects).length===1&&
 // Family pin: every fitted lifetime is 7000 + 60 x level, the median is one of them, and
 // the level the median names is the level the fitted amount names.
 durationFamilyFits(numerical,FITTED_BASE_MS,FITTED_PER_LEVEL_MS)&&
 durationFamilyHas(numerical,numerical.durationMs)&&numerical.durationMs===STOCK_MS&&
 (numerical.durationMs-FITTED_BASE_MS)/FITTED_PER_LEVEL_MS===STOCK_LEVEL&&
 Math.round((numerical.effects[STAT].value-.1)/.001)===STOCK_LEVEL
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
 return matchBaseOpening(input,report,isAdamBaseCarry,{explicitZeroAwakening:true,requireUnlocked:true})
}
function stockCast(u){
 const possible=u?.skills?.filter(s=>(s.id>=502210&&s.id<=502215)||(s.id>=502250&&s.id<=502255))
 const c=possible?.[0], b=c?.buffs?.[0]
 return u?.id===HERO&&u.army==='missile'&&u.target!==false&&u.gorilla===false&&possible?.length===1&&
  c.id===CAST&&c.at===9090&&c.every===10000&&c.ratio===0&&c.enemyCount===0&&c.gorilla===0&&
  c.rule===null&&c.shield===null&&c.buffs?.length===1&&b?.id===MARKER&&b.onEnemy===false&&
  b.count===2&&b.selfWeight===2&&b.every===STOCK_MS&&exactMap(b.slots,[[1,2],[2,4]])&&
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
  // The action and the identically numbered passive/marker could supply the level.
  // Correct only where both original level readings give the same answer.
  const amount=amountSourceOK&&player.heroes[receipt.slot-1].skills.some(s=>s.slot===3&&s.skillId===MARKER&&s.skillLv===30)&&
   !caster.skills.some(s=>s.id>=502220&&s.id<=MARKER)
  admitted.set(scope,{caster,cast,marker:cast.buffs[0],recipients:[...team],ids:team.map(u=>u.id),amount})
  return scope
 })
}
function boundRecipient(scope,side,caster,cast,marker,target,k){
 const p=admitted.get(scope)
 if(!p||!target||scope.side!==side||p.caster!==caster||caster.slot!==scope.slot||p.cast!==cast||
    p.marker!==marker||stockCast(caster)!==cast||p.recipients[k]!==target||
    target.id!==p.ids[k]||target.slot!==k+1||target.gorilla!==false||target.target===false)return null
 return p
}
export function usesAdamBaseAmount(scope,side,caster,cast,marker,target,k){
 const proof=boundRecipient(scope,side,caster,cast,marker,target,k)
 return proof?.amount===true&&target.army==='missile'&&heroArmy(target.id)==='missile'
}
export function excludesAdamBaseAlly(scope,side,caster,cast,marker,target,k){
 if(target===caster||!boundRecipient(scope,side,caster,cast,marker,target,k))return false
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
export function adamBaseAmountReceipt(scope,grants){
 return admitted.get(scope)?.amount===true&&Number.isSafeInteger(grants)&&grants>0?
  {kind:AMOUNT_KIND,side:scope.side,slot:scope.slot,heroId:HERO,skillId:CAST,effectId:5022150,markerId:MARKER,
   statId:STAT,stockBps:1100,nominalBps:1300,grants,sourceVersion:'1.0.328',evidence:'skill-table-estimate',reportVerified:false}:null
}
export function isAdamBaseAmountReceipt(r){
 return r?.kind===AMOUNT_KIND&&r.heroId===HERO&&r.skillId===CAST&&r.effectId===5022150&&r.markerId===MARKER&&r.statId===STAT&&
  (r.side===0||r.side===1)&&Number.isInteger(r.slot)&&r.slot>=1&&r.slot<=5&&Number.isSafeInteger(r.grants)&&r.grants>0&&
  r.stockBps===1100&&r.nominalBps===1300&&r.evidence==='skill-table-estimate'&&r.reportVerified===false&&r.sourceVersion==='1.0.328'
}
export function adamBaseWindowReceipt(scope,grants){
 if(ADAM_BASE_WINDOW_MS===null||admitted.get(scope)?.amount!==true||!Number.isSafeInteger(grants)||grants<=0)return null
 return {kind:WINDOW_KIND,side:scope.side,slot:scope.slot,heroId:HERO,skillId:CAST,effectId:5022150,markerId:MARKER,
  statId:STAT,stockMs:STOCK_MS,nominalMs:ADAM_BASE_WINDOW_MS,grants,sourceVersion:'1.0.328',evidence:'skill-table-estimate',reportVerified:false}
}
export function isAdamBaseWindowReceipt(r){
 return r?.kind===WINDOW_KIND&&r.heroId===HERO&&r.skillId===CAST&&r.effectId===5022150&&r.markerId===MARKER&&r.statId===STAT&&
  (r.side===0||r.side===1)&&Number.isInteger(r.slot)&&r.slot>=1&&r.slot<=5&&Number.isSafeInteger(r.grants)&&r.grants>0&&
  r.stockMs===STOCK_MS&&r.nominalMs===8800&&r.evidence==='skill-table-estimate'&&r.reportVerified===false&&r.sourceVersion==='1.0.328'
}
const windowNotes={
 zh:'按技能表估算，该减伤持续 8.8 秒，而非拟合中位数的 7.6 秒。',
 en:'The skill table puts the mitigation window at 8.8 seconds instead of the fitted median of 7.6.',
 de:'Laut Fähigkeitstabelle wirkt die Schadensminderung 8,8 statt der angepassten Mitte von 7,6 Sekunden lang.'
}
const amountNotes={
 zh:'按技能表估算，本次已授予的 30 级减伤标记取 13% 而非 11%。这不是最终承伤直接减少 13%。',
 en:'For the level 30 grant, the skill table gives a nominal 13% mitigation modifier instead of 11%. This is not a flat 13% cut to incoming damage.',
 de:'Für den gewährten Effekt auf Stufe 30 ergibt die Fähigkeitstabelle einen nominellen Minderungswert von 13 % statt 11 %. Das senkt den eingehenden Schaden nicht pauschal um 13 %.'
}
const targetingNotes={
 zh:'其他坦克和飞机队友不会获得导弹专属减伤；这个目标限制不会排除亚当自己。',
 en:'Other Tank and Aircraft allies are excluded from the Missile-only damage reduction; this targeting restriction does not exclude Adam.',
 de:'Andere Panzer- und Flugzeugverbündete sind von der Raketen-Schadensreduktion ausgeschlossen; Adam selbst ist von dieser Zielregel nicht ausgeschlossen.'
}
const notes={
 zh:'按技能表，其他坦克和飞机队友不会获得导弹专属减伤；不改变亚当自身的效果。',
 en:'The skill table excludes other Tank and Aircraft allies from the Missile-only damage reduction. Adam’s own effect is unchanged.',
 de:'Laut Fähigkeitstabelle erhalten andere Panzer- und Flugzeugverbündete nicht die Raketen-Schadensreduktion. Adams eigener Effekt bleibt unverändert.'
}
export function adamBaseNotes(rows,language){
 const lang=Object.hasOwn(notes,language)?language:'en'
 const marked=new Set((rows??[]).filter(isAdamBaseAmountReceipt).map(r=>r.side))
 const windows=new Set((rows??[]).filter(isAdamBaseWindowReceipt).map(r=>r.side))
 return (rows??[]).filter(r=>isAdamBaseReceipt(r)||isAdamBaseAmountReceipt(r)||(isAdamBaseWindowReceipt(r)&&!marked.has(r.side))).map(r=>{
  const copy=isAdamBaseWindowReceipt(r)?windowNotes:isAdamBaseAmountReceipt(r)?amountNotes:marked.has(r.side)?targetingNotes:notes
  const window=isAdamBaseAmountReceipt(r)&&windows.has(r.side)?' '+windowNotes[lang]:''
  return 'AB'[r.side]+' '+(heroes[HERO][lang]??heroes[HERO].name)+' · '+skillName(CAST,lang)+(lang==='zh'?'：':': ')+copy[lang]+window
 })
}
