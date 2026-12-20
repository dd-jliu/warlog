// V4.1 Alpha: adjust the nominal lifetime of the existing Lucius EW30 aid
// shield. The periodic forecast proxy, its targets and its amount stay intact.
import { heroSkills } from './dict/heroskills.js'
import { weaponSkillCaps } from './dict/weaponcaps.js'
import { castIntervalOf } from './castinterval.js'
import { skillOf } from './skillmodel.js'

const HERO = 50021, WEAPON = 30, PARENT = 502145, SKILL = 502190, EFFECT = 5021452, MARKER = 502123
const BEFORE = 18715, AFTER = 3000, FIRST = 2000, REPEAT = 1000
const KIND = 'lucius-aid-shield-window', BASIS = 'observed-nominal-lucius-aid-shield-window'
const catalog = new Map((heroSkills[HERO]?.skills ?? []).map(row => [row.id, row]))
const aid = id => id === 502180 || id === SKILL
const normal = id => [502100, 502140].includes(catalog.get(id)?.g)
const positive = n => Number.isFinite(n) && n > 0
const slotInLine = n => Number.isSafeInteger(n) && n >= 1 && n <= 5
const own = (o,k) => o && typeof o === 'object' ? Object.getOwnPropertyDescriptor(o,k)?.value : undefined
const skip = (unit,reason) => ({ unit, applied: null, reason })

export function isV41LuciusAidShieldWindow(row) {
  return row?.kind === KIND && row.basis === BASIS && row.heroId === HERO &&
    row.weapon === WEAPON && row.skillId === SKILL && row.skillLv === 1 &&
    row.effectId === EFFECT && row.markerId === MARKER && row.fromMs === BEFORE && row.toMs === AFTER &&
    (row.side === 0 || row.side === 1) && slotInLine(row.slot)
}

export function applyV41LuciusAidShieldWindow(raw,unit) {
  const hp = own(raw,'hp'), type = own(raw,'unitType')
  if (own(raw,'id') !== HERO || (type !== undefined && type !== 1) || unit?.id !== HERO ||
      unit.army !== 'air' || unit.gorilla !== false || unit.target === false ||
      !slotInLine(unit.slot) || !positive(hp) || hp !== unit.hp || own(raw,'weapon') !== WEAPON)
    return skip(unit,'unverified-regular-lucius-ew30')
  const rows = own(raw,'skills')
  if (!Array.isArray(rows) || !rows.length || rows.length > 64)
    return skip(unit,'unverified-lucius-aid-carry')
  const carries = Array.from({length:rows.length},(_,i) => own(rows,i))
  const ids = carries.map(c => own(c,'skillId')), slots = carries.map(c => own(c,'slot'))
  const normals = ids.filter(normal), parentLevel = own(carries[ids.indexOf(PARENT)],'skillLv')
  if (ids.some(id => !catalog.has(id)) || slots.some(n => !Number.isSafeInteger(n) || n < 0) ||
      new Set(ids).size !== ids.length || new Set(slots).size !== slots.length ||
      ids.filter(aid).length !== 1 || own(carries[ids.indexOf(SKILL)],'skillLv') !== 1 ||
      normals.length !== 1 || normals[0] !== PARENT || !Number.isSafeInteger(parentLevel) ||
      parentLevel < 1 || !(parentLevel <= weaponSkillCaps[WEAPON]))
    return skip(unit,'unverified-lucius-aid-carry')

  const def = catalog.get(SKILL), learned = skillOf(SKILL), cadence = castIntervalOf(SKILL)
  const stock = learned?.shields, marker = learned?.buffs?.[MARKER]
  if (def?.g !== SKILL || def.ml !== 1 || def.at !== 2 || def.tt !== 6 ||
      def.tp !== 502140 || def.tg !== 502140 || def.bf !== String(MARKER) ||
      def.iv !== REPEAT || def.cd !== REPEAT ||
      learned?.heroes?.length !== 1 || learned.heroes[0] !== HERO ||
      learned.intervalMs !== FIRST || cadence?.ms !== REPEAT ||
      Object.keys(learned.buffs ?? {}).length !== 1 || marker?.durationMs !== BEFORE ||
      !positive(marker.n) || Object.keys(marker.effects ?? {}).length !== 0 ||
      stock?.n !== marker.n || stock.durationMs !== BEFORE)
    return skip(unit,'lucius-aid-source-drift')
  const compiled = Array.isArray(unit.skills) ? unit.skills : []
  const candidates = compiled.filter(s => aid(s?.id)), parents = compiled.filter(s => normal(s?.id))
  const current = candidates[0], shield = current?.shield
  if (candidates.length !== 1 || current.id !== SKILL || parents.length !== 1 || parents[0].id !== PARENT ||
      current.at !== FIRST || current.every !== REPEAT || current.ratio !== 0 || current.enemyCount !== 0 ||
      !Array.isArray(current.buffs) || current.buffs.length !== 0 ||
      !positive(shield?.perCast) || shield.perCast !== stock.perCast ||
      !positive(shield.perAttack) || shield.perAttack !== stock.perAttack ||
      !(shield.slots instanceof Map) || shield.slots.size !== 5 ||
      [...shield.slots].some(([i,w]) => !slotInLine(i) || !positive(w) || stock.slots?.[i] !== w) ||
      [...shield.slots.values()].reduce((sum,w) => sum + w,0) !== shield.total)
    return skip(unit,'unverified-existing-lucius-aid-shield')
  if (shield.every !== BEFORE)
    return skip(unit,shield.every === AFTER ? 'lucius-aid-already-exact' : 'lucius-aid-window-drift')

  const update = { ...current, shield: { ...shield, every: AFTER } }
  return { unit: { ...unit, skills: unit.skills.map(s => s === current ? update : s) },
    applied: { kind: KIND, basis: BASIS, heroId: HERO, weapon: WEAPON, skillId: SKILL, skillLv: 1,
      effectId: EFFECT, markerId: MARKER, fromMs: BEFORE, toMs: AFTER }, reason: null }
}
