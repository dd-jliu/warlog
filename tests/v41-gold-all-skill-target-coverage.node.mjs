import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { heroSkills } from '../src/dict/heroskills.js'

const roster = new Map([
  ['tanks', [50006, 50007, 50008, 50009, 50010]],
  ['aircraft', [50017, 50018, 50019, 50020, 50021]],
  ['missiles', [50013, 50014, 50015, 50016, 50022]],
  ['promoted', [50026, 50027]],
])
const expectedTotals = { tanks: [53, 213], aircraft: [55, 225], missiles: [52, 232], promoted: [8, 48] }
const tables = {
  tanks: '../docs/v41-gold-targets/tanks.md',
  aircraft: '../docs/V41-AIRCRAFT-ALL-SKILL-TARGETS.md',
  missiles: '../docs/v41-gold-targets/missiles.md',
  promoted: '../docs/V41-PROMOTED-ALL-SKILL-TARGETS.md',
}
const idCell = /^\|\s*\x60(\d{6})\x60[^|]*\|/
const skillId = /\b\d{6}\b/g

function variants(cell) {
  // Accept explicit IDs or inclusive full-ID ranges. No implicit group expansion
  // is allowed: an individual source variant must be led into the audit.
  let tail = cell
  const result = []
  for (const [range, left, right] of cell.matchAll(/\b(\d{6})\s*(?:-|–|—|\.\.)\s*(\d{6})\b/g)) {
    const a=Number(left), b=Number(right)
    assert.ok(a <= b && b-a <= 40, `Invalid range ${range}`)
    for(let id=a; id<=b; id++) result.push(id)
    tail=tail.replace(range,'')
  }
  for(const id of tail.match(skillId) ?? []) result.push(Number(id))
  return [...new Set(result)].sort((a,b)=>a-b)
}

for (const [lane, ids] of roster) {
  test(`${lane}: every source skill family and variant appears exactly once in the audit`, () => {
    const contents = readFileSync(new URL(tables[lane], import.meta.url), 'utf8')
    const groups = new Map()
    for (const id of ids) {
      for (const row of heroSkills[id].skills) {
        if (!groups.has(row.g)) groups.set(row.g, [])
        groups.get(row.g).push(row.id)
      }
    }
    const seen = new Set()
    let count = 0
    for (const line of contents.split(/\r?\n/)) {
      const match = idCell.exec(line)
      if (!match) continue
      const group = Number(match[1])
      assert.ok(groups.has(group), `Unexpected ${lane} family ${group}`)
      assert.ok(!seen.has(group), `Duplicate ${lane} family ${group}`)
      seen.add(group)
      const fields = line.split('|')
      const rankCell = lane === 'aircraft' ? fields[1].split('·').at(-1) : fields[2]
      const exact = variants(rankCell ?? '')
      const expected = [...groups.get(group)].sort((a,b)=>a-b)
      assert.deepEqual(exact, expected, `${group}: variants column differs from the checked-in catalog`)
      assert.ok(fields.slice(3).filter(s=>s.trim()).length >= 2, `${group}: missing audit evidence fields`)
      count += exact.length
    }
    assert.deepEqual([...seen].sort(), [...groups.keys()].sort())
    assert.deepEqual([seen.size, count], expectedTotals[lane])
  })
}

test('the four lanes cover only the requested 17 gold heroes, 168 families and 718 definitions', () => {
  const ids = [...roster.values()].flat()
  assert.equal(new Set(ids).size, 17)
  assert.deepEqual(Object.values(expectedTotals).reduce((a,b)=>[a[0]+b[0],a[1]+b[1]],[0,0]), [168,718])
  assert.deepEqual(Object.keys(tables), [...roster.keys()])
})
