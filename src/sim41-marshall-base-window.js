// Base Command Strategy, not the EW first-cast rule and not Rapid Start.
// Only the estimate for an actual 75151 grant is changed; never the cast.
import { heroSkills } from './dict/heroskills.js'
import { skillOf } from './skillmodel.js'
import { castIntervalOf } from './castinterval.js'
import { originalOpeningWire } from './opening-wire.js'
import { hasNoncombinedOpening } from './read.js'
import { heroes } from './dict/heroes.js'
import { skillName } from './dict/skillnames.js'

const HERO=50008, CAST=500815, STOCK=16971, FIRST=8571, REPEAT=12000, STAT=75151
const CRIT=5008105, KIND='marshall-base-attack-window', SOURCE='1.0.328'
export const MARSHALL_BASE_WINDOW=8000
const admitted=new WeakMap()
const def=heroSkills[HERO]?.skills.find(row=>row.id===CAST), fit=skillOf(CAST), cadence=castIntervalOf(CAST)
const exactFit=(id,ms,stat,amount)=>fit?.buffs?.[id]?.durationMs===ms && fit.buffs[id].removes===0 &&
 Object.keys(fit.buffs[id].effects??{}).length===1 && fit.buffs[id].effects[stat]?.value===amount
const tableOK=def?.g===500810&&def.s===5&&def.nr===26&&def.ml===30&&def.at===2&&!def.tt&&
 def.bf==='500815'&&def.iv===REPEAT&&def.cd===REPEAT&&fit?.heroes?.length===1&&fit.heroes[0]===HERO&&
 fit.firstCastMs===FIRST&&fit.intervalMs===FIRST&&cadence?.ms===REPEAT&&cadence.from==='table'&&
 Object.keys(fit.buffs??{}).length===2&&exactFit(CAST,STOCK,STAT,.165)&&exactFit(CRIT,16771,50011,.10)
const allowed=[500805,CAST,500825,500835]
export function isMarshallBaseCarry(h){
 if(!tableOK||h?.id!==HERO||h.star!==26||h.weapon!==0||!Array.isArray(h.skills))return false
 const slots=new Set()
 for(const s of h.skills){
  if(!Number.isInteger(s?.slot)||s.slot<1||s.slot>4||allowed[s.slot-1]!==s.skillId||
    slots.has(s.slot)||!Number.isInteger(s.skillLv)||s.skillLv<1||s.skillLv>(s.slot===4?1:30)||
    (s.slot===2&&s.skillLv!==30))return false
  slots.add(s.slot)
 }
 return slots.has(2)
}
const typed=(field,v)=>field?.status==='present'&&Object.is(field.value,v)
const absentOrZero=field=>field?.status==='absent'||typed(field,0)
const rowKeys={gear:['equipId','equipLv','promote'],effects:['effectId','value'],skills:['skillId','skillLv','slot']}
const sameRows=(a,b,keys)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&
 Array.from(a).every((x,i)=>x&&b[i]&&keys.every(k=>Object.is(x[k],b[i][k])))
// All five selected slots must still be the original formation. Opening-wire
// receipts cannot be recreated from JSON; no replay or outcome is inspected.
export function openedMarshallBase(input,report){
 if(!hasNoncombinedOpening(report)||report.type!==8||report.version!==8||typeof input?.reportId!=='string'||
  report.id!==input.reportId||![0,1].includes(input.side)||input.heroes?.length!==5||
  new Set(input.heroes.map(h=>h?.id)).size!==5||report.sides?.length!==2||
  !report.sides.every(s=>s?.npc===false&&s.monster===0&&s.heroes?.length===5)||!Array.isArray(report.units))return null
 const i=input.heroes.findIndex(isMarshallBaseCarry)
 if(i<0)return null
 const matched=input.heroes.every((hero,k)=>{
  const slot=k+1,index=input.side*5+slot,orig=report.sides[input.side].heroes[k]
  const rows=report.units.filter(u=>u?.index===index), unit=rows[0]
  const wire=originalOpeningWire(report,{reportId:input.reportId,side:input.side,slot,heroId:hero?.id})
  const p=wire?.projection
  if(!p||rows.length!==1||unit.heroId!==hero.id||orig?.id!==hero.id||orig.unitIndex!==index||
   (hero.unitIndex!==undefined&&hero.unitIndex!==index)||unit.unitType!==1||
   ![hero,orig,unit].every(h=>(h.unitType===undefined||h.unitType===1)&&(h.summonId===undefined||h.summonId===0))||
   !absentOrZero(wire.summon)||!Number.isSafeInteger(p.hp)||p.hp<=0||
   ![hero,orig,unit].every(h=>h.hp===p.hp&&sameRows(h.effects??[],p.effects??[],rowKeys.effects))||
   ![hero,orig].every(h=>sameRows(h.gear??[],p.gear??[],rowKeys.gear))||
   hero.star!==orig.star||orig.star!==unit.rankLv||
   !(typed(wire.rank,hero.star)||wire.rank.status==='absent'&&hero.star===undefined)||
   hero.weapon!==orig.weapon||orig.weapon!==unit.weapon||
   !(typed(wire.weapon,hero.weapon)||wire.weapon.status==='absent'&&hero.weapon===0))return false
  const skills=wire.skillCarry.status==='present'?wire.skillCarry.rows:wire.skillCarry.status==='unobserved'?[]:null
  if(!skills||![hero,orig,unit].every(h=>sameRows(h.skills??[],skills,rowKeys.skills)))return false
  if(k!==i)return true
  // 8571 first, 12000 repeat: no observed 75750 has independently been
  // established for both. 'absent' can mean a *present row* without a value.
  return typed(wire.rank,26)&&typed(wire.weapon,0)&&absentOrZero(wire.awakening)&&
   [hero,orig,unit].every(h=>h.awakenLv===undefined||h.awakenLv===0)&&
   wire.skillCarry.status==='present'&&wire.tacticSpeed?.status==='unobserved'
 })
 return matched?{slot:i+1}:null
}
const weights=[[1,1],[2,1],[3,1],[4,3]]
const exactMap=(m,entries)=>m instanceof Map&&m.size===entries.length&&entries.every(([key,v])=>m.get(key)===v)
const exactMarker=(b,id,ms,stat,v)=>b?.id===id&&b.every===ms&&b.count===2&&b.selfWeight===3&&
 b.onEnemy===false&&exactMap(b.slots,weights)&&exactMap(b.effects,[[stat,v]])
function stockCast(u){
 const candidates=u?.skills?.filter(s=>(s.id>=500810&&s.id<=500815)||(s.id>=500850&&s.id<=500855))
 const c=candidates?.[0]
 return u?.id===HERO&&u.army==='tank'&&u.gorilla===false&&u.target!==false&&candidates?.length===1&&
 c.id===CAST&&c.at===FIRST&&c.every===REPEAT&&c.ratio===0&&c.enemyCount===0&&c.gorilla===0&&
 c.rule===null&&c.shield===null&&c.buffs?.length===2&&exactMarker(c.buffs[0],CAST,STOCK,STAT,.165)&&
 exactMarker(c.buffs[1],CRIT,16771,50011,.10)?c:null
}
export function marshallBaseScopes(players,reports,compiled){
 if(!Array.isArray(reports)||reports.length!==2)return [null,null]
 return players.map((player,side)=>{
  const receipt=openedMarshallBase(player,reports[side]), team=compiled[side]
  if(!receipt||team?.length!==5||!team.every((u,k)=>u?.id===player.heroes[k].id&&
   u.slot===k+1&&u.hp===player.heroes[k].hp&&u.gorilla===false&&u.target!==false))return null
  const caster=team[receipt.slot-1],cast=stockCast(caster)
  if(!cast)return null
  const scope=Object.freeze({side,slot:receipt.slot})
  admitted.set(scope,{caster,cast,marker:cast.buffs[0],recipients:[...team]})
  return scope
 })
}
export function usesMarshallBaseWindow(scope,side,caster,cast,marker,recipient,k){
 const proof=admitted.get(scope)
 return proof&&scope.side===side&&proof.caster===caster&&caster.slot===scope.slot&&proof.cast===cast&&
  proof.marker===marker&&cast===stockCast(caster)&&proof.recipients[k]===recipient&&recipient.slot===k+1
}
export function marshallBaseReceipt(scope,grants){
 return admitted.has(scope)&&Number.isSafeInteger(grants)&&grants>0?
  {kind:KIND,side:scope.side,slot:scope.slot,heroId:HERO,skillId:CAST,effectId:5008150,markerId:CAST,
   statId:STAT,stockMs:STOCK,nominalMs:MARSHALL_BASE_WINDOW,grants,evidence:'skill-table-estimate',
   reportVerified:false,sourceVersion:SOURCE}:null
}
export const isMarshallBaseReceipt=r=>r?.kind===KIND&&[0,1].includes(r.side)&&Number.isInteger(r.slot)&&
 r.slot>=1&&r.slot<=5&&r.heroId===HERO&&r.skillId===CAST&&r.effectId===5008150&&r.markerId===CAST&&
 r.statId===STAT&&r.stockMs===STOCK&&r.nominalMs===MARSHALL_BASE_WINDOW&&Number.isSafeInteger(r.grants)&&
 r.grants>0&&r.evidence==='skill-table-estimate'&&r.reportVerified===false&&r.sourceVersion===SOURCE
const notes={
 zh:'攻击加成已生效。技能表估算每次持续 8 秒；该阶段的实战时长尚未验证。暴击加成不变。',
 en:'Attack buff granted. The skill table gives it 8 seconds per grant; that duration is unverified in battles at this stage. The critical-hit buff is unchanged.',
 de:'Angriffsbonus gewährt. Laut Fähigkeitstabelle dauert er je Anwendung 8 Sekunden; für diese Stufe ist das im Kampf nicht bestätigt. Der Krit-Bonus bleibt unverändert.'
}
export function marshallBaseNotes(applied,language){
 const lang=Object.hasOwn(notes,language)?language:'en'
 return (applied??[]).filter(isMarshallBaseReceipt).map(r=>'AB'[r.side]+' '+(heroes[HERO][lang]??heroes[HERO].name)+
  ' · '+skillName(CAST,lang)+(lang==='zh'?'：':': ')+notes[lang])
}
