// Lucius Lightning Triple Strike II (502140-502144): a V4.1-only table projection.
// The carried lower-star normal has no measured skill-model row, so it is
// compiled from its declared star tier using the already-fitted five-star
// 502145 as template. Each lower tier scales the declared dr relative to the
// five-star dr (3.7); star tiers replace, never add. The 502140 family is the
// EW1 replacement of base 502100, so carrying it implies weapon 1..30; that
// evidence-derived gate fails closed on a contradictory weapon value. Target
// selection inherits the fitted five-star slot/Gorilla weights and buff state
// (rule stays null); lower-star target selection was not separately validated.
// No child skill, buff or marker is projected: the 502180/502190 aid shield is
// not extended to low-star parents. Five-star 502145, V4 and Fit are unchanged.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {loadoutOf} from './sim4.js'

const HERO=50021,KIND='lucius-low-star-normal',STAR_GROUP=502140,FIVE=502145,FIVE_DR=3.7
const FIVE_RATIO=0.5401745763361471
const LOW_STARS={
 502140:{star:0,nr:1,ml:1,dr:1},
 502141:{star:1,nr:6,ml:1,dr:1.3},
 502142:{star:2,nr:11,ml:5,dr:1.7},
 502143:{star:3,nr:16,ml:10,dr:2.2},
 502144:{star:4,nr:21,ml:20,dr:2.85},
}
const SOURCE_NOTE='V4.1 table projection: lower-star ratio = fitted 5-star 502145 ratio 0.5401745763361471 * (declared dr / 5-star dr 3.7); declared dr 1/1.3/1.7/2.2/2.85 for 502140-502144, 1000 ms source clock. Star tiers replace, never add. Target selection inherits the fitted five-star 502145 slot/Gorilla weights and buff state (rule null: fitted target-rule accuracy 0.593 is below the 0.9 threshold) and was not separately validated for lower stars. Carried 502140-502144 implies EW1 or higher: EW1 replaces base 502100 with the 502140 family, and all 30 reverse lw_hero_unique_weapon rows for hero 50021 list 502140 from EW1. No child skill, buff or marker is projected; the 502180/502190 aid shield is not extended to low-star parents. Not independently cross-checked against the 1.0.328 tables_lua archive. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
const exactDp=r=>Array.isArray(r?.dp)&&r.dp.length===4&&
 r.dp[0]?.[0]===1.5392&&r.dp[0]?.[1]===0.0518&&
 r.dp[1]?.[0]===2&&r.dp[1]?.[1]===0&&
 r.dp[2]?.[0]===0.03&&r.dp[2]?.[1]===0&&
 r.dp[3]?.[0]===3&&r.dp[3]?.[1]===0
// Child, buff and marker fields must stay absent; unrelated extra fields are tolerated.
const ABSENT=['bf','bc','bp','tt','tp','tg','pv','pp','pc','pn','tc','ob','ap','apt','cc','ci']
function declaredRow(r,id,spec){
 return !!r&&typeof r==='object'&&
  r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&r.nr===spec.nr&&
  r.dr===spec.dr&&r.na===1&&r.at===1&&r.iv===1000&&r.cd===1000&&r.rg===40&&r.pr===1&&r.dt===1&&
  r.oc==='1'&&exactDp(r)&&ABSENT.every(k=>r[k]===undefined)
}
const sourceAgrees=()=>Object.entries(LOW_STARS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 declaredRow(def(FIVE),FIVE,{star:5,nr:26,ml:30,dr:FIVE_DR})
const unchangedLucius=(unit,reason)=>({unit,receipt:null,reason})
export function luciusLowStarFactor(skillId){
 const spec=LOW_STARS[skillId]
 if(!spec)return null
 const factor=spec.dr/FIVE_DR
 return Number.isFinite(factor)&&factor>0?factor:null
}
export function projectV41LuciusLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedLucius(unit,'unverified-lucius-low-star-source')
 const rawId=own(rawHero,'id'),hp=own(rawHero,'hp'),unitType=own(rawHero,'unitType')
 if(rawId!==HERO||unit?.id!==HERO||(unitType!==undefined&&unitType!==1)||unit.target===false||
    !Number.isFinite(hp)||!(hp>0)||hp!==unit.hp||!Number.isFinite(unit.attack)||!(unit.attack>0)||
    !Number.isSafeInteger(unit.slot)||unit.slot<1||unit.slot>5||unit.slot!==index+1||
    unit.army!=='air'||unit.gorilla!==false)
  return unchangedLucius(unit,'unverified-lucius-low-star-actor')
 const weapon=own(rawHero,'weapon')
 if(!Number.isSafeInteger(weapon)||weapon<1||weapon>30)
  return unchangedLucius(unit,'unverified-lucius-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carried=own(rawHero,'skills')
 if(!Array.isArray(carried)||!carried.length||carried.length>64)
  return unchangedLucius(unit,'unverified-lucius-low-star-carry')
 const rows=Array.from({length:carried.length},(_,i)=>{
  const s=own(carried,i)
  return s&&typeof s==='object'?{skillId:own(s,'skillId'),skillLv:own(s,'skillLv'),slot:own(s,'slot')}:null
 })
 if(rows.some(r=>!r||!known.has(r.skillId))||
    new Set(rows.map(r=>r.slot)).size!==rows.length||new Set(rows.map(r=>r.skillId)).size!==rows.length||
    rows.some(r=>!Number.isSafeInteger(r.slot)||r.slot<0||!Number.isSafeInteger(r.skillLv)||r.skillLv<1))
  return unchangedLucius(unit,'unverified-lucius-low-star-carry')
 const parents=rows.filter(r=>known.get(r.skillId).g===STAR_GROUP)
 const parentRow=parents[0],spec=parents.length===1?LOW_STARS[parentRow.skillId]:null
 if(!spec||parentRow.skillId===FIVE)return unchangedLucius(unit,'missing-or-competing-lucius-low-star-parent')
 if(parentRow.skillLv>spec.ml)return unchangedLucius(unit,'unverified-lucius-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedLucius(unit,'unverified-lucius-low-star-rank')
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return s?.id===FIVE||(k&&k.g===STAR_GROUP)
 }))return unchangedLucius(unit,'lucius-low-star-parent-already-scheduled')
 const donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 if(donor?.id!==FIVE||donor.ratio!==FIVE_RATIO||donor.enemyCount!==1||donor.rule!==null||
    donor.shield!==null||donor.buffs?.length!==0||!Object.values(donor.slots??{}).some(v=>v>0)||
    !(donor.state?.dealt>0)||!(donor.state?.taken>0)||!(donor.state?.staticDealt>0)||
    !(donor.state?.countered>=0)||donor.at!==1000||donor.every!==1000)
  return unchangedLucius(unit,'unverified-lucius-low-star-donor')
 const factor=luciusLowStarFactor(parentRow.skillId)
 const ratio=factor===null?NaN:donor.ratio*factor
 if(!Number.isFinite(ratio)||!(ratio>0))return unchangedLucius(unit,'invalid-lucius-low-star-ratio')
 const declared=known.get(parentRow.skillId),clockMs=declared.iv,cdMs=declared.cd
 if(!Number.isSafeInteger(clockMs)||!(clockMs>0)||!Number.isSafeInteger(cdMs)||!(cdMs>0))
  return unchangedLucius(unit,'unverified-lucius-low-star-source')
 const parentSkill={...donor,id:parentRow.skillId,at:clockMs,every:cdMs,
  ratio,slots:{...donor.slots},state:{...donor.state},buffs:[],shield:null}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,heroId:HERO,
  skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  damageRatioFactor:factor,damageRatio:ratio,donorRatio:donor.ratio,clockMs,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
export const isLuciusLowStarReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&
 Number.isInteger(x.weapon)&&x.weapon>=1&&x.weapon<=30&&
 Number.isFinite(x.damageRatioFactor)&&x.damageRatioFactor===LOW_STARS[x.skillId].dr/FIVE_DR&&
 Number.isFinite(x.damageRatio)&&x.damageRatio===FIVE_RATIO*x.damageRatioFactor&&
 x.donorRatio===FIVE_RATIO&&x.clockMs===1000&&
 x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function luciusLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (xs??[]).filter(isLuciusLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=Math.round(x.damageRatioFactor*10000)/100
  const head={
   en:'Star '+x.star+' normal (skill Lv.'+x.skillLv+'): '+pct+'% of the five-star damage ratio; star tiers replace, never add (skill-table estimate).',
   de:'Standardangriff mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): '+pct+' % des 5-Sterne-Schadensverhältnisses; Sternstufen ersetzen, addieren nie (Schätzung aus der Skilltabelle).',
   zh:x.star+'星普攻（技能等级'+x.skillLv+'）：五星伤害系数的'+pct+'%；星级层级替换而不累加（技能表估算）。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head
 })
}
