import { removesOf, REMOVABLE_BUFF_IDS } from './skillremoves.js'

// The hand-written gate for buff removal (dispel).
//
// src/dict/skillremoves.js is generated evidence: it says which buff ids each wire effect row was
// seen removing in the corpus. This module is the switch: it lists the clauses that are actually
// enabled. The engine acts only on an id that is declared here AND present in the evidence for
// the same relation, so a clause whose evidence disappears stops working instead of guessing.
//
// The first increment enables exactly one clause: DVA's 501755 consuming one 501740 and one
// 501741 from itself per cast. Everything else in the 87-skill table stays off until the removed
// buffs are modelled (Murphy 500640/500641, Schuyler 501820/501821, Carlie 501921) and each clause
// has been reviewed on its own.

// Relations, as the corpus shows them: `self` is the caster, `own` is another unit of the
// caster's side, `enemy` is a unit of the other side.
export const REMOVAL_CLAUSES = [
  {
    effectId: 5017550,
    skillId: 501755,
    enabled: true,
    self: [501740, 501741],
    own: [],
    enemy: [500640, 500641],
    note: 'DVA 501755. Self half: the wire shows one 501740 and one 501741 removed from the caster ' +
      'on 965 of 1,021 casts, always together (docs/V41-REMOVAL-CENSUS.md). Enemy half: declared ' +
      'but inert, because 500640/500641 are never carried by the engine. ASSUMPTION: the enemy ' +
      'half is a dispel of the target\'s charge by the casting skill; the alternative reading is ' +
      'that the charge is consumed by the hit itself (1,721 of 1,721 corpus rows coincide with a ' +
      'same-millisecond, same attacker to same target hit carrying defense=true), which would ' +
      'make it a trigger of Murphy\'s type-20 charge and not a property of the 87 skills. The ' +
      'own-side cleanses of 501820/501821/501921 and DVA\'s own consumption are not affected by ' +
      'that alternative. The sporadic team cleanse of 501921 (3 of 1,021 casts here) is not ' +
      'declared and is not modelled.'
  }
]

// Buff ids whose carried entry may hold an instance list, and whose live instances are summed
// (additive) by the engine's live-effects reader. An id outside this set keeps the stock entry
// shape and the stock reader, whatever it carries.
export const REMOVAL_STACKING_IDS = new Set([501740, 501741])

// Grants that hand out instances under `dispelInstances`. `count` is the compiled buff's own
// count (501745 compiles 501740 with count 10); `cap` is the live ceiling.
// ASSUMPTION (cap): 10 live instances per id, from lw_buff max_level 10 on 501740/501741 and the
// corpus maximum of 10 live instances; a grant at the cap adds nothing (the alternative reading
// is a refresh). ASSUMPTION (pair): 501741 is granted and removed together with 501740, as the
// wire shows; 501741 has no effect the engine reads, so its instances carry an empty effect map.
export const REMOVAL_INSTANCE_GRANTS = [
  { skillId: 501745, ids: [501740, 501741], cap: 10 }
]

const clauseCache = new Map()

// The enabled clause for a casting skill, or null. Fails closed: the clause is returned only when
// the generated evidence has the clause's effect row, the effect row belongs to that skill, and
// every declared id is in the evidence for the same relation.
export function declaredRemovalClauseOf (skillId) {
  if (!Number.isSafeInteger(skillId)) return null
  if (clauseCache.has(skillId)) return clauseCache.get(skillId)
  const clause = REMOVAL_CLAUSES.find(c => c.enabled && c.skillId === skillId) ?? null
  let out = null
  if (clause) {
    const evidence = removesOf(skillId)
    const relationOk = relation => clause[relation].every(id => REMOVABLE_BUFF_IDS.has(id) && evidence?.[relation].includes(id))
    if (evidence && evidence.effectIds.includes(clause.effectId) && relationOk('self') && relationOk('own') && relationOk('enemy')) {
      out = Object.freeze({
        effectId: clause.effectId,
        skillId: clause.skillId,
        self: Object.freeze([...clause.self]),
        own: Object.freeze([...clause.own]),
        enemy: Object.freeze([...clause.enemy])
      })
    }
  }
  clauseCache.set(skillId, out)
  return out
}

const grantCache = new Map()

// The instance grant a casting skill makes, or null.
export function removalInstanceGrantOf (skillId) {
  if (!Number.isSafeInteger(skillId)) return null
  if (grantCache.has(skillId)) return grantCache.get(skillId)
  const grant = REMOVAL_INSTANCE_GRANTS.find(g => g.skillId === skillId) ?? null
  const out = grant && grant.ids.every(id => REMOVAL_STACKING_IDS.has(id)) ? grant : null
  grantCache.set(skillId, out)
  return out
}
