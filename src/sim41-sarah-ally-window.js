// V4.1 Alpha: only the nominal lifetime of an already-modelled Sarah marker.
// This does not certify target application, refresh/stacking, or the damage branch.
import { heroSkills } from './dict/heroskills.js'
import { castIntervalOf } from './castinterval.js'
import { skillOf } from './skillmodel.js'
import { isSarahAircraftAllyWrite } from './sim41-sarah-scope.js'

const HERO = 50027, SKILL = 502715, EFFECT = 5027150, GROUP = 502710, STAT = 75151
const BEFORE = 10000, AFTER = 10000, TICK = 9090
const KIND = 'sarah-aircraft-buff-window'
const BASIS = 'observed-nominal-sarah-aircraft-window'
const catalog = new Map((heroSkills[HERO]?.skills ?? []).map(row => [row.id, row]))
const own = (o,k) => o && typeof o === 'object' ? Object.getOwnPropertyDescriptor(o,k)?.value : undefined
const inFamily = id => catalog.get(id)?.g === GROUP
const pos = n => Number.isSafeInteger(n) && n > 0
const skip = (unit,reason) => ({unit,applied:null,reason})

export function isV41SarahAllyWindow(row) {
  return row?.kind === KIND && row.basis === BASIS && row.heroId === HERO &&
    row.skillId === SKILL && row.effectId === EFFECT && row.markerId === SKILL &&
    row.fromMs === BEFORE && row.toMs === AFTER && (row.side === 0 || row.side === 1) &&
    pos(row.slot) && row.slot <= 5
}

// The receipt of a window that needed no rewrite: the fitted marker already carries the nominal
// window, so fromMs and toMs are the same value. The level-amount projection still rides on it.
export const sarahAllyWindowReceipt = () => Object.freeze({kind:KIND,basis:BASIS,heroId:HERO,skillId:SKILL,
  effectId:EFFECT,markerId:SKILL,fromMs:BEFORE,toMs:AFTER})

export function applyV41SarahAllyWindow(raw,unit) {
  const hp = own(raw,'hp'), type = own(raw,'unitType')
  if (own(raw,'id') !== HERO || (type !== undefined && type !== 1) ||
      unit?.id !== HERO || unit.army !== 'air' || unit.gorilla !== false || unit.target === false ||
      !pos(unit.slot) || unit.slot > 5 || !Number.isFinite(hp) || hp <= 0 || unit.hp !== hp)
    return skip(unit,'unverified-regular-sarah')
  const rawCarries = own(raw,'skills')
  if (!Array.isArray(rawCarries) || !rawCarries.length || rawCarries.length > 64)
    return skip(unit,'unverified-sarah-carries')
  const carries = Array.from({length:rawCarries.length}, (_,i) => own(rawCarries,i))
  if (carries.some(s => !catalog.has(own(s,'skillId')))) return skip(unit,'unverified-sarah-carries')
  const family = carries.filter(s => inFamily(own(s,'skillId')))
  const carry = family[0], slot = own(carry,'slot')
  if (family.length !== 1 || own(carry,'skillId') !== SKILL || !pos(own(carry,'skillLv')) ||
      !Number.isSafeInteger(slot) || slot < 0 || carries.filter(c => own(c,'slot') === slot).length !== 1)
    return skip(unit,'missing-or-competing-sarah-tactic-carry')

  const def = catalog.get(SKILL), learned = skillOf(SKILL), cadence = castIntervalOf(SKILL)
  const buffs = learned?.buffs, reference = buffs?.[SKILL]?.effects?.[STAT]?.value
  if (def?.g !== GROUP || def.s !== 5 || def.at !== 2 || def.bf !== String(SKILL) || def.tc !== '3' ||
      def.cd !== 10000 || def.iv !== 10000 || def.tt || def.pv || def.tp ||
      learned?.heroes?.length !== 1 || learned.heroes[0] !== HERO || learned.intervalMs !== TICK ||
      cadence?.ms !== TICK || !Number.isFinite(reference) || reference <= 0 || reference >= 1 ||
      Object.keys(buffs ?? {}).length !== 1 || Object.keys(buffs[SKILL].effects).length !== 1 ||
      ![BEFORE,AFTER].includes(buffs[SKILL].durationMs))
    return skip(unit,'sarah-ally-source-drift')
  const compiled = Array.isArray(unit.skills) ? unit.skills.filter(s => inFamily(s?.id)) : []
  const tactic = compiled[0]
  if (compiled.length !== 1 || tactic.id !== SKILL || tactic.at !== TICK || tactic.every !== TICK ||
      !(tactic.ratio > 0) || !pos(tactic.enemyCount) || tactic.shield !== null ||
      !Array.isArray(tactic.buffs) || tactic.buffs.length !== 1)
    return skip(unit,'sarah-ally-schedule-drift')
  const marker = tactic.buffs[0]
  if (!isSarahAircraftAllyWrite(HERO,SKILL,marker?.id,marker?.onEnemy) ||
      !(marker.effects instanceof Map) || marker.effects.size !== 1 || marker.effects.get(STAT) !== reference ||
      !pos(marker.count) || !(marker.slots instanceof Map))
    return skip(unit,'unverified-existing-sarah-ally-marker')
  if (marker.every === AFTER) return skip(unit,'sarah-ally-window-already-exact')
  if (marker.every !== BEFORE || buffs[SKILL].durationMs !== BEFORE)
    return skip(unit,'sarah-ally-window-drift')

  const update = {...tactic,buffs:[{...marker,every:AFTER}]}
  return {unit:{...unit,skills:unit.skills.map(s => s === tactic ? update : s)},
    applied:{kind:KIND,basis:BASIS,heroId:HERO,skillId:SKILL,effectId:EFFECT,markerId:SKILL,fromMs:BEFORE,toMs:AFTER},
    reason:null}
}
