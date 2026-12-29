// Fiona base Double Trajectory, zero- to three-star (501400-501403): a V4.1-only
// table projection. The carried lower-star normal has no measured skill-model
// row, so it is compiled from the pinned source rows using the already-fitted
// five-star 501405 as donor.
//   Fixed source values (1.0.328 compact rows): at 1, na 1, iv 1350, cd 1350,
//   rg 40, pr 1, dt 1, oc "1", no dp/bf/pp. Declared dr by skill star 0..3 is
//   1 / 1.3 / 1.7 / 2.2; ranks 1-5, 6-10, 11-15, 16-20; ml 1 / 1 / 5 / 10.
//   The fixed description agrees: the four-star extra damage is 185% (total
//   285% = 2.85x) and the five-star extra is 270% (total 370% = 3.7x), with
//   lower stars at 100/130/170/220%.
//   Ratio: donor.ratio * (entry.dr / donor.dr); star tiers replace, never add.
//   Clock: the declared 1350 ms source clock for the first cast and every
//   repeat, which is also the donor's fitted first/repeat clock.
//   Template: the donor's selector, rule, slot weights and buff state are
//   inherited unchanged. The fitted 501405 target rule scored 0.734, below the
//   0.9 threshold, so the compiled row keeps rule null and the learned slot
//   pool. That lower-star target selection is adopted from the donor and was
//   NOT independently validated; the pool has no observed Gorilla weight, which
//   is not a game exclusion.
//   NOT modeled: the 501401 -> death_rattle 25621 projectile link. This is a
//   primary direct-hit projection only.
// The four-star 501404 and the fitted five-star 501405 keep their own rows and
// are never re-projected; the 501440 exclusive-weapon family, the 501410
// Atomic Blast family and its cadence rule, V4 and Fit are unchanged. This is a
// skill-table / fixed-description estimate, NOT battle-report-confirmed.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {loadoutOf} from './sim4.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow,exactFactor,exactRatio,fixedReferenceDisclosure} from './sim41-low-star-guards.js'

const HERO=50014,KIND='fiona-base-double-trajectory-low-star-normal',STAR_GROUP=501400,FIVE=501405
const FIVE_DR=3.7,FIVE_RATIO=0.6785,CLOCK_MS=1350
const FIVE_SLOTS={1:32,2:54,3:2,4:5,5:1}
const FIVE_RULE='left 3 -> 1, right 2 -> 2',FIVE_RULE_ACCURACY=0.734
const REPLACED=[501440]
const LOW_STARS={
 501400:{star:0,nr:1,ml:1,dr:1},
 501401:{star:1,nr:6,ml:1,dr:1.3},
 501402:{star:2,nr:11,ml:5,dr:1.7},
 501403:{star:3,nr:16,ml:10,dr:2.2},
}
const SOURCE_NOTE='V4.1 table projection: lower-star ratio = fitted five-star 501405 ratio 0.6785 * (declared dr / five-star dr 3.7); declared dr 1/1.3/1.7/2.2 for 501400-501403, 1350 ms source clock. Star tiers replace, never add. Target selection inherits the fitted 501405 slot weights and buff state; its fitted target rule scored 0.734, below the 0.9 threshold, so rule stays null and the learned pool is used. That lower-star target selection is adopted from the donor and was not independently validated, and the pool has no observed Gorilla weight. The 501401 -> death_rattle 25621 projectile link is NOT modeled: primary direct-hit projection only. The four-star 501404, the fitted five-star 501405 and the 501440 exclusive-weapon family are unchanged. Skill-table / fixed-description estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
// Every field outside the declared fixed shape must stay absent: no dp, bf, pp
// or any other selector/child field on this family.
const BASE_KEYS=['id','g','ml','nr','at','iv','cd','na','dr','rg','pr','dt','oc']
function declaredRow(r,id,spec){
 const keys=spec.star===0?BASE_KEYS:[...BASE_KEYS,'s']
 return !!r&&typeof r==='object'&&Reflect.ownKeys(r).length===keys.length&&keys.every(k=>Object.hasOwn(r,k))&&
  r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&r.nr===spec.nr&&
  r.dr===spec.dr&&r.na===1&&r.at===1&&r.iv===CLOCK_MS&&r.cd===CLOCK_MS&&r.rg===40&&r.pr===1&&r.dt===1&&
  r.oc==='1'
}
// The donor fit must still be exactly the row this projection was reviewed
// against. A wider or changed fit fails closed.
const donorFitAgrees=()=>{
 const m=skillOf(FIVE)
 if(!m||typeof m!=='object')return false
 const slots=m.enemySlots
 return Array.isArray(m.heroes)&&m.heroes.length===1&&m.heroes[0]===HERO&&
  m.firstCastMs===CLOCK_MS&&m.intervalMs===CLOCK_MS&&m.burst===1&&
  m.castsWithDamage>0&&m.damageOverAttack?.median===FIVE_RATIO&&
  !!slots&&typeof slots==='object'&&Object.keys(FIVE_SLOTS).length===Object.keys(slots).length&&
  Object.entries(FIVE_SLOTS).every(([k,v])=>slots[k]===v)&&
  m.targetRule?.name===FIVE_RULE&&m.targetRule?.accuracy===FIVE_RULE_ACCURACY&&
  !!m.buffs&&typeof m.buffs==='object'&&Object.keys(m.buffs).length===0
}
const sourceAgrees=()=>Object.entries(LOW_STARS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 declaredRow(def(FIVE),FIVE,{star:5,nr:26,ml:30,dr:FIVE_DR})&&donorFitAgrees()&&
 Object.keys(LOW_STARS).every(id=>!skillOf(Number(id)))
const unchangedFiona=(unit,reason)=>({unit,receipt:null,reason})
export function fionaDoubleTrajectoryLowStarFactor(skillId){
 const spec=LOW_STARS[skillId]
 if(!spec)return null
 const factor=spec.dr/FIVE_DR
 return Number.isFinite(factor)&&factor>0?factor:null
}
export function projectV41FionaDoubleTrajectoryLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedFiona(unit,'unverified-fiona-double-trajectory-low-star-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'missile'}))
  return unchangedFiona(unit,'unverified-fiona-double-trajectory-low-star-actor')
 // Base weapon only: an explicitly equipped weapon (EW1 replaces 501400 with
 // 501440) or an unknown weapon value abstains.
 const weapon=own(rawHero,'weapon')
 if(!Number.isSafeInteger(weapon)||weapon!==0)
  return unchangedFiona(unit,'unverified-fiona-double-trajectory-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'fiona-double-trajectory')
 if(!carry.ok)return unchangedFiona(unit,carry.reason)
 const rows=carry.rows
 const parent=lowStarParentRow(rows,known,{name:'fiona-double-trajectory',starGroup:STAR_GROUP,five:FIVE,
  parentSlot:1,replacedGroups:REPLACED,accept:id=>Object.hasOwn(LOW_STARS,id)})
 if(!parent.ok)return unchangedFiona(unit,parent.reason)
 const parentRow=parent.parentRow,spec=LOW_STARS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedFiona(unit,'unverified-fiona-double-trajectory-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedFiona(unit,'unverified-fiona-double-trajectory-low-star-rank')
 // Never schedule a second 501400-group normal: the fitted 501404/501405 rows,
 // an already projected lower tier or the 501440 weapon family all abstain.
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return s?.id===FIVE||s?.id===parentRow.skillId||(k&&(k.g===STAR_GROUP||REPLACED.includes(k.g)))
 }))return unchangedFiona(unit,'fiona-double-trajectory-low-star-parent-already-scheduled')
 const donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 if(donor?.id!==FIVE||donor.ratio!==FIVE_RATIO||donor.enemyCount!==1||donor.rule!==null||
  donor.gorilla!==0||donor.shield!==null||donor.buffs?.length!==0||donor.at!==CLOCK_MS||donor.every!==CLOCK_MS||
  !donor.slots||typeof donor.slots!=='object'||Object.keys(donor.slots).length!==Object.keys(FIVE_SLOTS).length||
  !Object.entries(FIVE_SLOTS).every(([k,v])=>donor.slots[k]===v)||
  !(donor.state?.dealt>0)||!(donor.state?.taken>0)||!(donor.state?.staticDealt>0)||!(donor.state?.countered>=0))
  return unchangedFiona(unit,'unverified-fiona-double-trajectory-low-star-donor')
 const factor=fionaDoubleTrajectoryLowStarFactor(parentRow.skillId)
 const ratio=factor===null?NaN:donor.ratio*factor
 if(!Number.isFinite(ratio)||!(ratio>0))return unchangedFiona(unit,'invalid-fiona-double-trajectory-low-star-ratio')
 const declared=known.get(parentRow.skillId),clockMs=declared.iv,cdMs=declared.cd
 if(clockMs!==CLOCK_MS||cdMs!==CLOCK_MS)
  return unchangedFiona(unit,'unverified-fiona-double-trajectory-low-star-source')
 // Copies only: the donor template and its slot/state objects are never mutated.
 const parentSkill={...donor,id:parentRow.skillId,at:clockMs,every:cdMs,
  ratio,slots:{...donor.slots},state:{...donor.state},buffs:[],shield:null}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,heroId:HERO,
  skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  damageRatioFactor:factor,damageRatio:ratio,donorRatio:donor.ratio,clockMs,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
export const isFionaDoubleTrajectoryLowStarReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&
 x.weapon===0&&
 exactFactor(x.damageRatioFactor,LOW_STARS[x.skillId].dr/FIVE_DR)&&
 exactRatio(x.damageRatio,FIVE_RATIO,x.damageRatioFactor)&&
 x.donorRatio===FIVE_RATIO&&x.clockMs===CLOCK_MS&&
 x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function fionaDoubleTrajectoryLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (xs??[]).filter(isFionaDoubleTrajectoryLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=Math.round(x.damageRatioFactor*10000)/100
  const head={
   en:'Star '+x.star+' normal (skill Lv.'+x.skillLv+'): '+pct+'% of the five-star damage ratio; star tiers replace, never add (skill-table estimate).',
   de:'Standardangriff mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): '+pct+' % des 5-Sterne-Schadensverhältnisses; Sternstufen ersetzen, addieren nie (Schätzung aus der Skilltabelle).',
   zh:x.star+'星普攻（技能等级'+x.skillLv+'）：五星伤害系数的'+pct+'%；星级层级替换而不累加（技能表估算）。'}[l]
  const limits={
   en:' Target selection inherits the fitted five-star 501405 slot weights and buff state; its fitted target rule scored 0.734, so rule stays null and the learned pool is used. That lower-star selection was not independently validated and the pool has no observed Gorilla weight. The 501401 -> death_rattle 25621 projectile link is not modeled: primary direct-hit projection only. This requires the base weapon (weapon 0).',
   de:' Die Zielauswahl erbt die angepassten Slot-Gewichte und den Bonuszustand des 5-Sterne-Skills 501405; die angepasste Zielregel erreichte 0.734, daher bleibt rule null und der gelernte Pool wird verwendet. Diese Auswahl niedrigerer Sterne wurde nicht unabhängig validiert und der Pool hat kein beobachtetes Gorilla-Gewicht. Die Projektilverknüpfung 501401 -> death_rattle 25621 wird nicht modelliert: nur die primäre Direkttreffer-Projektion. Dies erfordert die Basiswaffe (Waffe 0).',
   zh:' 目标选择继承五星 501405 的拟合位置权重与增益状态；其拟合目标规则准确度为 0.734，故 rule 保持为 null 并使用学习到的位置池。该低星目标选择未经独立验证，且位置池中没有观测到的 Gorilla 权重。501401 -> death_rattle 25621 的弹道链接未建模：仅主目标直击投射。本行要求基础武器（专武 0）。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+limits+fixedReferenceDisclosure(l,true)
 })
}
