// Rebuilds src/dict/skillmodel.js, the skill table v4 simulates from, out of an export of the
// sample pool:
//   node scripts/skillmodel.mjs path/to/reports.csv
// The export is the CSV the reports table gives (id,version,payload,created_at). Every report is
// already in the shape src/read.js produces, so the table only describes what the action log shows.
//
// ── Time convention (opening vs unknown) ─────────────────────────────────────
// `time` is absent on the rows that open a fight. A row without a time belongs to the OPENING
// block when no row carrying a time precedes it in the report, and the opening block is t = 0.
// A row without a time that follows a timed row is UNKNOWN: its apply time is null, never 0,
// and nothing is measured from it - no lifetime, no gap, no first cast, no buff state.
// ── buffDuration is an absolute expiry timestamp ─────────────────────────────
// The report writes `buffDuration` as the moment the buff expires (applyTime + lifetime), so a
// lifetime is `buffDuration - applyTime`. A `remove` row repeats the raw of the application it
// removes: it is a receipt, never a new application, and contributes no lifetime sample.
// ── Counter casts and phase-11 registrations ─────────────────────────────────
// A cast that resolves with a phase-2 target carrying `attackBack` is a COUNTER (the rule of
// scripts/warlog-events.mjs; phase 11 is neither necessary nor sufficient for it). A counter is
// not an ordinary cast, so it stays out of casts, casters, castsWithDamage, intervalMs,
// firstCastMs, burst, zeroGapShare and damageOverAttack and is counted per skill instead. Hits,
// crits, buffs, shields, the target rule and the buff state are not cast statistics and are
// measured over every cast, counter or not.
// A phase-11 row is an opening REGISTRATION: it is never a cast and never joins one, whatever
// action id it carries.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync } from 'node:fs'
import { sideOfIndex } from '../src/analyze.js'
import { targetRules, pickTarget } from '../src/targetrules.js'
import { dealtModifier, takenModifier } from '../src/buffmodel.js'

// RFC 4180: a quoted field may hold commas, quotes and newlines.
export function parseCsv(text) {
  const rows = []
  let row = [], field = '', i = 0, quoted = false
  while (i < text.length) {
    const c = text[i]
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i += 2; continue }
        quoted = false; i++; continue
      }
      field += c; i++; continue
    }
    if (c === '"') { quoted = true; i++; continue }
    if (c === ',') { row.push(field); field = ''; i++; continue }
    if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; i++; continue }
    if (c === '\r') { i++; continue }
    field += c; i++
  }
  if (field.length || row.length) { row.push(field); rows.push(row) }
  return rows
}

// The attack a hit is measured against: effect 50015, the unit's final attack in the report.
const ATTACK = 50015
// A drone carries no 50015. The report gives its attack twice: 50082 is the value before the last
// round of panel bonuses and 50099 is the value after them (the side's own 50007), so a hit it
// lands is measured against one of the two. The engine reads 50082 unless `droneFinalAttack` is on;
// these scripts follow that switch so a fit can be re-measured either way. The Gorilla carries
// neither and stays unmeasured.
const DRONE_ATTACK_BASE = 50082
const DRONE_ATTACK_FINAL = 50099
const DRONE_FINAL = process.env.WARLOG_DRONE_FINAL_ATTACK === '1' || process.argv.includes('--drone-final-attack')
const hitAttackOf = unit => (unit?.unitType === 2
  ? (DRONE_FINAL ? effectOf(unit, DRONE_ATTACK_FINAL) || effectOf(unit, DRONE_ATTACK_BASE)
    : effectOf(unit, DRONE_ATTACK_BASE) || effectOf(unit, DRONE_ATTACK_FINAL))
  : unit?.unitType === 1 ? effectOf(unit, ATTACK) : 0)

const quantile = (list, p) => {
  if (!list.length) return null
  const sorted = [...list].sort((x, y) => x - y)
  return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))]
}
const round = (value, digits) => (Number.isFinite(value) ? Number(value.toFixed(digits)) : null)
const bump = (map, key) => map.set(key, (map.get(key) || 0) + 1)
const histogram = map => Object.fromEntries([...map].sort((a, b) => String(a[0]).localeCompare(String(b[0]))))

const effectOf = (unit, id) => {
  const e = (unit.effects || []).find(x => (x.effectId ?? x.id) === id)
  return e ? (e.value ?? e.val ?? 0) : 0
}
const roleOf = unit => (unit?.unitType === 2 ? 'drone' : unit?.unitType === 4 ? 'gorilla' : unit?.unitType === 1 ? 'hero' : 'other')

// Where a declared target sits: null when it is on the caster's own side, otherwise the enemy
// formation slot 1-5 or the role of the unit that is not a hero.
const enemySlot = (casterSide, index, unit) => {
  const side = sideOfIndex(index)
  if (side < 0) return 'summon'
  if (side === casterSide) return null
  const role = roleOf(unit)
  if (role !== 'hero') return role
  return casterSide === 0 ? index - 5 : index
}

// The formation slot of a unit on its own side: side 0 sits in indices 1-5, side 1 in 6-10.
const ownSlot = index => (sideOfIndex(index) === 0 ? index : index - 5)

// The time every action row applies at, keyed by the row itself.
//   number  the row's own time, or 0 for a row of the opening block (no timed row before it)
//   null    UNKNOWN: a row without a time that follows a timed row. Never 0, never backfilled.
export function applyTimesOf(actions) {
  const out = new Map()
  let seenTimed = false
  for (const a of actions || []) {
    if (a.time != null) { seenTimed = true; out.set(a, a.time) }
    else out.set(a, seenTimed ? null : 0)
  }
  return out
}

// The moment a buff row expires: buffDuration IS that moment. A row that carries no buffDuration
// expires where it was applied, which is what an unmeasured buff can be told.
export const buffExpiry = (applyTime, buffDuration) =>
  (buffDuration != null ? Number(buffDuration) : applyTime)

// The lifetime a buff row evidences: expiry minus the moment it was applied.
// null when the row carries no expiry or its apply time is unknown; a removal row evidences
// nothing, because it repeats the raw of the application it removes.
export const buffLifetime = (applyTime, buffDuration, remove) =>
  (remove || buffDuration == null || applyTime == null ? null : Number(buffDuration) - applyTime)

// A unit dies when the damage that no shield absorbed reaches its hit points. The log carries
// no death time, so the generator derives one to know which enemies were alive at a cast.
function deathTimes(report) {
  const units = new Map((report.units || []).map(u => [u.index, u]))
  const taken = new Map(), dead = new Map(), hits = []
  for (const a of report.actions || []) for (const t of a.targets || []) {
    if (!(t.damage > 0)) continue
    hits.push({ time: a.time ?? 0, index: t.index, amount: Math.max(0, t.damage - (t.shieldChange || 0)) })
  }
  hits.sort((x, y) => x.time - y.time)
  for (const h of hits) {
    if (dead.has(h.index)) continue
    const u = units.get(h.index)
    if (!u || !(u.maxHp > 0)) continue
    const now = (taken.get(h.index) || 0) + h.amount
    taken.set(h.index, now)
    if (now >= u.maxHp) dead.set(h.index, h.time)
  }
  return dead
}

// The buffs a unit carries at a moment: the newest application of each buff, while it lasts.
function liveBuffs(applications, index, time) {
  const newest = new Map()
  for (const app of applications.get(index) || []) {
    if (app.t > time || app.until <= time) continue
    const prev = newest.get(app.buffId)
    if (!prev || prev.t <= app.t) newest.set(app.buffId, app)
  }
  const out = new Map()
  for (const app of newest.values()) for (const [id, value] of app.effects) out.set(id, value)
  return out
}

// The rule that fits a skill best, with the share of its casts it explains.
const bestRule = rule => {
  const [name, ok] = Object.entries(rule.ok).sort((a, b) => b[1] - a[1])[0]
  return { name, accuracy: round(ok / rule.n, 3), n: rule.n }
}

// How long a buff lasts, out of the lifetimes its rows evidence. durationMs is the median; a row
// whose lifetimes are not one constant (a level- or version-dependent family) also carries
// durationMsValues, the distinct lifetimes with the number of rows that evidenced each.
function durationOf(durations) {
  const median = round(quantile(durations, 0.5), 0)
  const values = new Map()
  for (const d of durations) bump(values, d)
  if (values.size <= 1) return { durationMs: median }
  return {
    durationMs: median,
    durationMsValues: Object.fromEntries([...values].sort((a, b) => a[0] - b[0]).map(([ms, n]) => [ms, n]))
  }
}

// Fits every report into the skill table. Returns the table plus what the fit had to leave out.
export function fitReports(reports) {
  const skills = new Map()
  const get = id => {
    let s = skills.get(id)
    if (!s) {
      skills.set(id, s = {
        heroes: new Set(), casters: new Set(), casts: 0, castsWithDamage: 0, hits: 0, critHits: 0,
        gaps: [], zeroGaps: 0, moments: new Map(), enemyTargets: new Map(), allyTargets: new Map(), enemySlots: new Map(),
        ratios: [], buffs: new Map(), last: new Map(), state: { n: 0, dealt: 0, taken: 0 }, counterCasts: 0,
        shield: { casts: 0, totals: [], perAttack: [], durations: [], slots: new Map() },
        rule: { n: 0, ok: Object.fromEntries(Object.keys(targetRules).map(name => [name, 0])) }
      })
    }
    return s
  }

  let skipped = 0
  const left = { castsWithoutTime: 0, buffRowsWithoutApplyTime: 0, removeRows: 0, hitsWithoutTime: 0, registrationRows: 0, counterCasts: 0 }
  for (const report of reports) {
    const units = new Map((report.units || []).map(u => [u.index, u]))
    const dead = deathTimes(report)
    const applyTime = applyTimesOf(report.actions)
    // Every buff the log applies, per unit, so a hit can be told what was live when it landed.
    // A removal row is a receipt of an earlier application and never becomes an application
    // here; a row whose apply time is unknown is left out rather than placed at 0.
    const applications = new Map()
    for (const a of report.actions || []) for (const t of a.targets || []) for (const b of t.buffChanges || []) {
      if (b.remove) continue
      const at = applyTime.get(a)
      if (at == null) { left.buffRowsWithoutApplyTime++; continue }
      const effects = new Map()
      for (const ch of b.effectChanges || []) effects.set(ch.effectId ?? ch.id, ch.value ?? ch.val ?? 0)
      if (!applications.has(t.index)) applications.set(t.index, [])
      applications.get(t.index).push({ t: at, buffId: b.buffId, until: buffExpiry(at, b.buffDuration), effects })
    }
    // One cast is one action id: phase 1 declares the targets, the later phases resolve the hits.
    const casts = new Map()
    for (const a of report.actions || []) {
      if (a.skillId == null) continue
      // A phase-11 row registers a skill at the opening; it is not a cast and never resolves one,
      // so it is counted here and left out of the cast entirely.
      if (a.phase === 11) { left.registrationRows++; continue }
      let c = casts.get(a.id)
      if (!c) casts.set(a.id, c = { casterIndex: a.casterIndex, skillId: a.skillId, times: [], unknown: false, declare: null, resolve: [] })
      // A row's own time is the moment; a row of the opening block is the start (0) when the cast
      // carries no time at all, and an unknown row makes a cast without any time unknown.
      if (a.time != null) c.times.push(a.time)
      else if (applyTime.get(a) === null) c.unknown = true
      if (a.phase === 1) c.declare = a
      else c.resolve.push(a)
    }
    for (const c of casts.values()) {
      if (!c.declare) continue
      const caster = units.get(c.casterIndex)
      const casterSide = sideOfIndex(c.casterIndex)
      if (!caster || casterSide < 0) { skipped++; continue }
      const s = get(c.skillId)
      const who = report.id + ':' + c.casterIndex
      // A counter resolves with a phase-2 target that carries attackBack. It is counted on its
      // own and stays out of the ordinary cast statistics below. The test is strict (=== true)
      // where scripts/warlog-events.mjs takes any truthy attackBack: the decoder hands the field
      // over as a real boolean, so both readings agree on every decoded report (5,052 counter
      // targets in the frozen corpus, all boolean true), and the strict form keeps a non-boolean
      // truthy value in a hand-built or foreign payload out of the fit instead of counting it as
      // a counter.
      const counter = c.resolve.some(a => a.phase === 2 && (a.targets || []).some(t => t.attackBack === true))
      if (counter) { s.counterCasts++; left.counterCasts++ }
      else { s.casts++; s.casters.add(who) }
      s.heroes.add(caster.heroId)
      // The moment of a cast is the earliest of its rows. A cast without any time stays out of
      // every cadence and moment measure when one of its rows has an unknown time, instead of
      // counting as the start.
      const time = c.times.length ? Math.min(...c.times) : (c.unknown ? null : 0)
      if (counter) { /* a counter is not part of the cadence */ }
      else if (time == null) left.castsWithoutTime++
      else {
        const last = s.last.get(who)
        if (last != null) {
          const gap = time - last
          s.gaps.push(gap)
          if (gap === 0) s.zeroGaps++
        }
        s.last.set(who, time)
        let moments = s.moments.get(who)
        if (!moments) s.moments.set(who, moments = new Set())
        moments.add(time)
      }

      let enemies = 0, allies = 0
      for (const t of c.declare.targets || []) {
        const slot = enemySlot(casterSide, t.index, units.get(t.index))
        if (slot == null) { allies++; continue }
        enemies++
        bump(s.enemySlots, slot)
      }
      bump(s.enemyTargets, enemies)
      bump(s.allyTargets, allies)

      // A cast that declares exactly one enemy hero is scored against every target rule.
      const heroSlots = (c.declare.targets || []).map(t => enemySlot(casterSide, t.index, units.get(t.index))).filter(x => typeof x === 'number')
      if (caster.unitType === 1 && heroSlots.length === 1 && time != null) {
        const ctx = { alive: [], attack: {}, hp: {} }
        for (let slot = 1; slot <= 5; slot++) {
          const idx = casterSide === 0 ? slot + 5 : slot
          const gone = dead.get(idx)
          if (gone !== undefined && gone <= time) continue
          const foe = units.get(idx)
          ctx.alive.push(slot)
          ctx.attack[slot] = effectOf(foe, ATTACK)
          ctx.hp[slot] = foe.maxHp || 0
        }
        if (ctx.alive.length) {
          const casterSlot = casterSide === 0 ? c.casterIndex : c.casterIndex - 5
          s.rule.n++
          for (const [name, rule] of Object.entries(targetRules)) {
            if (pickTarget(rule, casterSlot, ctx) === heroSlots[0]) s.rule.ok[name]++
          }
        }
      }

      // A shield is still measured against the hero effect; a hit against the attack its caster
      // carries, which for a drone is its own.
      const attack = effectOf(caster, ATTACK)
      const hitAttack = hitAttackOf(caster)
      let damaged = false
      const perCast = new Map()
      // The shield a cast hands to its own side, and how long it lasts.
      let shieldTotal = 0
      const shieldSlots = new Map(), shieldDurations = []
      for (const a of c.resolve) for (const t of a.targets || []) {
        // The moment a row resolves at: its own time, the cast's when the row opens the fight,
        // and unknown when the row follows a timed row without carrying a time itself.
        const when = a.time != null ? a.time : (applyTime.get(a) === null ? null : time)
        if (t.damage > 0) {
          damaged = true
          s.hits++
          if (t.crit) s.critHits++
          else if (hitAttack > 0) {
            // Only an ordinary cast's hit is a sample of what the skill deals per point of attack.
            if (!counter) s.ratios.push(t.damage / hitAttack)
            // The buff state a hit is measured in: what the caster and the target carried. Every
            // such hit contributes a state sample, a counter's included, so a refit of buffState
            // is the same measurement whatever the cast columns do.
            // A row whose time is unknown places no hit, so it contributes no state either.
            if (when == null) left.hitsWithoutTime++
            else {
              s.state.n++
              s.state.dealt += dealtModifier(liveBuffs(applications, c.casterIndex, when))
              s.state.taken += takenModifier(liveBuffs(applications, t.index, when))
            }
          }
        }
        const granted = t.shieldChange || 0
        if (granted > 0 && sideOfIndex(t.index) === casterSide) {
          shieldTotal += granted
          const role = roleOf(units.get(t.index))
          const key = role === 'hero' ? ownSlot(t.index) : role === 'gorilla' ? 'gorilla' : 'other'
          shieldSlots.set(key, (shieldSlots.get(key) || 0) + granted)
          for (const b of t.buffChanges || []) {
            const lifetime = buffLifetime(applyTime.get(a), b.buffDuration, b.remove)
            if (lifetime != null) shieldDurations.push(lifetime)
          }
        }
        for (const b of t.buffChanges || []) {
          let entry = s.buffs.get(b.buffId)
          if (!entry) {
            s.buffs.set(b.buffId, entry = {
              n: 0, removes: 0, durations: [], effects: new Map(),
              on: { self: 0, ally: 0, enemy: 0, other: 0 }, allySlots: new Map(), enemySlots: new Map()
            })
          }
          entry.n++
          bump(perCast, b.buffId)
          if (b.remove) { entry.removes++; left.removeRows++ }
          // The reader hands an int64 over as a string, so the expiry is converted before it is
          // measured, and what is measured is the lifetime: expiry minus the apply time. A
          // removal row evidences nothing, and an unknown apply time is never read as 0.
          const lifetime = buffLifetime(applyTime.get(a), b.buffDuration, b.remove)
          if (lifetime != null) entry.durations.push(lifetime)
          // Who carries the buff: the caster, another unit of its side, an enemy, or a unit that
          // is not one of the five heroes of a side.
          const side = sideOfIndex(t.index)
          const unit = units.get(t.index)
          const hero = roleOf(unit) === 'hero'
          if (t.index === c.casterIndex) entry.on.self++
          else if (side < 0 || !hero) entry.on.other++
          else if (side === casterSide) { entry.on.ally++; bump(entry.allySlots, ownSlot(t.index)) }
          else { entry.on.enemy++; bump(entry.enemySlots, ownSlot(t.index)) }
          for (const ch of b.effectChanges || []) {
            const id = ch.effectId ?? ch.id
            let value = entry.effects.get(id)
            if (!value) entry.effects.set(id, value = { n: 0, values: [] })
            value.n++
            value.values.push(ch.value ?? ch.val ?? 0)
          }
        }
      }
      for (const [buffId, n] of perCast) {
        const entry = s.buffs.get(buffId)
        if (!entry.perCast) entry.perCast = []
        entry.perCast.push(n)
      }
      if (shieldTotal > 0) {
        s.shield.casts++
        s.shield.totals.push(shieldTotal)
        if (attack > 0) s.shield.perAttack.push(shieldTotal / attack)
        for (const d of shieldDurations) s.shield.durations.push(d)
        for (const [k, v] of shieldSlots) s.shield.slots.set(k, (s.shield.slots.get(k) || 0) + v)
      }
      if (damaged && !counter) s.castsWithDamage++
    }
  }

  const table = {}
  for (const [id, s] of [...skills].sort((a, b) => b[1].casts - a[1].casts)) {
    // The cadence a simulator can schedule: the gap between two moments the same caster cast at.
    // One trigger can emit several action ids at the same moment, and the median over all of them
    // is 0, which used to drop the whole skill. firstCastMs is when a caster casts it first.
    const distinctGaps = [], firsts = []
    let moments = 0
    for (const seen of s.moments.values()) {
      const sorted = [...seen].sort((x, y) => x - y)
      moments += sorted.length
      if (sorted.length) firsts.push(sorted[0])
      for (let i = 1; i < sorted.length; i++) distinctGaps.push(sorted[i] - sorted[i - 1])
    }
    table[id] = {
      heroes: [...s.heroes].sort((a, b) => a - b),
      casts: s.casts,
      casters: s.casters.size,
      castsWithDamage: s.castsWithDamage,
      intervalMs: round(quantile(distinctGaps, 0.5), 0),
      firstCastMs: round(quantile(firsts, 0.5), 0),
      burst: moments ? round(s.casts / moments, 2) : null,
      zeroGapShare: s.gaps.length ? round(s.zeroGaps / s.gaps.length, 3) : null,
      hits: s.hits,
      critHits: s.critHits,
      enemyTargets: histogram(s.enemyTargets),
      allyTargets: histogram(s.allyTargets),
      enemySlots: histogram(s.enemySlots),
      damageOverAttack: {
        n: s.ratios.length,
        p25: round(quantile(s.ratios, 0.25), 4),
        median: round(quantile(s.ratios, 0.5), 4),
        p75: round(quantile(s.ratios, 0.75), 4)
      },
      // The buff state the ratio was measured in: the mean share of damage a caster dealt and a
      // target took under the buffs that were live. A simulator that tracks buffs divides by it.
      buffState: {
        n: s.state.n,
        dealt: s.state.n ? round(s.state.dealt / s.state.n, 4) : null,
        taken: s.state.n ? round(s.state.taken / s.state.n, 4) : null
      },
      targetRule: s.rule.n >= 20 ? bestRule(s.rule) : null,
      buffs: Object.fromEntries([...s.buffs].sort((a, b) => a[0] - b[0]).map(([buffId, e]) => [buffId, {
        n: e.n,
        removes: e.removes,
        ...durationOf(e.durations),
        perCast: e.perCast ? round(quantile(e.perCast, 0.5), 0) : null,
        on: e.on,
        allySlots: histogram(e.allySlots),
        enemySlots: histogram(e.enemySlots),
        effects: Object.fromEntries([...e.effects].sort((a, b) => a[0] - b[0]).map(([effectId, v]) => [effectId, { n: v.n, value: round(quantile(v.values, 0.5), 4) }]))
      }])),
      // The shield a cast hands to its own side: what one cast gives in total, what that is per
      // point of the caster's attack, how long it lasts and which slots it lands on. A skill that
      // never shields has no entry.
      ...(s.shield.casts > 0 ? {
        shields: {
          n: s.shield.casts,
          perCast: round(quantile(s.shield.totals, 0.5), 0),
          perAttack: s.shield.perAttack.length ? round(quantile(s.shield.perAttack, 0.5), 4) : null,
          ...durationOf(s.shield.durations),
          slots: histogram(s.shield.slots)
        }
      } : {})
    }
  }
  // How many counter casts each skill resolved, keyed by skill id: what the ordinary cast
  // statistics left out. It is a report of the fit, not a column of the table.
  const counter = Object.fromEntries([...skills].filter(([, s]) => s.counterCasts > 0).sort((a, b) => b[1].counterCasts - a[1].counterCasts).map(([id, s]) => [id, s.counterCasts]))
  return { table, skipped, left, counter }
}

// The columns whose meaning this generator owns, as opposed to the pool they were fitted from:
// how long a buff lasts (durationMs) and the buff state a hit was measured in (buffState).
export const SEMANTIC_COLUMNS = ['durationMs', 'buffState']
// The ordinary cast statistics: the columns a counter cast is left out of.
export const CAST_COLUMNS = ['casts', 'castsWithDamage', 'intervalMs', 'firstCastMs', 'damageOverAttack']

export function readDict(text) {
  const marker = 'export const skillModel = '
  const at = text.indexOf(marker)
  if (at < 0) throw new Error('not a skillmodel dict: no ' + marker)
  return JSON.parse(text.slice(at + marker.length))
}

// Takes only the named columns out of a fresh fit and writes them into a base table, so a refit
// can correct the semantics of those columns without also moving every number that only moved
// because the pool did. A base row the fit never saw keeps what the base says and is counted.
// `only` restricts a column to the skills it names: { casts: ['502605', ...] } moves casts for
// those skills alone, and a column it does not name is moved for every skill. This is how the
// counter refit lands on the skills that resolve counters and nowhere else.
export function mergeColumns(base, fitted, columns, only = null) {
  const out = JSON.parse(JSON.stringify(base))
  const moved = { durationMs: 0, buffState: 0, skillsNotInFit: 0, rowsNotInFit: 0 }
  const castMoved = Object.fromEntries(CAST_COLUMNS.map(c => [c, 0]))
  const limits = {}
  for (const col of Object.keys(only || {})) limits[col] = new Set([...only[col]].map(String))
  const within = (col, id) => !limits[col] || limits[col].has(id)
  for (const [id, s] of Object.entries(out)) {
    const f = fitted[id]
    if (!f) { moved.skillsNotInFit++; continue }
    if (columns.includes('durationMs') && within('durationMs', id)) {
      for (const [buffId, b] of Object.entries(s.buffs || {})) {
        const fb = f.buffs?.[buffId]
        if (!fb) { moved.rowsNotInFit++; continue }
        b.durationMs = fb.durationMs
        if (fb.durationMsValues) b.durationMsValues = fb.durationMsValues
        else delete b.durationMsValues
        moved.durationMs++
      }
      if (s.shields) {
        if (f.shields) {
          s.shields.durationMs = f.shields.durationMs
          if (f.shields.durationMsValues) s.shields.durationMsValues = f.shields.durationMsValues
          else delete s.shields.durationMsValues
          moved.durationMs++
        } else moved.rowsNotInFit++
      }
    }
    if (columns.includes('buffState') && within('buffState', id)) { s.buffState = f.buffState; moved.buffState++ }
    for (const col of CAST_COLUMNS) {
      if (!columns.includes(col) || !within(col, id)) continue
      s[col] = f[col]
      castMoved[col]++
    }
  }
  return { table: out, moved, castMoved }
}

const COLUMNS_NOTE = [
  '// What the action log shows for each skill: how often it is cast, who it targets, how much a',
  '// non-critical hit deals per point of attack, which buffs it applies, the shield it hands to',
  '// its own side, and the target rule that explains most of its single-target casts. intervalMs',
  '// is the gap between two moments the same caster cast at, firstCastMs is when it casts first,',
  '// and burst is how many casts one moment carries. A hit is measured against the attack its',
  '// caster carries: effect 50015 for a hero, ' + (DRONE_FINAL ? '50099 (droneFinalAttack) ' : '50082 ') + 'for a drone.',
  '// durationMs is how long a buff',
  '// lasts (buffDuration is its expiry timestamp, so the lifetime is expiry minus apply time);',
  '// a row whose lifetimes are not one constant also carries durationMsValues, the distinct',
  '// lifetimes with the number of rows that evidenced each, and its durationMs is only the median',
  '// of that family - a consumer of such a row has to read durationMsValues, not the median.'
]

export function renderDict(table, reportCount, merge) {
  const head = []
  if (merge) {
    // The cast columns may be merged for a named set of skills only; the header has to say which.
    const cast = merge.columns.filter(c => CAST_COLUMNS.includes(c))
    const rest = merge.columns.filter(c => !CAST_COLUMNS.includes(c))
    const skills = Array.isArray(merge.skills) ? merge.skills : null
    const one = !!skills && skills.length === 1
    const named = skills
      ? (one ? 'the one named skill ' : 'the ' + skills.length + ' named skills ') + skills.join(', ')
      : 'every skill'
    const restLabel = rest.length ? rest.join(', ') + ' refitted for every skill' : ''
    const castLabel = cast.length ? cast.join(', ') + ' refitted for ' + named : ''
    const refitted = [restLabel, castLabel].filter(Boolean).join(' and ')
    const fromFit = [rest.length ? rest.join(', ') + ' (every skill)' : '', cast.length ? cast.join(', ') + ' (' + named + ')' : ''].filter(Boolean).join('; ')
    head.push(
      '// Generated by scripts/skillmodel.mjs: from ' + reportCount + ' reports, ' + refitted +
        ', merged into the table at ' + merge.baseLabel + '. Do not edit by hand.',
      '// MIXED PROVENANCE: ' + fromFit + ' come from these ' + reportCount +
        ' reports; every other column is the published table\'s, fitted from an older pool (65 reports',
      '// plus 18 entries merged from a second 16-report export). The two pools are not the same',
      '// corpus, so a ratio from the published columns and the buffState that divides it were',
      '// measured on different fights.'
    )
    if (cast.length && skills) {
      head.push(
        '// COUNTER CASTS: for ' + named + ' casts, castsWithDamage, intervalMs, firstCastMs and',
        '// damageOverAttack count ordinary casts only - a cast that resolves with a phase-2 attackBack',
        '// target is a counter and is left out. The other columns of ' + (one ? 'that skill' : 'those skills'),
        '// (hits, critHits, casters, burst, zeroGapShare, buffs, shields, targetRule, buffState) are',
        '// unchanged and still describe every cast, counter included.'
      )
    }
  } else {
    head.push('// Generated by scripts/skillmodel.mjs from ' + reportCount + ' reports. Do not edit by hand.')
  }
  return [...head, ...COLUMNS_NOTE, 'export const skillModel = ' + JSON.stringify(table), ''].join('\n')
}

const isMain = process.argv[1] && process.argv[1].endsWith('skillmodel.mjs')
if (isMain) {
  const args = process.argv.slice(2)
  const FLAGS = ['base', 'base-label', 'columns', 'cast-skills']
  const flag = name => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : null }
  const path = args.find((a, i) => !a.startsWith('--') && !FLAGS.some(f => args[i - 1] === '--' + f))
  if (!path) { console.error('usage: node scripts/skillmodel.mjs <reports.csv> [--base <dict.js> --base-label <sha> --columns durationMs,buffState,casts,castsWithDamage,intervalMs,firstCastMs,damageOverAttack --cast-skills <id,id,...>]'); process.exit(1) }
  const rows = parseCsv(readFileSync(path, 'utf8'))
  const reports = rows.slice(1).map(r => { try { return JSON.parse(r[2]) } catch { return null } }).filter(Boolean)
  if (!reports.length) { console.error('no reports in ' + path); process.exit(1) }
  const { table, skipped, left, counter } = fitReports(reports)
  const basePath = flag('base')
  let out = table, merge = null
  if (basePath) {
    const columns = (flag('columns') || SEMANTIC_COLUMNS.join(',')).split(',').map(c => c.trim()).filter(Boolean)
    // --cast-skills restricts the cast columns to the named skills; without it they are merged
    // for every skill in the base.
    const skills = (flag('cast-skills') || '').split(',').map(s => s.trim()).filter(Boolean)
    const only = skills.length ? Object.fromEntries(CAST_COLUMNS.map(c => [c, skills])) : null
    const merged = mergeColumns(readDict(readFileSync(basePath, 'utf8')), table, columns, only)
    out = merged.table
    merge = { columns, baseLabel: flag('base-label') || basePath, skills: skills.length ? skills : null }
    console.log('merged columns', columns.join(','), '| duration rows moved', merged.moved.durationMs, '| buffState rows moved', merged.moved.buffState, '| base skills not in the fit', merged.moved.skillsNotInFit, '| base rows not in the fit', merged.moved.rowsNotInFit)
    if (columns.some(c => CAST_COLUMNS.includes(c))) {
      console.log('cast columns moved' + (skills.length ? ' for ' + (skills.length === 1 ? 'the one named skill' : skills.length + ' named skills') : ' for every base skill'), '|', CAST_COLUMNS.map(c => c + ' ' + merged.castMoved[c]).join(' | '))
    }
  }
  writeFileSync(new URL('../src/dict/skillmodel.js', import.meta.url), renderDict(out, reports.length, merge))
  console.log('reports', reports.length, '| skills', Object.keys(table).length, '| casts', Object.values(table).reduce((n, s) => n + s.casts, 0), '| casts skipped', skipped)
  console.log('left out: casts without a time', left.castsWithoutTime, '| buff rows without an apply time', left.buffRowsWithoutApplyTime, '| remove rows', left.removeRows, '| hits without a time', left.hitsWithoutTime, '| phase-11 registration rows', left.registrationRows, '| counter casts', left.counterCasts, 'over', Object.keys(counter).length, 'skills')
  console.log('wrote src/dict/skillmodel.js')
}
