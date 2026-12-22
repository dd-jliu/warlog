import { heroes } from './dict/heroes.js'
import { skillName } from './dict/skillnames.js'
import { isV41MurphyBarrierWindow, isV41MurphyBarrierAmount } from './sim41-murphy-barrier-window.js'

const text={
  zh:'该战技的原有减伤生效后持续 8 秒。',
  en:'When applied, the tactic’s existing damage reduction lasts 8 seconds.',
  de:'Wird die Schadensreduktion der Taktik gewährt, hält sie 8 Sekunden.'
}
const amountText={
  zh:p=>`该阶段名义属性值为 ${p}%，不代表固定少受 ${p}% 伤害。`,
  en:p=>`Uses this stage’s nominal ${p}% effect value, not a flat ${p}% damage reduction.`,
  de:p=>`Modelliert den Nennwert dieser Stufe von ${p.replace('.',',')} %, keine pauschale Schadensminderung.`
}
export function v41MurphyBarrierWindowNotes(applied,lang){
  const locale=Object.hasOwn(text,lang)?lang:'en'
  return (applied??[]).filter(isV41MurphyBarrierWindow).map(row=>{
    const actor=heroes[row.heroId]?.[locale]||heroes[row.heroId]?.name||'#'+row.heroId
    return 'AB'[row.side]+' '+actor+' · '+skillName(row.skillId,locale)+(locale==='zh'?'：':': ')+text[locale]+(isV41MurphyBarrierAmount(row)?' '+amountText[locale](String(100*row.toValue)):'')
  })
}
