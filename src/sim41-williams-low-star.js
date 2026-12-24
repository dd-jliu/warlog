// Williams Stun Bomb II (500740-500744): a V4.1-only table projection.
// The carried lower-star normal has no measured skill-model row, so it is
// compiled from its declared star tier using the already-fitted five-star
// 500745 as template. Each lower tier scales the declared dr relative to the
// five-star dr (3.7); star tiers replace, never add. The 500740 family is the
// EW1 replacement of base 500700, so carrying it implies weapon 1..30; that
// evidence-derived gate fails closed on a contradictory weapon value. No
// child skill, no buff or marker. Five-star 500745, V4 and Fit are unchanged.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {loadoutOf} from './sim4.js'

const HERO=50007,KIND='williams-low-star-normal',STAR_GROUP=500740,FIVE=500745,FIVE_DR=3.7
const FIVE_RATIO=0.7701591153187067
const LOW_STARS={
 500740:{star:0,nr:1,ml:1,dr:1},
 500741:{star:1,nr:6,ml:1,dr:1.3},
 500742:{star:2,nr:11,ml:5,dr:1.7},
 500743:{star:3,nr:16,ml:10,dr:2.2},
 500744:{star:4,nr:21,ml:20,dr:2.85},
}
const SOURCE_NOTE='V4.1 table projection: lower-star ratio = fitted 5-star 500745 ratio 0.7701591153187067 * (declared dr / 5-star dr 3.7); declared dr 1/1.3/1.7/2.2/2.85 for 500740-500744, 1350 ms source clock. Star tiers replace, never add. Carried 500740-500744 implies EW1 or higher: EW1 replaces base 500700 with the 500740 family. Not independently cross-checked against the 1.0.328 tables_lua archive. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
const exactDp=r=>Array.isArray(r?.dp)&&r.dp.length===3&&
 r.dp[0]?.[0]===2.0831&&r.dp[0]?.[1]===.0666&&
 r.dp[1]?.[0]===2&&r.dp[1]?.[1]===0&&
 r.dp[2]?.[0]===1.3&&r.dp[2]?.[1]===0
const BASE_KEYS=['id','g','ml','nr','at','iv','cd','na','dr','rg','pr','dt','oc','dp']
function declaredRow(r,id,spec){
 const keys=spec.star===0?BASE_KEYS:[...BASE_KEYS,'s']
 return !!r&&typeof r==='object'&&Reflect.ownKeys(r).length===keys.length&&keys.every(k=>Object.hasOwn(r,k))&&
  r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&r.nr===spec.nr&&
  r.dr===spec.dr&&r.na===1&&r.at===1&&r.iv===1350&&r.cd===1350&&r.rg===40&&r.pr===1&&r.dt===1&&
  r.oc==='1'&&exactDp(r)
}
const sourceAgrees=()=>Object.entries(LOW_STARS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 declaredRow(def(FIVE),FIVE,{star:5,nr:26,ml:30,dr:FIVE_DR})
const unchangedWilliams=(unit,reason)=>({unit,receipt:null,reason})
export function williamsLowStarFactor(skillId){
 const spec=LOW_STARS[skillId]
 if(!spec)return null
 const factor=spec.dr/FIVE_DR
 return Number.isFinite(factor)&&factor>0?factor:null
}
export function projectV41WilliamsLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedWilliams(unit,'unverified-williams-low-star-source')
 const rawId=own(rawHero,'id'),hp=own(rawHero,'hp'),unitType=own(rawHero,'unitType')
 if(rawId!==HERO||unit?.id!==HERO||(unitType!==undefined&&unitType!==1)||unit.target===false||
    !Number.isFinite(hp)||!(hp>0)||hp!==unit.hp||!Number.isFinite(unit.attack)||!(unit.attack>0)||
    !Number.isSafeInteger(unit.slot)||unit.slot<1||unit.slot>5||unit.slot!==index+1||
    unit.army!=='tank'||unit.gorilla!==false)
  return unchangedWilliams(unit,'unverified-williams-low-star-actor')
 const weapon=own(rawHero,'weapon')
 if(!Number.isSafeInteger(weapon)||weapon<1||weapon>30)
  return unchangedWilliams(unit,'unverified-williams-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carried=own(rawHero,'skills')
 if(!Array.isArray(carried)||!carried.length||carried.length>64)
  return unchangedWilliams(unit,'unverified-williams-low-star-carry')
 const rows=Array.from({length:carried.length},(_,i)=>{
  const s=own(carried,i)
  return s&&typeof s==='object'?{skillId:own(s,'skillId'),skillLv:own(s,'skillLv'),slot:own(s,'slot')}:null
 })
 if(rows.some(r=>!r||!known.has(r.skillId))||
    new Set(rows.map(r=>r.slot)).size!==rows.length||new Set(rows.map(r=>r.skillId)).size!==rows.length||
    rows.some(r=>!Number.isSafeInteger(r.slot)||r.slot<0||!Number.isSafeInteger(r.skillLv)||r.skillLv<1))
  return unchangedWilliams(unit,'unverified-williams-low-star-carry')
 const parents=rows.filter(r=>known.get(r.skillId).g===STAR_GROUP)
 const parentRow=parents[0],spec=parents.length===1?LOW_STARS[parentRow.skillId]:null
 if(!spec||parentRow.skillId===FIVE)return unchangedWilliams(unit,'missing-or-competing-williams-low-star-parent')
 if(parentRow.skillLv>spec.ml)return unchangedWilliams(unit,'unverified-williams-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedWilliams(unit,'unverified-williams-low-star-rank')
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return s?.id===FIVE||(k&&k.g===STAR_GROUP)
 }))return unchangedWilliams(unit,'williams-low-star-parent-already-scheduled')
 const donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 if(donor?.id!==FIVE||donor.ratio!==FIVE_RATIO||donor.enemyCount!==1||
    (donor.rule!==null&&typeof donor.rule!=='function')||
    donor.shield!==null||donor.buffs?.length!==0||!Object.values(donor.slots??{}).some(v=>v>0)||
    !(donor.state?.dealt>0)||!(donor.state?.taken>0)||!(donor.state?.staticDealt>0)||
    !(donor.state?.countered>=0)||donor.at!==1350||donor.every!==1350)
  return unchangedWilliams(unit,'unverified-williams-low-star-donor')
 const factor=williamsLowStarFactor(parentRow.skillId)
 const ratio=factor===null?NaN:donor.ratio*factor
 if(!Number.isFinite(ratio)||!(ratio>0))return unchangedWilliams(unit,'invalid-williams-low-star-ratio')
 const declared=known.get(parentRow.skillId),clockMs=declared.iv,cdMs=declared.cd
 if(!Number.isSafeInteger(clockMs)||!(clockMs>0)||!Number.isSafeInteger(cdMs)||!(cdMs>0))
  return unchangedWilliams(unit,'unverified-williams-low-star-source')
 const parentSkill={...donor,id:parentRow.skillId,at:clockMs,every:cdMs,
  ratio,slots:{...donor.slots},state:{...donor.state},buffs:[],shield:null}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,heroId:HERO,
  skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  damageRatioFactor:factor,damageRatio:ratio,donorRatio:donor.ratio,clockMs,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
export const isWilliamsLowStarReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&
 Number.isInteger(x.weapon)&&x.weapon>=1&&x.weapon<=30&&
 Number.isFinite(x.damageRatioFactor)&&x.damageRatioFactor===LOW_STARS[x.skillId].dr/FIVE_DR&&
 Number.isFinite(x.damageRatio)&&x.damageRatio===FIVE_RATIO*x.damageRatioFactor&&
 x.donorRatio===FIVE_RATIO&&x.clockMs===1350&&
 x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function williamsLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (xs??[]).filter(isWilliamsLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=Math.round(x.damageRatioFactor*10000)/100
  const head={
   en:'Star '+x.star+' normal (skill Lv.'+x.skillLv+'): '+pct+'% of the five-star damage ratio; star tiers replace, never add (skill-table estimate).',
   de:'Standardangriff mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): '+pct+' % des 5-Sterne-Schadensverhältnisses; Sternstufen ersetzen, addieren nie (Schätzung aus der Skilltabelle).',
   zh:x.star+'星普攻（技能等级'+x.skillLv+'）：五星伤害系数的'+pct+'%；星级层级替换而不累加（技能表估算）。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head
 })
}
