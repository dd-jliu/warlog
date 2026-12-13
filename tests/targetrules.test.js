import { describe, it, expect } from 'vitest'
import { targetRules, pickTarget } from '../src/targetrules.js'

const ctx = (alive, attack = {}, hp = {}) => ({ alive, attack, hp })

describe('target rules', () => {
  it('takes the first living slot of the front row', () => {
    expect(pickTarget(targetRules['front row'], 1, ctx([1, 2, 3, 4, 5]))).toBe(1)
    expect(pickTarget(targetRules['front row'], 1, ctx([2, 3, 4, 5]))).toBe(2)
    expect(pickTarget(targetRules['back row'], 1, ctx([1, 2, 3, 4, 5]))).toBe(3)
    expect(pickTarget(targetRules['highest slot'], 1, ctx([1, 2, 4]))).toBe(4)
  })

  it('follows the position of the caster', () => {
    expect(pickTarget(targetRules['own slot'], 4, ctx([1, 2, 3, 4, 5]))).toBe(4)
    expect(pickTarget(targetRules['own slot'], 4, ctx([1, 2, 3, 5]))).toBe(1)
    expect(pickTarget(targetRules['mirrored slot'], 2, ctx([1, 2, 3, 4, 5]))).toBe(4)
    expect(pickTarget(targetRules['odd 1 / even 2'], 5, ctx([1, 2, 3, 4, 5]))).toBe(1)
    expect(pickTarget(targetRules['odd 1 / even 2'], 4, ctx([1, 2, 3, 4, 5]))).toBe(2)
    expect(pickTarget(targetRules['left 3 -> 1, right 2 -> 2'], 5, ctx([1, 2, 3, 4, 5]))).toBe(2)
    expect(pickTarget(targetRules['left 3 -> 1, right 2 -> 4'], 5, ctx([1, 2, 3, 4, 5]))).toBe(4)
  })

  it('reads the attributes of the living enemies', () => {
    const c = ctx([1, 2, 3], { 1: 10, 2: 30, 3: 20 }, { 1: 500, 2: 100, 3: 300 })
    expect(pickTarget(targetRules['highest attack'], 1, c)).toBe(2)
    expect(pickTarget(targetRules['lowest attack'], 1, c)).toBe(1)
    expect(pickTarget(targetRules['highest hit points'], 1, c)).toBe(1)
    expect(pickTarget(targetRules['lowest hit points'], 1, c)).toBe(2)
  })

  it('picks nothing when no enemy hero is alive', () => {
    expect(pickTarget(targetRules['front row'], 1, ctx([]))).toBeUndefined()
  })
})
