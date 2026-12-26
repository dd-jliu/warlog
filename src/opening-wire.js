// Evidence from the original in-memory packet only. No normalized fallback,
// JSON persistence, or inference that the game exported every modifier.
const originals = new WeakMap()
// Independent, actor-local EW admission evidence from normal and enhanced decodes.
const ewOpenings = new WeakMap()
const tenRegularLevels = new WeakMap()
const originalActorLevels = new WeakMap()
const originalOpeningHps = new WeakMap()
const fields = {
  '.protobuf.LwBattleReport': { 1: 0, 2: 0, 6: 2, 8: 2, 20: 0 },
  '.protobuf.LwBattlePlayerStat': { 1: 2 },
  '.protobuf.LwBattleUnit': { 1: 0, 2: 0, 3: 0, 5: 2, 6: 2, 9: 0, 10: 0, 16: 0, 18: 0, 20: 0, 25: 0 },
  '.protobuf.BattleEffectInfo': { 1: 0, 2: 5 },
  '.protobuf.HeroSkillInfoProto': { 1: 0, 2: 0, 3: 0 }
}
const containers = {
  '.protobuf.LwBattleReport': [6, 8],
  '.protobuf.LwBattleUnit': [5, 6]
}

export function openingWireObserver(full = true) {
  const seen = new WeakMap()
  return {
    observe(object, type, tag, raw, value, within) {
      // Do not allow an oversized tag or an out-of-bounds read anywhere in
      // an observed message to masquerade as an ordinary tracked field.
      const spec = fields[type]
      if (!spec) return
      const validTag = tag > 0n && tag <= 0xffffffffn
      const number = validTag ? Number(tag >> 3n) : -1
      if (validTag && within && !Object.hasOwn(spec, number)) return
      if(!full && type === ".protobuf.BattleEffectInfo")return
      let record = seen.get(object)
      if (!record) seen.set(object, record = new Map())
      if (!validTag || !within) { record.set(-1, true); return }
      const wire = Number(tag & 7n)
      const isList = containers[type]?.includes(number) === true
      const previous = record.get(number)
      if (!isList && previous) {
        record.set(number, { status: 'duplicate' })
        return
      }
      const valid = wire === spec[number] && (wire !== 0 ||
        (typeof raw === 'bigint' && raw >= 0n && raw <= (type === '.protobuf.LwBattleReport' && number === 1
          ? 0x7fffffffffffffffn : type === '.protobuf.LwBattleUnit' && number === 9 ? BigInt(Number.MAX_SAFE_INTEGER) : 0x7fffffffn))) &&
        (wire !== 5 || Number.isFinite(value))
      record.set(number, isList
        ? (previous === 'invalid' || !valid ? 'invalid' : 'present')
        : valid ? { status: 'present', ...(wire === 2 ? {} : { value }) } : { status: 'malformed' })
    },
    finish(report, decoded, standalone = true) {
      const field = (object, n) => Object.freeze(seen.get(object)?.get(n) ?? { status: 'absent' })
      const hasValue = (object, n, value) => {
        const f = field(object, n)
        return f.status === 'present' && f.value === value
      }
      const invalid = object => seen.get(object)?.has(-1)
      if (invalid(decoded) || !hasValue(decoded, 1, report.id) || !hasValue(decoded, 2, 8) ||
          !hasValue(decoded, 20, 8) || seen.get(decoded)?.get(6) !== 'present' ||
          seen.get(decoded)?.get(8) !== 'present' ||
          !report.sides.every((side, i) => side.npc === false && side.monster === 0 &&
            !invalid(decoded.player[i]) && field(decoded.player[i], 1).status === 'present')) return

      const actors = new Map(), indices = new Set()
      for (const unit of decoded.units) {
        // Use the original human index, not a renumbered lineup or a saved ID.
        if (!Number.isSafeInteger(unit.index) || unit.index < 1 || unit.index > 10) continue
        const duplicated=indices.has(unit.index)
        indices.add(unit.index)
        if (duplicated || invalid(unit) || !hasValue(unit, 3, unit.index) ||
            !hasValue(unit, 16, 1) || !Number.isSafeInteger(unit.heroId) ||
            unit.heroId <= 0 || !hasValue(unit, 1, unit.heroId)) {
          actors.set(unit.index, null)
          continue
        }
        // The ordinary Marshall clock needs only the negative explicit EW0
        // witness for its exact top carry. Do not retain other Marshall rows
        // or expand a normal read into a full opening receipt.
        const plainMarshallZero = !full && unit.heroId === 50008 && hasValue(unit, 18, 0)
        if(!full && !plainMarshallZero && ![50009,50013,50017,50022,50021].includes(unit.heroId))continue
        const rows = unit.effects ?? []
        const unknownEffects = seen.get(unit)?.get(6) === 'invalid' ||
          rows.some(row => invalid(row) || field(row, 1).status !== 'present')
        const speedOf = id => {
          if (unknownEffects) return Object.freeze({ status: 'indeterminate' })
          const matches = rows.filter(row => hasValue(row, 1, id))
          if (matches.length === 1) return field(matches[0], 2)
          return Object.freeze({ status: matches.length > 1 ? 'duplicate' : 'unobserved' })
        }
        const carryState = seen.get(unit)?.get(5)
        const carry = unit.skillInfos ?? []
        const typedCarry = carryState === 'present' && carry.length && carry.every(row =>
          !invalid(row) && [1, 2, 3].every(n => field(row, n).status === 'present'))
        if (plainMarshallZero && (!typedCarry || carry.filter(row => hasValue(row, 1, 500855)).length !== 1)) continue
        const skillCarry = Object.freeze(typedCarry ? { status: 'present', rows: Object.freeze(carry.map(row =>
          Object.freeze({ skillId: field(row, 1).value, skillLv: field(row, 2).value, slot: field(row, 3).value }))) } :
          { status: carryState === undefined ? 'unobserved' : 'indeterminate' })
        // Snapshot the canonical opening projection without retaining mutable
        // parser arrays. This is separate from typed wire proof of any field.
        const side = Math.floor((unit.index - 1) / 5), slot = (unit.index - 1) % 5 + 1
        const original = report.sides[side]?.heroes?.[slot - 1]
        const snapshotRows = (items, keys) => !Array.isArray(items) ? null :
          Object.freeze(items.map(row => Object.freeze(Object.fromEntries(keys.map(key => [key, row?.[key]])))))
        const projection = full && original?.id === unit.heroId && original.unitIndex === unit.index
          ? Object.freeze({ hp: original.hp,
            gear: snapshotRows(original.gear, ['equipId', 'equipLv', 'promote']),
            effects: snapshotRows(original.effects, ['effectId', 'value']) })
          : null
        actors.set(unit.index, Object.freeze({
          reportId: report.id, side: Math.floor((unit.index - 1) / 5),
          slot: (unit.index - 1) % 5 + 1, heroId: unit.heroId,
          rank: field(unit, 10), skillCarry, weapon: field(unit, 18), summon: field(unit, 20), awakening: field(unit, 25),
          attackSpeed: speedOf(75650), tacticSpeed: speedOf(75750), projection, completeEffects: false
        }))
        originalActorLevels.set(actors.get(unit.index), field(unit, 2))
        const hp = field(unit, 9)
        if(hp.status==='present' && typeof hp.value==='string' && Number.isSafeInteger(Number(hp.value)) && Number(hp.value)>0)
          originalOpeningHps.set(actors.get(unit.index),Number(hp.value))
      }
      if(standalone)ewOpenings.set(report,new Map([...actors].map(([index,row])=>[index,row&&Object.freeze({
        reportId:row.reportId,side:row.side,slot:row.slot,heroId:row.heroId,rank:row.rank,weapon:row.weapon,
        summon:row.summon,skillCarry:row.skillCarry
      })])))
      if(!full)return
      originals.set(report, actors)
      // A regular hero receipt does not, by itself, prove there were no support
      // units elsewhere. Retain the ten-unit topology from decoded bytes, not
      // from mutable report.units, for rules that specifically require it.
      const ordinaryActor = a => a && (a.summon.status === 'absent' ||
        (a.summon.status === 'present' && Object.is(a.summon.value, 0)))
      if (decoded.units.length === 10 && actors.size === 10 && [...actors.values()].every(ordinaryActor)) {
        const levels = new Map(decoded.units.map(u => [u.index, field(u, 2)]))
        tenRegularLevels.set(report, levels)
      }
    }
  }
}

export function originalOpeningWire(report, { reportId, side, slot, heroId } = {}) {
  if ((side !== 0 && side !== 1) || !Number.isSafeInteger(slot) || slot < 1 || slot > 5) return null
  const row = originals.get(report)?.get(side * 5 + slot)
  return row && row.reportId === reportId && row.heroId === heroId ? row : null
}

// This narrow observer must not make a normal read eligible for rules which
// explicitly require an enhanced opening read. No fields are serialized.
export function originalEwAdmissionActor(report,{reportId,side,slot,heroId}={}) {
  if((side!==0&&side!==1)||!Number.isSafeInteger(slot)||slot<1||slot>5)return null
  const row=ewOpenings.get(report)?.get(side*5+slot)
  return row&&row.reportId===reportId&&row.heroId===heroId?row:null
}

// Typed pre-battle HP (#9), never normalized max HP or a post-battle value.
export const originalOpeningPositiveHp=(report,identity)=>originalOpeningHps.get(originalOpeningWire(report,identity))??null

// Original actor only: an unrelated support unit does not invalidate a skill unlock level.
// Read the typed, nonduplicate scalar; never substitute a mutable/normalized hero level.
export function originalOpeningActorLevel(report, identity) {
  const who = originalOpeningWire(report, identity)
  const level = who && originalActorLevels.get(who)
  return level?.status === 'present' ? level.value : null
}

export function levelInTenRegularOpening(report, identity) {
  const who = originalOpeningWire(report, identity)
  if (!who) return null
  const level = tenRegularLevels.get(report)?.get(who.side * 5 + who.slot)
  return level?.status === 'present' ? level.value : null
}

// Topology proof only. No normalized or caller-supplied equivalent.
export const hasTenRegularOpening = report => tenRegularLevels.has(report)
