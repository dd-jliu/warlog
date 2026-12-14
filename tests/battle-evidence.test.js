import { describe, expect, it } from 'vitest'
import { battleEvidence } from '../src/battle-evidence.js'

const sideOf = i => [1, 2].includes(i) ? 0 : [6, 7].includes(i) ? 1 : -1
const armyOf = id => ({ 1: 'missile', 2: 'air', 6: 'tank', 7: 'tank' })[id]
const countered = (a, b) => a === 'missile' && b === 'tank'
const hero = (id, hp) => ({ id, unitIndex: id, hp })
const report = actions => ({ sides: [{ heroes: [hero(1, 100), hero(2, 200)] }, { heroes: [hero(6, 90), hero(7, 120)] }], actions })
const hit = (time, casterIndex, index, damage, skillId = 80) => ({ time, casterIndex, skillId, targets: [{ index, damage }] })
const analyze = r => battleEvidence(r, sideOf, armyOf, countered)

describe('battle evidence', () => {
  it('finds a non-overlapping damage window and its most damaged target', () => {
    const r = analyze(report([hit(5000, 6, 1, 60), hit(6000, 6, 1, 30), hit(6500, 1, 6, 12), hit(21000, 1, 6, 20)]))
    const [first, second] = r.windows
    expect(first).toMatchObject({ side: 1, gap: 78, target: 1, skill: { id: 80, damage: 90 } })
    expect(second.start).toBeGreaterThanOrEqual(first.end)
    expect(r.suggestions[0]).toMatchObject({ index: 1, fraction: 1 })
    expect(r.suggestions[1]).toBeNull()
  })

  it('counts disadvantaged hits among damaging opposing hits with known types', () => {
    const r = analyze(report([hit(0, 1, 6, 50), hit(1000, 1, 7, 40),
      hit(1200, 1, 6, 0), hit(1400, 1, 2, 100), hit(1600, 6, 2, 30)]))
    expect(r.counterExamples[0]).toMatchObject({ caster: 1, known: 2, disadvantaged: 2 })
    expect(r.counterExamples[1]).toBeNull()
  })

  it('withholds swap suggestions when logs are truncated or no events exist', () => {
    expect(analyze({ ...report([hit(5000, 6, 1, 100)]), droppedActions: 1 }).suggestions).toEqual([null, null])
    expect(analyze(report([])).windows).toEqual([])
  })
})
