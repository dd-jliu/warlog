import { chips } from './dict/chips.js'
import { science } from './dict/science.js'
import { heroes } from './dict/heroes.js'

export const chipName = id => chips[id]?.name || '#' + id
export const chipIcon = id => chips[id]?.icon || null
export const scienceName = id => science[id]?.name || '#' + id
export const scienceIcon = id => science[id]?.icon || null

// The hero table keeps the troop type as a number: 1 tank, 2 missile, 3 aircraft.
const ARMY = { 1: 'tank', 2: 'missile', 3: 'air' }
export const heroArmy = id => ARMY[heroes[id]?.army] || null
