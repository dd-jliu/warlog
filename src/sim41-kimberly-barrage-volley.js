// V4.1-only runtime volley for Kimberly's exact carried Barrage Strike II
// (500955). The fitted skill table stores one individual-entry median ratio
// (0.0887) and the P1 declaration cardinality (enemyTargets mode 1), which the
// stock scheduler paid as one immediate hit per 9,090 ms dispatch. Direct
// ordinary-PvP report parses and the 1.0.328 source row show a multi-target
// volley instead. This rule keeps the fitted per-hit ratio, fitted slots and
// fitted clock untouched and only expands one dispatch into 16 weighted hits
// drawn with replacement over live targets. No skill-model data is changed.
import { heroSkills } from './dict/heroskills.js'
import { heroes } from './dict/heroes.js'
import { skillName } from './dict/skillnames.js'
import { castIntervalOf } from './castinterval.js'
import { skillOf } from './skillmodel.js'

const HERO = 50009, BARRAGE = 500955, FAMILY = 500950, EFFECT = 5009550
const ENTRY_COUNT = 16, NOMINAL_ENTRY_INTERVAL_MS = 100
const FIRST_MS = 9090, REPEAT_MS = 9090, PER_HIT_RATIO = 0.0887, DECLARED_TARGETS = 1
const MIN_WEAPON = 10, MAX_WEAPON = 30
// 1.0.328 exclusive-weapon skill-level caps for weapon levels 10..30.
const EW_CAPS = Object.freeze([33,33,34,34,34,35,35,35,36,36,36,
  37,37,37,38,38,38,39,39,39,40])
const KIND = 'kimberly-barrage-volley'
const EVIDENCE = 'direct-report-volley'
const SOURCE_VERSION = '1.0.328'
const SOURCE_NOTE = 'V4.1 runtime volley for Kimberly 500955: fitted per-entry ratio 0.0887 and 9090 ms clock are unchanged; the 1.0.328 row dp declares 16 projectile entries. Direct ordinary-PvP CDN report parses: 43 reports, 55 Kimberly caster instances, 131 500955 releases; first release 9090 ms in 53/53 instances; 70/78 consecutive gaps 9090 ms (8 extra 81-225 ms releases after 27270 ms not modeled); 1 declared target in 131/131 casts; early full-roster positive entries median 18 (IQR 16-20) and arrivals median 17 over median 6 distinct recipients (n=50), all-cast positive entries median 20 (IQR 16-72) over median 5 distinct recipients (n=131); non-crit hit/ATK median 0.10 (IQR 0.05-0.63, n=3701). Not verified or modeled: arrival stagger (+200 ms first, ~100 ms grid), per-projectile target order/retargeting, the 8 extra releases, the separate 500960 timer, and absolute per-hit magnitude (fitted median 0.0887 vs sample median 0.10); all 16 entries settle at the release time against the release-time live roster and are not rerolled after a kill; 3 opponent-side mirror instances lacked player metadata. No outcome labels read.'

export const KIMBERLY_BARRAGE_VOLLEY = Object.freeze({
  heroId: HERO, skillId: BARRAGE, effectId: EFFECT,
  firstCastMs: FIRST_MS, repeatMs: REPEAT_MS,
  declaredTargets: DECLARED_TARGETS, entryCount: ENTRY_COUNT,
  nominalEntryIntervalMs: NOMINAL_ENTRY_INTERVAL_MS, perHitRatio: PER_HIT_RATIO,
  minWeaponLevel: MIN_WEAPON, maxWeaponLevel: MAX_WEAPON,
  evidence: EVIDENCE, reportVerified: true, sourceVersion: SOURCE_VERSION,
  sourceNote: SOURCE_NOTE
})

const own = (o, k) => o && typeof o === 'object' ? Object.getOwnPropertyDescriptor(o, k)?.value : undefined
const positive = n => Number.isSafeInteger(n) && n > 0
const unchanged = (unit, reason) => ({ unit, receipt: null, reason })
const SKILL_KEYS = ['id','every','at','ratio','enemyCount','slots','gorilla','rule','state','buffs','shield']

function knownSource() {
  const cat = heroSkills[HERO]?.skills ?? []
  const family = cat.filter(s => s.g === FAMILY)
  const row = cat.filter(s => s.id === BARRAGE)
  const r = row[0]
  if (row.length !== 1 || family.length !== 6 || r.g !== FAMILY || r.s !== 5 || r.ml !== 30 ||
      r.nr !== 26 || r.at !== 1 || r.iv !== 10000 || r.cd !== 10000 || r.dr !== 2.2 ||
      r.pr !== 2 || r.dt !== 2 || r.oc !== '4' || !Array.isArray(r.dp) || r.dp.length !== 2 ||
      r.dp[0]?.[0] !== ENTRY_COUNT || r.dp[0]?.[1] !== 0 ||
      r.dp[1]?.[0] !== 1.3508 || r.dp[1]?.[1] !== 0.0506) return null
  const learned = skillOf(BARRAGE), interval = castIntervalOf(BARRAGE)
  const counts = Object.entries(learned?.enemyTargets ?? {})
  if (learned?.heroes?.length !== 1 || learned.heroes[0] !== HERO ||
      !(learned.castsWithDamage > 0) || learned.firstCastMs !== FIRST_MS ||
      learned.intervalMs !== REPEAT_MS || learned.damageOverAttack?.median !== PER_HIT_RATIO ||
      !(learned.damageOverAttack?.n > 0) || !counts.length ||
      !counts.every(([k]) => k === '0' || k === '1') ||
      !((learned.enemyTargets['1'] ?? 0) > (learned.enemyTargets['0'] ?? 0)) ||
      Object.keys(learned.buffs || {}).length || learned.shields != null ||
      interval?.ms !== REPEAT_MS || interval.from !== 'log') return null
  return { cat, learned }
}

/**
 * Expand one verified carried Barrage Strike II into a 16-entry volley.
 * The compiled skill keeps its fitted clock, ratio, slots and Gorilla weight;
 * only the runtime-only volley count is added. A malformed carry, contradictory
 * weapon/skill tier, source drift or competing schedule abstains instead of
 * changing the roster.
 */
export function applyV41KimberlyBarrageVolley(rawHero, unit, index) {
  const rawId = own(rawHero, 'id'), hp = own(rawHero, 'hp'), unitType = own(rawHero, 'unitType')
  if (rawId !== HERO || unit?.id !== HERO || (unitType !== undefined && unitType !== 1) ||
      unit.target === false || !Number.isFinite(hp) || !(hp > 0) || hp !== unit.hp ||
      !Number.isFinite(unit.attack) || !(unit.attack > 0) ||
      !positive(unit.slot) || unit.slot > 5 || unit.slot !== index + 1 ||
      unit.army !== 'tank' || unit.gorilla !== false)
    return unchanged(unit, 'unverified-kimberly-volley-actor')
  const weapon = own(rawHero, 'weapon')
  if (!Number.isSafeInteger(weapon) || weapon < MIN_WEAPON || weapon > MAX_WEAPON)
    return unchanged(unit, 'unverified-kimberly-volley-weapon')
  const source = knownSource()
  if (!source) return unchanged(unit, 'kimberly-volley-source-or-model-drift')
  const known = new Map(source.cat.map(s => [s.id, s]))
  const carried = own(rawHero, 'skills')
  if (!Array.isArray(carried) || !carried.length || carried.length > 64)
    return unchanged(unit, 'unverified-kimberly-volley-carry')
  const rows = Array.from({ length: carried.length }, (_, i) => {
    const s = own(carried, i)
    return s && typeof s === 'object'
      ? { skillId: own(s, 'skillId'), skillLv: own(s, 'skillLv'), slot: own(s, 'slot') } : null
  })
  if (rows.some(r => !r || !known.has(r.skillId)) ||
      new Set(rows.map(r => r.slot)).size !== rows.length ||
      new Set(rows.map(r => r.skillId)).size !== rows.length ||
      rows.some(r => !Number.isSafeInteger(r.slot) || r.slot < 0 ||
        !Number.isSafeInteger(r.skillLv) || r.skillLv < 1))
    return unchanged(unit, 'unverified-kimberly-volley-carry')
  const parents = rows.filter(r => known.get(r.skillId).g === FAMILY)
  const carry = parents[0]
  if (parents.length !== 1 || carry.skillId !== BARRAGE)
    return unchanged(unit, 'missing-or-competing-kimberly-volley-parent')
  if (carry.skillLv > EW_CAPS[weapon - MIN_WEAPON])
    return unchanged(unit, 'unverified-kimberly-volley-skill-level')
  if (!Array.isArray(unit.skills))
    return unchanged(unit, 'kimberly-volley-compiled-skills-missing')
  const familyIds = new Set(source.cat.filter(s => s.g === FAMILY).map(s => s.id))
  const compiled = unit.skills.filter(s => s?.id === BARRAGE)
  if (compiled.length !== 1 ||
      unit.skills.some(s => s !== compiled[0] && familyIds.has(s?.id)))
    return unchanged(unit, 'missing-or-competing-kimberly-volley-schedule')
  const target = compiled[0]
  if (Object.hasOwn(target, 'volley'))
    return unchanged(unit, 'kimberly-volley-already-applied')
  if (Object.keys(target).length !== SKILL_KEYS.length ||
      !SKILL_KEYS.every(k => Object.hasOwn(target, k)))
    return unchanged(unit, 'kimberly-volley-compiled-shape-drift')
  const slots = target.slots
  if (target.id !== BARRAGE || target.at !== FIRST_MS || target.every !== REPEAT_MS ||
      target.ratio !== PER_HIT_RATIO || target.enemyCount !== DECLARED_TARGETS ||
      target.rule !== null || target.shield !== null ||
      !Array.isArray(target.buffs) || target.buffs.length !== 0 ||
      !slots || typeof slots !== 'object' ||
      !Object.values(slots).every(v => Number.isFinite(v) && v >= 0) ||
      !Object.values(slots).some(v => v > 0) ||
      !Number.isFinite(target.gorilla) || target.gorilla < 0 ||
      !(target.state?.dealt > 0) || !(target.state?.taken > 0) ||
      !(target.state?.staticDealt > 0) || !(target.state?.countered >= 0) ||
      !Number.isFinite(target.state?.dealt) || !Number.isFinite(target.state?.taken) ||
      !Number.isFinite(target.state?.staticDealt) || !Number.isFinite(target.state?.countered))
    return unchanged(unit, 'kimberly-volley-compiled-shape-drift')
  const expanded = { ...target, volley: ENTRY_COUNT }
  return {
    unit: { ...unit, skills: unit.skills.map(s => s === target ? expanded : s) },
    receipt: {
      kind: KIND, heroId: HERO, skillId: BARRAGE, effectId: EFFECT,
      slot: unit.slot, weaponLevel: weapon, skillLv: carry.skillLv,
      declaredTargets: DECLARED_TARGETS, entryCount: ENTRY_COUNT,
      nominalEntryIntervalMs: NOMINAL_ENTRY_INTERVAL_MS, perHitRatio: PER_HIT_RATIO,
      firstCastMs: FIRST_MS, repeatMs: REPEAT_MS,
      evidence: EVIDENCE, reportVerified: true, sourceVersion: SOURCE_VERSION,
      sourceNote: SOURCE_NOTE
    },
    reason: null
  }
}

export function isV41KimberlyBarrageVolleyReceipt(x) {
  return x?.kind === KIND && x.heroId === HERO && x.skillId === BARRAGE &&
    x.effectId === EFFECT && (x.side === 0 || x.side === 1) &&
    Number.isInteger(x.slot) && x.slot >= 1 && x.slot <= 5 &&
    Number.isInteger(x.weaponLevel) && x.weaponLevel >= MIN_WEAPON && x.weaponLevel <= MAX_WEAPON &&
    Number.isInteger(x.skillLv) && x.skillLv >= 1 && x.skillLv <= EW_CAPS[x.weaponLevel - MIN_WEAPON] &&
    x.declaredTargets === DECLARED_TARGETS && x.entryCount === ENTRY_COUNT &&
    x.nominalEntryIntervalMs === NOMINAL_ENTRY_INTERVAL_MS && x.perHitRatio === PER_HIT_RATIO &&
    x.firstCastMs === FIRST_MS && x.repeatMs === REPEAT_MS &&
    x.evidence === EVIDENCE && x.reportVerified === true &&
    x.sourceVersion === SOURCE_VERSION && x.sourceNote === SOURCE_NOTE
}

const TEXT = {
  zh: (entries, ms, ratio, reports, casts) =>
    '每次 ' + ms + ' 毫秒释放按 ' + entries + ' 个弹体条目结算为多目标齐射，每次命中沿用已拟合的单条伤害系数 ' + ratio +
    '，目标按实测站位权重有放回抽取；真实战报已验证释放时钟、条目数与多目标结构（' + reports + ' 份战报、' + casts +
    ' 次施放），到达时序与逐弹目标顺序未模拟。',
  en: (entries, ms, ratio, reports, casts) =>
    'each ' + ms + ' ms release resolves ' + entries + ' projectile entries as a multi-target volley; every hit reuses the fitted per-entry damage ratio ' +
    ratio + ' and draws targets with replacement by the measured slot weights. Battle reports verified the release clock, entry count and multi-target structure (' +
    reports + ' reports, ' + casts + ' casts); arrival timing and per-projectile target order are not simulated.',
  de: (entries, ms, ratio, reports, casts) =>
    'Jede Freigabe im Abstand von ' + ms + ' ms rechnet ' + entries + ' Projektil-Einträge als Mehrziel-Salve ab; jeder Treffer nutzt das angepasste Schadensverhältnis je Eintrag ' +
    ratio + ' und zieht Ziele mit Zurücklegen nach den gemessenen Position-Gewichten. Kampfberichte belegten Freigabe-Takt, Eintragszahl und Mehrziel-Struktur (' +
    reports + ' Berichte, ' + casts + ' Einsätze); Ankunftszeitpunkt und Zielreihenfolge je Projektil werden nicht simuliert.'
}
const REPORTS = 43, CASTS = 131

export function v41KimberlyBarrageVolleyNotes(applied, lang = 'en') {
  const locale = ['zh', 'en', 'de'].includes(lang) ? lang : 'en'
  const number = new Intl.NumberFormat(locale)
  const ratio = new Intl.NumberFormat(locale, { maximumFractionDigits: 4 }).format(PER_HIT_RATIO)
  return (applied ?? []).filter(isV41KimberlyBarrageVolleyReceipt).map(x => {
    const names = heroes[HERO]
    const actor = names?.[locale] || names?.name || 'Kimberly'
    const rawLabel = skillName(x.skillId, locale)
    const label = String(rawLabel || '').replace(/<[^>]*>/g, '')
      .replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/, '') || 'Barrage Strike II'
    const detail = TEXT[locale](number.format(x.entryCount), number.format(x.firstCastMs), ratio,
      number.format(REPORTS), number.format(CASTS))
    return 'AB'[x.side] + ' ' + actor + ' · ' + label + (locale === 'zh' ? '：' : ': ') + detail
  })
}
