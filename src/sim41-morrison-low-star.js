// Morrison base Armor-Piercing Shot (502010-502014): a V4.1-only table projection.
// The carried base tactic has no measured skill-model row, so it is compiled
// from its declared star tier using the already-fitted five-star 502015 as
// donor. Each tier scales the declared dr relative to the donor dr (2.2); star
// tiers replace, never add. The 502010 family is the base tactic an unequipped
// Morrison keeps: exclusive-weapon level 10 replaces it with the 502050 family
// (Devastation Barrage), whose 502090/502091 Shell children only exist next to
// that weapon tactic, so carrying 502010-502014 implies weapon 0..9; that
// evidence-derived gate fails closed on a missing, non-integer or out-of-range
// weapon value and on a carry that also lists 502050, 502090 or 502091.
// Target selection inherits the fitted 502015 slot/Gorilla weights and buff
// state (rule null: fitted target-rule accuracy below the 0.9 threshold); lower
// stars were not separately validated. The clock is the declared source clock
// (10000 ms first and repeat): the donor's fitted 9090 ms first cast and repeat
// stay scoped to the five-star 502015 and are not extended here.
// Every source row of the family declares its own defense-down marker through
// bf (own id) and bc '1'; that marker is NOT projected, and neither is the
// catalog-only 502099 child. The ratio scales the declared dr only: the source
// configured hit counts (10/10/15/15/20/20) and the per-level rate bases
// (0.44/0.44/0.429/0.429/0.369) are not modelled, so 502011 and 502012 share a
// ratio and 502013 and 502014 share a ratio. Five-star 502015 is unchanged.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {loadoutOf} from './sim4.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow,exactFactor,exactRatio,fixedReferenceDisclosure} from './sim41-low-star-guards.js'

const HERO=50020,KIND='morrison-low-star-tactic',STAR_GROUP=502010,FIVE=502015,FIVE_DR=2.2
const DONOR=502015,DONOR_DR=2.2,DONOR_RATIO=1.0361,DONOR_CLOCK_MS=9090,CLOCK_MS=10000
const EW_GROUP=502050,EW_CHILD_GROUPS=[502090,502091],CATALOG_CHILD=502099
const LOW_STARS={
 502010:{star:0,nr:1,ml:1,dr:1},
 502011:{star:1,nr:6,ml:1,dr:1.3},
 502012:{star:2,nr:11,ml:5,dr:1.3},
 502013:{star:3,nr:16,ml:10,dr:1.7},
 502014:{star:4,nr:21,ml:20,dr:1.7},
}
const FIVE_SPEC={star:5,nr:26,ml:30,dr:FIVE_DR}
const SOURCE_NOTE='V4.1 table projection: lower-star ratio = fitted five-star 502015 damageOverAttack median 1.0361 * (declared dr / donor dr 2.2); declared dr 1/1.3/1.3/1.7/1.7 for 502010-502014 against 2.2 for 502015, 10000 ms declared source clock for the first cast and every repeat. The donor fitted 9090 ms first cast and repeat stay scoped to the five-star 502015 and are not extended to lower tiers. Star tiers replace, never add. Target selection inherits the fitted 502015 slot/Gorilla weights and buff state (rule null: fitted target-rule accuracy below the 0.9 threshold) and was not separately validated for lower stars. Carried 502010-502014 implies exclusive weapon 0-9: weapon level 10 replaces the base tactic with the 502050 family and the 502090/502091 Shell children exist only next to that weapon tactic. Every source row of the family declares its own defense-down marker through bf (own id) and bc 1; that marker is not projected, and neither is the catalog-only 502099 child. The ratio scales the declared dr only: the source configured hit counts 10/10/15/15/20/20 and the per-level rate bases 0.44/0.44/0.429/0.429/0.369 are not modelled, so 502011 and 502012 share a ratio and 502013 and 502014 share a ratio. Not independently cross-checked against the 1.0.328 tables_lua archive. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
const ABSENT=['na','tt','tp','tg','pv','pp','pc','pn','tc','ob','ap','apt','cc','ci','op','fc','dp']
function declaredRow(r,id,spec){
 return !!r&&typeof r==='object'&&
  r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&r.nr===spec.nr&&
  r.dr===spec.dr&&r.at===1&&r.iv===CLOCK_MS&&r.cd===CLOCK_MS&&r.rg===40&&r.pr===2&&r.dt===1&&
  r.oc==='4'&&r.bf===String(id)&&r.bc==='1'&&ABSENT.every(k=>r[k]===undefined)
}
// The weapon gate and the marker/child disclosures rest on these source rows.
const replacementAgrees=()=>{
 const ew=def(EW_GROUP),c1=def(EW_CHILD_GROUPS[0]),c2=def(EW_CHILD_GROUPS[1]),cat=def(CATALOG_CHILD)
 return ew?.g===EW_GROUP&&ew.bf===String(FIVE)&&ew.bc==='1'&&
  c1?.g===EW_CHILD_GROUPS[0]&&c1.tp===EW_GROUP&&c1.tg===EW_GROUP&&
  c2?.g===EW_CHILD_GROUPS[1]&&c2.tp===EW_GROUP&&c2.tg===EW_GROUP&&
  cat?.tp===STAR_GROUP&&cat.tg===STAR_GROUP
}
export const hasMorrisonFittedDamageModel=id=>{
 const m=skillOf(id)
 return !!m&&typeof m==='object'&&Object.hasOwn(m,'damageOverAttack')&&
  m.damageOverAttack!==null&&typeof m.damageOverAttack==='object'&&
  Number.isFinite(m.damageOverAttack.median)
}
const sourceAgrees=()=>Object.entries(LOW_STARS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 declaredRow(def(FIVE),FIVE,FIVE_SPEC)&&replacementAgrees()&&
 Object.keys(LOW_STARS).every(id=>!hasMorrisonFittedDamageModel(Number(id)))&&
 hasMorrisonFittedDamageModel(DONOR)
const unchangedMorrison=(unit,reason)=>({unit,receipt:null,reason})
export function morrisonLowStarFactor(skillId){
 const spec=LOW_STARS[skillId]
 if(!spec)return null
 const factor=spec.dr/DONOR_DR
 return Number.isFinite(factor)&&factor>0?factor:null
}
export function projectV41MorrisonLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedMorrison(unit,'unverified-morrison-low-star-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'air'}))
  return unchangedMorrison(unit,'unverified-morrison-low-star-actor')
 const weapon=own(rawHero,'weapon')
 if(!Number.isSafeInteger(weapon)||weapon<0||weapon>9)
  return unchangedMorrison(unit,'unverified-morrison-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'morrison')
 if(!carry.ok)return unchangedMorrison(unit,carry.reason)
 const rows=carry.rows
 const parent=lowStarParentRow(rows,known,{name:'morrison',starGroup:STAR_GROUP,five:FIVE,parentSlot:2,
  replacedGroups:[EW_GROUP,...EW_CHILD_GROUPS],accept:id=>Object.hasOwn(LOW_STARS,id)})
 if(!parent.ok)return unchangedMorrison(unit,parent.reason)
 const parentRow=parent.parentRow,spec=LOW_STARS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedMorrison(unit,'unverified-morrison-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedMorrison(unit,'unverified-morrison-low-star-rank')
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return s?.id===DONOR||(k&&k.g===STAR_GROUP)
 }))return unchangedMorrison(unit,'morrison-low-star-parent-already-scheduled')
 const donor=loadoutOf({id:HERO,skills:[{skillId:DONOR,skillLv:30}]})[0]
 if(donor?.id!==DONOR||donor.ratio!==DONOR_RATIO||donor.enemyCount!==1||donor.rule!==null||
    donor.shield!==null||donor.buffs?.length!==0||!Object.values(donor.slots??{}).some(v=>v>0)||
    !(donor.gorilla>0)||!(donor.state?.dealt>0)||!(donor.state?.taken>0)||!(donor.state?.staticDealt>0)||
    !(donor.state?.countered>=0)||donor.at!==DONOR_CLOCK_MS||donor.every!==DONOR_CLOCK_MS)
  return unchangedMorrison(unit,'unverified-morrison-low-star-donor')
 const factor=morrisonLowStarFactor(parentRow.skillId)
 const ratio=factor===null?NaN:donor.ratio*factor
 if(!Number.isFinite(ratio)||!(ratio>0))return unchangedMorrison(unit,'invalid-morrison-low-star-ratio')
 const declared=known.get(parentRow.skillId),clockMs=declared.iv,cdMs=declared.cd
 if(clockMs!==CLOCK_MS||cdMs!==CLOCK_MS)
  return unchangedMorrison(unit,'unverified-morrison-low-star-source')
 const parentSkill={...donor,id:parentRow.skillId,at:clockMs,every:cdMs,
  ratio,slots:{...donor.slots},state:{...donor.state},buffs:[],shield:null}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,heroId:HERO,
  skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  damageRatioFactor:factor,damageRatio:ratio,donorRatio:DONOR_RATIO,clockMs,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
// A receipt may only describe a projected lower tier: the five-star 502015 is
// never a low-star receipt, and a weapon stage that replaced the family is out.
export const isMorrisonLowStarReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&
 Number.isInteger(x.weapon)&&x.weapon>=0&&x.weapon<=9&&
 exactFactor(x.damageRatioFactor,LOW_STARS[x.skillId].dr/DONOR_DR)&&
 exactRatio(x.damageRatio,DONOR_RATIO,x.damageRatioFactor)&&
 x.donorRatio===DONOR_RATIO&&x.clockMs===CLOCK_MS&&
 x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function morrisonLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (xs??[]).filter(isMorrisonLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=Math.round(x.damageRatioFactor*10000)/100
  const head={
   en:'Star '+x.star+' base tactic (skill Lv.'+x.skillLv+'): '+pct+'% of the five-star damage ratio; star tiers replace, never add (skill-table estimate).',
   de:'Basistaktik mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): '+pct+' % des 5-Sterne-Schadensverhältnisses; Sternstufen ersetzen, addieren nie (Schätzung aus der Skilltabelle).',
   zh:x.star+'星基础战技（技能等级'+x.skillLv+'）：五星伤害系数的'+pct+'%；星级层级替换而不累加（技能表估算）。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+fixedReferenceDisclosure(l,true)
 })
}
