import { battleEvidence } from './battle-evidence.js'
import { heroArmy } from './lookup.js'
import { counterOf } from './sim.js'

// Battle report analysis: the numbers behind "why did this side win or lose".
// Everything here is read from one report; nothing is estimated, fitted or guessed.
// The action log carries the per-hit damage, so skill damage and the damage
// timeline are summed from it, while the per-unit totals come from unit.stat.

// Unit indexes: 1-5 are the attacker's heroes, 6-10 the defender's, 11/12 the
// drones and 13/14 the Gorillas. Any other index belongs to a summoned unit.
export const sideOfIndex = i => ((i >= 1 && i <= 5) || i === 11 || i === 13 ? 0 : (i >= 6 && i <= 10) || i === 12 || i === 14 ? 1 : -1)

const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
const sum = (list, pick) => list.reduce((n, x) => n + num(pick(x)), 0)
const share = (part, whole) => (whole > 0 ? part / whole : null)
const BUCKET = 1000

// Gear score follows the simulator: level + promotion code + first quality digit x 5.
export const gearScore = g => num(g.equipLv) + num(g.promote) + Math.floor(num(g.equipId) / 100000) * 5

// Power components worth comparing; the report already carries each one per side.
const POWER = [
  ['power', '英雄战力'],
  ['tech', '科技战力'],
  ['soldierPower', '兵力战力'],
  ['card', '战术卡战力'],
  ['decor', '装饰战力'],
  ['form', '阵型装备']
]

export function analyze(report) {
  const actions = report.actions || []
  const casters = new Map()
  const targets = new Map()
  const buckets = new Map()
  const stray = { casts: 0, hits: 0, damage: 0 }
  const events = []

  const casterOf = i => {
    let c = casters.get(i)
    if (!c) casters.set(i, c = { casts: 0, hits: 0, crits: 0, damage: 0, skills: new Map() })
    return c
  }
  const targetOf = i => {
    let t = targets.get(i)
    if (!t) targets.set(i, t = { hits: 0, crits: 0, damage: 0, shield: 0, last: 0 })
    return t
  }

  for (const a of actions) {
    const side = sideOfIndex(a.casterIndex)
    const c = casterOf(a.casterIndex)
    c.casts++
    if (side < 0) stray.casts++
    const sk = a.skillId ?? 0
    let s = c.skills.get(sk)
    if (!s) c.skills.set(sk, s = { skillId: sk, casts: 0, hits: 0, damage: 0 })
    s.casts++
    const at = num(a.time)
    const key = Math.floor(at / BUCKET)
    let b = buckets.get(key)
    if (!b) buckets.set(key, b = { t: (key * BUCKET) / 1000, damage: [0, 0] })
    // One event per cast, so the timeline can mark casts and list the big ones.
    const ev = { t: at / 1000, index: a.casterIndex, side, skillId: sk, hits: 0, crits: 0, damage: 0 }
    events.push(ev)
    for (const h of a.targets || []) {
      const d = num(h.damage)
      ev.hits++
      ev.damage += d
      if (h.crit) ev.crits++
      c.hits++
      s.hits++
      if (h.crit) c.crits++
      if (d) {
        c.damage += d
        s.damage += d
      }
      const t = targetOf(h.index)
      t.hits++
      if (h.crit) t.crits++
      t.damage += d
      t.shield += num(h.shieldChange)
      t.last = Math.max(t.last, at)
      if (side < 0) {
        stray.hits++
        stray.damage += d
      } else b.damage[side] += d
    }
  }

  const sides = report.sides.map((s, j) => {
    const heroes = s.heroes.map(h => {
      const st = h.stat || {}
      const hits = num(st.damageNum)
      const crits = num(st.critNum)
      const physical = num(st.physicalDamage)
      const magic = num(st.magicDamage)
      const dot = num(st.dotDamage)
      const typed = physical + magic + dot
      const c = casters.get(h.unitIndex) || { casts: 0, hits: 0, crits: 0, damage: 0, skills: new Map() }
      const t = targets.get(h.unitIndex) || { hits: 0, crits: 0, damage: 0, shield: 0, last: 0 }
      const damage = num(st.damage)
      return {
        id: h.id,
        name: h.name,
        index: h.unitIndex,
        level: num(h.level),
        star: num(h.star),
        weapon: num(h.weapon),
        gearScore: sum(h.gear || [], gearScore),
        damage,
        logDamage: c.damage,
        share: null,
        injured: num(st.injured),
        hits,
        crits,
        critRate: hits ? crits / hits : null,
        critDamage: num(st.critDamage),
        physical,
        magic,
        dot,
        physicalShare: typed ? physical / typed : null,
        magicShare: typed ? magic / typed : null,
        dotShare: typed ? dot / typed : null,
        control: num(st.dizzyNum),
        shield: num(st.shieldDamage),
        casts: c.casts,
        idle: c.casts > 0 && c.damage === 0,
        lastHitAt: t.last / 1000,
        soldiers: sum(h.soldiers || [], x => x.total),
        // The log and the unit total differ by a few percent for reasons the report does
        // not explain, so skill damage is scaled to the unit total and stays consistent with it.
        skills: [...c.skills.values()].map(k => ({ ...k, damage: c.damage > 0 && damage > 0 ? (k.damage * damage) / c.damage : k.damage })).sort((x, y) => y.damage - x.damage)
      }
    })
    const support = (report.units || [])
      .filter(u => sideOfIndex(u.index) === j && u.unitType !== 1)
      .map(u => ({ index: u.index, unitType: u.unitType, skinId: u.skinId, heroId: u.heroId, level: num(u.level), rankLv: num(u.rankLv), name: u.name || '#' + u.heroId, damage: num(u.stat?.damage), injured: num(u.stat?.injured) }))
    const heroDamage = sum(heroes, h => h.damage)
    for (const h of heroes) h.share = share(h.damage, heroDamage)
    const supportDamage = sum(support, u => u.damage)
    const damage = heroDamage + supportDamage
    const injured = sum(heroes, h => h.injured)
    const hits = sum(heroes, h => h.hits)
    const crits = sum(heroes, h => h.crits)
    const soldiers = num(s.soldiers)
    const lost = num(s.lost)
    // The four troop counts of the game's Statistics tab. Its labels do not match the field names
    // of the report: the report's `injured` is what the game calls Hospital and its `wounded` is
    // what the game calls Injured, checked against the counts of a real report.
    const lostDetail = s.lostDetail || []
    const units = lostDetail.length
      ? { killed: sum(lostDetail, t => t.dead), hospital: sum(lostDetail, t => t.injured), injured: sum(lostDetail, t => t.wounded), survive: sum(lostDetail, t => t.total) - sum(lostDetail, t => t.lost) }
      : null
    return {
      name: s.name,
      monster: num(s.monster),
      power: num(s.power),
      tech: num(s.tech),
      soldierPower: num(s.soldierPower),
      card: num(s.powers?.card),
      decor: num(s.decor),
      form: num(s.form),
      soldiers,
      lost,
      remaining: soldiers - lost,
      units,
      damage,
      heroDamage,
      supportDamage,
      injured,
      hits,
      crits,
      critRate: hits ? crits / hits : null,
      control: sum(heroes, h => h.control),
      frontShare: share(sum(heroes.slice(0, 2), h => h.injured), injured),
      profile: {
        tech: num(s.tech),
        gear: sum(heroes, h => h.gearScore),
        weapon: sum(heroes, h => h.weapon),
        drone: num(s.drone),
        chip: num(s.chip),
        components: (s.components || []).length,
        science: (s.science || []).length,
        scienceEffects: (s.scienceEffects || []).length
      },
      heroes,
      support
    }
  })

  // A side that lost every soldier lost the fight. fightResult 1 is the server's own
  // verdict and marks an attacker win in every report that carries it, so it wins
  // over the troop count and also covers fights that end on the time limit.
  const alive = sides.map(s => s.remaining > 0)
  const winner = report.fightResult === 1 ? 0 : alive[0] === alive[1] ? null : alive[0] ? 0 : 1

  return {
    id: report.id,
    duration: num(report.duration),
    winner,
    fightResult: report.fightResult ?? null,
    actions: actions.length,
    sides,
    timeline: [...buckets.values()].sort((x, y) => x.t - y.t),
    events,
    stray,
    evidence: battleEvidence(report, sideOfIndex, heroArmy, (caster, target) =>
      counterOf(caster, target, { counter: 1 }) < 1),
    droppedActions: report.droppedActions || 0,
    notes: notes(sides, winner)
  }
}

// Observations, largest first. Each one is a measured fact with its numbers,
// never a claim about the game's rules.
function notes(sides, winner) {
  const out = []
  const [a, b] = sides

  let gap = null
  for (const [field, label] of POWER) {
    const x = num(a[field])
    const y = num(b[field])
    if (!(x > 0) || !(y > 0)) continue
    const ratio = Math.max(x, y) / Math.min(x, y)
    if (!gap || ratio > gap.ratio) gap = { kind: 'gap', field, label, ratio, behind: x < y ? 0 : 1, pct: (1 - 1 / ratio) * 100, score: Math.min(1, Math.log(ratio) / 0.5) }
  }
  if (gap && gap.ratio > 1.02) out.push(gap)

  for (const [j, s] of sides.entries()) {
    const top = [...s.heroes].sort((x, y) => y.damage - x.damage)[0]
    const topShare = top ? share(top.damage, s.heroDamage) : null
    if (topShare != null && topShare >= 0.4) out.push({ kind: 'focus', side: j, hero: top.name, share: topShare, score: topShare })

    const stunned = [...s.heroes].sort((x, y) => y.control - x.control)[0]
    if (stunned && stunned.control > 0) out.push({ kind: 'control', side: j, hero: stunned.name, count: stunned.control, score: Math.min(1, stunned.control / 8) })

    if (s.frontShare != null && s.frontShare >= 0.55) out.push({ kind: 'front', side: j, share: s.frontShare, score: s.frontShare })

    const supportShare = share(s.supportDamage, s.damage)
    if (supportShare != null && supportShare >= 0.15) out.push({ kind: 'support', side: j, share: supportShare, score: supportShare })
  }

  if (a.critRate != null && b.critRate != null && Math.abs(a.critRate - b.critRate) >= 0.08) {
    const ahead = a.critRate > b.critRate ? 0 : 1
    out.push({ kind: 'crit', side: ahead, rate: sides[ahead].critRate, other: sides[1 - ahead].critRate, score: Math.abs(a.critRate - b.critRate) * 4 })
  }

  if (winner == null) out.push({ kind: 'undecided', score: 0.5 })

  return out.sort((x, y) => y.score - x.score).slice(0, 6)
}

// Advice for one side, measured against the other side. Every item carries both
// numbers so the reader can judge it; none of it is a rule of the game.
export function advice(a, j) {
  const me = a.sides[j]
  const op = a.sides[1 - j]
  const out = []
  const gap = (key, label, mine, theirs, pct, abs) => {
    if (mine == null || theirs == null) return
    const ratio = theirs > 0 ? (mine - theirs) / theirs : null
    const diff = mine - theirs
    const big = ratio != null ? Math.abs(ratio) >= pct : Math.abs(diff) >= abs
    if (big) out.push({ kind: 'gap', key, label, mine, theirs, ratio, diff, score: ratio != null ? Math.abs(ratio) : Math.abs(diff) / 10 })
  }
  gap('tech', '科技战力', me.profile.tech, op.profile.tech, 0.05)
  gap('gear', '装备评分', me.profile.gear, op.profile.gear, 0.08)
  gap('weapon', '专武等级', me.profile.weapon, op.profile.weapon, 0, 5)
  gap('drone', '无人机等级', me.profile.drone, op.profile.drone, 0, 2)
  gap('chip', '芯片总等级', me.profile.chip, op.profile.chip, 0.1)
  gap('soldiers', '兵力', me.soldiers, op.soldiers, 0.03)
  gap('damage', '总输出', me.damage, op.damage, 0.05)
  gap('critRate', '暴击率', me.critRate, op.critRate, 0, 0.05)
  gap('control', '被控制次数', me.control, op.control, 0, 2)

  const top = [...me.heroes].sort((x, y) => y.damage - x.damage)[0]
  const low = [...me.heroes].sort((x, y) => x.damage - y.damage)[0]
  if (top && top.share != null && top.share >= 0.5) out.push({ kind: 'carry', hero: top.name, share: top.share, score: top.share })
  if (low && low.share != null && low.share < 0.05) out.push({ kind: 'weak', hero: low.name, share: low.share, gear: low.gearScore, weapon: low.weapon, score: 1 - low.share })
  for (const h of me.heroes) if (h.idle) out.push({ kind: 'idle', hero: h.name, casts: h.casts, score: 0.9 })

  return out.sort((x, y) => y.score - x.score).slice(0, 6)
}

// The same hero on both sides, so one hero can be compared with itself.
export function mirror(a, j) {
  const mine = a.sides[j].heroes
  const theirs = a.sides[1 - j].heroes
  const out = []
  for (const h of mine) {
    const o = theirs.find(q => q.name === h.name)
    if (o) out.push({ name: h.name, mine: h, theirs: o })
  }
  return out
}

const METRICS = [
  ['power', '英雄战力'],
  ['tech', '科技战力'],
  ['gear', '装备评分'],
  ['weapon', '专武等级'],
  ['drone', '无人机等级'],
  ['chip', '芯片总等级'],
  ['soldiers', '兵力'],
  ['damage', '总输出'],
  ['injured', '承伤'],
  ['critRate', '暴击率'],
  ['control', '被控制次数'],
  ['frontShare', '前排承伤占比']
]
const pick = (s, key) => (key in s.profile ? s.profile[key] : s[key])

// Two reports matched by player name, so the same matchup can be compared.
export function compareReports(ra, rb) {
  const a = analyze(ra)
  const b = analyze(rb)
  const result = (an, i) => (an.winner == null ? 'unknown' : an.winner === i ? 'win' : 'lose')
  const pairs = []
  for (const [i, sa] of a.sides.entries()) {
    const j = b.sides.findIndex(sb => sb.name === sa.name)
    if (j < 0) continue
    const sb = b.sides[j]
    const rows = METRICS.map(([key, label]) => {
      const x = pick(sa, key)
      const y = pick(sb, key)
      return { key, label, a: x, b: y, diff: x == null || y == null ? null : y - x }
    }).filter(r => r.a != null && r.b != null)
    const heroes = []
    for (const h of sa.heroes) {
      const o = sb.heroes.find(q => q.name === h.name)
      if (o) heroes.push({ name: h.name, a: h, b: o })
    }
    pairs.push({ name: sa.name, rows, heroes, resultA: result(a, i), resultB: result(b, j) })
  }
  return { a, b, pairs }
}
