# Tank frontline: positioning and saved gear effects

## Reproduction on identical saved inputs

The same saved 63.36M four-Tank/one-Aircraft lineup and saved 53.83M
five-Aircraft lineup from the [counter diagnostic](V41-TANK-AIR-CALIBRATION-DIAGNOSTIC.md)
were run with the served `fit-202612172339` model, four seeds
(1397, 2137, 3929, 7907), and 1,000 battles per seed and arm. Only
regular slots 2 and 3 of the Tank-heavy lineup were exchanged:
Kimberly in front and Williams in back, or Williams in front and
Kimberly in back. The two lineups are references assembled from separate
saved reports, not a paired game-outcome observation. No raw report or
winner label was opened.

| Engine | Tank win share: Kimberly front | Tank win share: Kimberly rear |
| --- | ---: | ---: |
| V4 | 986/4,000 (24.65%) | 3,868/4,000 (96.70%) |
| V4.1 Alpha | 822/4,000 (20.55%) | 3,742/4,000 (93.55%) |

The roster swap preserved each hero's gear and effect fields. Alpha's
other admitted changes were identical as a set; the overall result
does not isolate any one mechanic after the random event streams
diverge.

That "identical as a set" statement is conditional on the position-bound
scopes matching across the two arms. It holds when no matching opened report
was available for this run, when the report carried was unrelated or
nonmatching, or when the qualifying rule context was unchanged on both arms;
it does not hold when an edited side loses a position-bound scope. Which case
applies here is not recorded, and it cannot be settled from this repository,
because no tracked script reproduces this four-seed run.

It matters because, with a matching opened original present, a pure
slot-2/slot-3 exchange of the edited lineup against that same original is not
admission-neutral. The position-bound scopes compare the edited
`input.heroes[i]` with `originals[i]` at the same index - `exactOriginal` and
`openedClockCandidates` in `src/sim41-opened-report.js`, `originalTeam` in
`src/sim41-lucius-aircraft-scope.js`, and `marshallRapidStartSides` in
`src/v41-marshall-rapid-start.js` - so an edited side that carries them loses
its `openedMurphyBarrierScopes` row, loses its `openedLuciusAirOnlyScopes` row
and turns `marshallRapidStartSides` false, while the id-keyed Kimberly trigger
scope in `src/sim41-opened-report.js` survives the exchange.

The UI path passes opened originals for V4.1 (`src/ui.js:880-881`), but
supplying them does not by itself guarantee that a swap changes admission:
equal masks remain possible when the carried report is unrelated or
nonmatching, or when the qualifying rule context is unchanged on both arms.
Read this diagnostic's swap result as admission-neutral only once that
matching-scope condition is recorded for the run that produced it, and read
any future run of this kind through the before/after admission comparator,
which prints both arms' admission before gear or position is compared. This
note implies no runtime, selector, Fit or default-model change.

In a separate 96-seed Alpha trace probe, Kimberly was the Tank side's
first **regular hero** eliminated in 65 front-slot runs and no rear-slot
runs. Kimberly died at all in 84/96 front and 8/96 rear runs; the
subset-only median death time is not a full-cohort survival estimate.

| Kimberly simulated measure | Front (slot 2) | Rear (slot 3) |
| --- | ---: | ---: |
| Positive hits received in first 20 s | 49.66 | 12.29 |
| Gross damage received in first 20 s | 6.85M | 4.03M |
| Portion absorbed by shields in first 20 s | 3.28M | 1.93M |
| Gross damage she dealt over the run (4,000-run average) | 36.99M | 49.01M |

Williams took 49.73 positive hits in the first 20 s when put in slot 2.
This isolates heavy model exposure of the slot, not a failure of shields
to apply at all. It does not show whether actual slot-2 selection is
too frequent. A 64-trace follow-up gives model-only mean hits at slot 2
versus slot 3 as 6.42 vs 0.11 for DVA normal `501755`, 15.70 vs 0.56 for
Sarah normal `502705`, 4.70 vs 0.48 for Schuyler normal `501845`, and
about 2 vs 2 each for DVA `501765` and Sarah `502715`. These counts
are not independently measured game probabilities. Shield attribution
by skill requires a separate event ledger.

## What gear-related fields this simulation reads

Kimberly's saved prebattle fields include physical `76058=.40`, energy
`76059=.40`, all-type resistance `76057=.25`, generic reduction
`76150=.1075`, incoming crit chance `50153=.224`, incoming crit damage
`50154=.40`, and conditional incoming damage `50152=.05`.
These are aggregate fields without exposed item-level reasons; they
must not be re-added from tooltips. Williams also has `76058=.40` and
`76059=.40` despite a different item set, so this sample cannot
source-isolate either percentage.

- The stock type-resistance reader contributes
  `(1 - applicableResistance)^0.05903468` to an unclamped fitted
  target scaling, so toggling this exact .40 value changes appropriate
  incoming damage by about 2.97%, not 40%. Opposite type must not use that
  field. All-damage resistance is a separate fit term; so is 76150.
- The V4/Alpha target crit-chance path applies a fitted absolute-points
  coefficient (1.133) to 50153; 50154 affects crit damage separately
  (factor `1 - .2749 × value`), not crit chance. Neither represents a
  direct literal tooltip percentage.
- Both engines ignore 50152 in a controlled positive counter-match
  hit trace. Its source condition is the bearer countering the enemy
  that damages it, not being countered. This does not account for
  missing protection on Tank Kimberly against an Aircraft source.
- Gear swapping moves equipped item rows and the fit's level,
  promotion and first red-series covariates, but retains each bearer’s
  original aggregate effects and HP. The generic red-series proxy
  counts `51` but omits source quality-6 `52` and `53` variants.
  Changing this proxy requires evaluating the fit built with it;
  it is not a reason to double-add item bonuses.

See [the four-lane gear plan](V41-GEAR-AUDIT-PLAN.md). Keep target
selection, equipment contribution/provenance, and literal-versus-fitted
mitigation as independent hypotheses. Verify target choice and shield
recipient on comparable ordinary PvP where authorized; then isolate each
gear effect at fixed ATK/DEF/type/crit and output pre-shield gross,
shield debit and HP debit. Do not tune a global front-slot multiplier
or force the observed swap's win share into a target.
