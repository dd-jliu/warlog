import { isV41ScarlettSelfEstimate } from './sim41-scarlett-self-estimate.js'
import { heroes } from './dict/heroes.js'
import { skillName } from './dict/skillnames.js'
import { isV41ScarlettShieldWindow, isScarlettSelfShieldShareReceipt } from './sim41-scarlett-shield-window.js'

const text = {
  zh:'该战技的护盾在生效后持续 9 秒。',
  en:'When applied, the tactic’s shield lasts 9 seconds.',
  de:'Wird der Taktikschild gewährt, hält er 9 Sekunden.'
}

export function v41ScarlettShieldWindowNotes(applied,language) {
  const locale = Object.hasOwn(text,language) ? language : 'en'
  return (applied ?? []).filter(isV41ScarlettShieldWindow).map(row => {
    const actor = heroes[row.heroId]?.[locale] || heroes[row.heroId]?.name || '#'+row.heroId
    return 'AB'[row.side]+' '+actor+' · '+skillName(row.skillId,locale)+(locale==='zh'?'：':': ')+text[locale]
  })
}

const estimateCopy = {
  zh: '技能表估算：只减少 Scarlett 自己受到的伤害，持续 9 秒；不包括队友减伤或护盾，未经实战战报确认。',
  en: 'Skill-table estimate: reduces damage to Scarlett herself for 9 seconds. No ally reduction or shield. Not confirmed by battle reports.',
  de: 'Schätzung aus den Fähigkeitstabellen: Verringert 9 Sekunden lang nur Scarlets erlittenen Schaden. Keine Schadensminderung für Verbündete und kein Schild. Nicht durch Kampfberichte bestätigt.'
}
export function v41ScarlettSelfEstimateNotes(applied, language) {
  const locale = Object.hasOwn(estimateCopy, language) ? language : 'en'
  return (applied ?? []).filter(isV41ScarlettSelfEstimate).map(row =>
    'AB'[row.side] + ' Scarlett · ' + skillName(row.skillId, locale) +
    (locale === 'zh' ? '：' : ': ') + estimateCopy[locale])
}

const selfShieldCopy = {
  zh: '斯卡蕾特 · 火焰壁垒：护盾不再分给自己，原有分配比例不变。',
  en: 'Scarlett · Flame Barrier: the shield is no longer assigned to herself; the original distribution shares are unchanged.',
  de: 'Scarlett · Flammenbarriere: Der Schild wird nicht mehr ihr selbst zugewiesen; die ursprünglichen Verteilungsanteile bleiben unverändert.'
}
export function scarlettSelfShieldShareNotes(applied, language) {
  const locale = Object.hasOwn(selfShieldCopy, language) ? language : 'en'
  return (applied ?? []).filter(isScarlettSelfShieldShareReceipt).map(() => selfShieldCopy[locale])
}
