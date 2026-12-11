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
