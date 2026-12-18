// Detached V4.1 scope: suppress one fabricated, payload-free periodic timer.
// This does not predict the real child trigger, add a self effect, or generate
// any Barrage Strike booking, target, impact, damage or crit.
import { heroSkills } from './dict/heroskills.js'
import { skillOf } from './skillmodel.js'

const HERO = 50009, NORMAL = 500945, CHILD = 500960
const PERIODIC_FIRST = 3100, PERIODIC_REPEAT = 90000
const positive = n => Number.isSafeInteger(n) && n > 0
const unchanged = (unit, reason) => ({ unit, applied: null, reason })

function knownTrigger() {
  const cat = heroSkills[HERO]?.skills ?? []
  const child = cat.filter(x => x.id === CHILD), normal = cat.filter(x => x.id === NORMAL)
  const learned = skillOf(CHILD)
  // 1.0.328 exact source: EW30 adds 500960. Trigger 7, parent group
  // 500940|1, PvP effect 5009600 emits self 500941 and has no direct casts.
  return child.length === 1 && child[0].g === CHILD && child[0].tt === 7 &&
    child[0].at === 2 && child[0].bf === '500941' && child[0].iv === PERIODIC_REPEAT &&
    normal.length === 1 && normal[0].g === 500940 && normal[0].na === 1 &&
    learned?.heroes?.length === 1 && learned.heroes[0] === HERO &&
    learned.castsWithDamage === 0 && learned.intervalMs === PERIODIC_FIRST ? cat : null
}

/**
 * Prepare only a verified original EW30 Kimberly for the detached Alpha.
 * The caller must bind mode, original regular identity and stage from an
 * approved opened report or closed synthetic fixture, not weapon power.
 */
export function applyV41KimberlyTriggerSafety(rawHero, unit, { mode, originalRegular, weaponLevel } = {}) {
  if (mode !== 8 || originalRegular !== true || weaponLevel !== 30 || rawHero?.weapon !== weaponLevel ||
      rawHero.id !== HERO || unit?.id !== HERO || unit.target === false ||
      !positive(unit.slot) || unit.slot > 5 || !positive(rawHero.hp) || unit.hp !== rawHero.hp) {
    return unchanged(unit, 'unverified-kimberly-ew30-pvp-scope')
  }
  const cat = knownTrigger()
  if (!cat) return unchanged(unit, 'kimberly-trigger-source-or-model-drift')
  const rows = rawHero.skills
  if (!Array.isArray(rows) || !Array.isArray(unit.skills)) return unchanged(unit, 'unverified-kimberly-carry')
  const normalIds = new Set(cat.filter(s => s.na === 1).map(s => s.id))
  const normals = rows.filter(s => normalIds.has(s?.skillId)), children = rows.filter(s => s?.skillId === CHILD)
  const distinctSlot = row => Number.isSafeInteger(row?.slot) && row.slot >= 0 &&
    rows.filter(s => s?.slot === row.slot).length === 1
  if (normals.length !== 1 || normals[0].skillId !== NORMAL || !positive(normals[0].skillLv) ||
      !distinctSlot(normals[0]) || children.length !== 1 || children[0].skillLv !== 1 || !distinctSlot(children[0])) {
    return unchanged(unit, 'unverified-kimberly-carry')
  }
  const timers = unit.skills.filter(s => s?.id === CHILD), timer = timers[0]
  if (timers.length !== 1 || unit.skills.filter(s => s?.id === NORMAL).length !== 1 ||
      timer.at !== PERIODIC_FIRST || timer.every !== PERIODIC_REPEAT ||
      timer.ratio !== 0 || timer.enemyCount !== 0 || timer.gorilla !== 0 || timer.rule !== null ||
      !timer.slots || Object.keys(timer.slots).length !== 0 || timer.shield !== null ||
      !Array.isArray(timer.buffs) || timer.buffs.length !== 0) {
    return unchanged(unit, 'kimberly-unsupported-or-noninert-timer')
  }
  return {
    unit: { ...unit, skills: unit.skills.filter(s => s !== timer) },
    applied: {
      heroId: HERO, skillId: CHILD, effectId: 5009600,
      stockFirstMs: PERIODIC_FIRST, stockRepeatMs: PERIODIC_REPEAT,
      basis: 'inert-fake-periodic-trigger-clock-removed'
    },
    reason: null
  }
}


export function isV41KimberlyTriggerSuppression(row) {
  return row?.kind === 'kimberly-inert-trigger-suppression' &&
    row.basis === 'inert-fake-periodic-trigger-clock-removed' &&
    row.evidence === 'opened-exact-carry' && row.mode === 8 && row.weaponLevel === 30 &&
    row.heroId === HERO && row.skillId === CHILD &&
    (row.side === 0 || row.side === 1) && positive(row.slot) && row.slot <= 5
}
