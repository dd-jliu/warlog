// Local source coverage inventory. A catalog row is not a forecast or a verified wire event.
// No reports, database, network, or Fit parameters are read.
import assert from 'node:assert/strict'
import { heroSkills } from '../src/dict/heroskills.js'
import { heroes } from '../src/dict/heroes.js'
import { loadoutOf } from '../src/sim4.js'
import { skillOf } from '../src/skillmodel.js'
import { castIntervalOf } from '../src/castinterval.js'

export const GOLD_IDS = Object.freeze([
  50006,50007,50008,50009,50010,50013,50014,50015,50016,50017,
  50018,50019,50020,50021,50022,50023,50025,50026,50027,50028
])

const lane = new Map([
  ...[50009,50015,50016,50018,50019,50020].map(id=>[id,'arrival-targets']),
  ...[50006,50007,50008,50010,50014,50021].map(id=>[id,'support-trigger']),
  ...[50023,50025,50026,50028].map(id=>[id,'promoted-and-rare']),
  ...[50017,50013].map(id=>[id,'opening-clock']),
  ...[50022,50027].map(id=>[id,'ally-scope'])
])

function effectSummary(s, stock) {
  return {
    declaredDamageRatio: s.dr ?? null,
    declaredAction: s.ap ?? null,
    declaredBuff: s.bf ?? null,
    selector: { position: s.pc ?? null, positionCount: s.pn ?? null, troop: s.tc ?? null },
    model: stock ? {
      damage: stock.ratio > 0, buffs: stock.buffs.map(v=>v.id),
      shields: Boolean(stock.shield), targetCount: stock.enemyCount
    } : null,
  }
}

function inspect(heroId, s) {
  const skillLv = 1
  const tested = loadoutOf({id:heroId, skills:[{skillId:s.id, skillLv, slot:1}]})
  const stock = tested.find(x=>x.id===s.id)
  const exact = skillOf(s.id)?.heroes?.includes(heroId) === true
  const period = castIntervalOf(s.id)
  return {
    skillId: s.id, groupId: s.g ?? null, star: s.s ?? null, maxLevel: s.ml ?? null,
    trigger: { normal: s.tt ?? null, pvp: s.pv ?? null, parent: s.tp ?? null, isBasic: s.na===1 },
    clock: { declaredFirstMs: s.cd ?? null, declaredRepeatMs: s.iv ?? null,
      measuredRepeatSource: period?.from ?? null, stockFirstMs: stock?.at ?? null,
      stockRepeatMs: stock ? Number.isFinite(stock.every) ? stock.every : 'once' : null },
    effects: effectSummary(s, stock),
    status: stock ? (exact?'v4-exact-scheduled':'v4-fallback-scheduled') :
      (exact?'source-and-measured-not-scheduled':'source-listed-not-scheduled')
  }
}

export function goldSkillInventory() {
  const result = GOLD_IDS.map(heroId=>{
    const ref=heroSkills[heroId]
    assert.ok(ref?.quality===5, 'Expected current gold hero '+heroId)
    assert.ok(lane.has(heroId))
    assert.equal(new Set(ref.skills.map(s=>s.id)).size,ref.skills.length)
    const skills=ref.skills.map(s=>inspect(heroId,s))
    return {heroId,name:heroes[heroId]?.name??String(heroId),lane:lane.get(heroId),skills}
  })
  const rows=result.flatMap(h=>h.skills)
  return { scope:'compact source + V4 isolated carry probe at level 1; not validation', heroes:result,
    totalRows:rows.length, scheduledRows:rows.filter(r=>r.effects.model!==null).length }
}

if (process.argv[1]?.endsWith('/check-v41-gold-skill-inventory.mjs')) {
  const x=goldSkillInventory()
  if(process.argv[2]==='--json')console.log(JSON.stringify(x,null,2))
  else {
    assert.equal(process.argv.length,2,'Usage: node scripts/check-v41-gold-skill-inventory.mjs [--json]')
    console.log(JSON.stringify({...x,heroes:x.heroes.map(({skills,...h})=>({...h, listed:skills.length,
      scheduled:skills.filter(s=>s.effects.model!==null).length}))},null,2))
  }
}
