// Kimberly base Energy Assault (500900-500905): a V4.1-only table projection.
// The carried base normal has no measured skill-model row, so it is compiled
// from its declared star tier using the already-fitted five-star EW 500945 as
// donor. Each tier scales the declared dr relative to the donor dr (3.7); star
// tiers replace, never add. The 500900 family is the original base normal; EW
// 500940 replaces it when equipped. Target selection inherits the fitted EW
// 500945 slot/Gorilla weights and buff state (rule null). No child skill, buff
// or marker is projected. Five-star 500945 and the EW family are unchanged.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {loadoutOf} from './sim4.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow,exactFactor,exactRatio,fixedReferenceDisclosure} from './sim41-low-star-guards.js'

const HERO=50009,KIND='kimberly-low-star-normal',STAR_GROUP=500900,FIVE=500905,FIVE_DR=3.7
const DONOR=500945,DONOR_DR=3.7
const LOW_STARS={
 500900:{star:0,nr:1,ml:1,dr:1},
 500901:{star:1,nr:6,ml:1,dr:1.3},
 500902:{star:2,nr:11,ml:5,dr:1.7},
 500903:{star:3,nr:16,ml:10,dr:2.2},
 500904:{star:4,nr:21,ml:20,dr:2.85},
 500905:{star:5,nr:26,ml:30,dr:3.7},
}
const SOURCE_NOTE='V4.1 table projection: lower-star ratio = fitted EW five-star 500945 ratio 1.1058 * (declared dr / donor dr 3.7); declared dr 1/1.3/1.7/2.2/2.85/3.7 for 500900-500905, 1550 ms source clock. Star tiers replace, never add. Target selection inherits the fitted EW five-star 500945 slot/Gorilla weights and buff state (rule null: fitted target-rule accuracy below the 0.9 threshold) and was not separately validated for base or lower stars. Base 500900 family is the original normal; EW 500940 replaces it when equipped. No child skill, buff or marker is projected. Not independently cross-checked against the 1.0.328 tables_lua archive. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
// Base skills have no dp field; EW skills do. Verify absence for base, presence for donor.
const exactDonorDp=r=>Array.isArray(r?.dp)&&r.dp.length===2&&
 r.dp[0]?.[0]===2.3902&&r.dp[0]?.[1]===0.0777&&
 r.dp[1]?.[0]===0.03&&r.dp[1]?.[1]===0
const ABSENT=['bf','bc','bp','tt','tp','tg','pv','pp','pc','pn','tc','ob','ap','apt','cc','ci','op','fc','dp']
function declaredRow(r,id,spec){
 return !!r&&typeof r==='object'&&
  r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&r.nr===spec.nr&&
  r.dr===spec.dr&&r.na===1&&r.at===1&&r.iv===1550&&r.cd===1550&&r.rg===35&&r.pr===1&&r.dt===2&&
  r.oc==='1'&&ABSENT.every(k=>r[k]===undefined)
}
const sourceAgrees=()=>Object.entries(LOW_STARS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 Object.keys(LOW_STARS).every(id=>!hasFittedDamageModel(Number(id)))&&
 hasFittedDamageModel(DONOR)
export const hasKimberlyFittedDamageModel=id=>{
 const m=skillOf(id)
 return !!m&&typeof m==='object'&&Object.hasOwn(m,'damageOverAttack')&&
  m.damageOverAttack!==null&&typeof m.damageOverAttack==='object'&&
  Number.isFinite(m.damageOverAttack.median)
}
const hasFittedDamageModel=hasKimberlyFittedDamageModel
const unchangedKimberly=(unit,reason)=>({unit,receipt:null,reason})
export function kimberlyLowStarFactor(skillId){
 const spec=LOW_STARS[skillId]
 if(!spec)return null
 const factor=spec.dr/DONOR_DR
 return Number.isFinite(factor)&&factor>0?factor:null
}
export function projectV41KimberlyLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedKimberly(unit,'unverified-kimberly-low-star-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'tank'}))
  return unchangedKimberly(unit,'unverified-kimberly-low-star-actor')
 const weapon=own(rawHero,'weapon')
 if(!Number.isSafeInteger(weapon)||weapon<1||weapon>30)
  return unchangedKimberly(unit,'unverified-kimberly-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'kimberly')
 if(!carry.ok)return unchangedKimberly(unit,carry.reason)
 const rows=carry.rows
 const parent=lowStarParentRow(rows,known,{name:'kimberly',starGroup:STAR_GROUP,five:FIVE,parentSlot:1,replacedGroups:[500940],accept:id=>Object.hasOwn(LOW_STARS,id)})
 if(!parent.ok)return unchangedKimberly(unit,parent.reason)
 const parentRow=parent.parentRow,spec=LOW_STARS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedKimberly(unit,'unverified-kimberly-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedKimberly(unit,'unverified-kimberly-low-star-rank')
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return s?.id===DONOR||(k&&k.g===STAR_GROUP)
 }))return unchangedKimberly(unit,'kimberly-low-star-parent-already-scheduled')
 const donor=loadoutOf({id:HERO,skills:[{skillId:DONOR,skillLv:30}]})[0]
 const DONOR_RATIO=1.1058
 if(donor?.id!==DONOR||donor.ratio!==DONOR_RATIO||donor.enemyCount!==1||donor.rule!==null||
    donor.shield!==null||donor.buffs?.length!==0||!Object.values(donor.slots??{}).some(v=>v>0)||
    !(donor.state?.dealt>0)||!(donor.state?.taken>0)||!(donor.state?.staticDealt>0)||
    !(donor.state?.countered>=0)||donor.at!==1550||donor.every!==1550)
  return unchangedKimberly(unit,'unverified-kimberly-low-star-donor')
 const factor=kimberlyLowStarFactor(parentRow.skillId)
 const ratio=factor===null?NaN:donor.ratio*factor
 if(!Number.isFinite(ratio)||!(ratio>0))return unchangedKimberly(unit,'invalid-kimberly-low-star-ratio')
 const declared=known.get(parentRow.skillId),clockMs=declared.iv,cdMs=declared.cd
 if(!Number.isSafeInteger(clockMs)||!(clockMs>0)||!Number.isSafeInteger(cdMs)||!(cdMs>0))
  return unchangedKimberly(unit,'unverified-kimberly-low-star-source')
 const parentSkill={...donor,id:parentRow.skillId,at:clockMs,every:cdMs,
  ratio,slots:{...donor.slots},state:{...donor.state},buffs:[],shield:null}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,heroId:HERO,
  skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  damageRatioFactor:factor,damageRatio:ratio,donorRatio:DONOR_RATIO,clockMs,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
export const isKimberlyLowStarReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&
 Number.isInteger(x.weapon)&&x.weapon>=1&&x.weapon<=30&&
 exactFactor(x.damageRatioFactor,LOW_STARS[x.skillId].dr/DONOR_DR)&&
 exactRatio(x.damageRatio,1.1058,x.damageRatioFactor)&&
 x.donorRatio===1.1058&&x.clockMs===1550&&
 x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function kimberlyLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (xs??[]).filter(isKimberlyLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=Math.round(x.damageRatioFactor*10000)/100
  const head={
   en:'Star '+x.star+' normal (skill Lv.'+x.skillLv+'): '+pct+'% of the EW five-star damage ratio; star tiers replace, never add (skill-table estimate).',
   de:'Standardangriff mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): '+pct+' % des EW-5-Sterne-Schadensverhältnisses; Sternstufen ersetzen, addieren nie (Schätzung aus der Skilltabelle).',
   zh:x.star+'星普攻（技能等级'+x.skillLv+'）：专武五星伤害系数的'+pct+'%；星级层级替换而不累加（技能表估算）。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+fixedReferenceDisclosure(l,true)
 })
}
