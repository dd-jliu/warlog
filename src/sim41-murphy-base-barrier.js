// WL401: pinned ordinary no-EW source estimate, not fitted shield damage.
import {heroSkills} from './dict/heroskills.js'
import {skillModel} from './dict/skillmodel.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {matchBaseOpening} from './sim41-base-marker-opening.js'
import {originalOpeningWire} from './opening-wire.js'
import {admitsSupportUnlock} from './sim41-support-slot-unlock.js'
import {TAKEN_STATE_EXPONENT} from './buffmodel.js'

const HERO=50006, GROUP=500610, STAT=76051, CLOCK=10000, KIND='murphy-base-barrier'
const catalog=new Map((heroSkills[HERO]?.skills??[]).map(r=>[r.id,r]))
const windows=[5000,6000,6000,7000,7000,8000], caps=[1,1,5,10,20,30]
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const uint=n=>Number.isSafeInteger(n)&&n>=0
const levelOK=(n,cap)=>Number.isSafeInteger(n)&&n>=1&&n<=cap
const valueBps=(star,level)=>(star<2?1500:2000)+30*level

function specFor(h){
 const rank=own(h,'star'),weapon=own(h,'weapon'),id=own(h,'id'),hp=own(h,'hp')
 if(id!==HERO||weapon!==0||!uint(rank)||rank<1||rank>26||!Number.isFinite(hp)||hp<=0||
    (own(h,'unitType')!==undefined&&own(h,'unitType')!==1)||
    (own(h,'summonId')!==undefined&&own(h,'summonId')!==0))return null
 const star=Math.floor((rank-1)/5),rows=own(h,'skills'),skillId=GROUP+star
 const def=catalog.get(skillId)
 if(def?.g!==GROUP||(def.s??0)!==star||def.nr!==star*5+1||def.ml!==caps[star]||
    def.at!==2||def.iv!==CLOCK||def.cd!==CLOCK||def.na||def.tt||def.pv||
    def.bf!==String(skillId)||(star<4?def.pc!=='5':def.pc!==undefined)||
    !Array.isArray(rows)||!rows.length||rows.length>4)return null
 const slots=new Set()
 let skillLv
 for(const s of rows){
   const slot=own(s,'slot'),carry=own(s,'skillId'),lv=own(s,'skillLv'),r=catalog.get(carry)
   if(!uint(slot)||slot<1||slot>4||slots.has(slot)||carry!==500600+10*(slot-1)+star||
      (slot===4&&rank<21)||!levelOK(lv,r?.ml))return null
   slots.add(slot)
   if(slot===2)skillLv=lv
 }
 if(!levelOK(skillLv,caps[star]))return null
 const effects=own(h,'effects')
 if(!Array.isArray(effects)||effects.length>4096)return null
 const speed=effects.filter(x=>own(x,'effectId')===75750)
 if(speed.length!==1||!Object.is(own(speed[0],'value'),0))return null
 return {skillId,star,skillLv,clockMs:CLOCK,windowMs:windows[star],valueBps:valueBps(star,skillLv),
   targetCount:star<4?2:5}
}
export const isMurphyBaseCarry=h=>!!specFor(h)
// The five-star top row keeps its existing report-gated path (applyMurphyBase);
// the zero- to four-star rows are projected table-only by
// sim41-murphy-base-barrier-low-star.js.
export const isMurphyBaseTopCarry=h=>specFor(h)?.star===5
export function openedMurphyBase(roster,report){
 const h=roster?.heroes?.find(isMurphyBaseCarry)
 if(!h)return null
 const proof=matchBaseOpening(roster,report,isMurphyBaseCarry,{
   expectedRank:h.star,explicitZeroAwakening:true,expectMeasuredTacticSpeed:true})
 if(!proof||!admitsSupportUnlock(h,roster,report))return null
 const wire=originalOpeningWire(report,{reportId:roster.reportId,side:roster.side,slot:proof.slot,heroId:HERO})
 if(wire?.tacticSpeed?.status!=='present'||!Object.is(wire.tacticSpeed.value,0))return null
 // A report carrying this property at the opening does not establish whether
 // it was already folded into the saved starting state. Refuse the side.
 if(!roster.heroes.every(u=>u.effects===undefined||(Array.isArray(u.effects)&&!u.effects.some(e=>e?.effectId===STAT))))return null
 return {slot:proof.slot,...specFor(h)}
}

// Internal compiled cast ownership: no saved object can provide this grant.
const compiled=new WeakMap()
// The table-only projection registers its compiled cast through the same
// ownership map, so the engine applies the identical physical-skill whitelist
// and (1-value)^0.098 transform to both paths.
export function ownMurphyBaseCast(skill,spec){
 if(!skill||typeof skill!=='object'||!spec||typeof spec!=='object')return false
 compiled.set(skill,Object.freeze({...spec}))
 return true
}
export function murphyBaseCastSpec(unit,skill){
 const s=compiled.get(skill)
 return s&&unit?.id===HERO&&unit.slot===s.slot&&unit.gorilla===false?s:null
}
// Only the five-star top row still goes through the report-gated path.
export function applyMurphyBaseTop(roster,report,unit,stableTacticSpeed){
 if(specFor(roster?.heroes?.[unit?.slot-1])?.star!==5)return null
 return applyMurphyBase(roster,report,unit,stableTacticSpeed)
}
export function applyMurphyBase(roster,report,unit,stableTacticSpeed){
 if(!stableTacticSpeed||unit?.id!==HERO||unit.target===false||unit.gorilla!==false)return null
 const spec=openedMurphyBase(roster,report), h=roster?.heroes?.[unit.slot-1]
 if(!spec||spec.slot!==unit.slot||h?.hp!==unit.hp||!Array.isArray(unit.skills)||
    unit.skills.some(s=>[GROUP,500650].includes(catalog.get(s.id)?.g)))return null
 const skill={id:spec.skillId,at:CLOCK,every:CLOCK,ratio:0,enemyCount:0,slots:{},gorilla:0,rule:null,
   state:{dealt:1,taken:1,staticDealt:1,countered:0},shield:null,buffs:[]}
 compiled.set(skill,Object.freeze({...spec}))
 return {unit:{...unit,skills:[...unit.skills,skill]},applied:{kind:KIND,sourceVersion:'1.0.328',
   evidence:'skill-table-estimate',reportVerified:false,awakeningProof:'matched-opened-original-zero',
   heroId:HERO,weapon:0,markerId:spec.skillId,effectId:spec.skillId*10,...spec}}
}

// Pinned skill -> single direct PvP effect (id * 10), actionType=1,
// pvp_actionType=1, pvp_damage_type=0, pvp_cast_count=1, no buff attached.
// Each is an existing single-owner measured skill. Do not infer skill type
// from the hero's dominant damage type or borrow a multi-effect/alias row.
const physicalBySkill=new Map([
 [500645,50006],[500705,50007],[501304,50013],[501305,50013],
 [501404,50014],[501405,50014],[501415,50014],[501505,50015],
 [501904,50019],[501905,50019],[502005,50020],
 [502104,50021],[502105,50021],[502145,50021],
 [502205,50022],[502245,50022],[502605,50026],[502705,50027]
])
export function murphyBasePhysicalFactor(grant,at,source,skill,live){
 const owner=physicalBySkill.get(skill?.id)
 if(owner===undefined||!grant||!(grant.at<=at&&at<grant.until)||!live||live.has(STAT)||
    source?.gorilla!==false||source.id!==owner||
    skillModel[skill.id]?.heroes?.length!==1||skillModel[skill.id].heroes[0]!==source.id||
    !Number.isFinite(skill.state?.taken)||skill.state.taken<=0||skill.state.taken!==skillModel[skill.id].buffState?.taken||
    !(skill.ratio>0)||!(grant.valueBps>=1500&&grant.valueBps<=2900))return 1
 // Apply only the marginal calibrated live-state numerator. Don't change the
 // prior measured denominator, Fit, static resistance or legacy 76051 read.
 return Math.pow(1-grant.valueBps/10000,TAKEN_STATE_EXPONENT)
}
export function isMurphyBaseEstimate(r){
 const star=r?.star
 return r?.kind===KIND&&r.heroId===HERO&&r.weapon===0&&[0,1].includes(r.side)&&
   uint(r.slot)&&r.slot>=1&&r.slot<=5&&uint(star)&&star<=5&&r.skillId===GROUP+star&&
   r.markerId===r.skillId&&r.effectId===r.skillId*10&&levelOK(r.skillLv,caps[star])&&
   r.clockMs===CLOCK&&r.windowMs===windows[star]&&r.valueBps===valueBps(star,r.skillLv)&&
   r.targetCount===(star<4?2:5)&&r.sourceVersion==='1.0.328'&&r.reportVerified===false&&
   r.evidence==='skill-table-estimate'&&r.awakeningProof==='matched-opened-original-zero'
}
export function murphyBaseNotes(rows,lang='en'){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (rows??[]).filter(isMurphyBaseEstimate).map(r=>{
  const amount=new Intl.NumberFormat(l,{style:'percent',maximumFractionDigits:2}).format(r.valueBps/10000)
  const sec=r.windowMs/1000
  const text={
   en: 'Skill-table estimate: every 10 seconds, '+(r.targetCount===2?'living front-row heroes':'all living regular allies')+' receive a nominal '+amount+' physical-protection marker for '+sec+' seconds. Only selected exact physical skill IDs use the calibrated modifier; other damage types, overlapping markers and Gorilla are unchanged. Not report-verified.',
   zh: '技能表估算：每 10 秒为'+(r.targetCount===2?'存活前排英雄':'所有存活普通英雄')+'施加 '+amount+' 的物理防护标记，持续 '+sec+' 秒。仅部分明确的物理技能使用校准后的减伤；其他伤害类型、重叠标记及 Gorilla 不变。未经战报确认。',
   de: 'Schätzung aus der Fähigkeitstabelle: Alle 10 Sekunden erhalten '+(r.targetCount===2?'lebende Fronthelden':'alle lebenden regulären Verbündeten')+' für '+sec+' Sekunden einen physischen Schutzmarker mit nominal '+amount+'. Nur ausgewählte eindeutige physische Fähigkeiten nutzen den kalibrierten Faktor; andere Schadensarten, überlappende Marker und Gorilla bleiben unverändert. Nicht durch Kampfberichte bestätigt.'
  }[l]
  return 'AB'[r.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+skillName(r.skillId,l)+': '+text
 })
}
