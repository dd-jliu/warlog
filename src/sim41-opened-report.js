// Read-only joins against ALREADY OPENED parser objects provided by the
// simulator host, not arbitrary stored player claims. No reading or parsing of
// a file, replay action, result, or terminal HP here.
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
