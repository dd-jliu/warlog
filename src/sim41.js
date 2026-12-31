import { admitsFixedEwRule } from './sim41-fixed-ew-admission.js'
import {dvaStormReceipt} from './sim41-dva-storm.js'
import {dvaSteelScopes,dvaSteelReceipt} from './sim41-dva-steel-barrage.js'
import {armLuciusBreakSpeed,luciusBreakSpeedReceipt} from './sim41-lucius-break-speed.js'
import {armMurphyDeclaration} from './sim41-murphy-tactic-declaration.js'
import {applyMurphyBaseTop,isMurphyBaseTopCarry} from './sim41-murphy-base-barrier.js'
import {armLuciusAidParent} from './sim41-lucius-aid-parent.js'
import {linkCarlieFollowup} from './sim41-carlie-followup.js'
import {projectV41CarlieLowStar} from './sim41-carlie-low-star.js'
import {projectV41CarlieInfernoBlazeLowStar} from './sim41-carlie-inferno-blaze-low-star.js'
import {applyMarshallStageVeto} from './sim41-marshall-stage.js'
import {linkSwiftPursuit,applySwiftStageVeto,projectV41SwiftLowStar,finalizeV41SwiftLowStar} from './sim41-swift-pursuit.js'
import { applySarahSubmax } from './sim41-sarah-ally-amount.js'
import { williamsTopScopes, williamsTopReceipt } from './sim41-williams-top-window.js'
import { scarlettArmorScopes, scarlettArmorReceipt } from './sim41-scarlett-armor-amount.js'
import { scarlettTopScopes, scarlettTopReceipt } from './sim41-scarlett-top-self.js'
// Narrow V4.1 local experiment. Stored players never qualify on carries
// alone. Use a fixed synthetic pair or a host-provided opened report, with
// a separate opt-in for the latter's opening-state assumptions.
import { heroSkills } from './dict/heroskills.js'
import { applyV41MarshallTacticClock, noModeledTacticSpeedChanges } from './sim41-marshall-tactic-clock.js'
import { marshallRapidStartSides } from './v41-marshall-rapid-start.js'
import { dvaOpeningScopes,dvaOpeningReceipt } from './sim41-dva-overdrive.js'
import { applyV41DvaFirstNormal } from './sim41-dva-rules.js'
import { contradictsBasicStarOrigin } from './sim41-basic-star-origin.js'
import { applyV41BasicStar } from './sim41-basic-star-rules.js'
import { openedLuciusAirOnlyScopes, luciusAircraftExcludedReceipt } from './sim41-lucius-aircraft-scope.js'
import { applyV41LuciusTeamMarkerWindows } from './sim41-lucius-team-window.js'
import { marshallBaseScopes, marshallBaseReceipt } from './sim41-marshall-base-window.js'
import { luciusBasePrimaryScopes, luciusBasePrimaryWindowReceipt, luciusBaseRecipientReceipt } from './sim41-lucius-base-primary-window.js'
import { applyV41LuciusTeamShieldWindow } from './sim41-lucius-team-shield-window.js'
import { applyV41LuciusAidShieldWindow, lineUp41 } from './sim41-lucius-aid-shield-window.js'
import { applyV41SarahAllyWindow, sarahAllyWindowReceipt } from './sim41-sarah-ally-window.js'
import { applyV41FionaTacticCadence } from './sim41-fiona-tactic-clock.js'
import { applyV41TeslaTacticCadence } from './sim41-tesla-tactic-clock.js'
import { heroesOf } from './sim.js'
import { castIntervalOf } from './castinterval.js'
import { skillOf } from './skillmodel.js'
import { builtinModel4, supportOf, simulate4, simulate4Async } from './sim4.js'
import { pairWithGorillaEntry } from './sim41-gorilla-entry.js'
import { simulate4 as runTrial, simulate4Async as runTrialAsync } from './sim41-core.js'
import { withTechInputReceipt } from './sim41-tech-input-note.js'
import { openedClockCandidates, openedKimberlyTriggerScopes, openedMurphyBarrierScopes, openedMurphyBarrierAmount } from './sim41-opened-report.js'
import { adamBaseScopes, adamBaseReceipt, adamBaseAmountReceipt, adamBaseWindowReceipt } from './sim41-adam-base-affinity.js'
import { murphyTraceWriters } from './sim41-murphy-barrier-trace.js'
import { applyV41MurphyBarrierWindow } from './sim41-murphy-barrier-window.js'
import { applyV41KimberlyTriggerSafety } from './sim41-kimberly-trigger-safety.js'
import { applyV41KimberlyBarrageVolley } from './sim41-kimberly-barrage-volley.js'
import { mcgregorEw30FirstNormalChanges } from './sim41-mcgregor-ew30-first-normal.js'
import { mcgregorV41ClockChanges } from './sim41-mcgregor-clock.js'
import { applyV41McGregorSelfWindow } from './sim41-mcgregor-self-window.js'
import {adamEwMitigationScopes,adamEwMitigationReceipt,rememberAdamEwExperimentResult} from './sim41-adam-ew-mitigation.js'
import { prepareV41ScarlettSelectedShield, scarlettSelfShieldShareReceipt } from './sim41-scarlett-shield-window.js'
import { applyV41AdamTeamDefenseWindow } from './sim41-adam-team-defense-window.js'
import { openedMarshallAttackWindows, marshallAttackWindowReceipt } from './sim41-marshall-attack-window.js'
import { openedMarshallTeamAttackWindows } from './sim41-marshall-team-attack-window.js'
import { applyV41WilliamsOverwhelmSuppression } from './sim41-williams-overwhelm-clock.js'
import { projectV41WilliamsLowStar } from './sim41-williams-low-star.js'
import { projectV41LuciusLowStar } from './sim41-lucius-low-star.js'
import { projectV41LuciusKnightsSpirit } from './sim41-lucius-knights-spirit-ii.js'
import { projectV41MurphyLowStar } from './sim41-murphy-low-star.js'
import { projectV41KimberlyLowStar } from './sim41-kimberly-low-star.js'
import { projectV41McGregorLowStar } from './sim41-mcgregor-low-star.js'
import { projectV41SwiftBaseLowStar } from './sim41-swift-base-low-star.js'
import { projectV41SwiftBaseWeaknessLowStar } from './sim41-swift-base-weakness-low-star.js'
import { projectV41TeslaLowStar } from './sim41-tesla-low-star.js'
import { projectV41TeslaChainLowStar } from './sim41-tesla-chain-low-star.js'
import { projectV41FionaLowStar } from './sim41-fiona-low-star.js'
import { projectV41MorrisonLowStar } from './sim41-morrison-low-star.js'
import { projectV41SchuylerLowStar } from './sim41-schuyler-low-star.js'
import { projectV41StetmannLowStar } from './sim41-stetmann-low-star.js'
import { projectV41SchuylerBlastFrenzyLowStar } from './sim41-schuyler-blast-frenzy-low-star.js'
import { projectV41DvaSteelBarrageLowStar } from './sim41-dva-steel-barrage-low-star.js'
import { projectV41SarahAirspaceLowStar } from './sim41-sarah-airspace-low-star.js'
import { projectV41WilliamsBaseIronWillLowStar } from './sim41-williams-base-iron-will-low-star.js'
import { projectV41FionaDoubleTrajectoryLowStar } from './sim41-fiona-base-double-trajectory-low-star.js'
import { projectV41WilliamsStunBombLowStar } from './sim41-williams-stun-bomb-low-star.js'
import { projectV41MurphyBaseNormalLowStar } from './sim41-murphy-base-normal-low-star.js'
import { projectV41DvaBaseNormalLowStar } from './sim41-dva-base-normal-low-star.js'
import { projectV41WilliamsBaseIronWillFrontLowStar } from './sim41-williams-base-iron-will-front-low-star.js'
import { projectV41MarshallBaseCommandLowStar, marshallBaseCommandLowStarSafe } from './sim41-marshall-base-command-low-star.js'
import { projectV41MurphyBaseBarrierLowStar } from './sim41-murphy-base-barrier-low-star.js'
import { projectV41ScarlettSelfTable } from './sim41-scarlett-self-table.js'
import { projectV41KimberlyBaseBarrageLowStar } from './sim41-kimberly-base-barrage-low-star.js'
import { projectV41ScarlettArmorLowStar } from './sim41-scarlett-armor-low-star.js'
import { projectV41MarshallBaseNormalLowStar } from './sim41-marshall-base-normal-low-star.js'
import { projectV41MarshallBaseRapidStartLowStar, marshallBaseRapidStartLowStarSafe } from './sim41-marshall-base-rapid-start-low-star.js'
import { projectV41McGregorUnyieldingLowStar, mcgregorUnyieldingLowStarSafe } from './sim41-mcgregor-unyielding-low-star.js'
import { projectV41AdamCounterDefenseLowStar, adamCounterDefenseLowStarSafe } from './sim41-adam-counter-defense-low-star.js'

const admitted = new WeakMap()
const demoMembers = new WeakSet()
const settings = Object.freeze({
  dva: Object.freeze({ heroId: 50017, skillId: 501755, stockFirstMs: 675, firstMs: 1650, repeatMs: 1350 }),
  mcgregor: Object.freeze({ heroId: 50013, skillId: 501345, stockFirstMs: 1350, firstMs: 1350, repeatMs: 1350 })
})

function freeze(o) {
  if (o && typeof o === 'object') {
    for (const value of Object.values(o)) freeze(value)
    Object.freeze(o)
  }
  return o
}

const loadout = (ids, level) => ids.map((skillId, k) => ({ skillId, skillLv: level, slot: k + 1 }))
function dvaSides() {
  const carries = [[50017, 501755], [50009, 500945], [50019, 501905], [50013, 501305], [50020, 502005]]
  return [0, 1].map(side => ({
    name: side === 0 ? 'DVA A' : 'DVA B', power: 9200000,
    heroes: carries.map(([id, skillId]) => ({ id, hp: 7000000, soldiers: 500, gear: [],
      skills: loadout([skillId], 30), effects: [{ effectId: 50015, value: 15000 }] }))
  }))
}

function mcgregorSides(side, slot) {
  const ids = [[50017, 50006, 50009, 50022, 50021], [50007, 50015, 50020, 50016, 50014]]
  const controls = [[501755, 500645, 0, 0, 0], [500705, 0, 0, 0, 0]]
  const hp = 50000000
  return ids.map((row, j) => ({
    name: j === 0 ? 'McGregor A' : 'McGregor B', power: 1234567 + j * 1000,
    heroes: row.map((id, k) => {
      const focal = j === side && k + 1 === slot
      const extra = focal ? [501345, 501355, 501360] : controls[j][k] ? [controls[j][k]] : []
      return {
        id: focal ? 50013 : id, hp, gear: [],
        ...(extra.length ? { skills: loadout(extra, 34) } : {}),
        effects: [{ effectId: 50015, value: focal ? 90000 : 2000 }], soldiers: 450
      }
    }),
    gorilla: j === 0 ? { id: 1000000, hp, maxHp: hp, skills: [], effects: [], soldiers: 200 } : null,
    ...(j === 0 ? { droneUnit: { id: 1000, skills: loadout([700105], 34), attack: 5000 } } : {})
  }))
}

/** The pair is an immutable built-in synthetic preset, not a way to attest
 * an imported report. Recreate it in the same realm as the simulator; copying,
 * swapping or mixing the pair cannot arm the experiment. */
export function makeV41DemoPair({ hero = 'dva', side = 0 } = {}) {
  if (!Object.hasOwn(settings, hero) || (side !== 0 && side !== 1)) throw Error('Unsupported V4.1 synthetic preset')
  const slot = hero === 'dva' ? 1 : side === 0 ? 4 : 3
  const pair = freeze(hero === 'dva' ? dvaSides() : mcgregorSides(side, slot))
  admitted.set(pair[0], { pair, hero, side, slot, weaponLevel: hero === 'mcgregor' ? 20 : null })
  for (const roster of pair) demoMembers.add(roster)
  return pair
}

const unchangedClocks = reason => ({ meta: { requested: 'v4.1', effective: 'v4.1', reason, applied: [] } })

function candidateSource(start, hero, weaponLevel) {
  const scope = settings[hero]
  const catalog = heroSkills[scope.heroId]?.skills ?? []
  const normal = catalog.filter(s => s.na === 1 && (s.tt == null || s.tt === 0) &&
    (s.pv == null || s.pv === 0) && Number.isSafeInteger(s.iv) && s.iv > 0)
  const source = normal.filter(s => s.id === scope.skillId)
  if (start?.id !== scope.heroId || !(start.hp > 0) ||
      !Array.isArray(start.effects) || !start.effects.length || !Array.isArray(start.skills) ||
      start.effects.some(e => !Number.isSafeInteger(e?.effectId) || e.effectId <= 0 ||
        e.effectId === 75650 || !Number.isFinite(e.value)) ||
      new Set(start.effects.map(e => e.effectId)).size !== start.effects.length ||
      source.length !== 1 || source[0].cd !== scope.firstMs || source[0].iv !== scope.repeatMs) return null
  const carried = start.skills.filter(s => normal.some(n => n.id === s?.skillId))
  if (carried.length !== 1 || carried[0].skillId !== scope.skillId ||
      !Number.isSafeInteger(carried[0].skillLv) || carried[0].skillLv < 1 ||
      !Number.isSafeInteger(carried[0].slot) || carried[0].slot < 0 ||
      start.skills.filter(s => s?.slot === carried[0].slot).length !== 1) return null
  if (hero === 'mcgregor') {
    const measured = skillOf(scope.skillId), interval = castIntervalOf(scope.skillId)
    if (!Number.isSafeInteger(weaponLevel) || weaponLevel < 1 || weaponLevel >= 30 ||
        start.skills.some(s => !catalog.some(d => d.id === s?.skillId)) ||
        source[0].g !== 501340 || source[0].at !== 1 ||
        measured?.heroes?.length !== 1 || measured.heroes[0] !== scope.heroId ||
        measured.firstCastMs !== scope.firstMs || measured.intervalMs !== scope.stockFirstMs ||
        interval?.ms !== scope.repeatMs || interval.from !== 'table') return null
  }
  return scope
}

function experimentFor(a, b, opts, model = builtinModel4) {
  const pair = [a, b], demo = admitted.get(a)
  const candidates = demo && demo.pair[1] === b ? [demo] :
    opts.allowOpeningSpeedAssumption === true ? openedClockCandidates(pair, opts.openedReports) : []
  const isDemo = demo && demo.pair[1] === b
  const mixedDemo = !isDemo && (demoMembers.has(a) || demoMembers.has(b))
  if (mixedDemo) return unchangedClocks('unverified-opening-provenance')
  const qualified = candidates.flatMap(entry => {
    const { hero, side, slot, weaponLevel } = entry
    const actor=pair[side].heroes[slot-1]
    if(!isDemo&&hero==='dva'&&!admitsFixedEwRule(pair[side],actor,opts,side,501755))return []
    const scope = candidateSource(actor, hero, weaponLevel)
    return scope ? [{ ...entry, scope }] : []
  })
  const lineups = pair.map(lineUp41), applied = []
  // A unit can be prepared (here: the Scarlett self-shield token) without any rule writing a
  // receipt, because the fitted lifetime it guards is already exact. Such a lineup is still the
  // v4.1 one and must not be dropped as "nothing applied".
  let prepared = false
  const useBuffs = typeof model?.buffs === 'number' && Number.isFinite(model.buffs) && model.buffs !== 0
  if (!isDemo) for(const [side, roster] of pair.entries()) {
    const raw = heroesOf(roster)
    const basicProof = Object.hasOwn(opts,'basicStarOriginReports') ? opts.basicStarOriginReports?.[side] : opts.openedReports?.[side]
    const basicView = Object.hasOwn(opts,'basicStarOriginViews') ? opts.basicStarOriginViews?.[side] ?? null : basicProof
    lineups[side] = lineups[side].map((unit,i) => {
      const permitted=admitsFixedEwRule(roster,raw[i],opts,side)
      const trial = permitted ? applyV41DvaFirstNormal(raw[i], unit) : {unit,applied:null}
      if (trial.applied) applied.push({ side, slot:unit.slot, ...trial.applied })
      // Only the detached allowlist can add a missing basic. Keep older Alpha
      // treatments and do not invent a cast when any scope guard fails.
      const proposed = applyV41BasicStar(raw[i], trial.unit)
      const star = proposed.applied && contradictsBasicStarOrigin(raw[i],roster,basicProof,proposed.applied,basicView)
        ? {unit:trial.unit,applied:null} : proposed
      if (star.applied) applied.push({ side, slot:unit.slot, ...star.applied,
        kind:'basic-star-addition', evidence:'skill-table-estimate', reportVerified:false, sourceVersion:'1.0.328' })
      // WL496: retain canonical Lucius team-window admission pending exact rank/source reconciliation.
      const team = useBuffs ? applyV41LuciusTeamMarkerWindows(raw[i], star.unit) : null
      if (team?.applied) applied.push({ side, slot:unit.slot, ...team.applied })
      const afterMarkers = team?.unit ?? star.unit
      const teamShield = model?.shields !== 0 ? applyV41LuciusTeamShieldWindow(raw[i], afterMarkers) : null
      if (teamShield?.applied) applied.push({ side, slot:unit.slot, ...teamShield.applied })
      const afterTeamShield = teamShield?.unit ?? afterMarkers
      const aidShield = model?.shields !== 0 ? applyV41LuciusAidShieldWindow(raw[i], afterTeamShield) : null
      if (aidShield?.applied) applied.push({ side, slot:unit.slot, ...aidShield.applied })
      const fiona = applyV41FionaTacticCadence(raw[i], aidShield?.unit ?? afterTeamShield)
      if (fiona.applied) applied.push({ side, slot:unit.slot, ...fiona.applied })
      const window = useBuffs ? applyV41SarahAllyWindow(raw[i], fiona.unit) : null
      const amountReports = opts.sarahAmountReports ?? opts.openedReports
      // The amount projection needs the ten-second marker, whether the window rule wrote it or
      // the fitted dictionary already carried it.
      const amount = window && (window.applied || window.reason === 'sarah-ally-window-already-exact') &&
        Array.isArray(amountReports) && amountReports.length === 2
        ? applySarahSubmax(roster, amountReports[side], window.unit) : null
      const sarah = amount ? {unit:amount.unit,applied:{...(window.applied ?? sarahAllyWindowReceipt()),amount:amount.amount}} : window
      if (sarah?.applied) applied.push({ side, slot:unit.slot, ...sarah.applied })
      const pursuit = useBuffs && permitted ? applyV41McGregorSelfWindow(raw[i], sarah?.unit ?? fiona.unit) : null
      if (pursuit?.applied) applied.push({ side, slot:unit.slot, ...pursuit.applied })
      const support = pursuit?.unit ?? sarah?.unit ?? fiona.unit
      const scarlett = model?.shields !== 0 ? prepareV41ScarlettSelectedShield(raw[i], support) : null
      if (scarlett && scarlett.unit !== support) prepared = true
      if (scarlett?.applied) applied.push({ side, slot:unit.slot, ...scarlett.applied })
      const adam = useBuffs && permitted ? applyV41AdamTeamDefenseWindow(raw[i], scarlett?.unit ?? support) : null
      if (adam?.applied) applied.push({ side, slot:unit.slot, ...adam.applied })
      const overwhelm = applyV41WilliamsOverwhelmSuppression(raw[i], adam?.unit ?? scarlett?.unit ?? support)
      if (overwhelm.applied) applied.push({ side, slot:unit.slot, ...overwhelm.applied })
      return overwhelm.unit
    })
  }
  if (!isDemo) for(const entry of mcgregorV41ClockChanges(pair,lineups,opts)) {
    const {side,slot,skillId,firstMs}=entry
    const unit=lineups[side][slot-1]
    lineups[side][slot-1]={...unit,skills:unit.skills.map(sk=>sk.id===skillId?{...sk,at:firstMs}:sk)}
    applied.push(entry)
  }
  if (!isDemo) for (const entry of openedKimberlyTriggerScopes(pair, opts.openedReports)) {
    const { side, slot, mode, weaponLevel } = entry
    const result = applyV41KimberlyTriggerSafety(heroesOf(pair[side])[slot - 1], lineups[side][slot - 1], entry)
    if (!result.applied) continue
    lineups[side][slot - 1] = result.unit
    applied.push({ side, slot, mode, weaponLevel, ...result.applied, kind: 'kimberly-inert-trigger-suppression',
      evidence: 'opened-exact-carry' })
  }
  // Kimberly's carried Barrage Strike II (500955) resolves as a 16-entry
  // volley. The fitted ratio, slots, Gorilla weight and clock stay untouched;
  // only a runtime-only volley count is added to the compiled skill.
  if (!isDemo) for (const [side, roster] of pair.entries()) {
    const raw = heroesOf(roster)
    lineups[side] = lineups[side].map((unit, i) => {
      if(!admitsFixedEwRule(roster,raw[i],opts,side,500955))return unit
      const trial = applyV41KimberlyBarrageVolley(raw[i], unit, i)
      if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
      return trial.unit
    })
  }
  if (!isDemo && useBuffs) for (const scope of openedMurphyBarrierScopes(pair, opts.openedReports)) {
    const { side, slot } = scope
    const amountReport = opts.murphyAmountReports?.[side] ?? opts.openedReports?.[side]
    const backedAmount = openedMurphyBarrierAmount(pair[side], amountReport)
    const result = applyV41MurphyBarrierWindow(lineups[side][slot - 1], scope, { backedAmount })
    if (!result.applied) continue
    lineups[side][slot - 1] = result.unit
    applied.push(result.applied)
  }
  for (const { hero, side, slot, weaponLevel, evidence, mode, scope } of qualified) {
    const focus = lineups[side][slot - 1], exact = focus.skills.filter(s => s.id === scope.skillId)
    if (focus.slot !== slot || focus.id !== scope.heroId || exact.length !== 1 ||
        exact[0].at !== scope.stockFirstMs || exact[0].every !== scope.repeatMs) continue
    focus.skills = focus.skills.map(s => s !== exact[0] ? s : ({ ...s, at: scope.firstMs }))
    applied.push({ side, slot, ...scope, ...(evidence ? {
      evidence, mode, ...(hero === 'mcgregor' ? { weaponLevel } : {})
    } : {}) })
  }
  if (!isDemo) {
    const ordinary = marshallRapidStartSides(pair, opts.marshallOpenedReports, lineups)
    const tesla = pair.map(roster => heroesOf(roster).filter(hero => hero?.id === 50016).length === 1)
    if ((ordinary.some(Boolean) || tesla.some(Boolean)) && noModeledTacticSpeedChanges([...lineups, ...pair.map(side => supportOf(side, opts))])) {
      for (const [side, roster] of pair.entries()) {
        if (!ordinary[side]) continue
        const raw = heroesOf(roster)
        lineups[side] = lineups[side].map((unit, i) => {
          const trial = applyV41MarshallTacticClock(raw[i], unit, {
            originalOrdinary: true, stableTacticSpeed: true,
            originalReport: opts.marshallOpenedReports?.[side], originalSide: roster.side
          })
          if (trial.applied) applied.push({ side, slot: unit.slot, ...trial.applied })
          return trial.unit
        })
      }
      for (const [side, roster] of pair.entries()) {
        if (!tesla[side]) continue
        const raw = heroesOf(roster)
        const reportLinked = opts.openedReports?.[side] != null ||
          (!!roster && typeof roster === 'object' && 'reportId' in roster)
        lineups[side] = lineups[side].map((unit, i) => {
          const trial = applyV41TeslaTacticCadence(raw[i], unit, { stableTacticSpeed: true, reportLinked })
          if (trial.applied) applied.push({ side, slot: unit.slot, ...trial.applied })
          return trial.unit
        })
      }
    }
  }
  // Low-star Dual-string Rocket (501900-501903): a V4.1-only table
  // projection. The lower-star normal has no measured skill-model row, so it
  // is compiled here from its declared star tier and the fitted five-star
  // donor. Five-star 501905 and the fitted 501904 row are untouched. No buff
  // is projected, so this is not gated on useBuffs (unlike the five-star link).
  if (!isDemo) for (const [side, roster] of pair.entries()) {
    const raw = heroesOf(roster)
    lineups[side] = lineups[side].map((unit, i) => {
      const trial = projectV41CarlieLowStar(raw[i], unit, i)
      if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
      return trial.unit
    })
  }
  // Low-star Inferno Blaze (501910-501914): a V4.1-only table projection.
  // The carried lower-star tactic has no measured skill-model row, so it is
  // compiled here from its declared star tier and source clock. The five-star
  // 501915 donor and the 501900-501905 normal family are unchanged. No buff or
  // marker is projected, so this is not gated on useBuffs. The base family is
  // replaced from EW10, so this requires weapon 0-9. Every tier declares a
  // same-rank enemy marker (bf/bc) that is disclosed but not simulated; the
  // 501961 follow-up belongs to the EW family only.
  if (!isDemo) for (const [side, roster] of pair.entries()) {
    const raw = heroesOf(roster)
    lineups[side] = lineups[side].map((unit, i) => {
      const trial = projectV41CarlieInfernoBlazeLowStar(raw[i], unit, i)
      if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
      return trial.unit
    })
  }
  // Low-star Stun Bomb II (500740-500744): a V4.1-only table projection.
  // The carried lower-star normal has no measured skill-model row, so it is
  // compiled here from its declared star tier and the fitted five-star donor.
  // Five-star 500745, base 500700-500705 and the other EW families are
  // untouched. No buff is projected, so this is not gated on useBuffs.
  if (!isDemo) for (const [side, roster] of pair.entries()) {
    const raw = heroesOf(roster)
    lineups[side] = lineups[side].map((unit, i) => {
      const trial = projectV41WilliamsLowStar(raw[i], unit, i)
      if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
      return trial.unit
    })
  }
  // Low-star base Double Trajectory (501400-501403) and base Stun Bomb
  // (500700-500704): V4.1-only table projections from the 2026-12-29 fixed
  // description/formula policy. The carried lower-star normal has no measured
  // skill-model row, so it is compiled here from its declared fixed source
  // values using the fitted five-star 501405 / 500705 as donor. The fitted
  // four- and five-star Fiona rows, the fitted 500705, the 501440 and 500740
  // exclusive-weapon families and every other module are untouched. Gated on
  // useBuffs, so buffs-off keeps the stock forecast.
  if (!isDemo && useBuffs) for (const [side, roster] of pair.entries()) {
    const raw = heroesOf(roster)
    lineups[side] = lineups[side].map((unit, i) => {
      const fiona = projectV41FionaDoubleTrajectoryLowStar(raw[i], unit, i)
      if (fiona.receipt) applied.push({ side, slot: unit.slot, ...fiona.receipt })
      const williams = projectV41WilliamsStunBombLowStar(raw[i], fiona.unit, i)
      if (williams.receipt) applied.push({ side, slot: unit.slot, ...williams.receipt })
      return williams.unit
    })
  }
  // Low-star Lightning Triple Strike II (502140-502144): a V4.1-only table
  // projection. The carried lower-star normal has no measured skill-model row,
  // so it is compiled here from its declared star tier and the fitted five-star
  // 502145 donor. Five-star 502145, the base 502100 family and the 502180/502190
  // aid children are untouched. No buff is projected, so this is not gated on useBuffs.
  if (!isDemo) for (const [side, roster] of pair.entries()) {
    const raw = heroesOf(roster)
    lineups[side] = lineups[side].map((unit, i) => {
      const trial = projectV41LuciusLowStar(raw[i], unit, i)
      if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
      return trial.unit
    })
  }
  // Low-star base Knight's Spirit II (502110-502114): a V4.1-only table
  // projection. The carried lower-star tactic has no measured skill-model row,
  // so it is compiled here from its declared star tier and the fitted five-star
  // 502115 donor. Five-star 502115 and the EW families 502150/502160 are
  // untouched. It writes team markers, so it is gated on useBuffs.
  if (!isDemo && useBuffs) for (const [side, roster] of pair.entries()) {
    const raw = heroesOf(roster)
    lineups[side] = lineups[side].map((unit, i) => {
      const trial = projectV41LuciusKnightsSpirit(raw[i], unit, i)
      if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
      return trial.unit
    })
  }
  // Power Armor's tactic branch is a declaration, not a second damage reduction.
  const murphyTactic=Object.hasOwn(opts,'murphyTacticReports')?opts.murphyTacticReports:opts.openedReports
  if(!isDemo&&useBuffs&&Array.isArray(murphyTactic)&&murphyTactic.length===2)for(const [side,p] of pair.entries()){
    const receipt=armMurphyDeclaration(p,murphyTactic[side],lineups[side])
    if(receipt)applied.push({side,...receipt})
  }
  // Low-star Cannon Fire II (500640-500644): a V4.1-only table projection.
  // The carried lower-star normal has no measured skill-model row, so it is
  // compiled here from its declared star tier and the fitted five-star 500645
  // donor. Five-star 500645, base 500600-500605 and the 500660-500663 inert
  // charge children are untouched. No buff, marker or child is projected, so
  // this is not gated on useBuffs.
  if (!isDemo) for (const [side, roster] of pair.entries()) {
    const raw = heroesOf(roster)
    lineups[side] = lineups[side].map((unit, i) => {
      const trial = projectV41MurphyLowStar(raw[i], unit, i)
      if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
      return trial.unit
    })
  }
  // Kimberly base Energy Assault (500900-500905): the carried base normal has
  // no measured skill-model row, so it is compiled from its declared star tier
  // using the fitted EW five-star 500945 as donor. EW 500940 family is
  // untouched. No buff, marker or child is projected.
  if (!isDemo) for (const [side, roster] of pair.entries()) {
    const raw = heroesOf(roster)
    lineups[side] = lineups[side].map((unit, i) => {
      const trial = projectV41KimberlyLowStar(raw[i], unit, i)
      if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
      return trial.unit
    })
  }
  // Low-star Relentless Assault EW1-29 (501340-501344): a V4.1-only table
  // projection. The carried lower-star normal has no measured skill-model row,
  // so it is compiled here from its declared star tier and the fitted five-star
  // 501345 donor. Five-star 501345, base 501300-501305 and the EW30 501370-501375
  // family are untouched, and the exact-501345 opening-clock correction never
  // reaches these rows. No buff or marker is projected, so this is not gated on
  // useBuffs.
  if (!isDemo) for (const [side, roster] of pair.entries()) {
    const raw = heroesOf(roster)
    lineups[side] = lineups[side].map((unit, i) => {
      const trial = projectV41McGregorLowStar(raw[i], unit, i)
      if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
      return trial.unit
    })
  }
  // Low-star base Targeted Strike (501500-501504): a V4.1-only table projection.
  // The carried lower-star normal has no measured skill-model row, so it is
  // compiled here from its declared star tier and the fitted five-star 501505
  // donor. Five-star 501505, the 501540 exclusive-weapon family and every other
  // Swift family are untouched. The base family is replaced from EW1, so this
  // requires weapon 0. No buff, marker or child is projected, so this is not
  // gated on useBuffs.
  if (!isDemo) for (const [side, roster] of pair.entries()) {
    const raw = heroesOf(roster)
    lineups[side] = lineups[side].map((unit, i) => {
      const trial = projectV41SwiftBaseLowStar(raw[i], unit, i)
      if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
      return trial.unit
    })
  }
  // Low-star Weakness Targeting (501510-501514): a V4.1-only table projection.
  // The carried lower-star tactic has no measured skill-model row, so it is
  // compiled here from its declared star tier and source clock. The five-star
  // 501515 donor is unchanged. No buff is projected, so this is not gated on
  // useBuffs. The base family is replaced from EW10, so this requires weapon
  // 0-9. Stars 2-5 declare an ATK buff (bf/bc) that is disclosed but not
  // simulated; WL-384 (501555+501562 post-cast ATK stack) is unchanged.
  if (!isDemo) for (const [side, roster] of pair.entries()) {
    const raw = heroesOf(roster)
    lineups[side] = lineups[side].map((unit, i) => {
      const trial = projectV41SwiftBaseWeaknessLowStar(raw[i], unit, i)
      if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
      return trial.unit
    })
  }
  // Low-star Electric Grid Lockdown (501610-501614): a V4.1-only table
  // projection. The carried lower-star normal has no measured skill-model row,
  // so it is compiled here from its declared star tier and the fitted five-star
  // 501615 donor. Five-star 501615 and the existing tactic cadence estimate are
  // untouched. No buff is projected, so this is not gated on useBuffs.
  if (!isDemo) for (const [side, roster] of pair.entries()) {
    const raw = heroesOf(roster)
    lineups[side] = lineups[side].map((unit, i) => {
      const trial = projectV41TeslaLowStar(raw[i], unit, i)
      if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
      return trial.unit
    })
  }
  // Low-star base Lightning Chain (501600-501604): a V4.1-only table projection.
  // The carried lower-star normal has no measured skill-model row, so it is
  // compiled here from its declared star tier and the fitted five-star 501605
  // donor. Five-star 501605, the 501610 base tactic projection above and the
  // 501640 exclusive-weapon family are untouched. The base normal is replaced
  // from EW1, so this requires weapon 0. No chain, buff, marker or child is
  // projected, so this is not gated on useBuffs.
  if (!isDemo) for (const [side, roster] of pair.entries()) {
    const raw = heroesOf(roster)
    lineups[side] = lineups[side].map((unit, i) => {
      const trial = projectV41TeslaChainLowStar(raw[i], unit, i)
      if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
      return trial.unit
    })
  }
  // Low-star base Atomic Blast (501410-501414): a V4.1-only table projection.
  // The carried lower-star base tactic has no measured damage model, so it is
  // compiled here from its declared star tier and the fitted five-star 501415
  // donor. Five-star 501415, the 501450/501460 weapon tactics and the exact
  // +10% opening-speed recurrence rule are untouched. No buff, marker or child
  // is projected, so this is not gated on useBuffs.
  if (!isDemo) for (const [side, roster] of pair.entries()) {
    const raw = heroesOf(roster)
    lineups[side] = lineups[side].map((unit, i) => {
      const trial = projectV41FionaLowStar(raw[i], unit, i)
      if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
      return trial.unit
    })
  }
  // Morrison base Armor-Piercing Shot (502010-502014): a V4.1-only table
  // projection. The carried base tactic has no measured skill-model row, so it
  // is compiled here from its declared star tier and the fitted five-star
  // 502015 donor. Five-star 502015 is unchanged. The source-declared
  // defense-down marker (bf/bc), the 502099 child and the 502050 weapon
  // replacement are not projected, so this is not gated on useBuffs.
  if (!isDemo) for (const [side, roster] of pair.entries()) {
    const raw = heroesOf(roster)
    lineups[side] = lineups[side].map((unit, i) => {
      const trial = projectV41MorrisonLowStar(raw[i], unit, i)
      if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
      return trial.unit
    })
  }
  // Base Power Barrage (501800-501802, 501804-501805): a V4.1-only table
  // projection. The carried base normal has no measured skill-model row, so it
  // is compiled here from its declared star tier and the fitted three-star
  // 501803 donor. Three-star 501803, the 501840 exclusive-weapon family and the
  // 501810/501820/501830 families are untouched. The base family is distinct
  // from the exclusive-weapon normal, so this requires weapon 0. No buff,
  // marker or child is projected, so this is not gated on useBuffs.
  if (!isDemo) for (const [side, roster] of pair.entries()) {
    const raw = heroesOf(roster)
    lineups[side] = lineups[side].map((unit, i) => {
      const trial = projectV41SchuylerLowStar(raw[i], unit, i)
      if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
      return trial.unit
    })
  }
  // Low-star base Lightning Rush (501010-501014): a V4.1-only table projection.
  // The carried lower-star base tactic has no measured skill-model row, so it
  // is compiled here from its declared star tier and the fitted five-star
  // 501015 donor. Five-star 501015, the 501090 exclusive-weapon replacement and
  // the 501099 triggered attack are untouched. No buff, marker or child is
  // projected, so this is not gated on useBuffs.
  if (!isDemo) for (const [side, roster] of pair.entries()) {
    const raw = heroesOf(roster)
    lineups[side] = lineups[side].map((unit, i) => {
      const trial = projectV41StetmannLowStar(raw[i], unit, i)
      if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
      return trial.unit
    })
  }
  // Base Blast Frenzy (501810-501814): a V4.1-only table projection. The
  // carried lower-star base tactic has no measured skill-model row, so it is
  // compiled here from its declared star tier and the fitted five-star 501815
  // donor. Five-star 501815, the 501850/501860/501861 weapon rows and the
  // catalog-only 501899 child are untouched. The source-declared control marker
  // (bf/bc/bp) is not projected, so this is not gated on useBuffs.
  if (!isDemo) for (const [side, roster] of pair.entries()) {
    const raw = heroesOf(roster)
    lineups[side] = lineups[side].map((unit, i) => {
      const trial = projectV41SchuylerBlastFrenzyLowStar(raw[i], unit, i)
      if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
      return trial.unit
    })
  }
  // Low-star base Steel Barrage (501710-501714): a V4.1-only table projection.
  // The carried lower-star base tactic has no measured skill-model row, so it
  // is compiled here from its declared star tier and the fitted five-star
  // 501715 donor, which rests on a single cast. Five-star 501715, the
  // 501760-501765 exclusive-weapon replacement and the catalog-only 501799
  // trigger are untouched. The base family is replaced from EW10, so this
  // requires weapon 0-9. No buff, marker or child is projected, so this is not
  // gated on useBuffs.
  if (!isDemo) for (const [side, roster] of pair.entries()) {
    const raw = heroesOf(roster)
    lineups[side] = lineups[side].map((unit, i) => {
      const trial = projectV41DvaSteelBarrageLowStar(raw[i], unit, i)
      if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
      return trial.unit
    })
  }
  // Low-star base Airspace Supremacy (502710-502714): a V4.1-only table
  // projection of both source branches. The carried lower-star tactic has no
  // measured skill-model row, so it is compiled here from its declared dp0
  // tier and the star's own lw_buff.para row, using the fitted five-star
  // 502715 as donor. Five-star 502715, its 10-second ally window and the
  // submax amount estimate are untouched. An ally buff is projected, so
  // buffs-off keeps the stock forecast. This is the enemy-branch damage and
  // the ally buff only, not the skill's total damage.
  if (!isDemo && useBuffs) for (const [side, roster] of pair.entries()) {
    const raw = heroesOf(roster)
    lineups[side] = lineups[side].map((unit, i) => {
      const trial = projectV41SarahAirspaceLowStar(raw[i], unit, i)
      if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
      return trial.unit
    })
  }
  // Three- and four-star base Iron Will (500713, 500714): a V4.1-only table
  // projection of a buff-only family. The carried tier has no measured
  // skill-model row, so it is compiled here from its own lw_buff.para row and
  // the fitted five-star 500715 marker template. The zero-, one- and two-star
  // estimates, the fitted 500715 and the exclusive-weapon families are
  // untouched, and an already compiled 500710/500750/500770-group row abstains.
  // A buff is projected, so buffs-off keeps the stock forecast.
  if (!isDemo && useBuffs) for (const [side, roster] of pair.entries()) {
    const raw = heroesOf(roster)
    lineups[side] = lineups[side].map((unit, i) => {
      const trial = projectV41WilliamsBaseIronWillLowStar(raw[i], unit, i)
      if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
      return trial.unit
    })
  }
  // A verified, already-carried Carlie shot may follow only her own resolved tactic.
  const carlieReports=Object.hasOwn(opts,'carlieFollowupReports')?opts.carlieFollowupReports:opts.openedReports
  if(!isDemo&&Array.isArray(carlieReports)&&carlieReports.length===2)for(const [side,p] of pair.entries()){
    const receipt=linkCarlieFollowup(p,carlieReports[side],lineups[side])
    if(receipt)applied.push({side,...receipt})
  }
  // Low-star Weakness Targeting II (501550-501554): a V4.1-only table
  // projection. The carried low-star tactic has no measured skill-model row, so
  // it is compiled here from its declared star tier and source clock. The
  // five-star origin-bound link below is unchanged and never applied to it.
  // Buffs-off keeps the stock forecast, exactly as the five-star link does.
  const swiftLow = []
  if (!isDemo && useBuffs) for (const [side, roster] of pair.entries()) {
    const raw = heroesOf(roster)
    lineups[side] = lineups[side].map((unit, i) => {
      const trial = projectV41SwiftLowStar(raw[i], unit, i)
      if (trial.projected) swiftLow.push({ side, projected: trial.projected })
      return trial.unit
    })
  }
  let swiftAllUnits
  const swiftPeers = useBuffs ?
    ()=>swiftAllUnits??=lineups.map((heroes,j)=>[...heroes,...supportOf(pair[j], opts)]) : null
  for (const row of swiftLow) {
    const unit = lineups[row.side][row.projected.slot - 1]
    const receipt = finalizeV41SwiftLowStar(row.projected, unit, swiftPeers, row.side)
    if (receipt) applied.push({ side: row.side, ...receipt })
  }
  const swiftReports=Object.hasOwn(opts,'swiftPursuitReports')?opts.swiftPursuitReports:opts.openedReports
  if(!isDemo&&Array.isArray(swiftReports)&&swiftReports.length===2)for(const [side,p] of pair.entries()){
    const receipt=linkSwiftPursuit(p,swiftReports[side],lineups[side],swiftPeers,side)
    if(receipt)applied.push({side,...receipt})
  }
  // The unedited roster was used above; removing an impossible carry must
  // never qualify a different component for the positive parent link.
  const vetoReports=Object.hasOwn(opts,'swiftVetoReports')?opts.swiftVetoReports:opts.openedReports
  if(!isDemo&&Array.isArray(vetoReports)&&vetoReports.length===2)for(const [side,p] of pair.entries()){
    const entry=applySwiftStageVeto(p,vetoReports[side],lineups[side])
    if(entry){lineups[side][entry.receipt.slot-1]=entry.unit;applied.push({side,...entry.receipt})}
  }
  const marshallSources=Object.hasOwn(opts,'marshallStageReports')?opts.marshallStageReports:opts.openedReports
  if(!isDemo&&Array.isArray(marshallSources)&&marshallSources.length===2)for(const [side,p] of pair.entries()){
    const entry=applyMarshallStageVeto(p,marshallSources[side],lineups[side])
    if(entry){lineups[side][entry.receipt.slot-1]=entry.unit;applied.push({side,...entry.receipt})}
  }
  const mcgregorReports = opts.mcgregorEw30OpenedReports ?? opts.openedReports
  if (!isDemo && mcgregorReports) for (const entry of mcgregorEw30FirstNormalChanges(pair,mcgregorReports,lineups,pair.map(side => supportOf(side, opts)))) {
    const {side,slot,skillId,firstMs}=entry
    const unit=lineups[side][slot-1]
    lineups[side][slot-1]={...unit,skills:unit.skills.map(sk=>sk.id===skillId?{...sk,at:firstMs}:sk)}
    applied.push(entry)
  }
  const luciusAidProof=Object.hasOwn(opts,'luciusAidParentReports')?opts.luciusAidParentReports:opts.openedReports
  if(!isDemo&&model?.shields!==0&&Array.isArray(luciusAidProof)&&luciusAidProof.length===2)for(const [side,p] of pair.entries()){
    const receipt=armLuciusAidParent(p,luciusAidProof[side],lineups[side])
    if(receipt)applied.push({side,...receipt})
  }
  const breakProof=Object.hasOwn(opts,'luciusBreakSpeedReports')?opts.luciusBreakSpeedReports:opts.openedReports
  if(!isDemo&&model?.shields!==0&&useBuffs&&pair.some(p=>p?.heroes?.some(h=>h?.id===50021&&h.weapon===30)))
    armLuciusBreakSpeed(pair,breakProof,lineups)
  // The five-star base Barrier row 500615 keeps its existing report-gated path;
  // the zero- to four-star rows are projected table-only below.
  const murphyBaseReports=Object.hasOwn(opts,'murphyBaseReports')?opts.murphyBaseReports:opts.openedReports
  if(!isDemo&&useBuffs&&Array.isArray(murphyBaseReports)&&murphyBaseReports.length===2&&
     pair.some(p=>p?.heroes?.some(isMurphyBaseTopCarry))&&noModeledTacticSpeedChanges([...lineups,...pair.map(side => supportOf(side, opts))])){
    for(const [side,p] of pair.entries()){
      if(!murphyBaseReports[side]||lineups[side].length!==5||
         !lineups[side].every((u,k)=>u?.army&&u.slot===k+1&&u.id===p.heroes[k]?.id))continue
      lineups[side]=lineups[side].map(u=>{
        const next=applyMurphyBaseTop(p,murphyBaseReports[side],u,true)
        if(!next)return u
        applied.push({side,...next.applied})
        return next.unit
      })
    }
  }
  // 2026-12-29 fixed-formula ruling: table-only V4.1 projections of the
  // de-gated base low-star support families and of Murphy base Cannon Fire.
  // No opened report, peer, opening proof or tactic-speed proof is read. Each
  // projection abstains when its own family row is already compiled, so the
  // legacy report-gated paths above and the fitted rows are never doubled.
  if (!isDemo && useBuffs) {
    // DVA base Vortex Missile (501700-501704): weapon 0 only, since EW1
    // replaces the base family with 501750.
    for (const [side, roster] of pair.entries()) {
      const raw = heroesOf(roster)
      lineups[side] = lineups[side].map((unit, i) => {
        const trial = projectV41DvaBaseNormalLowStar(raw[i], unit, i)
        if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
        return trial.unit
      })
    }
    // Murphy base Cannon Fire (500600-500604): weapon 0 only, since EW1
    // replaces the base family with 500640.
    for (const [side, roster] of pair.entries()) {
      const raw = heroesOf(roster)
      lineups[side] = lineups[side].map((unit, i) => {
        const trial = projectV41MurphyBaseNormalLowStar(raw[i], unit, i)
        if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
        return trial.unit
      })
    }
    // Marshall base Triad Harmony normal (500800-500804): weapon 0 only, since
    // EW1 replaces the base family with 500840. The donor is the fitted same-hero
    // EW five-star 500845; the base rows carry dt 2 and no dp, the donor row
    // carries dt 1 and a dp pair, and neither donor compact field is copied.
    for (const [side, roster] of pair.entries()) {
      const raw = heroesOf(roster)
      lineups[side] = lineups[side].map((unit, i) => {
        const trial = projectV41MarshallBaseNormalLowStar(raw[i], unit, i)
        if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
        return trial.unit
      })
    }
    // Kimberly base Barrage Strike zero- to four-star (500910-500914): weapon
    // 0-9 only, since EW10 replaces the base tactic with the 500950 family.
    // Each 10000 ms dispatch expands into the tier's configured packet count
    // through the runtime volley convention; arrival timing is not simulated.
    for (const [side, roster] of pair.entries()) {
      const raw = heroesOf(roster)
      lineups[side] = lineups[side].map((unit, i) => {
        const trial = projectV41KimberlyBaseBarrageLowStar(raw[i], unit, i)
        if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
        return trial.unit
      })
    }
    // Williams base Iron Will zero-, one- and two-star (500710-500712).
    for (const [side, roster] of pair.entries()) {
      const raw = heroesOf(roster)
      lineups[side] = lineups[side].map((unit, i) => {
        const trial = projectV41WilliamsBaseIronWillFrontLowStar(raw[i], unit, i)
        if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
        return trial.unit
      })
    }
    // Murphy base Barrier zero- to four-star (500610-500614). An explicit
    // opening 76051 anywhere on the side vetoes the projection.
    for (const [side, roster] of pair.entries()) {
      const raw = heroesOf(roster)
      lineups[side] = lineups[side].map((unit, i) => {
        const trial = projectV41MurphyBaseBarrierLowStar(raw[i], unit, i, { sideHeroes: raw })
        if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
        return trial.unit
      })
    }
    // Scarlett Flame Barrier zero- to four-star self branch (502610-502614).
    for (const [side, roster] of pair.entries()) {
      const raw = heroesOf(roster)
      lineups[side] = lineups[side].map((unit, i) => {
        const trial = projectV41ScarlettSelfTable(raw[i], unit, i)
        if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
        return trial.unit
      })
    }
    // Scarlett Armored Shell zero- to four-star (502620-502624): the ally grant
    // branch only. The self pp[75251] property is a static opening value and is
    // never scheduled, and an already compiled 502620-group row (the fitted top
    // 502625 with its report-gated amount correction) keeps this inert.
    for (const [side, roster] of pair.entries()) {
      const raw = heroesOf(roster)
      lineups[side] = lineups[side].map((unit, i) => {
        const trial = projectV41ScarlettArmorLowStar(raw[i], unit, i)
        if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
        return trial.unit
      })
    }
    // Marshall base Command Strategy zero- to four-star (500810-500814).
    // Code-state safety: abstain when any already compiled skill on either
    // side writes the live 75151 attack marker or the 75750 tactic-speed stat.
    if (marshallBaseCommandLowStarSafe([...lineups, ...pair.map(side => supportOf(side, opts))])) {
      for (const [side, roster] of pair.entries()) {
        const raw = heroesOf(roster)
        lineups[side] = lineups[side].map((unit, i) => {
          const trial = projectV41MarshallBaseCommandLowStar(raw[i], unit, i)
          if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
          return trial.unit
        })
      }
    }
    // Marshall base Rapid Start zero- to four-star (500820-500824): the ally
    // damage-reduction branch only. Group 500820 is base-retained, so no
    // exclusive-weapon family replaces it and the row is admitted at every
    // weapon level. Code-state safety: abstain when more than one actor carries
    // a 500820-group row, or when an already compiled skill writes the live
    // 76050 taken stat and can land on a unit the projected grant can also land
    // on, because the engine merges the buffs ONE UNIT carries into one map
    // keyed by effect id, so two 76050 writers on the same unit do not
    // multiply - the last-iterated one silently wins. A writer that cannot
    // reach the caster's side, or cannot reach any slot the donor weights cover,
    // no longer costs the estimate; an unreadable targeting shape still does.
    // The projection also abstains whenever any 500820-group row (including the
    // fitted top 500825) is already compiled, so the existing report-gated
    // opening recipient correction is never doubled.
    if (marshallBaseRapidStartLowStarSafe(
        pair.map((roster, j) => [...lineups[j], ...supportOf(roster, opts)]),
        pair.flatMap(roster => heroesOf(roster)),
        pair.map(roster => heroesOf(roster)))) {
      for (const [side, roster] of pair.entries()) {
        const raw = heroesOf(roster)
        lineups[side] = lineups[side].map((unit, i) => {
          const trial = projectV41MarshallBaseRapidStartLowStar(raw[i], unit, i)
          if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
          return trial.unit
        })
      }
    }
    // McGregor base Unyielding Heart zero- to four-star (501310-501314): two
    // markers per cast (the 75200 attack-reduction marker with effects and an
    // empty-effects taunt control-state marker) on N enemies drawn from the
    // enemy side with the fitted donor 501315 enemySlots weights, N = 2/2/3/3/4
    // by star. Group 501310 is replaced by 501350 at EW10
    // (GOLD17-EW-CARRY-CENSUS.md:18), so the projection admits weapon 0-9
    // only. Code-state safety: abstain when more than one actor carries a
    // g501310 row, or when an already compiled skill writes 75200 and can
    // land on an enemy the projected grant can also land on, because the
    // engine merges the buffs ONE UNIT carries into one map keyed by effect
    // id, so two 75200 writers on the same unit do not multiply - the
    // last-iterated one silently wins. A writer that cannot reach the enemy
    // side of the caster, or cannot reach any slot the donor weights cover,
    // no longer costs the estimate; an unreadable targeting shape still does.
    // The projection also abstains whenever any g501310 row (including the
    // fitted top 501315 and the EW10+ 501355) is already compiled.
    if (mcgregorUnyieldingLowStarSafe(
        pair.map((roster, j) => [...lineups[j], ...supportOf(roster, opts)]),
        pair.flatMap(roster => heroesOf(roster)),
        pair.map(roster => heroesOf(roster)))) {
      for (const [side, roster] of pair.entries()) {
        const raw = heroesOf(roster)
        lineups[side] = lineups[side].map((unit, i) => {
          const trial = projectV41McGregorUnyieldingLowStar(raw[i], unit, i)
          if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
          return trial.unit
        })
      }
    }
    // Adam base Counter Defense zero- to four-star (502210-502214): two markers
    // per cast at 0-3 stars (the type-8 counter-state marker 50221x and Spike
    // Armor 50222x, both on the caster) and four clauses at 4 stars (the
    // type-8 ally state marker 502234 and Spike Armor 502224 on the front row,
    // capped at 3, then the state marker 502214 and Spike Armor 502224 on the
    // caster). Group 502210 is replaced by 502250 at EW10
    // (GOLD17-EW-CARRY-CENSUS.md:27), so the projection admits weapon 0-9
    // only. Code-state safety: abstain when more than one actor carries a
    // g502210 row, when the side of the caster cannot be read, when another
    // compiled skill writes 76050 and can reach a unit this projection can
    // reach (the engine merges the buffs ONE UNIT carries into one map keyed by
    // effect id, so two 76050 writers on the same unit do not multiply - the
    // last-iterated one silently wins), and at 4 stars when a front-row hero of
    // the caster's side is not a missile unit, because the compiled slot map
    // cannot express the front-row Spike Armor clause's troop condition 2.
    // The counter-state markers are projected into the counterMarkers field,
    // never into buffs, so the stock recipient loop draws no random number for
    // a marker that changes nothing; src/sim41-core.js is their only reader
    // and arms a counter for exactly the units that carry one.
    if (adamCounterDefenseLowStarSafe(
        pair.map((roster, j) => [...lineups[j], ...supportOf(roster, opts)]),
        pair.flatMap(roster => heroesOf(roster)),
        pair.map(roster => heroesOf(roster)))) {
      for (const [side, roster] of pair.entries()) {
        const raw = heroesOf(roster)
        lineups[side] = lineups[side].map((unit, i) => {
          const trial = projectV41AdamCounterDefenseLowStar(raw[i], unit, i)
          if (trial.receipt) applied.push({ side, slot: unit.slot, ...trial.receipt })
          return trial.unit
        })
      }
    }
  }
  if (!applied.length && !prepared) return unchangedClocks(candidates.length ? 'stock-clock-drift' : 'unverified-opening-provenance')
  return { lineups, meta: { requested: 'v4.1', effective: 'v4.1', reason: null, applied } }
}

function trialOptions(opts, lineups, sides, applied) {
  const { adamEwMitigationReports, dvaSteelReports, fixedEwAdmissionReports, gorillaEntryReports, openedReports, marshallLowReports, williamsLowReports, sarahAmountReports, adamBaseReports, marshallOpenedReports, murphyAmountReports, murphyTacticReports, murphyBaseReports, luciusAidParentReports, luciusBreakSpeedReports, mcgregorEw30OpenedReports, luciusBasePrimaryReports, scarlettArmorReports, scarlettTopReports, marshallBaseReports, williamsTopReports,
    allowOpeningSpeedAssumption, allowSavedOpeningAssumption, ...usable } = opts
  const compiled = lineups ?? sides.map(lineUp41)
  const marshallSides = marshallRapidStartSides(sides, marshallOpenedReports, compiled)
  const teamAttackScopes = openedMarshallTeamAttackWindows(sides, marshallOpenedReports, compiled, marshallSides)
  const adamBase=adamBaseScopes(sides,adamBaseReports??openedReports,compiled)
  const adamEw=adamEwMitigationScopes(sides,Object.hasOwn(opts,'adamEwMitigationReports')?adamEwMitigationReports:openedReports,compiled)
  const baseScopes=luciusBasePrimaryScopes(sides,luciusBasePrimaryReports??openedReports,compiled)
  const armor=scarlettArmorScopes(sides,scarlettArmorReports??openedReports,compiled)
  const topScopes=scarlettTopScopes(sides,scarlettTopReports??openedReports,compiled)
  const topWilliams=williamsTopScopes(sides,williamsTopReports??openedReports,compiled)
  const baseMarshall=marshallBaseScopes(sides,marshallBaseReports??openedReports,compiled)
  const steelScopes=sides.some(p=>demoMembers.has(p))?[null,null]:dvaSteelScopes(sides,Object.hasOwn(opts,'dvaSteelReports')?dvaSteelReports:openedReports,compiled)
  return { ...usable, dvaSteelScopes:steelScopes, dvaOpeningScopes:dvaOpeningScopes(sides,Object.hasOwn(opts,'dvaOverdriveReports')?opts.dvaOverdriveReports:openedReports,compiled),scarlettArmorScopes:armor, adamBaseScopes:adamBase, adamEwScopes:adamEw, demoLineups: lineups??(armor.some(Boolean)||adamBase.some(Boolean)||adamEw.some(Boolean)||topScopes.some(Boolean)||baseMarshall.some(Boolean)||topWilliams.some(Boolean)||steelScopes.some(Boolean)?compiled:lineups), scarlettTopScopes:topScopes,
    marshallBaseScopes:baseMarshall, williamsTopScopes:topWilliams,
    // Override caller-supplied internals. No observer unless a verified exact
    // grant is possible and the caller explicitly requests offline trace data.
    murphyWriters: opts.trace === true && opts.offlineMurphyTypedTrace === true
      ? murphyTraceWriters(lineups, applied) : null,
    luciusBasePrimaryScopes:baseScopes, luciusBaseRecipientScopes:baseScopes,
    luciusAirOnlyScopes: openedLuciusAirOnlyScopes(sides, openedReports),
    marshallSides, marshallAttackWindows: openedMarshallAttackWindows(sides, marshallOpenedReports, compiled, marshallSides),
    marshallTeamAttackScopes: teamAttackScopes }
}

// These rows come from actual grants across the completed batch, not from
// candidate eligibility, trial count or the one optional retained trace.
function withMeasuredGrants(result, meta, trial) {
  const counts = result.engineRules?.marshallTeamGrantsBySide
  const primary = result.engineRules?.luciusBasePrimaryGrantsBySide
  const secondary = result.engineRules?.luciusBaseExclusionsBySide
  const armor=result.engineRules?.scarlettArmorGrantsBySide
  const top=result.engineRules?.scarlettTopGrantsBySide
  const topWilliams=result.engineRules?.williamsTopGrantsBySide
  const baseMarshall=result.engineRules?.marshallBaseGrantsBySide
  const adamBase=result.engineRules?.adamBaseExclusionsBySide
  const adamAmounts=result.engineRules?.adamBaseAmountGrantsBySide
  const adamEwAmounts=result.engineRules?.adamEwAmountGrantsBySide
  const adamEwWindows=result.engineRules?.adamEwWindowGrantsBySide
  const dva=result.engineRules?.dvaOpeningCastsBySide
  const storm=result.engineRules?.dvaStormGrantsBySide
  const steel=result.engineRules?.dvaSteelGrantsBySide
  const luciusBreak=result.engineRules?.luciusBreakSpeedBySide
  const scarlettSelfShield=result.engineRules?.scarlettExcludedSelfShieldShares
  const luciusAircraft=result.engineRules?.luciusAircraftExcludedRecipients
  const marshallAttack=result.engineRules?.marshallAttackWindowsShortened
  if (!dva && !storm && !steel && !luciusBreak && !armor && !adamAmounts && !adamEwAmounts && !adamEwWindows && !adamBase && !counts && !primary && !secondary && !top && !baseMarshall && !topWilliams &&
      !scarlettSelfShield && !luciusAircraft && !marshallAttack) return { ...result, engineExperiment: meta }
  const applied = [...meta.applied]
  for(const [side,n] of (dva??[]).entries()){const receipt=dvaOpeningReceipt(trial.dvaOpeningScopes[side],n);if(receipt)applied.push(receipt)}
  for(const [side,n] of (storm??[]).entries()){const receipt=dvaStormReceipt(trial.dvaOpeningScopes[side],n,result.engineRules.dvaStormShortenedBySide[side]);if(receipt)applied.push(receipt)}
  for(const [side,n] of (steel??[]).entries()){const receipt=dvaSteelReceipt(trial.dvaSteelScopes[side],n,result.engineRules.dvaSteelShortenedBySide[side]);if(receipt)applied.push(receipt)}
  for(const [side,c] of (luciusBreak??[]).entries()){const receipt=luciusBreakSpeedReceipt(c,side);if(receipt)applied.push(receipt)}
  for(const [side,n] of (armor??[]).entries()){
    const receipt=scarlettArmorReceipt(trial.scarlettArmorScopes[side],n)
    if(receipt)applied.push(receipt)
  }
  for(const [side,n] of (adamBase??[]).entries()){
    const receipt=adamBaseReceipt(trial.adamBaseScopes[side],n)
    if(receipt)applied.push(receipt)
  }
  for(const [counts,kind] of [[adamEwAmounts,'adam-ew-mitigation-amount'],[adamEwWindows,'adam-ew-mitigation-window']])
    for(const [side,n] of (counts??[]).entries()){const receipt=adamEwMitigationReceipt(trial.adamEwScopes[side],n,kind,result);if(receipt)applied.push(receipt)}
  for(const [side,n] of (adamAmounts??[]).entries()){
    const scope=trial.adamBaseScopes[side]
    // Both rules apply to the very same counted, retained numerical grants.
    const receipt=adamBaseAmountReceipt(scope,n),window=adamBaseWindowReceipt(scope,n)
    if(receipt)applied.push(receipt)
    if(window)applied.push(window)
  }
  for (const [side, grants] of (counts??[]).entries()) {
    const scope = trial.marshallTeamAttackScopes[side]
    if (scope && grants > 0) applied.push({ kind: 'marshall-first-team-attack-window',
      side, slot: scope.casterSlot, heroId: 50008, skillId: 500855, markerId: 500815,
      statId: 75151, nominalMs: 8000, grants })
  }
  for (const [side, grants] of (topWilliams??[]).entries()) {
    const receipt=williamsTopReceipt(trial.williamsTopScopes[side],grants)
    if(receipt)applied.push(receipt)
  }
  for (const [side, grants] of (baseMarshall??[]).entries()) {
    const receipt=marshallBaseReceipt(trial.marshallBaseScopes[side],grants)
    if(receipt)applied.push(receipt)
  }
  for (const [side, grants] of (primary??[]).entries()) {
    const receipt=luciusBasePrimaryWindowReceipt(trial.luciusBasePrimaryScopes[side],grants)
    if(receipt)applied.push(receipt)
  }
  for (const [side,grants] of (top??[]).entries()) {
    const receipt=scarlettTopReceipt(trial.scarlettTopScopes[side],grants)
    if(receipt)applied.push(receipt)
  }
  for (const [side, exclusions] of (secondary??[]).entries()) {
    const receipt=luciusBaseRecipientReceipt(trial.luciusBaseRecipientScopes[side],exclusions)
    if(receipt)applied.push(receipt)
  }
  // Global runtime counters have no side attribution, so these receipts stay
  // side-less and render in the full-width list.
  for (const receipt of [
    scarlettSelfShieldShareReceipt(scarlettSelfShield),
    luciusAircraftExcludedReceipt(luciusAircraft),
    marshallAttackWindowReceipt(marshallAttack),
  ]) if (receipt) applied.push(receipt)
  return rememberAdamEwExperimentResult({ ...result, engineExperiment: { ...meta, reason: null, applied } },result)
}

export function simulate4WithEngine(a, b, model, runs, opts) {
  // The technology input receipt is attached here, outside both engines: neither src/sim4.js nor
  // src/sim41-core.js reads the option. Only a strict opts.techInputNote === true adds the key.
  if (opts?.engineVersion !== 'v4.1') return withTechInputReceipt(simulate4(a, b, model, runs, opts), [a, b], opts)
  const { lineups, meta } = experimentFor(a, b, opts, model)
  // Engine selection is independent of per-actor rule admission. Always
  // call the V4.1 scheduler and overwrite any caller-supplied lineup seam.
  const trial = trialOptions(opts, lineups, [a, b], meta.applied)
  const entry = pairWithGorillaEntry([a,b],opts.gorillaEntryReports,meta)
  return withTechInputReceipt(withMeasuredGrants(runTrial(...entry.pair, model, runs, trial), entry.meta, trial), [a, b], opts)
}

export function simulate4AsyncWithEngine(a, b, model, runs, opts, asyncOpts) {
  // See simulate4WithEngine: the receipt is attached here, outside both engines.
  if (opts?.engineVersion !== 'v4.1') return simulate4Async(a, b, model, runs, opts, asyncOpts).then(value => withTechInputReceipt(value, [a, b], opts))
  const { lineups, meta } = experimentFor(a, b, opts, model)
  const trial = trialOptions(opts, lineups, [a, b], meta.applied)
  const entry = pairWithGorillaEntry([a,b],opts.gorillaEntryReports,meta)
  const result = runTrialAsync(...entry.pair, model, runs, trial, asyncOpts)
  return result.then(value => withTechInputReceipt(value === null ? null : withMeasuredGrants(value, entry.meta, trial), [a, b], opts))
}
