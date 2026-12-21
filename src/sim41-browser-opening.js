// Reuse an already opened report and its local bytes. Never fetch for an
// Alpha provenance rule; missing or invalid bytes leave the old input alone.
import { read } from './read.js'
import { isV41WilliamsBaseRank } from './sim41-williams-base-iron-will.js'

import { openedScarlettFlameBarrierEvidence } from './sim41-scarlett-opening-evidence.js'
const eligibleScarlettCarry = hero => hero?.id === 50026 && hero.weapon === 0 &&
  hero.skills?.some(s => s?.slot === 2 && Number.isSafeInteger(s.skillId) &&
    s.skillId >= 502610 && s.skillId <= 502614)

export function v41BrowserOpenedReport(player, openedReport, openedBytes) {
  if (!openedReport || openedReport.id !== player?.reportId || !openedBytes) return openedReport
  const williams = player.heroes?.some(h => h?.id === 50007 && h.weapon === 0 && isV41WilliamsBaseRank(h.star))
  const scarlett = openedReport.type === 8 && openedReport.version === 8 &&
    player.heroes?.some(eligibleScarlettCarry)
  if (!williams && !scarlett) return openedReport
  try {
    const candidate = read(openedBytes, { openingWire: true })
    if (candidate.id !== openedReport.id) return openedReport
    // Keep the existing Williams entry point. For Scarlett alone, require
    // full byte-backed proof here as well as at the simulation boundary.
    return williams || player.heroes.some((h,i) => eligibleScarlettCarry(h) &&
      openedScarlettFlameBarrierEvidence(candidate, player, i + 1))
      ? candidate : openedReport
  } catch {
    return openedReport
  }
}
