// A source-only Alpha estimate of lower-rank Gold Scarlett SELF protection.
// The adjacent ally reduction and shield require their own recipient model.
import { heroSkills } from './dict/heroskills.js'
import { skillOf } from './skillmodel.js'
import { openedScarlettFlameBarrierEvidence } from './sim41-scarlett-opening-evidence.js'

const HERO = 50026, GROUP = 502610, STAT = 76050
const RAW_CLOCK = 10000, SPEED_BPS = 1000, WINDOW = 9000
const CLOCK = Math.floor(RAW_CLOCK * 10000 / (10000 + SPEED_BPS))
const KIND = 'scarlett-self-mitigation-estimate', BASIS = 'table-projected-scarlett-self-mitigation'
const bases = [.03, .06, .09, .12, .15]
const caps = [1, 1, 5, 10, 20]
const catalog = new Map((heroSkills[HERO]?.skills ?? []).map(row => [row.id, row]))
const own = (o,k) => o && typeof o === 'object' ? Object.getOwnPropertyDescriptor(o,k)?.value : undefined
const positive = n => Number.isSafeInteger(n) && n > 0
const regularSlot = n => positive(n) && n <= 5
const live = n => Number.isFinite(n) && n > 0
const exact = id => Number.isSafeInteger(id) && id >= GROUP && id < GROUP + bases.length
const family = id => catalog.get(id)?.g === GROUP
const skip = unit => ({unit, applied:null})

export function hasV41ScarlettSelfEstimateCarry(raw) {
  const carries = own(raw,'skills')
  return own(raw,'id') === HERO && Array.isArray(carries) && carries.length <= 64 &&
    carries.some(c => exact(own(c,'skillId')))
}

export function isV41ScarlettSelfEstimate(row) {
  return row?.kind === KIND && row.basis === BASIS && row.evidence === 'skill-table-estimate' &&
    row.reportVerified === false && row.heroId === HERO && exact(row.skillId) &&
    row.awakeningProof === 'immutable-original-opening-zero' &&
    row.effectId === 10 * row.skillId && row.markerId === row.skillId &&
    row.durationMs === WINDOW && row.firstMs === CLOCK && row.repeatMs === CLOCK &&
    (row.side === 0 || row.side === 1) && regularSlot(row.slot)
}

export function applyV41ScarlettSelfEstimate(raw, unit, {roster,openedReport} = {}) {
  const hp = own(raw,'hp'), type = own(raw,'unitType'), weapon = own(raw,'weapon'), awake = own(raw,'awakenLv')
  if (roster?.heroes?.[unit?.slot - 1] !== raw || !hasV41ScarlettSelfEstimateCarry(raw) || (type !== undefined && type !== 1) ||
      (weapon != null && weapon !== 0) || (awake != null && awake !== 0) ||
      unit?.id !== HERO || unit.army !== 'tank' ||
      unit.gorilla !== false || unit.target === false || !regularSlot(unit.slot) ||
      !live(hp) || hp !== unit.hp) return skip(unit)

  const carries = own(raw,'skills'), rows = Array.from({length:carries.length},(_,i) => own(carries,i))
  const tactics = rows.filter(c => family(own(c,'skillId')))
  const carry = tactics[0], id = own(carry,'skillId'), slot = own(carry,'slot'), level = own(carry,'skillLv')
  if (rows.some(c => !catalog.has(own(c,'skillId'))) || tactics.length !== 1 || !exact(id) ||
      slot !== 2 || rows.filter(c => own(c,'slot') === slot).length !== 1 ||
      !positive(level)) return skip(unit)

  const rank = id - GROUP, def = catalog.get(id), rawRank = own(raw,'star'), minRank = 1 + 5 * rank
  // The compact row confirms the skill and clock; the distinct PvP effect
  // and marker rows, not their siblings' parameters, pin the self branch.
  if (def?.g !== GROUP || (def.s ?? 0) !== rank || def.nr !== minRank ||
      level > caps[rank] || def.ml !== caps[rank] ||
      (rawRank != null && (!Number.isSafeInteger(rawRank) || rawRank < minRank || rawRank >= minRank + 5)) ||
      def.at !== 2 || def.na || def.tt || def.pv || def.tp || def.ob ||
      def.cd !== RAW_CLOCK || def.iv !== RAW_CLOCK ||
      def.bf !== [id, 502600, id + 20].join('|') ||
      def.dp?.[0]?.[0] !== bases[rank] || def.dp[0][1] !== .002 ||
      skillOf(id) || !Array.isArray(unit.skills) || unit.skills.some(s => family(s?.id))) return skip(unit)

  const proof = openedScarlettFlameBarrierEvidence(openedReport, roster, unit.slot)
  if (!proof || proof.skillId !== id || proof.skillLevel !== level ||
      proof.cooldownSpeed !== Math.fround(SPEED_BPS / 10000)) return skip(unit)
  const awakeningProof = 'immutable-original-opening-zero'

  // A projected native-format buff for the living caster after issue: not an
  // opening stat, a shield, a hostile hit, or an adjacent-recipient guess.
  const value = bases[rank] + .002 * level
  const projected = {id, at:CLOCK, every:CLOCK, ratio:0, enemyCount:0, slots:{}, gorilla:0, rule:null,
    state:{dealt:1, taken:1, staticDealt:1, countered:0}, shield:null,
    buffs:[{id, every:WINDOW, count:1, onEnemy:false, slots:new Map(), selfWeight:1,
      effects:new Map([[STAT,value]])}]}
  return {unit:{...unit, skills:[...unit.skills,projected]},
    applied:{kind:KIND,basis:BASIS,evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',
      heroId:HERO,skillId:id,effectId:10*id,markerId:id,skillLv:level,durationMs:WINDOW,
      firstMs:CLOCK,repeatMs:CLOCK,openingCooldownBps:SPEED_BPS,awakeningProof}}
}
