import { describe, expect, it } from 'vitest'
import { protectionEvidence } from '../src/protection-evidence.js'

const sideOf = i => i >= 1 && i <= 5 ? 0 : i >= 6 && i <= 10 ? 1 : -1
const event = (time, casterIndex, skillId, target) => ({ time, casterIndex, skillId, targets: [{ index: 3, ...target }] })
const change = (buffId, effectId = 76050, duration = '4000') => ({
  buffId, buffDuration: duration, effectChanges: [{ effectId, value: 0.2 }]
})
const grant = (time, caster, skill, ...buffChanges) => event(time, caster, skill, { buffChanges })
const hit = (time, damage = 100) => event(time, 6, 90, { damage })
const run = actions => protectionEvidence({ actions }, [{ start: 0, end: 5 }], sideOf)

describe('protection evidence', () => {
  it('attributes overlapping protection without counting a skill twice per hit', () => {
    const rows = run([hit(3000), grant(1000, 1, 21, change(1), change(2)), grant(2000, 2, 22, change(3))])
    expect(rows).toHaveLength(2)
    expect(rows[0]).toMatchObject({ caster: 1, skillId: 21, target: 3, hits: 1, loggedDamage: 100 })
    expect(rows[1]).toMatchObject({ caster: 2, skillId: 22, target: 3, hits: 1, loggedDamage: 100 })
  })

  it('excludes hits at application or expiry and after explicit removal', () => {
    expect(run([grant(1000, 1, 21, change(1, 76050, '1000')), hit(1000), hit(2000)])).toEqual([])
    expect(run([grant(1000, 1, 21, change(1)), grant(1500, 1, 21, { buffId: 1, remove: true }), hit(2500)])).toEqual([])
  })

  it('skips unknown effects and durations, and does not keep a superseded source', () => {
    const rows = run([
      grant(1000, 1, 21, change(1), change(4, 75950), change(5, 76050, '0')),
      grant(1500, 2, 22, change(1)), hit(2500)
    ])
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ caster: 2, skillId: 22, hits: 1 })
  })
})
