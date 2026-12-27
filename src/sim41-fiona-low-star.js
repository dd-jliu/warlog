// Fiona base Atomic Blast (501410-501414): a V4.1-only table projection.
// The carried lower-star base tactic has no measured damage model, so it is
// compiled from its declared star tier using the already-fitted five-star
// 501415 as template. Each lower tier scales the declared dr relative to the
// five-star dr (3.7); star tiers replace, never add. The base 501410 family is
// the tactic an unequipped Fiona keeps: EW10 replaces it with 501450 (501460 at
// EW30) and 501470 only exists at EW20+, so carrying 501410-501414 implies
// weapon 0..9; that evidence-derived gate fails closed on a missing,
// non-integer or out-of-range weapon value. Target selection inherits the
// fitted five-star slot/Gorilla weights and buff state (rule stays null);
// lower-star target selection was not separately validated. The clock is the
// declared source clock (10000 ms first and repeat): the donor's fitted
// 9090 ms first cast and the exact +10% opening-speed recurrence rule stay
// scoped to the five-star 501415 and are not extended here. 501414 has a
// statistics row without damage in the skill model and is never a donor. No
// child skill, buff, marker or weapon dispel is projected. Five-star 501415,
// the 501450/501460 weapon tactics, V4 and Fit are unchanged.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {loadoutOf} from './sim4.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow,exactFactor,exactRatio,fixedReferenceDisclosure} from './sim41-low-star-guards.js'

const HERO=50014,KIND='fiona-low-star-tactic',STAR_GROUP=501410,FIVE=501415,FIVE_DR=3.7
const FIVE_RATIO=2.2439,FIVE_FIRST_MS=9090,CLOCK_MS=10000
const LOW_STARS={
 501410:{star:0,nr:1,ml:1,dr:1},
 501411:{star:1,nr:6,ml:1,dr:1.3},
 501412:{star:2,nr:11,ml:5,dr:1.7},
 501413:{star:3,nr:16,ml:10,dr:2.2},
 501414:{star:4,nr:21,ml:20,dr:2.85},
}
const SOURCE_NOTE='V4.1 table projection: lower-star ratio = fitted 5-star 501415 ratio 2.2439 * (declared dr / 5-star dr 3.7); declared dr 1/1.3/1.7/2.2/2.85 for 501410-501414, 10000 ms declared source clock for the first cast and every repeat. The donor fitted 9090 ms first cast and the exact +10% opening tactic-cooldown recurrence rule stay scoped to the five-star 501415 and are not extended to lower tiers. Star tiers replace, never add. Target selection inherits the fitted five-star 501415 slot/Gorilla weights and buff state (rule null) and was not separately validated for lower stars. Carried 501410-501414 implies EW 0-9: EW10 replaces the base tactic with 501450 (501460 at EW30) and 501470 exists only at EW20+. The 501414 skill-model row is a statistics row without damage and is never a donor. No child skill, buff, marker or weapon dispel is projected; 501499 is not projected. Not independently cross-checked against the 1.0.328 tables_lua archive. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
// A fitted damage model must carry damageOverAttack. The 501414 statistics row
// has none, so it neither stands in for a model nor blocks the projection.
export const hasFionaFittedDamageModel=id=>{
 const m=skillOf(id)
 return !!m&&typeof m==='object'&&Object.hasOwn(m,'damageOverAttack')&&
  m.damageOverAttack!==null&&typeof m.damageOverAttack==='object'&&
  Number.isFinite(m.damageOverAttack.median)
}
// The base tactic rows declare no normal-attack, damage-parameter, buff,
// child, passive or weapon field. Unrelated extra fields are tolerated.
const ABSENT=['na','dp','bf','bc','bp','tt','tp','tg','pv','pp','pc','pn','tc','ob','ap','apt','cc','ci','op','fc']
function declaredRow(r,id,spec){
 return !!r&&typeof r==='object'&&
  r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&r.nr===spec.nr&&
  r.dr===spec.dr&&r.at===1&&r.iv===CLOCK_MS&&r.cd===CLOCK_MS&&r.rg===20&&r.pr===2&&r.dt===1&&
  r.oc==='4'&&ABSENT.every(k=>r[k]===undefined)
}
const sourceAgrees=()=>Object.entries(LOW_STARS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 declaredRow(def(FIVE),FIVE,{star:5,nr:26,ml:30,dr:FIVE_DR})&&
 Object.keys(LOW_STARS).every(id=>!hasFionaFittedDamageModel(Number(id)))&&
 hasFionaFittedDamageModel(FIVE)
const unchangedFiona=(unit,reason)=>({unit,receipt:null,reason})
export function fionaLowStarFactor(skillId){
 const spec=LOW_STARS[skillId]
 if(!spec)return null
 const factor=spec.dr/FIVE_DR
 return Number.isFinite(factor)&&factor>0?factor:null
}
export function projectV41FionaLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedFiona(unit,'unverified-fiona-low-star-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'missile'}))
  return unchangedFiona(unit,'unverified-fiona-low-star-actor')
 const weapon=own(rawHero,'weapon')
 if(!Number.isSafeInteger(weapon)||weapon<0||weapon>9)
  return unchangedFiona(unit,'unverified-fiona-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'fiona')
 if(!carry.ok)return unchangedFiona(unit,carry.reason)
 const rows=carry.rows
 const parent=lowStarParentRow(rows,known,{name:'fiona',starGroup:STAR_GROUP,five:FIVE,
  parentSlot:2,replacedGroups:[501450,501460,501470],accept:id=>Object.hasOwn(LOW_STARS,id)})
 if(!parent.ok)return unchangedFiona(unit,parent.reason)
 const parentRow=parent.parentRow,spec=LOW_STARS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedFiona(unit,'unverified-fiona-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedFiona(unit,'unverified-fiona-low-star-rank')
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return s?.id===FIVE||(k&&k.g===STAR_GROUP)
 }))return unchangedFiona(unit,'fiona-low-star-parent-already-scheduled')
 const donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 if(donor?.id!==FIVE||donor.ratio!==FIVE_RATIO||donor.enemyCount!==6||donor.rule!==null||
    donor.shield!==null||donor.buffs?.length!==0||!Object.values(donor.slots??{}).some(v=>v>0)||
    !(donor.gorilla>0)||!(donor.state?.dealt>0)||!(donor.state?.taken>0)||
    !(donor.state?.staticDealt>0)||!(donor.state?.countered>=0)||
    donor.at!==FIVE_FIRST_MS||donor.every!==CLOCK_MS)
  return unchangedFiona(unit,'unverified-fiona-low-star-donor')
 const factor=fionaLowStarFactor(parentRow.skillId)
 const ratio=factor===null?NaN:donor.ratio*factor
 if(!Number.isFinite(ratio)||!(ratio>0))return unchangedFiona(unit,'invalid-fiona-low-star-ratio')
 const declared=known.get(parentRow.skillId),clockMs=declared.iv,cdMs=declared.cd
 if(!Number.isSafeInteger(clockMs)||!(clockMs>0)||!Number.isSafeInteger(cdMs)||!(cdMs>0))
  return unchangedFiona(unit,'unverified-fiona-low-star-source')
 const parentSkill={...donor,id:parentRow.skillId,at:clockMs,every:cdMs,
  ratio,slots:{...donor.slots},state:{...donor.state},buffs:[],shield:null}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,heroId:HERO,
  skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  damageRatioFactor:factor,damageRatio:ratio,donorRatio:donor.ratio,clockMs,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
export const isFionaLowStarReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&
 Number.isInteger(x.weapon)&&x.weapon>=0&&x.weapon<=9&&
 exactFactor(x.damageRatioFactor,LOW_STARS[x.skillId].dr/FIVE_DR)&&
 exactRatio(x.damageRatio,FIVE_RATIO,x.damageRatioFactor)&&
 x.donorRatio===FIVE_RATIO&&x.clockMs===CLOCK_MS&&
 x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function fionaLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (xs??[]).filter(isFionaLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=Math.round(x.damageRatioFactor*10000)/100
  const head={
   en:'Star '+x.star+' base tactic (skill Lv.'+x.skillLv+'): '+pct+'% of the five-star damage ratio; star tiers replace, never add (skill-table estimate).',
   de:'Basistaktik mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): '+pct+' % des 5-Sterne-Schadensverhältnisses; Sternstufen ersetzen, addieren nie (Schätzung aus der Skilltabelle).',
   zh:x.star+'星基础战技（技能等级'+x.skillLv+'）：五星伤害系数的'+pct+'%；星级层级替换而不累加（技能表估算）。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+fixedReferenceDisclosure(l,true)
 })
}
