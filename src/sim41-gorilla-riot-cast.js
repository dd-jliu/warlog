// The Gorilla Riot Shot cast projection: the only sanctioned producer of the ratio map the
// `gorillaCast` seam reads (src/sim4.js, supportOf). It owns nothing but a check. The four rows are
// the ones the pool shows the Gorilla cast on a cadence, and their learned shape is pinned here at
// the values the fitted table carries; a row that no longer says the same thing is refused with a
// named reason instead of being compiled anyway. A caller that registers no projection gets no
// ratio, the seam filters every Gorilla row out, and both engines stay byte-for-byte as they were.
//
// Why the check is a refusal and not a warning: the rows carry no fitted damage ratio at all
// (`damageOverAttack.n` is 0 for each of them), so the engine has nothing to fall back on. A row
// whose cast count moved is a row measured over a different population, and a ratio registered
// against it would be a number attached to a skill the log no longer describes.
import { skillOf } from './skillmodel.js'
import { castIntervalOf } from './castinterval.js'

export const GORILLA_RIOT_CAST_IDS = [800003, 800004, 800005, 800006]

// The learned rows as the fitted table carries them. `enemySlots` is where the pool saw the hits
// land, so it is part of what the row is: a row that starts hitting a slot the pin does not list
// would carry a target weight the seam reads straight into the target pool.
export const GORILLA_RIOT_CAST_LEARNED = {
  800003: {
    casts: 63, castsWithDamage: 57, intervalMs: 1500, firstCastMs: 1500, cadenceMs: 1500,
    enemySlots: { 1: 6, 2: 1, 3: 3, 4: 4, 5: 2, gorilla: 15 },
  },
  800004: {
    casts: 1907, castsWithDamage: 1704, intervalMs: 1500, firstCastMs: 1500, cadenceMs: 1500,
    enemySlots: { 1: 271, 2: 76, 3: 97, 4: 34, 5: 4, gorilla: 796 },
  },
  800005: {
    casts: 1567, castsWithDamage: 1435, intervalMs: 1500, firstCastMs: 1500, cadenceMs: 1500,
    enemySlots: { 1: 96, 2: 25, 3: 32, 4: 5, 5: 1, gorilla: 311 },
  },
  800006: {
    casts: 548, castsWithDamage: 484, intervalMs: 1500, firstCastMs: 1500, cadenceMs: 1500,
    enemySlots: { 1: 1, 3: 4, gorilla: 11 },
  },
}

export const REASON = {
  missing: 'gorilla-riot-cast-row-missing',
  casts: 'gorilla-riot-cast-casts-drift',
  castsWithDamage: 'gorilla-riot-cast-casts-with-damage-drift',
  intervalMs: 'gorilla-riot-cast-interval-drift',
  firstCastMs: 'gorilla-riot-cast-first-cast-drift',
  cadence: 'gorilla-riot-cast-cadence-drift',
  enemySlots: 'gorilla-riot-cast-enemy-slots-drift',
  ratioMissing: 'gorilla-riot-cast-ratio-missing',
  ratioInvalid: 'gorilla-riot-cast-ratio-not-a-positive-number',
}

const slotsAgree = (a, b) => {
  const keys = Object.keys(a || {}).sort()
  const has = Object.keys(b || {}).sort()
  return keys.length === has.length && keys.every((k, i) => k === has[i] && a[k] === b[k])
}

// The named reason a single row refuses for, or null when the table still says what is pinned.
export function gorillaRiotCastRowReason(id) {
  const want = GORILLA_RIOT_CAST_LEARNED[id]
  const got = skillOf(id)
  if (!want || !got) return REASON.missing + ':' + id
  if (got.casts !== want.casts) return REASON.casts + ':' + id
  if (got.castsWithDamage !== want.castsWithDamage) return REASON.castsWithDamage + ':' + id
  if (got.intervalMs !== want.intervalMs) return REASON.intervalMs + ':' + id
  if (got.firstCastMs !== want.firstCastMs) return REASON.firstCastMs + ':' + id
  if (castIntervalOf(id)?.ms !== want.cadenceMs) return REASON.cadence + ':' + id
  if (!slotsAgree(want.enemySlots, got.enemySlots)) return REASON.enemySlots + ':' + id
  return null
}

// The first row that refuses, so a caller can report one reason rather than a list.
export function gorillaRiotCastDriftReason() {
  for (const id of GORILLA_RIOT_CAST_IDS) {
    const reason = gorillaRiotCastRowReason(id)
    if (reason) return reason
  }
  return null
}

// Turn a caller's ratio map into a registration. The ratios are the caller's: Step 1 only wires the
// cast, and while the Gorilla's attack stays 0 a registered row cannot deal anything, so the
// numbers are inert here and become the fit's own only when the attack effect is wired. Every id
// must be carried by a row that agrees with the pin, and every ratio must be a positive finite
// number; anything else refuses the whole map rather than compiling the rows that happen to agree.
export function projectGorillaRiotCastRatios(ratios) {
  if (ratios === null || typeof ratios !== 'object') return { ratios: null, reason: REASON.ratioMissing }
  const drift = gorillaRiotCastDriftReason()
  if (drift) return { ratios: null, reason: drift }
  const missing = GORILLA_RIOT_CAST_IDS.filter(id => !Object.hasOwn(ratios, id))
  if (missing.length) return { ratios: null, reason: REASON.ratioMissing + ':' + missing.join(',') }
  const bad = GORILLA_RIOT_CAST_IDS.filter(id => !(Number(ratios[id]) > 0) || !Number.isFinite(Number(ratios[id])))
  if (bad.length) return { ratios: null, reason: REASON.ratioInvalid + ':' + bad.join(',') }
  return { ratios: Object.fromEntries(GORILLA_RIOT_CAST_IDS.map(id => [id, Number(ratios[id])])), reason: null }
}
