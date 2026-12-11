import { equipment } from './dict/equipment.js'

export const gearName = id => equipment[id]?.name || '#' + id
export const gearIcon = id => equipment[id]?.icon || null

// The game packs stars and tier into one promotion code: every 5 is one star.
export const gearRank = promote => {
  const value = Number(promote) || 0
  return { stars: Math.floor(value / 5), tier: value % 5 }
}

export const gearRankText = promote => {
  const { stars, tier } = gearRank(promote)
  return tier ? stars + ' 星 ' + tier + ' 阶' : stars + ' 星'
}

export const gearSlot = g => Math.floor(g.equipId / 100) % 10

// Simulator: swap two weapons when they sit in the same slot. The hero list is
// edited in place, each hero's gear stays sorted by slot, and the outcome is
// 'swapped', 'type' (different slots) or 'same' (the same tile twice).
export function swapGear(heroes, a, b) {
  const ga = heroes[a.k]?.gear?.[a.m], gb = heroes[b.k]?.gear?.[b.m]
  if (!ga || !gb || (a.k === b.k && a.m === b.m)) return 'same'
  if (gearSlot(ga) !== gearSlot(gb)) return 'type'
  heroes[a.k].gear[a.m] = gb
  heroes[b.k].gear[b.m] = ga
  for (const h of heroes) h.gear.sort((x, y) => gearSlot(x) - gearSlot(y))
  return 'swapped'
}
