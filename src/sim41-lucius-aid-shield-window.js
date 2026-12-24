// V4.1 Alpha: adjust the nominal lifetime of the existing Lucius exclusive-weapon aid
// shield. The periodic forecast proxy, its targets and its amount stay intact.
import { heroSkills } from './dict/heroskills.js'
import { weaponSkillCaps } from './dict/weaponcaps.js'
import { castIntervalOf } from './castinterval.js'
import { skillOf } from './skillmodel.js'
import { lineUp4 } from './sim4.js'

const HERO = 50021, PARENT = 502145
const AFTER = 3000, FIRST = 2000, REPEAT = 1000
const EW_PRE30 = { skill: 502180, effect: 5021451, marker: 502121, before: 21200 }
const EW30 = { skill: 502190, effect: 5021452, marker: 502123, before: 18715 }
const ruleFor = weapon => !Number.isSafeInteger(weapon) || weapon < 1 || weapon > 30
  ? null : weapon === 30 ? EW30 : EW_PRE30
const KIND = 'lucius-aid-shield-window', BASIS = 'observed-nominal-lucius-aid-shield-window'
const catalog = new Map((heroSkills[HERO]?.skills ?? []).map(row => [row.id, row]))
const aid = id => id === EW_PRE30.skill || id === EW30.skill
const normal = id => [502100, 502140].includes(catalog.get(id)?.g)
const positive = n => Number.isFinite(n) && n > 0
const slotInLine = n => Number.isSafeInteger(n) && n >= 1 && n <= 5
const own = (o,k) => o && typeof o === 'object' ? Object.getOwnPropertyDescriptor(o,k)?.value : undefined
const skip = (unit,reason) => ({ unit, applied: null, reason })

// The WL-328 release changed the shared learned dictionary. Preserve its already
// shipped Alpha stock forecast without changing V4/Fit again. This detached
// compiler does not qualify any new carry or emit an experimental receipt:
// the exact actor, EW, parent and marker admission below still governs receipts.
// Only objects compiled here can prove they inherited the Alpha stock lifetime.
const alphaStockShields = new WeakSet()
export function lineUp41(side) {
  return lineUp4(side).map(unit => {
    if (unit.id !== HERO) return unit
    let changed = false
    const skills = unit.skills.map(cast => {
      const rule = cast.id === EW_PRE30.skill ? EW_PRE30 : cast.id === EW30.skill ? EW30 : null
      if (!rule) return cast
      const learned = skillOf(rule.skill), stock = learned?.shields, marker = learned?.buffs?.[rule.marker]
      if (stock?.durationMs !== rule.before || marker?.durationMs !== rule.before ||
          cast.shield?.every !== rule.before) return cast
      const shield = { ...cast.shield, every: AFTER }
      alphaStockShields.add(shield)
      changed = true
      return { ...cast, shield }
    })
    return changed ? { ...unit, skills } : unit
  })
}


export function isV41LuciusAidShieldWindow(row) {
  const rule = ruleFor(row?.weapon)
  return !!rule && row?.kind === KIND && row.basis === BASIS && row.heroId === HERO &&
    row.skillId === rule.skill && row.skillLv === 1 &&
    row.effectId === rule.effect && row.markerId === rule.marker && row.fromMs === rule.before && row.toMs === AFTER &&
    (row.side === 0 || row.side === 1) && slotInLine(row.slot)
}

export function applyV41LuciusAidShieldWindow(raw,unit) {
  const hp = own(raw,'hp'), type = own(raw,'unitType')
  const weapon = own(raw,'weapon'), rule = ruleFor(weapon)
  if (!rule || own(raw,'id') !== HERO || (type !== undefined && type !== 1) || unit?.id !== HERO ||
      unit.army !== 'air' || unit.gorilla !== false || unit.target === false ||
      !slotInLine(unit.slot) || !positive(hp) || hp !== unit.hp)
    return skip(unit,'unverified-regular-lucius-ew')
  const {skill, effect, marker: markerId, before} = rule
  const rows = own(raw,'skills')
  if (!Array.isArray(rows) || !rows.length || rows.length > 64)
    return skip(unit,'unverified-lucius-aid-carry')
  const carries = Array.from({length:rows.length},(_,i) => own(rows,i))
  const ids = carries.map(c => own(c,'skillId')), slots = carries.map(c => own(c,'slot'))
  const normals = ids.filter(normal), parentLevel = own(carries[ids.indexOf(PARENT)],'skillLv')
  if (ids.some(id => !catalog.has(id)) || slots.some(n => !Number.isSafeInteger(n) || n < 0) ||
      new Set(ids).size !== ids.length || new Set(slots).size !== slots.length ||
      ids.filter(aid).length !== 1 || own(carries[ids.indexOf(skill)],'skillLv') !== 1 ||
      normals.length !== 1 || normals[0] !== PARENT || !Number.isSafeInteger(parentLevel) ||
      parentLevel < 1 || !(parentLevel <= weaponSkillCaps[weapon]))
    return skip(unit,'unverified-lucius-aid-carry')

  // A separately listed team tactic can disprove the early weapon stage.
  // An absent tactic is not a contradiction; preserve the shipped EW30 rule.
  if (rule === EW_PRE30) {
    const team = ids.filter(id => [502110, 502150, 502160].includes(catalog.get(id)?.g))
    const expected = weapon < 10 ? 502110 : 502150
    if (team.length > 1 || team.length === 1 && catalog.get(team[0])?.g !== expected)
      return skip(unit,'conflicting-lucius-team-stage')
  }

  const def = catalog.get(skill), learned = skillOf(skill), cadence = castIntervalOf(skill)
  const stock = learned?.shields, marker = learned?.buffs?.[markerId]
  if (def?.g !== skill || def.ml !== 1 || def.at !== 2 || def.tt !== 6 ||
      def.tp !== 502140 || def.tg !== 502140 || def.bf !== String(markerId) ||
      def.iv !== REPEAT || def.cd !== REPEAT ||
      learned?.heroes?.length !== 1 || learned.heroes[0] !== HERO ||
      learned.intervalMs !== FIRST || cadence?.ms !== REPEAT ||
      Object.keys(learned.buffs ?? {}).length !== 1 || !stock || !marker ||
      marker.durationMs !== stock.durationMs ||
      !positive(marker.n) || Object.keys(marker.effects ?? {}).length !== 0 ||
      stock.n !== marker.n || (stock.durationMs !== before && stock.durationMs !== AFTER))
    return skip(unit,'lucius-aid-source-drift')
  const compiled = Array.isArray(unit.skills) ? unit.skills : []
  const candidates = compiled.filter(s => aid(s?.id)), parents = compiled.filter(s => normal(s?.id))
  const current = candidates[0], shield = current?.shield
  if (candidates.length !== 1 || current.id !== skill || parents.length !== 1 || parents[0].id !== PARENT ||
      current.at !== FIRST || current.every !== REPEAT || current.ratio !== 0 || current.enemyCount !== 0 ||
      !Array.isArray(current.buffs) || current.buffs.length !== 0 ||
      !positive(shield?.perCast) || shield.perCast !== stock.perCast ||
      !positive(shield.perAttack) || shield.perAttack !== stock.perAttack ||
      !(shield.slots instanceof Map) || shield.slots.size !== 5 ||
      [...shield.slots].some(([i,w]) => !slotInLine(i) || !positive(w) || stock.slots?.[i] !== w) ||
      [...shield.slots.values()].reduce((sum,w) => sum + w,0) !== shield.total)
    return skip(unit,'unverified-existing-lucius-aid-shield')
  const applied = { kind: KIND, basis: BASIS, heroId: HERO, weapon, skillId: skill, skillLv: 1,
    effectId: effect, markerId, fromMs: before, toMs: AFTER }
  // A corrected baseline lifetime carried by the dictionary and a runtime adjustment of a
  // still-historical compiled unit are different things. When the dictionary itself already
  // carries the corrected lifetime, or the compiled shield came from the detached Alpha stock
  // compiler, report provenance and leave the unit untouched. A bare already-exact synthetic
  // unit on the historical dictionary is not evidence of that compilation: keep the existing
  // EW30-only allowance and pre-EW30 abstention.
  if (shield.every === AFTER)
    return stock.durationMs === AFTER || alphaStockShields.has(shield) || rule === EW30
      ? { unit, applied, reason: null } : skip(unit,'lucius-aid-already-exact')
  if (shield.every !== before)
    return skip(unit,'lucius-aid-window-drift')
  const update = { ...current, shield: { ...shield, every: AFTER } }
  return { unit: { ...unit, skills: unit.skills.map(s => s === current ? update : s) }, applied, reason: null }
}
