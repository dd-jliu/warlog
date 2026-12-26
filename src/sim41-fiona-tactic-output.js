// This note is about repeated tactics, not about opening attacks.
import { heroes } from './dict/heroes.js'
import { skillName } from './dict/skillnames.js'
import { isV41FionaTacticCadence } from './sim41-fiona-tactic-clock.js'

const prose={
  zh:(old,next,first)=>`后续施放间隔从 ${old} 秒缩短至 ${next} 秒（开场冷却速度 +10%）。首次施放仍为 ${first} 秒。适用条件：开场必须明确记录唯一一条 +10% 的战技冷却速度增益；仅限该原生战技，已知专武须为 0–9 级。若携带普通攻击系列，仅能有一个；已知无专武时须为原版，专武 1–9 级时须为专武替换版；专武 20 级的导弹专家不在此范围。已知阶位 1–25，或明确无专武但技能超过 30 级时保留原间隔。缺失或未知数据仍可沿用旧估算，不代表确认符合解锁条件。`,
  en:(old,next,first)=>`Repeat interval: ${old} → ${next} seconds (+10% opening cooldown speed). First cast unchanged at ${first} seconds. Scope: exactly one explicitly recorded +10% opening tactic-cooldown bonus; only this native tactic, known exclusive weapon Lv. 0–9. If a normal-attack family is carried, there may be only one: the base family for known EW 0, or its replacement for EW 1–9. The EW20 Missile Specialist carry is excluded. Known ranks 1–25 or explicit EW 0 with skill above Lv. 30 keep the stock interval. Missing or unknown metadata may retain the legacy estimate, not unlock verification.`,
  de:(old,next,first)=>`Abstand zwischen weiteren Einsätzen: ${old} → ${next} Sekunden (+10 % Abklinggeschwindigkeit zu Beginn). Erster Einsatz unverändert nach ${first} Sekunden. Geltungsbereich: genau ein ausdrücklich erfasster Startbonus fürs Taktik-Abklingtempo von +10 %; nur diese Basistaktik, bekannte Spezialwaffe Stufe 0–9. Wird eine Standardangriffsfamilie mitgeführt, darf es nur eine sein: bei bekannter Waffenstufe 0 die Basisvariante, bei Stufe 1–9 ihre Exklusiv-Ersatzvariante. Der Raketen-Experten-Effekt von Waffenstufe 20 ist ausgeschlossen. Bekannte Ränge 1–25 oder explizit erfasste Spezialwaffe Stufe 0 mit Fertigkeit über Stufe 30 behalten den bisherigen Takt. Fehlende oder unbekannte Daten können die bisherige Schätzung beibehalten, sind aber kein Freischaltungsnachweis.`
}

export function v41FionaTacticCadenceNotes(applied,language){
  const locale=Object.hasOwn(prose,language)?language:'en'
  const f=new Intl.NumberFormat(locale,{maximumFractionDigits:2})
  return (applied??[]).filter(row=>isV41FionaTacticCadence(row)&&(row.side===0||row.side===1)&&
    row.firstMs===9090&&row.openingCooldownBps===1000&&row.basis==='observed-fiona-exact-opening-plus-ten'&&
    Number.isSafeInteger(row.slot)&&row.slot>=1&&row.slot<=5).map(row=>{
    const actor=heroes[row.heroId]?.[locale]||heroes[row.heroId]?.name||'#'+row.heroId
    const name=skillName(row.skillId,locale)
    const detail=prose[locale](f.format(row.stockRepeatMs/1000),f.format(row.repeatMs/1000),f.format(row.firstMs/1000))
    return 'AB'[row.side]+' '+actor+' · '+name+(locale==='zh'?'：':': ')+detail
  })
}
