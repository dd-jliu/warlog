// 1.0.328: 500750-500755 -> 5007100 -> 500710 is the front row grant.
// All EW10-29 star ranks share the same pc:7/pn:2 targeting parameters.
// Exclude an invalid stock draw; do not model both front recipients or refill.
export function excludesWilliamsFrontWrite({
  heroId, skillId, markerId, onEnemy, recipientRegular, recipientSlot
} = {}) {
  return heroId === 50007 && skillId >= 500750 && skillId <= 500755 &&
    markerId === 500710 && onEnemy === false &&
    !(recipientRegular === true && (recipientSlot === 1 || recipientSlot === 2))
}
