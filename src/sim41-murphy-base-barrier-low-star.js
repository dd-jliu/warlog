// Murphy base Barrier, zero- to four-star (500610-500614): a V4.1-only table
// projection under the 2026-12-29 fixed-formula ruling. The report / opening
// proof / tactic-speed gates of the earlier estimate are gone: no opened
// report and no tactic-speed proof is read.
//   Buff-only family: the source effect 50061x0 is one physical-protection
//   marker write (stat 76051), so the projected row deals no damage.
//   Amount: valueBps = (star < 2 ? 1500 : 2000) + 30 * carried skill level.
//   Duration: the source window 5000/6000/6000/7000/7000 ms for stars 0-4.
//   Recipients: the source position code pc "5" for stars 0-3 (the two
//   front-row slots, count 2) and all five slots for star 4 (count 5).
//   Clock: the declared source clock 10000 ms for the first cast and every
//   repeat.
// The compiled cast is registered in the existing cast-ownership map, so the
// engine applies the unchanged exact physical-skill whitelist and the shared
// (1 - value)^0.098 mitigation transform. Consumer branches outside that
// whitelist are not covered and are disclosed, not generalized. The base
// family is replaced by 500650 from EW10, so a carried 500610-500614 row
// requires weapon 0..9. An explicit opening 76051 on any hero of the side
// vetoes the projection (no double count), as does an already compiled
// 500610/500650-group row. The five-star 500615 keeps its existing path, and
// the 500650 family, V4 and Fit are unchanged. Skill-table estimate, not
// report-confirmed.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow} from './sim41-low-star-guards.js'
import {ownMurphyBaseCast} from './sim41-murphy-base-barrier.js'

const HERO=50006,KIND='murphy-base-barrier-low-star-tactic',STAR_GROUP=500610,FIVE=500615
const REPLACED=[500650]
const STAT=76051,CLOCK_MS=10000,GROWTH_BPS=30
const TIERS={
  500610:{star:0,nr:1,ml:1,windowMs:5000,targetCount:2},
  500611:{star:1,nr:6,ml:1,windowMs:6000,targetCount:2},
  500612:{star:2,nr:11,ml:5,windowMs:6000,targetCount:2},
  500613:{star:3,nr:16,ml:10,windowMs:7000,targetCount:2},
  500614:{star:4,nr:21,ml:20,windowMs:7000,targetCount:5},
}
const SOURCE_NOTE='V4.1 table projection of Murphy base Barrier rows 500610-500614, with no opened report, opening proof or tactic-speed proof required. Buff-only family: the source effect 50061x0 is one physical-protection marker write (stat 76051), so the projected row has ratio 0 and enemyCount 0. Amount = (1500 bps for stars 0-1, 2000 bps for stars 2-4) + 30 bps per carried skill level. Duration = the source window 5000/6000/6000/7000/7000 ms for stars 0-4. Recipients = the source position code pc 5 for stars 0-3 (two front-row slots, count 2) and all five slots for star 4 (count 5). Clock = the declared source clock 10000 ms for the first cast and every repeat. Only the existing exact physical-skill whitelist consumes the marker through the shared (1 - value)^0.098 transform; other damage types, overlapping markers, Gorilla and every consumer branch outside that whitelist are not covered. An explicit opening 76051 on any hero of the side vetoes the projection, as does an already compiled 500610/500650-group row. Carried 500610-500614 implies exclusive weapon 0-9: the base family is replaced by 500650 at weapon level 10. The five-star 500615 keeps its existing path and the 500650 family is unchanged. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
// Everything outside the declared tactic shape must stay absent; the base rows
// carry no dp at all, unlike the 500650 replacement family.
const ABSENT=['na','dp','tt','tp','tg','pv','pp','pn','tc','oc','ob','ap','apt','cc','ci','op','fc','bc','bp']
function declaredRow(r,id,spec){
 if(!(!!r&&typeof r==='object'&&r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&
  r.nr===spec.nr&&r.dr===1&&r.at===2&&r.iv===CLOCK_MS&&r.cd===CLOCK_MS&&r.rg===40&&r.pr===2&&
  r.dt===3&&r.bf===String(id)&&ABSENT.every(k=>r[k]===undefined)))return false
 // Stars 0-3 declare the front-row position code pc "5"; star 4 declares none.
 return spec.star<4?r.pc==='5':r.pc===undefined
}
const replacementAgrees=()=>REPLACED.every(g=>def(g)?.g===g&&def(g)?.pr===2&&def(g)?.iv===CLOCK_MS)&&
 def(STAR_GROUP)?.g===STAR_GROUP
const sourceAgrees=()=>Object.entries(TIERS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 replacementAgrees()&&Object.keys(TIERS).every(id=>!skillOf(Number(id)))
const unchangedMurphyBarrier=(unit,reason)=>({unit,receipt:null,reason})
export function murphyBaseBarrierLowStarValueBps(skillId,skillLv){
 const spec=TIERS[skillId]
 if(!spec||!Number.isSafeInteger(skillLv)||skillLv<1||skillLv>spec.ml)return null
 return (spec.star<2?1500:2000)+GROWTH_BPS*skillLv
}
// An explicit opening 76051 on any hero of the side vetoes the projection.
export function murphyBaseBarrierLowStarOpeningVeto(sideHeroes){
 if(sideHeroes===undefined||sideHeroes===null)return false
 if(!Array.isArray(sideHeroes))return true
 return sideHeroes.some(h=>{
  const effects=own(h,'effects')
  return Array.isArray(effects)&&effects.some(e=>own(e,'effectId')===STAT)
 })
}
export function projectV41MurphyBaseBarrierLowStar(rawHero,unit,index,{sideHeroes}={}){
 if(!sourceAgrees())return unchangedMurphyBarrier(unit,'unverified-murphy-base-barrier-low-star-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'tank',requireAttack:false}))
  return unchangedMurphyBarrier(unit,'unverified-murphy-base-barrier-low-star-actor')
 const weapon=own(rawHero,'weapon')
 if(!Number.isSafeInteger(weapon)||weapon<0||weapon>9)
  return unchangedMurphyBarrier(unit,'unverified-murphy-base-barrier-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'murphy-base-barrier')
 if(!carry.ok)return unchangedMurphyBarrier(unit,carry.reason)
 const rows=carry.rows
 const parent=lowStarParentRow(rows,known,{name:'murphy-base-barrier',starGroup:STAR_GROUP,five:FIVE,
  parentSlot:2,replacedGroups:REPLACED,accept:id=>Object.hasOwn(TIERS,id)})
 if(!parent.ok)return unchangedMurphyBarrier(unit,parent.reason)
 const parentRow=parent.parentRow,spec=TIERS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedMurphyBarrier(unit,'unverified-murphy-base-barrier-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedMurphyBarrier(unit,'unverified-murphy-base-barrier-low-star-rank')
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return s?.id===FIVE||(k&&(k.g===STAR_GROUP||REPLACED.includes(k.g)))
 }))return unchangedMurphyBarrier(unit,'murphy-base-barrier-low-star-parent-already-scheduled')
 if(murphyBaseBarrierLowStarOpeningVeto(sideHeroes===undefined?[rawHero]:sideHeroes))
  return unchangedMurphyBarrier(unit,'murphy-base-barrier-low-star-opening-76051')
 const valueBps=murphyBaseBarrierLowStarValueBps(parentRow.skillId,parentRow.skillLv)
 if(valueBps===null)return unchangedMurphyBarrier(unit,'invalid-murphy-base-barrier-low-star-amount')
 const parentSkill={id:parentRow.skillId,at:CLOCK_MS,every:CLOCK_MS,ratio:0,enemyCount:0,slots:{},gorilla:0,
  rule:null,state:{dealt:1,taken:1,staticDealt:1,countered:0},shield:null,buffs:[]}
 const castSpec={slot:unit.slot,skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,
  clockMs:CLOCK_MS,windowMs:spec.windowMs,valueBps,targetCount:spec.targetCount}
 if(!ownMurphyBaseCast(parentSkill,castSpec))
  return unchangedMurphyBarrier(unit,'unverified-murphy-base-barrier-low-star-source')
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,heroId:HERO,
  skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  valueBps,windowMs:spec.windowMs,clockMs:CLOCK_MS,targetCount:spec.targetCount,
  markerId:parentRow.skillId,effectId:parentRow.skillId*10,buffStat:STAT,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
export const isMurphyBaseBarrierLowStarReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(TIERS,x.skillId)&&TIERS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=TIERS[x.skillId].ml&&
 Number.isInteger(x.weapon)&&x.weapon>=0&&x.weapon<=9&&
 Number.isSafeInteger(x.valueBps)&&x.valueBps===(TIERS[x.skillId].star<2?1500:2000)+GROWTH_BPS*x.skillLv&&
 x.windowMs===TIERS[x.skillId].windowMs&&x.clockMs===CLOCK_MS&&
 x.targetCount===TIERS[x.skillId].targetCount&&x.markerId===x.skillId&&x.effectId===x.skillId*10&&
 x.buffStat===STAT&&x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&
 x.reportVerified===false&&x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function murphyBaseBarrierLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 const percent=new Intl.NumberFormat(l,{style:'percent',maximumFractionDigits:2})
 return (xs??[]).filter(isMurphyBaseBarrierLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const amount=percent.format(x.valueBps/10000),secs=x.windowMs/1000
  const who={en:x.targetCount===2?'living front-row heroes':'all living regular allies',
   de:x.targetCount===2?'lebende Helden der vorderen Reihe':'alle lebenden regulären Verbündeten',
   zh:x.targetCount===2?'存活的前排英雄':'所有存活的普通友军'}[l]
  const head={
   en:'Star '+x.star+' base tactic (skill Lv.'+x.skillLv+'): every 10 seconds '+who+' receive a nominal '+amount+' physical-protection marker for '+secs+' seconds (skill-table estimate).',
   de:'Basistaktik mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): Alle 10 Sekunden erhalten '+who+' für '+secs+' Sekunden einen physischen Schutzmarker mit nominal '+amount+' (Schätzung aus der Skilltabelle).',
   zh:x.star+'星基础战技（技能等级'+x.skillLv+'）：每 10 秒为'+who+'施加 '+amount+' 的物理防护标记，持续 '+secs+' 秒（技能表估算）。'}[l]
  const limits={
   en:' The amount is the star base plus 30 bps per carried skill level; the duration is the source window. This is a buff-only family: no damage branch. Only the existing exact physical-skill whitelist consumes the marker through the shared (1 - value)^0.098 transform; other damage types, overlapping markers, Gorilla and every consumer branch outside that whitelist are not covered. No opened report, opening proof or tactic-speed proof is required; the declared 10000 ms source clock is used. The base family is replaced from exclusive weapon Lv. 10, so this row requires weapon 0-9. Not report-confirmed.',
   de:' Der Wert ist die Sternbasis plus 30 bps je getragener Skill-Stufe; die Dauer ist das Quellfenster. Dies ist eine reine Bonusfamilie: kein Schadenszweig. Nur die bestehende exakte Whitelist physischer Fähigkeiten verbraucht den Marker über die gemeinsame Transformation (1 - Wert)^0.098; andere Schadensarten, überlappende Marker, Gorilla und jeder Verbraucherzweig außerhalb dieser Whitelist sind nicht abgedeckt. Kein geöffneter Bericht, Anfangs- oder Taktik-Tempo-Nachweis ist erforderlich; es wird der deklarierte Quell-Takt von 10000 ms verwendet. Die Basisfamilie wird ab Spezialwaffe Stufe 10 ersetzt, daher erfordert diese Zeile Waffe 0-9. Nicht durch Kampfberichte bestätigt.',
   zh:' 数值取星级基数加每级携带技能等级 30 bps；持续时间取源表窗口。本系列为纯增益：无伤害分支。仅现有的精确物理技能白名单通过共享的 (1 - 数值)^0.098 变换消耗该标记；其他伤害类型、重叠标记、Gorilla 以及白名单之外的任何消耗分支均未覆盖。无需已打开战报、开场证明或战技速度证明；使用声明的 10000 ms 源表时钟。基础系列自专武 10 级起被替换，因此本行要求专武 0–9 级。未经战报确认。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+limits
 })
}
