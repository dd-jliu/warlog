import { describe, it, expect } from 'vitest'
import { castIntervalOf } from '../src/castinterval.js'
import { castInterval } from '../src/dict/castinterval.js'
import { skillModel } from '../src/dict/skillmodel.js'
import { loadoutOf } from '../src/sim4.js'

const ids = Object.keys(skillModel).map(Number)
const repeating = ids.filter(id => skillModel[id].intervalMs > 0)

describe('the interval a skill repeats on', () => {
  it('covers every skill the log has seen repeat', () => {
    expect(repeating.length).toBeGreaterThan(0)
    for (const id of repeating) expect(castIntervalOf(id), String(id)).not.toBeNull()
  })

  it('gives every entry a positive interval and a source it knows', () => {
    for (const [id, entry] of Object.entries(castInterval)) {
      expect(Number.isFinite(entry[0]) && entry[0] > 0, id).toBe(true)
      expect(['table', 'log']).toContain(entry[1])
    }
  })

  it('keeps the interval the log shows when it is the same in every report', () => {
    for (const [id, entry] of Object.entries(castInterval)) {
      if (entry[1] === 'log') expect(entry[0], id).toBe(skillModel[id].intervalMs)
    }
    // The skill the rule was checked on: the table declares 10000, every report shows 9090.
    expect(castIntervalOf(502155)).toEqual({ ms: 9090, from: 'log' })
  })

  it('takes the interval the table declares when the log moves', () => {
    // The table declares 1000; the log shows 674, 746 and 1000 depending on the report.
    expect(castIntervalOf(502245)).toEqual({ ms: 1000, from: 'table' })
  })

  it('casts a skill on the interval the dictionary gives', () => {
    const hero = skillModel[502155].heroes[0]
    const [skill] = loadoutOf({ id: hero, skills: [{ skillId: 502155 }] })
    expect(skill.every).toBe(9090)
    // The log still says when the first cast goes off.
    expect(skill.at).toBe(skillModel[502155].intervalMs)
  })

  it('leaves a skill the log never caught twice a one-off', () => {
    const once = ids.find(id => !(skillModel[id].intervalMs > 0))
    expect(castIntervalOf(once)).toBeNull()
  })
})
