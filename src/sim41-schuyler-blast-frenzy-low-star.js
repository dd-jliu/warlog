// Schuyler base Blast Frenzy (501810-501814): a V4.1-only table projection.
// The carried lower-star base tactic has no measured skill-model row, so it is
// compiled from its declared star tier using the already-fitted five-star
// 501815 as donor. Each tier scales the declared dr relative to the donor dr
// (2.2); star tiers replace, never add. The target count is the declared exact
// PvP position count of each tier (1/1/2/2/3, position code 10, one configured
// cast), not the donor's three. The 501810 family is the base tactic an
// unequipped Schuyler keeps: exclusive-weapon level 10 replaces it with the
// 501850 Plasma Blast family, and 501861/501860 only exist at EW20+/EW30, so
// carrying 501810-501814 implies weapon 0..9; that evidence-derived gate fails
// closed on a missing, non-integer or out-of-range weapon value and on a carry
// that also lists a 501850, 501860 or 501861 row. Target selection inherits the
// fitted 501815 slot/Gorilla weights and buff state (rule null); lower stars
// were not separately validated and no rear-row-only rule, front fallback or
// Gorilla fallback is projected. The clock is the declared source clock
// (10000 ms first and repeat): the donor's fitted 9090 ms first cast stays
// scoped to the five-star 501815 and is not extended here.
// Every source row of the family declares its own marker through bf (own id),
// bc '2' and bp '20', and the exact PvP rows name that same id as the buff.
// The pinned 1.0.328 lw_buff rows 501810-501815 are debuffs whose obtain
// effect is the stun dialog effect, so the marker is a control effect whose
// condition, duration and actual write are unverified. It is NOT projected:
// no buff, stun, EMP, interruption or marker writer is added, and the EW10
// 501855/EMP 501860 control is not imported into the base family. The
// catalog-only 501899 child is not projected either. The ratio scales the
// declared dr only: the source declares no other modelled per-tier rate, so
// 501811 and 501812 share a ratio and 501813 and 501814 share a ratio.
// Five-star 501815, the 501850/501860/501861 weapon rows, V4 and Fit are
// unchanged.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {skillOf} from './skillmodel.js'
import {loadoutOf} from './sim4.js'
import {lowStarActorOK,lowStarCarryRows,lowStarParentRow,exactFactor,exactRatio,fixedReferenceDisclosure} from './sim41-low-star-guards.js'

const HERO=50018,KIND='schuyler-blast-frenzy-low-star-tactic',STAR_GROUP=501810,FIVE=501815,FIVE_DR=2.2
const DONOR=501815,DONOR_DR=2.2,DONOR_RATIO=2.9592,DONOR_FIRST_MS=9090,DONOR_REPEAT_MS=10000,DONOR_ENEMY_COUNT=3
const CLOCK_MS=10000
const EW_GROUP=501850,EW30_GROUP=501860,EW20_GROUP=501861,CATALOG_CHILD=501899
const LOW_STARS={
 501810:{star:0,nr:1,ml:1,dr:1,enemyCount:1},
 501811:{star:1,nr:6,ml:1,dr:1.3,enemyCount:1},
 501812:{star:2,nr:11,ml:5,dr:1.3,enemyCount:2},
 501813:{star:3,nr:16,ml:10,dr:1.7,enemyCount:2},
 501814:{star:4,nr:21,ml:20,dr:1.7,enemyCount:3},
}
const FIVE_SPEC={star:5,nr:26,ml:30,dr:FIVE_DR,enemyCount:DONOR_ENEMY_COUNT}
const SOURCE_NOTE='V4.1 table projection: lower-star ratio = fitted five-star 501815 damageOverAttack median 2.9592 * (declared dr / donor dr 2.2); declared dr 1/1.3/1.3/1.7/1.7 for 501810-501814 against 2.2 for 501815, 10000 ms declared source clock for the first cast and every repeat. The donor fitted 9090 ms first cast and 10000 ms repeat stay scoped to the five-star 501815 and are not extended to lower tiers. Star tiers replace, never add. The projected target count is the declared exact PvP position count of each tier (1/1/2/2/3, position code 10, one configured cast), not the donor count 3. Target selection inherits the fitted 501815 slot/Gorilla weights (slots 2/3/4/5 and Gorilla, rule null) and buff state and was not separately validated for lower stars; no rear-row-only rule, front fallback or Gorilla fallback is projected. Carried 501810-501814 implies exclusive weapon 0-9: weapon level 10 replaces the base tactic with the 501850 Plasma Blast family, 501861 exists only at EW20+ and 501860 only at EW30. Every source row of the family declares its own marker through bf (own id), bc 2 and bp 20, and the exact PvP rows name the same id as their buff; the pinned 1.0.328 lw_buff rows 501810-501815 are debuffs with the stun obtain effect, so this is an unverified control effect and no buff, stun, EMP, interruption or marker writer is projected. The catalog-only 501899 child is not projected. The ratio scales the declared dr only, so 501811 and 501812 share a ratio and 501813 and 501814 share a ratio. Cross-checked against the pinned 1.0.328 tables archive (lw_hero_skill, lw_hero_skill_effect_pvp, lw_buff). Skill-table estimate, not report-confirmed.'
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
// A fitted damage model must carry damageOverAttack. A buff/marker entry keyed
// by one of these ids has none and must neither stand in for a model nor block
// the projection.
export const hasSchuylerBlastFrenzyFittedDamageModel=id=>{
 const m=skillOf(id)
 return !!m&&typeof m==='object'&&Object.hasOwn(m,'damageOverAttack')&&
  m.damageOverAttack!==null&&typeof m.damageOverAttack==='object'&&
  Number.isFinite(m.damageOverAttack.median)
}
// The base tactic rows declare no normal-attack, damage-parameter, child,
// passive, selector or weapon field. The declared marker fields (bf/bc/bp) are
// required to match and are never projected. Unrelated extra fields are
// tolerated.
const ABSENT=['na','dp','tt','tp','tg','pv','pp','pc','pn','tc','ob','ap','apt','cc','ci','op','fc']
function declaredRow(r,id,spec){
 return !!r&&typeof r==='object'&&
  r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&r.ml===spec.ml&&r.nr===spec.nr&&
  r.dr===spec.dr&&r.at===1&&r.iv===CLOCK_MS&&r.cd===CLOCK_MS&&r.rg===40&&r.pr===3&&r.dt===2&&
  r.oc==='1'&&r.bf===String(id)&&r.bc==='2'&&r.bp==='20'&&ABSENT.every(k=>r[k]===undefined)
}
// The weapon gate and the marker/child disclosures rest on these source rows:
// the EW10 replacement reuses the base marker ids and adds the weapon damage
// parameter, the EW20/EW30 supplements are separate groups, and the catalog
// child only references the base group.
const replacementAgrees=()=>{
 const ew=FIVE+40,ew0=def(EW_GROUP),ewFive=def(ew)
 const sup20=def(EW20_GROUP),sup30=def(EW30_GROUP),cat=def(CATALOG_CHILD)
 return ew0?.g===EW_GROUP&&ew0.bf===String(STAR_GROUP)&&ew0.bc==='2'&&ew0.dp?.length===2&&
  ewFive?.g===EW_GROUP&&ewFive.bf===String(FIVE)&&ewFive.bc==='2'&&ewFive.dp?.length===2&&
  sup20?.g===EW20_GROUP&&sup30?.g===EW30_GROUP&&sup30.bf===String(FIVE)&&
  cat?.tp===STAR_GROUP&&cat.tg===STAR_GROUP
}
const sourceAgrees=()=>Object.entries(LOW_STARS).every(([id,spec])=>declaredRow(def(Number(id)),Number(id),spec))&&
 declaredRow(def(FIVE),FIVE,FIVE_SPEC)&&replacementAgrees()&&
 Object.keys(LOW_STARS).every(id=>!hasSchuylerBlastFrenzyFittedDamageModel(Number(id)))&&
 hasSchuylerBlastFrenzyFittedDamageModel(DONOR)
const unchangedSchuylerBlastFrenzy=(unit,reason)=>({unit,receipt:null,reason})
export function schuylerBlastFrenzyLowStarFactor(skillId){
 const spec=LOW_STARS[skillId]
 if(!spec)return null
 const factor=spec.dr/DONOR_DR
 return Number.isFinite(factor)&&factor>0?factor:null
}
export function projectV41SchuylerBlastFrenzyLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedSchuylerBlastFrenzy(unit,'unverified-schuyler-blast-frenzy-low-star-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'air'}))
  return unchangedSchuylerBlastFrenzy(unit,'unverified-schuyler-blast-frenzy-low-star-actor')
 const weapon=own(rawHero,'weapon')
 if(!Number.isSafeInteger(weapon)||weapon<0||weapon>9)
  return unchangedSchuylerBlastFrenzy(unit,'unverified-schuyler-blast-frenzy-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'schuyler-blast-frenzy')
 if(!carry.ok)return unchangedSchuylerBlastFrenzy(unit,carry.reason)
 const rows=carry.rows
 const parent=lowStarParentRow(rows,known,{name:'schuyler-blast-frenzy',starGroup:STAR_GROUP,five:FIVE,
  parentSlot:2,replacedGroups:[EW_GROUP,EW20_GROUP,EW30_GROUP],accept:id=>Object.hasOwn(LOW_STARS,id)})
 if(!parent.ok)return unchangedSchuylerBlastFrenzy(unit,parent.reason)
 const parentRow=parent.parentRow,spec=LOW_STARS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedSchuylerBlastFrenzy(unit,'unverified-schuyler-blast-frenzy-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedSchuylerBlastFrenzy(unit,'unverified-schuyler-blast-frenzy-low-star-rank')
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return s?.id===DONOR||(k&&k.g===STAR_GROUP)
 }))return unchangedSchuylerBlastFrenzy(unit,'schuyler-blast-frenzy-low-star-parent-already-scheduled')
 const donor=loadoutOf({id:HERO,skills:[{skillId:DONOR,skillLv:30}]})[0]
 if(donor?.id!==DONOR||donor.ratio!==DONOR_RATIO||donor.enemyCount!==DONOR_ENEMY_COUNT||donor.rule!==null||
    donor.shield!==null||donor.buffs?.length!==0||!Object.values(donor.slots??{}).some(v=>v>0)||
    !(donor.gorilla>0)||!(donor.state?.dealt>0)||!(donor.state?.taken>0)||!(donor.state?.staticDealt>0)||
    !(donor.state?.countered>=0)||donor.at!==DONOR_FIRST_MS||donor.every!==DONOR_REPEAT_MS)
  return unchangedSchuylerBlastFrenzy(unit,'unverified-schuyler-blast-frenzy-low-star-donor')
 const factor=schuylerBlastFrenzyLowStarFactor(parentRow.skillId)
 const ratio=factor===null?NaN:donor.ratio*factor
 if(!Number.isFinite(ratio)||!(ratio>0))return unchangedSchuylerBlastFrenzy(unit,'invalid-schuyler-blast-frenzy-low-star-ratio')
 const declared=known.get(parentRow.skillId),clockMs=declared.iv,cdMs=declared.cd
 if(clockMs!==CLOCK_MS||cdMs!==CLOCK_MS)
  return unchangedSchuylerBlastFrenzy(unit,'unverified-schuyler-blast-frenzy-low-star-source')
 const parentSkill={...donor,id:parentRow.skillId,at:clockMs,every:cdMs,ratio,
  enemyCount:spec.enemyCount,slots:{...donor.slots},state:{...donor.state},buffs:[],shield:null}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,slot:unit.slot,heroId:HERO,
  skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  damageRatioFactor:factor,damageRatio:ratio,donorRatio:DONOR_RATIO,clockMs,enemyCount:spec.enemyCount,
  donorEnemyCount:DONOR_ENEMY_COUNT,
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
// A receipt may only describe a projected lower tier: the five-star 501815 is
// never a low-star receipt, and a weapon stage that replaced the family is out.
export const isSchuylerBlastFrenzyLowStarReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&
 Number.isInteger(x.weapon)&&x.weapon>=0&&x.weapon<=9&&
 exactFactor(x.damageRatioFactor,LOW_STARS[x.skillId].dr/DONOR_DR)&&
 exactRatio(x.damageRatio,DONOR_RATIO,x.damageRatioFactor)&&x.donorRatio===DONOR_RATIO&&
 x.clockMs===CLOCK_MS&&x.enemyCount===LOW_STARS[x.skillId].enemyCount&&x.donorEnemyCount===DONOR_ENEMY_COUNT&&
 x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===SOURCE_NOTE
export function schuylerBlastFrenzyLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (xs??[]).filter(isSchuylerBlastFrenzyLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=Math.round(x.damageRatioFactor*10000)/100
  const head={
   en:'Star '+x.star+' base tactic (skill Lv.'+x.skillLv+'): '+pct+'% of the five-star damage ratio, on '+x.enemyCount+' declared target'+(x.enemyCount===1?'':'s')+'; star tiers replace, never add (skill-table estimate).',
   de:'Basistaktik mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): '+pct+' % des 5-Sterne-Schadensverhältnisses auf '+x.enemyCount+' deklarierte'+(x.enemyCount===1?'s Ziel':' Ziele')+'; Sternstufen ersetzen, addieren nie (Schätzung aus der Skilltabelle).',
   zh:x.star+'星基础战技（技能等级'+x.skillLv+'）：五星伤害系数的'+pct+'%，命中源表声明的 '+x.enemyCount+' 个目标；星级层级替换而不累加（技能表估算）。'}[l]
  // User-visible limits of the estimate.
  const limits={
   en:' The ratio is scaled linearly by the declared dr and no fitted data supports that linear scaling; 501811/501812 share the declared dr 1.3 and 501813/501814 share 1.7, so those pairs share a ratio. The clock is the declared 10000 ms; the donor 9090 ms first cast stays scoped to the five-star 501815. Slot and Gorilla weights are inherited from the fitted 501815 sample and were not validated for lower stars; no rear-row-only rule, front fallback or Gorilla fallback is projected. The source declares a control marker on every row of this family (bf own id, bc 2, bp 20; a stun-type debuff in the pinned buff table); its condition, duration and actual write are unverified, so no stun, EMP, interruption or marker is projected.',
   de:' Das Verhältnis wird linear mit dem deklarierten dr skaliert und keine angepassten Daten stützen diese lineare Skalierung; 501811/501812 teilen das deklarierte dr 1.3 und 501813/501814 teilen 1.7, daher teilen diese Paare ein Verhältnis. Der Takt ist der deklarierte 10000-ms-Wert; der angepasste erste Einsatz von 9090 ms bleibt auf den 5-Sterne-501815 beschränkt. Platz- und Gorilla-Gewichte stammen aus der angepassten 501815-Stichprobe und wurden für niedrigere Sterne nicht validiert; keine Nur-Hinterreihen-Regel, kein Front-Ausweichziel und kein Gorilla-Ausweichziel wird projiziert. Die Quelle deklariert in jeder Zeile dieser Familie einen Kontrollmarker (bf eigene ID, bc 2, bp 20; ein Debuff vom Stun-Typ in der festgehaltenen Buff-Tabelle); Bedingung, Dauer und tatsächliches Schreiben sind unbestätigt, daher werden weder Stun, EMP, Unterbrechung noch Marker projiziert.',
   zh:' 系数按声明 dr 线性缩放，目前没有任何拟合数据支持这一线性假设；501811/501812 的声明 dr 同为 1.3、501813/501814 同为 1.7，因此这两对共用同一系数。时钟采用声明的 10000 毫秒；donor 拟合的 9090 毫秒首次施放仍仅限五星 501815。位置与 Gorilla 权重继承自 501815 拟合样本，未针对低星单独验证；不投影仅后排规则、前排回退或 Gorilla 回退。源表在该系列每一行都声明了控制标记（bf 为自身 ID、bc 2、bp 20；在固定的 buff 表中为眩晕类减益），其条件、持续时间与实际写入均未证实，因此不投影眩晕、EMP、打断或任何标记。'}[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+limits+fixedReferenceDisclosure(l,true)
 })
}
