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
  which happens with probability `critRate`; v1 and v2 take both crit numbers from the model,
  while v3 takes them from the hero's own effects and also cuts the hit by
  `defScale / (defScale + defence of the target)` and by the troop counter;
- a hero that is dead deals nothing and is no longer targeted;
- the fight ends when one side has no hero left, or after `cap` seconds; v1 to v3 count that as
  a draw, while v4 decides it by the troops each side still has;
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

Status: no longer in the repository. `src/sim.js` is v3; this section records what the site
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

## v2 - replaced

Status: no longer in the repository. `src/sim.js` is v3; this section records what v2 was and
what it measured. The page and the fitter accepted a model only when `model.version === 2`.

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
| `critRate`, `critMult`, `spread`, `frontBias`, `seed` | as in v1 |
| `cap` | seconds after which a fight is a draw: 150 in the built-in model, derived by the fit for a fitted one |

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
  model it started from; a base model that is not v2 is replaced by the built-in one;
- `cap` is derived, not searched (`deriveCap`): the smallest limit on a ladder from 60 to 600
  seconds at which the model cuts off at most 1% of the training fights. It cannot go into the
  coordinate descent: a cut-off fight scores as a half win, so the loss is indifferent to it and
  even prefers it, and a search shortens the cap until every fight is a draw. Demanding no cut-off
  at all is not usable either: one long fight in a few thousand pushes the cap to the top of the
  ladder.

Split: reports are joined through any shared build fingerprint (hero id, level, star, weapon
level and every piece of gear with its id, level and promotion), smallest groups are held out
first, and the split falls back to every third report when one group holds more than two thirds
of the pool. It returns `{ train, test, by }` with `by` set to `build` or `report`.

Guards: `src/ui.js` replaces the built-in model only when the served model is v2, `scripts/fit.mjs`
starts from the built-in model when the active one is not v2, and it does nothing below 12 reports.

Measured on 2026-12-13 with the 62 PvP reports of the sample pool export (200 runs):

| Model | Reports | Win accuracy | Brier | Damage-share MAPE | Duration MAE |
|---|---|---|---|---|---|
| built-in v2, cap 150 | all 62 | 85.5% | 0.113 | 193.1% | 52.2 s |
| built-in v2, cap 150 | the held-out 24 | 75.0% | 0.195 | 325.8% | 54.6 s |
| fitted v2, cap 210 | all 62 | 82.3% | 0.154 | 83.1% | 75.2 s |
| fitted v2, cap 210 | the held-out 24 | 70.8% | 0.260 | 134.3% | 85.5 s |

The split was by build: 38 training reports and 24 held-out ones. The held-out loss
(`brier + damageMape`) fell from 3.4530 for the built-in model to 1.6036 for the fitted one, which
is the condition `scripts/fit.mjs` uses to activate a model. All of that gain is in the damage
shares: on the held-out reports the fitted model is slightly worse than the built-in one at calling
the winner (70.8% against 75.0%, Brier 0.260 against 0.195).

Fitted globals: `rate` 66824, `weapon` 0.01875, `gear` 0.007, `skills` 0.01625, `gearHp` 0.008,
`critRate` 0.2375, `critMult` 1.8, `spread` 0.225, `frontBias` 0.775, `cap` 210. 22 heroes received
a factor, from 50009 at 2.72 down to 50022 at 0.35.

Against v1 on the same 62 reports, v2 is far better on the damage shares (159.6% to 83.1%), about
level on the win call (80.6% to 82.3%, Brier 0.173 to 0.154) and much worse on the duration (18.3 s
to 75.2 s).

## v3 - previous production model

Status: implemented. `src/sim.js`, `src/fit.js` and `src/evaluate.js` are v3, and the page and
the fitter accept a model only when `model.version === 3`.

The report already carries every hero's final attributes, so v3 reads them instead of rebuilding
them. Against v2:

- attack comes from effect `50015`, defence from `50017`, crit rate from `50011` and crit damage
  from `50012`;
- hit points are used exactly as the report gives them, so `gearHp` is gone;
- `weapon`, `gear` and `skills` are gone, because the attack in the report already includes gear,
  research and buffs;
- the defence of the target cuts every hit;
- troop types counter each other: a hero deals 20% less to the troop type it is countered by.

Parameters of `builtinModel`:

| Parameter | Meaning |
|---|---|
| `version` | `3` |
| `rate` | damage per second per point of attack of a hero with factor 1 (1.7001, the closed-form rate on the 62 PvP reports of the sample pool) |
| `hero` | map from hero id to an output factor; 1 when the hero is not listed or the entry is not a positive number |
| `defScale` | defence at which a target takes half the damage (100000) |
| `counter` | share of a hit a hero does not deal to the troop type it is countered by (0.2) |
| `spread`, `frontBias`, `seed` | as in v1 |
| `cap` | seconds after which a fight is a draw: 90 in the built-in model, derived by the fit for a fitted one |

    output(u) = rate * (hero[u.id] ?? 1) * attack(u)
    hit       = output(u) * (1 - spread + 2 * spread * rand) * crit
                 * defScale / (defScale + defence(target)) * counterOf(attacker, target)

`counterOf` is 0.8 when the defender counters the attacker and 1 otherwise: a tank takes less from
a missile, a missile takes less from an aircraft, an aircraft takes less from a tank. The troop
type comes from the hero dictionary (`army`: 1 tank, 2 missile, 3 aircraft); a hero the dictionary
does not list counters nothing. `counter` is a fixed rule of the game, not a fitted parameter, and
a model without it cuts nothing.

`lineUp` returns one object per hero, `{ hp, out, def, critRate, critMult, army }`, not a pair. A
missing or non-finite `hp` still counts as 0, and a hero without an attack effect deals nothing.

Fit (`src/fit.js`): `rate` in closed form, the hero factors by iteration and `cap` by derivation
are unchanged. The coordinate descent now searches `defScale`, `spread`, `frontBias` and `rate`
only, with `defScale` and `rate` searched relatively. `deriveRate` folds the counter into the
mitigation each hero meets, so the closed-form rate stays consistent with it.

Consequence: because attack and hit points are read from the report, swapping gear on the page no
longer changes the result. Moving a hero to another slot still does, through `frontBias`.

Measured on 2026-12-13 with the 62 PvP reports of the sample pool export (200 runs):

| Model | Reports | Win accuracy | Brier | Damage-share MAPE | Duration MAE |
|---|---|---|---|---|---|
| built-in v3, cap 90 | all 62 | 83.9% | 0.156 | 176.9% | 11.8 s |
| built-in v3, cap 90 | the held-out 24 | 79.2% | 0.191 | 303.8% | 13.4 s |
| fitted v3, cap 90 | all 62 | 82.3% | 0.150 | 74.2% | 15.6 s |
| fitted v3, cap 90 | the held-out 24 | 79.2% | 0.174 | 114.0% | 20.1 s |

The split was by build: 38 training reports and 24 held-out ones, the same split v2 was measured
on. The built-in `rate` and `cap` are derived on all 62 reports, so its held-out row is not
strictly held out; deriving both on the 38 training reports alone gives rate 1.7045 and cap 60,
and scores 79.2% / 0.199 / 303.2% / 13.1 s on the held-out reports, which is the same call.

The held-out loss (`brier + damageMape`) falls from 3.2289 for the built-in model to 1.3134 for
the fitted one, which is the condition `scripts/fit.mjs` uses to activate a model. The fitted
model calls the winner as often as the built-in one on the held-out reports (79.2% both) with a
better Brier score (0.174 against 0.191); most of the gain is still in the damage shares.

Fitted globals: `rate` 1.8801, `defScale` 37500, `counter` 0.2 (fixed), `spread` 0.225,
`frontBias` 0.7625, `cap` 90. 22 heroes received a factor, from 50009 at 2.72 down to 50022 at
0.38. The fit took 16 seconds and reached a training loss of 0.6267.

Against v2 on the same 62 reports, the fitted v3 is better on the damage shares (83.1% to 74.2%),
better on the held-out loss (1.6036 to 1.3134), better on the win call (82.3% to 82.3% on all 62
with Brier 0.154 to 0.150, 70.8% to 79.2% on the held-out ones) and far better on the duration
(75.2 s to 15.6 s).

The troop counter alone accounts for most of the gain. The same code with `counter` set to 0
scores 80.6% / 0.184 / 81.7% / 16.3 s on all 62 and 70.8% / 0.272 / 132.7% / 21.6 s on the
held-out ones, a held-out loss of 1.5988 against 1.3134.

## v4 - current model, calibration in progress

Status: the skill table and the engine are in the repository (`src/dict/skillmodel.js`,
`src/skillmodel.js`, `src/targetrules.js`, `src/sim4.js`). The engine is not fitted. Since
2026-12-13 the simulator page runs it as its default model and shows the damage every hero
dealt and took, averaged over the runs. The fitter fits v4, the version the page simulates with; `WARLOG_FIT_VERSION=3` fits v3
instead.

The action log is the source. One cast is one action id: phase 1 declares the targets, phase 2
resolves the hits, phase 3 applies the buffs, phase 4 is periodic damage that carries no skill,
phases 5, 6 and 7 carry a skill without damage, and phase 11 carries a skill id without damage or
buffs in about the same number as phase 1.

`scripts/skillmodel.mjs` reads an export of the sample pool and writes, per skill: the heroes that
cast it, the casts and the casters, the median time between two moments the same unit cast at and
the share of the raw gaps that are zero, the moment of its first cast, how many enemy and ally
targets a cast declares, which enemy formation slot they sit in, the quartiles of a non-critical
hit divided by the attack of the caster (effect 50015), every buff it applies with the effect it
changes, the value and the duration, and the target rule that explains most of its single-target
casts.

One trigger can be written as several action ids at the same moment: the buff it hands out in one
action and its hits in another. A median over every gap counts those as a cadence of zero, which
used to drop the whole skill from the engine with its buffs, so the interval is measured between
the moments instead and `burst` records how many casts one moment carries. On the 65 reports of
the refetched pool that takes the skills with a cadence from 86 to 125 and leaves 109 that are
cast once; a skill that is cast once is described by `firstCastMs` alone.

Unit indexes follow `sideOfIndex`: 1-5 are the attacker heroes, 6-10 the defender heroes, 11/12 the
drones and 13/14 the Gorillas. A hit on the caster's own side is an ally target, and an enemy hero
is recorded as its slot 1-5 in the enemy formation.

Measured on 2026-12-13 with the 65 reports of the refetched pool: 234 skills and 27260 casts.

No rule explains every skill. Scored on the 13975 casts that declare exactly one enemy hero, the
best rule that holds for every skill reaches 50.8%. Scored per skill, 27 of the 56 skills that
make such casts have a rule that explains 90% or more of them and 14 have none that explains 60%.
The generator stores the best rule and its accuracy in `targetRule`, so a simulator can replay a
rule when it fits and sample `enemySlots` when it does not.

The engine (`src/sim4.js`) runs the skill timeline instead of one flat output per second. A hero
casts the skills it carries that the pool has seen that hero cast, each every `intervalMs`, and a
skill that is cast once at `firstCastMs` and never again; a hit deals `attack x damageOverAttack x
rate`, varied by `spread`, with the hero's own crit numbers and the troop counter. A skill whose
target rule explains 90% or more of its casts is replayed with that rule; any other skill draws
its targets from the measured `enemySlots` weights. The number of enemies a cast reaches is the
mode of the casts that reach one, so the buff half of a split cast does not turn a skill that hits
into one that hits nobody. A cast also
hands out the buffs the log shows it apply, and a hit is scaled by the buff state of its caster
and its target (see Buffs below). A cast also hands out the shield the log shows it hand to its
own side, and a hit eats the shield before it reaches the hit points (see Shields below). The
Gorilla stands on the field in slot 6 with the hit points and
the soldiers the report gives it: it takes the share of the hits the log shows landing on it and
casts nothing. The drone is never a target; it hands out the buffs the log shows it apply and deals the
damage the log shows it land, measured per point of its own attack. What it deals stays out of
the hero rows, because a report counts a hero's share of its side's damage over the heroes alone. A side is out when it has no troops left: a unit keeps the share of its
soldiers its remaining hit points allow, so a side whose heroes and Gorilla are all down has lost
(see The Gorilla and the troops below).

A fight that runs out of time is decided the way the game decides it: `cap` is 180 seconds, the
limit the reports show, and the side with more troops left wins. Only a fight that ends with both
sides level stays a draw, and a record that carries no soldier counts has nothing to decide by.

A report with an NPC or a monster on either side is dirty and never reaches the model: such a side
carries no final attributes (effects 50015 and 50017) and no skills the pool has measured, so the
engine would give it no attack, no defence and no casts. The pool never stores one
(`src/pool.js`); `cleanReports` in `src/evaluate.js` drops them from every path that feeds the
model.

`defScale` stays 0 in v4. The measured damage per point of attack already contains the defence cut,
so applying it again counts the mitigation twice: with `defScale` 37500 the fights take twice as
long and the loss does not improve. Over all reports the built-in v4 deals 0.83 times the real hero
damage, against 0.89 for the built-in v3.

The troop counter is applied the same way. A skill's `damageOverAttack` is the median over the
non-critical hits the pool shows, and those hits already carry whatever the counter of their caster
against their target did to them, so a hit is scaled by the counter of this caster against this
target over the mean counter the ratio was measured under. `scripts/counterstate.mjs` measures that
mean - the share of a skill's hits whose caster was countered by the troop type of its target - and
writes `src/dict/counterstate.js`; it reports the hits it counted against the ratio table, and over
the 65 reports of the refetched pool the two agree on all 57 skills and 17592 hits, 25.5% of them
countered. The mean over a skill's own hits is 1 whatever `counter` is set to, so `rate` keeps its
meaning, and a skill whose hits were never countered is left as it was. Measured on 2026-12-14 with
the 80 reports of the pool and the held-out ones (train 49, test 31, split by build, 150 runs to
fit, 200 to score): a fit from the built-in model lands on `counter` 0.175 with the counter applied
absolutely and 0.200 with it applied over the measured state, both at 90.3% on the held-out reports,
with losses 1.0767 and 1.1012 - a difference of the size the simulator's seed alone moves when the
same model is scored three times (0.03). The engine reads that state through `counterOver` in
`src/counterstate.js`; until 2026-12-16 it applied `counterOf` absolutely, which the text above
described but the code did not do.

Measured on 2026-12-13 with the 65 reports of the refetched pool (200 runs, no fit):

| Model | Win accuracy | Brier | Damage-share MAPE | Duration MAE | Loss |
|---|---|---|---|---|---|
| built-in v3, cap 90 | 84.6% | 0.149 | 176.7% | 11.6 s | 1.9159 |
| built-in v4, cap 120, defScale 0 | 72.3% | 0.230 | 94.2% | 14.5 s | 1.1720 |
| v4, defScale 37500 | 75.4% | 0.227 | 94.7% | 29.8 s | 1.1742 |
| v4, defScale 100000 | 73.8% | 0.230 | 94.3% | 18.4 s | 1.1724 |

Unfitted, v4 already calls the damage shares far better than the built-in v3 (94.2% against 176.7%)
and worse than v3 at calling the winner (72.3% against 84.6%), so the loss is lower without a fit
but the win call is not. The fitted v3 reaches a loss of 0.8921 on its 62 reports; v4 has no fit
yet.

### The interval between two casts

The gap between two casts comes from the skill table, not from the action log. `attack_interval` in
`lw_hero_skill` is the interval the game declares; the log measures something else, because it
mixes in everything the engine does not model, attack speed above all. Of the 89 skills with at
least 20 casts the log's median gap equals the declared interval for 19 and differs for 39, and
the same skill shows a different gap from one report to the next: 502245 is cast every 674 ms at
skill level 36, every 746 ms at level 37 and every 1000 ms at level 40.

The one case where the log wins is a skill whose gap is the same in every report. There the log is
measuring the interval itself and the table field means something else: 502155 declares 10000 and
is cast every 9090 ms in every report. `scripts/castinterval.mjs` reads a pool export and the
dumped skill table and writes `src/dict/castinterval.js`, one `[intervalMs, source]` per skill:
the declared interval, unless at least two reports agree within 2%, in which case the log's. 56 of
the 125 skills the pool has seen repeat take the table and 69 keep the log, and 30 intervals move.

The log still says when the first cast goes off, and a skill the pool never caught twice stays a
one-off: the table says how often a skill repeats, not when it first fires.

Measured on 2026-12-14 with the built-in v4, unfitted, 200 runs, scale on:

| Reports | Interval | Win accuracy | Brier | Damage-share MAPE | Duration MAE | Loss |
|---|---|---|---|---|---|---|
| the 65 of the pool | the log's | 81.5% | 0.171 | 101.4% | 9.4 s | 1.1853 |
| the 65 of the pool | the table's | 83.1% | 0.152 | 122.4% | 10.7 s | 1.3757 |
| the 15 the pool never saw | the log's | 80.0% | 0.181 | 74.4% | 13.1 s | 0.9255 |
| the 15 the pool never saw | the table's | 80.0% | 0.188 | 66.2% | 12.2 s | 0.8503 |

The declared interval is the base the game casts from, and the log shows the game casting faster
than it: 501755 goes from 675 ms to 1350 ms, 502605 from 1058 ms to 4000 ms and the Gorilla skill
800024 from 863 ms to 10000 ms. Fights therefore run longer, which is why the duration error and
the damage shares get worse on the pool. The built-in rate was derived for the old intervals, so a
fit is what settles it.

### Recording the timeline

`simulate4(a, b, model, runs, opts)` takes two optional recording switches. A plain call returns
exactly what it returned before, so the evaluator and the fitter are unaffected.

- `opts.trace` keeps the cast list of the first run: `{ t, side, slot, heroId, skillId, hits, hp }`,
  where `hits` carries `{ slot, damage, crit, hpAfter }` per target and `hp` is the hit points of
  both formations after the cast. The seed is fixed, so the same call repeats the same list.
- `opts.taken` adds `taken`, the mean damage every hero took over the runs, including the part
  of a hit that goes past its last hit point, and `takenSupport`, what the Gorilla of each side
  took.
- `opts.troops` adds `troops`, the mean number of soldiers each side had left at the end of a
  run, and `troopsStart`, the number each side brought.
- `opts.bucketMs` averages every run into buckets of the timeline. A bucket carries `t`, the
  `samples` that reached it, the mean remaining hit points per hero, and the mean damage, cast
  count and survivor count per side. A bucket only counts the runs that lived long enough to
  reach it, so two buckets with different sample counts are not comparable.

Measured against the action log on the 65 reports of the refetched pool (100 runs):

| What | v4 against the log |
|---|---|
| first cast of a hero | mean abs error 0.10 s, median 0.00 s, over 647 heroes |
| duration | mean abs error 14.5 s |
| the second at which half the damage is dealt | mean abs error 5.65 s, over 130 side-fights |
| casts, simulated over real | mean 1.25, from 0.44 to 3.89 |

The order is right and the shape is wrong. The first casts land on time, but the simulated damage
is flat at about a million per second per side while the log is bursty: one report deals 7.9
million in its tenth second and 8.1 million in its twentieth. Two of the missing mechanisms
explain it - the casts with a zero interval are the bursts, and they are the ones the engine
drops, and no buff ever changes an attribute. The log also shows what the engine has no model for
at all: the part of a hit a shield eats and the 18.0% that lands on the Gorilla are both replayed
since the Gorilla and the shields went in; nothing lands on the drone.

### The Gorilla and the troops

The Gorilla is the one unit besides the heroes that takes damage: over the 65 reports of the
refetched pool 82.0% of the hit damage lands on the heroes, 18.0% on the Gorilla and none on the
drone, which is never a target. It carries a median 18.4% of a side's hit points (112 of the 130
sides bring one) and 350 soldiers. The support units deal little of the hit damage: 2.7% comes from the drone and 2.5% from the
Gorilla. Neither carries effect 50015, the attack the heroes are measured against. The drone
carries its own, effect 50082, so the table measures a drone hit per point of that: skill 700105
has a median 0.8771 over 1669 non-critical hits, measured with the target carrying buffs that
left it 0.4655 of the damage. The engine replays the Gorilla as a target only. The drone replays
the buffs it hands out and the hits it lands; a record that carries no attack for it, as one
stored before this went in, replays the buffs alone.

A report totals far more for a drone than its hits add up to. Over the held-out reports
`stat.damage` is a median 5.6 times the damage the drone's hits carry in the log, and
`skillDamageMap` credits its buff skills with damage the log never shows them land. Its
`stat.injured` is about 21% of what a side takes, and nothing in the log lands on a drone at all.
Neither is replayed: the engine has no entry to replay them from.

A skill hits the Gorilla as often as the log shows it does: 41 of the 97 hero skills carry a
`gorilla` weight in `enemySlots`, and a skill that has one draws its targets from the measured
weights instead of its target rule, because a rule only orders the five hero slots.

Every report of the pool ends with one side wiped out and the other with soldiers left, so the
winner is the side with troops. A unit's soldiers fall with its hit points, so the engine counts
the soldiers a side still has as each unit's soldiers scaled by the share of its hit points it has
left, and a side with none left is out. A record that carries no soldier counts, as a bare list of
heroes, falls back on having no unit left alive.

### Shields

A shield is written twice in the log. The cast that hands it to its own side carries a
`shieldChange` on every target it lands on, next to a buff that carries its duration; a hit that
eats a shield carries the eaten part as `shieldChange` on the target. Over the 65 reports of the
refetched pool 24 skills hand out a shield, 1.55 billion is handed out and 1.06 billion of it is
eaten by hits, which is 15.5% of all hit damage.

The amount follows the caster. Per application a shield is 2.58 times the caster's attack at a
coefficient of variation of 0.23, against 0.70 for the absolute amount and 0.72 for a share of the
target's hit points. The table therefore stores what one cast gives in total (`perCast`), what that
is per point of the caster's attack (`perAttack`), how long it lasts and which slots it lands on.
The engine gives `perAttack` times the caster's attack when the table measured one; a drone's
shield is still measured against effect 50015, which it does not carry, so the drone gives the
measured amount. A cast splits its shield over the units of its own side the way the
log splits it, a grant runs out after its measured duration, and a hit eats the oldest grant first
and only then reaches the hit points. The hit itself still counts whole as damage dealt and as
damage taken, the way the report counts it. `shields: 0` in the model switches the mechanism off.

Measured on 2026-12-14 with the same pool (200 runs, built-in v4, buffs on): switching the shields
on costs accuracy, 80.0% against 76.9%, and Brier, 0.196 against 0.224, raises the damage-share
MAPE from 96.8% to 110.5% and the duration error from 11.4 s to 12.8 s, and lifts total hero damage
from 0.98 to 1.11 times the real one. Three ways of stacking were tried - every grant kept, a second
grant from the same skill replacing the first, and one grant per unit - and the loss is 1.3490,
1.3323 and 1.3287 against 1.1637 with the shields off. The amounts are right: report 610520, which
is not in the pool, gives 2.359 and 2.249 shields per point of attack for 502190 and 502180 against
2.152 and 2.600 in the pool. The engine is simply slow already - with the shields off its mean
duration is 33.1 s against 30.7 s real - so a mechanism that keeps units alive longer widens the
gap. The shields stay on by default.

### Buffs

`src/buffmodel.js` says what a buff does to a hit. It reads the effects the effect dictionary
names: Boost Skill Damage (75950), Boost Energy Skill Damage (75952), Boost Hero Attack (75150),
Reduce Damage Taken (76050), Reduces Physical Damage Taken (76051) and Reduces Energy Damage
Taken (76052). Two more have no name in the dictionary but sit between the two hero attack boosts
(75151) and between the two hero defence boosts (75251), and the action log agrees with the
neighbours: around an application of 75151 the buffed unit's own damage per point of attack rises
by 0.163 against a value of 0.1665, and around 75251 the damage it takes falls by 0.126 against a
value of 0.28. The other unnamed effects are left out, because the log does not say what they
change.

The ratio in the table is measured on real hits, and real hits are buffed: of the 15523
non-critical hits on a hero, 99.5% land on a target that carries a damage-taken buff and 86% are
cast by a caster that carries a damage buff, so 0.5% are free of both. The measured ratio
therefore already carries the average buff, and multiplying a hit by the buffs on top of it would
count them twice. What the engine does is relative: `scripts/skillmodel.mjs` records, per skill,
the mean share of damage the caster dealt and the target took under the buffs that were live when
its ratio was measured (`buffState`, 1.19 and 0.43 over the pool), and a hit is scaled by the live
state over that measured state. An effect the engine does not read is missing from both sides of
that division and cancels out.

That division is applied at the exponent the log supports, not at full strength. Within one
report, one caster, one skill and one target - where the attack, the level, the counter and what
the target brings are all fixed and only the buff state and the roll move a hit - log(damage) on
log(dealt modifier) and log(taken modifier) gives 0.653 (se 0.086) and 0.098 (se 0.040) over
17916 hits of the 65 reports of the pool, where the division applies 1 and 1. Over the paired hits
of those same reports the engine deals 1.149 times the log at 1 and 1, and 0.987 times at these
two exponents. On the 13 reports the pool never saw the median report moves from 1.474 to 1.049;
the two reports the engine already under-deals by about eight times get worse, so the pooled
figure there falls from 0.792 to 0.577. The table's own `buffState` stays the mean of the
modifiers: `scripts/skillmodel.mjs` measures the state and applies no exponent.

The generator also records, per buff, who carries it (`on`: the caster itself, another unit of
its side, an enemy, or a unit that is not one of the five heroes of a side), the slots it lands on
and how many units one cast reaches. A cast hands its buffs to those units, a second application
of the same buff replaces the first, and a buff runs out after its measured duration. Buffs come
from support skills: no damaging skill in the pool applies one, and the 18 skills that only hand
out buffs used to cast and do nothing. The buff state moves during a fight - between two
consecutive hits of the same unit it changed in 32.5% of 30399 pairs, and against the unit's own
mean 50.5% of hits sit more than 5% away - so the mechanism is not idle.

Measured on 2026-12-13 with the 65 reports of the refetched pool (built-in v4, 200 runs):

| Model | Win accuracy | Brier | Damage-share MAPE | Duration MAE | Loss |
|---|---|---|---|---|---|
| built-in v4, buffs off | 72.3% | 0.230 | 94.2% | 14.5 s | 1.1720 |
| built-in v4, buffs on | 76.9% | 0.203 | 102.1% | 13.4 s | 1.2232 |

Total hero damage over the pool stays where it was - 0.83 times the real damage with the buffs
off and 0.84 with them on - so the scaling is centred, and per report the total is closer to the
real one with the buffs on in 43 of the 65. The win call and the fight length improve, the damage
shares get slightly worse, and the built-in parameters were never fitted for this.

After a fit (43 train, 22 held out, split by build, 3 rounds, 150 runs to fit, 200 runs to
score):

| Model | Win accuracy | Brier | Damage-share MAPE | Duration MAE | Loss |
|---|---|---|---|---|---|
| fitted v4, buffs off | 68.2% | 0.309 | 100.8% | 15.1 s | 1.3166 |
| fitted v4, buffs on | 81.8% | 0.185 | 95.8% | 13.2 s | 1.1428 |

The fit with the buffs on settles on rate 0.6084 against 0.9632 with them off: the engine hands
its buffs to the five heroes only, so its state is a little less buffed than the log's and the
rate takes up the difference. The numbers in Fitting v4 below are the ones with the buffs off.

Open: the log cannot say how several buffs on one unit combine, so they multiply; the two
type-specific reductions are applied to every hit because the log does not tell a skill's damage
type; and the crit rate and attack speed buffs are not applied, for the reason
`src/buffmodel.js` gives. The crit-taken effects are read, but through the measured coefficients
of `src/critmodel.js` rather than at their nominal share (see The static state and the crit
below).

### The static state and the crit

Three things a unit carries change a hit without a cast, and none of them was in the engine
before 2026-12-16.

**The troop-type hero attack boost** (75153/75154/75155) and **the counter boost** (50151, on a
hit whose caster counters the troop type of its target) multiply the damage a caster deals. They
are not inside effect 50015, the attack the ratio is measured against: inside each (skill, skill
level) cell the log of the damage per point of attack rises 1.11 with the log of one plus the
troop boost (t 4.4), while 75150, the general hero attack boost, carries nothing once the troop
boost is controlled for (0.03, t 0.2) and is left out - it is already in the attack the report
gives. Both are inside the measured ratio the way the buffs are, so `scripts/staticstate.mjs`
writes `src/dict/staticstate.js`, the mean of what they did to the hits each ratio was measured
on, and a hit is scaled by what this caster has over that mean. Over the 65 reports of the
refetched pool the table agrees with the ratio table on all 59 skills it measures, and a second
run over `reports_given.csv` adds the one skill the first pool never cast.

**The troop counter** is applied over the state `src/dict/counterstate.js` measures, as the
section above describes; until 2026-12-16 the engine applied it absolutely.

**What a target does to a critical hit** (`src/critmodel.js`): 50153 lowers the chance that a hit
on it crits and 50154 lowers the damage a critical hit on it does. The ratio table is measured on
hits that were not critical, so a crit is the engine's own and neither effect is already inside
it - nothing is divided out. Neither acts at its nominal share. The damage keeps a share: a target
at 50154 = 0.400 keeps 0.90 of the crit damage, which is what the coefficient 0.2749 comes to.

The chance is cut by points and not by a share of the caster's rate. Until 2026-12-16 the engine
multiplied the caster's rate by a share with the coefficient 2.7617, which cuts a caster at 0.815
three times as hard as one at 0.27; the log does not show that. Over the (caster, target) pairs of
the 65 reports of the pool, weighted by hits, a caster at 0.6 and over crits 0.623 and 0.688 of
its hits where the share left it 0.460 and 0.541. `critChanceCut` now takes 1.1330 points off the
rate per point of 50153, the coefficient the least squares fit over those pairs gives, and the
chance never falls below nothing. Fitted on the pool and scored on the 13 reports of the set the
pool never saw, the cut misses by -3.7% with a weighted error of 0.1085, where the share missed by
-18.7% with 0.1266; the caster's rate alone would miss by +74.7% there (+63.4% over the pool).
The second share of the old
line, the one the live buffs of the target give, never did anything: no buff in the dictionary
carries 50153.

Measured on 2026-12-16 with the 80 reports of the pool (built-in v4, 150 runs, no fit):

| Model | Win accuracy | Brier | Damage-share MAPE | Duration MAE |
|---|---|---|---|---|
| before | 83.75% | 0.1462 | 100.2% | 10.6 s |
| after | 85.0% | 0.1256 | 100.3% | 11.1 s |

The built-in parameters were never fitted for this, so these levels are not what a fit would
reach: the `rate` of a stored model was fitted against the old engine and has to be re-derived.

### The damage-taken scale

A hit in the log is not the value the skill table predicts for it. Call the scale of a hit the
real damage over the predicted one, the prediction being the measured ratio times the buff state
of the caster and of the target against the state the ratio was measured in. Over the 21,869
non-critical hits of 80 reports - the 65 of the refetched pool and 15 reports the pool never saw
- the log of that scale has a standard deviation of 1.00.

What it is not: a constant, a property of the hero, of the slot or of the attack-or-defence role
of the target. A variance decomposition over the same hits gives 4.7% to the skill, 7.7% to the
report, 7.1% to the target hero and 4.0% to the caster hero, against 30.9% to the target unit and
32.5% to the caster unit. In a unit-level regression the slot dummies are not significant (t from
-1.0 to 0.4) and the attack-or-defence role moves the scale by 13% at the median.

What it is: what the target brings to this fight. `src/scalemodel.js` multiplies every hit by

    exp(-2.832 + 0.419 * log(1 - 76050) + 0.768 * log(1 - 76057) + 0.059 * log(1 - matched)
         + 0.152 * log(1 - 76150)
         + 0.653 * log(defence of a hero) + 5.920 * the Gorilla
         - 0.946 * log(power of the target side) + 0.835 * log(power of the casting side)
         - 0.0052 * gear levels - 0.0070 * gear promotions + 0.0345 * top-tier pieces)

where `matched` is the resistance of the target that matches the damage type of the caster (76058
physical, 76059 energy, the mean of the two when the hero is not in `src/dict/herotype.js`) and
the gear terms are those of the target. The coefficients come from one regression over every
hit, R2 0.123, and are written as constants the way `src/buffmodel.js` writes the buff effects:
they are not parameters of `src/fit.js`.

The regression used to carry the live team buff 75971 on the target, with a coefficient of 6.678,
which read a 6% buff as 34% less damage taken. The game describes 75971 as the counterattack
damage the bearer's own squad deals (skill 502265, Spike Armor II), so it is not something the
target takes; and the buff sits on every unit of a side from the first hit to the last, which
left the regression reading it as the difference between sides that carry hero 50022 and sides
that do not. It is gone, and the energy damage-taken effect 76052 went with it: once 75971 was
out its coefficient was -0.039 with t -0.9, so the data does not separate it from zero and its
sign is the wrong way round for what the effect says it does. Leaving it out costs nothing - R2
stays at 0.123. One coefficient that moved with the two is worth knowing: 76150 falls from 0.990
to 0.152.

Measured on the 15 reports the regression never saw, with the formula fitted on the 65 of the
pool alone: the standard deviation of the log falls from 0.910 to 0.862, while the median absolute
log rises from 0.366 to 0.519 and the share of hits whose scale lands within 0.8 to 1.25 falls
from 19% to 18%. The hit-level fit barely carries over on its own; what it buys shows in the
engine, below. On the whole set the engine reproduces the fitted value of every hit exactly, and
over 21,988 hits of 81 reports the median scale is 1.09 with p1 0.40 and p99 2.86, a geometric
mean of 1.12, and no hit reaches the limits the scale is kept inside.

Two guards. The scale is applied only when both sides carry a power, because the power ratio
carries most of the fit and a record without one would extrapolate from nothing. And it is kept
inside 0.1 to 10, the range the reports reach, because the model is a log-linear extrapolation.

Measured on 2026-12-14 with the built-in v4, unfitted, 200 runs, on the engine of `origin/main`.
Over the 65 reports of the refetched pool the scale raises the win accuracy from 76.9% to 80.0%,
lowers Brier from 0.228 to 0.170, the damage-share MAPE from 110.4% to 95.2% and the duration
error from 13.1 s to 9.6 s, so the loss falls from 1.3323 to 1.1214. On the 15 reports the pool
never saw it raises the win accuracy from 86.7% to 93.3% and lowers Brier from 0.090 to 0.050 and
the damage-share MAPE from 80.3% to 73.5%, while the duration error rises from 13.6 s to 14.2 s,
so the loss falls from 0.8926 to 0.7845. Before 75971 was dropped the same comparison ran the other
way on those 15 reports: the win call got worse, 80.0% against 86.7%. The parameters were never
fitted with the scale in, and a fit is what decides whether it stays.
`scale: 0` in the model switches it off, and `scale: 1` in `builtinModel4` makes `canStartFrom`
refuse a model fitted before it, so the next fit starts from the built-in model and is scored
against the one the page runs now.

Consequence for the page: swapping two weapons now changes the result, but only through the gear
terms of the target of the swap - the level sum, the promotion sum and the number of top-tier
pieces. Attack and hit points still come from the report, so a swap that leaves those three sums
equal changes nothing.

### The ratio against one troop type of target - measured, not used

A skill's `damageOverAttack` is one median over every hit the pool shows, whatever the target
was. Whether a skill's damage depends on the troop type it lands on was measured per troop type
of target - tank, missile, air, and `other` for a target the hero dictionary gives no troop type
to - keeping a cell only where it held at least twenty hits of its own. **The engine does not read
it** and stays on the pooled ratio; the generator and the table are not in the repository.

Each cell carried the state its own ratio was measured in: the share of its hits whose caster was
countered by the troop type of the target, and the mean buff share its caster dealt and its target
took. Reading all three from the cell is what keeps a grouped ratio from being divided by the
pooled counter and the pooled buff state - the double count the pooled ratio used to carry, with
the two halves measured on different hits. It also pins the counter down: 23 of the 83 cells
(4346 of 17170 hits) were measured on hits that were all countered, where the counter of the model
does nothing at all, against 60 cells that were never countered.

The measurement left `src/dict/skillmodel.js` alone: regenerating it would have moved every ratio
and shifted every calibration the other tables were measured against.

Measured on 2026-12-14 with the 65 reports of the refetched pool: 27 skills keep 83 of the 162
cells, which hold 17170 of the 17592 hits (97.6%); 16 skills have a cell for all three troop
types, and every one of the 27 has a cell whose ratio differs from its pooled ratio.

Measured on 2026-12-14 with the 80 reports of the pool, split by build (49 training, 31 held out,
150 runs to fit, 200 to score), two seeds each, every fit from the built-in model: reading the
per-army cell lowers the training loss from 0.5667 to 0.5011 and raises the held-out loss from
1.0620 to 1.1653, with the win call falling from 90.3% to 80.6% and the damage-share MAPE rising
from 94.3% to 100.3%. The cells are measured correctly and the fit does not carry them: a ratio
per troop type of target fits the reports it was measured on and loses on the ones it was not,
and both ratio tables were measured on the same 65 reports that 42 of the 49 training and 23 of
the 31 held-out reports come from, so the finer table is also the one that has seen more of them.

### A hero factor per opposing troop type

A hero's output factor is one number, fitted over every fight the hero appears in.
`fitHeroesByArmy` fits a correction per opposing troop type on top of it: the comparison
`fitHeroes` makes - the hero's real share of its side's damage against the share the model
predicts - over the fights whose enemy side is mostly one troop type. `majorityArmy` reads a side
as one troop type when that type holds more units than any other; a mixed side gives no context
and the pooled factor is used as it is. `model.heroBy[heroId][context]` multiplies the pooled
factor in the engine, and a model fitted without it has no `heroBy` and every hero keeps one
factor.

Three guards keep it off the noise:

- a hero is touched only when the pool has seen it `minSeen` (20) times, and a cell only when it
  holds `minCell` (5) observations of its own, so a rare hero keeps 1;
- the correction is shrunk toward 1 with the same pseudo-count as `fitHeroes`, and the
  corrections of one context are renormalised to a geometric mean of 1, so that context as a whole
  does not move and `rate` keeps its meaning;
- `fit()` keeps the candidate only when the training loss drops, like every other step, and
  `contextFactors: false` switches the step off.

The first run of this step wrote nothing: the guard compared the key of a cell, which is a string,
against the hero counts, which are keyed by the number the report carries, so every cell was
skipped and the arm measured the ratio table alone. With that fixed the step writes 36 corrections
over 14 heroes on the 49 training reports.

Measured on the same split and the same two seeds as above. On top of the per-army ratio the
held-out loss is 1.1535 against 1.1653 without it, which is inside what the seed moves - that
ratio has already taken the signal this step fits. On top of the pooled ratio, the engine the
repository runs, the same step moves the held-out loss from 1.0620 to 1.0030 (1.0149 and 0.9911
against 1.1012 and 1.0229 on the two seeds): the damage-share MAPE falls from 94.3% to 87.5%, the
win call from 90.3% to 87.1%, and the duration error rises from 12.0 s to 13.6 s. That is why the
per-army ratio is out and this step is in.

Scored again at 2000 runs over two seeds, with each report's numbers averaged, the win call is
87.1% both with and without the step and the duration error moves 1.5 s with 15 reports better and
16 worse, so neither is a cost: at 200 runs the win call turned on one report whose probability sits
near a half. What the step buys is the damage-share MAPE, 87.4% against 95.4%, and it wins every
resample of the held-out reports.

### Skill levels

A record carries a level for every skill a unit holds, and the engine used to drop it. `loadoutOf`
now reads `skillLv` and scales the measured ratio by `(level / reference) ^ exponent`, where the
reference is the hit-weighted median level the ratio in `src/dict/skillmodel.js` was measured at,
so a skill keeps that ratio at its reference level.

`src/dict/skilllevels.js` is written by `scripts/skilllevels.mjs` and holds one entry per skill,
`[referenceLevel, exponent, lowLevel, highLevel]`. The exponent is fitted in log space over the
per-level medians of the damage per point of attack, shrunk toward 0 by the weight of the
evidence, and never negative: a level that lowered the damage a skill deals is not a thing the
game does, and a fit that says so is fitting something else. A skill is kept only when its fit
beats the flat answer on the levels it was not fitted on, and a level outside
`lowLevel..highLevel` is held at the edge of that range, so nothing is extrapolated. A skill read
from a measured skill of the same group keeps the ratio of that skill, at that skill's level, and
a record that carries no level is left alone. Regenerate the table whenever
`src/dict/skillmodel.js` is regenerated: the reference level is the level its ratios were
measured at.

The curve the skill table declares, `desc_para` as `base + growth * (level - 1)`, is not used.
Only 295 of the 859 hero skills declare one, and none of the main damage skills of the fight
under study do - 501905, 502245, 502705, 502605 and 700105 carry no `desc_para`, and neither do the
rows their `name` and `desc` point at. Fitted on the 65 reports and scored on the levels it was not
fitted on, that curve is far worse than predicting nothing: held-out error x23.6 against x4.1
over the 13 skills that have both a curve and enough levels. The level alone is the shape that
carries.

Measured on the 65 reports: 18 skills have three levels or more with five hits each, 9 of them are
kept, and over the kept skills the held-out error is x1.260 against x1.364 for no level at all.

### Fitting v4

`src/fit.js` fits either version. v3 searches `defScale`, `spread`, `frontBias` and `rate`; v4 has
no front-row bias and no defence scale, so it searches `counter`, `spread` and `rate` and
`defScale` stays 0. Both versions fit one output factor per hero and keep a candidate only when
the training loss drops. v3 derives its cap from the ladder; v4 decides a fight that runs out of
time by the troops each side still has, so its cap stays at the 180 seconds of the game and the
fit derives none - a stored model that carries an older, shorter cap moves to it. v4 takes one further step per round, on
the hero factor per opposing troop type (`fitHeroesByArmy`), under the same rule; `contextFactors:
false` switches it off.

Only a stored model that carries every switch of the engine is the starting point of a fit. A
model stored before the engine gained one was fitted without it, and the search only moves the
parameters it knows, so such a fit would stay on the old path for good: with the buffs in the
engine, a model fitted before them keeps every later fit on the buff-less path. `canStartFrom` in
`src/fit.js` compares the stored model with the built-in one, and `scripts/fit.mjs` starts from
the built-in when a switch is missing while it still scores the backtest against the stored
model, so the new model is activated only when it beats what the page runs now.

A search keeps a candidate only when the training loss drops, so a parameter the stored model sits
on can stay there for good: `counter` stayed at 0.0375 through two consecutive fits, while fits
started from the built-in model land between 0.16 and 0.25. `WARLOG_FIT_FROM=builtin` starts the
fit from the built-in model even when the stored one is a legal starting point; the backtest still
compares against the stored model, and the new model is activated only when it wins.

`.github/workflows/fit.yml` passes `builtin` by default, on the schedule and on a manual run that
leaves the input alone; `stored` is the opt-in. Measured on the 80 reports of the local pool (49
train, 31 held out, split by build, seeds 1397 and 4242, scored at 2000 runs over two seeds): a
fit started from a stored model kept every global it started on in one seed and moved only `spread`
and `rate` in the other, and lost 0.0100 of held-out loss to the fit started from the built-in
model (1.0109 against 1.0010, the stored start winning 34.6% of resamples over the held-out
reports). That difference is inside what a seed moves on its own, so the default follows the
mechanism rather than the number: only a fit started from the built-in model travels, and the gate
still keeps a worse model out.

v4 has no closed form for the rate, and the damage is the wrong thing to match: a fight ends when
one side is out of hit points, so its total damage is bounded by that side and barely moves with
the rate - 0.82 to 0.91 of the reported hero damage from rate 0.5 to rate 5. What the rate sets is
how long a fight lasts, and the length falls close to 1 / rate, so `deriveRate4` corrects the rate
by the ratio of the simulated length to the reported one until it stops moving.

Measured on 2026-12-13 with the 65 reports of the refetched pool (43 train, 22 held out, split by
build, 3 rounds, 150 runs to fit, 200 runs to score):

| Model | Win accuracy | Brier | Damage-share MAPE | Duration MAE | Loss |
|---|---|---|---|---|---|
| built-in v4 | 63.6% | 0.291 | 153.2% | 18.8 s | 1.8223 |
| fitted v4 | 68.2% | 0.309 | 100.8% | 15.1 s | 1.3166 |
| built-in v3 | 86.4% | 0.117 | 329.5% | 13.5 s | 3.4124 |
| fitted v3 | 90.9% | 0.099 | 127.8% | 20.5 s | 1.3766 |

The fitted v4 beats the built-in v4 on the held-out reports (1.3166 against 1.8223), so fitting v4
is worth doing. It also reaches a lower loss than the fitted v3 on the same reports, on the damage
shares alone: v4 still calls the winner far worse (68.2% against 90.9%, Brier 0.309 against 0.099).
The fitted parameters are rate 0.9632, spread 0.175, counter 0.150, cap 90 and 21 hero factors from
0.58 to 3.46.

What the log does not settle:

- `stat.damage` and the action log disagree for 117 of the 764 units that are not drones. For the
  other 647, `stat.damage` equals the non-critical hits plus `stat.critDamage`, and the hit counts
  match `stat.damageNum` for 822 of 885 units, so no hit is missing or counted twice. The
  difference sits in the amount of single hits and runs from 0.74 to 1.04 times the log total.
  Shields, periodic damage, counter-attacks, the target type and every action attribute were tried
  and explain none of it. The drones are the exception: their `skillDamageMap` sums to
  `stat.damage` exactly, and that total is a median 5.6 times the damage their hits carry in the
  log. The map credits their buff skills with damage the log never shows them land, so that part
  has no entry to replay; the engine replays the hits (see The Gorilla and the troops).
- `buffDuration` arrives as a string, because the schema declares it an int64.
- A skill the pool never casts has no entry, so the simulator needs a default for it.

## Why v2 ran longer than the real fight

A real fight does run until the loser's hit points are spent. Over the 62 reports the winner's
damage is 1.26 times the loser's hit-point pool, heroes and Gorilla together (p10 1.15, p90 1.42),
and the loser always ends with no troops left. Damage and hit points are on the same scale, so no
conversion factor is missing.

The model is slow because the fit inflates the pool. `gearHp` lands at 0.008, which multiplies the
hit points of a geared hero by 2.35 on the median report, and the simulation then needs 3.47 times
the real duration to spend it. Measured on the same fitted model at a cap that cuts nothing off:

| `gearHp` | Pool inflation | Simulated / real duration (median) | Win accuracy | Brier | Duration MAE |
|---|---|---|---|---|---|
| 0.008 (fitted) | 2.35x | 3.47x | 82.3% | 0.155 | 76.7 s |
| 0.004 | 1.68x | 2.72x | 80.6% | 0.162 | 48.0 s |
| 0.002 | 1.34x | 2.36x | 80.6% | 0.163 | 34.6 s |
| 0 | 1.00x | 1.79x | 75.8% | 0.192 | 22.2 s |

With the raw hit points the duration error is back near v1, but the win call gets worse, and the
loss contains no duration term, so nothing pulls `gearHp` back.

v3 removes the cause rather than tuning around it: hit points are used as the report gives them,
there is no `gearHp` to inflate the pool, and the simulated fights now land 13.6 to 16.3 seconds
from the real duration on the same reports.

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
is why the simulator treats a missing hit-point value as 0.

Stored payload, per report:

| Part | Size | Share |
|---|---|---|
| payload text, all 63 rows | 22.43 MB | 100% |
| the action log | 16.50 MB | 74% |
| the unit list | 0.25 MB | 1% |

## Open points

- Duration is no longer open: v3 reads the hit points from the report and the duration error fell
  from 75.2 s to 16.3 s on the same reports. The loss still contains no duration term, so nothing
  would pull the model back if a later version reintroduced a pool scale.
- Hit points are treated as survival only. The measurement above says they also track output
  inside one hero, which a per-hero factor absorbs only on average. v3 no longer needs hit points
  as an output proxy, because the attack effect carries it, so this is now a question for the
  skill and buff work rather than for the attributes.
- Swapping gear on the page changes the result only through the gear terms of the damage-taken
  scale: the level sum, the promotion sum and the number of top-tier pieces of the target. Attack
  and hit points are still read from the report, and the equipment dictionary carries no stat
  fields at all, so the page cannot recompute them; a swap that leaves those three sums equal
  changes nothing.
- The split is by build, so no build appears on both sides, but the same accounts still show up
  in training and test. The held-out numbers are optimistic for that reason.
- The damage ratio per troop type of target was measured and is not used: it fits the training
  reports better than the pooled ratio does (0.5011 against 0.5667) and loses on the held-out ones
  (1.1653 against 1.0620). The hero factor per opposing troop type is in, on the pooled ratio
  alone, where it moves the held-out loss from 1.0620 to 1.0030 at the cost of the win call
  (90.3% to 87.1%) and the duration error (12.0 s to 13.6 s).
- The hourly fit schedule does fire, and a scheduled run fits and activates a model without anyone
  triggering it. The runs are sparse rather than hourly: of the 20 runs listed on 2026-12-14, 3 were
  scheduled (2026-12-13 09:09Z, 2026-12-14 01:04Z and 15:47Z, all successful) and 17 were dispatched
  by hand.
- The fit does not use the action log. With the actions removed the four metrics are identical
  (80.6%, 0.173, 159.6%, 18.3 s), so storing the action log apart from the rest of the payload
  would cut what the hourly fit downloads from 22 MB to about 6 MB.
- The drone's replayed damage runs high. Over the held-out reports the engine has it deal a median
  1.5 times what the log shows it deal (1.46 to 1.51, by model and run count), because the hit
  machinery multiplies every hit by about 1.4 on top of the measured ratio (1.43 on drone hits,
  1.37 on hero hits) and the fit absorbs that for the heroes through `rate` and the hero factors,
  while the drone has no factor of its own. With the drone's damage on and off, the built-in model
  scores 1.7737 and 1.6966 on the held-out reports and the arm with it wins 53.5% of resamples; the
  active model scores 0.9966 and 1.0065 with 49.5% of resamples, and its duration error moves from
  11.26 s to 10.52 s. Both are a wash. A factor for the drone, derived against the logged drone
  damage the way the rate is derived against the duration, would close it.
