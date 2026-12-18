import { heroes } from './dict/heroes.js'
import { skillName } from './dict/skillnames.js'
import { isV41ScarlettShieldWindow } from './sim41-scarlett-shield-window.js'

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
