// Gold Sarah: level scales an existing allied Aircraft attack marker, not direct damage.
import { heroSkills } from './dict/heroskills.js'
import { castIntervalOf } from './castinterval.js'
import { skillOf } from './skillmodel.js'
import { matchBaseOpening } from './sim41-base-marker-opening.js'

const HERO = 50027, SKILL = 502715, STAT = 75151
const SLOT_IDS = [502705, SKILL, 502725, 502735]
const slots = [94, 90, 83, 88, 7]
const enemySlots = [82, 86, 87, 82, 88]
const def = heroSkills[HERO]?.skills.find(row => row.id === SKILL)
const fit = skillOf(SKILL), cadence = castIntervalOf(SKILL)
const stock = fit?.buffs?.[SKILL]
const tableMatches = def?.g === 502710 && def.s === 5 && def.ml === 30 && def.nr === 26 &&
  def.at === 2 && def.bf === String(SKILL) && def.tc === '3' && def.cd === 10000 && def.iv === 10000 &&
  def.dp?.[1]?.length === 2 && def.dp[1][0] === .12 && def.dp[1][1] === .001 &&
  fit?.heroes?.length === 1 && fit.heroes[0] === HERO && fit.firstCastMs === 9090 && fit.intervalMs === 9090 &&
  cadence?.ms === 9090 && cadence.from === 'log' && fit.damageOverAttack?.median === 1.402 &&
  Object.keys(fit.buffs ?? {}).length === 1 && stock?.durationMs === 28444 && stock.removes === 0 &&
  stock.perCast === 5 && Object.keys(stock.effects ?? {}).length === 1 && stock.effects[STAT]?.value === .15

export function isSarahSubmaxCarry(hero) {
  if (hero?.id !== HERO || hero.star !== 26 || hero.weapon !== 0 || !Array.isArray(hero.skills)) return false
  const seen = new Set()
  for (const s of hero.skills) {
    if (!Number.isInteger(s?.slot) || s.slot < 1 || s.slot > 4 || seen.has(s.slot) ||
        s.skillId !== SLOT_IDS[s.slot-1] || !Number.isInteger(s.skillLv) || s.skillLv < 1 ||
        s.skillLv > (s.slot === 4 ? 1 : s.slot === 2 ? 29 : 30)) return false
    seen.add(s.slot)
  }
  return seen.has(2)
}
export const openedSarahSubmax = (player, report) =>
  matchBaseOpening(player, report, isSarahSubmaxCarry, {explicitZeroAwakening:true,requireUnlocked:true})

function isStockWindow(c) {
  const b = c?.buffs?.[0]
  return c?.id === SKILL && c.at === 9090 && c.every === 9090 && c.ratio === 1.402 &&
    c.enemyCount === 6 && c.gorilla === 49 && c.rule === null && c.shield === null &&
    c.slots && Object.keys(c.slots).length === 5 && enemySlots.every((v,k) => c.slots[k+1] === v) &&
    Array.isArray(c.buffs) && c.buffs.length === 1 && b?.id === SKILL && b.every === 10000 && b.onEnemy === false &&
    b.selfWeight === 89 && b.count === 5 && b.slots instanceof Map && b.slots.size === 5 &&
    slots.every((v,k) => b.slots.get(k+1) === v) && b.effects instanceof Map &&
    b.effects.size === 1 && b.effects.get(STAT) === .15
}

// Runs once during compilation, only after the existing ten-second branch.
// Return a copy of the marker template, not an opening stat or a second grant.
export function applySarahSubmax(player, report, unit) {
  if (!tableMatches || unit?.id !== HERO || unit.army !== 'air' || unit.gorilla !== false ||
      unit.target === false || !Array.isArray(unit.skills)) return null
  const proof = openedSarahSubmax(player, report)
  if (!proof || proof.slot !== unit.slot || player.heroes[proof.slot-1].hp !== unit.hp) return null
  const family = unit.skills.filter(s => s?.id >= 502710 && s.id <= SKILL)
  const cast = family[0]
  if (family.length !== 1 || !isStockWindow(cast)) return null
  const level = player.heroes[proof.slot-1].skills.find(s => s.slot === 2).skillLv
  const marker = cast.buffs[0], amountBps = 1200 + level * 10
  const replacement = {...cast,buffs:[{...marker,effects:new Map([[STAT,amountBps/10000]])}]}
  return {unit:{...unit,skills:unit.skills.map(s => s === cast ? replacement : s)},
    amount:{level,amountBps,basis:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328'}}
}
