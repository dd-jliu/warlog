// Tesla base Lightning Chain (501600-501604): a V4.1-only table projection.
// The carried lower-star normal has no measured skill-model row, so it is
// compiled from its declared star tier using the already-fitted five-star
// 501605 as donor. Each tier scales the declared dr relative to the donor dr
// (3.7); star tiers replace, never add. Source classification: lw_hero_skill
// 501600-501605 (1.0.328) declare is_normal_attack=1, priority 1 and a
// 1350 ms clock, so this family is the base normal attack; 501610-501615 is
// the base tactic. The 501600-501605 source rows declare no dp, child skill,
// buff or marker field, so no chain, bounce, packet or marker is projected:
// the name "Lightning Chain" is not evidence of a multi-target chain. Target
// selection inherits the fitted donor row exactly (one enemy target, enemy
// slot 1 only, no Gorilla weight, rule null). That donor sample is narrow: 7
// casts from 1 caster with 6 damaging hits, every observed hit on enemy slot
// 1, and the donor clock equals the declared 1350 ms source clock. Lower-star
// target selection was not separately validated and no generalization beyond
// that sample is claimed. The 501600-501605 source rows declare no fallback or
// secondary selector field, so with no living enemy in slot 1 the projected
// row hits nobody exactly as the fitted 501605 row does; no fallback is
// projected. The base family is replaced by the 501640
// exclusive-weapon family from EW1 (lw_hero_unique_weapon 50016001-50016030
// list 501640 in the normal slot at every level and never list 501600), so
// this projection requires weapon 0 and abstains on a missing, non-integer or
// positive weapon value; a carried 501640 family contradicts the premise and
// abstains. The 501610 base tactic, five-star 501605, the 501640-501645
// exclusive-weapon family, V4 and Fit are unchanged.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {loadoutOf} from './sim4.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow,exactFactor,exactRatio,fixedReferenceDisclosure} from './sim41-low-star-guards.js'

const HERO=50016,KIND='tesla-chain-low-star-normal',STAR_GROUP=501600,FIVE=501605,FIVE_DR=3.7
const FIVE_RATIO=0.2994
// The exclusive-weapon family that replaces the base normal from EW1.
const EW_FAMILY=501640
// The pinned donor sample. Any change to the fitted row fails closed instead
// of silently projecting from a different evidence base.
const DONOR_SAMPLE=Object.freeze({casts:7,casters:1,hits:6,castsWithDamage:6,slots:'{"1":7}'})
const LOW_STARS={
 501600:{star:0,nr:1,ml:1,dr:1},
 501601:{star:1,nr:6,ml:1,dr:1.3},
 501602:{star:2,nr:11,ml:5,dr:1.7},
 501603:{star:3,nr:16,ml:10,dr:2.2},
 501604:{star:4,nr:21,ml:20,dr:2.85},
}
const SOURCE_NOTE='V4.1 table projection: lower-star ratio = fitted 5-star 501605 ratio 0.2994 * (declared dr / 5-star dr 3.7); declared dr 1/1.3/1.7/2.2/2.85 for 501600-501604, 1350 ms source clock (the fitted donor interval is also 1350 ms). Star tiers replace, never add. 501600-501605 declare is_normal_attack=1 with priority 1 in the 1.0.328 skill table, so this is the base normal attack. Target selection inherits the fitted five-star 501605 row exactly (one enemy target, enemy slot 1 only, no Gorilla weight, rule null) and was not separately validated for lower stars. That donor sample is narrow: 7 casts from 1 caster with 6 damaging hits, every observed hit on enemy slot 1; no generalization beyond that sample is claimed. The 501600-501605 source rows declare no dp, child skill, buff or marker field, so no chain, bounce, packet or marker is projected. The source rows declare no fallback or secondary selector field, so with no living enemy in slot 1 the projected row hits nobody exactly as the fitted 501605 row does; no fallback is projected. Carried 501600-501604 requires weapon 0: the 1.0.328 unique-weapon rows 50016001-50016030 list 501640 in the normal slot at every level and never list 501600, so the base normal is replaced from EW1 and a carried 501640 family abstains. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
// A fitted damage model must carry damageOverAttack. A buff/marker entry keyed
// by one of these ids has none and must neither stand in for a model nor block us.
export const hasTeslaChainFittedDamageModel=id=>{
 const m=skillOf(id)
 return !!m&&typeof m==='object'&&Object.hasOwn(m,'damageOverAttack')&&
  m.damageOverAttack!==null&&typeof m.damageOverAttack==='object'&&
  Number.isFinite(m.damageOverAttack.median)
}
// Child, chain, buff, marker and selector fields must stay absent. The 501640
// exclusive-weapon rows do carry bf, bc and dp; the base rows carry none of
// them, and none is projected here.
const ABSENT=['bf','bc','bp','tt','tp','tg','pv','pp','pc','pn','tc','ob','ap','apt','cc','ci','op','fc','dp']
function declaredRow(r,id,spec){
 return !!r&&typeof r==='object'&&
  r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&r.nr===spec.nr&&
  r.dr===spec.dr&&r.na===1&&r.at===1&&r.iv===1350&&r.cd===1350&&r.rg===40&&r.pr===1&&r.dt===2&&
  r.oc==='1'&&ABSENT.every(k=>r[k]===undefined)
}
// The donor must still be exactly the pinned single-target, slot-1-only,
// 1350 ms fitted row this projection was reviewed against.
const donorAgrees=()=>{
 const m=skillOf(FIVE)
 if(!m||typeof m!=='object')return false
 const dmg=own(m,'damageOverAttack'),enemy=own(m,'enemyTargets'),ally=own(m,'allyTargets'),slots=own(m,'enemySlots')
 return m.heroes?.length===1&&m.heroes[0]===HERO&&
  own(m,'casts')===DONOR_SAMPLE.casts&&own(m,'casters')===DONOR_SAMPLE.casters&&
  own(m,'hits')===DONOR_SAMPLE.hits&&own(m,'castsWithDamage')===DONOR_SAMPLE.castsWithDamage&&
  own(m,'intervalMs')===1350&&own(m,'firstCastMs')===1350&&
  dmg!==null&&typeof dmg==='object'&&dmg.median===FIVE_RATIO&&dmg.n===DONOR_SAMPLE.hits&&
  enemy!==null&&typeof enemy==='object'&&Object.keys(enemy).join(',')==='1'&&
  ally!==null&&typeof ally==='object'&&Object.keys(ally).join(',')==='0'&&
  slots!==null&&typeof slots==='object'&&JSON.stringify(slots)===DONOR_SAMPLE.slots&&
  own(m,'targetRule')===null&&own(m,'buffs')!==null&&typeof own(m,'buffs')==='object'&&
  Object.keys(own(m,'buffs')).length===0
}
const sourceAgrees=()=>Object.entries(LOW_STARS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 declaredRow(def(FIVE),FIVE,{star:5,nr:26,ml:30,dr:FIVE_DR})&&
 Object.keys(LOW_STARS).every(id=>!hasTeslaChainFittedDamageModel(Number(id)))&&
 hasTeslaChainFittedDamageModel(FIVE)&&donorAgrees()
const unchangedTeslaChain=(unit,reason)=>({unit,receipt:null,reason})
export function teslaChainLowStarFactor(skillId){
 const spec=LOW_STARS[skillId]
 if(!spec)return null
 const factor=spec.dr/FIVE_DR
 return Number.isFinite(factor)&&factor>0?factor:null
}
export function projectV41TeslaChainLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedTeslaChain(unit,'unverified-tesla-chain-low-star-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'missile'}))
  return unchangedTeslaChain(unit,'unverified-tesla-chain-low-star-actor')
 const weapon=own(rawHero,'weapon')
 if(!Number.isSafeInteger(weapon)||weapon!==0)
  return unchangedTeslaChain(unit,'unverified-tesla-chain-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'tesla-chain')
 if(!carry.ok)return unchangedTeslaChain(unit,carry.reason)
 const rows=carry.rows
 const parent=lowStarParentRow(rows,known,{name:'tesla-chain',starGroup:STAR_GROUP,five:FIVE,
  parentSlot:1,replacedGroups:[EW_FAMILY],accept:id=>Object.hasOwn(LOW_STARS,id)})
 if(!parent.ok)return unchangedTeslaChain(unit,parent.reason)
 const parentRow=parent.parentRow,spec=LOW_STARS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedTeslaChain(unit,'unverified-tesla-chain-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedTeslaChain(unit,'unverified-tesla-chain-low-star-rank')
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return s?.id===FIVE||(k&&k.g===STAR_GROUP)
 }))return unchangedTeslaChain(unit,'tesla-chain-low-star-parent-already-scheduled')
 const donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 if(donor?.id!==FIVE||donor.ratio!==FIVE_RATIO||donor.enemyCount!==1||donor.rule!==null||
    donor.shield!==null||donor.buffs?.length!==0||donor.gorilla!==0||
    JSON.stringify(donor.slots)!==DONOR_SAMPLE.slots||
    !(donor.state?.dealt>0)||!(donor.state?.taken>0)||!(donor.state?.staticDealt>0)||
    !(donor.state?.countered>=0)||donor.at!==1350||donor.every!==1350)
  return unchangedTeslaChain(unit,'unverified-tesla-chain-low-star-donor')
 const factor=teslaChainLowStarFactor(parentRow.skillId)
 const ratio=factor===null?NaN:donor.ratio*factor
 if(!Number.isFinite(ratio)||!(ratio>0))return unchangedTeslaChain(unit,'invalid-tesla-chain-low-star-ratio')
 const declared=known.get(parentRow.skillId),clockMs=declared.iv,cdMs=declared.cd
 if(!Number.isSafeInteger(clockMs)||!(clockMs>0)||!Number.isSafeInteger(cdMs)||!(cdMs>0))
  return unchangedTeslaChain(unit,'unverified-tesla-chain-low-star-source')
 const parentSkill={...donor,id:parentRow.skillId,at:clockMs,every:cdMs,
  ratio,slots:{...donor.slots},state:{...donor.state},buffs:[],shield:null}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,heroId:HERO,
  skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  damageRatioFactor:factor,damageRatio:ratio,donorRatio:donor.ratio,clockMs,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
export const isTeslaChainLowStarReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&
 x.weapon===0&&
 exactFactor(x.damageRatioFactor,LOW_STARS[x.skillId].dr/FIVE_DR)&&
 exactRatio(x.damageRatio,FIVE_RATIO,x.damageRatioFactor)&&x.donorRatio===FIVE_RATIO&&x.clockMs===1350&&
 x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function teslaChainLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (xs??[]).filter(isTeslaChainLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=Math.round(x.damageRatioFactor*10000)/100
  const head={
   en:'Star '+x.star+' base normal attack (skill Lv.'+x.skillLv+'): '+pct+'% of the five-star damage ratio; star tiers replace, never add (skill-table estimate).',
   de:'Standardangriff mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): '+pct+' % des 5-Sterne-Schadensverhältnisses; Sternstufen ersetzen, addieren nie (Schätzung aus der Skilltabelle).',
   zh:x.star+'星基础普攻（技能等级'+x.skillLv+'）：五星伤害系数的'+pct+'%；星级层级替换而不累加（技能表估算）。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+fixedReferenceDisclosure(l,true)
 })
}
