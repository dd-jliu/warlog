import { heroes } from './dict/heroes.js'
import { skillName } from './dict/skillnames.js'
import { isV41LuciusTeamShieldWindow } from './sim41-lucius-team-shield-window.js'

const notes = {
  zh:'该战技的团队护盾在生效后持续 8 秒。',
  en:'When applied, the tactic’s team shield lasts 8 seconds.',
  de:'Wird der Taktik-Teamschild gewährt, hält er 8 Sekunden.'
}
export function v41LuciusTeamShieldWindowNotes(applied,language) {
  const locale=Object.hasOwn(notes,language)?language:'en'
  return (applied??[]).filter(isV41LuciusTeamShieldWindow).map(row=>{
    const actor=heroes[row.heroId]?.[locale]||heroes[row.heroId]?.name||'#'+row.heroId
    return 'AB'[row.side]+' '+actor+' · '+skillName(row.skillId,locale)+(locale==='zh'?'：':': ')+notes[locale]
  })
}
