// Murphy Cannon Fire II (500640-500644): a V4.1-only table projection.
// The carried lower-star normal has no measured skill-model row, so it is
// compiled from its declared star tier using the already-fitted five-star
// 500645 as template. Each lower tier scales the declared dr relative to the
// five-star dr (3.7); star tiers replace, never add. The 500640 family is the
// EW1 replacement of base 500600, so carrying it implies weapon 1..30; that
// evidence-derived gate fails closed on a contradictory weapon value. Target
// selection inherits the fitted five-star slot/Gorilla weights and buff state
// (rule stays null); lower-star target selection was not separately validated.
// The 500640/500641 marker entries in the skill model's 500660-500663 buffs
// have no damageOverAttack and are never used as a fitted model or donor. No
// child skill, buff or marker is projected. Five-star 500645, V4 and Fit are unchanged.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {loadoutOf} from './sim4.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow,exactFactor,exactRatio,fixedReferenceDisclosure} from './sim41-low-star-guards.js'

const HERO=50006,KIND='murphy-low-star-normal',STAR_GROUP=500640,FIVE=500645,FIVE_DR=3.7
const FIVE_RATIO=1.2207
const LOW_STARS={
 500640:{star:0,nr:1,ml:1,dr:1},
 500641:{star:1,nr:6,ml:1,dr:1.3},
 500642:{star:2,nr:11,ml:5,dr:1.7},
 500643:{star:3,nr:16,ml:10,dr:2.2},
 500644:{star:4,nr:21,ml:20,dr:2.85},
}
const SOURCE_NOTE='V4.1 table projection: lower-star ratio = fitted 5-star 500645 ratio 1.2207 * (declared dr / 5-star dr 3.7); declared dr 1/1.3/1.7/2.2/2.85 for 500640-500644, 1600 ms source clock. Star tiers replace, never add. Target selection inherits the fitted five-star 500645 slot/Gorilla weights and buff state (rule null: fitted target-rule accuracy 0.67 is below the 0.9 threshold) and was not separately validated for lower stars. Carried 500640-500644 implies EW1 or higher: EW1 replaces base 500600 with the 500640 family, and all 30 reverse lw_hero_unique_weapon rows for hero 50006 list 500640 from EW1. The 500640 buff key in the 500660/500661 skill-model buff maps has no damageOverAttack and is not a fitted model. No child skill, buff or marker is projected; 500660/500661/500662/500663 keep their existing inert timers, and the 500641 id shared by the 1-star skill and the 500662/500663 marker is not aliased. Not independently cross-checked against the 1.0.328 tables_lua archive. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
const exactDp=r=>Array.isArray(r?.dp)&&r.dp.length===1&&
 r.dp[0]?.[0]===2.4679&&r.dp[0]?.[1]===0.0814
// A fitted damage model must carry damageOverAttack. A buff/marker entry keyed
// 500640 or 500641 has none and must neither stand in for a model nor block us.
export const hasMurphyFittedDamageModel=id=>{
 const m=skillOf(id)
 return !!m&&typeof m==='object'&&Object.hasOwn(m,'damageOverAttack')&&
  m.damageOverAttack!==null&&typeof m.damageOverAttack==='object'&&
  Number.isFinite(m.damageOverAttack.median)
}
// Child, buff and marker fields must stay absent; unrelated extra fields are
// tolerated. op is a semantic selector elsewhere (Swift 501561) and fc is read
// by the source tables, so both are guarded here though no Murphy normal row uses them.
const ABSENT=['bf','bc','bp','tt','tp','tg','pv','pp','pc','pn','tc','ob','ap','apt','cc','ci','op','fc']
function declaredRow(r,id,spec){
 return !!r&&typeof r==='object'&&
  r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&r.nr===spec.nr&&
  r.dr===spec.dr&&r.na===1&&r.at===1&&r.iv===1600&&r.cd===1600&&r.rg===40&&r.pr===1&&r.dt===1&&
  r.oc==='1'&&exactDp(r)&&ABSENT.every(k=>r[k]===undefined)
}
const sourceAgrees=()=>Object.entries(LOW_STARS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 declaredRow(def(FIVE),FIVE,{star:5,nr:26,ml:30,dr:FIVE_DR})&&
 Object.keys(LOW_STARS).every(id=>!hasMurphyFittedDamageModel(Number(id)))&&
 hasMurphyFittedDamageModel(FIVE)
const unchangedMurphy=(unit,reason)=>({unit,receipt:null,reason})
export function murphyLowStarFactor(skillId){
 const spec=LOW_STARS[skillId]
 if(!spec)return null
 const factor=spec.dr/FIVE_DR
 return Number.isFinite(factor)&&factor>0?factor:null
}
export function projectV41MurphyLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedMurphy(unit,'unverified-murphy-low-star-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'tank'}))
  return unchangedMurphy(unit,'unverified-murphy-low-star-actor')
 const weapon=own(rawHero,'weapon')
 if(!Number.isSafeInteger(weapon)||weapon<1||weapon>30)
  return unchangedMurphy(unit,'unverified-murphy-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'murphy')
 if(!carry.ok)return unchangedMurphy(unit,carry.reason)
 const rows=carry.rows
 const parent=lowStarParentRow(rows,known,{name:'murphy',starGroup:STAR_GROUP,five:FIVE,parentSlot:1,replacedGroups:[500600],accept:id=>Object.hasOwn(LOW_STARS,id)})
 if(!parent.ok)return unchangedMurphy(unit,parent.reason)
 const parentRow=parent.parentRow,spec=LOW_STARS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedMurphy(unit,'unverified-murphy-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedMurphy(unit,'unverified-murphy-low-star-rank')
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return s?.id===FIVE||(k&&k.g===STAR_GROUP)
 }))return unchangedMurphy(unit,'murphy-low-star-parent-already-scheduled')
 const donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 if(donor?.id!==FIVE||donor.ratio!==FIVE_RATIO||donor.enemyCount!==1||donor.rule!==null||
    donor.shield!==null||donor.buffs?.length!==0||!Object.values(donor.slots??{}).some(v=>v>0)||
    !(donor.state?.dealt>0)||!(donor.state?.taken>0)||!(donor.state?.staticDealt>0)||
    !(donor.state?.countered>=0)||donor.at!==1600||donor.every!==1600)
  return unchangedMurphy(unit,'unverified-murphy-low-star-donor')
 const factor=murphyLowStarFactor(parentRow.skillId)
 const ratio=factor===null?NaN:donor.ratio*factor
 if(!Number.isFinite(ratio)||!(ratio>0))return unchangedMurphy(unit,'invalid-murphy-low-star-ratio')
 const declared=known.get(parentRow.skillId),clockMs=declared.iv,cdMs=declared.cd
 if(!Number.isSafeInteger(clockMs)||!(clockMs>0)||!Number.isSafeInteger(cdMs)||!(cdMs>0))
  return unchangedMurphy(unit,'unverified-murphy-low-star-source')
 const parentSkill={...donor,id:parentRow.skillId,at:clockMs,every:cdMs,
  ratio,slots:{...donor.slots},state:{...donor.state},buffs:[],shield:null}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,heroId:HERO,
  skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  damageRatioFactor:factor,damageRatio:ratio,donorRatio:donor.ratio,clockMs,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
export const isMurphyLowStarReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&
 Number.isInteger(x.weapon)&&x.weapon>=1&&x.weapon<=30&&
 exactFactor(x.damageRatioFactor,LOW_STARS[x.skillId].dr/FIVE_DR)&&
 exactRatio(x.damageRatio,FIVE_RATIO,x.damageRatioFactor)&&
 x.donorRatio===FIVE_RATIO&&x.clockMs===1600&&
 x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function murphyLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (xs??[]).filter(isMurphyLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=Math.round(x.damageRatioFactor*10000)/100
  const head={
   en:'Star '+x.star+' normal (skill Lv.'+x.skillLv+'): '+pct+'% of the five-star damage ratio; star tiers replace, never add (skill-table estimate).',
   de:'Standardangriff mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): '+pct+' % des 5-Sterne-Schadensverhältnisses; Sternstufen ersetzen, addieren nie (Schätzung aus der Skilltabelle).',
   zh:x.star+'星普攻（技能等级'+x.skillLv+'）：五星伤害系数的'+pct+'%；星级层级替换而不累加（技能表估算）。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+fixedReferenceDisclosure(l,true)
 })
}
