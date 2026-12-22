// Williams five-star, non-EW Iron Will. Correct only the lifetime of an existing defense grant.
import { heroSkills } from './dict/heroskills.js'
import { skillOf } from './skillmodel.js'
import { castIntervalOf } from './castinterval.js'
import { matchBaseOpening } from './sim41-base-marker-opening.js'
import { heroes } from './dict/heroes.js'
import { skillName } from './dict/skillnames.js'

const HERO=50007, CAST=500715, STOCK=19390, FIRST=9090, REPEAT=10000, STAT=75251
const KIND='williams-top-defense-window', SOURCE='1.0.328'
export const WILLIAMS_TOP_WINDOW=10000
const admitted=new WeakMap()
const def=heroSkills[HERO]?.skills.find(row=>row.id===CAST), fit=skillOf(CAST), cadence=castIntervalOf(CAST)
const exactFit=(id,ms,stat,amount)=>fit?.buffs?.[id]?.durationMs===ms && fit.buffs[id].removes===0 &&
 Object.keys(fit.buffs[id].effects??{}).length===1 && fit.buffs[id].effects[stat]?.value===amount
const tableOK=def?.g===500710&&def.s===5&&def.nr===26&&def.ml===30&&def.at===2&&!def.tt&&
 def.bf==='500715'&&!def.pc&&!def.pn&&def.dp?.length===2&&def.dp[0]?.[0]===.35&&def.dp[0]?.[1]===.005&&def.dp[1]?.[0]===10&&def.dp[1]?.[1]===0&&def.iv===REPEAT&&def.cd===REPEAT&&fit?.heroes?.length===1&&fit.heroes[0]===HERO&&
 fit.firstCastMs===FIRST&&fit.intervalMs===FIRST&&cadence?.ms===REPEAT&&cadence.from==='table'&&
 Object.keys(fit.buffs??{}).length===1&&exactFit(CAST,STOCK,STAT,.5)
const allowed=[500705,CAST,500725,500735]
export function isWilliamsTopCarry(h){
 if(!tableOK||h?.id!==HERO||h.star!==26||h.weapon!==0||!Array.isArray(h.skills))return false
 const slots=new Set()
 for(const s of h.skills){
  if(!Number.isInteger(s?.slot)||s.slot<1||s.slot>4||allowed[s.slot-1]!==s.skillId||
    slots.has(s.slot)||!Number.isInteger(s.skillLv)||s.skillLv<1||s.skillLv>(s.slot===4?1:30)||
    (s.slot===2&&s.skillLv!==30))return false
  slots.add(s.slot)
 }
 return slots.has(2)
}
export function openedWilliamsTop(input,report){
 return matchBaseOpening(input,report,isWilliamsTopCarry,{explicitZeroAwakening:true,requireUnlocked:true})
}
const weights=[[1,3],[2,1],[3,4],[4,4],[5,4]]
const exactMap=(m,entries)=>m instanceof Map&&m.size===entries.length&&entries.every(([key,v])=>m.get(key)===v)
const exactMarker=(b,id,ms,stat,v)=>b?.id===id&&b.every===ms&&b.count===5&&b.selfWeight===4&&
 b.onEnemy===false&&exactMap(b.slots,weights)&&exactMap(b.effects,[[stat,v]])
function stockCast(u){
 const candidates=u?.skills?.filter(s=>(s.id>=500710&&s.id<=500715)||(s.id>=500750&&s.id<=500755)||(s.id>=500770&&s.id<=500775))
 const c=candidates?.[0]
 return u?.id===HERO&&u.army==='tank'&&u.gorilla===false&&u.target!==false&&candidates?.length===1&&
 c.id===CAST&&c.at===FIRST&&c.every===REPEAT&&c.ratio===0&&c.enemyCount===0&&c.gorilla===0&&
 c.rule===null&&c.shield===null&&c.buffs?.length===1&&exactMarker(c.buffs[0],CAST,STOCK,STAT,.50)?c:null
}
export function williamsTopScopes(players,reports,compiled){
 if(!Array.isArray(reports)||reports.length!==2)return [null,null]
 return players.map((player,side)=>{
  const receipt=openedWilliamsTop(player,reports[side]), team=compiled[side]
  if(!receipt||team?.length!==5||!team.every((u,k)=>u?.id===player.heroes[k].id&&
   u.slot===k+1&&u.hp===player.heroes[k].hp&&u.gorilla===false&&u.target!==false))return null
  const caster=team[receipt.slot-1],cast=stockCast(caster)
  if(!cast)return null
  const scope=Object.freeze({side,slot:receipt.slot})
  admitted.set(scope,{caster,cast,marker:cast.buffs[0],recipients:[...team]})
  return scope
 })
}
export function usesWilliamsTopWindow(scope,side,caster,cast,marker,recipient,k){
 const proof=admitted.get(scope)
 return proof&&scope.side===side&&proof.caster===caster&&caster.slot===scope.slot&&proof.cast===cast&&
  proof.marker===marker&&cast===stockCast(caster)&&proof.recipients[k]===recipient&&recipient.slot===k+1
}
export function williamsTopReceipt(scope,grants){
 return admitted.has(scope)&&Number.isSafeInteger(grants)&&grants>0?
  {kind:KIND,side:scope.side,slot:scope.slot,heroId:HERO,skillId:CAST,effectId:5007150,markerId:CAST,
   statId:STAT,stockMs:STOCK,nominalMs:WILLIAMS_TOP_WINDOW,grants,evidence:'skill-table-estimate',
   reportVerified:false,sourceVersion:SOURCE}:null
}
export const isWilliamsTopReceipt=r=>r?.kind===KIND&&[0,1].includes(r.side)&&Number.isInteger(r.slot)&&
 r.slot>=1&&r.slot<=5&&r.heroId===HERO&&r.skillId===CAST&&r.effectId===5007150&&r.markerId===CAST&&
 r.statId===STAT&&r.stockMs===STOCK&&r.nominalMs===WILLIAMS_TOP_WINDOW&&Number.isSafeInteger(r.grants)&&
 r.grants>0&&r.evidence==='skill-table-estimate'&&r.reportVerified===false&&r.sourceVersion===SOURCE
const notes={
 zh:'防御加成按技能表持续 10 秒。施放者阵亡后，已获得加成的队友也按这个时间到期；实战时长尚未验证。',
 en:'The defense buff lasts 10 seconds per grant in the skill table. If Williams falls, the existing grant still expires on time. This duration is unverified in battles.',
 de:'Laut Fähigkeitstabelle hält der Verteidigungsbonus 10 Sekunden. Fällt Williams, endet der bereits gewährte Bonus trotzdem zum vorgesehenen Zeitpunkt. Im Kampf ist diese Dauer nicht bestätigt.'
}
export function williamsTopNotes(applied,language){
 const lang=Object.hasOwn(notes,language)?language:'en'
 return (applied??[]).filter(isWilliamsTopReceipt).map(r=>'AB'[r.side]+' '+(heroes[HERO][lang]??heroes[HERO].name)+
  ' · '+skillName(CAST,lang)+(lang==='zh'?'：':': ')+notes[lang])
}
