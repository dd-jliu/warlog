// Read-only joins against ALREADY OPENED parser objects provided by the
// simulator host, not arbitrary stored player claims. No reading or parsing of
// a file, replay action, result, or terminal HP here.
import { isV41MurphyBarrierBuild } from './sim41-murphy-barrier-window.js'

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
      const family=hero.skills.filter(r=>(r.skillId>=500610&&r.skillId<=500615)||
        (r.skillId>=500650&&r.skillId<=500655))
      const [carry]=family
      if(family.length!==1||carry.skillId!==500655||!isV41MurphyBarrierBuild(hero.weapon,carry.skillLv)||
         !Number.isSafeInteger(carry.slot)||carry.slot<=0||
         hero.skills.filter(s=>s.slot===carry.slot).length!==1)continue
      rows.push({side,slot:i+1,heroId:hero.id,mode:report.type,version:report.version,
        skillId:carry.skillId,skillLevel:carry.skillLv,carrySlot:carry.slot,weaponLevel:hero.weapon})
    }
  }
  return rows
}
