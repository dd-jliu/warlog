# Simulator versions

How the trial simulator is built, version by version: the model, how it is fitted, how it is
scored and what each version changed. The status of a version is stated at the top of its
section, so what is in the repository can be told from what is only designed.

## The parts every version shares

| File | Role |
|---|---|
| `src/sim.js` | `simulate(a, b, model, runs)`: Monte Carlo over two sides; returns win counts, average duration and average damage per hero |
| `src/evaluate.js` | scores a model against real reports |
| `src/fit.js` | fits the parameters and splits the reports into train and test |
| `scripts/fit.mjs` | reads the sample pool, fits, backtests on the held-out reports, activates the model only when the held-out loss improves |
| `scripts/evaluate.mjs` | prints the baseline of the built-in model on the six embedded reports |

A side is a player record: anything carrying a `heroes` array. `src/evaluate.js` hands the
simulator `toPlayer(report, j)`, which carries no outcome field at all, so no model can be scored
against numbers it was given. The analysis that supplies the real damage shares is derived once
per report object and cached in a `WeakMap`, so a fit does not re-read the action log for every
candidate.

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

## v1 - replaced

Status: no longer in the repository. `src/sim.js` is v2; this section records what the site
shipped before the change and what its numbers were.

Parameters of the v1 `builtinModel`:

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

Per hero, `lineUp` returned `[hp, damage per second]`:

    gearScore(g) = equipLv + promote + floor(equipId / 100000) * 5
    atk(u)       = hp * (1 + weapon * u.weapon) * (1 + gearDamage * score(u, odd slots))
    avg          = mean of atk over the five heroes
    output(u)    = ((1 - blend) * atk(u) + blend * avg) / tempo
    hp(u)        = hp * (1 + gearHp * score(u, even slots))

Fit: coordinate descent over the nine global parameters above (`cap` and `seed` fixed), three
rounds, the step halved each round, a candidate kept only when the training loss drops. `split`
held out every third report.

Measured on 2026-12-12:

| Reports | Win accuracy | Brier | Damage-share MAPE | Duration MAE |
|---|---|---|---|---|
| the six embedded reports (`scripts/evaluate.mjs`) | 16.7% | 0.718 | 182.4% | 19.0 s |
| the 62 PvP reports of the sample pool | 80.6% | 0.173 | 159.6% | 18.3 s |

## v2 - shipped

Status: implemented. `src/sim.js`, `src/fit.js` and `src/evaluate.js` are v2, and the page and
the fitter accept a model only when `model.version === 2`.

Parameters of `builtinModel`:

| Parameter | Meaning |
|---|---|
| `version` | `2` |
| `rate` | damage per second of a hero with factor 1, no weapon, no gear and no skill (105664, the closed-form rate on the six embedded reports) |
| `hero` | map from hero id to an output factor; 1 when the hero is not listed or the entry is not a positive number |
| `weapon` | output bonus per exclusive weapon level (0.01) |
| `gear` | output bonus per gear score point on slots 1 and 3 (0.005) |
| `skills` | output bonus per skill the hero carries (0.01) |
| `gearHp` | hp bonus per gear score point on slots 2 and 4 (0.005) |
| `critRate`, `critMult`, `spread`, `frontBias`, `cap`, `seed` | as in v1 |

Hit points are survival only. `tempo`, `blend` and `gearDamage` are gone.

    strength(u) = (1 + weapon * u.weapon) * (1 + gear * score(u, odd slots)) * (1 + skills * skillCount(u))
    output(u)   = rate * (hero[u.id] ?? 1) * strength(u)
    hp(u)       = hp * (1 + gearHp * score(u, even slots))

A missing or non-finite `hp` counts as 0: the game sends no hit points for some heroes, and such
a hero is dead from the first second, deals nothing and is never targeted.

Fit (`src/fit.js`):

- `rate` in closed form (`deriveRate`): the geometric mean of
  `heroDamage / (unit output x crit factor x duration)` over both sides of every training report,
  where unit output is what the side deals at rate 1;
- hero factors by iteration (`fitHeroes`): simulate the training reports, compare each hero's
  real share of its side's damage with the predicted share, move `hero[id]` by that ratio to the
  power `n / (n + shrink)` with `shrink = 2`, then renormalise so the geometric mean of the
  factors stays 1 and the scale stays in `rate`;
- the remaining globals by coordinate descent over `critRate`, `critMult`, `spread`, `frontBias`,
  `weapon`, `gear`, `skills`, `gearHp` and `rate`, three rounds, the step halved each round, with
  `rate` re-derived in closed form for every candidate and also searched relatively;
- a candidate is kept only when the training loss drops, so the fit never ends up worse than the
  model it started from; a base model that is not v2 is replaced by the built-in one.

Split: reports are joined through any shared build fingerprint (hero id, level, star, weapon
level and every piece of gear with its id, level and promotion), smallest groups are held out
first, and the split falls back to every third report when one group holds more than two thirds
of the pool. It returns `{ train, test, by }` with `by` set to `build` or `report`.

Guards: `src/ui.js` replaces the built-in model only when the served model is v2, `scripts/fit.mjs`
starts from the built-in model when the active one is not v2, and it does nothing below 12 reports.

Measured on 2026-12-12 with the 62 PvP reports of the sample pool export (200 runs):

| Model | Reports | Win accuracy | Brier | Damage-share MAPE | Duration MAE |
|---|---|---|---|---|---|
| built-in v2 | the six embedded reports | 33.3% | 0.655 | 174.3% | 46.1 s |
| built-in v2 | all 62 | 87.1% | 0.112 | 193.1% | 52.1 s |
| built-in v2 | the held-out 24 | 75.0% | 0.194 | 325.7% | 54.4 s |
| fitted v2 | all 62 | 85.5% | 0.123 | 81.4% | 63.6 s |
| fitted v2 | the held-out 24 | 70.8% | 0.214 | 132.8% | 64.4 s |

The split was by build: 38 training reports and 24 held-out ones. The held-out loss
(`brier + damageMape`) fell from 3.4511 for the built-in model to 1.5417 for the fitted one, which
is the condition `scripts/fit.mjs` uses to activate a model.

Fitted globals: `rate` 66824, `weapon` 0.01875, `gear` 0.007, `skills` 0.01625, `gearHp` 0.008,
`critRate` 0.2375, `critMult` 1.8, `spread` 0.225, `frontBias` 0.775. 22 heroes received a factor,
from 50009 at 2.72 down to 50022 at 0.35.

Against v1 on the same 62 reports, v2 wins on three of the four metrics (accuracy 80.6% to 85.5%,
Brier 0.173 to 0.123, damage-share MAPE 159.6% to 81.4%) and loses badly on the fourth: duration
MAE went from 18.3 s to 63.6 s. That is structural, not a tuning miss. v1 scaled output with hit
points, so every fight ended after roughly `tempo` seconds whatever the armies were. v2 sets the
damage rate from the reported damage and then runs until the hit-point pools are spent, and the
real fights end long before that: the pools are about four times the damage a side deals.

Shortening `cap` is not a fix. Measured on the same fitted model:

| `cap` | Win accuracy (all 62) | Brier | Damage-share MAPE | Duration MAE |
|---|---|---|---|---|
| 120 s | 85.5% | 0.123 | 81.4% | 63.6 s |
| 90 s | 69.4% | 0.177 | 78.0% | 49.3 s |
| 60 s | 46.8% | 0.218 | 72.3% | 27.0 s |
| 30 s | 43.5% | 0.243 | 69.5% | 12.3 s |

The duration error shrinks only because fights are cut off, and the win accuracy collapses with it.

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

55 of the 74 builds appear once. Three of the 630 heroes carry `hp: null` with `maxHp: 0`, which
is why v2 treats a missing hit-point value as 0.

Stored payload, per report:

| Part | Size | Share |
|---|---|---|
| payload text, all 63 rows | 22.43 MB | 100% |
| the action log | 16.50 MB | 74% |
| the unit list | 0.25 MB | 1% |

## Open points

- Duration. v2 calls wins and damage shares better than v1 and calls the fight length much worse.
  A fitted global multiplier on hit points would bring the simulated length back in line without
  touching output, but it is a parameter the v2 design does not have yet.
- Hit points are treated as survival only. The measurement above says they also track output
  inside one hero, which a per-hero factor absorbs only on average; a term relative to the hero's
  own typical hit points is the obvious next step.
- The split is by build, so no build appears on both sides, but the same accounts still show up
  in training and test. The held-out numbers are optimistic for that reason.
- The hourly fit schedule has never fired: zero scheduled runs as of 2026-12-12 22:50Z, while the
  manual runs succeed. Whatever the fitter does, it does not run on its own yet.
- The fit does not use the action log. With the actions removed the four metrics are identical
  (80.6%, 0.173, 159.6%, 18.3 s), so storing the action log apart from the rest of the payload
  would cut what the hourly fit downloads from 22 MB to about 6 MB.
