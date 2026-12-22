// Negative evidence only. A table-projected basic needs no original packet.
// An unknown, partially readable, or intentionally edited saved selection keeps
// the pre-existing estimate. A fitted skill is never passed to this check.
import { hasNoncombinedOpening, read } from './read.js'
import { originalOpeningActorLevel, originalOpeningWire } from './opening-wire.js'
import { heroSkills } from './dict/heroskills.js'
import { v41BasicStarCandidates } from './sim41-basic-star-rules.js'

const candidates = new Map(v41BasicStarCandidates().map(c => [c.skillId, c]))
const own = (o,k) => o && typeof o === 'object' ? Object.getOwnPropertyDescriptor(o,k)?.value : undefined
const rowsOf = o => Array.isArray(own(o,'skills')) ? o.skills : []
const one = rows => rows.length === 1 ? rows[0] : null
const selectedCandidate = actor => rowsOf(actor).some(row => candidates.get(own(row,'skillId'))?.heroId === own(actor,'id'))
const slotOne = o => one(rowsOf(o).filter(row => own(row,'slot') === 1))
const sameSkill = (row, selected) => row && ['skillId','skillLv','slot'].every(k => own(row,k) === own(selected,k))

// Search the *original* side for a unique matching owner. Selection positions
// may be changed by the simulator; a current slot is not an original address.
function address(player, report, id) {
  const side = own(player,'side'), reportId = own(player,'reportId')
  if (!hasNoncombinedOpening(report) || (side !== 0 && side !== 1) ||
      typeof reportId !== 'string' || !reportId || own(report,'id') !== reportId ||
      !Array.isArray(player.heroes) || player.heroes.filter(h => own(h,'id') === id).length !== 1) return null
  const hits = []
  for (let slot = 1; slot <= 5; slot++) {
    const who = { reportId, side, slot, heroId:id }
    const original = originalOpeningWire(report,who)
    if (original) hits.push({ who, original })
  }
  return one(hits)
}

const regular = h => h && typeof h === 'object' &&
  (!('unitType' in h) || Object.is(own(h,'unitType'),1)) &&
  (!('summonId' in h) || Object.is(own(h,'summonId'),0))

// A private reparse is evidence, not a replacement for the user's selected
// original. In particular it must not erase a conflicting type or summon ID.
function projectedActor(view, who) {
  const { side, slot, heroId, reportId } = who, index = side * 5 + slot
  if (own(view,'id') !== reportId || own(view,'type') !== 8 || own(view,'version') !== 8) return null
  const sideHeroes=view.sides?.[side]?.heroes, orig=sideHeroes?.[slot-1]
  const unit=Array.isArray(view.units) && one(view.units.filter(u => own(u,'index') === index))
  if (!Array.isArray(sideHeroes) || sideHeroes.filter(h=>own(h,'id') === heroId).length !== 1 ||
      own(orig,'id') !== heroId || own(orig,'unitIndex') !== index || !regular(orig) ||
      own(unit,'heroId') !== heroId || !Object.is(own(unit,'unitType'),1) ||
      !Object.is(own(unit,'summonId'),0)) return null
  return {orig,unit}
}

export function contradictsBasicStarOrigin(actor, player, report, addition, view=report) {
  const id = own(actor,'id'), c = candidates.get(own(addition,'skillId'))
  if (!c || c.heroId !== id || !Array.isArray(player?.heroes) || !player.heroes.includes(actor)) return false
  const match = address(player, report, id)
  if (!match) return false
  const { who, original } = match, index = who.side * 5 + who.slot
  const projected = projectedActor(view,who)
  if (!projected || (report !== view && !projectedActor(report,who)) ||
      !regular(actor) || ('unitIndex' in actor && own(actor,'unitIndex') !== index) ||
      !(original.summon.status === 'absent' || (original.summon.status === 'present' && Object.is(original.summon.value,0)))) return false
  const {orig,unit} = projected

  const stated = own(actor,'level'), sel = slotOne(actor)
  if (!Number.isSafeInteger(stated) || stated < 0 ||
      own(orig,'level') !== stated || own(unit,'level') !== stated || own(sel,'skillId') !== c.skillId ||
      !sameSkill(slotOne(orig),sel) || !sameSkill(slotOne(unit),sel)) return false

  const catalog = heroSkills[id]?.skills ?? [], basic = k => catalog.find(d => d.id === k && d.na === 1)
  const wireCarry = original.skillCarry
  if (wireCarry.status !== 'present' || wireCarry.rows.some(r => r.slot < 1 || r.slot > 4 ||
      !catalog.some(d => d.id === r.skillId)) || new Set(wireCarry.rows.map(r => r.slot)).size !== wireCarry.rows.length) return false
  const row = one(wireCarry.rows.filter(r => r.slot === 1))
  const def = row && basic(row.skillId)
  if (!def || def.g !== c.groupId || !Number.isSafeInteger(def.ml) || row.skillLv < 1 || row.skillLv > def.ml ||
      wireCarry.rows.filter(r => basic(r.skillId)).length !== 1) return false
  const level = originalOpeningActorLevel(report,who)
  if (!Number.isSafeInteger(level)) return false // absent, duplicate or wrong wire are not zero
  return level === 0 || row.skillId !== c.skillId
}

// A private copy is never shared with other Alpha admissions. Look only at
// already-open bytes for the selected report; never open files, fetch, or persist.
export function browserBasicStarOrigin(player, report, bytes) {
  if (!report || own(report,'id') !== own(player,'reportId') || !Array.isArray(player?.heroes) ||
      !player.heroes.some(selectedCandidate)) return null
  if (hasNoncombinedOpening(report)) return report
  if (!bytes || own(report,'type') !== 8 || own(report,'version') !== 8) return null
  try {
    const candidate = read(bytes,{openingWire:true})
    return candidate.id === report.id && hasNoncombinedOpening(candidate) ? candidate : null
  } catch { return null }
}
