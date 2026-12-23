// First retained trace only: a counter of source-backed application opportunities
// on the model's own resolved hits. This is not a live buff, a DoT or a selector.
import { heroSkills } from './dict/heroskills.js'
import { heroes } from './dict/heroes.js'
import { swiftPursuitLink } from './sim41-swift-pursuit.js'

const HERO = 50015, BASIC = 501545, TACTIC = 501555, BURN = 501520
const card = id => heroSkills[HERO]?.skills.find(row => row.id === id)
const sourceOK = [[BASIC, 501540, '2'], [TACTIC, 501550, '4']].every(([id,g,oc]) => {
  const d = card(id)
  return d?.g === g && d.s === 5 && d.nr === 26 && d.at === 1 && d.bf === String(BURN) &&
    d.bc === '1' && d.oc === oc && d.dt === 1
})

// Count only the original five simulation lineup slots. Do not silently interpret an
// unknown hero as a non-Missile or include a support unit. This is the at-start cap,
// not an assertion that losing a Missile changes (or doesn't change) an active stack.
function startingCap(team, count) {
  if (count !== 5) return null
  const regular = team.slice(0, count)
  if (new Set(regular.map(u => u.id)).size !== count ||
      regular.some((u,k) => u.slot !== k + 1 || u.gorilla !== false ||
        !(Number.isFinite(u.hp) && u.hp > 0) || ![1,2,3].includes(heroes[u.id]?.army))) return null
  const n = regular.filter(u => heroes[u.id].army === 2).length
  return n > 0 ? Math.min(n, 5) : null
}

export function swiftBurnTrace(teams, counts) {
  if (!sourceOK) return null
  // Only an actor privately admitted from this opened source can produce a receipt.
  // An ID, a caller-injected object, a state writer, or a retained trace is not proof.
  const scopes = teams.map((team, side) => {
    const cap = startingCap(team, counts[side])
    if (cap === null) return new Map()
    const out = new Map()
    for (const actor of team.slice(0, counts[side])) {
      const link = swiftPursuitLink(actor)
      if (actor.id !== HERO || actor.army !== 'missile' || !link || link.parent < 0 ||
          actor.skills[link.parent]?.id !== TACTIC) continue
      out.set(actor, {cap, parent: link.parent, count: new Map()})
    }
    return out
  })
  if (!scopes.some(map => map.size)) return null
  return (side, actor, index, skill, hits) => {
    const scope = scopes[side].get(actor)
    if (!scope || actor.skills[index] !== skill || !hits.length || !(skill.ratio > 0) ||
        skill.shield || skill.buffs?.length !== 0 ||
        !(skill.id === TACTIC && index === scope.parent && skill.enemyCount === 3 ||
          skill.id === BASIC && skill.enemyCount === 1)) return
    const seen = new Set()
    for (const h of hits) {
      const slot = h.slot, foe = teams[1-side][slot-1]
      // No claim about killing blows, shield-only hits, support recipients, or a
      // target declared but never hit. Never fabricate a replacement target.
      if (!Number.isSafeInteger(slot) || slot < 1 || slot > counts[1-side] ||
          foe?.slot !== slot || foe.gorilla !== false || !Number.isSafeInteger(foe.id) ||
          ![1,2,3].includes(heroes[foe.id]?.army) ||
          !Number.isFinite(h.damage) || !Number.isFinite(h.absorbed) || h.absorbed < 0 ||
          !(h.damage > h.absorbed) || !Number.isFinite(h.hpAfter) || h.hpAfter <= 0 ||
          seen.has(slot)) continue
      seen.add(slot)
      const ordinal = (scope.count.get(slot) ?? 0) + 1
      scope.count.set(slot, ordinal)
      h.swiftBurnCandidate = {
        markerId:BURN, requestedStacks:1, nominalDurationMs:10000,
        openingSquadStackLimit:scope.cap, candidateOrdinalForThisTarget:ordinal
      }
    }
  }
}
