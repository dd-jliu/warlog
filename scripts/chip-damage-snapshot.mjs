// Offline, opt-in fill of the chip damage slots of src/dict/skillmodel.js. Never import the
// dictionary writer (scripts/skillmodel.mjs): this script reads one delivered candidate table and
// rewrites one slot inside the entries that already exist. Everything else in the file, including
// the drone's own kit entries 700105/700106/700107, has to come out byte-for-byte unchanged, and
// `--mode check` is the assertion that it did.
//
//   node scripts/chip-damage-snapshot.mjs --mode check --csv <table.csv> --csv-sha256 <sha> --dict src/dict/skillmodel.js
//   node scripts/chip-damage-snapshot.mjs --mode write --csv <table.csv> --csv-sha256 <sha> --dict src/dict/skillmodel.js
//
// The table is the WL-CHIP-RATIO deliverable: one row per chip skill id the reports show a drone
// casting, measured as damage per point of the drone's own attack. The primary column is
// `med_ratio_over_50099`, the median of that ratio against the bonus-included attack the panel shows
// (effect 50099, the caliber of the 501645 extraction run with `WARLOG_DRONE_FINAL_ATTACK=1`). Two
// columns are deliberately NOT written into the dictionary and are disclosed here and in
// docs/CHIP-DAMAGE-MODEL.md instead:
//   med_ratio_over_50082  the same median against the pre-bonus attack (effect 50082), the caliber
//                         the engine has historically measured a drone hit against;
//   med_amount_per_row    the median amount of a damage-bearing row, not divided by attack at all.
// The generalization step measured all three over the same rows: the 50099 and 50082 columns agree
// and the amount column carries the same spread, so picking 50099 is a pipeline-reuse decision (it
// is the caliber the α17 and gold17 sets are fitted on), not a claim that the other two disagree.
// Nothing here re-derives those columns from raw reports: the table is the only input.
//
// A slot is filled only where the dictionary already carries the chip entry: 133 ids match
// /^7[1-4]4\d\d\d$/, and a measured id that is not among them is reported as outside-dict and left
// alone. Creating an entry is the writer's job, not this script's.
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { isChipSkillId } from '../src/chip-skills.js'

const DRONE_KIT_SKILL = /^7001\d{2}$/
// The empty slot every chip entry ships with. A slot that is not this text means the id was
// measured before, and this script refuses to guess what to do with that.
const EMPTY_SLOT = '{"n":0,"p25":null,"median":null,"p75":null}'
const SLOT_HEAD = '"damageOverAttack":'
// The candidate table's columns, in the order the deliverable was written in. Both modes require
// this header exactly, so a re-cut table cannot silently feed the dictionary.
const COLUMNS = ['key', 'dict_g', 'dict_r', 'dict_s', 'reports', 'obs', 'stars_seen', 'distinct_lv',
  'med_lv', 'med_rows', 'med_slots', 'med_amount_per_row', 'med_ratio_over_50099', 'relIQR_ratio',
  'relIQR_amount', 'rows_with_amount']
// Fixed, not `new Date()`: the file this script writes must be a pure function of its input, so
// `--mode check` stays green the day after the fill as well as on the day of it.
const MEASURED_ON = '2027-01-01'
// One sample is one observed hit; four or fewer cannot separate a skill's own ratio from the spread
// of the corpus. Those ids carry the marker, so a consumer never reads them as a fit.
const EXTRAPOLATED_MAX_OBS = 4
const NUMBER = /^(?:0|[1-9]\d*)(?:\.\d+)?$/

class Invalid extends Error {}
function fail (reason) { throw new Invalid(reason) }

const sha256 = text => createHash('sha256').update(text).digest('hex')

// The candidate table: 16 named columns per row, one row per chip id, and a primary ratio that is a
// positive finite number. `obs` is the sample count that goes into the slot as `n`.
function readTable (path) {
  let text
  try { text = readFileSync(path, 'utf8') } catch { fail('table-unreadable') }
  const lines = text.replace(/\n$/, '').split('\n')
  if (lines[0] !== COLUMNS.join(',')) fail('table-header')
  const rows = []
  for (const line of lines.slice(1)) {
    const f = line.split(',')
    if (f.length !== COLUMNS.length) fail('table-columns')
    const [key, , , , reports, obs, , , , , , amount, ratio, relIQR, , rowsWithAmount] = f
    if (!/^\d{6}$/.test(key) || !isChipSkillId(key)) fail('table-key-not-a-chip')
    if (!NUMBER.test(reports) || !NUMBER.test(obs) || !(Number(obs) > 0)) fail('table-sample-count')
    if (!NUMBER.test(ratio) || !(Number(ratio) > 0)) fail('table-ratio-not-positive')
    if (!NUMBER.test(amount) || (relIQR !== '' && !NUMBER.test(relIQR))) fail('table-caliber-column')
    if (!NUMBER.test(rowsWithAmount)) fail('table-amount-rows')
    rows.push({ key, obs: Number(obs), ratio, relIQR, amount })
  }
  if (!rows.length) fail('table-empty')
  if (new Set(rows.map(r => r.key)).size !== rows.length) fail('table-duplicate-key')
  return { text, rows }
}

// The dictionary is one assignment holding one JSON object, on one line, under a comment header.
// Splitting it by brace depth, and never by regular expression, is what lets the rewrite keep every
// byte it does not intend to change.
function splitDict (text) {
  const lines = text.split('\n')
  const marks = lines.map((l, i) => l.startsWith('export const skillModel = ') ? i : -1).filter(i => i >= 0)
  if (marks.length !== 1) fail('dict-shape')
  const at = marks[0]
  const line = lines[at]
  const open = line.indexOf('{', 'export const skillModel = '.length)
  // Everything above the assignment is comment, the assignment is one line of JSON, and a final
  // newline closes the file: the shape scripts/skillmodel.mjs writes, checked before anything is cut.
  if (open < 0 || !line.endsWith('}') || line.lastIndexOf('}') !== line.length - 1) fail('dict-shape')
  if (!at || lines.slice(0, at).some(l => !l.startsWith('//'))) fail('dict-header')
  if (lines.length !== at + 2 || lines[at + 1] !== '') fail('dict-tail')
  const entries = []
  let depth = 0, quoted = false, escaped = false, start = -1
  for (let i = open; i < line.length; i++) {
    const ch = line[i]
    if (quoted) {
      if (escaped) escaped = false
      else if (ch === '\\') escaped = true
      else if (ch === '"') quoted = false
      continue
    }
    if (ch === '"') { quoted = true; continue }
    if (ch === '{') { depth++; if (depth === 2) start = i; continue }
    if (ch === '}') { depth--; if (depth === 1) entries.push({ from: start, to: i + 1 }); continue }
  }
  if (depth !== 0 || quoted) fail('dict-scan')
  for (const e of entries) {
    e.text = line.slice(e.from, e.to)
    // The entry's key is the quoted id that closes right before its opening brace, the colon between:
    // `,"744045":{"heroes"`. Scanning back from the brace, not for the last quote anywhere, is what
    // keeps an id inside the entry's own body from being read as a key.
    const colon = e.from - 1
    const quote = colon - 1
    const begin = line.lastIndexOf('"', quote - 1)
    if (colon < 1 || line[colon] !== ':' || line[quote] !== '"' || begin < 0) fail('dict-entry')
    e.key = line.slice(begin + 1, quote)
  }
  if (entries.map(e => e.key).join() !== Object.keys(JSON.parse(line.slice(open))).join()) fail('dict-entry-order')
  return { lines, at, line, open, entries, close: line.lastIndexOf('}') }
}

// The `"damageOverAttack":{...}` slot of one entry text, by the same depth walk.
function slotOf (entryText) {
  const at = entryText.indexOf(SLOT_HEAD)
  if (at < 0 || entryText.indexOf(SLOT_HEAD, at + 1) >= 0 || entryText[at + SLOT_HEAD.length] !== '{') fail('dict-slot')
  let depth = 0
  for (let i = at + SLOT_HEAD.length; i < entryText.length; i++) {
    if (entryText[i] === '{') depth++
    else if (entryText[i] === '}') { depth--; if (!depth) return { from: at, to: i + 1 } }
  }
  fail('dict-slot')
}

// Every slot shape this script knows: the empty one, and the one it writes. Blanking them is the
// byte-level proof that nothing outside a damage slot moved, and it is why a re-run is a no-op.
const SLOT_ANY = new RegExp(SLOT_HEAD + '\\{"n":\\d+,"p25":null,"median":(?:null|\\d+(?:\\.\\d+)?),"p75":null(?:,"extrapolated":(?:true|false))?\\}', 'g')
const emptied = t => t.replace(SLOT_ANY, SLOT_HEAD + EMPTY_SLOT)

const slotText = r => SLOT_HEAD + `{"n":${r.obs},"p25":null,"median":${r.ratio},"p75":null,` +
  `"extrapolated":${String(r.obs <= EXTRAPOLATED_MAX_OBS)}}`

// Word wrap, so the block always fits the house width instead of being cut mid-sentence. Every line
// carries the comment marker, which is what makes the wrapped block a valid dictionary header.
function wrap (text, width = 116) {
  const out = []
  let line = ''
  for (const word of text.split(' ')) {
    if (line && ('// ' + line + ' ' + word).length > width) { out.push('// ' + line); line = word }
    else line = line ? line + ' ' + word : word
  }
  if (line) out.push('// ' + line)
  return out
}

// The header block this script owns, rewritten in place so the file always says what its chip slots
// hold, where the numbers came from, and what was deliberately not written. Deterministic: the same
// table and the same dictionary always produce the same bytes.
function provenance (s, csvSha) {
  const text = `CHIP DAMAGE (scripts/chip-damage-snapshot.mjs, measured ${MEASURED_ON}): ${s.chipIds} entries ` +
    `match /^7[1-4]4\\d\\d\\d$/ and ${s.filled + s.already} of them carry a damageOverAttack slot filled from the ` +
    `WL-CHIP-RATIO candidate table, whose sha256 is ${csvSha}. ${s.outside} measured ids are not entries of this ` +
    `dictionary, so they stay unfilled here and reach a fight only through the same-group fallback, and ` +
    `${s.unmeasured} entries carry no measurement at all. ${s.measured} of the filled ids have n>=5 samples, ` +
    `${s.thin} have 2-4 and ${s.single} have exactly one: every id of those last ${s.thin + s.single} carries ` +
    `"extrapolated":true beside its "n", because a ratio out of four hits is not a fit and a consumer has to be ` +
    `able to tell. p25 and p75 stay null on purpose: the table measured the median ratio and its relative IQR, ` +
    `not quartiles, and a band rebuilt from an IQR would read as a fitted one. The median is the 50099 caliber ` +
    `(the drone's bonus-included attack); the 50082 caliber and the undivided hit amount are disclosed in ` +
    `docs/CHIP-DAMAGE-MODEL.md and are not written here. src/chip-damage.js owns the single default of the one ` +
    `switch that lets any consumer read these slots, and it ships off, so the published numbers of both engines ` +
    `stay the numbers of the unfilled table. Kit ids ${s.kit.join(', ')} are the drone's own skills and this ` +
    `fill does not touch them.`
  return wrap(text)
}
const PROVENANCE_START = '// CHIP DAMAGE (scripts/chip-damage-snapshot.mjs'

function fill (dictText, table, csvSha) {
  const dict = splitDict(dictText)
  const chip = dict.entries.filter(e => isChipSkillId(e.key))
  const kit = dict.entries.filter(e => DRONE_KIT_SKILL.test(e.key)).map(e => e.key)
  if (!chip.length || !kit.length) fail('dict-families')
  const byKey = new Map(table.rows.map(r => [r.key, r]))
  const stats = { chipIds: chip.length, kit, filled: 0, outside: 0, unmeasured: 0, measured: 0, thin: 0, single: 0 }
  const rows = []
  let line = dict.line
  stats.already = 0
  // Splice from the last entry to the first so the offsets of the ones before stay valid.
  for (const e of [...chip].sort((x, y) => Number(y.key) - Number(x.key))) {
    const slot = slotOf(e.text)
    const at = e.text.slice(slot.from, slot.to)
    const r = byKey.get(e.key)
    // A slot is either the empty one this fill is meant to receive, or exactly what this fill wrote
    // for that id before. Anything else means the id was measured by a different pipeline, and the
    // script stops rather than decide what to do with it. That is also what makes a second run a
    // no-op: `--mode check` after `--mode write` re-derives the same bytes.
    if (at !== SLOT_HEAD + EMPTY_SLOT && at !== slotText(r)) fail('dict-slot-foreign:' + e.key)
    if (!r) { stats.unmeasured++; continue }
    // The buckets describe the fill, not this run: a second run reports the same header bytes.
    if (r.obs >= 5) stats.measured++; else if (r.obs >= 2) stats.thin++; else stats.single++
    rows.push([e.key, r.obs, r.ratio, r.obs <= EXTRAPOLATED_MAX_OBS])
    if (at === slotText(r)) { stats.already++; continue }
    const from = e.from + slot.from
    line = line.slice(0, from) + slotText(r) + line.slice(e.from + slot.to)
    stats.filled++
  }
  stats.outside = table.rows.filter(r => !chip.some(e => e.key === r.key)).length
  // Nothing outside a damage slot may differ, and the check has to work on the run that fills as well
  // as on the run that re-reads a filled dictionary: blank every slot this script could have written
  // on both sides and require the two lines to be identical, character for character.
  if (emptied(line) !== emptied(dict.line)) fail('undo-proof')
  // The provenance block is the whole header change.
  const header = provenance(stats, csvSha)
  const lines = [...dict.lines]
  const first = lines.findIndex(l => l.startsWith(PROVENANCE_START))
  if (first >= 0) {
    let last = first
    while (last + 1 < lines.length && lines[last + 1].startsWith('// ')) last++
    lines.splice(first, last - first + 1)
  }
  const insertAt = lines.findIndex(l => l.startsWith('export const skillModel = '))
  lines.splice(insertAt, 0, ...header)
  lines[lines.findIndex(l => l.startsWith('export const skillModel = '))] = line
  return { text: lines.join('\n'), stats, rows: rows.sort((a, b) => Number(a[0]) - Number(b[0])) }
}

// The dictionary's own guard against a partial read: parse both sides and require that every entry
// but a filled chip slot is deep-equal, and that no kit entry moved.
function compare (before, after, filled) {
  const json = t => { const l = t.split('\n').find(x => x.startsWith('export const skillModel = ')); return JSON.parse(l.slice(l.indexOf('{'))) }
  const a = json(before)
  const b = json(after)
  const ka = Object.keys(a), kb = Object.keys(b)
  if (ka.length !== kb.length || ka.some((k, i) => k !== kb[i])) fail('json-entry-set-moved')
  for (const k of ka) {
    const changed = JSON.stringify(a[k]) !== JSON.stringify(b[k])
    if (!changed) continue
    if (!isChipSkillId(k) || !filled.has(k)) fail('json-unexpected-change:' + k)
    for (const f of Object.keys(a[k])) {
      if (f === 'damageOverAttack') continue
      if (JSON.stringify(a[k][f]) !== JSON.stringify(b[k][f])) fail('json-field-moved:' + k + '.' + f)
    }
    for (const f of Object.keys(b[k])) if (!Object.hasOwn(a[k], f) && f !== 'extrapolated') fail('json-field-added:' + k + '.' + f)
    const d0 = a[k].damageOverAttack, d1 = b[k].damageOverAttack
    if (JSON.stringify({ ...d0, extrapolated: null }) !== JSON.stringify({ ...d1, extrapolated: null, n: 0, median: null })) fail('json-slot-moved:' + k)
  }
  for (const k of kb) if (DRONE_KIT_SKILL.test(k) && JSON.stringify(a[k]) !== JSON.stringify(b[k])) fail('kit-entry-moved:' + k)
}

if (import.meta.main) {
  try {
    const args = process.argv.slice(2)
    const names = new Map([['--mode', 'mode'], ['--csv', 'csv'], ['--csv-sha256', 'csvSha256'], ['--dict', 'dict']])
    const options = {}
    while (args.length) {
      const name = names.get(args.shift()), value = args.shift()
      if (!name || !value || Object.hasOwn(options, name)) fail('arguments')
      options[name] = value
    }
    if (!['check', 'write'].includes(options.mode) || Object.keys(options).length !== 4) fail('arguments')
    const table = readTable(options.csv)
    const csvSha = sha256(table.text)
    if (csvSha !== options.csvSha256 || !/^[0-9a-f]{64}$/.test(options.csvSha256)) fail('table-sha256')
    const before = readFileSync(options.dict, 'utf8')
    const out = fill(before, table, csvSha)
    compare(before, out.text, new Set(out.rows.map(r => r[0])))
    const buckets = { measured: out.stats.measured, thin: out.stats.thin, single: out.stats.single }
    const summary = { mode: options.mode, dict: options.dict, rows: out.rows.length, stats: out.stats,
      buckets, csvBytes: Buffer.byteLength(table.text), csvLines: table.text.replace(/\n$/, '').split('\n').length,
      dictBytesBefore: Buffer.byteLength(before), dictBytesAfter: Buffer.byteLength(out.text),
      dictShaBefore: sha256(before), dictShaAfter: sha256(out.text) }
    if (options.mode === 'write') {
      if (before === out.text) console.log(JSON.stringify({ ...summary, written: false, note: 'already filled' }))
      else { writeFileSync(options.dict, out.text); console.log(JSON.stringify({ ...summary, written: true })) }
    } else {
      console.log(JSON.stringify({ ...summary, matches: before === out.text }))
      if (before !== out.text) fail('check-drift')
    }
  } catch (e) {
    console.error('Chip fill rejected: ' + (e instanceof Invalid ? e.message : 'input-unavailable'))
    process.exitCode = 1
  }
}

export { fill, readTable, slotText, EMPTY_SLOT, SLOT_HEAD, COLUMNS, MEASURED_ON, Invalid, fail }
