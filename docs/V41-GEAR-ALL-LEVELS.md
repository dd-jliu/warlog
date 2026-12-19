# All equipment levels: source inventory and live simulation limits

The offline boundary ledger unions all four audited equipment slots from the pinned 1.0.328 client. See [the gear audit](V41-GEAR-AUDIT-PLAN.md) for the item-source matrices and [the saved matchup control](V41-TANK-FRONTLINE-GEAR-DIAGNOSTIC.md) for provenance and live-model examples.

| Independent axis | Each slot | All four |
| --- | ---: | ---: |
| Exact equipment IDs | 21 | 84 |
| Base level positions, including zero | 606 | 2,424 |
| Promotion positions, including zero per item and all 225 linked positive rows | 246 | 984 |

Detailed checks: [Gun](v41-gear-audit/gun-attribution.md), [Armor](v41-gear-audit/armor-wearer-crit.md), [Chip](v41-gear-audit/chip.md), [Radar](v41-gear-audit/radar-all-levels.md), and [saved-player provenance](V41-GEAR-SAVED-PROVENANCE.md).

These totals are not the Cartesian product of both axes. They do not prove a level/promotion pair is equipable on a specific account. Q2-only level zero, Q3 max 15, Q4 max 30, and Q5/Q6 max 40 are source constraints. Explicit milestone rows, conversion links, stat base rows and promotion base rows are different objects. A Q4 orphan P10 milestone with no promotion-base chain must not become an ordinary promotable item.

## What V4 and V4.1 use now

| Item and effect | Status |
| --- | --- |
| Gun: wearer ATK and outgoing crit | Both read imported opening stats. Outgoing conditional counter bonus 50151 is consumed, not a second application of the gun. |
| Armor: physical resistance 76058; incoming crit chance 50153 | Both consume the imported target values. The resistance is a typed fitted scale input, not a literal tooltip multiplier. The crit-chance path is a separate fitted calculation. |
| Chip: all-type resistance 76057; incoming on successful bearer counter 50152 | Both use the imported all-resistance fit feature. Neither has a direct 50152 payout term. The condition is defender counters attacker, not the reverse, and it is separate from troop-counter base damage. |
| Radar: energy resistance 76059; incoming crit damage 50154 | Both consume the imported values. Energy resistance is typed; crit damage applies only when a hit rolls critical and is not an incoming-crit-chance cut. |

Unchanged saved loadouts use their original final stats. Swap changes equipped item metadata and its fitted level/promotion/tier covariates, but **does not recompose** the new holder’s final damage attributes. A weapon display can be tagged as changed without claiming its listed effect was applied. Do not copy one hero's stats to another, add a tooltip bonus onto a baked-in aggregate, or silently correct the 51-series tier proxy while retaining the fit trained on it.

## Admission for nonzero stat deltas

Require actual same-hero before/after inputs, a single changed item and exact level/promotion, stable other equipment and effects, and independently confirmed item ownership and stat projection. Compare one boundary immediately before and at the unlock. Require category-specific negatives (opposite damage type, noncrit, opposite counter direction), unchanged/loadout-parity checks, and compare gross before shield separately from shield and HP debit. Never infer actual item-stat stacking from the source indices alone. Do not change damage-fit normalization by simply inserting 50152 into the numerator.

`node --test tests/v41-all-gear-level-boundaries.node.mjs` makes every axis position queryable using `inspectGearBoundary` in the detached script. The return is an exact source milestone, an orphan, or unknown. Neither the engine nor Fit imports it.
