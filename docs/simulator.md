# Simulator versions

How the trial simulator is built, version by version: the model, how it is fitted, how it is
scored and what each version changed. The status of a version is stated at the top of its
section, so what is in the repository can be told from what is only designed.

## The parts every version shares

| File | Role |
|---|---|
| `src/sim.js` | `simulate(a, b, model, runs)`: Monte Carlo over two line-ups; returns win counts, average duration and average damage per hero |
| `src/evaluate.js` | scores a model against real reports |
| `src/fit.js` | fits the global parameters and splits the reports into train and test |
| `scripts/fit.mjs` | reads the sample pool, fits, backtests on the held-out reports, activates the model only when the held-out loss improves |
| `scripts/evaluate.mjs` | prints the baseline of the built-in model on the six embedded reports |

The simulation loop is the same in every version so far:

- both sides act in the same second;
- every living hero picks a living front-row target (the first two slots) with probability
  `frontBias`, and any living target otherwise;
- one hit deals `output x (1 - spread + 2 x spread x rand)`, times `critMult` on a critical hit,
  which happens with probability `critRate`;
- a hero that is dead deals nothing and is no longer targeted;
- the fight ends when one side has no hero left, or after `cap` seconds, which counts as a draw;
- the random numbers come from a 32-bit linear congruential generator seeded with `model.seed`,
  so one seed always replays the same fights.

A model is data, not code: a flat object of numbers stored in the `models` table and served by
`GET /model`, so a new fit reaches the page without a redeploy.

Scoring (`src/evaluate.js`) is the same for every version:

| Metric | Meaning |
|---|---|
| `brier` | squared error of the win probability on decided fights (0 is perfect, 0.25 is a coin flip) |
| `accuracy` | share of decided fights whose winner the model favours |
| `damageMape` | mean relative error of each hero's share of its side's damage |
| `durationMae` | mean absolute error of the fight length in seconds |

The fit loss is `brier + damageMape`, so a model has to call wins and damage shares at once.

## v1 - shipped

Status: implemented. `src/sim.js` is v1, and the page uses it until a fitted model replaces it.

Parameters of `builtinModel`:

| Parameter | Meaning |
|---|---|
| `critRate` | chance that one hit crits (0.2) |
| `critMult` | damage multiplier of a crit (1.6) |
| `spread` | every hit varies by plus or minus this share (0.2) |
| `frontBias` | chance that a hero picks a living front-row target (0.85) |
| `tempo` | seconds the base output is divided by (60) |
| `weapon` | output bonus per exclusive weapon level (0.01) |
| `gearDamage` | output bonus per gear score point on slots 1 and 3 (0.005) |
| `gearHp` | hp bonus per gear score point on slots 2 and 4 (0.005) |
| `blend` | share of the team average mixed into each hero's output (0.3) |
| `cap` | seconds after which a fight is a draw (120) |
| `seed` | seed of the random generator (1397) |

Per hero, `lineUp` returns `[hp, damage per second]`:

    gearScore(g) = equipLv + promote + floor(equipId / 100000) * 5
    atk(u)       = hp * (1 + weapon * u.weapon) * (1 + gearDamage * score(u, odd slots))
    avg          = mean of atk over the five heroes
    output(u)    = ((1 - blend) * atk(u) + blend * avg) / tempo
    hp(u)        = hp * (1 + gearHp * score(u, even slots))

Fit (`src/fit.js`): coordinate descent over the nine global parameters above (`cap` and `seed`
are fixed), three rounds, the step halved each round, and a candidate is kept only when the
training loss drops. `split` holds out every third report.

Measured on 2026-12-12:

| Reports | Win accuracy | Brier | Damage-share MAPE | Duration MAE |
|---|---|---|---|---|
| the six embedded reports (`scripts/evaluate.mjs`) | 16.7% | 0.718 | 182.4% | 19.0 s |
| the 62 PvP reports of the sample pool | 80.6% | 0.173 | 159.6% | 18.3 s |

## v2 - designed, not implemented

Status: not in the repository. `src/sim.js`, `src/fit.js` and `src/evaluate.js` are still v1.

Parameters: `version: 2`, `rate`, `hero` (a map from hero id to an output factor, 1 when the
hero is unknown), `weapon`, `gear`, `skills`, `gearHp`, `critRate`, `critMult`, `spread`,
`frontBias`, `cap`, `seed`. `tempo` and `blend` are gone.

    strength(u) = (1 + weapon * u.weapon) * (1 + gear * score(u, odd slots)) * (1 + skills * skillCount(u))
    output(u)   = rate * (hero[u.id] ?? 1) * strength(u)
    hp(u)       = hp * (1 + gearHp * score(u, even slots))

Fit:

- `rate` in closed form: the geometric mean of `heroDamage / (sum of output at rate 1 x duration)`
  over both sides of every training report, divided by the expected critical factor;
- hero factors by iteration: simulate the training reports, compare each hero's real share of its
  side's damage with the predicted share, move `hero[id]` by that ratio shrunk toward 1 with a
  pseudo-count, then normalise the geometric mean to 1;
- the remaining global parameters by coordinate descent, with `rate` re-derived for every
  candidate;
- a candidate is kept only when the training loss drops, so the fit never ends up worse than the
  model it started from.

Split: reports are grouped by the build fingerprint of a side (hero id, level, star, weapon level
and every piece of gear with its level and promotion) and whole groups are held out, so a build
the fit has seen is not scored as well. It falls back to report-level when one group holds more
than two thirds of the reports.

Guards: the page and the fitter accept a model only when `version === 2`, and the minimum pool
size rises above the current three reports.

## What the measurements say

Source: the sample pool export of 2026-12-12, 63 rows, 62 of them player-versus-player. The pool
strips player names, so a side is identified by what it fields.

Correlation with a hero's share of its side's damage (617 to 620 hero instances):

| Feature | Correlation |
|---|---|
| odd-slot gear score | +0.388 |
| weapon level | +0.337 |
| skill count | +0.172 |
| even-slot gear score | +0.091 |
| slot, 0 front to 4 back | -0.084 |
| level | -0.000 |
| star | -0.005 |
| log(hp), all heroes together | -0.137 |

Inside one hero, across the players who field it, log(hp) against the damage share is mostly
positive: 50013 r = +0.68 (n = 19), 50020 r = +0.59 (n = 16), 50018 r = +0.35 (n = 56), 50022
r = +0.34 (n = 42), 50008 r = +0.32 (n = 48), 50026 r = -0.40 (n = 29), 50015 r = -0.11 (n = 19).
So hit points carry an output signal within a hero, and the negative overall figure is the hero
identity showing through.

Mean share of the side's damage per hero (28 heroes in the pool, 11 of them seen once):

| Hero | Appearances | Mean share |
|---|---|---|
| 50009 | 48 | 53.9% |
| 50017 | 56 | 42.1% |
| 50015 | 19 | 36.0% |
| 50016 | 19 | 27.9% |
| 50018 | 56 | 26.9% |
| 50026 | 29 | 21.2% |
| 50020 | 16 | 20.5% |
| 50013 | 19 | 12.7% |
| 50027 | 34 | 11.9% |
| 50008 | 48 | 11.2% |
| 50019 | 56 | 9.3% |
| 50022 | 42 | 8.9% |
| 50006 | 54 | 8.5% |
| 50021 | 75 | 7.3% |

Grouping, which decides how the backtest can be split:

| Fingerprint of a side | Distinct sides | Groups | Group sizes |
|---|---|---|---|
| hero ids only | 19 | 1 | 62 |
| full build | 74 | 19 | 19, 10, 9, 5, 2, 2, 2, 2 and eleven groups of one |

55 of the 74 builds appear once. Three of the 630 heroes carry `hp: null` with `maxHp: 0`, so
the model needs a fallback for a missing hit-point value.

Stored payload, per report:

| Part | Size | Share |
|---|---|---|
| payload text, all 63 rows | 22.43 MB | 100% |
| the action log | 16.50 MB | 74% |
| the unit list | 0.25 MB | 1% |

## Open points

- Hit points are treated as survival only in v2. The measurement above says they also track output
  inside one hero, which a per-hero factor absorbs only on average; a term relative to the hero's
  own typical hit points is the obvious next step.
- The hourly fit schedule has never fired: zero scheduled runs as of 2026-12-12 22:50Z, while the
  manual runs succeed. Whatever the fitter does, it does not run on its own yet.
- The fit does not use the action log. With the actions removed the four metrics are identical
  (80.6%, 0.173, 159.6%, 18.3 s), so storing the action log apart from the rest of the payload
  would cut what the hourly fit downloads from 22 MB to about 6 MB.