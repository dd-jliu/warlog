// Tech input receipt: display evidence only.
//
// This module answers one question about a pair of sides and changes nothing about a fight:
// which technology (科技) effect ids the engine reads off the sides it was given, with which
// values, and which technology ids the side carries that the engine leaves alone - each with
// the reason it is left alone. It never multiplies a damage number, never samples a target,
// never touches the simulation's RNG, and never changes the shape of any key a result already
// has. A skipped id is reported as skipped: nothing in this file says an unmodelled technology
// bonus is in effect.
//
// What "read" means here is measured, not assumed: the engine reads a hero's troop-type attack
// boost (75153/75154/75155) through `staticFields` in src/sim4.js and a unit's Reduce Damage
// Taken (76050) through `resistOf` in src/scalemodel.js, both from the unit effect list - the
// account's complete state, which folds technology together with every other source. The values
// in `read` are therefore the unit effect values, not the technology-only share.
//
// What "skipped" means: the side's `scienceEffects` rows (the technology the account
// researched) whose id no unit on the side reads. Those values are the technology-only values.
// The classification table below is transcribed from WL-TECH-RESEARCH-20261231-REPORT.md
// sections 2 and 6; an id the table does not know is reported as unclassified, never guessed.
//
// The switch is strict: only `opts.techInputNote === true` produces a receipt.

import { heroArmy } from './lookup.js'
import { heroesOf } from './sim.js'
import { buffName } from './buffs.js'
import { REDUCE_TAKEN } from './scalemodel.js'

const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : 0)

// The troop-type hero attack boost the engine reads, by the troop type it gives a hero. The
// audit (scripts/tech-audit.mjs) and the receipt tests check this table against what lineUp4
// actually reads, so a change in the engine shows up as a mismatch instead of a stale note.
export const TECH_TROOP_BOOST = Object.freeze({ tank: 75153, missile: 75154, air: 75155 })

// Channel codes. `engine`: read by the engine today. T1/T2/T3/T4: the research report's
// channels, none of which is modelled. The rest are the report's "not modelled" and
// "non-combat" rows.
export const TECH_CHANNELS = Object.freeze([
  'engine', 'T1', 'T2', 'T3', 'defense', 'not-modelled', 'non-combat', 'non-pvp', 'unclassified'
])

const row = (channel, reason, troop = null) => Object.freeze({ channel, reason, troop })

const ENGINE_ROW = row('engine', '引擎已读该 id（单位 effect 列表）')
const T1 = reason => row('T1', '语义未决：T1 增伤（未建模）' + reason)
const T2 = reason => row('T2', '语义未决：T2 减伤（未建模）' + reason)
const T3 = row('T3', 'T3 生命：50014 已随语境节点变化，不动')
const DEFENSE = row('defense', '语义未决：防御加成是否已在 50017 里（引擎读 50017，不读该 id）')
const NOT_MODELLED = row('not-modelled', '引擎不读该 id（不建模：士兵属性 / 结算）')
const TRUCK = row('not-modelled', '引擎不读该 id（不建模：货车单位）')
const NON_COMBAT = row('non-combat', '非战斗项')
const NON_PVP = row('non-pvp', '非战斗项（对怪加成，PvP 不适用）')

// The 78 technology effect ids the research report found in the corpus, with the channel the
// report assigns to each. Ids outside this table are not silently filed under any channel.
export const TECH_EFFECT_CLASS = Object.freeze({
  // Read by the engine (unit effect list).
  75153: ENGINE_ROW, 75154: ENGINE_ROW, 75155: ENGINE_ROW, 76050: ENGINE_ROW,
  // T1: damage dealt. Whether any of it is already inside 50015 is undecided (question 1).
  75150: T1(''), 75156: T1(''),
  75166: T1('，本兵种'), 75167: T1('，本兵种'), 75168: T1('，本兵种'),
  75172: T1('，PvP 攻方节点'), 75173: T1('，PvP 守方节点'),
  75159: T1('，攻城节点'), 75152: T1('，守城节点'),
  75950: T1(''), 75954: T1(''), 75955: T1(''),
  75957: T1('，本兵种'), 75958: T1('，本兵种'), 75959: T1('，本兵种'),
  75962: T1('，本兵种协同'), 75963: T1('，本兵种协同'), 75964: T1('，本兵种协同'),
  75965: T1('，本兵种精通'), 75966: T1('，本兵种精通'), 75967: T1('，本兵种精通'),
  // T2: damage taken. How it stacks with 76050 / 76150 is undecided (question 5).
  76151: T2('，本兵种'), 76152: T2('，本兵种'), 76153: T2('，本兵种'),
  // T3: hit points. 50014 already moves with the context nodes; left alone.
  75050: T3, 75052: T3, 75053: T3, 75054: T3, 75055: T3, 75056: T3, 75059: T3,
  75066: T3, 75067: T3, 75068: T3, 75072: T3, 75073: T3,
  // Defense panel ids: the engine reads 50017, not these.
  75250: DEFENSE, 75252: DEFENSE, 75253: DEFENSE, 75254: DEFENSE, 75255: DEFENSE, 75256: DEFENSE,
  75259: DEFENSE, 75266: DEFENSE, 75267: DEFENSE, 75268: DEFENSE, 75272: DEFENSE, 75273: DEFENSE,
  // Not modelled: soldier attributes, settlement, trucks.
  50058: NOT_MODELLED, 50059: NOT_MODELLED, 50065: NOT_MODELLED, 50067: NOT_MODELLED,
  50069: NOT_MODELLED, 50076: NOT_MODELLED, 50077: NOT_MODELLED, 50078: NOT_MODELLED,
  50150: NOT_MODELLED, 75350: TRUCK, 75351: TRUCK,
  // Non-combat.
  50080: NON_COMBAT, 50144: NON_COMBAT, 50145: NON_COMBAT, 50146: NON_COMBAT,
  71000: NON_COMBAT, 71014: NON_COMBAT, 71018: NON_COMBAT, 71019: NON_COMBAT, 71020: NON_COMBAT,
  71030: NON_COMBAT, 71031: NON_COMBAT, 71032: NON_COMBAT, 90105: NON_COMBAT,
  // Monster-only rows: not a PvP input.
  75956: NON_PVP, 76056: NON_PVP
})

const UNCLASSIFIED = Object.freeze({ channel: 'unclassified', reason: '引擎不读该 id（未分类）', troop: null })

export const techEffectClass = id => TECH_EFFECT_CLASS[id] || UNCLASSIFIED

// The technology rows a side carries, as id -> { value, rows, rowsWithoutValue }. Rows without a
// numeric value contribute nothing to `value`; `rowsWithoutValue` keeps them visible. A value
// that is absent stays absent (null) when no row has one.
export function techRowsOf(side) {
  const out = new Map()
  for (const e of Array.isArray(side?.scienceEffects) ? side.scienceEffects : []) {
    if (!e || typeof e.id !== 'number') continue
    let r = out.get(e.id)
    if (!r) out.set(e.id, r = { id: e.id, value: 0, rows: 0, rowsWithoutValue: 0, hasValue: false })
    r.rows++
    if (typeof e.val === 'number' && Number.isFinite(e.val)) { r.value += e.val; r.hasValue = true }
    else r.rowsWithoutValue++
  }
  return out
}

// What the engine reads off one unit's effect list that is a technology id: its troop-type
// attack boost (only a hero has a troop type) and Reduce Damage Taken. `slot` is the hero's
// 1-based position; the Gorilla has no troop type and no slot.
function readOf(unit, kind, slot, heroId) {
  const out = []
  const army = kind === 'hero' ? heroArmy(heroId) : null
  const boostId = army ? TECH_TROOP_BOOST[army] : null
  for (const e of Array.isArray(unit?.effects) ? unit.effects : []) {
    if (!e) continue
    if (boostId != null && e.effectId === boostId) {
      out.push({ id: e.effectId, name: buffName(e.effectId), value: num(e.value), unit: kind, slot, heroId, where: 'staticFields' })
    } else if (e.effectId === REDUCE_TAKEN) {
      out.push({ id: e.effectId, name: buffName(e.effectId), value: num(e.value), unit: kind, slot, heroId, where: 'resistOf' })
    }
  }
  return out
}

// One side's receipt: `read` (what the engine takes from the unit effect lists) and `skipped`
// (the side's technology ids no unit on the side reads, with the reason). The drone record
// carries no effect list, so the drone contributes nothing to `read`.
export function techSideReceipt(side) {
  const read = []
  heroesOf(side).forEach((hero, k) => { read.push(...readOf(hero, 'hero', k + 1, hero?.id)) })
  if (side?.gorilla && typeof side.gorilla === 'object') read.push(...readOf(side.gorilla, 'gorilla', null, side.gorilla.id))
  const readIds = new Set(read.map(r => r.id))
  const skipped = []
  for (const r of techRowsOf(side).values()) {
    if (readIds.has(r.id)) continue
    const cls = techEffectClass(r.id)
    let reason = cls.reason
    if (cls.channel === 'engine') {
      reason = r.id === REDUCE_TAKEN ? '引擎不读该 id（本 side 无单位携带该效果）' : '引擎不读该 id（本 side 无对应兵种英雄）'
    }
    skipped.push({
      id: r.id,
      name: buffName(r.id),
      value: r.hasValue ? r.value : null,
      rows: r.rows,
      rowsWithoutValue: r.rowsWithoutValue,
      channel: cls.channel,
      reason
    })
  }
  // By id, so the note does not depend on the order the report's rows arrive in.
  skipped.sort((a, b) => a.id - b.id)
  return { read, skipped }
}

// The receipt of a pair of sides, or null unless it is switched on strictly.
export function techReceipt(sides, enabled) {
  if (enabled !== true) return null
  return [0, 1].map(j => techSideReceipt(Array.isArray(sides) ? sides[j] : undefined))
}

// Attach the receipt to a finished result as one added key, `techInputReceipt`. Only a strict
// `opts.techInputNote === true` adds it; every other value (including a truthy non-true one)
// returns the result itself, untouched. No existing key is read, rewritten or reordered.
export function withTechInputReceipt(result, sides, opts) {
  if (opts?.techInputNote !== true) return result
  if (result === null || typeof result !== 'object') return result
  return { ...result, techInputReceipt: techReceipt(sides, true) }
}
