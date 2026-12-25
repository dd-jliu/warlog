import {sameOpeningSource,contradictsBoundOpening,standaloneOpeningSource} from './gorilla-entry-source.js'
import {openedMurphyBase,isMurphyBaseCarry} from './sim41-murphy-base-barrier.js'
import {isLegacyMarshallCommand,openedMarshallLow,marshalRegularPeer,ordinaryMarshallSource,marshallBrowserGrant} from './sim41-marshall-low-command.js'
import { openedWilliamsLow, ordinaryWilliamsLowSource, isWilliamsLowCarry } from './sim41-williams-low-iron-will.js'
import { isScarlettArmorCarry, openedScarlettArmor } from './sim41-scarlett-armor-amount.js'
import { isSarahSubmaxCarry, openedSarahSubmax } from './sim41-sarah-ally-amount.js'
import { openedWilliamsTop, isWilliamsTopCarry } from './sim41-williams-top-window.js'
// Reuse an already opened report and its local bytes. Never fetch for an
// Alpha provenance rule; missing or invalid bytes leave the old input alone.
import { openedAdamBase,isAdamBaseCarry } from './sim41-adam-base-affinity.js'
import { hasNoncombinedOpening, read } from './read.js'
import { isMcgregorEw30FirstNormalCarry, openedMcgregorEw30FirstNormal } from './sim41-mcgregor-ew30-first-normal.js'
import { murphyBarrierAmountStage } from './sim41-murphy-barrier-window.js'
import { openedMurphyBarrierAmount } from './sim41-opened-report.js'
import { openedMarshallBase, isMarshallBaseCarry } from './sim41-marshall-base-window.js'
import { isLuciusBasePrimaryCarry, openedLuciusBasePrimary } from './sim41-lucius-base-primary-window.js'
import { isV41WilliamsBaseRank } from './sim41-williams-base-iron-will.js'

import { openedScarlettFlameBarrierEvidence, openedScarlettTopSelf } from './sim41-scarlett-opening-evidence.js'
const eligibleScarlettCarry = hero => hero?.id === 50026 && hero.weapon === 0 &&
  hero.skills?.some(s => s?.slot === 2 && Number.isSafeInteger(s.skillId) &&
    s.skillId >= 502610 && s.skillId <= 502614)

// Marshall Full Assault team attack: only the two reviewed weapon and skill
// level pairs. This decides whether the already cached bytes are re-read; the
// simulation boundary still requires the immutable opening receipt, so a
// coherent view edit here can never activate the rule.
const eligibleMarshallTeamAttackCarry = hero => hero?.id === 50008 &&
  (hero.weapon === 20 || hero.weapon === 30) && Array.isArray(hero.skills) &&
  hero.skills.some(s => s?.skillId === 500855 && Number.isSafeInteger(s.skillLv) &&
    ((hero.weapon === 20 && s.skillLv === 36) || (hero.weapon === 30 && s.skillLv === 40)))

export function v41BrowserOpenedReport(player, openedReport, openedBytes) {
  if (!openedReport || openedReport.id !== player?.reportId || !openedBytes) return openedReport
  const williams = player.heroes?.some(h => h?.id === 50007 && h.weapon === 0 && isV41WilliamsBaseRank(h.star))
  let marshall = false
  try {
    // The Williams path never reads the report metadata. Everything else reads
    // it inside the guarded block, so an unreadable field leaves the old input
    // alone instead of throwing.
    if (!williams) {
      const ordinaryV8 = openedReport.type === 8 && openedReport.version === 8
      const scarlett = ordinaryV8 && player.heroes?.some(eligibleScarlettCarry)
      marshall = ordinaryV8 && player.heroes?.length === 5 &&
        player.heroes.filter(eligibleMarshallTeamAttackCarry).length === 1
      if (!scarlett && !marshall) return openedReport
    }
    const candidate = read(openedBytes, { openingWire: true })
    if (candidate.id !== openedReport.id) return openedReport
    // Keep the existing Williams entry point. For Scarlett alone, require
    // full byte-backed proof here as well as at the simulation boundary.
    return williams || (marshall && hasNoncombinedOpening(candidate)) || player.heroes.some((h,i) => eligibleScarlettCarry(h) &&
      openedScarlettFlameBarrierEvidence(candidate, player, i + 1))
      ? candidate : openedReport
  } catch {
    return openedReport
  }
}

// Dedicated receipt: never supply a reparse done for Murphy to the other
// Alpha rules. Reuse an existing opening receipt, and never fetch anything.
export function v41BrowserMurphyAmountReport(player, openedReport, openedBytes) {
  if (!openedReport || openedReport.id !== player?.reportId) return null
  try {
    if (openedMurphyBarrierAmount(player,openedReport)) return openedReport
    if (!openedBytes || openedReport.type !== 8 || openedReport.version !== 8 ||
        player.heroes?.length !== 5 || !player.heroes.some(h=>h?.id===50006&&h.star===26&&
          Array.isArray(h.skills)&&h.skills.some(row=>row?.skillId===500655&&murphyBarrierAmountStage(h.weapon,row.skillLv,row.slot)))) return null
    const candidate=read(openedBytes,{openingWire:true})
    return candidate.id===openedReport.id&&openedMurphyBarrierAmount(player,candidate)?candidate:null
  } catch {
    return null
  }
}

// Use a private, already-opened report channel for this exact rule. Reparsing
// McGregor bytes must not activate any other hero's original-report condition.
export function v41BrowserMcgregorEw30Report(player, openedReport, openedBytes) {
  if (!openedReport || openedReport.id !== player?.reportId) return null
  try {
    if (openedMcgregorEw30FirstNormal(player,openedReport)) return openedReport
    if (!openedBytes || openedReport.type!==8 || openedReport.version!==8 ||
        player.heroes?.length!==5 || !player.heroes.some(isMcgregorEw30FirstNormalCarry)) return null
    const candidate=read(openedBytes,{openingWire:true})
    return candidate.id===openedReport.id&&openedMcgregorEw30FirstNormal(player,candidate)?candidate:null
  } catch {
    return null
  }
}

// Reinspect only bytes already associated with this selected report.
// This receipt must not activate any other hero or Lucius variant rule.
export function v41BrowserLuciusBasePrimaryReport(player, openedReport, openedBytes) {
  if(!openedReport||openedReport.id!==player?.reportId)return null
  try {
    if(openedLuciusBasePrimary(player,openedReport))return openedReport
    if(!openedBytes||openedReport.type!==8||openedReport.version!==8||
       player.heroes?.length!==5||!player.heroes.some(isLuciusBasePrimaryCarry))return null
    const candidate=read(openedBytes,{openingWire:true})
    return candidate.id===openedReport.id&&openedLuciusBasePrimary(player,candidate)?candidate:null
  } catch {
    return null
  }
}

// Private reparse: admitting this marker must not admit another Alpha rule.
export function v41BrowserScarlettTopReport(player,report,bytes) {
  try {
    if (!report || report.id!==player?.reportId || report.type!==8 || report.version!==8 ||
        player.heroes?.length!==5 || !player.heroes.some(h=>h?.id===50026 && h.star===26 && h.weapon===0 &&
          h.skills?.some(s=>s?.skillId===502615 && s.slot===2 && s.skillLv===30))) return null
    if (openedScarlettTopSelf(report,player)) return report
    if (!bytes) return null
    const candidate=read(bytes,{openingWire:true})
    return candidate.id===report.id && openedScarlettTopSelf(candidate,player)?candidate:null
  } catch { return null }
}

// Keep this typed reparse private to the base Marshall estimate.
export function v41BrowserMarshallBaseReport(player,report,bytes) {
  try {
    if (!report || report.id!==player?.reportId || report.type!==8 || report.version!==8 ||
        player.heroes?.length!==5 || !player.heroes.some(isMarshallBaseCarry)) return null
    if (openedMarshallBase(player,report)) return report
    if (!bytes) return null
    const candidate=read(bytes,{openingWire:true})
    return candidate.id===report.id && openedMarshallBase(player,candidate)?candidate:null
  } catch { return null }
}

// Keep this typed reparse private to the five-star Williams base estimate.
export function v41BrowserWilliamsTopReport(player,report,bytes) {
  try {
    if (!report || report.id!==player?.reportId || report.type!==8 || report.version!==8 ||
        player.heroes?.length!==5 || !player.heroes.some(isWilliamsTopCarry)) return null
    if (openedWilliamsTop(player,report)) return report
    if (!bytes) return null
    const candidate=read(bytes,{openingWire:true})
    return candidate.id===report.id && openedWilliamsTop(player,candidate)?candidate:null
  } catch { return null }
}

// Do not share typed evidence with unrelated Alpha rules.
export function v41BrowserAdamBaseReport(player,report,bytes) {
  try {
    if (!report || report.id!==player?.reportId || report.type!==8 || report.version!==8 ||
        player.heroes?.length!==5 || !player.heroes.some(isAdamBaseCarry)) return null
    if (openedAdamBase(player,report)) return report
    if (!bytes) return null
    const candidate=read(bytes,{openingWire:true})
    return candidate.id===report.id && openedAdamBase(player,candidate)?candidate:null
  } catch { return null }
}

// A private re-decode of already-cached bytes only. Do not enrich unrelated rules.
export function v41BrowserScarlettArmorReport(player,report,bytes) {
  try {
    if (!report || report.id!==player?.reportId || report.type!==8 || report.version!==8 ||
        player.heroes?.length!==5 || !player.heroes.some(isScarlettArmorCarry)) return null
    if (openedScarlettArmor(player,report)) return report
    if (!bytes) return null
    const candidate=read(bytes,{openingWire:true})
    return candidate.id===report.id && openedScarlettArmor(player,candidate)?candidate:null
  } catch { return null }
}

// This optional, already-cached opening is private to the submax Sarah amount.
export function v41BrowserSarahAmountReport(player,report,bytes) {
  try {
    if (!report || report.id !== player?.reportId || report.type !== 8 || report.version !== 8 ||
        player.heroes?.length !== 5 || !player.heroes.some(isSarahSubmaxCarry)) return null
    if (openedSarahSubmax(player,report)) return report
    if (!bytes) return null
    const candidate=read(bytes,{openingWire:true})
    return candidate.id === report.id && openedSarahSubmax(player,candidate) ? candidate : null
  } catch { return null }
}

// Keep the low-rank wire receipt private: the existing high-rank paths do
// not gain broader evidence merely because this helper decoded the cache.
// Only an ordinary (type 8) source whose private receipt or cached bytes agree
// with the displayed report and player may qualify; a Duel (mode 24) source,
// a bound Duel player or contradictory bytes must abstain without aliasing.
export function v41BrowserWilliamsLowReport(player,report,bytes) {
  try {
    if (!report || report.id!==player?.reportId || report.type!==8 || report.version!==8 ||
        player.heroes?.length!==5 || !player.heroes.some(isWilliamsLowCarry) ||
        !ordinaryWilliamsLowSource(player,report)) return null
    const candidate=bytes?read(bytes,{openingWire:true}):report
    if (!candidate || candidate.id!==report.id || !sameOpeningSource(player,report,candidate) ||
        !ordinaryWilliamsLowSource(player,candidate)) return null
    return openedWilliamsLow(player,candidate)?candidate:null
  } catch { return null }
}

// Re-decode already cached bytes only. Do not pass enriched originals to
// unrelated rules or accept an edited selected lineup.
// A null input is absent and can use the same report already proved by its peer.
// An explicit incompatible source must not silently become an absent input.
export function marshallLowSourceInput(player,report,bytes,selected=player){
 try {
  if(typeof player?.reportId!=='string'||!player.reportId||selected?.reportId!==player.reportId||
     ![0,1].includes(player.side)||selected.side!==player.side||player.heroes?.length!==5||
     contradictsBoundOpening(selected,8)||contradictsBoundOpening(player,8))return false
  if(!report&&!bytes)return null
  if(report&&(!ordinaryMarshallSource(selected,report)||!ordinaryMarshallSource(player,report)))return false
  if(!report){
    // Known bytes can veto a different-mode peer, but cannot open a missing view.
    const source=read(bytes)
    return ordinaryMarshallSource(selected,source)&&ordinaryMarshallSource(player,source)?null:false
  }
  // A partial carry does not invalidate its opponent's legacy peer. Its own
  // stronger carry proof is always required again before the partial grant.
  const valid=player.heroes.some(isLegacyMarshallCommand)?openedMarshallLow:marshalRegularPeer
  if(!bytes)return valid(player,report)?marshallBrowserGrant(player,selected,report,report):hasNoncombinedOpening(report)?false:null
  const source=read(bytes,{openingWire:true})
  if(!sameOpeningSource(selected,report,source)||!sameOpeningSource(player,report,source)||
     (hasNoncombinedOpening(report)&&!valid(player,report)))return false
  return valid(player,source)?marshallBrowserGrant(player,selected,report,source):false
 }catch{return false}
}
// Both entry points must preserve a hard veto all the way to peer resolution.
export const v41BrowserMarshallLowReport=marshallLowSourceInput

// Dedicated private opening proof; no additional report fetch or unrelated reparse.
export function v41BrowserMurphyBaseReport(player,report,bytes){
 try{
   if(!report||report.id!==player?.reportId||report.type!==8||report.version!==8||
      !player.heroes?.some(isMurphyBaseCarry))return null
   if(openedMurphyBase(player,report))return report
   if(!bytes)return null
   const candidate=read(bytes,{openingWire:true})
   return standaloneOpeningSource(player,report,candidate)&&openedMurphyBase(player,candidate)?candidate:null
 }catch{return null}
}
