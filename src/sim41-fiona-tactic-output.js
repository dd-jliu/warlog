// This note is about repeated tactics, not about opening attacks.
import { heroes } from './dict/heroes.js'
import { skillName } from './dict/skillnames.js'
import { isV41FionaTacticCadence } from './sim41-fiona-tactic-clock.js'

const prose={
  zh:(old,next)=>`后续施放间隔从 ${old} 秒缩短至 ${next} 秒（开场冷却速度 +10%）。`,
  en:(old,next)=>`Repeat interval: ${old} → ${next} seconds (+10% opening cooldown speed).`,
  de:(old,next)=>`Abstand zwischen weiteren Einsätzen: ${old} → ${next} Sekunden (+10 % Abklinggeschwindigkeit zu Beginn).`
}

export function v41FionaTacticCadenceNotes(applied,language){
  const locale=Object.hasOwn(prose,language)?language:'en'
  const f=new Intl.NumberFormat(locale,{maximumFractionDigits:2})
  return (applied??[]).filter(row=>isV41FionaTacticCadence(row)&&(row.side===0||row.side===1)&&
    Number.isSafeInteger(row.slot)&&row.slot>=1&&row.slot<=5).map(row=>{
    const actor=heroes[row.heroId]?.[locale]||heroes[row.heroId]?.name||'#'+row.heroId
    const name=skillName(row.skillId,locale)
    const detail=prose[locale](f.format(row.stockRepeatMs/1000),f.format(row.repeatMs/1000))
    return 'AB'[row.side]+' '+actor+' · '+name+(locale==='zh'?'：':': ')+detail
  })
}
