import {isMurphyBaseEstimate} from './sim41-murphy-base-barrier.js'
import {isLuciusAidParentReceipt} from './sim41-lucius-aid-parent.js'
import {isMurphyDeclaration} from './sim41-murphy-tactic-declaration.js'
import {isCarlieFollowupReceipt} from './sim41-carlie-followup.js'
import {isMarshallStageReceipt} from './sim41-marshall-stage.js'
import {isSwiftPursuitReceipt,isSwiftStageVetoReceipt,isSwiftLowStarReceipt} from './sim41-swift-pursuit.js'
import {isCarlieLowStarReceipt} from './sim41-carlie-low-star.js'
import {isCarlieInfernoBlazeLowStarReceipt,carlieInfernoBlazeLowStarNotes} from './sim41-carlie-inferno-blaze-low-star.js'
import {isWilliamsLowStarReceipt,williamsLowStarNotes} from './sim41-williams-low-star.js'
import {isLuciusLowStarReceipt,luciusLowStarNotes} from './sim41-lucius-low-star.js'
import {isLuciusKnightsSpiritReceipt,luciusKnightsSpiritNotes} from './sim41-lucius-knights-spirit-ii.js'
import {isMurphyLowStarReceipt,murphyLowStarNotes} from './sim41-murphy-low-star.js'
import {isKimberlyLowStarReceipt,kimberlyLowStarNotes} from './sim41-kimberly-low-star.js'
import {isMcGregorLowStarReceipt,mcgregorLowStarNotes} from './sim41-mcgregor-low-star.js'
import {isSwiftBaseLowStarReceipt,swiftBaseLowStarNotes} from './sim41-swift-base-low-star.js'
import {isSwiftBaseWeaknessLowStarReceipt,swiftBaseWeaknessLowStarNotes} from './sim41-swift-base-weakness-low-star.js'
import {isTeslaLowStarReceipt,teslaLowStarNotes} from './sim41-tesla-low-star.js'
import {isTeslaChainLowStarReceipt,teslaChainLowStarNotes} from './sim41-tesla-chain-low-star.js'
import {isFionaLowStarReceipt,fionaLowStarNotes} from './sim41-fiona-low-star.js'
import {isMorrisonLowStarReceipt,morrisonLowStarNotes} from './sim41-morrison-low-star.js'
import {isSchuylerLowStarReceipt,schuylerLowStarNotes} from './sim41-schuyler-low-star.js'
import {isStetmannLowStarReceipt,stetmannLowStarNotes} from './sim41-stetmann-low-star.js'
import {isSchuylerBlastFrenzyLowStarReceipt,schuylerBlastFrenzyLowStarNotes} from './sim41-schuyler-blast-frenzy-low-star.js'
import {isDvaSteelBarrageLowStarReceipt,dvaSteelBarrageLowStarNotes} from './sim41-dva-steel-barrage-low-star.js'
import {isSarahAirspaceLowStarReceipt,sarahAirspaceLowStarNotes} from './sim41-sarah-airspace-low-star.js'
import {isWilliamsBaseIronWillLowStarReceipt,williamsBaseIronWillLowStarNotes} from './sim41-williams-base-iron-will-low-star.js'
import {isFionaDoubleTrajectoryLowStarReceipt,fionaDoubleTrajectoryLowStarNotes} from './sim41-fiona-base-double-trajectory-low-star.js'
import {isWilliamsStunBombLowStarReceipt,williamsStunBombLowStarNotes} from './sim41-williams-stun-bomb-low-star.js'
import {isMurphyBaseNormalLowStarReceipt,murphyBaseNormalLowStarNotes} from './sim41-murphy-base-normal-low-star.js'
import {isDvaBaseNormalLowStarReceipt,dvaBaseNormalLowStarNotes} from './sim41-dva-base-normal-low-star.js'
import {isWilliamsBaseIronWillFrontLowStarReceipt,williamsBaseIronWillFrontLowStarNotes} from './sim41-williams-base-iron-will-front-low-star.js'
import {isMarshallBaseCommandLowStarReceipt,marshallBaseCommandLowStarNotes} from './sim41-marshall-base-command-low-star.js'
import {isMurphyBaseBarrierLowStarReceipt,murphyBaseBarrierLowStarNotes} from './sim41-murphy-base-barrier-low-star.js'
import {isV41ScarlettSelfTableReceipt,scarlettSelfTableNotes} from './sim41-scarlett-self-table.js'
import {isKimberlyBaseBarrageLowStarReceipt,kimberlyBaseBarrageLowStarNotes} from './sim41-kimberly-base-barrage-low-star.js'
import {isV41ScarlettArmorLowStarReceipt,scarlettArmorLowStarNotes} from './sim41-scarlett-armor-low-star.js'
import {isMarshallBaseNormalLowStarReceipt,marshallBaseNormalLowStarNotes} from './sim41-marshall-base-normal-low-star.js'
import {isMarshallBaseRapidStartLowStarReceipt,marshallBaseRapidStartLowStarNotes} from './sim41-marshall-base-rapid-start-low-star.js'
import {isMcGregorUnyieldingLowStarReceipt,mcgregorUnyieldingLowStarNotes} from './sim41-mcgregor-unyielding-low-star.js'
import {isAdamCounterDefenseLowStarReceipt,adamCounterDefenseLowStarNotes} from './sim41-adam-counter-defense-low-star.js'
import {isMarshallLowEstimate} from './sim41-marshall-low-command.js'
// Presentation for newly scheduled V4.1 table projections. Keep evidence
// explicit and join omitted skills by side + slot + hero, never by ID alone.
import { isV41ScarlettSelfEstimate } from './sim41-scarlett-self-estimate.js'
import { heroes } from './dict/heroes.js'
import { loadoutOf } from './sim4.js'
import { isV41KimberlyTriggerSuppression } from './sim41-kimberly-trigger-safety.js'
export { v41KimberlyBarrageVolleyNotes } from './sim41-kimberly-barrage-volley.js'
import { isV41WilliamsBaseIronWill } from './sim41-williams-base-iron-will.js'
import { isV41WilliamsOverwhelmSuppression } from './sim41-williams-overwhelm-clock.js'

const text = {
  zh: { scheduled:'已安排星级普攻', evidence:'依据技能表推算，未经实战战报确认' },
  en: { scheduled:'Star-rank basic attack scheduled', evidence:'estimated from skill tables, not confirmed by battle reports' },
  de: { scheduled:'Sternstufen-Standardangriff eingeplant', evidence:'aus Fähigkeitstabellen geschätzt, nicht durch Kampfberichte bestätigt' }
}
export function isV41BasicStarAddition(x) {
  return x?.basis === 'table-projected-basic-star' && x.kind === 'basic-star-addition' &&
    x.evidence === 'skill-table-estimate' && x.reportVerified === false &&
    (x.side === 0 || x.side === 1) && Number.isSafeInteger(x.slot) && x.slot >= 1 && x.slot <= 5 &&
    Number.isSafeInteger(x.heroId) && x.heroId > 0 && Number.isSafeInteger(x.skillId) && x.skillId > 0
}

export function v41BasicStarNotes(applied, lang = 'en', skillName = () => '') {
  const copy = text[lang] ?? text.en
  return (applied ?? []).filter(isV41BasicStarAddition).map(row => {
    const names = heroes[row.heroId]
    const actor = names?.[lang] || names?.name || '#' + row.heroId
    const name = skillName(row.skillId, lang)
    const skill = name && !name.startsWith('#') ? name + ' (#' + row.skillId + ')' : '#' + row.skillId
    return 'AB'[row.side] + ' ' + actor + ': ' + copy.scheduled + ' ' + skill + ' (' + copy.evidence + ').'
  })
}

const williamsBaseIronWillText={
  zh:(percent,secs)=>'技能表估算：存活前排英雄获得 +'+percent+' 防御，持续 '+secs+' 秒；尚未经实战战报确认。',
  en:(percent,secs)=>'Skill-table estimate: living front-row heroes gain +'+percent+' defense for '+secs+' seconds. Not confirmed by battle reports.',
  de:(percent,secs)=>'Schätzung aus den Fähigkeitstabellen: Lebende Helden in der vorderen Reihe erhalten '+secs+' Sekunden lang +'+percent+' Verteidigung. Nicht durch Kampfberichte bestätigt.'
}
export function v41WilliamsBaseIronWillNotes(applied,lang='en',skillName=()=> '') {
  const locale=Object.hasOwn(williamsBaseIronWillText,lang)?lang:'en'
  const percent=new Intl.NumberFormat(locale,{style:'percent',maximumFractionDigits:1})
  const seconds=new Intl.NumberFormat(locale)
  return (applied??[]).filter(row=>isV41WilliamsBaseIronWill(row)&&
    (row.side===0||row.side===1)&&Number.isSafeInteger(row.slot)&&row.slot>=1&&row.slot<=5).map(row=>{
    const names=heroes[row.heroId]
    const actor=names?.[locale]||names?.name||'Williams'
    const title=skillName(row.skillId,locale)
    const detail=williamsBaseIronWillText[locale](percent.format(row.defenseBps/10000),seconds.format(row.windowMs/1000))
    return 'AB'[row.side]+' '+actor+(title&&!title.startsWith('#')?' · '+title:'')+(locale==='zh'?'：':': ')+detail
  })
}


const kimberlyTriggerText = {
  zh: '移除了未证实的专武固定计时，不模拟真实触发。',
  en: 'Removed an unsupported periodic exclusive-weapon cast. The actual trigger is not simulated.',
  de: 'Nicht belegten periodischen Spezialwaffeneinsatz entfernt. Der tatsächliche Auslöser wird nicht simuliert.'
}
export function v41KimberlyTriggerNotes(applied, lang = 'en') {
  const copy = kimberlyTriggerText[lang] ?? kimberlyTriggerText.en
  return (applied ?? []).filter(isV41KimberlyTriggerSuppression).map(row => {
    const names = heroes[row.heroId]
    const actor = names?.[lang] || names?.name || '#' + row.heroId
    return 'AB'[row.side] + ' ' + actor + ': ' + copy
  })
}

// The child has no standalone localized name; use the naming of its parent
// normal and describe the auxiliary effect without inventing a game title.
const williamsOverwhelmText = {
  zh:{label:'震爆弹Ⅱ型：专武附带效果', note:'已移除不产生效果的固定计时。这个附带效果的实际触发尚未模拟。'},
  en:{label:'Stun Bomb II: exclusive-weapon effect', note:'Removed an empty recurring cast. The actual Overwhelm trigger is not simulated.'},
  de:{label:'Schockgranate II: Spezialwaffeneffekt', note:'Ein wirkungsloser periodischer Einsatz wurde entfernt. Der tatsächliche Auslöser wird nicht simuliert.'}
}
const overwhelmCopy = lang => Object.hasOwn(williamsOverwhelmText,lang) ? williamsOverwhelmText[lang] : williamsOverwhelmText.en
export const williamsOverwhelmLabel = lang => overwhelmCopy(lang).label
export function v41WilliamsOverwhelmNotes(applied, lang = 'en') {
  return (applied ?? []).filter(isV41WilliamsOverwhelmSuppression).map(row => {
    const names = heroes[row.heroId]
    const actor = names?.[lang] || names?.name || 'Williams'
    const copy = overwhelmCopy(lang)
    return 'AB'[row.side] + ' ' + actor + ' · ' + copy.label + (lang === 'zh' ? '：' : ': ') + copy.note
  }).concat(williamsLowStarNotes(applied, lang))
}

export function v41LuciusLowStarNotes(applied, lang = 'en') {
  return luciusLowStarNotes(applied, lang)
}

export function v41LuciusKnightsSpiritNotes(applied, lang = 'en') {
  return luciusKnightsSpiritNotes(applied, lang)
}

export function v41MurphyLowStarNotes(applied, lang = 'en') {
  return murphyLowStarNotes(applied, lang)
}

export function v41KimberlyLowStarNotes(applied, lang = 'en') {
  return kimberlyLowStarNotes(applied, lang)
}

export function v41McGregorLowStarNotes(applied, lang = 'en') {
  return mcgregorLowStarNotes(applied, lang)
}

export function v41CarlieInfernoBlazeLowStarNotes(applied, lang = 'en') {
  return carlieInfernoBlazeLowStarNotes(applied, lang)
}

export function v41SwiftBaseLowStarNotes(applied, lang = 'en') {
  return swiftBaseLowStarNotes(applied, lang)
}

export function v41SwiftBaseWeaknessLowStarNotes(applied, lang = 'en') {
  return swiftBaseWeaknessLowStarNotes(applied, lang)
}

export function v41TeslaLowStarNotes(applied, lang = 'en') {
  return teslaLowStarNotes(applied, lang)
}

export function v41TeslaChainLowStarNotes(applied, lang = 'en') {
  return teslaChainLowStarNotes(applied, lang)
}

export function v41FionaLowStarNotes(applied, lang = 'en') {
  return fionaLowStarNotes(applied, lang)
}

export function v41MorrisonLowStarNotes(applied, lang = 'en') {
  return morrisonLowStarNotes(applied, lang)
}

export function v41SchuylerLowStarNotes(applied, lang = 'en') {
  return schuylerLowStarNotes(applied, lang)
}

export function v41StetmannLowStarNotes(applied, lang = 'en') {
  return stetmannLowStarNotes(applied, lang)
}

export function v41SchuylerBlastFrenzyLowStarNotes(applied, lang = 'en') {
  return schuylerBlastFrenzyLowStarNotes(applied, lang)
}

export function v41DvaSteelBarrageLowStarNotes(applied, lang = 'en') {
  return dvaSteelBarrageLowStarNotes(applied, lang)
}

export function v41SarahAirspaceLowStarNotes(applied, lang = 'en') {
  return sarahAirspaceLowStarNotes(applied, lang)
}

export function v41WilliamsBaseIronWillLowStarNotes(applied, lang = 'en') {
  return williamsBaseIronWillLowStarNotes(applied, lang)
}

export function v41FionaDoubleTrajectoryLowStarNotes(applied, lang = 'en') {
  return fionaDoubleTrajectoryLowStarNotes(applied, lang)
}

export function v41WilliamsStunBombLowStarNotes(applied, lang = 'en') {
  return williamsStunBombLowStarNotes(applied, lang)
}

export function v41MurphyBaseNormalLowStarNotes(applied, lang = 'en') {
  return murphyBaseNormalLowStarNotes(applied, lang)
}

export function v41DvaBaseNormalLowStarNotes(applied, lang = 'en') {
  return dvaBaseNormalLowStarNotes(applied, lang)
}

export function v41WilliamsBaseIronWillFrontLowStarNotes(applied, lang = 'en') {
  return williamsBaseIronWillFrontLowStarNotes(applied, lang)
}

export function v41MarshallBaseCommandLowStarNotes(applied, lang = 'en') {
  return marshallBaseCommandLowStarNotes(applied, lang)
}

export function v41MurphyBaseBarrierLowStarNotes(applied, lang = 'en') {
  return murphyBaseBarrierLowStarNotes(applied, lang)
}

export function v41ScarlettSelfTableNotes(applied, lang = 'en') {
  return scarlettSelfTableNotes(applied, lang)
}

export function v41KimberlyBaseBarrageLowStarNotes(applied, lang = 'en') {
  return kimberlyBaseBarrageLowStarNotes(applied, lang)
}

export function v41ScarlettArmorLowStarNotes(applied, lang = 'en') {
  return scarlettArmorLowStarNotes(applied, lang)
}

export function v41MarshallBaseNormalLowStarNotes(applied, lang = 'en') {
  return marshallBaseNormalLowStarNotes(applied, lang)
}

export function v41MarshallBaseRapidStartLowStarNotes(applied, lang = 'en') {
  return marshallBaseRapidStartLowStarNotes(applied, lang)
}

export function v41McGregorUnyieldingLowStarNotes(applied, lang = 'en') {
  return mcgregorUnyieldingLowStarNotes(applied, lang)
}

export function v41AdamCounterDefenseLowStarNotes(applied, lang = 'en') {
  return adamCounterDefenseLowStarNotes(applied, lang)
}

export function simulationScheduleStatus(sides, experiment) {
  const active = experiment?.effective === 'v4.1' ? experiment.applied ?? [] : []
  const additions = active.filter(row => isMarshallLowEstimate(row)||isMurphyBaseEstimate(row) || isV41BasicStarAddition(row) || isV41WilliamsBaseIronWill(row) || isV41ScarlettSelfEstimate(row) || isSwiftLowStarReceipt(row) || isCarlieLowStarReceipt(row) || isCarlieInfernoBlazeLowStarReceipt(row) || isWilliamsLowStarReceipt(row) || isLuciusLowStarReceipt(row) || isLuciusKnightsSpiritReceipt(row) || isMurphyLowStarReceipt(row) || isKimberlyLowStarReceipt(row) || isMcGregorLowStarReceipt(row) || isSwiftBaseLowStarReceipt(row) || isSwiftBaseWeaknessLowStarReceipt(row) || isTeslaLowStarReceipt(row) || isTeslaChainLowStarReceipt(row) || isFionaLowStarReceipt(row) || isMorrisonLowStarReceipt(row) || isSchuylerLowStarReceipt(row) || isStetmannLowStarReceipt(row) || isSchuylerBlastFrenzyLowStarReceipt(row) || isDvaSteelBarrageLowStarReceipt(row) || isSarahAirspaceLowStarReceipt(row) || isWilliamsBaseIronWillLowStarReceipt(row)||isFionaDoubleTrajectoryLowStarReceipt(row)||isWilliamsStunBombLowStarReceipt(row)||isMurphyBaseNormalLowStarReceipt(row)||isWilliamsBaseIronWillFrontLowStarReceipt(row)||isMarshallBaseCommandLowStarReceipt(row)||isMurphyBaseBarrierLowStarReceipt(row)||isV41ScarlettSelfTableReceipt(row)||isV41ScarlettArmorLowStarReceipt(row)||isDvaBaseNormalLowStarReceipt(row)||isKimberlyBaseBarrageLowStarReceipt(row)||isMarshallBaseNormalLowStarReceipt(row)||isMarshallBaseRapidStartLowStarReceipt(row)||isMcGregorUnyieldingLowStarReceipt(row)||isAdamCounterDefenseLowStarReceipt(row))
  const suppressions = active.filter(row => isV41KimberlyTriggerSuppression(row) || isV41WilliamsOverwhelmSuppression(row))
  return sides.map((roster, side) => {
    const regular = Array.isArray(roster) ? roster : roster?.heroes ?? []
    const entries = regular.map((unit, k) => ({ unit, slot: k + 1 }))
    if (roster?.droneUnit) entries.push({ unit: roster.droneUnit, slot: 7 })
    return entries.map(({ unit, slot }) => {
      const loaded = new Set(loadoutOf(unit).map(s => s.id))
      const carried = new Set((unit.skills ?? []).map(s => s.skillId))
      for (const added of additions) {
        if (added.side === side && added.slot === slot && added.heroId === unit.id && carried.has(added.skillId))
          loaded.add(added.skillId)
      }
      for (const skipped of suppressions) {
        if (skipped.side === side && skipped.slot === slot && skipped.heroId === unit.id && carried.has(skipped.skillId))
          loaded.delete(skipped.skillId)
      }
      for(const row of active)if((isMarshallStageReceipt(row)||isSwiftStageVetoReceipt(row)||((isSwiftPursuitReceipt(row)||isCarlieFollowupReceipt(row)||isMurphyDeclaration(row)||isLuciusAidParentReceipt(row))&&!row.parentScheduled))&&
        row.side===side&&row.slot===slot&&row.heroId===unit.id)for(const id of row.children)loaded.delete(id)
      return { unit, slot, scheduled: loaded.size > 0, omitted: [...carried].filter(id => !loaded.has(id)) }
    })
  })
}

// Pinned lw_hero_skill (1.0.328): the innate Super Sensing entries share
// name/description keys 220384/220385 and trigger/action 2/3. Each exact
// group below has ranks 0–5, including the legacy carriers and gold promotions.
const innateSuperSensingGroups = [
  51030, 51330, 51930, 52030, 52130, 52230, 52330, 52430, 52530,
  401130, 401430, 500630, 500730, 500830, 500930,
  501030, 501130, 501230, 501330, 501430, 501530, 501630, 501730, 501830, 501930,
  502030, 502130, 502230, 502330, 502530, 502630, 502730, 502830
]
const innateSuperSensingIds = new Set(innateSuperSensingGroups.flatMap(group =>
  Array.from({ length: 6 }, (_, rank) => group + rank)))

// Only the detailed Simulator list hides this innate passive. Keep actual
// scheduling, diagnostics and the summary of entirely unscheduled units intact.
export function simulationOmissionDetails(schedule) {
  return schedule.map(side => side.flatMap(entry => {
    if (!entry.scheduled) return []
    const omitted = entry.omitted.filter(id => !innateSuperSensingIds.has(id))
    return omitted.length ? [{ ...entry, omitted }] : []
  }))
}
