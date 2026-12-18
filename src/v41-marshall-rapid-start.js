import { skillModel } from './dict/skillmodel.js'

// Pinned 1.0.328: unique PvP row 5008250 lists marker 500825 and
// condition 6 / stat 50015. Skill 500825 belongs to the 500820 family
// whose star-5 PvP override is 5008250. No wire effect ID lives on
// native buff objects; bind the actual unique generated owner/skill/marker
// and stat instead. loadoutOf cannot borrow a buff from a sibling.
const markerSources = Object.entries(skillModel).filter(([, entry]) => Object.hasOwn(entry.buffs ?? {}, '500825'))
const exactMarkerSource = markerSources.length === 1 && markerSources[0][0] === '500825' &&
  markerSources[0][1].heroes?.length === 1 && markerSources[0][1].heroes[0] === 50008 &&
  Object.keys(markerSources[0][1].buffs[500825].effects ?? {}).join() === '76050'

// Experimental target-only correction for one already scheduled opening write.
// The caller must consume the incumbent draw and preserve all other scheduling.
export function marshallRapidStartRecipient(input, enabled = false) {
  const prior = input?.incumbentIndex
  if (enabled !== true || input?.mode !== 8 || input?.openingRankVerified !== true ||
      input.at !== 264 || input.heroId !== 50008 || input.casterRegular !== true ||
      !exactMarkerSource || input.skillId !== 500825 || input.markerId !== 500825 ||
      input.markerEffects?.size !== 1 || !Number.isFinite(input.markerEffects.get?.(76050)) ||
      !(input.markerEffects.get(76050) > 0) ||
      input.onEnemy !== false || input.count !== 1 || !Array.isArray(input.originals) ||
      input.originals.length !== 5) return prior
  const slots = new Set(), indices = new Set()
  let best = null, tie = false
  for (const u of input.originals) {
    if (u?.regular !== true || !Number.isSafeInteger(u.slot) || u.slot < 1 || u.slot > 5 ||
        !Number.isSafeInteger(u.index) || u.index < 0 ||
        slots.has(u.slot) || indices.has(u.index) || !Number.isFinite(u.attack) || !(u.attack > 0) ||
        !Number.isFinite(u.hp) || !(u.hp > 0) || u.rankUnchanged !== true) return prior
    slots.add(u.slot); indices.add(u.index)
    if (!best || u.attack > best.attack) { best = u; tie = false }
    else if (u.attack === best.attack) tie = true
  }
  return !tie && indices.has(prior) ? best.index : prior
}

const fieldsMatch = (a, b, keys) => Array.isArray(a) && Array.isArray(b) && a.length === b.length &&
  a.every((r, i) => r && b[i] && keys.every(k => Object.is(r[k], b[i][k])))
const skillKeys = ['skillId', 'skillLv', 'slot'], gearKeys = ['equipId', 'equipLv', 'promote']
const effectKeys = ['effectId', 'value']
const exactAttack = rows => {
  if (!Array.isArray(rows) || rows.some(e => !Number.isSafeInteger(e?.effectId) ||
      e.effectId <= 0 || !Number.isFinite(e.value)) ||
      new Set(rows.map(e => e.effectId)).size !== rows.length) return null
  const x = rows.find(e => e.effectId === 50015)
  return x?.value > 0 ? x.value : null
}

// Authorize a side only against a host-provided already opened parsed report.
// Do not use saved IDs alone or fetch/parse a report to evaluate this rule.
export function marshallRapidStartSides(sides, reports, lineups) {
  return [0, 1].map(j => {
    const p = sides?.[j], r = reports?.[j], h = lineups?.[j]
    if (!p || typeof p.reportId !== 'string' || (p.side !== 0 && p.side !== 1) ||
        r?.id !== p.reportId || r.version !== 8 || r.type !== 8 ||
        !Array.isArray(r.sides) || r.sides.length !== 2 ||
        !r.sides.every(s => s?.npc === false && s.monster === 0 && Array.isArray(s.heroes) && s.heroes.length === 5) ||
        !Array.isArray(p.heroes) || p.heroes.length !== 5 || !Array.isArray(r.units) ||
        !Array.isArray(h) || h.length !== 5 || new Set(p.heroes.map(u => u?.id)).size !== 5) return false
    const origins = r.sides[p.side].heroes
    return p.heroes.every((hero, k) => {
      const o = origins[k], m = h[k], match = r.units.filter(u => u.index === p.side * 5 + k + 1)
      const u = match[0], attack = exactAttack(hero.effects)
      return match.length === 1 && u.unitType === 1 && hero.id === u.heroId && hero.id === o?.id &&
        hero.id === m?.id && m.slot === k + 1 && Number.isFinite(hero.hp) && hero.hp > 0 &&
        hero.hp === o.hp && hero.hp === u.hp && attack !== null && attack === m.attack &&
        fieldsMatch(hero.effects,o.effects,effectKeys) && fieldsMatch(hero.effects,u.effects,effectKeys) &&
        fieldsMatch(hero.skills,o.skills ?? [],skillKeys) && fieldsMatch(hero.skills,u.skills,skillKeys) &&
        fieldsMatch(hero.gear,o.gear,gearKeys)
    })
  })
}
