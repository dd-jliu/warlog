// Exclusion only for the existing EW child write. Does not grant Counter
// Defense, alter learned amounts or expiry, or touch base Spike Armor.
export function isAdamEwSpikeWrite(heroId, skillId, markerId, onEnemy) {
  return heroId === 50022 && skillId === 502255 && markerId === 502225 && onEnemy === false
}
export function allowsAdamEwRecipient(regular, slot, army) {
  return regular === true && (slot === 1 || slot === 2) && army === 'missile'
}
