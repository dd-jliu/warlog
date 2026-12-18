// Interpret outcomes and mode-dependent observations only for the verified ordinary PvP format.
export const isOrdinaryReportAnalysis = report => report?.version === 8 && report.type === 8
  && report.sides?.length === 2 && report.sides.every(s => s?.npc === false && s.monster === 0)
