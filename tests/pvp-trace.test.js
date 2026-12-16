import { describe, expect, it } from 'vitest'
import { firstDivergence, indexReplay, shieldReversals, skillEvidence, validatePvP } from '../scripts/trace-pvp.mjs'

const action = (id, phase, time, targets, extra = {}) => ({
  id, phase, time, targets, casterIndex: 6, skillId: 502715, effectId: 5027151, ...extra
})
const target = (index, extra = {}) => ({ index, ...extra })

describe('offline PvP trace diagnostic', () => {
  it('joins distinct friendly and enemy effect branches without confusing a colliding periodic ID', () => {
    const ally = { effectId: 5027150 }
    const log = indexReplay([
      action(1, 1, 100, [target(6)], ally),
      action(2, 1, 100, [target(2), target(3)]),
      action(1, 3, 110, [target(6, { buffChanges: [{ buffId: 502715 }] })], ally),
      action(2, 6, 125, [target(2)], { bulletIndex: 9 }),
      action(2, 4, 140, [target(2, { damage: 4 })], { skillId: undefined, casterIndex: 8 }),
      action(2, 2, 150, [target(2, { damage: 18 })])
    ])
    expect(log.declarations.map(g => g.linked.map(a => [a.phase, a.bulletIndex]))).toEqual([
      [[3, null]], [[6, 9], [2, null]]
    ])
    expect(log.unmatched).toMatchObject([{ reason: 'periodic', row: { id: 2, casterIndex: 8, skillId: null } }])
    expect(skillEvidence(log, []).airspace502715).toMatchObject({
      distinctIdFriendlyEnemyPairs: 1, branchesByTargetKind: { friendly: 1, enemy: 1 },
      enemyDeclared: 2, enemyDirectPositive: 1
    })
  })

  it('keeps effect mismatches, missing declarations and ambiguous joins explicit', () => {
    const log = indexReplay([
      action(4, 1, 100, [target(2)]),
      action(4, 1, 101, [target(3)]),
      action(4, 2, 150, [target(2, { damage: 20 })]),
      action(4, 2, 155, [target(2, { damage: 19 })], { effectId: 88 }),
      action(4, 2, 156, [target(2, { damage: 17 })], { casterIndex: 7 }),
      action(4, 2, 157, [target(2, { damage: 18 })], { skillId: undefined })
    ])
    expect(log.declarations.every(g => g.linked.length === 0)).toBe(true)
    expect(log.unmatched.map(x => x.reason)).toEqual([
      'ambiguous-declaration', 'effect-mismatch', 'no-declaration', 'incomplete-key'
    ])
  })

  it('preserves omitted opening time, stable tie order and same-target multiplicity', () => {
    const skill = { skillId: 501555, effectId: 5015550 }
    const log = indexReplay([
      action(4, 1, undefined, [target(2), target(2)], { ...skill, order: 2 }),
      action(3, 1, 0, [target(1)], { ...skill, order: 1 }),
      action(4, 2, 150, [target(2, { damage: 9 }), target(2, { damage: 7 })], skill)
    ])
    expect(log.declarations.map(g => [g.declaration.id, g.declaration.timeMs])).toEqual([[3, 0], [4, null]])
    const [repeat] = skillEvidence(log, []).repeatedTargets501555
    expect(repeat.impact.targets.map(t => t.index)).toEqual([2, 2])
    expect(firstDivergence([repeat.impact], [{ ...repeat.impact, targets: [target(2)] }])).toMatchObject({
      ordinal: 1, differences: ['targets'], replay: { targets: [2, 2] }, simulated: { targets: [2] }
    })
    expect(firstDivergence([repeat.impact], [])).toMatchObject({ ordinal: 1, differences: ['missing row'] })
    expect(firstDivergence([repeat.impact], [repeat.impact])).toBeNull()
  })

  it('finds a strict shield-order inversion but does not skip an intervening shield observation', () => {
    const log = [
      action(1, 1, 100, [target(2)]), action(2, 1, 120, [target(2)]),
      action(2, 2, 140, [target(2, { damage: 25, shieldChange: 25, shieldTotal: 125 })]),
      action(1, 2, 160, [target(2, { damage: 10, shieldChange: 10, shieldTotal: 100 })])
    ]
    expect(shieldReversals(indexReplay(log))).toMatchObject([{
      targetIndex: 2, firstImpact: { id: 2, shieldTotal: 125 }, secondImpact: { id: 1, shieldTotal: 100 }
    }])
    const between = action(8, 4, 150, [target(2, { shieldChange: 1 })], { skillId: undefined })
    expect(shieldReversals(indexReplay([...log, between]))).toEqual([])
    expect(shieldReversals(indexReplay([...log.slice(0, -1), { ...log.at(-1), time: 5000 }]))).toEqual([])
  })

  it('rejects PvE and truncated or empty streams', () => {
    const replay = { sides: [{}, {}], droppedActions: 0, actions: [action(1, 1, 100, [])] }
    expect(() => validatePvP(replay)).not.toThrow()
    expect(() => validatePvP({ ...replay, sides: [{}, { npc: true, monster: 123 }] })).toThrow(/NPC\/monster/)
    expect(() => validatePvP({ ...replay, droppedActions: 1 })).toThrow(/truncated/)
    expect(() => validatePvP({ ...replay, actions: [] })).toThrow(/No action/)
  })
})
