// Nominal source-table estimate for one already compiled protection marker.
// Exact ordinary five-star BASE Knight's Spirit only; not either EW tactic.
import { heroSkills } from './dict/heroskills.js'
import { heroArmy } from './lookup.js'
import { castIntervalOf } from './castinterval.js'
import { skillOf } from './skillmodel.js'
import {admitsSupportUnlock} from './sim41-support-slot-unlock.js'
import { originalOpeningWire } from './opening-wire.js'
import { hasNoncombinedOpening } from './read.js'

const HERO=50021, CARRY=502115, EFFECT=5021150, EXTRA=502119, STAT=76052
const RANK=26, LEVEL=30, FIRST=9090, REPEAT=10000, STOCK=8000
const EXTRA_STOCK=8000, KIND='lucius-base-primary-window'
export const LUCIUS_BASE_PRIMARY_MS=8000
const catalog=new Map((heroSkills[HERO]?.skills??[]).map(row=>[row.id,row]))
const alliedSlots=[[1,4],[2,3],[3,5],[4,3],[5,2]]
const extraSlots=[[1,2],[2,1],[3,5],[4,1],[5,2]]
const exactMap=(value,expected)=>value instanceof Map&&value.size===expected.length&&
  expected.every(([k,v])=>value.get(k)===v)
const typed=(field,value)=>field?.status==='present'&&Object.is(field.value,value)
const absentOrZero=field=>field?.status==='absent'||typed(field,0)
const skillKeys=['skillId','skillLv','slot'], effectKeys=['effectId','value'], gearKeys=['equipId','equipLv','promote']
const sameRows=(a,b,keys)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&
  Array.from(a).every((x,i)=>x&&b[i]&&keys.every(key=>Object.is(x[key],b[i][key])))
const alternateFamily=id=>[502110,502150,502160].includes(catalog.get(id)?.g)
const allowed=[502105,CARRY,502125,502135]
const allowedZero=value=>value===undefined||value===0
const isMatchedSide=value=>value===0||value===1

// FINDINGS §22.6 describes the shared marker row, not a measured base
// release. The compiled base skill is checked against its own source path.
const source=catalog.get(CARRY), learned=skillOf(CARRY), cadence=castIntervalOf(CARRY)
const fittedBuffs=learned?.buffs
const exactFittedMarker=(id,duration,value)=>fittedBuffs?.[id]?.durationMs===duration&&
  Object.keys(fittedBuffs?.[id]?.effects??{}).length===1&&fittedBuffs[id].effects[STAT]?.value===value
const sourceMatches=source?.g===502110&&source.s===5&&source.nr===RANK&&source.ml===LEVEL&&source.at===2&&
  source.cd===REPEAT&&source.iv===REPEAT&&source.bf==='502115|502119'&&
  source.pc==='0|0'&&source.pn==='1|1'&&source.tc==='0|3'&&source.oc==='0|0'&&
  !source.tt&&!source.pv&&!source.tp&&
  learned?.heroes?.length===1&&learned.heroes[0]===HERO&&learned.firstCastMs===FIRST&&
  learned.intervalMs===FIRST&&cadence?.ms===REPEAT&&cadence.from==='table'&&
  Object.keys(fittedBuffs??{}).length===2&&exactFittedMarker(CARRY,STOCK,.1561)&&
  exactFittedMarker(EXTRA,EXTRA_STOCK,.15)

export function isLuciusBasePrimaryCarry(hero) {
  if(!sourceMatches||hero?.id!==HERO||hero.star!==RANK||hero.weapon!==0||
     (hero.unitType!==undefined&&hero.unitType!==1)||!allowedZero(hero.awakenLv)||!allowedZero(hero.summonId)||
     !Number.isSafeInteger(hero.hp)||hero.hp<=0||
     !Array.isArray(hero.skills)||hero.skills.length<1||hero.skills.length>4)return false
  const slots=new Set()
  for(const s of Array.from(hero.skills)) {
    const slot=s?.slot, lv=s?.skillLv
    if(!Number.isSafeInteger(slot)||slot<1||slot>4||allowed[slot-1]!==s?.skillId||slots.has(slot)||
        !Number.isSafeInteger(lv)||lv<1||lv>(slot===4?1:LEVEL)||
        (slot===2&&lv!==LEVEL))return false
    slots.add(slot)
  }
  return slots.has(2)
}

export function openedLuciusBasePrimary(input,report) {
  if (!hasNoncombinedOpening(report)||report.type!==8||report.version!==8||
      typeof input?.reportId!=='string'||input.reportId!==report.id||!isMatchedSide(input.side)||
      !Array.isArray(input.heroes)||input.heroes.length!==5||
      !Array.isArray(report.sides)||report.sides.length!==2||
      !report.sides.every(s=>s?.npc===false&&s.monster===0&&Array.isArray(s.heroes)&&s.heroes.length===5)||
      !Array.isArray(report.units))return null
  const selected=input.heroes, before=report.sides[input.side].heroes
  const i=selected.findIndex(isLuciusBasePrimaryCarry)
  if(i<0||new Set(selected.map(h=>h?.id)).size!==5)return null
  const matched=selected.every((hero,k)=>{
    const slot=k+1,index=input.side*5+slot,source=before[k]
    const rows=report.units.filter(u=>u?.index===index), unit=rows[0]
    const opened=originalOpeningWire(report,{reportId:input.reportId,side:input.side,slot,heroId:hero?.id})
    const p=opened?.projection
    if(!p||rows.length!==1||unit.heroId!==hero.id||source?.id!==hero.id||source.unitIndex!==index||
       (hero.unitIndex!==undefined&&hero.unitIndex!==index)||
       unit.unitType!==1||unit.summonId!==0||(hero.unitType!==undefined&&hero.unitType!==1)||
       !Number.isSafeInteger(p.hp)||p.hp<=0||
       ![hero,source,unit].every(h=>h.hp===p.hp&&sameRows(h.effects,p.effects,effectKeys))||
       ![hero,source].every(h=>sameRows(h.gear,p.gear,gearKeys))||
       !typed(opened.rank,hero.star)||hero.star!==source.star||source.star!==unit.rankLv||
       ![hero,source].every(h=>Object.is(h.weapon,unit.weapon))||
       !(typed(opened.weapon,hero.weapon)||opened.weapon.status==='absent'&&hero.weapon===0))return false
    const originalSkills=opened.skillCarry.status==='present'?opened.skillCarry.rows:
      opened.skillCarry.status==='unobserved'?[]:null
    if(!originalSkills||![hero,source,unit].every(h=>sameRows(
       h.skills===undefined&&opened.skillCarry.status==='unobserved'?[]:h.skills,originalSkills,skillKeys)))return false
    if(k!==i)return true
    return typed(opened.rank,RANK)&&typed(opened.weapon,0)&&absentOrZero(opened.summon)&&
      absentOrZero(opened.awakening)&&opened.skillCarry.status==='present'&&
      source.star===RANK&&unit.rankLv===RANK&&[hero,source,unit].every(h=>h.weapon===0&&allowedZero(h.awakenLv))
  })
  return matched&&admitsSupportUnlock(selected[i],input,report)?{slot:i+1}:null
}

const isStockPrimary=b=>b?.id===CARRY&&b.every===STOCK&&b.onEnemy===false&&b.count===5&&b.selfWeight===5&&
  exactMap(b.slots,alliedSlots)&&exactMap(b.effects,[[STAT,.1561]])
const isStockExtra=b=>b?.id===EXTRA&&b.every===EXTRA_STOCK&&b.onEnemy===false&&b.count===2&&b.selfWeight===5&&
  exactMap(b.slots,extraSlots)&&exactMap(b.effects,[[STAT,.15]])
function carriesExactStockTactic(unit,slot) {
  if(unit?.id!==HERO||unit.slot!==slot||unit.target===false||unit.gorilla!==false)return false
  const candidates=unit?.skills?.filter(s=>alternateFamily(s?.id))??[], cast=candidates[0]
  return candidates.length===1&&cast.id===CARRY&&cast.at===FIRST&&cast.every===REPEAT&&cast.ratio===0&&
    cast.enemyCount===0&&cast.gorilla===0&&cast.rule===null&&cast.shield===null&&cast.buffs?.length===2&&
    isStockPrimary(cast.buffs[0])&&isStockExtra(cast.buffs[1])
}
// Bind each regular recipient to its typed original; a malformed summon field
// leaves its secondary write untouched, without changing primary admission.
const admittedScopes=new WeakMap()
export function luciusBasePrimaryScopes(sides,reports,compiled) {
  if(!Array.isArray(reports)||reports.length!==2)return [null,null]
  return sides.map((input,side)=>{
    const proof=openedLuciusBasePrimary(input,reports[side]), units=compiled[side]
    if(!proof||units?.length!==5||!carriesExactStockTactic(units[proof.slot-1],proof.slot))return null
    const scope=Object.freeze({side,slot:proof.slot})
    admittedScopes.set(scope,input.heroes.map((h,k)=>{
      const original=originalOpeningWire(reports[side],{reportId:input.reportId,side:input.side,slot:k+1,heroId:h.id})
      return original&&absentOrZero(original.summon)?h.id:null
    }))
    return scope
  })
}
export function usesLuciusBasePrimaryWindow(scope,caster,skill,buff) {
  return admittedScopes.has(scope)&&caster.id===HERO&&caster.slot===scope.slot&&
    skill.id===CARRY&&skill.at===FIRST&&skill.every===REPEAT&&isStockPrimary(buff)
}

// Apply the Q3 condition only to the separate 502119 lane after the stock
// selection. Do not retry on Aircraft: the source does not specify a redraw.
export function excludesLuciusBaseRecipient(scope,side,caster,skill,buff,target,slot) {
  const ids=admittedScopes.get(scope)
  if(!ids||scope.side!==side||!Number.isInteger(slot)||slot<1||slot>5||
     target?.slot!==slot||target.target===false||target.gorilla!==false||
     ids[slot-1]!==target.id||!carriesExactStockTactic(caster,scope.slot)||
     skill!==caster.skills.find(s=>s.id===CARRY)||buff!==skill.buffs[1])return false
  const army=heroArmy(target.id)
  return (army==='tank'||army==='missile')&&target.army===army
}

export function luciusBaseRecipientReceipt(scope,exclusions) {
  return admittedScopes.has(scope)&&Number.isSafeInteger(exclusions)&&exclusions>0
    ? {kind:'lucius-base-aircraft-only',side:scope.side,slot:scope.slot,heroId:HERO,skillId:CARRY,
       effectId:EFFECT,markerId:EXTRA,exclusions,evidence:'skill-table-estimate',reportVerified:false,
       sourceVersion:'1.0.328'} : null
}
export function isLuciusBaseRecipient(row) {
  return row?.kind==='lucius-base-aircraft-only'&&row.heroId===HERO&&row.skillId===CARRY&&row.effectId===EFFECT&&
    row.markerId===EXTRA&&Number.isSafeInteger(row.exclusions)&&row.exclusions>0&&
    isMatchedSide(row.side)&&Number.isSafeInteger(row.slot)&&row.slot>=1&&row.slot<=5&&
    row.evidence==='skill-table-estimate'&&row.reportVerified===false&&row.sourceVersion==='1.0.328'
}
const recipientNotes={
 zh:'卢修斯 · 骑士精神：按技能表估算，额外减伤仅限空军。模拟跳过了已选中的非空军英雄，没有改选目标。',
 en:"Lucius · Knight's Spirit: the skill table limits the extra damage reduction to Aircraft. The simulation skipped a selected non-Aircraft hero without choosing a replacement.",
 de:'Lucius · Ritterlichkeit: Laut Fähigkeitstabelle gilt die zusätzliche Schadensreduktion nur für Luftwaffenhelden. Die Simulation hat einen ausgewählten Helden einer anderen Truppengattung ohne Ersatz übersprungen.'
}
export function luciusBaseRecipientNotes(applied,lang) {
  return (applied??[]).filter(isLuciusBaseRecipient).map(row=>'AB'[row.side]+' '+(recipientNotes[lang]??recipientNotes.en))
}

export function luciusBasePrimaryWindowReceipt(scope,grants) {
  return admittedScopes.has(scope)&&Number.isSafeInteger(grants)&&grants>0
    ? {kind:KIND,side:scope.side,slot:scope.slot,heroId:HERO,skillId:CARRY,effectId:EFFECT,markerId:CARRY,
      statId:STAT,stockMs:STOCK,nominalMs:LUCIUS_BASE_PRIMARY_MS,grants,
      evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328'} : null
}
export function isLuciusBasePrimaryWindow(row) {
  return row?.kind===KIND&&row.heroId===HERO&&row.skillId===CARRY&&row.effectId===EFFECT&&
    row.markerId===CARRY&&row.statId===STAT&&row.stockMs===STOCK&&row.nominalMs===LUCIUS_BASE_PRIMARY_MS&&
    isMatchedSide(row.side)&&Number.isSafeInteger(row.slot)&&row.slot>=1&&row.slot<=5&&
    Number.isSafeInteger(row.grants)&&row.grants>0&&row.evidence==='skill-table-estimate'&&row.reportVerified===false
}
const notes={
 zh:'卢修斯 · 骑士精神：若施加主减伤，按技能表估算持续 8 秒。战报未确认实际移除时间。',
 en:"Lucius · Knight's Spirit: when granted, the primary damage reduction is modeled to last 8 seconds, based on the skill table. Actual removal timing is not verified by reports.",
 de:'Lucius · Ritterlichkeit: Bei Anwendung hält die primäre Schadensreduktion nach Schätzung aus der Fähigkeitstabelle 8 Sekunden. Der tatsächliche Zeitpunkt der Entfernung ist nicht durch Berichte bestätigt.'
}
export function luciusBasePrimaryWindowNotes(applied,lang) {
  const local=Object.hasOwn(notes,lang)?lang:'en'
  return (applied??[]).filter(isLuciusBasePrimaryWindow).map(row=>'AB'[row.side]+' '+notes[local])
}
