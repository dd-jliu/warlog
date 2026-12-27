// Stetmann base Lightning Rush (501010-501014): a V4.1-only table projection.
// The carried lower-star base tactic has no measured skill-model row, so it is
// compiled from its declared star tier using the already-fitted five-star
// 501015 as donor. Each tier scales the declared dr relative to the donor dr
// (2.2); star tiers replace, never add. The declared dr is 1/1.3/1.3/1.7/1.7
// for 501010-501014, so 501011 and 501012 share a ratio and 501013 and 501014
// share a ratio; no fitted data supports the linear dr scaling.
// The 501010 family is the base tactic Stetmann keeps up to exclusive-weapon
// level 29: lw_hero_unique_weapon 50010002-50010029 list 501010 in every
// weapon skill list, and 50010030 replaces it with the 501090 family, so
// carrying 501010-501014 implies weapon 0..29; that evidence-derived gate
// fails closed on a missing, non-integer or out-of-range weapon value and on a
// carry that also lists a 501090 row.
// Target selection inherits the fitted 501015 slot/Gorilla weights and buff
// state (rule null), but the selection cap is the tier's own source candidate
// count (pvp_pos_num 3/3/4/4/5 for 5010100-5010140, position code 14) instead
// of the donor's five: the donor's fitted enemyCount equals its own source
// candidate count, so the same source field is used per tier. A candidate count
// is not a proven hit count and lower-star selection was not validated. The
// clock is the declared source clock (10000 ms first and repeat): the donor's
// fitted 9090 ms first cast and repeat stay scoped to the five-star 501015.
// The catalog-only 501099 triggered attack and the 501090 weapon replacement
// are not projected, and no child skill, buff or marker is projected.
// Five-star 501015, V4 and Fit are unchanged.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {loadoutOf} from './sim4.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow,exactFactor,exactRatio,fixedReferenceDisclosure} from './sim41-low-star-guards.js'

const HERO=50010,KIND='stetmann-low-star-tactic',STAR_GROUP=501010,FIVE=501015,FIVE_DR=2.2
const DONOR=501015,DONOR_DR=2.2,DONOR_RATIO=2.8354,DONOR_CLOCK_MS=9090,CLOCK_MS=10000
const DONOR_CANDIDATES=5,DONOR_GORILLA=10
const EW_GROUP=501090,CATALOG_CHILD=501099
const LOW_STARS={
 501010:{star:0,nr:1,ml:1,dr:1,candidates:3},
 501011:{star:1,nr:6,ml:1,dr:1.3,candidates:3},
 501012:{star:2,nr:11,ml:5,dr:1.3,candidates:4},
 501013:{star:3,nr:16,ml:10,dr:1.7,candidates:4},
 501014:{star:4,nr:21,ml:20,dr:1.7,candidates:5},
}
const FIVE_SPEC={star:5,nr:26,ml:30,dr:FIVE_DR}
const SOURCE_NOTE='V4.1 table projection: lower-star ratio = fitted five-star 501015 damageOverAttack median 2.8354 * (declared dr / donor dr 2.2); declared dr 1/1.3/1.3/1.7/1.7 for 501010-501014 against 2.2 for 501015, 10000 ms declared source clock for the first cast and every repeat. The donor fitted 9090 ms first cast and repeat stay scoped to the five-star 501015 and are not extended to lower tiers. Star tiers replace, never add. Target selection inherits the fitted 501015 slot/Gorilla weights and buff state (rule null); the selection cap is the tier source candidate count 3/3/4/4/5 (pvp_pos_num, position code 14) rather than the donor five, which is a candidate count and not a proven hit count, and lower-star target selection was not separately validated. Carried 501010-501014 implies exclusive weapon 0-29: the 1.0.328 unique-weapon rows 50010002-50010029 keep 501010 in the weapon skill list and 50010030 replaces it with the 501090 family. The catalog-only 501099 triggered attack is not projected. The ratio scales the declared dr only, so 501011 and 501012 share a ratio and 501013 and 501014 share a ratio; no fitted data supports that linear scaling. No child skill, buff or marker is projected. Cross-checked against the pinned 1.0.328 tables_json archive (lw_hero_skill, lw_hero_skill_effect_pvp, lw_hero_unique_weapon). Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
// Child, buff, marker, selector and fallback fields must stay absent; unrelated
// extra fields are tolerated. na stays absent: this family is the base tactic.
const ABSENT=['na','tt','tp','tg','pv','pp','pc','pn','tc','ob','ap','apt','cc','ci','op','fc','dp','bf','bc','bp']
function declaredRow(r,id,spec){
 return !!r&&typeof r==='object'&&
  r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&r.nr===spec.nr&&
  r.dr===spec.dr&&r.at===1&&r.iv===CLOCK_MS&&r.cd===CLOCK_MS&&r.rg===40&&r.pr===2&&r.dt===2&&
  r.oc==='1'&&ABSENT.every(k=>r[k]===undefined)
}
// The weapon gate rests on these source rows: the EW30 family is a separate
// group, and the only catalog child of the base family is the 501099 trigger.
const replacementAgrees=()=>{
 const ew=def(EW_GROUP),cat=def(CATALOG_CHILD)
 return ew?.g===EW_GROUP&&ew.pr===2&&ew.iv===CLOCK_MS&&
  cat?.g===CATALOG_CHILD&&cat.tp===STAR_GROUP&&cat.tg===STAR_GROUP
}
export const hasStetmannFittedDamageModel=id=>{
 const m=skillOf(id)
 return !!m&&typeof m==='object'&&Object.hasOwn(m,'damageOverAttack')&&
  m.damageOverAttack!==null&&typeof m.damageOverAttack==='object'&&
  Number.isFinite(m.damageOverAttack.median)
}
const sourceAgrees=()=>Object.entries(LOW_STARS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 declaredRow(def(FIVE),FIVE,FIVE_SPEC)&&replacementAgrees()&&
 Object.keys(LOW_STARS).every(id=>!hasStetmannFittedDamageModel(Number(id)))&&
 hasStetmannFittedDamageModel(DONOR)
const unchangedStetmann=(unit,reason)=>({unit,receipt:null,reason})
export function stetmannLowStarFactor(skillId){
 const spec=LOW_STARS[skillId]
 if(!spec)return null
 const factor=spec.dr/DONOR_DR
 return Number.isFinite(factor)&&factor>0?factor:null
}
export function projectV41StetmannLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedStetmann(unit,'unverified-stetmann-low-star-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'tank'}))
  return unchangedStetmann(unit,'unverified-stetmann-low-star-actor')
 const weapon=own(rawHero,'weapon')
 if(!Number.isSafeInteger(weapon)||weapon<0||weapon>29)
  return unchangedStetmann(unit,'unverified-stetmann-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'stetmann')
 if(!carry.ok)return unchangedStetmann(unit,carry.reason)
 const rows=carry.rows
 const parent=lowStarParentRow(rows,known,{name:'stetmann',starGroup:STAR_GROUP,five:FIVE,parentSlot:2,
  replacedGroups:[EW_GROUP],accept:id=>Object.hasOwn(LOW_STARS,id)})
 if(!parent.ok)return unchangedStetmann(unit,parent.reason)
 const parentRow=parent.parentRow,spec=LOW_STARS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedStetmann(unit,'unverified-stetmann-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedStetmann(unit,'unverified-stetmann-low-star-rank')
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return s?.id===DONOR||(k&&k.g===STAR_GROUP)
 }))return unchangedStetmann(unit,'stetmann-low-star-parent-already-scheduled')
 const donor=loadoutOf({id:HERO,skills:[{skillId:DONOR,skillLv:30}]})[0]
 if(donor?.id!==DONOR||donor.ratio!==DONOR_RATIO||donor.enemyCount!==DONOR_CANDIDATES||donor.rule!==null||
    donor.shield!==null||donor.buffs?.length!==0||donor.gorilla!==DONOR_GORILLA||
    !Object.values(donor.slots??{}).every(v=>v>0)||Object.keys(donor.slots??{}).length!==5||
    !(donor.state?.dealt>0)||!(donor.state?.taken>0)||!(donor.state?.staticDealt>0)||
    !(donor.state?.countered>=0)||donor.at!==DONOR_CLOCK_MS||donor.every!==DONOR_CLOCK_MS)
  return unchangedStetmann(unit,'unverified-stetmann-low-star-donor')
 const factor=stetmannLowStarFactor(parentRow.skillId)
 const ratio=factor===null?NaN:donor.ratio*factor
 if(!Number.isFinite(ratio)||!(ratio>0))return unchangedStetmann(unit,'invalid-stetmann-low-star-ratio')
 const declared=known.get(parentRow.skillId),clockMs=declared.iv,cdMs=declared.cd
 if(clockMs!==CLOCK_MS||cdMs!==CLOCK_MS)
  return unchangedStetmann(unit,'unverified-stetmann-low-star-source')
 const parentSkill={...donor,id:parentRow.skillId,at:clockMs,every:cdMs,ratio,
  enemyCount:spec.candidates,slots:{...donor.slots},state:{...donor.state},buffs:[],shield:null}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,heroId:HERO,
  skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  damageRatioFactor:factor,damageRatio:ratio,donorRatio:DONOR_RATIO,clockMs,
  candidateCount:spec.candidates,donorCandidateCount:DONOR_CANDIDATES,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
// A receipt may only describe a projected lower tier: the five-star 501015 is
// never a low-star receipt, and the weapon stage that replaced the family is out.
export const isStetmannLowStarReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&
 Number.isInteger(x.weapon)&&x.weapon>=0&&x.weapon<=29&&
 exactFactor(x.damageRatioFactor,LOW_STARS[x.skillId].dr/DONOR_DR)&&
 exactRatio(x.damageRatio,DONOR_RATIO,x.damageRatioFactor)&&x.donorRatio===DONOR_RATIO&&
 x.clockMs===CLOCK_MS&&x.candidateCount===LOW_STARS[x.skillId].candidates&&
 x.donorCandidateCount===DONOR_CANDIDATES&&
 x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function stetmannLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (xs??[]).filter(isStetmannLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=Math.round(x.damageRatioFactor*10000)/100
  const head={
   en:'Star '+x.star+' base tactic (skill Lv.'+x.skillLv+'): '+pct+'% of the five-star damage ratio; star tiers replace, never add (skill-table estimate).',
   de:'Basistaktik mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): '+pct+' % des 5-Sterne-Schadensverhältnisses; Sternstufen ersetzen, addieren nie (Schätzung aus der Skilltabelle).',
   zh:x.star+'星基础战技（技能等级'+x.skillLv+'）：五星伤害系数的'+pct+'%；星级层级替换而不累加（技能表估算）。'}[l]
  // User-visible limits of the estimate. The shared dr pairs, the source
  // candidate cap and the declared clock are properties of the estimate, not
  // established game rules.
  const limits={
   en:' The ratio is scaled linearly by the declared dr; no fitted data supports that linear scaling, so 501011 and 501012 share a ratio and 501013 and 501014 share a ratio. The selection cap is this tier\'s source candidate count ('+x.candidateCount+' of 5 at the five-star donor, position code 14); it is a candidate count, not a proven hit count, and lower-star target selection was not separately validated. The declared 10000 ms source clock is used; the donor fitted 9090 ms stays scoped to the five-star 501015.',
   de:' Das Verhältnis wird linear mit dem deklarierten dr skaliert; keine angepassten Daten stützen diese lineare Skalierung, daher teilen 501011 und 501012 ein Verhältnis und 501013 und 501014 ebenfalls. Die Auswahlgrenze ist die Kandidatenanzahl dieser Stufe aus der Quelle ('+x.candidateCount+' von 5 beim 5-Sterne-Donor, Positionscode 14); sie ist eine Kandidatenanzahl, keine nachgewiesene Trefferzahl, und die Zielwahl niedrigerer Sterne wurde nicht gesondert validiert. Es wird der deklarierte Quell-Takt von 10000 ms verwendet; die angepassten 9090 ms des Donors bleiben auf die fünf Sterne von 501015 beschränkt.',
   zh:' 系数按声明 dr 线性缩放；目前没有任何拟合数据支持这一线性假设，因此 501011 与 501012 共用同一系数，501013 与 501014 亦然。目标上限取该星级的源表候选数（五星 donor 为 5，本星级为 '+x.candidateCount+'，位置码 14）；它是候选数而非已证实的命中数，且低星目标选择未经单独验证。使用声明的 10000 ms 源表时钟；donor 拟合的 9090 ms 仍仅适用于五星 501015。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+limits+fixedReferenceDisclosure(l,true)
 })
}
