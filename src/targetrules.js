// How a caster picks the enemy it hits. Every rule is an order of the enemy formation slots, best
// first: the first slot that still holds a living hero is the prediction. The generator scores each
// skill against all of them and stores the one that fits best together with its accuracy, so a
// simulator can replay a rule when it fits and sample the measured distribution when it does not.
const uniq = list => list.filter((v, i, a) => a.indexOf(v) === i)

export const targetRules = {
  'front row': () => [1, 2, 3, 4, 5],
  'back row': () => [3, 4, 5, 1, 2],
  'highest slot': () => [5, 4, 3, 2, 1],
  'own slot': c => uniq([c, 1, 2, 3, 4, 5]),
  'mirrored slot': c => uniq([6 - c, 1, 2, 3, 4, 5]),
  'odd 1 / even 2': c => (c % 2 ? [1, 2, 3, 4, 5] : [2, 1, 3, 4, 5]),
  'left 3 -> 1, right 2 -> 2': c => (c <= 3 ? [1, 2, 3, 4, 5] : [2, 1, 3, 4, 5]),
  'left 3 -> 1, right 2 -> 4': c => (c <= 3 ? [1, 2, 3, 4, 5] : [4, 5, 1, 2, 3]),
  'highest attack': (c, ctx) => [...ctx.alive].sort((x, y) => ctx.attack[y] - ctx.attack[x]),
  'lowest attack': (c, ctx) => [...ctx.alive].sort((x, y) => ctx.attack[x] - ctx.attack[y]),
  'highest hit points': (c, ctx) => [...ctx.alive].sort((x, y) => ctx.hp[y] - ctx.hp[x]),
  'lowest hit points': (c, ctx) => [...ctx.alive].sort((x, y) => ctx.hp[x] - ctx.hp[y])
}

// The slot a rule picks: the first one in its order that is still alive.
export const pickTarget = (rule, casterSlot, ctx) => rule(casterSlot, ctx).find(s => ctx.alive.includes(s))
