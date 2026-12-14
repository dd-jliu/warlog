import { protectionEvidence } from './protection-evidence.js'

// Observations from positive, opposing-side hits in the report's damage field.
const WINDOW = 5
const MAX_WINDOWS = 3

export function battleEvidence(report, sideOfIndex, armyOf, isCountered) {
  const units = new Map((report.units || []).map(u => [u.index, u]))
  const fronts = report.sides.map(s => s.heroes.slice(0, 2))
  for (const side of report.sides) {
    for (const hero of side.heroes) units.set(hero.unitIndex, hero)
  }
  const armies = new Map([...units].map(([index, u]) => {
    const heroId = u.unitIndex != null ? u.id : u.unitType === 1 ? u.heroId : null
    return [index, armyOf(heroId)]
  }))
  const matchups = [new Map(), new Map()]
  const buckets = new Map()
  for (const action of report.actions || []) {
    const side = sideOfIndex(action.casterIndex)
    if (side < 0 || !Number.isFinite(action.time ?? 0) || action.time < 0) continue
    for (const hit of action.targets || []) {
      if (sideOfIndex(hit.index) !== 1 - side || !Number.isFinite(hit.damage) || hit.damage <= 0) continue
      const second = Math.floor((action.time ?? 0) / 1000)
      if (!buckets.has(second)) buckets.set(second, { damage: [0, 0], hits: [] })
      const bucket = buckets.get(second)
      bucket.damage[side] += hit.damage
      bucket.hits.push({ side, caster: action.casterIndex, skillId: action.skillId, target: hit.index, damage: hit.damage })
      const attackerArmy = armies.get(action.casterIndex), targetArmy = armies.get(hit.index)
      if (!attackerArmy || !targetArmy) continue
      const row = matchups[side].get(action.casterIndex) || { caster: action.casterIndex, known: 0, disadvantaged: 0, targets: new Map() }
      row.known++
      if (isCountered(attackerArmy, targetArmy)) {
        row.disadvantaged++
        row.targets.set(hit.index, (row.targets.get(hit.index) || 0) + 1)
      }
      matchups[side].set(action.casterIndex, row)
    }
  }

  const candidates = [...buckets.keys()].map(start => {
    const damage = [0, 0]
    for (let t = start; t < start + WINDOW; t++) {
      const bucket = buckets.get(t)
      if (bucket) bucket.damage.forEach((value, side) => { damage[side] += value })
    }
    const side = damage[0] >= damage[1] ? 0 : 1
    return { start, end: start + WINDOW, damage, side, gap: Math.abs(damage[0] - damage[1]) }
  }).sort((a, b) => b.gap - a.gap || a.start - b.start)

  const windows = []
  for (const window of candidates) {
    if (!window.gap || windows.some(w => w.start < window.end && window.start < w.end)) continue
    const skills = new Map(), incoming = new Map(), targetHits = new Map()
    for (let t = window.start; t < window.end; t++) {
      for (const hit of buckets.get(t)?.hits || []) {
        if (hit.side !== window.side) continue
        const key = hit.caster + ':' + (hit.skillId ?? 0)
        const skill = skills.get(key) || { caster: hit.caster, id: hit.skillId, damage: 0, targets: new Map() }
        skill.damage += hit.damage
        skill.targets.set(hit.target, (skill.targets.get(hit.target) || 0) + hit.damage)
        skills.set(key, skill)
        incoming.set(hit.target, (incoming.get(hit.target) || 0) + hit.damage)
        targetHits.set(hit.target, (targetHits.get(hit.target) || 0) + 1)
      }
    }
    const skill = [...skills.values()].sort((a, b) => b.damage - a.damage)[0]
    const target = strongest(skill?.targets)
    windows.push({ ...window, skill, target, incoming, targetHits })
    if (windows.length === MAX_WINDOWS) break
  }
  const counterExamples = matchups.map(rows => {
    const example = [...rows.values()].filter(r => r.disadvantaged)
      .sort((a, b) => b.disadvantaged - a.disadvantaged || b.known - a.known)[0]
    return example ? { ...example, target: strongest(example.targets) } : null
  })
  // Suggest a single test only for concentrated pressure with a sturdier alternate by starting HP.
  const suggestions = fronts.map((pair, side) => {
    if (report.droppedActions || pair.length !== 2 || !pair.every(h => h.hp > 0)) return null
    for (const w of windows) {
      if (w.side === side) continue
      const damage = pair.map(h => w.incoming.get(h.unitIndex) || 0)
      const focus = damage[0] >= damage[1] ? 0 : 1
      const fraction = damage[focus] / w.damage[w.side]
      if (fraction >= 0.6 && w.targetHits.get(pair[focus].unitIndex) >= 2 && pair[1 - focus].hp > pair[focus].hp) {
        return { start: w.start, end: w.end, index: pair[focus].unitIndex, fraction }
      }
    }
    return null
  })
  return { windows, counterExamples, suggestions, units,
    protection: protectionEvidence(report, windows, sideOfIndex) }
}

function strongest(values) {
  return values?.size ? [...values].sort((a, b) => b[1] - a[1])[0][0] : null
}
