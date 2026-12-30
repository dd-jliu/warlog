// Kimberly Barrage Strike base tactic (500910-500914): a V4.1-only bounded
// table projection under the 2026-12-29 fixed-formula ruling. The carried
// lower-star base tactic has no measured skill-model row, so it is compiled
// from its declared star tier using the already-fitted EW five-star 500955 as
// donor. Each tier scales the declared dr relative to the donor dr (2.2); star
// tiers replace, never add.
// The 500910 family is the base tactic Kimberly keeps through EW9: EW10
// replaces it with the 500950 family, so a carried 500910-500914 row requires
// weapon 0..9 and a positive or unknown weapon value abstains.
// The clock is the declared source clock (10000 ms first cast and every
// repeat). The donor's fitted 9090 ms clock and its 100 ms EW entry spacing
// stay scoped to the EW 500950 family and are never copied here.
// Each dispatch is expanded into N packets (8/8/12/12/16 for stars 0-4, the
// configured packet counts of the pinned 1.0.328 rows) through the existing
// runtime volley convention: every packet independently draws one opposing
// target with replacement from the inherited donor weights and is paid the
// per-packet ratio 0.0887 * (declared dr / 2.2). The engine settles all N
// entries at the dispatch clock against the dispatch-time live roster, so the
// nominal 200 ms packet offsets are disclosed source metadata only and arrival
// timing is not simulated.
// Target selection inherits the fitted donor 500955 slot/Gorilla weights
// {1:24,2:31,3:21,4:29,5:25,gorilla:20} (total 129, Gorilla share 20/129).
// That distribution is donor-inherited and was not validated for the base
// rows; the source row declares one opposing candidate per selection
// (oc "4", count 1) but no front priority, no target-repeat prohibition and no
// Gorilla rule, and the donor target-rule accuracy 0.331 is far below the 0.9
// threshold, so the rule stays null.
// The base rows declare no na/dp/bf, so no buff, marker, child, EW20 static
// 500970 marker or EW30 trigger is projected, and the donor's 16-entry EW
// count is never used. The donor 500955, the EW rows 500950-500955, the inert
// 500960 timer suppression, the 500970 static marker scope, the fitted top and
// V4/Fit are unchanged. Skill-table estimate, not report-confirmed.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {loadoutOf} from './sim4.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow,exactFactor,exactRatio,fixedReferenceDisclosure} from './sim41-low-star-guards.js'

const HERO=50009,KIND='kimberly-base-barrage-low-star-tactic',STAR_GROUP=500910,FIVE=500915,DONOR=500955,DONOR_DR=2.2
const REPLACED_GROUP=500950
const DONOR_RATIO=0.0887
const CLOCK_MS=10000,NOMINAL_PACKET_INTERVAL_MS=200,DECLARED_TARGETS=1
const TARGET_WEIGHTS=Object.freeze({1:24,2:31,3:21,4:29,5:25})
const TARGET_GORILLA_WEIGHT=20,TARGET_WEIGHT_TOTAL=129
const LOW_STARS={
  500910:{star:0,nr:1,ml:1,dr:1,packets:8},
  500911:{star:1,nr:6,ml:1,dr:1.3,packets:8},
  500912:{star:2,nr:11,ml:5,dr:1.3,packets:12},
  500913:{star:3,nr:16,ml:10,dr:1.7,packets:12},
  500914:{star:4,nr:21,ml:20,dr:1.7,packets:16},
}
const FIVE_SPEC={star:5,nr:26,ml:30,dr:DONOR_DR}
const SOURCE_NOTE='V4.1 bounded table projection of Kimberly base Barrage Strike rows 500910-500914: per-packet ratio = fitted EW 5-star donor 500955 ratio 0.0887 * (declared dr / donor dr 2.2); declared dr 1/1.3/1.3/1.7/1.7 for 500910-500914 against 2.2 for the fitted top 500915, on the declared 10000 ms source clock for the first cast and every repeat. Each dispatch expands into N = 8/8/12/12/16 packets (the configured packet counts of the pinned 1.0.328 rows); every packet independently draws one opposing target with replacement and is paid that per-packet ratio. The engine settles all N entries at the dispatch clock against the dispatch-time live roster, so the nominal 200 ms packet offsets 0,200,...,(N-1)*200 are disclosed source metadata only and arrival timing, per-packet launch order and re-targeting after a kill are not simulated. Target selection inherits the fitted donor 500955 slot/Gorilla weights {1:24,2:31,3:21,4:29,5:25,gorilla:20} (total 129, Gorilla share 20/129): that distribution is donor-inherited and was not validated for the base rows, the source row declares one opposing candidate per selection but no front priority, no target-repeat prohibition and no Gorilla rule, and the donor target-rule accuracy 0.331 is below the 0.9 threshold so the rule stays null. Carried 500910-500914 implies weapon 0-9 only: EW10 replaces the base tactic with the 500950 family. The donor 9090 ms clock and the EW 100 ms entry spacing are never copied. No buff, marker, child, 500970 static marker or 500960 timer is projected. The donor 500955 and the EW rows 500950-500955 are unchanged. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
// Child, buff, marker and normal-attack fields must stay absent; unrelated
// extra fields are tolerated. The base rows carry no dp at all, unlike the EW
// 500950 family, and no na: this family is the base tactic.
const ABSENT=['na','dp','bf','bc','bp','tt','tp','tg','pv','pp','pc','pn','tc','ob','ap','apt','cc','ci','op','fc']
function declaredRow(r,id,spec){
 return !!r&&typeof r==='object'&&
  r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&r.nr===spec.nr&&
  r.dr===spec.dr&&r.at===1&&r.iv===CLOCK_MS&&r.cd===CLOCK_MS&&r.rg===35&&r.pr===2&&r.dt===2&&
  r.oc==='4'&&ABSENT.every(k=>r[k]===undefined)
}
// A fitted damage model must carry damageOverAttack. A buff/marker entry keyed
// by one of these ids has none and must neither stand in for a model nor block us.
export const hasKimberlyBaseBarrageFittedDamageModel=id=>{
 const m=skillOf(id)
 return !!m&&typeof m==='object'&&Object.hasOwn(m,'damageOverAttack')&&
  m.damageOverAttack!==null&&typeof m.damageOverAttack==='object'&&
  Number.isFinite(m.damageOverAttack.median)
}
// The donor fit must still be exactly the narrow row this projection was
// reviewed against; a changed fit fails closed.
const donorFitAgrees=()=>{
 const m=skillOf(DONOR)
 if(!m||typeof m!=='object')return false
 return Array.isArray(m.heroes)&&m.heroes.length===1&&m.heroes[0]===HERO&&
  m.intervalMs===9090&&m.firstCastMs===9090&&m.burst===1&&
  m.damageOverAttack?.median===DONOR_RATIO&&m.damageOverAttack?.n===5487&&
  m.targetRule?.accuracy===0.331&&
  !!m.buffs&&typeof m.buffs==='object'&&Object.keys(m.buffs).length===0&&
  m.enemySlots?.['1']===24&&m.enemySlots?.['2']===31&&m.enemySlots?.['3']===21&&
  m.enemySlots?.['4']===29&&m.enemySlots?.['5']===25&&
  m.enemySlots?.gorilla===TARGET_GORILLA_WEIGHT&&
  Object.keys(m.enemySlots).length===6
}
const sourceAgrees=()=>Object.entries(LOW_STARS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 declaredRow(def(FIVE),FIVE,FIVE_SPEC)&&
 def(REPLACED_GROUP)?.g===REPLACED_GROUP&&def(DONOR)?.g===REPLACED_GROUP&&
 Object.keys(LOW_STARS).every(id=>!hasKimberlyBaseBarrageFittedDamageModel(Number(id)))&&
 !hasKimberlyBaseBarrageFittedDamageModel(FIVE)&&
 hasKimberlyBaseBarrageFittedDamageModel(DONOR)&&donorFitAgrees()
const unchangedKimberlyBaseBarrage=(unit,reason)=>({unit,receipt:null,reason})
export function kimberlyBaseBarrageLowStarFactor(skillId){
 const spec=LOW_STARS[skillId]
 if(!spec)return null
 const factor=spec.dr/DONOR_DR
 return Number.isFinite(factor)&&factor>0?factor:null
}
// The nominal source offsets 0,200,...,(N-1)*200 of one dispatch. Disclosed
// metadata only: the engine settles every packet at the dispatch clock.
export function kimberlyBaseBarrageNominalOffsets(packetCount){
 if(!Number.isSafeInteger(packetCount)||packetCount<1||packetCount>64)return null
 return Object.freeze(Array.from({length:packetCount},(_,k)=>k*NOMINAL_PACKET_INTERVAL_MS))
}
const exactWeights=w=>!!w&&typeof w==='object'&&Object.keys(w).length===5&&
 [1,2,3,4,5].every(k=>w[k]===TARGET_WEIGHTS[k])
const exactOffsets=(offsets,count)=>Array.isArray(offsets)&&offsets.length===count&&
 offsets.every((v,k)=>v===k*NOMINAL_PACKET_INTERVAL_MS)
export function projectV41KimberlyBaseBarrageLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedKimberlyBaseBarrage(unit,'unverified-kimberly-base-barrage-low-star-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'tank'}))
  return unchangedKimberlyBaseBarrage(unit,'unverified-kimberly-base-barrage-low-star-actor')
 const weapon=own(rawHero,'weapon')
 if(!Number.isSafeInteger(weapon)||weapon<0||weapon>9)
  return unchangedKimberlyBaseBarrage(unit,'unverified-kimberly-base-barrage-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'kimberly-base-barrage')
 if(!carry.ok)return unchangedKimberlyBaseBarrage(unit,carry.reason)
 const rows=carry.rows
 const parent=lowStarParentRow(rows,known,{name:'kimberly-base-barrage',starGroup:STAR_GROUP,five:FIVE,parentSlot:2,
  replacedGroups:[REPLACED_GROUP],accept:id=>Object.hasOwn(LOW_STARS,id)})
 if(!parent.ok)return unchangedKimberlyBaseBarrage(unit,parent.reason)
 const parentRow=parent.parentRow,spec=LOW_STARS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedKimberlyBaseBarrage(unit,'unverified-kimberly-base-barrage-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedKimberlyBaseBarrage(unit,'unverified-kimberly-base-barrage-low-star-rank')
 // Any compiled same-group, replacement, donor or already-projected row abstains.
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id)
  return s?.id===FIVE||s?.id===DONOR||(k&&(k.g===STAR_GROUP||k.g===REPLACED_GROUP))
 }))return unchangedKimberlyBaseBarrage(unit,'kimberly-base-barrage-low-star-parent-already-scheduled')
 const donor=loadoutOf({id:HERO,skills:[{skillId:DONOR,skillLv:30}]})[0]
 if(donor?.id!==DONOR||donor.ratio!==DONOR_RATIO||donor.enemyCount!==DECLARED_TARGETS||donor.rule!==null||
   donor.shield!==null||donor.buffs?.length!==0||donor.gorilla!==TARGET_GORILLA_WEIGHT||
   donor.slots?.['1']!==24||donor.slots?.['2']!==31||donor.slots?.['3']!==21||
   donor.slots?.['4']!==29||donor.slots?.['5']!==25||Object.keys(donor.slots??{}).length!==5||
   !(donor.state?.dealt>0)||!(donor.state?.taken>0)||!(donor.state?.staticDealt>0)||
   !(donor.state?.countered>=0)||donor.at!==9090||donor.every!==9090)
  return unchangedKimberlyBaseBarrage(unit,'unverified-kimberly-base-barrage-low-star-donor')
 const factor=kimberlyBaseBarrageLowStarFactor(parentRow.skillId)
 const ratio=factor===null?NaN:donor.ratio*factor
 if(!Number.isFinite(ratio)||!(ratio>0))return unchangedKimberlyBaseBarrage(unit,'invalid-kimberly-base-barrage-low-star-ratio')
 const declared=known.get(parentRow.skillId),clockMs=declared.iv,cdMs=declared.cd
 if(clockMs!==CLOCK_MS||cdMs!==CLOCK_MS)
  return unchangedKimberlyBaseBarrage(unit,'unverified-kimberly-base-barrage-low-star-source')
 // The donor template is copied, never mutated: slots and state are new objects.
 const parentSkill={...donor,id:parentRow.skillId,at:clockMs,every:cdMs,
  ratio,slots:{...donor.slots},state:{...donor.state},buffs:[],shield:null,volley:spec.packets}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,heroId:HERO,
  skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  packetCount:spec.packets,declaredTargets:DECLARED_TARGETS,
  perPacketRatio:ratio,damageRatioFactor:factor,damageRatio:ratio,donorRatio:donor.ratio,donorSkillId:DONOR,
  clockMs,repeatMs:cdMs,nominalPacketIntervalMs:NOMINAL_PACKET_INTERVAL_MS,
  nominalPacketOffsetsMs:kimberlyBaseBarrageNominalOffsets(spec.packets),
  arrivalTimingSimulated:false,
  targetWeights:{...TARGET_WEIGHTS},targetGorillaWeight:TARGET_GORILLA_WEIGHT,
  targetWeightTotal:TARGET_WEIGHT_TOTAL,targetWeightsInheritedFrom:DONOR,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
export const isKimberlyBaseBarrageLowStarReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&
 Number.isInteger(x.weapon)&&x.weapon>=0&&x.weapon<=9&&
 x.packetCount===LOW_STARS[x.skillId].packets&&x.declaredTargets===DECLARED_TARGETS&&
 exactFactor(x.damageRatioFactor,LOW_STARS[x.skillId].dr/DONOR_DR)&&
 exactRatio(x.damageRatio,DONOR_RATIO,x.damageRatioFactor)&&
 x.perPacketRatio===x.damageRatio&&
 x.donorRatio===DONOR_RATIO&&x.donorSkillId===DONOR&&x.clockMs===CLOCK_MS&&x.repeatMs===CLOCK_MS&&
 x.nominalPacketIntervalMs===NOMINAL_PACKET_INTERVAL_MS&&
 exactOffsets(x.nominalPacketOffsetsMs,LOW_STARS[x.skillId].packets)&&
 x.arrivalTimingSimulated===false&&
 exactWeights(x.targetWeights)&&x.targetGorillaWeight===TARGET_GORILLA_WEIGHT&&
 x.targetWeightTotal===TARGET_WEIGHT_TOTAL&&x.targetWeightsInheritedFrom===DONOR&&
 x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function kimberlyBaseBarrageLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (xs??[]).filter(isKimberlyBaseBarrageLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=Math.round(x.damageRatioFactor*10000)/100
  const head={
   en:'Star '+x.star+' base tactic (skill Lv.'+x.skillLv+'): '+x.packetCount+' packets per cast, each at '+pct+'% of the donor per-entry damage ratio; star tiers replace, never add (skill-table estimate).',
   de:'Basistaktik mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): '+x.packetCount+' Pakete je Einsatz, jeweils mit '+pct+' % des Donor-Schadensverhältnisses je Eintrag; Sternstufen ersetzen, addieren nie (Schätzung aus der Skilltabelle).',
   zh:x.star+'星基础战技（技能等级'+x.skillLv+'）：每次施放 '+x.packetCount+' 个弹包，每个为 donor 单条伤害系数的'+pct+'%；星级层级替换而不累加（技能表估算）。'}[l]
  const limits={
   en:' Each dispatch at 10000 ms and every 10000 ms expands into '+x.packetCount+' packets at the per-packet ratio 0.0887 * (declared dr / 2.2). All packets settle at the dispatch clock against the dispatch-time live roster: the nominal 200 ms offsets are source metadata and arrival timing is not simulated. Each packet draws one opposing target with replacement from the donor-inherited weights 1:24, 2:31, 3:21, 4:29, 5:25, Gorilla 20 (total 129, Gorilla share 20/129); that distribution, including the Gorilla share and the non-front slots, is inherited from the EW donor 500955 and was not validated for the base rows, and no base native positive cohort exists. Weapon 0-9 only: EW10 replaces the base tactic with 500950. The donor 9090 ms clock and the EW 100 ms spacing are not copied. Not report-confirmed.',
   de:' Jeder Einsatz bei 10000 ms und alle 10000 ms wird in '+x.packetCount+' Pakete mit dem Verhältnis je Paket 0.0887 * (deklariertes dr / 2.2) aufgeteilt. Alle Pakete werden zum Einsatzzeitpunkt gegen die dann lebende Aufstellung abgerechnet: die nominalen 200-ms-Offsets sind Quellmetadaten, die Ankunftszeit wird nicht simuliert. Jedes Paket zieht mit Zurücklegen ein gegnerisches Ziel aus den vom Donor geerbten Gewichten 1:24, 2:31, 3:21, 4:29, 5:25, Gorilla 20 (Summe 129, Gorilla-Anteil 20/129); diese Verteilung einschließlich Gorilla-Anteil und Nicht-Frontplätzen stammt vom EW-Donor 500955 und wurde für die Basiszeilen nicht validiert, und eine native positive Basis-Kohorte existiert nicht. Nur Waffe 0-9: EW10 ersetzt die Basistaktik durch 500950. Der Donor-Takt von 9090 ms und die EW-Spannweite von 100 ms werden nicht übernommen. Nicht durch Kampfberichte bestätigt.',
   zh:' 每次在 10000 ms 施放、之后每 10000 ms 重复，均展开为 '+x.packetCount+' 个弹包，单包系数为 0.0887 *（声明 dr / 2.2）。所有弹包在施放时刻按当时的存活阵容结算：名义 200 ms 偏移仅为源表元数据，到达时序未模拟。每个弹包按 donor 继承权重 1:24、2:31、3:21、4:29、5:25、Gorilla 20（合计 129，Gorilla 占比 20/129）有放回抽取一个敌方目标；该分布（含 Gorilla 占比与非前排位置）取自 EW donor 500955，未针对基础行验证，且不存在基础原生正样本。仅限专武 0–9 级：EW10 起基础战技被 500950 替换。不沿用 donor 的 9090 ms 时钟与 EW 的 100 ms 间隔。未经战报确认。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+limits+fixedReferenceDisclosure(l,true)
 })
}
