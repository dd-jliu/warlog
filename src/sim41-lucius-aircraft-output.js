import { isLuciusAircraftExcludedReceipt } from './sim41-lucius-aircraft-scope.js'

const notes = {
  zh: '卢修斯 · 骑士精神Ⅱ型：专武额外减伤只对空军生效，已跳过选中的坦克或导弹英雄，没有改选目标。',
  en: 'Lucius · Knight’s Spirit II: the exclusive-weapon extra damage reduction applies only to Aircraft; selected Tank or Missile heroes were skipped without choosing a replacement.',
  de: 'Lucius · Ritterlichkeit II: Die zusätzliche Schadensreduktion der Spezialwaffe gilt nur für Lufteinheiten; ausgewählte Panzer- oder Raketenhelden wurden ohne Ersatz übersprungen.'
}
export function luciusAircraftExcludedNotes(applied, language) {
  const locale = Object.hasOwn(notes, language) ? language : 'en'
  return (applied ?? []).filter(isLuciusAircraftExcludedReceipt).map(() => notes[locale])
}
