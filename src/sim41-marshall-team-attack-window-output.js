import { heroes } from './dict/heroes.js'
import { skillName } from './dict/skillnames.js'

export const isMarshallTeamAttackWindow = row => row?.kind === 'marshall-first-team-attack-window'
const text = {
  en: 'For allies who received the first cast’s attack buff, the simulation used 8 seconds from each grant. Later casts are unchanged.',
  zh: '首次施放时，获得攻击加成的队友各自从生效起计 8 秒。后续施放不变。',
  de: 'Beim ersten Einsatz galt der Angriffsbonus für jeden betroffenen Verbündeten ab Erhalt 8 Sekunden. Spätere Einsätze bleiben unverändert.'
}
export function marshallTeamAttackWindowNotes(applied, language) {
  const lang = Object.hasOwn(text, language) ? language : 'en'
  return (applied ?? []).filter(isMarshallTeamAttackWindow).map(row =>
    'AB'[row.side] + ' ' + (heroes[50008][lang] || heroes[50008].name) + ' · ' +
      skillName(500855, lang) + (lang === 'zh' ? '：' : ': ') + text[lang])
}
