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
    let detail = text[locale]
    const a=row.amount
    if (a?.basis==='skill-table-estimate' && a.reportVerified===false && a.sourceVersion==='1.0.328' &&
        Number.isSafeInteger(a.level) && a.level>=1 && a.level<30 && a.amountBps===1200+a.level*10) {
      const pct=new Intl.NumberFormat(locale,{style:'percent',maximumFractionDigits:1}).format(a.amountBps/10000)
      detail = locale==='zh' ? `按技能表估算，等级 ${a.level} 的攻击增益生效时为空军友军提高 ${pct} 攻击，持续 10 秒。` :
        locale==='de' ? `Laut Fähigkeitstabelle gewährt der Bonus auf Stufe ${a.level} betroffenen Luftwaffen-Verbündeten 10 Sekunden lang +${pct} Angriff (Schätzung).` :
        `At level ${a.level}, the skill table estimates +${pct} ATK for 10 seconds when an Aircraft ally receives the buff.`
    }
    return 'AB'[row.side]+' '+actor+' · '+skillName(row.skillId,locale)+(locale==='zh'?'：':': ')+detail
  })
}
