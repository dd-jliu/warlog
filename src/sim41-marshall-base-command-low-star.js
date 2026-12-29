// Marshall base Command Strategy, zero- to four-star (500810-500814): a
// V4.1-only table projection under the 2026-12-29 fixed-formula ruling. The
// report / peer / safe-report proof gates of the earlier estimate are gone: no
// opened report, no regular peer and no opening-speed proof is read.
//   Buff-only family: the source effect 50081x0 is one team attack marker
//   write, so the projected row deals no damage (ratio 0, enemyCount 0).
//   Amount: attackBps = base + 15 * carried skill level, with base
//   600/600/600/900/900 bps for stars 0-4 (615 bps at Lv1 of stars 0-2,
//   915 bps at Lv1 of stars 3-4).
//   Duration: the source window 6000/7000/7000/7000/8000 ms for stars 0-4.
//   Recipients: all five allied slots, count 5, self weight 0.
//   Clock: the declared source clock 12000 ms for the first cast and every
//   repeat.
//   The separate +10% crit-rate sibling of stars 2-4 has no live consumer and
//   is not simulated (critRateNotSimulated).
// The base family is replaced by 500850 from EW10, so a carried 500810-500814
// row requires weapon 0..9. The fitted five-star 500815, the 500850 family, V4
// and Fit are unchanged. As a code-state safety rule this projection abstains
// when any already compiled skill on either side writes the live 75151 attack
// marker or the 75750 tactic-speed stat, or when a 500810/500850-group row is
// already compiled, so no marker is double counted. Skill-table estimate, not
// report-confirmed.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow} from './sim41-low-star-guards.js'

const HERO=50008,KIND='marshall-base-command-low-star-tactic',STAR_GROUP=500810,FIVE=500815
const REPLACED=[500850]
const STAT=75151,SPEED_STAT=75750,CLOCK_MS=12000,GROWTH_BPS=15,RECIPIENT_COUNT=5
// [star, raw rank floor, skill-level cap, attack basis points at level 0, window].
const TIERS=Object.fromEntries([[0,1,1,600,6000],[1,6,1,600,7000],[2,11,5,600,7000],
 [3,16,10,900,7000],[4,21,20,900,8000]].map(([star,rank,cap,baseBps,windowMs])=>
 [500810+star,{star,nr:rank,ml:cap,baseBps,windowMs}]))
const SOURCE_NOTE='V4.1 table projection of Marshall base Command Strategy rows 500810-500814, with no opened report, peer or safe-report proof required. Buff-only family: the source effect 50081x0 is one team attack marker write, so the projected row has ratio 0 and enemyCount 0. Amount = base + 15 bps per carried skill level with base 600/600/600/900/900 bps for stars 0-4. Duration = the source window 6000/7000/7000/7000/8000 ms for stars 0-4. Recipients = all five allied slots, count 5, self weight 0. Clock = the declared source clock 12000 ms for the first cast and every repeat. The separate +10% crit-rate sibling of stars 2-4 is not simulated. Carried 500810-500814 implies exclusive weapon 0-9: the base family is replaced by 500850 at weapon level 10. The projection abstains when any already compiled skill on either side writes the live 75151 attack marker or the 75750 tactic-speed stat, or when a 500810/500850-group row is already compiled, so no marker is double counted. The fitted five-star 500815 and the 500850 family are unchanged. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
// Everything outside the declared tactic shape must stay absent: the base rows
// declare no dp, position code, troop condition, target code or basic attack.
const ABSENT=['na','dp','pc','pn','tc','oc','bc','tt','tp','tg','pv','pp','ob','ap','apt','cc','ci','op','fc','bp','rg']
function declaredRow(r,id,spec){
 return !!r&&typeof r==='object'&&r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&
  r.ml===spec.ml&&r.nr===spec.nr&&r.dr===1&&r.at===2&&r.pr===2&&r.dt===5&&r.bf===String(id)&&
  r.iv===CLOCK_MS&&r.cd===CLOCK_MS&&ABSENT.every(k=>r[k]===undefined)
}
const replacementAgrees=()=>REPLACED.every(g=>def(g)?.g===g&&def(g)?.pr===2&&def(g)?.iv===CLOCK_MS)&&
 def(STAR_GROUP)?.g===STAR_GROUP
const sourceAgrees=()=>Object.entries(TIERS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 replacementAgrees()&&Object.keys(TIERS).every(id=>!skillOf(Number(id)))
const unchangedMarshallBase=(unit,reason)=>({unit,receipt:null,reason})
export function marshallBaseCommandAttackBps(skillId,skillLv){
 const spec=TIERS[skillId]
 if(!spec||!Number.isSafeInteger(skillLv)||skillLv<1||skillLv>spec.ml)return null
 return spec.baseBps+GROWTH_BPS*skillLv
}
// Code-state safety: no already compiled live 75151 attack-marker or 75750
// tactic-speed writer on any unit of either side. This is not a report gate.
export function marshallBaseCommandLowStarSafe(teams){
 return Array.isArray(teams)&&teams.length>0&&teams.every(team=>Array.isArray(team)&&
  team.every(u=>Array.isArray(u?.skills)&&u.skills.every(s=>Array.isArray(s?.buffs)&&
   s.buffs.every(b=>b?.effects instanceof Map&&!b.effects.has(STAT)&&!b.effects.has(SPEED_STAT)))))
}
export function projectV41MarshallBaseCommandLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedMarshallBase(unit,'unverified-marshall-base-command-low-star-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'tank',requireAttack:false}))
  return unchangedMarshallBase(unit,'unverified-marshall-base-command-low-star-actor')
 const weapon=own(rawHero,'weapon')
 if(!Number.isSafeInteger(weapon)||weapon<0||weapon>9)
  return unchangedMarshallBase(unit,'unverified-marshall-base-command-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'marshall-base-command')
 if(!carry.ok)return unchangedMarshallBase(unit,carry.reason)
 const rows=carry.rows
 const parent=lowStarParentRow(rows,known,{name:'marshall-base-command',starGroup:STAR_GROUP,five:FIVE,
  parentSlot:2,replacedGroups:REPLACED,accept:id=>Object.hasOwn(TIERS,id)})
 if(!parent.ok)return unchangedMarshallBase(unit,parent.reason)
 const parentRow=parent.parentRow,spec=TIERS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedMarshallBase(unit,'unverified-marshall-base-command-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedMarshallBase(unit,'unverified-marshall-base-command-low-star-rank')
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return s?.id===FIVE||(k&&(k.g===STAR_GROUP||REPLACED.includes(k.g)))
 }))return unchangedMarshallBase(unit,'marshall-base-command-low-star-parent-already-scheduled')
 const attackBps=marshallBaseCommandAttackBps(parentRow.skillId,parentRow.skillLv)
 if(attackBps===null)return unchangedMarshallBase(unit,'invalid-marshall-base-command-low-star-amount')
 const parentSkill={id:parentRow.skillId,at:CLOCK_MS,every:CLOCK_MS,ratio:0,enemyCount:0,slots:{},gorilla:0,
  rule:null,state:{dealt:1,taken:1,staticDealt:1,countered:0},shield:null,
  buffs:[{id:parentRow.skillId,every:spec.windowMs,count:RECIPIENT_COUNT,onEnemy:false,selfWeight:0,
   slots:new Map([1,2,3,4,5].map(k=>[k,1])),effects:new Map([[STAT,attackBps/10000]])}]}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,heroId:HERO,
  skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  attackBps,buffAmount:attackBps/10000,buffId:parentRow.skillId,buffStat:STAT,buffDurationMs:spec.windowMs,
  clockMs:CLOCK_MS,recipientCount:RECIPIENT_COUNT,
  ...(spec.star>=2?{critRateNotSimulated:true}:{}),
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
export const isMarshallBaseCommandLowStarReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(TIERS,x.skillId)&&TIERS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=TIERS[x.skillId].ml&&
 Number.isInteger(x.weapon)&&x.weapon>=0&&x.weapon<=9&&
 Number.isSafeInteger(x.attackBps)&&x.attackBps===TIERS[x.skillId].baseBps+GROWTH_BPS*x.skillLv&&
 x.buffAmount===x.attackBps/10000&&x.buffId===x.skillId&&x.buffStat===STAT&&
 x.buffDurationMs===TIERS[x.skillId].windowMs&&x.clockMs===CLOCK_MS&&x.recipientCount===RECIPIENT_COUNT&&
 (TIERS[x.skillId].star>=2?x.critRateNotSimulated===true:x.critRateNotSimulated===undefined)&&
 x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function marshallBaseCommandLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 const percent=new Intl.NumberFormat(l,{style:'percent',maximumFractionDigits:2})
 return (xs??[]).filter(isMarshallBaseCommandLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=percent.format(x.attackBps/10000),secs=x.buffDurationMs/1000
  const head={
   en:'Star '+x.star+' base tactic (skill Lv.'+x.skillLv+'): +'+pct+' attack for all living allied heroes for '+secs+' seconds (skill-table estimate).',
   de:'Basistaktik mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): +'+pct+' Angriff für alle lebenden verbündeten Helden über '+secs+' Sekunden (Schätzung aus der Skilltabelle).',
   zh:x.star+'星基础战技（技能等级'+x.skillLv+'）：为所有存活的友方英雄提供 +'+pct+' 攻击，持续 '+secs+' 秒（技能表估算）。'}[l]
  const limits={
   en:' The amount is the star base plus 15 bps per carried skill level; the duration is the source window. This is a buff-only family: no damage branch. Recipients are all five allied slots (count 5, self weight 0). No opened report, peer or safe-report proof is required; the declared 12000 ms source clock is used.'+(x.critRateNotSimulated?' The separate +10% crit-rate sibling of this tier is not simulated.':'')+' The base family is replaced from exclusive weapon Lv. 10, so this row requires weapon 0-9, and it abstains when another live 75151/75750 writer or a 500810/500850-group row is already compiled. Not report-confirmed.',
   de:' Der Wert ist die Sternbasis plus 15 bps je getragener Skill-Stufe; die Dauer ist das Quellfenster. Dies ist eine reine Bonusfamilie: kein Schadenszweig. Empfänger sind alle fünf Verbündetenplätze (Anzahl 5, Eigengewicht 0). Kein geöffneter Bericht, Peer- oder Sicherheitsbericht-Nachweis ist erforderlich; es wird der deklarierte Quell-Takt von 12000 ms verwendet.'+(x.critRateNotSimulated?' Der separate +10 %-Krit-Chancen-Zweig dieser Stufe wird nicht simuliert.':'')+' Die Basisfamilie wird ab Spezialwaffe Stufe 10 ersetzt, daher erfordert diese Zeile Waffe 0-9, und sie verzichtet, wenn bereits ein anderer Live-Schreiber für 75151/75750 oder eine Zeile der Gruppe 500810/500850 kompiliert ist. Nicht durch Kampfberichte bestätigt.',
   zh:' 数值取星级基数加每级携带技能等级 15 bps；持续时间取源表窗口。本系列为纯增益：无伤害分支。受体为全部五个友军位置（数量 5、自身权重 0）。无需已打开战报、对手或安全战报证明；使用声明的 12000 ms 源表时钟。'+(x.critRateNotSimulated?' 该星级独立的 +10% 暴击率分支未模拟。':'')+' 基础系列自专武 10 级起被替换，因此本行要求专武 0–9 级；若已存在其他 75151/75750 实时写入或已编译 500810/500850 组行，则本投影弃权。未经战报确认。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+limits
 })
}
