// V4.1 Alpha: shorten an existing exact Scarlett shield's nominal lifetime.
// Never create a shield, choose a recipient, adjust magnitude, or replace a mitigation marker.
import { heroSkills } from './dict/heroskills.js'
import { castIntervalOf } from './castinterval.js'
import { skillOf } from './skillmodel.js'

const HERO = 50026, SKILL = 502615, EFFECT = 5026150, GROUP = 502610, SHIELD = 502600
const BEFORE = 27444, AFTER = 9000, TICK = 9090
const KIND = 'scarlett-shield-window', BASIS = 'observed-nominal-scarlett-shield-window'
const catalog = new Map((heroSkills[HERO]?.skills ?? []).map(row => [row.id,row]))
const own = (o,k) => o && typeof o === 'object' ? Object.getOwnPropertyDescriptor(o,k)?.value : undefined
const inFamily = id => catalog.get(id)?.g === GROUP
const positive = n => Number.isSafeInteger(n) && n > 0
const slotIsRegular = n => positive(n) && n <= 5
const liveAmount = n => Number.isFinite(n) && n > 0
const skip = (unit,reason) => ({unit,applied:null,reason})

export function isV41ScarlettShieldWindow(row) {
  return row?.kind === KIND && row.basis === BASIS && row.heroId === HERO &&
    row.skillId === SKILL && row.effectId === EFFECT && row.markerId === SHIELD &&
    row.fromMs === BEFORE && row.toMs === AFTER && (row.side === 0 || row.side === 1) && slotIsRegular(row.slot)
}

export function applyV41ScarlettShieldWindow(raw,unit) {
  const hp = own(raw,'hp'), type = own(raw,'unitType')
  if (own(raw,'id') !== HERO || (type !== undefined && type !== 1) || unit?.id !== HERO ||
      unit.army !== 'tank' || unit.gorilla !== false || unit.target === false ||
      !slotIsRegular(unit.slot) || !liveAmount(hp) || hp !== unit.hp)
    return skip(unit,'unverified-regular-scarlett')
  const rawCarries = own(raw,'skills')
  if (!Array.isArray(rawCarries) || !rawCarries.length || rawCarries.length > 64)
    return skip(unit,'unverified-scarlett-carries')
  const carries = Array.from({length:rawCarries.length}, (_,i) => own(rawCarries,i))
  const family = carries.filter(c => inFamily(own(c,'skillId')))
  const carry = family[0], slot = own(carry,'slot')
  if (carries.some(c => !catalog.has(own(c,'skillId'))) || family.length !== 1 || own(carry,'skillId') !== SKILL ||
      !positive(own(carry,'skillLv')) || !Number.isSafeInteger(slot) || slot < 0 ||
      carries.filter(c => own(c,'slot') === slot).length !== 1)
    return skip(unit,'missing-or-competing-scarlett-tactic-carry')

  const def = catalog.get(SKILL), learned = skillOf(SKILL), cadence = castIntervalOf(SKILL)
  const shieldData = learned?.shields, buffData = learned?.buffs?.[SHIELD]
  const mitigation = [502615,502635]
  if (def?.g !== GROUP || def.s !== 5 || def.at !== 2 || def.bf !== '502615|502600|502635' ||
      def.cd !== 10000 || def.iv !== 10000 || def.tt || def.pv || def.tp ||
      learned?.heroes?.length !== 1 || learned.heroes[0] !== HERO || learned.intervalMs !== TICK || cadence?.ms !== TICK ||
      !positive(buffData?.n) || Object.keys(buffData.effects ?? {}).length !== 0 ||
      !positive(shieldData?.n) || ![BEFORE,AFTER].includes(shieldData.durationMs))
    return skip(unit,'scarlett-shield-source-drift')
  const compiled = Array.isArray(unit.skills) ? unit.skills.filter(s => inFamily(s?.id)) : []
  const tactic = compiled[0]
  if (compiled.length !== 1 || tactic.id !== SKILL || tactic.at !== TICK || tactic.every !== TICK ||
      tactic.ratio !== 0 || tactic.enemyCount !== 0 || !Array.isArray(tactic.buffs) ||
      tactic.buffs.length !== 2 || mitigation.some(id=>tactic.buffs.filter(b=>b?.id===id && b.onEnemy===false &&
        b.effects instanceof Map && b.effects.size===1 && liveAmount(b.effects.get(76050))).length!==1))
    return skip(unit,'scarlett-shield-schedule-drift')
  const shield = tactic.shield
  // The normalized shield object is separate from the two 76050 marker rows.
  if (!liveAmount(shield?.perCast) || shield.perCast !== shieldData.perCast ||
      !liveAmount(shield.perAttack) || shield.perAttack !== shieldData.perAttack ||
      !(shield.slots instanceof Map) || shield.slots.size === 0 ||
      [...shield.slots].some(([s,w])=> !slotIsRegular(s) || !liveAmount(w)) ||
      [...shield.slots.values()].reduce((sum,w)=>sum+w,0) !== shield.total)
    return skip(unit,'unverified-existing-scarlett-shield')
  if (shield.every === AFTER) return skip(unit,'scarlett-shield-window-already-exact')
  if (shield.every !== BEFORE || shieldData.durationMs !== BEFORE) return skip(unit,'scarlett-shield-window-drift')
  const update = {...tactic,shield:{...shield,every:AFTER}}
  return {unit:{...unit,skills:unit.skills.map(s => s === tactic ? update : s)},
    applied:{kind:KIND,basis:BASIS,heroId:HERO,skillId:SKILL,effectId:EFFECT,markerId:SHIELD,fromMs:BEFORE,toMs:AFTER},
    reason:null}
}

// Scope token for the selected Alpha's already validated 5026150 shield.
// A raw player attribute or an unrelated shield cannot authorize it.
export const SCARLETT_NO_SELF_SHIELD = Symbol('scarlett-502600-nonself')

export function prepareV41ScarlettSelectedShield(raw, unit) {
  const prior = applyV41ScarlettShieldWindow(raw, unit)
  // Already-exact means the same carry, templates and owner passed all
  // checks but the existing normalized shield already has the 9 s window.
  if (!prior.applied && prior.reason !== 'scarlett-shield-window-already-exact') return prior
  const weapon = own(raw, 'weapon')
  const carry = own(raw, 'skills').find(row => own(row, 'skillId') === SKILL)
  if ((weapon != null && weapon !== 0) || own(carry, 'skillLv') > catalog.get(SKILL).ml) return prior

  // Pinned 1.0.328 exact 5026150: positions 1/13/13, counts 1/1/1,
  // markers 502615 (own mitigation), 502600 (adjacent shield), 502635
  // (adjacent mitigation, already nonself). This token rejects only the
  // caster: it does not identify an adjacent target or change shield size.
  const source = prior.unit.skills.find(s => s.id === SKILL)
  if (!source.shield.slots.has(unit.slot)) return prior
  const tagged = { ...source, shield: { ...source.shield, [SCARLETT_NO_SELF_SHIELD]: true } }
  return { ...prior, unit: { ...prior.unit, skills: prior.unit.skills.map(s => s === source ? tagged : s) } }
}

// Receipt for the runtime counter scarlettExcludedSelfShieldShares. The core
// tallies excluded shares without a side, so the receipt stays side-less.
export const SCARLETT_SELF_SHIELD_SHARE_KIND = 'scarlett-self-shield-share-excluded'
export function scarlettSelfShieldShareReceipt(count) {
  return Number.isSafeInteger(count) && count > 0
    ? { kind: SCARLETT_SELF_SHIELD_SHARE_KIND, heroId: HERO, skillId: SKILL, excludedShares: count }
    : null
}
export function isScarlettSelfShieldShareReceipt(row) {
  return row?.kind === SCARLETT_SELF_SHIELD_SHARE_KIND && row.heroId === HERO &&
    row.skillId === SKILL && Number.isSafeInteger(row.excludedShares) && row.excludedShares > 0
}
