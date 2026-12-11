import { chips } from './dict/chips.js'
import { science } from './dict/science.js'

export const chipName = id => chips[id]?.name || '#' + id
export const scienceName = id => science[id]?.name || '#' + id
