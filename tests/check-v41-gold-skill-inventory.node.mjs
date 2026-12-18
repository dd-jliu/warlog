import test from 'node:test'
import assert from 'node:assert/strict'
import { goldSkillInventory } from '../scripts/check-v41-gold-skill-inventory.mjs'

test('all twenty visible or promoted gold configurations and all compact rows are tracked', () => {
  const result = goldSkillInventory()
  assert.equal(result.heroes.length,20)
  assert.equal(result.totalRows,791)
  assert.equal(result.scheduledRows,87)
  assert.equal(new Set(result.heroes.map(h=>h.heroId)).size,20)
  for(const hero of result.heroes) {
    assert.ok(hero.lane)
    assert.equal(new Set(hero.skills.map(s=>s.skillId)).size,hero.skills.length)
    for(const skill of hero.skills) assert.ok(skill.status)
  }
  for(const heroId of [50023,50025])assert.ok(result.heroes.some(h=>h.heroId===heroId))
})
