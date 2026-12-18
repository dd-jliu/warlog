import { heroes } from './dict/heroes.js'
import { skillName } from './dict/skillnames.js'
import { isV41AdamTeamDefenseWindow } from './sim41-adam-team-defense-window.js'

const prose={
  zh:seconds=>`团队防御增益在生效后持续 ${seconds} 秒。`,
  en:seconds=>`When applied, the team defense buff lasts ${seconds} seconds.`,
  de:seconds=>`Wird der Team-Verteidigungsbonus gewährt, hält er ${seconds} Sekunden.`
}

export function v41AdamTeamDefenseWindowNotes(applied,language) {
  const locale=Object.hasOwn(prose,language)?language:'en'
  const f=new Intl.NumberFormat(locale,{maximumFractionDigits:2})
  return (applied??[]).filter(isV41AdamTeamDefenseWindow).map(row=>{
    const actor=heroes[row.heroId]?.[locale]||heroes[row.heroId]?.name||'#'+row.heroId
    return 'AB'[row.side]+' '+actor+' · '+skillName(row.skillId,locale)+(locale==='zh'?'：':': ')+prose[locale](f.format(row.toMs/1000))
  })
}
