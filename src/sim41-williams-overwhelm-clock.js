// The exact EW normal-triggered Overwhelm child has no implemented payload.
// Remove its stock fake clock only; do not model the real trigger or effect.
import { heroSkills } from './dict/heroskills.js'
import { weaponSkillCaps } from './dict/weaponcaps.js'
import { skillOf } from './skillmodel.js'
import { castIntervalOf } from './castinterval.js'

const HERO = 50007, PARENT = 500745, CHILD = 500780, EFFECT = 5007800
const RANK = 26, TICK = 2700, NORMAL_TICK = 1350
const KIND = 'williams-overwhelm-clock-suppression'
const BASIS = 'exact-payload-free-williams-overwhelm-clock'
const catalog = new Map((heroSkills[HERO]?.skills ?? []).map(row => [row.id, row]))
const own = (o,k) => o && typeof o === 'object' ? Object.getOwnPropertyDescriptor(o,k)?.value : undefined
const positive = n => Number.isSafeInteger(n) && n > 0
const slotInLine = n => positive(n) && n <= 5
const validWeapon = n => positive(n) && n <= 30
const supportedPair = (weapon,level) => validWeapon(weapon) && positive(level) && level <= weaponSkillCaps[weapon]
const unchanged = unit => ({unit,applied:null})
const exactFields = (row, fields) => !!row && typeof row === 'object' &&
  Reflect.ownKeys(row).length === Object.keys(fields).length &&
  Object.entries(fields).every(([key,value]) => own(row,key) === value)

function sourceAgrees() {
  const parent = catalog.get(PARENT), child = catalog.get(CHILD), measured = skillOf(CHILD)
  const parentCadence = castIntervalOf(PARENT), childCadence = castIntervalOf(CHILD)
  return parent?.g === 500740 && parent.na === 1 && parent.s === 5 && parent.nr === RANK &&
    parent.cd === NORMAL_TICK && parent.iv === NORMAL_TICK &&
    parentCadence?.ms === NORMAL_TICK && parentCadence.from === 'table' &&
    child?.g === CHILD && child.ml === 1 && child.tt === 6 && child.tp === 500740 &&
    child.tg === 500740 && child.bf === String(CHILD) && child.cd === TICK && child.iv === TICK &&
    childCadence?.ms === TICK && childCadence.from === 'table' &&
    measured?.heroes?.length === 1 && measured.heroes[0] === HERO &&
    measured.firstCastMs === TICK && measured.intervalMs === TICK &&
    measured.hits === 0 && measured.castsWithDamage === 0 &&
    measured.damageOverAttack?.n === 0 && measured.damageOverAttack.median === null &&
    exactFields(measured.buffs,{}) && measured.shields == null
}

const isNormal = id => [500700,500740].includes(catalog.get(id)?.g)
const tacticGroup = weapon => weapon < 10 ? 500710 : weapon < 30 ? 500750 : 500770
const weaponCappedGroups = new Set([500700,500740,500710,500750,500770,500720])

function legalCarryLevel(row,def,weapon) {
  const level = own(row,'skillLv')
  // Weapon caps apply to normal, tactic and All-Around Armor, not to the
  // one-level source rows (such as Overwhelm, Super Sensing and Specialist).
  return weaponCappedGroups.has(def.g)
    ? def.s === 5 && def.nr === RANK && supportedPair(weapon,level)
    : def.ml === 1 && level === 1
}

function exactEmptyClock(row) {
  // The slot weights are the historical declarations, not paid targets. Any
  // new runtime field or changed payload must be reviewed, not suppressed.
  return exactFields(row,{ id:CHILD, at:TICK, every:TICK, ratio:0, enemyCount:1,
    slots:own(row,'slots'), gorilla:0, rule:null, state:own(row,'state'),
    buffs:own(row,'buffs'), shield:null }) &&
    exactFields(row.slots,{'1':93,'2':157}) &&
    exactFields(row.state,{dealt:1,taken:1,staticDealt:1,countered:0}) &&
    Array.isArray(row.buffs) && row.buffs.length === 0 && Reflect.ownKeys(row.buffs).length === 1
}

export function isV41WilliamsOverwhelmSuppression(row) {
  return row?.kind === KIND && row.basis === BASIS && row.heroId === HERO &&
    row.skillId === CHILD && row.effectId === EFFECT && row.normalSkillId === PARENT &&
    row.stockFirstMs === TICK && row.stockRepeatMs === TICK &&
    supportedPair(row.weaponLevel,row.normalLevel) &&
    (row.side === 0 || row.side === 1) && slotInLine(row.slot)
}

export function applyV41WilliamsOverwhelmSuppression(raw,unit) {
  const type = own(raw,'unitType'), hp = own(raw,'hp'), rank = own(raw,'rankLv')
  const weapon = own(raw,'weapon'), weaponClaim = own(raw,'weaponLevel')
  // This is a compiled-clock correction, not an awakening-specific rule.
  // loadoutOf and the current scheduler do not consume awakening metadata;
  // an omitted value is not proof of zero or the unit's real-game behavior.
  if (own(raw,'id') !== HERO || (type !== undefined && type !== 1) ||
      own(raw,'star') !== RANK || (rank !== undefined && rank !== RANK) ||
      !validWeapon(weapon) ||
      (weaponClaim !== undefined && weaponClaim !== weapon) ||
      unit?.id !== HERO || unit.army !== 'tank' || unit.gorilla !== false ||
      unit.target === false || !slotInLine(unit.slot) || !Number.isFinite(hp) || hp <= 0 ||
      hp !== unit.hp || !sourceAgrees()) return unchanged(unit)

  const carries = own(raw,'skills')
  if (!Array.isArray(carries) || carries.length === 0 || carries.length > 64) return unchanged(unit)
  const rows = Array.from({length:carries.length},(_,i) => own(carries,i))
  const ids = rows.map(x => own(x,'skillId')), slots = rows.map(x => own(x,'slot'))
  const defs = ids.map(id => catalog.get(id))
  if (defs.some((def,i) => !def || !legalCarryLevel(rows[i],def,weapon)) ||
      slots.some(n => !Number.isSafeInteger(n) || n < 0) ||
      new Set(defs.map(def => def.g)).size !== defs.length ||
      new Set(slots).size !== slots.length) return unchanged(unit)
  const normals = ids.filter(isNormal)
  const tactics = ids.filter(id => [500710,500750,500770].includes(catalog.get(id)?.g))
  const parent = rows[ids.indexOf(PARENT)], child = rows[ids.indexOf(CHILD)]
  const normalLevel = own(parent,'skillLv'), pp = own(parent,'pvpEffectId'), cp = own(child,'pvpEffectId')
  if (normals.length !== 1 || normals[0] !== PARENT || tactics.length > 1 ||
      tactics.some(id => catalog.get(id).g !== tacticGroup(weapon)) ||
      (ids.includes(500760) && weapon < 20) || ids.includes(500790) ||
      !supportedPair(weapon,normalLevel) || own(child,'skillLv') !== 1 ||
      (pp !== undefined && pp !== 5007050) || (cp !== undefined && cp !== EFFECT)) return unchanged(unit)

  if (!Array.isArray(unit.skills) || unit.skills.some(row => !catalog.has(row?.id))) return unchanged(unit)
  const nativeNormals = unit.skills.filter(row => isNormal(row?.id))
  const compiledParent = nativeNormals[0], children = unit.skills.filter(row => row?.id === CHILD)
  if (nativeNormals.length !== 1 || compiledParent.id !== PARENT ||
      compiledParent.at !== NORMAL_TICK || compiledParent.every !== NORMAL_TICK ||
      !Number.isFinite(compiledParent.ratio) || compiledParent.ratio <= 0 ||
      compiledParent.enemyCount !== 1 || children.length !== 1 || !exactEmptyClock(children[0])) return unchanged(unit)

  return { unit:{...unit,skills:unit.skills.filter(row=>row!==children[0])}, applied:{
    kind:KIND,basis:BASIS,heroId:HERO,skillId:CHILD,effectId:EFFECT,normalSkillId:PARENT,
    weaponLevel:weapon,normalLevel,stockFirstMs:TICK,stockRepeatMs:TICK
  }}
}
