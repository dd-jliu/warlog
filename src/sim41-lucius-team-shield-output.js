import { heroes } from './dict/heroes.js'
import { skillName } from './dict/skillnames.js'
import { isV41LuciusTeamShieldWindow } from './sim41-lucius-team-shield-window.js'
import { isV41LuciusAidShieldWindow } from './sim41-lucius-aid-shield-window.js'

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

const aidNotes = {
  zh:'已有的援护护盾生效后持续 3 秒；触发和护盾对象仍按原来的方式估算。',
  en:'The existing aid shield lasts 3 seconds after application. Its trigger and recipients are still approximations.',
  de:'Der bestehende Unterstützungsschild hält nach der Anwendung 3 Sekunden. Auslöser und Empfänger werden weiterhin nur angenähert.'
}
export function v41LuciusAidShieldWindowNotes(applied,language) {
  const locale=Object.hasOwn(aidNotes,language)?language:'en'
  return (applied??[]).filter(isV41LuciusAidShieldWindow).map(row=>{
    const actor=heroes[row.heroId]?.[locale]||heroes[row.heroId]?.name||'#'+row.heroId
    const name=skillName(row.skillId,locale).replace(/<\/?color(?:=#[0-9a-f]{6})?>/gi,'')
    return 'AB'[row.side]+' '+actor+' · '+name+(locale==='zh'?'：':': ')+aidNotes[locale]
  })
}
