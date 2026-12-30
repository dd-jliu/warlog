// Generate src/dict/skillremoves.js from a corpus of battle reports.
//
//   node scripts/skillremoves.mjs <corpus-path-list.txt> [--out <file>] [--census <file>] [--table <file>]
//
// The list file holds one report path per line. Every report is decoded with src/read.js; a
// report that does not decode is counted and skipped, never guessed at.
//
// What is read: a removal is a phase-7 FightAction whose targets carry a UnitBuffChange with
// remove = true. The key of the table is the wire effectId of that action, not the casting
// skill id: 81 of the corpus's 4,811 removal rows belong to an exclusive-weapon effect row
// rather than to skillId x 10 (see docs/V41-REMOVAL-CENSUS.md).
//
// What is written: only aggregate counts and buff ids. No report id, file name, path, account
// or player name is written into any artifact.
//
// Relations: `self` is the caster itself, `own` is another unit of the caster's side, `enemy` is
// a unit of the other side. The engine's own-side sweep is `own` plus `self`.
//
// --out     the engine's evidence table (default src/dict/skillremoves.js)
// --census  the JSON companion of docs/V41-REMOVAL-CENSUS.md: every casting skill x every removed
//           buff id, with row counts per relation
// --table   the markdown table of that document, regenerated from the same scan
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { read } from '../src/read.js'

// The only buff ids the corpus ever removes. The generator refuses to widen this set: a removal
// row for any other id is counted as `otherIds` and left out, so a table entry can never name an
// id the engine has not been reviewed against.
export const REMOVED_BUFF_IDS = [500640, 500641, 501740, 501741, 501820, 501821, 501921]
const REMOVED = new Set(REMOVED_BUFF_IDS)

const list = x => (Array.isArray(x) ? x : x ? [x] : [])
// Unit index -> side, as the report numbers them: heroes 1-5 and 6-10, then the Gorilla and the
// drone of each side. -1 for an index that belongs to neither side.
const sideOf = idx => (idx >= 1 && idx <= 5 ? 0 : idx >= 6 && idx <= 10 ? 1 : (idx === 11 ? 0 : idx === 12 ? 1 : idx === 13 ? 0 : idx === 14 ? 1 : -1))

export function scanRemovals (files) {
  const byEffect = new Map()
  const bySkill = new Map()
  const totals = { files: files.length, reports: 0, undecodable: 0, rows: 0, rowsOutsidePhase7: 0, rowsWithoutEffectId: 0, rowsWithoutSkillId: 0, otherIds: 0 }
  const bump = (map, key, make) => { let e = map.get(key); if (!e) { e = make(); map.set(key, e) } return e }
  for (const file of files) {
    let report
    try { report = read(new Uint8Array(readFileSync(file))) } catch { totals.undecodable++; continue }
    totals.reports++
    for (const action of list(report.actions)) {
      for (const target of list(action.targets)) {
        for (const change of list(target.buffChanges)) {
          if (!change || change.buffId == null || !change.remove) continue
          totals.rows++
          if (action.phase !== 7) totals.rowsOutsidePhase7++
          if (!REMOVED.has(change.buffId)) { totals.otherIds++; continue }
          const effectId = Number.isSafeInteger(action.effectId) ? action.effectId : null
          if (effectId === null) { totals.rowsWithoutEffectId++; continue }
          if (!Number.isSafeInteger(action.skillId)) totals.rowsWithoutSkillId++
          const self = action.casterIndex === target.index
          const casterSide = sideOf(action.casterIndex), targetSide = sideOf(target.index)
          const relation = self ? 'self' : casterSide !== -1 && casterSide === targetSide ? 'own' : 'enemy'
          const entry = bump(byEffect, effectId, () => ({ enemy: new Set(), own: new Set(), self: new Set(), rows: 0, reports: new Set(), skills: new Set() }))
          entry[relation].add(change.buffId)
          entry.rows++
          entry.reports.add(report.id)
          if (Number.isSafeInteger(action.skillId)) entry.skills.add(action.skillId)
          // The census is keyed by casting skill, so a row is counted under its own skill id.
          const skill = bump(bySkill, action.skillId ?? null, () => ({ rows: 0, reports: new Set(), effectIds: new Set(), byBuff: new Map() }))
          skill.rows++
          skill.reports.add(report.id)
          skill.effectIds.add(effectId)
          const cell = bump(skill.byBuff, change.buffId, () => ({ enemy: 0, own: 0, self: 0, rows: 0 }))
          cell[relation]++
          cell.rows++
        }
      }
    }
  }
  return { byEffect, bySkill, totals }
}

const ids = set => [...set].sort((a, b) => a - b)

export function renderModule ({ byEffect, totals }) {
  const rows = [...byEffect].sort((a, b) => a[0] - b[0]).map(([effectId, e]) =>
    `  ${effectId}: { enemy: [${ids(e.enemy)}], own: [${ids(e.own)}], self: [${ids(e.self)}], rows: ${e.rows}, reports: ${e.reports.size} }`)
  const skills = [...byEffect].sort((a, b) => a[0] - b[0]).map(([effectId, e]) => `  ${effectId}: [${ids(e.skills)}]`)
  return `// GENERATED by scripts/skillremoves.mjs - do not edit by hand.
// Evidence only: which buff ids each wire effect row was seen removing, from ${totals.reports} decoded
// reports (${totals.files} files, ${totals.undecodable} undecodable). This table decides nothing;
// src/sim41-removal-declarations.js is the hand-written gate that says what is switched on.
// Keyed by the wire effectId of the phase-7 removal action. \`self\` is the caster, \`own\` is
// another unit of the caster's side, \`enemy\` is a unit of the other side. \`rows\` counts removal
// rows, \`reports\` counts distinct reports. No report id, path or name is recorded here.
export const REMOVED_BUFF_IDS = [${REMOVED_BUFF_IDS}]

export const skillRemoves = {
${rows.join(',\n')}
}

// Which casting skill ids contributed the rows of each effect row. An exclusive-weapon effect
// row is shared by two skills (5007050 is both 500705 x 10 and the weapon row of 500745).
export const skillRemovesEffectIdSkills = {
${skills.join(',\n')}
}

export const skillRemovesTotals = ${JSON.stringify(totals)}
`
}

// The 87-skill x 7-buff census, as data. Counts are removal rows per relation.
export function renderCensus ({ bySkill, totals }) {
  const skills = [...bySkill].sort((a, b) => (a[0] ?? 0) - (b[0] ?? 0)).map(([skillId, s]) => ({
    skillId,
    effectIds: ids(s.effectIds),
    rows: s.rows,
    reports: s.reports.size,
    byBuff: Object.fromEntries(REMOVED_BUFF_IDS.map(id => {
      const cell = s.byBuff.get(id) ?? { enemy: 0, own: 0, self: 0, rows: 0 }
      return [id, cell]
    }))
  }))
  return {
    note: 'GENERATED by scripts/skillremoves.mjs. Aggregate counts only: removal rows per casting skill, ' +
      'removed buff id and relation (self = the caster, own = another unit of the caster\'s side, enemy = the other side). ' +
      'No report id, path, account or player name is recorded. Companion of docs/V41-REMOVAL-CENSUS.md.',
    removedBuffIds: REMOVED_BUFF_IDS,
    totals,
    skills
  }
}

// The same census as a markdown table: one row per skill, one column per removed buff id, each
// cell "rows (enemy/own/self)".
export function renderTable (census) {
  const cell = c => (c.rows ? `${c.rows} (${c.enemy}/${c.own}/${c.self})` : '–')
  const lines = [
    '| skill | wire effectId(s) | rows | reports | ' + census.removedBuffIds.join(' | ') + ' |',
    '|---|---|---|---|' + census.removedBuffIds.map(() => '---').join('|') + '|'
  ]
  for (const s of census.skills) {
    lines.push(`| ${s.skillId ?? '(none)'} | ${s.effectIds.join(', ')} | ${s.rows} | ${s.reports} | ` +
      census.removedBuffIds.map(id => cell(s.byBuff[id])).join(' | ') + ' |')
  }
  return lines.join('\n') + '\n'
}

function main () {
  const args = process.argv.slice(2)
  const listPath = args[0]
  if (!listPath || listPath.startsWith('--')) { console.error('usage: node scripts/skillremoves.mjs <corpus-path-list.txt> [--out <file>] [--census <file>] [--table <file>]'); process.exit(1) }
  const flag = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null }
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const out = resolve(flag('--out') ?? resolve(root, 'src/dict/skillremoves.js'))
  const censusPath = flag('--census'), tablePath = flag('--table')
  const files = readFileSync(listPath, 'utf8').split('\n').map(s => s.trim()).filter(Boolean)
  const scan = scanRemovals(files)
  writeFileSync(out, renderModule(scan))
  const t = scan.totals
  console.log(`files ${t.files}, decoded ${t.reports}, undecodable ${t.undecodable}`)
  console.log(`removal rows ${t.rows}, effect ids ${scan.byEffect.size}, skills ${scan.bySkill.size}, outside phase 7 ${t.rowsOutsidePhase7}, without effectId ${t.rowsWithoutEffectId}, without skillId ${t.rowsWithoutSkillId}, ids outside the seven ${t.otherIds}`)
  console.log(`wrote ${out}`)
  if (censusPath || tablePath) {
    const census = renderCensus(scan)
    if (censusPath) { writeFileSync(resolve(censusPath), JSON.stringify(census, null, 1) + '\n'); console.log(`wrote ${resolve(censusPath)}`) }
    if (tablePath) { writeFileSync(resolve(tablePath), renderTable(census)); console.log(`wrote ${resolve(tablePath)}`) }
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
