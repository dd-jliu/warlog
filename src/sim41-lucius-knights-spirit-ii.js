// Lucius base Knight's Spirit II (502110-502114): a V4.1-only table
// projection. The carried lower-star tactic has no measured skill-model row,
// so it is compiled from its declared star tier using the already-fitted
// five-star 502115 as donor. The source table declares dr 1 at every tier and
// no per-star amount, so each lower tier keeps the fitted five-star marker
// amounts unchanged and only the declared marker ids change; star tiers
// replace, never add. Stars 0-1 declare a single marker (bf "502110"/"502111",
// pn "1"), so no extra lane is projected for them; stars 2-4 declare the
// second marker 502116/502117/502118 and inherit the fitted 502119 lane.
// Recipients, slot weights, cadence and marker durations inherit the fitted
// five-star 502115 and were not separately validated for lower stars. No
// child skill or shield is projected. Five-star 502115, the EW families
// 502150/502160 and V4 Fit are unchanged.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {loadoutOf} from './sim4.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow,fixedReferenceDisclosure} from './sim41-low-star-guards.js'

const HERO=50021,KIND='lucius-base-low-star-tactic',STAR_GROUP=502110,FIVE=502115,STAT=76052
const CLOCK_MS=10000,FIRST_CAST_MS=9090,PRIMARY_MS=17490,EXTRA_MS=17477
const PRIMARY_VALUE=0.1561,EXTRA_VALUE=0.15
const LOW_STARS={
 502110:{star:0,nr:1,ml:1,markers:[502110]},
 502111:{star:1,nr:6,ml:1,markers:[502111]},
 502112:{star:2,nr:11,ml:5,markers:[502112,502116]},
 502113:{star:3,nr:16,ml:10,markers:[502113,502117]},
 502114:{star:4,nr:21,ml:20,markers:[502114,502118]},
}
const PRIMARY_SLOTS=[[1,4],[2,3],[3,5],[4,3],[5,2]]
const EXTRA_SLOTS=[[1,2],[2,1],[3,5],[4,1],[5,2]]
const SOURCE_NOTE='V4.1 table projection: lower-star Knight\'s Spirit keeps the fitted 5-star 502115 marker amounts (primary 76052 = 0.1561, extra 76052 = 0.15) because the declared source rows carry dr 1 at every tier and no per-star amount; only the declared marker ids change (502110-502114 primary, 502116-502118 extra). Star tiers replace, never add. Stars 0-1 declare a single marker, so no extra lane is projected for them. Recipients, slot weights, cadence (first cast 9090 ms, 10000 ms source clock) and marker durations inherit the fitted five-star 502115 and were not separately validated for lower stars. No child skill or shield is projected. Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
const ABSENT=['na','bc','bp','tt','tp','tg','pv','pp','dp','ap','apt','cc','ci','ob','fc']
function declaredRow(r,id,spec){
 if(!r||typeof r!=='object')return false
 const single=spec.markers.length===1
 return r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&r.nr===spec.nr&&
  r.dr===1&&r.at===2&&r.iv===CLOCK_MS&&r.cd===CLOCK_MS&&r.rg===40&&r.pr===2&&r.dt===4&&
  r.bf===spec.markers.join('|')&&r.pn===(single?'1':'1|1')&&
  (single?(r.pc===undefined&&r.tc===undefined&&r.oc===undefined)
          :(r.pc==='0|0'&&r.tc==='0|3'&&r.oc==='0|0'))&&
  ABSENT.every(k=>r[k]===undefined)
}
const hasFittedRow=id=>{
 const m=skillOf(id)
 return !!m&&typeof m==='object'&&Object.hasOwn(m,'buffs')&&m.buffs!==null&&typeof m.buffs==='object'
}
const sourceAgrees=()=>Object.entries(LOW_STARS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 declaredRow(def(FIVE),FIVE,{star:5,nr:26,ml:30,markers:[502115,502119]})&&
 Object.keys(LOW_STARS).every(id=>!hasFittedRow(Number(id)))&&hasFittedRow(FIVE)
const unchanged=(unit,reason)=>({unit,receipt:null,reason})
const exactMap=(value,expected)=>value instanceof Map&&value.size===expected.length&&
 expected.every(([k,v])=>value.get(k)===v)
const isFittedMarker=(b,id,every,count,selfWeight,slots,value)=>b?.id===id&&b.every===every&&
 b.count===count&&b.onEnemy===false&&b.selfWeight===selfWeight&&exactMap(b.slots,slots)&&
 exactMap(b.effects,[[STAT,value]])
export function luciusKnightsSpiritMarkers(skillId){
 const spec=LOW_STARS[skillId]
 return spec?[...spec.markers]:null
}
export function projectV41LuciusKnightsSpirit(rawHero,unit,index){
 if(!sourceAgrees())return unchanged(unit,'unverified-lucius-knights-spirit-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'air'}))
  return unchanged(unit,'unverified-lucius-knights-spirit-actor')
 const weapon=own(rawHero,'weapon')
 if(weapon!==undefined&&weapon!==0)return unchanged(unit,'unverified-lucius-knights-spirit-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'lucius-knights-spirit')
 if(!carry.ok)return unchanged(unit,carry.reason)
 const rows=carry.rows
 const parent=lowStarParentRow(rows,known,{name:'lucius-knights-spirit',starGroup:STAR_GROUP,five:FIVE,
  parentSlot:2,replacedGroups:[502150,502160],accept:id=>Object.hasOwn(LOW_STARS,id)})
 if(!parent.ok)return unchanged(unit,parent.reason)
 const parentRow=parent.parentRow,spec=LOW_STARS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchanged(unit,'unverified-lucius-knights-spirit-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchanged(unit,'unverified-lucius-knights-spirit-rank')
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return s?.id===FIVE||(k&&k.g===STAR_GROUP)
 }))return unchanged(unit,'lucius-knights-spirit-parent-already-scheduled')
 const donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 if(donor?.id!==FIVE||donor.at!==FIRST_CAST_MS||donor.every!==CLOCK_MS||donor.ratio!==0||
    donor.enemyCount!==0||donor.gorilla!==0||donor.rule!==null||donor.shield!==null||
    donor.buffs?.length!==2||Object.keys(donor.slots??{}).length!==0||
    !isFittedMarker(donor.buffs[0],FIVE,PRIMARY_MS,5,5,PRIMARY_SLOTS,PRIMARY_VALUE)||
    !isFittedMarker(donor.buffs[1],502119,EXTRA_MS,2,5,EXTRA_SLOTS,EXTRA_VALUE)||
    !(donor.state?.dealt>0)||!(donor.state?.taken>0)||!(donor.state?.staticDealt>0)||
    !(donor.state?.countered>=0))
  return unchanged(unit,'unverified-lucius-knights-spirit-donor')
 const buffs=spec.markers.map((marker,i)=>({...donor.buffs[i],id:marker}))
 const parentSkill={...donor,id:parentRow.skillId,slots:{...donor.slots},state:{...donor.state},
  buffs,shield:null}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,heroId:HERO,
  skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,markers:[...spec.markers],
  primaryValue:PRIMARY_VALUE,extraValue:spec.markers.length===2?EXTRA_VALUE:null,
  clockMs:CLOCK_MS,firstCastMs:FIRST_CAST_MS,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
export const isLuciusKnightsSpiritReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&
 Array.isArray(x.markers)&&x.markers.length===LOW_STARS[x.skillId].markers.length&&
 x.markers.every((m,i)=>m===LOW_STARS[x.skillId].markers[i])&&
 x.primaryValue===PRIMARY_VALUE&&
 x.extraValue===(LOW_STARS[x.skillId].markers.length===2?EXTRA_VALUE:null)&&
 x.clockMs===CLOCK_MS&&x.firstCastMs===FIRST_CAST_MS&&
 x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function luciusKnightsSpiritNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (xs??[]).filter(isLuciusKnightsSpiritReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=Math.round(x.primaryValue*10000)/100
  const extra=x.extraValue===null?'':{
   en:' The second marker keeps the fitted 15% extra lane.',
   de:' Der zweite Marker behält die geschätzte Zusatzspur von 15 %.',
   zh:'第二个标记沿用五星 15% 的额外减伤。'}[l]
  const head={
   en:'Star '+x.star+' tactic (skill Lv.'+x.skillLv+'): scheduled with the fitted five-star marker amounts ('+pct+'% primary damage reduction); the source table declares no per-star amount, so the lower-star marker ids carry the five-star values unchanged. Star tiers replace, never add (skill-table estimate).',
   de:'Taktik mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): eingeplant mit den geschätzten Markerbeträgen der fünf Sterne ('+pct+' % primäre Schadensreduktion); die Quelltabelle nennt keinen Betrag pro Sternstufe, daher übernehmen die Marker-IDs der niedrigeren Stufen unverändert die Fünf-Sterne-Werte. Sternstufen ersetzen, addieren nie (Schätzung aus der Skilltabelle).',
   zh:x.star+'星战技（技能等级'+x.skillLv+'）：按五星拟合标记数值安排施放（主减伤 '+pct+'%）；源表未声明各星级数值，因此低星标记 ID 沿用五星数值不变。星级层级替换而不累加（技能表估算）。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+extra+fixedReferenceDisclosure(l,true)
 })
}
