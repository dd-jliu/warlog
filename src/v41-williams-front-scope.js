// 1.0.328: only 500755 -> 5007100 -> 500710 is the front row grant.
// Exclude an invalid stock draw; do not model both front recipients or refill.
export function excludesWilliamsFrontWrite({
  heroId, skillId, markerId, onEnemy, recipientRegular, recipientSlot
} = {}) {
  return heroId === 50007 && skillId === 500755 && markerId === 500710 &&
    onEnemy === false && !(recipientRegular === true && (recipientSlot === 1 || recipientSlot === 2))
}
