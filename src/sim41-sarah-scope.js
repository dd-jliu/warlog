// Source 5027150 is the ally Aircraft-only branch. This checks only an
// already selected recipient of the existing modeled ally marker.
export function isSarahAircraftAllyWrite(heroId, skillId, markerId, onEnemy) {
  return heroId === 50027 && skillId === 502715 && markerId === 502715 && onEnemy === false
}
export function allowsSarahAircraftRecipient(regular, army) {
  return regular === true && army === 'air'
}
