import { heroes } from './dict/heroes.js'
import { skillName } from './dict/skillnames.js'
import { isV41MurphyBarrierWindow } from './sim41-murphy-barrier-window.js'

const text={
  zh:'该战技的原有减伤生效后持续 8 秒。',
  en:'When applied, the tactic’s existing damage reduction lasts 8 seconds.',
  de:'Wird die Schadensreduktion der Taktik gewährt, hält sie 8 Sekunden.'
}
export function v41MurphyBarrierWindowNotes(applied,lang){
  const locale=Object.hasOwn(text,lang)?lang:'en'
  return (applied??[]).filter(isV41MurphyBarrierWindow).map(row=>{
    const actor=heroes[row.heroId]?.[locale]||heroes[row.heroId]?.name||'#'+row.heroId
    return 'AB'[row.side]+' '+actor+' · '+skillName(row.skillId,locale)+(locale==='zh'?'：':': ')+text[locale]
  })
}
