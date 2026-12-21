// Reuse an already opened report and its local bytes. Never fetch for an
// Alpha provenance rule; missing or invalid bytes leave the old input alone.
import { read } from './read.js'
import { isV41WilliamsBaseRank } from './sim41-williams-base-iron-will.js'

export function v41BrowserOpenedReport(player, openedReport, openedBytes) {
  if (!openedReport || openedReport.id!==player?.reportId || !openedBytes ||
      !player.heroes?.some(h=>h?.id===50007&&h.weapon===0&&isV41WilliamsBaseRank(h.star))) return openedReport
  try {
    const candidate=read(openedBytes,{openingWire:true})
    return candidate.id===openedReport.id ? candidate : openedReport
  } catch {
    return openedReport
  }
}
