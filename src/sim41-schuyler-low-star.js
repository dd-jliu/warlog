// Schuyler base Power Barrage (501800-501802, 501804-501805): a V4.1-only table
// projection. The carried base normal has no measured skill-model row, so it is
// compiled from its declared star tier using the already-fitted three-star
// 501803 as template. Each projected tier scales the declared dr relative to the
// three-star dr (2.2); star tiers replace, never add. 501804 and 501805 sit
// above the donor, so their factors are extrapolations beyond the fitted tier
// and are disclosed as such. Target selection inherits the fitted 501803
// weights: no regular slot weight at all and a Gorilla weight of 15, so a
// projected row keeps hitting nobody without a Gorilla exactly as the fitted
// 501803 row does. The 501800-501805 source rows declare no fallback,
// sole-survivor or secondary selector field, so none is projected. The base
// family is distinct from the 501840 exclusive-weapon normal, so this
// projection requires weapon 0 and abstains when a 501840 row is carried.
// No child skill, buff or marker is projected. Three-star 501803, V4 and Fit
// are unchanged.
// Three limits are disclosed to the user in the rule notes, because they are
// properties of the estimate rather than established game rules: the ratio is
// scaled linearly by the declared dr and no fitted data supports that linear
// scaling; 501804 and 501805 are extrapolated above the fitted donor; and the
// Gorilla-only targeting is a property of the fitted 501803 sample.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {loadoutOf} from './sim4.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow,exactFactor,exactRatio,fixedReferenceDisclosure} from './sim41-low-star-guards.js'

const HERO=50018,KIND='schuyler-low-star-normal',STAR_GROUP=501800,DONOR=501803,DONOR_DR=2.2
const DONOR_RATIO=0.2239,DONOR_LV=10,EW_GROUP=501840,CLOCK_MS=1000
const LOW_STARS={
 501800:{star:0,nr:1,ml:1,dr:1},
 501801:{star:1,nr:6,ml:1,dr:1.3},
 501802:{star:2,nr:11,ml:5,dr:1.7},
 501804:{star:4,nr:21,ml:20,dr:2.85},
 501805:{star:5,nr:26,ml:30,dr:3.7},
}
const SOURCE_NOTE='V4.1 table projection: projected ratio = fitted 3-star 501803 ratio 0.2239 * (declared dr / 3-star dr 2.2); declared dr 1/1.3/1.7/2.85/3.7 for 501800-501802/501804/501805, 1000 ms source clock. Star tiers replace, never add. 501804 and 501805 scale above the fitted donor and are extrapolations beyond it. Target selection inherits the fitted 501803 weights (no regular slot weight, Gorilla weight 15, rule null) and was not separately validated for the projected tiers; the 501800-501805 source rows declare no fallback, sole-survivor or secondary selector field, so no fallback is projected. The base family is distinct from the 501840 exclusive-weapon normal, so a carried projected row requires weapon 0. The ratio is scaled linearly by the declared dr and no fitted data supports that linear scaling. No child skill, buff or marker is projected. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
// A fitted damage model must carry damageOverAttack. A buff/marker entry keyed
// by one of these ids has none and must neither stand in for a model nor block us.
export const hasSchuylerFittedDamageModel=id=>{
 const m=skillOf(id)
 return !!m&&typeof m==='object'&&Object.hasOwn(m,'damageOverAttack')&&
  m.damageOverAttack!==null&&typeof m.damageOverAttack==='object'&&
  Number.isFinite(m.damageOverAttack.median)
}
// Child, buff, marker, selector and fallback fields must stay absent; unrelated
// extra fields are tolerated.
const ABSENT=['bf','bc','bp','tt','tp','tg','pv','pp','pc','pn','tc','ob','ap','apt','cc','ci','op','fc','dp']
function declaredRow(r,id,spec){
 return !!r&&typeof r==='object'&&
  r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&r.nr===spec.nr&&
  r.dr===spec.dr&&r.na===1&&r.at===1&&r.iv===CLOCK_MS&&r.cd===CLOCK_MS&&r.rg===40&&r.pr===1&&r.dt===2&&
  r.oc==='1'&&ABSENT.every(k=>r[k]===undefined)
}
const sourceAgrees=()=>Object.entries(LOW_STARS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 declaredRow(def(DONOR),DONOR,{star:3,nr:16,ml:DONOR_LV,dr:DONOR_DR})&&
 Object.keys(LOW_STARS).every(id=>!hasSchuylerFittedDamageModel(Number(id)))&&
 hasSchuylerFittedDamageModel(DONOR)
const unchangedSchuyler=(unit,reason)=>({unit,receipt:null,reason})
export function schuylerLowStarFactor(skillId){
 const spec=LOW_STARS[skillId]
 if(!spec)return null
 const factor=spec.dr/DONOR_DR
 return Number.isFinite(factor)&&factor>0?factor:null
}
export function projectV41SchuylerLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedSchuyler(unit,'unverified-schuyler-low-star-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'air'}))
  return unchangedSchuyler(unit,'unverified-schuyler-low-star-actor')
 const weapon=own(rawHero,'weapon')
 if(!Number.isSafeInteger(weapon)||weapon!==0)
  return unchangedSchuyler(unit,'unverified-schuyler-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'schuyler')
 if(!carry.ok)return unchangedSchuyler(unit,carry.reason)
 const rows=carry.rows
 const parent=lowStarParentRow(rows,known,{name:'schuyler',starGroup:STAR_GROUP,five:DONOR,
  parentSlot:1,replacedGroups:[EW_GROUP],accept:id=>Object.hasOwn(LOW_STARS,id)})
 if(!parent.ok)return unchangedSchuyler(unit,parent.reason)
 const parentRow=parent.parentRow,spec=LOW_STARS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedSchuyler(unit,'unverified-schuyler-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedSchuyler(unit,'unverified-schuyler-low-star-rank')
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return s?.id===DONOR||(k&&k.g===STAR_GROUP)
 }))return unchangedSchuyler(unit,'schuyler-low-star-parent-already-scheduled')
 const donor=loadoutOf({id:HERO,skills:[{skillId:DONOR,skillLv:DONOR_LV}]})[0]
 if(donor?.id!==DONOR||donor.ratio!==DONOR_RATIO||donor.enemyCount!==1||donor.rule!==null||
    donor.shield!==null||donor.buffs?.length!==0||donor.gorilla!==15||
    Object.values(donor.slots??{}).length!==0||
    !(donor.state?.dealt>0)||!(donor.state?.taken>0)||!(donor.state?.staticDealt>0)||
    !(donor.state?.countered>=0)||donor.at!==CLOCK_MS||donor.every!==CLOCK_MS)
  return unchangedSchuyler(unit,'unverified-schuyler-low-star-donor')
 const factor=schuylerLowStarFactor(parentRow.skillId)
 const ratio=factor===null?NaN:donor.ratio*factor
 if(!Number.isFinite(ratio)||!(ratio>0))return unchangedSchuyler(unit,'invalid-schuyler-low-star-ratio')
 const declared=known.get(parentRow.skillId),clockMs=declared.iv,cdMs=declared.cd
 if(!Number.isSafeInteger(clockMs)||!(clockMs>0)||!Number.isSafeInteger(cdMs)||!(cdMs>0))
  return unchangedSchuyler(unit,'unverified-schuyler-low-star-source')
 const parentSkill={...donor,id:parentRow.skillId,at:clockMs,every:cdMs,
  ratio,slots:{...donor.slots},state:{...donor.state},buffs:[],shield:null}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,heroId:HERO,
  skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  damageRatioFactor:factor,damageRatio:ratio,donorRatio:donor.ratio,clockMs,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
export const isSchuylerLowStarReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&
 x.weapon===0&&
 exactFactor(x.damageRatioFactor,LOW_STARS[x.skillId].dr/DONOR_DR)&&
 exactRatio(x.damageRatio,DONOR_RATIO,x.damageRatioFactor)&&x.donorRatio===DONOR_RATIO&&x.clockMs===CLOCK_MS&&
 x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function schuylerLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (xs??[]).filter(isSchuylerLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=Math.round(x.damageRatioFactor*10000)/100
  const head={
   en:'Star '+x.star+' normal (skill Lv.'+x.skillLv+'): '+pct+'% of the fitted three-star 501803 damage ratio; star tiers replace, never add (skill-table estimate).',
   de:'Standardangriff mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): '+pct+' % des angepassten 3-Sterne-Schadensverhältnisses von 501803; Sternstufen ersetzen, addieren nie (Schätzung aus der Skilltabelle).',
   zh:x.star+'星普攻（技能等级'+x.skillLv+'）：三星 501803 拟合伤害系数的'+pct+'%；星级层级替换而不累加（技能表估算）。'}[l]
  // User-visible limits of the estimate. 501804 and 501805 sit above the fitted
  // donor, so they are an extrapolation beyond the only fitted tier.
  const extrapolation=x.damageRatioFactor>1?{
   en:' This tier is above the fitted three-star 501803 donor, so it is an extrapolation beyond the fitted tier.',
   de:' Diese Stufe liegt über dem angepassten 3-Sterne-Donor 501803 und ist damit eine Extrapolation über die angepasste Stufe hinaus.',
   zh:' 该星级高于拟合的三星 501803 donor，属于超出拟合档位的外推。'}[l]:''
  const limits={
   en:' The ratio is scaled linearly by the declared dr; no fitted data supports that linear scaling. Gorilla-only targeting is a property of the fitted 501803 sample, not an established game rule; without a Gorilla the cast deals no damage.',
   de:' Das Verhältnis wird linear mit dem deklarierten dr skaliert; keine angepassten Daten stützen diese lineare Skalierung. Die ausschließliche Zielwahl von Gorilla ist eine Eigenschaft der angepassten 501803-Stichprobe, keine belegte Spielregel; ohne Gorilla verursacht der Einsatz keinen Schaden.',
   zh:' 系数按声明 dr 线性缩放；目前没有任何拟合数据支持这一线性假设。仅命中 Gorilla 是 501803 拟合样本的性质，并非已证实的游戏规则；无 Gorilla 时施放不造成伤害。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+extrapolation+limits+fixedReferenceDisclosure(l,true)
 })
}
