import { heroes } from './dict/heroes.js'
import { skillName } from './dict/skillnames.js'
import { isV41SarahAllyWindow } from './sim41-sarah-ally-window.js'

const text = {
  zh:'空军友军的攻击增益生效后持续 10 秒。',
  en:'When applied, the Aircraft ally attack buff lasts 10 seconds.',
  de:'Wird der Angriffsbonus für Luftwaffen-Verbündete gewährt, hält er 10 Sekunden.'
}

export function v41SarahAllyWindowNotes(applied,language) {
  const locale = Object.hasOwn(text,language) ? language : 'en'
  return (applied ?? []).filter(isV41SarahAllyWindow).map(row => {
    const actor = heroes[row.heroId]?.[locale] || heroes[row.heroId]?.name || '#'+row.heroId
    return 'AB'[row.side]+' '+actor+' · '+skillName(row.skillId,locale)+(locale==='zh'?'：':': ')+text[locale]
  })
}
