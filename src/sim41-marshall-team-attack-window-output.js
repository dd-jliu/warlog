import { heroes } from './dict/heroes.js'
import { skillName } from './dict/skillnames.js'

export const isMarshallTeamAttackWindow = row => row?.kind === 'marshall-first-team-attack-window'
const text = {
  en: 'For living regular heroes on Marshall’s side who received the first cast’s attack buff (including Marshall himself if selected), the simulation used 8 seconds from each grant. Later casts are unchanged.',
  zh: '首次施放时，获得攻击加成的本方存活常规英雄（包括被选中的马歇尔自己）各自从生效起计 8 秒。后续施放不变。',
  de: 'Beim ersten Einsatz galt der Angriffsbonus für jeden lebenden regulären Helden auf Marshalls Seite, der ihn erhielt (einschließlich Marshall selbst, falls ausgewählt), ab Erhalt 8 Sekunden. Spätere Einsätze bleiben unverändert.'
}
export function marshallTeamAttackWindowNotes(applied, language) {
  const lang = Object.hasOwn(text, language) ? language : 'en'
  return (applied ?? []).filter(isMarshallTeamAttackWindow).map(row =>
    'AB'[row.side] + ' ' + (heroes[50008][lang] || heroes[50008].name) + ' · ' +
      skillName(500855, lang) + (lang === 'zh' ? '：' : ': ') + text[lang])
}
