// Scarlett Flame Barrier, zero- to four-star (502610-502614), self branch only:
// a V4.1-only table projection under the 2026-12-29 fixed-formula ruling. The
// opened-report / report / speed-proof gates of the earlier estimate are gone:
// no opened report is read.
//   Buff-only family: the source effect 50261x0 is one self marker write (stat
//   76050), so the projected row deals no damage and takes no hostile hit.
//   Amount: value = base(star) + 0.002 * carried skill level, with base
//   0.03/0.06/0.09/0.12/0.15 for stars 0-4.
//   Duration: the source nominal 9000 ms window; count 1, self weight 1, no
//   enemy or ally slots.
//   Marker id: the carried skill id (502610..502614). The compact bf entry
//   "<id>|502600|<id+20>" names the shield id 502600 and the ally marker id
//   offset +20; it is a marker-id offset, not a +0.20 amount.
//   Clock: the declared source clock 10000 ms for the first cast and every
//   repeat. An explicit opening tactic-speed writer 75750 of exactly +10% on
//   the original roster actor gives the deterministic 9090 ms clock; an absent
//   or zero writer keeps 10000 ms, and any other writer value abstains.
// Only the self branch is modeled: the adjacent-ally reduction marker and the
// 502600 shield are not projected and their recipient branches remain
// unmodeled. There is no exclusive-weapon override for this family, so the row
// requires weapon 0. The fitted top 502615, the shield-window and shadow
// modules, V4 and Fit are unchanged, and this projection abstains when a
// 502610-group row is already compiled or when the carried row has a fitted
// model. Skill-table estimate, not report-confirmed.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow} from './sim41-low-star-guards.js'

const HERO=50026,KIND='scarlett-self-mitigation-table',BASIS='table-projected-scarlett-self-mitigation'
const STAR_GROUP=502610,FIVE=502615,SHIELD_ID=502600,MARKER_OFFSET=20
const STAT=76050,SPEED_STAT=75750,CLOCK_MS=10000,SPEED_CLOCK_MS=9090,WINDOW_MS=9000
const SPEED_VALUE=Math.fround(.1),GROWTH=0.002,SHIELD_AMOUNT=0.06
const TIERS={
  502610:{star:0,nr:1,ml:1,base:0.03},
  502611:{star:1,nr:6,ml:1,base:0.06},
  502612:{star:2,nr:11,ml:5,base:0.09},
  502613:{star:3,nr:16,ml:10,base:0.12},
  502614:{star:4,nr:21,ml:20,base:0.15},
}
const SOURCE_NOTE='V4.1 table projection of the Scarlett Flame Barrier self branch for rows 502610-502614, with no opened report or speed proof required. Buff-only family: the source effect 50261x0 is one self marker write (stat 76050), so the projected row has ratio 0, enemyCount 0 and no hostile hit. Amount = base 0.03/0.06/0.09/0.12/0.15 for stars 0-4 plus 0.002 per carried skill level. Duration = the source nominal 9000 ms window; count 1, self weight 1, no enemy or ally slots. Marker id = the carried skill id; the compact bf entry "<id>|502600|<id+20>" names the shield id 502600 and an ally marker id offset of +20, which is a marker-id offset and not a +0.20 amount. Clock = the declared source clock 10000 ms for the first cast and every repeat; an explicit opening tactic-speed writer 75750 of exactly +10% on the original roster actor gives the deterministic 9090 ms clock, an absent or zero writer keeps 10000 ms, and any other writer value abstains. Only the self branch is modeled: the adjacent-ally reduction marker and the 502600 shield are not projected and their recipient branches remain unmodeled. There is no exclusive-weapon override for this family, so the row requires weapon 0. The fitted top 502615 and the shield-window and shadow modules are unchanged. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
// Everything outside the declared compact shape must stay absent.
const ABSENT=['na','tt','tp','tg','pv','pp','ob','ap','apt','cc','ci','op','fc','bc','bp','rg']
function declaredRow(r,id,spec){
 if(!(!!r&&typeof r==='object'&&r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&
  r.nr===spec.nr&&r.dr===1&&r.at===2&&r.iv===CLOCK_MS&&r.cd===CLOCK_MS&&r.pr===2&&r.dt===5&&
  r.bf===[id,SHIELD_ID,id+MARKER_OFFSET].join('|')&&r.pc==='1|10|10'&&r.pn==='1|1|1'&&
  r.tc==='0|0|0'&&r.oc==='0|1|1'&&Array.isArray(r.dp)&&r.dp.length===2&&
  ABSENT.every(k=>r[k]===undefined)))return false
 const [amount,shield]=r.dp
 return Array.isArray(amount)&&amount.length===2&&amount[0]===spec.base&&amount[1]===GROWTH&&
  Array.isArray(shield)&&shield.length===2&&shield[0]===SHIELD_AMOUNT&&shield[1]===0
}
const sourceAgrees=()=>Object.entries(TIERS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 def(STAR_GROUP)?.g===STAR_GROUP
const unchangedScarlett=(unit,reason)=>({unit,receipt:null,reason})
export function scarlettSelfTableValue(skillId,skillLv){
 const spec=TIERS[skillId]
 if(!spec||!Number.isSafeInteger(skillLv)||skillLv<1||skillLv>spec.ml)return null
 return spec.base+GROWTH*skillLv
}
// Declared clock, or the deterministic +10% clock when the original roster
// actor carries exactly one explicit 75750 writer of exactly +10%.
export function scarlettSelfTableClockMs(rawHero){
 const effects=own(rawHero,'effects')
 if(effects===undefined||effects===null)return CLOCK_MS
 if(!Array.isArray(effects))return null
 const writers=Array.from({length:effects.length},(_,i)=>own(effects,i))
  .filter(row=>own(row,'effectId')===SPEED_STAT)
 if(writers.length>1)return null
 if(!writers.length)return CLOCK_MS
 const value=own(writers[0],'value')
 if(!Number.isFinite(value))return null
 if(value===0)return CLOCK_MS
 // A double 0.1 and its float32 wire image are the same explicit +10% writer.
 return Math.fround(value)===SPEED_VALUE?SPEED_CLOCK_MS:null
}
export function projectV41ScarlettSelfTable(rawHero,unit,index){
 if(!sourceAgrees())return unchangedScarlett(unit,'unverified-scarlett-self-table-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'tank',requireAttack:false}))
  return unchangedScarlett(unit,'unverified-scarlett-self-table-actor')
 const weapon=own(rawHero,'weapon')
 if(weapon!==0)return unchangedScarlett(unit,'unverified-scarlett-self-table-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'scarlett-self-table')
 if(!carry.ok)return unchangedScarlett(unit,carry.reason)
 const rows=carry.rows
 const parent=lowStarParentRow(rows,known,{name:'scarlett-self-table',starGroup:STAR_GROUP,five:FIVE,
  parentSlot:2,replacedGroups:[],accept:id=>Object.hasOwn(TIERS,id)})
 if(!parent.ok)return unchangedScarlett(unit,parent.reason)
 const parentRow=parent.parentRow,spec=TIERS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedScarlett(unit,'unverified-scarlett-self-table-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedScarlett(unit,'unverified-scarlett-self-table-rank')
 // No fitted lower row and no already compiled 502610-group row (including
 // the fitted top 502615): never schedule a second Flame Barrier cast.
 if(skillOf(parentRow.skillId)||!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return s?.id===FIVE||(k&&k.g===STAR_GROUP)
 }))return unchangedScarlett(unit,'scarlett-self-table-parent-already-scheduled')
 const value=scarlettSelfTableValue(parentRow.skillId,parentRow.skillLv)
 if(value===null)return unchangedScarlett(unit,'invalid-scarlett-self-table-amount')
 const clockMs=scarlettSelfTableClockMs(rawHero)
 if(clockMs===null)return unchangedScarlett(unit,'unverified-scarlett-self-table-clock')
 const parentSkill={id:parentRow.skillId,at:clockMs,every:clockMs,ratio:0,enemyCount:0,slots:{},gorilla:0,
  rule:null,state:{dealt:1,taken:1,staticDealt:1,countered:0},shield:null,
  buffs:[{id:parentRow.skillId,every:WINDOW_MS,count:1,onEnemy:false,slots:new Map(),selfWeight:1,
   effects:new Map([[STAT,value]])}]}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,basis:BASIS,slot:unit.slot,
  heroId:HERO,skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  effectId:parentRow.skillId*10,markerId:parentRow.skillId,buffStat:STAT,buffAmount:value,
  durationMs:WINDOW_MS,firstMs:clockMs,repeatMs:clockMs,openingCooldownBps:clockMs===SPEED_CLOCK_MS?1000:0,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
export const isV41ScarlettSelfTableReceipt=x=>x?.kind===KIND&&x.basis===BASIS&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(TIERS,x.skillId)&&TIERS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=TIERS[x.skillId].ml&&x.weapon===0&&
 x.buffAmount===TIERS[x.skillId].base+GROWTH*x.skillLv&&
 x.effectId===x.skillId*10&&x.markerId===x.skillId&&x.buffStat===STAT&&x.durationMs===WINDOW_MS&&
 x.firstMs===x.repeatMs&&(x.firstMs===CLOCK_MS||x.firstMs===SPEED_CLOCK_MS)&&
 x.openingCooldownBps===(x.firstMs===SPEED_CLOCK_MS?1000:0)&&
 x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function scarlettSelfTableNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 const percent=new Intl.NumberFormat(l,{style:'percent',maximumFractionDigits:2})
 return (xs??[]).filter(isV41ScarlettSelfTableReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const amount=percent.format(x.buffAmount)
  const head={
   en:'Star '+x.star+' tactic self branch (skill Lv.'+x.skillLv+'): reduces damage to Scarlett herself by a nominal '+amount+' for 9 seconds (skill-table estimate).',
   de:'Eigenzweig der Taktik mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): verringert Scarlets erlittenen Schaden 9 Sekunden lang um nominal '+amount+' (Schätzung aus der Skilltabelle).',
   zh:x.star+'星战技自身分支（技能等级'+x.skillLv+'）：使 Scarlett 自身受到的伤害名义降低 '+amount+'，持续 9 秒（技能表估算）。'}[l]
  const limits={
   en:' The amount is the star base plus 0.2 percentage points per carried skill level; the duration is the source nominal 9000 ms window. Self-only: count 1, self weight 1, no enemy slots and no hostile hit. The adjacent-ally reduction marker and the 502600 shield are not projected and their recipient branches remain unmodeled. No opened report or speed proof is required: the declared 10000 ms source clock is used, or the deterministic 9090 ms clock when the original roster actor carries an explicit +10% tactic-speed writer 75750. Not report-confirmed.',
   de:' Der Wert ist die Sternbasis plus 0,2 Prozentpunkte je getragener Skill-Stufe; die Dauer ist das nominale Quellfenster von 9000 ms. Nur selbst: Anzahl 1, Eigengewicht 1, keine Gegnerplätze und kein gegnerischer Treffer. Der Reduktionsmarker für den benachbarten Verbündeten und der Schild 502600 werden nicht projiziert und ihre Empfängerzweige bleiben unmodelliert. Kein geöffneter Bericht oder Tempo-Nachweis ist erforderlich: Es wird der deklarierte Quell-Takt von 10000 ms verwendet, oder der deterministische Takt von 9090 ms, wenn der ursprüngliche Aufstellungs-Akteur einen ausdrücklichen +10 %-Taktik-Tempo-Schreiber 75750 trägt. Nicht durch Kampfberichte bestätigt.',
   zh:' 数值取星级基数加每级携带技能等级 0.2 个百分点；持续时间取源表名义 9000 ms 窗口。仅自身：数量 1、自身权重 1、无敌方位置、无敌方命中。相邻友军减伤标记与 502600 护盾未投影，其受体分支仍未建模。无需已打开战报或速度证明：使用声明的 10000 ms 源表时钟；当原始阵容角色携带明确的 +10% 战技速度写入 75750 时使用确定性的 9090 ms 时钟。未经战报确认。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+limits
 })
}
