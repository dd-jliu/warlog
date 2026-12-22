// Read-only joins against ALREADY OPENED parser objects provided by the
// simulator host, not arbitrary stored player claims. No reading or parsing of
// a file, replay action, result, or terminal HP here.
import { isV41MurphyBarrierBuild, murphyBarrierAmountStage } from './sim41-murphy-barrier-window.js'
import { originalOpeningWire } from './opening-wire.js'
import { hasNoncombinedOpening } from './read.js'
import { weaponSkillCaps } from './dict/weaponcaps.js'

const heroKeys = new Map([[50017, 'dva'], [50013, 'mcgregor']])
const skillFields = ['skillId', 'skillLv', 'slot']
const effectFields = ['effectId', 'value']
const gearFields = ['equipId', 'equipLv', 'promote']

function sameRows(a, b, fields) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (!a[i] || !b[i] || !fields.every(k => Object.is(a[i][k], b[i][k]))) return false
  }
  return true
}

function typedReport(report, input) {
  return typeof report?.id === 'string' && report.id === input?.reportId &&
    report.version === 8 && report.type === 8 && (input.side === 0 || input.side === 1) &&
    Array.isArray(report.sides) && report.sides.length === 2 &&
    report.sides.every(s => s?.npc === false && s.monster === 0 && s.heroes?.length === 5) &&
    Array.isArray(input.heroes) && input.heroes.length === 5 && Array.isArray(report.units)
}

/**
 * Source role / weapon evidence is real when the original parser can be
 * matched. The normalized input cannot attest complete opening effects or
 * distinguish explicit starting HP from the max-HP fallback, so these rows
 * must remain an opt-in, labelled opening-state assumption. Parsed positive
 * weapon comes only from wire #18. Do not infer stage from weapon power.
 */
export function openedClockCandidates(sides, openedReports) {
  if (!Array.isArray(openedReports) || openedReports.length !== 2) return []
  const rows = []
  for (const [side, input] of sides.entries()) {
    const report = openedReports[side]
    if (!typedReport(report, input)) continue
    for (const [k, start] of input.heroes.entries()) {
      const hero = heroKeys.get(start?.id)
      if (!hero) continue
      const slot = k + 1, index = input.side * 5 + slot
      const source = report.sides[input.side].heroes[k]
      const owners = report.units.filter(u => u?.index === index)
      const unit = owners[0]
      if (owners.length !== 1 || unit.unitType !== 1 ||
          unit.heroId !== start.id || source?.id !== start.id ||
          !Number.isSafeInteger(start.hp) || start.hp <= 0 ||
          start.hp !== unit.hp || start.hp !== source.hp ||
          !sameRows(start.gear, source.gear, gearFields) ||
          !sameRows(start.skills, source.skills, skillFields) ||
          !sameRows(start.skills, unit.skills, skillFields) ||
          !sameRows(start.effects, source.effects, effectFields) ||
          !sameRows(start.effects, unit.effects, effectFields)) continue
      const weaponLevel = unit.weapon
      if (hero === 'mcgregor' && (!Number.isSafeInteger(weaponLevel) ||
          weaponLevel < 1 || weaponLevel >= 30 ||
          weaponLevel !== source.weapon || weaponLevel !== start.weapon)) continue
      rows.push({ hero, side, slot, weaponLevel, evidence: 'opening-speed-assumption', mode: report.type })
    }
  }
  return rows
}


// Prove the original regular EW30 carry on each independently selected side.
// A supported gear or position swap does not change the original actor's
// identity, exact carry or weapon stage. Keep current gear for the engine.
export function openedKimberlyTriggerScopes(sides, openedReports) {
  if (!Array.isArray(openedReports) || openedReports.length !== 2) return []
  const rows = []
  for (const [side, input] of sides.entries()) {
    const report = openedReports[side]
    if (!typedReport(report, input)) continue
    const originals = report.sides[input.side].heroes
    const sourceById = new Map(originals.map((hero, k) => [hero?.id, { hero, index: input.side * 5 + k + 1 }]))
    const selectedIds = new Set(input.heroes.map(h => h?.id))
    if (sourceById.size !== 5 || selectedIds.size !== 5 ||
        [...selectedIds].some(id => !Number.isSafeInteger(id) || id <= 0 || !sourceById.has(id))) continue
    for (const [k, start] of input.heroes.entries()) {
      if (start.id !== 50009 || start.weapon !== 30 || !Number.isSafeInteger(start.hp) || start.hp <= 0) continue
      const { hero, index } = sourceById.get(start.id)
      const owners = report.units.filter(u => u?.index === index)
      const u = owners[0]
      if (owners.length !== 1 || u.unitType !== 1 || u.heroId !== start.id || u.summonId !== 0 ||
          u.weapon !== 30 || hero.weapon !== 30 || hero.unitIndex !== index ||
          u.hp !== start.hp || hero.hp !== start.hp ||
          !sameRows(start.skills, hero.skills, skillFields) ||
          !sameRows(start.skills, u.skills, skillFields) ||
          !sameRows(start.effects, hero.effects, effectFields) ||
          !sameRows(start.effects, u.effects, effectFields)) continue
      rows.push({ side, slot: k + 1, mode: report.type, originalRegular: true, weaponLevel: u.weapon })
    }
  }
  return rows
}

// Checked rank-26 carry families only: an explicit contradictory or
// unrecognized companion cannot extend the evidence for the 8s tactic.
// Missing optional companions are not treated as contradictions.
const murphyRank26Carries=new Set([500645,500655,500625,500635])
const murphyAidByWeapon=new Map([[15,new Set([500660,500661])],[30,new Set([500662,500663,500664])]])
const murphyRank26Levelled=new Set([500645,500655,500625])
function coherentMurphyCarry(carries,weapon) {
  const phase=murphyAidByWeapon.get(weapon),cap=weaponSkillCaps[weapon]
  if(!phase||!Number.isSafeInteger(cap)||!Array.isArray(carries))return false
  const ids=new Set(),slots=new Set()
  for(const s of carries){
    const id=s?.skillId,lv=s?.skillLv,slot=s?.slot
    if(!Number.isSafeInteger(id)||!(murphyRank26Carries.has(id)||phase.has(id))||
       !Number.isSafeInteger(lv)||lv<1||lv>(murphyRank26Levelled.has(id)?cap:1)||
       !Number.isSafeInteger(slot)||slot<=0||ids.has(id)||slots.has(slot))return false
    ids.add(id);slots.add(slot)
  }
  return ids.has(500655)
}

// An existing parsed original certifies the exact carry, not future writes.
// Neither match actions, outcomes, nor find/reopen a report from this path.
export function openedMurphyBarrierScopes(sides, openedReports) {
  if(!Array.isArray(openedReports)||openedReports.length!==2) return []
  const rows=[]
  for(const [side,input] of sides.entries()){
    const report=openedReports[side]
    if(!typedReport(report,input))continue
    const originals=report.sides[input.side].heroes
    const seen=new Set()
    const exactOriginal=input.heroes.every((hero,i)=>{
      const index=input.side*5+i+1, source=originals[i]
      const owners=report.units.filter(u=>u?.index===index), unit=owners[0]
      if(!Number.isSafeInteger(hero?.id)||hero.id<=0||seen.has(hero.id)||
         source?.id!==hero.id||source.unitIndex!==index||
         owners.length!==1||unit.heroId!==hero.id||unit.unitType!==1||unit.summonId!==0||
         !Number.isSafeInteger(hero.hp)||hero.hp<=0||hero.hp!==source.hp||hero.hp!==unit.hp||
         hero.weapon!==source.weapon||hero.weapon!==unit.weapon||
         !sameRows(hero.skills,source.skills,skillFields)||!sameRows(hero.skills,unit.skills,skillFields)||
         !sameRows(hero.effects,source.effects,effectFields)||!sameRows(hero.effects,unit.effects,effectFields)||
         !sameRows(hero.gear,source.gear,gearFields))return false
      seen.add(hero.id)
      return true
    })
    if(!exactOriginal)continue
    for(const [i,hero] of input.heroes.entries()){
      if(hero.id!==50006||hero.star!==26||
         hero.star!==originals[i].star||hero.star!==report.units.find(u=>u?.index===input.side*5+i+1)?.rankLv)continue
      if(!coherentMurphyCarry(hero.skills,hero.weapon))continue
      const carry=hero.skills.find(s=>s.skillId===500655)
      if(!isV41MurphyBarrierBuild(hero.weapon,carry.skillLv))continue
      rows.push({side,slot:i+1,heroId:hero.id,mode:report.type,version:report.version,
        skillId:carry.skillId,skillLevel:carry.skillLv,carrySlot:carry.slot,weaponLevel:hero.weapon})
    }
  }
  return rows
}

// The duration also accepts its original normalized path. The new amount is
// independent and refuses edited original bytes, including matching edits in
// all normalized views. A parsed clone cannot certify an ordinary envelope.
export function openedMurphyBarrierAmount(input, report) {
  if (!hasNoncombinedOpening(report)) return false
  const [scope] = openedMurphyBarrierScopes([input, null], [report, null])
  if (!scope || !murphyBarrierAmountStage(scope.weaponLevel,scope.skillLevel,scope.carrySlot)) return false
  const typed = (field,value) => field?.status === 'present' && Object.is(field.value,value)
  return input.heroes.every((hero,i) => {
    const row = originalOpeningWire(report,{reportId:input.reportId,side:input.side,slot:i+1,heroId:hero.id})
    const p = row?.projection
    if (!p || hero.hp !== p.hp || !sameRows(hero.effects,p.effects,effectFields) ||
        !sameRows(hero.gear,p.gear,gearFields) ||
        !((row.skillCarry.status === 'unobserved' && hero.skills.length === 0) ||
          (row.skillCarry.status === 'present' && sameRows(hero.skills,row.skillCarry.rows,skillFields)))) return false
    if (i+1!==scope.slot) return true
    return typed(row.rank,26) && typed(row.weapon,scope.weaponLevel) &&
      (typed(row.summon,0) || row.summon.status==='absent')
  })
}
