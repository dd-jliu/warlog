import { heroes } from './dict/heroes.js'
import { skillName } from './dict/skillnames.js'
import { isV41TeslaTacticCadence } from './sim41-tesla-tactic-clock.js'

const copy = {
  zh: (hero, skill, old, next) => `${hero} · ${skill}：开场冷却速度为 +10% 时，后续施放间隔估算为 ${next} 秒（原为 ${old} 秒）。首次施放不变。`,
  en: (hero, skill, old, next) => `${hero} · ${skill}: estimated repeat interval ${next} seconds (was ${old}) at +10% opening cooldown speed. The first cast is unchanged.`,
  de: (hero, skill, old, next) => `${hero} · ${skill}: geschätzter Abstand zwischen weiteren Einsätzen ${next} Sekunden (zuvor ${old}) bei +10 % Abklingtempo zu Beginn. Der erste Einsatz bleibt gleich.`
}

export function v41TeslaTacticCadenceNotes(applied, language) {
  const locale = Object.hasOwn(copy, language) ? language : 'en'
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 })
  return (applied ?? []).filter(row => isV41TeslaTacticCadence(row) && (row.side === 0 || row.side === 1) &&
    Number.isSafeInteger(row.slot) && row.slot >= 1 && row.slot <= 5).map(row =>
    'AB'[row.side] + ' ' + copy[locale](heroes[row.heroId]?.[locale] || heroes[row.heroId]?.name || 'Tesla', skillName(row.skillId, locale), number.format(row.stockRepeatMs / 1000),
      number.format(row.repeatMs / 1000)))
}
