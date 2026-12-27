import test from 'node:test'
import assert from 'node:assert/strict'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { heroSkills } from '../src/dict/heroskills.js'
import { skillOf } from '../src/skillmodel.js'
import { v41BasicStarCandidates } from '../src/sim41-basic-star-rules.js'
import { isTeslaLowStarReceipt } from '../src/sim41-tesla-low-star.js'
import { isTeslaChainLowStarReceipt, projectV41TeslaChainLowStar, teslaChainLowStarFactor, teslaChainLowStarNotes, hasTeslaChainFittedDamageModel } from '../src/sim41-tesla-chain-low-star.js'
import { simulationScheduleStatus, v41TeslaChainLowStarNotes } from '../src/sim41-basic-star-output.js'

const ids = [501600, 501601, 501602, 501603, 501604, 501605]
const caps = [1, 1, 5, 10, 20, 30]
const ranks = [1, 6, 11, 16, 21, 26]
const ratios = [1, 1.3, 1.7, 2.2, 2.85, 3.7]
const versions = ['v4', 'v4.1']
const FIVE_DR = 3.7
const FIVE_RATIO = 0.2994
const hero = (id, hp = 30_000_000, extra = {}) => ({
  id, hp, unitType: 1, weapon: 0, gear: [], effects: [{ effectId: 50015, value: 1000 }],
  skills: [], level: 150, star: 26, ...extra
})
const tesla = (i, extra = {}, rows = null) => ({
  ...hero(50016, 30_000_000, { star: ranks[i], ...extra }),
  skills: rows ?? [{ skillId: ids[i], skillLv: caps[i], slot: 1 }]
})
const lineup = (raw) => ({ heroes: [hero(50021), hero(50022), hero(50023), raw, hero(50025)] })
const defender = (dead = []) => ({
  heroes: [50006, 50007, 50008, 50013, 50014].map((id, i) => hero(id, dead.includes(i + 1) ? 0 : 30_000_000)),
  gorilla: { ...hero(1000000), unitType: 4 }
})
const run = (engineVersion, raw, cap = 25, dead = []) =>
  simulate4WithEngine(lineup(raw), defender(dead), { ...builtinModel4, seed: 981, cap }, 1, { engineVersion, trace: true })
const events = (result, id) => result.trace.filter(e => e.side === 0 && e.heroId === 50016 && e.skillId === id)
const timeline = (result, id) => events(result, id).map(e => [e.t, e.hits.map(h => h.slot)])
const receiptOf = (result, id) => result.engineExperiment?.applied?.find(
  r => r.kind === 'tesla-chain-low-star-normal' && r.skillId === id && r.side === 0)

test('no duplicate: the generic basic-star path and V4 never schedule 501600-501604', () => {
  assert.equal(v41BasicStarCandidates().filter(c => c.heroId === 50016).length, 0)
  for (const [i, id] of ids.entries()) {
    const compiled = lineUp4(lineup(tesla(i)))[3].skills.filter(s => s.id === id)
    assert.equal(compiled.length, i === 5 ? 1 : 0, String(id))
    for (const version of versions) {
      const result = run(version, tesla(i), 5)
      if (i === 5) {
        assert.deepEqual(timeline(result, id), [[1350, [1]], [2700, [1]], [4050, [1]]], version)
        assert.equal(receiptOf(result, id), undefined, version + ' ' + id)
      } else if (version === 'v4') {
        assert.deepEqual(timeline(result, id), [], String(id))
        assert.equal(receiptOf(result, id), undefined, version + ' ' + id)
      }
    }
  }
})

test('V4.1 projects every lower star tier with real damage on the declared 1350 ms clock', () => {
  const five = events(run('v4.1', tesla(5)), 501605)
  assert.equal(five[0].hits.length, 1)
  const fiveDamage = five[0].hits[0].damage
  assert.ok(fiveDamage > 0)
  for (const [i, id] of ids.entries()) {
    if (i === 5) continue
    const result = run('v4.1', tesla(i))
    const rows = events(result, id)
    assert.deepEqual(rows.slice(0, 3).map(e => e.t), [1350, 2700, 4050], String(id))
    for (const row of rows) {
      assert.equal(row.hits.length, 1, `${id} casts exactly one hit per dispatch`)
      assert.equal(row.hits[0].slot, 1, `${id} hits enemy slot 1 only`)
      assert.equal(row.hits[0].crit, false, `${id} casts no crit hit`)
      assert.ok(row.hits[0].damage > 0, `${id} deals real damage`)
    }
    assert.ok(Math.abs(rows[0].hits[0].damage / fiveDamage - ratios[i] / FIVE_DR) < 1e-12,
      `${id} damage scales by dr ${ratios[i]} / 3.7`)
    const receipt = receiptOf(result, id)
    assert.ok(receipt, String(id))
    assert.equal(isTeslaChainLowStarReceipt(receipt), true, String(id))
    assert.equal(receipt.skillId, id)
    assert.equal(receipt.star, i)
    assert.equal(receipt.skillLv, caps[i])
    assert.equal(receipt.slot, 4)
    assert.equal(receipt.weapon, 0)
    assert.equal(receipt.parentScheduled, true)
    assert.equal(receipt.donorRatio, FIVE_RATIO)
    assert.equal(receipt.clockMs, 1350)
    assert.equal(receipt.evidence, 'skill-table-estimate')
    assert.equal(receipt.reportVerified, false)
    assert.equal(receipt.sourceVersion, '1.0.328')
    assert.equal(receipt.damageRatioFactor, teslaChainLowStarFactor(id))
    assert.equal(receipt.damageRatioFactor, ratios[i] / FIVE_DR)
    assert.equal(receipt.damageRatio, FIVE_RATIO * (ratios[i] / FIVE_DR))
  }
})

test('the projection inherits the fitted donor row and adds no chain, fallback, buff, shield or Gorilla hit', () => {
  const raw = tesla(2), unit = lineUp4(lineup(raw))[3]
  const projected = projectV41TeslaChainLowStar(raw, unit, 3)
  assert.equal(projected.reason, null)
  const skill = projected.unit.skills.find(s => s.id === 501602)
  assert.deepEqual([skill.slots, skill.gorilla, skill.enemyCount, skill.rule ?? null], [{ 1: 7 }, 0, 1, null])
  assert.deepEqual([skill.at, skill.every, skill.buffs.length, skill.shield], [1350, 1350, 0, null])
  assert.equal(skill.ratio, FIVE_RATIO * 1.7 / FIVE_DR)
  for (const i of [0, 2, 4]) {
    const rows = events(run('v4.1', tesla(i)), ids[i])
    assert.ok(rows.length > 0)
    assert.ok(rows.every(row => row.hits.length === 1 && row.hits[0].slot === 1), String(ids[i]))
  }
  // No fallback is projected: with no living enemy in slot 1 the projected row
  // hits nobody, exactly as the fitted five-star row does.
  for (const dead of [[1], [1, 2]]) {
    const five = events(run('v4.1', tesla(5), 25, dead), 501605)
    const low = events(run('v4.1', tesla(2), 25, dead), 501602)
    assert.ok(five.length > 0 && low.length > 0, JSON.stringify(dead))
    assert.ok(five.every(row => row.hits.length === 0), 'five-star ' + JSON.stringify(dead))
    assert.ok(low.every(row => row.hits.length === 0), 'projected ' + JSON.stringify(dead))
    assert.equal(isTeslaChainLowStarReceipt(receiptOf(run('v4.1', tesla(2), 25, dead), 501602)), true)
  }
})

test('unverified weapons, ranks, levels, slots and competing parents abstain to the stock forecast', () => {
  const base = i => ({ raw: tesla(i), unit: lineUp4(lineup(tesla(i)))[3] })
  const reasonOf = (i, patch = {}, rows = null) => {
    const { raw, unit } = base(i)
    const source = rows ? { ...tesla(i, {}, rows) } : raw
    return projectV41TeslaChainLowStar({ ...source, ...patch }, unit, 3).reason
  }
  for (const bad of [1, 2, 9, 10, 30, -1, 1.5, '0', null, undefined, NaN]) {
    assert.equal(reasonOf(2, { weapon: bad }), 'unverified-tesla-chain-low-star-weapon', String(bad))
  }
  assert.equal(reasonOf(2, { star: 6 }), 'unverified-tesla-chain-low-star-rank')
  assert.equal(reasonOf(2, { star: 21 }), 'unverified-tesla-chain-low-star-rank')
  assert.equal(reasonOf(2, { star: undefined }), 'unverified-tesla-chain-low-star-rank')
  assert.equal(reasonOf(0, { star: 6 }), 'unverified-tesla-chain-low-star-rank')
  assert.equal(reasonOf(2, { level: 0 }), 'unverified-tesla-chain-low-star-actor')
  assert.equal(reasonOf(2, { level: undefined }), 'unverified-tesla-chain-low-star-actor')
  assert.equal(reasonOf(2, { hp: 0 }), 'unverified-tesla-chain-low-star-actor')
  assert.equal(reasonOf(2, {}, [{ skillId: 501602, skillLv: 6, slot: 1 }]), 'unverified-tesla-chain-low-star-skill-level')
  assert.equal(reasonOf(2, {}, [{ skillId: 501602, skillLv: 5, slot: 2 }]), 'unverified-tesla-chain-low-star-carry')
  assert.equal(reasonOf(2, {}, [{ skillId: 501602, skillLv: 5, slot: 1 }, { skillId: 501603, skillLv: 10, slot: 2 }]),
    'missing-or-competing-tesla-chain-low-star-parent')
  assert.equal(reasonOf(2, {}, [{ skillId: 501602, skillLv: 5, slot: 1 }, { skillId: 501605, skillLv: 30, slot: 2 }]),
    'missing-or-competing-tesla-chain-low-star-parent')
  assert.equal(reasonOf(2, {}, [{ skillId: 501602, skillLv: 5, slot: 1 }, { skillId: 501602, skillLv: 5, slot: 2 }]),
    'unverified-tesla-chain-low-star-carry')
  assert.equal(reasonOf(2, {}, [{ skillId: 501602, skillLv: 0, slot: 1 }]), 'unverified-tesla-chain-low-star-carry')
  assert.equal(reasonOf(2, {}, [{ skillId: 501602, skillLv: 5, slot: 1 }, { skillId: 999999, skillLv: 1, slot: 3 }]),
    'unverified-tesla-chain-low-star-carry')
  const { raw, unit } = base(2)
  assert.equal(projectV41TeslaChainLowStar(raw, { ...unit, skills: [{ id: 501605 }] }, 3).reason,
    'tesla-chain-low-star-parent-already-scheduled')
  assert.equal(projectV41TeslaChainLowStar(raw, { ...unit, skills: [{ id: 501603 }] }, 3).reason,
    'tesla-chain-low-star-parent-already-scheduled')
  const projected = projectV41TeslaChainLowStar(raw, unit, 3)
  assert.equal(projectV41TeslaChainLowStar(raw, projected.unit, 3).reason, 'tesla-chain-low-star-parent-already-scheduled')
  for (const [name, patch, rows] of [['weapon', { weapon: 1 }, null], ['rank', { star: 26 }, null],
    ['level', { level: 0 }, null], ['slot', {}, [{ skillId: 501602, skillLv: 5, slot: 2 }]]]) {
    const result = run('v4.1', tesla(2, patch, rows))
    assert.deepEqual(timeline(result, 501602), [], name)
    assert.equal(receiptOf(result, 501602), undefined, name)
  }
})

test('EW1 boundary: every positive weapon abstains, a carried 501640 family abstains, five-star rows are unchanged', () => {
  for (const weapon of [1, 2, 9, 10, 20, 30]) {
    const result = run('v4.1', tesla(2, { weapon }))
    assert.deepEqual(timeline(result, 501602), [], `weapon ${weapon}`)
    assert.equal(receiptOf(result, 501602), undefined, `weapon ${weapon}`)
  }
  for (const skillId of [501640, 501642, 501645]) {
    const raw = tesla(2, {}, [{ skillId: 501602, skillLv: 5, slot: 1 }, { skillId, skillLv: 30, slot: 2 }])
    const out = projectV41TeslaChainLowStar(raw, lineUp4(lineup(raw))[3], 3)
    assert.equal(out.reason, 'missing-or-competing-tesla-chain-low-star-parent', `${skillId} weapon 0`)
    assert.equal(out.receipt, null)
    assert.deepEqual(timeline(run('v4.1', raw), 501602), [], `${skillId} weapon 0`)
    for (const weapon of [1, 30]) {
      const armed = tesla(2, { weapon }, [{ skillId: 501602, skillLv: 5, slot: 1 }, { skillId, skillLv: 30, slot: 2 }])
      const armedOut = projectV41TeslaChainLowStar(armed, lineUp4(lineup(armed))[3], 3)
      assert.equal(armedOut.reason, 'unverified-tesla-chain-low-star-weapon', `${skillId} weapon ${weapon}`)
      assert.equal(armedOut.receipt, null)
      assert.deepEqual(timeline(run('v4.1', armed), 501602), [], `${skillId} weapon ${weapon}`)
    }
  }
  for (const version of versions) {
    assert.deepEqual(timeline(run(version, tesla(5)), 501605).slice(0, 3), [[1350, [1]], [2700, [1]], [4050, [1]]], version)
    assert.deepEqual(timeline(run(version, tesla(5, { weapon: 1 }, [{ skillId: 501645, skillLv: 30, slot: 1 }])), 501645).slice(0, 3),
      [[1350, [2]], [2700, [1]], [4050, [6]]], version)
  }
})

test('the 501610 base tactic projection is untouched and coexists with the base normal at weapon 0', () => {
  const both = tesla(3, {}, [{ skillId: 501603, skillLv: 10, slot: 1 }, { skillId: 501613, skillLv: 10, slot: 2 }])
  const result = run('v4.1', both)
  assert.deepEqual(timeline(result, 501603).slice(0, 3), [[1350, [1]], [2700, [1]], [4050, [1]]])
  assert.deepEqual(events(result, 501613).map(e => e.t), [10000, 20000])
  const applied = result.engineExperiment?.applied ?? []
  const chain = applied.find(r => r.kind === 'tesla-chain-low-star-normal' && r.skillId === 501603)
  const tactic = applied.find(r => r.kind === 'tesla-low-star-tactic' && r.skillId === 501613)
  assert.ok(chain && isTeslaChainLowStarReceipt(chain))
  assert.ok(tactic && isTeslaLowStarReceipt(tactic))
  const alone = run('v4.1', tesla(3, {}, [{ skillId: 501613, skillLv: 10, slot: 2 }]))
  assert.deepEqual(events(alone, 501613).map(e => e.t), [10000, 20000])
  assert.equal(receiptOf(alone, 501603), undefined)
  for (const version of versions) {
    assert.deepEqual(events(run(version, tesla(5, {}, [{ skillId: 501615, skillLv: 30, slot: 2 }])), 501615).map(e => e.t),
      [9090, 19090], version)
  }
})

test('the receipt rejects forged skill, tier, level, weapon, ratio, clock and provenance fields', () => {
  const raw = tesla(3), unit = lineUp4(lineup(raw))[3]
  const out = projectV41TeslaChainLowStar(raw, unit, 3)
  assert.equal(out.reason, null)
  const valid = { side: 0, ...out.receipt }
  assert.equal(valid.kind, 'tesla-chain-low-star-normal')
  assert.equal(isTeslaChainLowStarReceipt(valid), true)
  for (const patch of [
    { kind: 'tesla-low-star-tactic' }, { kind: 'basic-star-addition' },
    { skillId: 501605 }, { skillId: 501640 }, { skillId: 501610 }, { star: 4 }, { star: 5 },
    { skillLv: 11 }, { skillLv: 0 }, { skillLv: 1.5 },
    { side: 2 }, { side: '0' }, { slot: 0 }, { slot: 6 }, { slot: 4.5 },
    { weapon: 1 }, { weapon: 9 }, { weapon: -1 }, { weapon: 1.5 }, { weapon: '0' }, { weapon: undefined },
    { parentScheduled: false }, { parentScheduled: undefined },
    { damageRatioFactor: 99 }, { damageRatio: FIVE_RATIO * 99 }, { damageRatio: FIVE_RATIO },
    { donorRatio: 0.2995 }, { clockMs: 9090 }, { clockMs: 10000 },
    { evidence: 'report-verified' }, { reportVerified: true }, { sourceVersion: '1.0.329' },
    { sourceNote: 'forged' }, { sourceNote: undefined }
  ]) assert.equal(isTeslaChainLowStarReceipt({ ...valid, ...patch }), false, JSON.stringify(patch))
  assert.equal(isTeslaChainLowStarReceipt(null), false)
  assert.equal(isTeslaChainLowStarReceipt(undefined), false)
})

test('declared dictionary rows, the normal-attack classification and the narrow donor sample are pinned', () => {
  const source = heroSkills[50016].skills
  const rowOf = id => source.find(s => s.id === id)
  for (const [i, id] of ids.entries()) {
    const r = rowOf(id)
    assert.equal(r.g, 501600)
    assert.equal(r.s ?? 0, i)
    assert.equal(r.nr, ranks[i])
    assert.equal(r.ml, caps[i])
    assert.equal(r.dr, ratios[i])
    assert.equal(r.na, 1, `${id} is the normal attack`)
    assert.equal(r.at, 1)
    assert.equal(r.iv, 1350)
    assert.equal(r.cd, 1350)
    assert.equal(r.rg, 40)
    assert.equal(r.pr, 1)
    assert.equal(r.dt, 2)
    assert.equal(r.oc, '1')
    for (const key of ['bf', 'bc', 'bp', 'tt', 'tp', 'tg', 'pv', 'pp', 'pc', 'pn', 'tc', 'ob', 'ap', 'apt', 'cc', 'ci', 'op', 'fc', 'dp'])
      assert.equal(r[key], undefined, `${id} declares no ${key}`)
    if (i < 5) assert.equal(hasTeslaChainFittedDamageModel(id), false, `${id} has no fitted damage model`)
  }
  const measured = skillOf(501605)
  assert.deepEqual(measured.heroes, [50016])
  assert.equal(measured.casts, 7)
  assert.equal(measured.casters, 1)
  assert.equal(measured.hits, 6)
  assert.equal(measured.castsWithDamage, 6)
  assert.equal(measured.intervalMs, 1350)
  assert.equal(measured.firstCastMs, 1350)
  assert.deepEqual(measured.damageOverAttack, { n: 6, p25: 0.2994, median: 0.2994, p75: 0.2994 })
  assert.deepEqual(measured.enemyTargets, { 1: 7 })
  assert.deepEqual(measured.enemySlots, { 1: 7 })
  assert.equal(measured.targetRule, null)
  assert.deepEqual(measured.buffs, {})
  assert.equal(hasTeslaChainFittedDamageModel(501605), true)
  const receipt = projectV41TeslaChainLowStar(tesla(3), lineUp4(lineup(tesla(3)))[3], 3).receipt
  for (const limit of ['7 casts from 1 caster with 6 damaging hits', 'enemy slot 1 only',
    'no chain, bounce, packet or marker is projected', 'hits nobody exactly as the fitted 501605 row does',
    'requires weapon 0', 'Skill-table estimate, not report-confirmed.'])
    assert.ok(receipt.sourceNote.includes(limit), limit)
})

test('teslaChainLowStarFactor returns the declared dr ratios and nothing else', () => {
  for (const [i, id] of ids.entries()) {
    if (i === 5) { assert.equal(teslaChainLowStarFactor(id), null); continue }
    assert.ok(Math.abs(teslaChainLowStarFactor(id) - ratios[i] / FIVE_DR) < 1e-15, String(id))
  }
  assert.equal(teslaChainLowStarFactor(501640), null)
  assert.equal(teslaChainLowStarFactor(999), null)
})

test('rule notes and schedule status surface the projected normal in every language', () => {
  const result = run('v4.1', tesla(3))
  const receipt = receiptOf(result, 501603)
  assert.ok(receipt)
  const expected = {
    en: ['A Tesla', 'Lightning Chain', 'Star 3 base normal attack (skill Lv.10): 59.46%', 'Fixed star-tier reference value'],
    de: ['A Tesla', 'Kettenblitz', 'Standardangriff mit 3 Sternen (Skill-Stufe 10): 59.46 %', 'Fester Sternen-Referenzwert'],
    zh: ['A 特斯拉', '闪电链接', '3星基础普攻（技能等级10）：五星伤害系数的59.46%', '固定星级参考值']
  }
  for (const lang of ['en', 'zh', 'de']) {
    const lines = v41TeslaChainLowStarNotes([receipt], lang)
    assert.equal(lines.length, 1, lang)
    for (const part of expected[lang]) assert.ok(lines[0].includes(part), `${lang}: ${part} in ${lines[0]}`)
    assert.ok(!lines[0].includes('base tactic') && !lines[0].includes('Basistaktik') && !lines[0].includes('基础战技'),
      `${lang} must not call it a tactic: ${lines[0]}`)
  }
  assert.equal(v41TeslaChainLowStarNotes([receipt], 'fr').length, 1)
  assert.equal(teslaChainLowStarNotes([receipt], 'en')[0], v41TeslaChainLowStarNotes([receipt], 'en')[0])
  for (const bad of [{ kind: 'williams-low-star-normal' }, { weapon: 1 }, { clockMs: 9090 }, { sourceNote: 'forged' }]) {
    assert.equal(v41TeslaChainLowStarNotes([{ ...receipt, ...bad }], 'en').length, 0, JSON.stringify(bad))
  }
  const status = simulationScheduleStatus([lineup(tesla(3)).heroes, defender().heroes],
    { effective: 'v4.1', applied: [receipt] })
  assert.equal(status[0][3].scheduled, true)
  assert.deepEqual(status[0][3].omitted, [])
})
