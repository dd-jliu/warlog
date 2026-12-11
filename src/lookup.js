import { chips } from './dict/chips.js'
import { science } from './dict/science.js'

export const chipName = id => chips[id]?.name || '#' + id
export const chipIcon = id => chips[id]?.icon || null
export const scienceName = id => science[id]?.name || '#' + id
export const scienceIcon = id => science[id]?.icon || null
