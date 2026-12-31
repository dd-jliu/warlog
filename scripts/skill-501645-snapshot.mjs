// Offline, opt-in measurement on a separately authorized export. Never import the dictionary writer.
import { verifiedCsvText, PreflightRejected } from './fit-snapshot-preflight.mjs'
import { emptyTypedAudit, observeLegacyRatios } from './skill-501645-export-proof.mjs'
import { sideOfIndex } from '../src/analyze.js'
import { dealtModifier, takenModifier } from '../src/buffmodel.js'

const SKILL = 501645
// The drone caliber this measurement divides damage by. The CLI below pins exactly six arguments, so
// an argv flag cannot reach this script; the environment variable is its only switch.
const DRONE_FINAL = process.env.WARLOG_DRONE_FINAL_ATTACK === '1'
// The only admitted historical schema here. Metadata is CSV text, payload version is an int.
const VERSION = 8
class Invalid extends Error {}
function fail (reason) { throw new Invalid(reason) }
function shape (ok) { if (!ok) fail('report-shape') }
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x)
const integral = Number.isSafeInteger
const numeric = x => (typeof x === 'number' || (typeof x === 'string' && /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(x))) && Number.isFinite(Number(x))
const list = x => { shape(Array.isArray(x)); return x }
const optList = x => x == null ? [] : list(x)
const round = x => Number.isFinite(x) ? Number(x.toFixed(4)) : null

// The preflight has already proven header, framing, UTF-8, and exactly four fields in every row.
// Walk only one row at a time; quoted newlines and doubled quotes remain in the payload.
function * rows (text) {
  let i = 0, header = true
  while (i < text.length) {
    const fields = []
    for (let col = 0; col < 4; col++) {
      const start = i
      if (text[i] === '"') {
        i++
        for (;;) {
          i = text.indexOf('"', i)
          if (i < 0) fail('invalid-row')
          if (text[++i] !== '"') break
          i++
        }
        fields.push(text.slice(start + 1, i - 1).replaceAll('""', '"'))
      } else {
        while (i < text.length && !',\r\n'.includes(text[i])) i++
        fields.push(text.slice(start, i))
      }
      if (col < 3) { if (text[i++] !== ',') fail('invalid-row') }
    }
    if (text[i] === '\r') i++
    if (i < text.length && text[i++] !== '\n') fail('invalid-row')
    if (!header) yield [fields[0], fields[1], fields[2]]
    header = false
  }
}

// JSON.parse silently accepts duplicate keys; do not allow an ambiguous identity or measured field.
// Called only for a fully admitted row. JSON.parse has already validated JSON syntax.
function uniqueKeys (text) {
  let i = 0
  function whitespace () { while (i < text.length && ' \r\n\t'.includes(text[i])) i++ }
  function stringEnd () {
    i++
    while (text[i] !== '"') { if (text[i] === '\\') i++; i++ }
    i++
  }
  function walk (depth) {
    if (depth > 100) fail('report-depth')
    whitespace()
    if (text[i] === '{' || text[i] === '[') {
      const obj = text[i++] === '{', end = obj ? '}' : ']', seen = obj ? new Set() : null
      whitespace()
      while (text[i] !== end) {
        if (obj) {
          const start = i; stringEnd()
          const name = JSON.parse(text.slice(start, i))
          if (seen.has(name)) fail('duplicate-key')
          seen.add(name); whitespace(); i++
        }
        walk(depth + 1); whitespace()
        if (text[i] === ',') { i++; whitespace() }
      }
      i++
    } else if (text[i] === '"') stringEnd()
    else { while (i < text.length && !' \r\t\n,}]'.includes(text[i])) i++ }
  }
  walk(0)
}

function validate (report, rowId, csvVersion) {
  shape(object(report))
  // src/read.js provides uuid as a decimal string. Never round a wide identifier via Number.
  if (typeof report.id !== 'string' || report.id !== rowId) fail('report-identity')
  if (csvVersion !== String(VERSION) || report.version !== VERSION) fail('report-version')
  if (report.droppedActions != null && report.droppedActions !== 0) fail('incomplete-actions')
  const indexes = new Set()
  function effect (x) {
    shape(object(x) && integral(x.effectId ?? x.id) &&
      ((x.value ?? x.val) == null || numeric(x.value ?? x.val)))
  }
  for (const u of list(report.units)) {
    shape(object(u) && integral(u.index) && integral(u.unitType) && !indexes.has(u.index))
    indexes.add(u.index); optList(u.effects).forEach(effect)
  }
  for (const a of list(report.actions)) {
    shape(object(a) && (a.time == null || (integral(a.time) && a.time >= 0)))
    if (a.skillId != null) {
      shape(integral(a.skillId) && (integral(a.id) || (typeof a.id === 'string' && /^\d+$/.test(a.id))) &&
        (a.casterIndex == null || integral(a.casterIndex)) && (a.phase == null || integral(a.phase)))
    }
    for (const t of optList(a.targets)) {
      shape(object(t) && integral(t.index) && (t.damage == null || numeric(t.damage)))
      // Schema field crit is int32; known normalized booleans and numeric 0/1 are the
      // supported flag encodings. Do not silently bucket strings or containers as critical.
      if (!(t.crit == null || typeof t.crit === 'boolean' || t.crit === 0 || t.crit === 1)) fail('critical-flag')
      for (const b of optList(t.buffChanges)) {
        shape(object(b) && integral(b.buffId) && (b.buffDuration == null || numeric(b.buffDuration)))
        optList(b.effectChanges).forEach(effect)
      }
    }
  }
}

function collect (s, r, audit) {
  const units = new Map(r.units.map(u => [u.index, u])), apps = new Map(), casts = new Map()
  const observe = audit ? observeLegacyRatios(r, units, audit) : null
  for (const a of r.actions) {
    for (const t of a.targets || []) for (const b of t.buffChanges || []) {
      if (!apps.has(t.index)) apps.set(t.index, [])
      apps.get(t.index).push({ time: a.time ?? 0, until: (a.time ?? 0) + Number(b.buffDuration ?? 0),
        id: b.buffId, effects: new Map((b.effectChanges || []).map(x => [x.effectId ?? x.id, x.value ?? x.val ?? 0])) })
    }
    if (a.skillId == null) continue
    let c = casts.get(a.id)
    if (!c) { c = { caster: a.casterIndex, observedCaster: a.casterIndex, skill: a.skillId, declared: false, first: Infinity, resolve: [] }; casts.set(a.id, c) }
    if (c.skill !== a.skillId || (a.casterIndex != null && c.observedCaster != null && c.observedCaster !== a.casterIndex)) fail('inconsistent-cast')
    c.observedCaster ??= a.casterIndex // validate later phases, never repair the legacy first-action caster
    if (a.time != null) c.first = Math.min(c.first, a.time)
    if (a.phase === 1) c.declared = true
    else if (c.skill === SKILL) c.resolve.push(a)
  }
  function live (idx, time) {
    const newest = new Map(), effects = new Map()
    for (const b of apps.get(idx) || []) {
      if (b.time > time || b.until <= time) continue
      const prior = newest.get(b.id)
      if (!prior || prior.time <= b.time) newest.set(b.id, b)
    }
    for (const b of newest.values()) for (const [k,v] of b.effects) effects.set(k,v)
    return effects
  }
  for (const c of casts.values()) {
    if (c.skill !== SKILL || !c.declared || !units.has(c.caster) || sideOfIndex(c.caster) < 0) continue
    s.casts++
    const u = units.get(c.caster)
    const effect = id => { const x = (u.effects || []).find(x => (x.effectId ?? x.id) === id); return x?.value ?? x?.val ?? 0 }
    const atk = u.unitType === 1 ? effect(50015) : u.unitType === 2
      ? (DRONE_FINAL ? effect(50099) || effect(50082) : effect(50082) || effect(50099)) : 0
    for (const a of c.resolve) for (const t of a.targets || []) {
      if (!(t.damage > 0)) continue
      s.hits++
      const flag = t.crit
      const bucket = flag === true ? 'explicitTrue' : flag === false ? 'explicitFalse' : !Object.hasOwn(t,'crit') ? 'missing' : flag === null ? 'null' : flag ? 'otherTruthy' : 'otherFalsy'
      s.flags[bucket]++
      if (flag) { s.critHits++; continue }
      if (!(atk > 0)) continue
      const when = a.time ?? (c.first === Infinity ? 0 : c.first)
      const ratio = t.damage / atk
      s.dealt += dealtModifier(live(c.caster, when)); s.taken += takenModifier(live(t.index, when))
      if (![ratio, s.dealt, s.taken].every(Number.isFinite)) fail('nonfinite-statistic')
      s.ratios.push(ratio)
      s.ratioFlags[bucket]++
      observe?.(a,t)
    }
  }
}
function emptyFlags () { return { explicitTrue: 0, explicitFalse: 0, missing: 0, null: 0, otherTruthy: 0, otherFalsy: 0 } }

export const measure501645 = options => measure(options, null)
export const audit501645Projection = options => measure(options, emptyTypedAudit())

async function measure (options, audit) {
  const text = await verifiedCsvText(options)
  const s = { casts: 0, hits: 0, critHits: 0, flags: emptyFlags(), ratioFlags: emptyFlags(), ratios: [], dealt: 0, taken: 0 }
  let reports = 0
  for (const [rowId, csvVersion, raw] of rows(text)) {
    let report
    try { report = JSON.parse(raw) } catch { fail('invalid-json') }
    uniqueKeys(raw); validate(report, rowId, csvVersion); collect(s, report, audit); reports++
  }
  if (audit) return audit
  const n = s.ratios.length
  s.ratios.sort((a,b) => a-b)
  const q = p => n ? round(s.ratios[Math.floor(p*n)]) : null
  return { skill: SKILL, reports, casts: s.casts, positiveHits: s.hits, legacyTruthyCritHits: s.critHits,
    critFieldsOnPositiveHits: s.flags, critFieldsOnAcceptedRatios: s.ratioFlags,
    damageOverAttack: { n, p25: q(0.25), median: q(0.5), p75: q(0.75) },
    buffState: { n, dealt: n ? round(s.dealt/n) : null, taken: n ? round(s.taken/n) : null } }
}

if (import.meta.main) {
  try {
    const args = process.argv.slice(2)
    const mode = args.shift()
    if (!['--extract-501645','--audit-501645-projection'].includes(mode) || args.length !== 6) fail('arguments')
    const names = new Map([['--manifest','manifestPath'],['--csv','csvPath'],['--manifest-sha256','manifestSha256']])
    const options = {}
    while (args.length) {
      const name = names.get(args.shift()), value = args.shift()
      if (!name || !value || Object.hasOwn(options,name)) fail('arguments')
      options[name] = value
    }
    console.log(JSON.stringify(await (mode === '--extract-501645' ? measure501645 : audit501645Projection)(options)))
  } catch (e) {
    console.error('Extraction rejected: ' + (e instanceof Invalid || e instanceof PreflightRejected ? e.message : 'input-unavailable'))
    process.exitCode = 1
  }
}
