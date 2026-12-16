// The Overlord's training. A report carries one level per training id, and the bond rating
// is the level of training 100000 read through the game's grade table: every ten levels open
// a new tier, and the grade inside the tier is the numeral the game draws next to its title.
import { bondGrades } from './dict/dominator.js'

const BOND = 100000
// The three trainings dominator_train_group names, by the id a report sends them under.
export const TRAININGS = { 110000: 'jointAttack', 120000: 'defenseSupport', 130000: 'survivalTraining' }

const levelOf = (list, id) => {
  const level = Number((list || []).find(t => Number(t?.trainId) === id)?.level)
  return Number.isFinite(level) ? level : null
}

// The rating a bond level carries: the grade inside its tier, the tier itself, the game's
// colour index for it and the locale key of its title. A level the table does not carry
// keeps the level and leaves the grade unknown rather than guessing a tier.
export function bondRating(level) {
  const row = bondGrades[level]
  if (!row) return { level, grade: null, tier: null, color: null, key: null }
  return { level, grade: row.grade, tier: row.tier, color: row.color, key: row.key }
}

// The trainings of one Overlord, or null when the report carries none of them.
export function dominatorTrain(list) {
  if (!Array.isArray(list) || !list.length) return null
  const train = {}
  const bond = levelOf(list, BOND)
  if (bond !== null) train.bond = bondRating(bond)
  for (const [id, name] of Object.entries(TRAININGS)) {
    const level = levelOf(list, Number(id))
    if (level !== null) train[name] = level
  }
  return Object.keys(train).length ? train : null
}
