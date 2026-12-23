import { isMarshallAttackWindowReceipt } from './sim41-marshall-attack-window.js'

const notes = {
  zh: '马歇尔 · 指挥：极限重启：专武 30 级首次施加的攻击加成持续 3 秒，原有持续时间为 28.614 秒。',
  en: 'Marshall · Command: Ultimate Reset: the attack buff from the first Lv. 30 exclusive-weapon grant lasts 3 seconds instead of the original 28.614 seconds.',
  de: 'Marshall · Befehl: Ultimatives Zurücksetzen: Der Angriffsbonus der ersten Anwendung der Spezialwaffe Stufe 30 hält 3 Sekunden statt der ursprünglichen 28.614 Sekunden.'
}
export function marshallAttackWindowNotes(applied, language) {
  const locale = Object.hasOwn(notes, language) ? language : 'en'
  return (applied ?? []).filter(isMarshallAttackWindowReceipt).map(() => notes[locale])
}
