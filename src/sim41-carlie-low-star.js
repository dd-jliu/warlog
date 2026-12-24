// Carlie base Dual-string Rocket (501900-501903): a V4.1-only table projection.
// The carried lower-star normal has no measured skill-model row, so it is
// compiled from its declared star tier using the already-fitted five-star
// 501905 as template. Each lower tier scales the declared dr relative to the
// five-star dr (3.7); star tiers replace, never add. No weapon gate, no child
// skill, no buff or marker. The fitted 501904 row is noise and is neither a
// donor nor overwritten. Five-star origin path, V4 and Fit are unchanged.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {loadoutOf} from './sim4.js'

const HERO=50019,KIND='carlie-low-star-normal',STAR_GROUP=501900,FIVE=501905,FIVE_DR=3.7
const FIVE_RATIO=0.6819178847484825
const LOW_STARS={
 501900:{star:0,nr:1,ml:1,dr:1},
 501901:{star:1,nr:6,ml:1,dr:1.3},
 501902:{star:2,nr:11,ml:5,dr:1.7},
 501903:{star:3,nr:16,ml:10,dr:2.2},
}
const SOURCE_NOTE='V4.1 table projection: lower-star ratio = fitted 5-star 501905 ratio 0.6819178847484825 * (declared dr / 5-star dr 3.7); declared dr 1/1.3/1.7/2.2 for 501900-501903, 1000 ms source clock. Fitted 501904 row is noise and never used. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=heroSkills[HERO]?.skills??[]
const def=id=>source.find(s=>s.id===id)
function declaredRow(r,id,spec){
 return r?.id===id&&r?.g===STAR_GROUP&&(r?.s??0)===spec.star&&r?.ml===spec.ml&&r?.nr===spec.nr&&
  r?.dr===spec.dr&&r?.na===1&&r?.at===1&&r?.iv===1000&&r?.cd===1000&&r?.rg===40&&r?.pr===1&&r?.dt===1&&
  r?.oc==='1'&&
  !r?.bf&&!r?.bc&&!r?.bp&&!r?.tt&&!r?.tp&&!r?.tg&&!r?.pv&&!r?.pp&&!r?.pc&&!r?.pn&&!r?.tc&&!r?.ob&&
  !r?.ap&&!r?.apt&&!r?.cc&&!r?.ci&&!r?.dp
}
const fiveStarRow=def(FIVE)
const lowSourceOK=Object.entries(LOW_STARS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 fiveStarRow?.id===FIVE&&fiveStarRow?.g===STAR_GROUP&&fiveStarRow?.s===5&&
 fiveStarRow?.ml===30&&fiveStarRow?.nr===26&&fiveStarRow?.dr===FIVE_DR&&
 fiveStarRow?.na===1&&fiveStarRow?.at===1&&fiveStarRow?.iv===1000&&fiveStarRow?.cd===1000&&
 fiveStarRow?.rg===40&&fiveStarRow?.pr===1&&fiveStarRow?.dt===1&&fiveStarRow?.oc==='1'&&
 !fiveStarRow?.bf&&!fiveStarRow?.bc&&!fiveStarRow?.bp&&!fiveStarRow?.tt&&!fiveStarRow?.tp&&
 !fiveStarRow?.tg&&!fiveStarRow?.pv&&!fiveStarRow?.pp&&!fiveStarRow?.pc&&!fiveStarRow?.pn&&
 !fiveStarRow?.tc&&!fiveStarRow?.ob&&!fiveStarRow?.ap&&!fiveStarRow?.apt&&!fiveStarRow?.cc&&
 !fiveStarRow?.ci&&!fiveStarRow?.dp
const unchangedCarlie=(unit,reason)=>({unit,receipt:null,reason})
export function carlieLowStarFactor(skillId){
 const spec=LOW_STARS[skillId]
 if(!spec)return null
 const factor=spec.dr/FIVE_DR
 return Number.isFinite(factor)&&factor>0?factor:null
}
export function projectV41CarlieLowStar(rawHero,unit,index){
 if(!lowSourceOK)return unchangedCarlie(unit,'unverified-carlie-low-star-source')
 const rawId=own(rawHero,'id'),hp=own(rawHero,'hp'),unitType=own(rawHero,'unitType')
 if(rawId!==HERO||unit?.id!==HERO||(unitType!==undefined&&unitType!==1)||unit.target===false||
    !Number.isFinite(hp)||!(hp>0)||hp!==unit.hp||!Number.isFinite(unit.attack)||!(unit.attack>0)||
    !Number.isSafeInteger(unit.slot)||unit.slot<1||unit.slot>5||unit.slot!==index+1||
    unit.army!=='air'||unit.gorilla!==false)
  return unchangedCarlie(unit,'unverified-carlie-low-star-actor')
 const known=new Map((heroSkills[HERO]?.skills??[]).map(s=>[s.id,s]))
 const carried=own(rawHero,'skills')
 if(!Array.isArray(carried)||!carried.length||carried.length>64)
  return unchangedCarlie(unit,'unverified-carlie-low-star-carry')
 const rows=Array.from({length:carried.length},(_,i)=>{
  const s=own(carried,i)
  return s&&typeof s==='object'?{skillId:own(s,'skillId'),skillLv:own(s,'skillLv'),slot:own(s,'slot')}:null
 })
 if(rows.some(r=>!r||!known.has(r.skillId))||
    new Set(rows.map(r=>r.slot)).size!==rows.length||new Set(rows.map(r=>r.skillId)).size!==rows.length||
    rows.some(r=>!Number.isSafeInteger(r.slot)||r.slot<0||!Number.isSafeInteger(r.skillLv)||r.skillLv<1))
  return unchangedCarlie(unit,'unverified-carlie-low-star-carry')
 const parents=rows.filter(r=>known.get(r.skillId).g===STAR_GROUP)
 const parentRow=parents[0],spec=parents.length===1?LOW_STARS[parentRow.skillId]:null
 if(!spec||parentRow.skillId===FIVE)return unchangedCarlie(unit,'missing-or-competing-carlie-low-star-parent')
 if(parentRow.skillLv>spec.ml)return unchangedCarlie(unit,'unverified-carlie-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedCarlie(unit,'unverified-carlie-low-star-rank')
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return s?.id===FIVE||(k&&k.g===STAR_GROUP)
 }))return unchangedCarlie(unit,'carlie-low-star-parent-already-scheduled')
 const donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 if(donor?.id!==FIVE||donor.ratio!==FIVE_RATIO||donor.enemyCount!==1||donor.rule!==null||
    donor.shield!==null||donor.buffs?.length!==0||!Object.values(donor.slots??{}).some(v=>v>0)||
    !(donor.state?.dealt>0)||!(donor.state?.taken>0)||!(donor.state?.staticDealt>0)||
    !(donor.state?.countered>=0))
  return unchangedCarlie(unit,'unverified-carlie-low-star-donor')
 const factor=carlieLowStarFactor(parentRow.skillId)
 const ratio=factor===null?NaN:donor.ratio*factor
 if(!Number.isFinite(ratio)||!(ratio>0))return unchangedCarlie(unit,'invalid-carlie-low-star-ratio')
 const clockMs=known.get(parentRow.skillId).iv
 const parentSkill={...donor,id:parentRow.skillId,at:clockMs,every:known.get(parentRow.skillId).cd,
  ratio,slots:{...donor.slots},state:{...donor.state},buffs:[],shield:null}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,heroId:HERO,
  skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,parentScheduled:true,
  damageRatioFactor:factor,damageRatio:ratio,donorRatio:donor.ratio,clockMs,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
export const isCarlieLowStarReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&
 Number.isFinite(x.damageRatioFactor)&&x.damageRatioFactor>0&&
 Number.isFinite(x.damageRatio)&&x.damageRatio>0&&x.donorRatio===FIVE_RATIO&&x.clockMs===1000&&
 x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function carlieLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (xs??[]).filter(isCarlieLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=Math.round(x.damageRatioFactor*10000)/100
  const head={
   en:'Star '+x.star+' normal (skill Lv.'+x.skillLv+'): '+pct+'% of the five-star damage ratio; star tiers replace, never add (skill-table estimate).',
   de:'Standardangriff mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): '+pct+' % des 5-Sterne-Schadensverhältnisses; Sternstufen ersetzen, addieren nie (Schätzung aus der Skilltabelle).',
   zh:x.star+'星普攻（技能等级'+x.skillLv+'）：五星伤害系数的'+pct+'%；星级层级替换而不累加（技能表估算）。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head
 })
}
