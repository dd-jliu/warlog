# Tank-heavy vs Aircraft calibration diagnostic

## Exact local reproduction

A saved 63.36M four-Tank/one-Aircraft lineup faced a saved 53.83M
five-Aircraft lineup. The lineups came from separate player snapshots.
No battle report or known outcome was used as a label. The UI showed
79% Aircraft. Replaying only the two saved snapshots with the served
`fit-202612172339` model, four fixed seeds (1397, 2137, 3929, 7907), and
1,000 battles per seed produced:

| Engine and input | Tank-heavy wins | Aircraft wins | Draws |
| --- | ---: | ---: | ---: |
| V4, served fit | 986 | 3,014 (75.35%) | 0 |
| V4.1 Alpha, served fit | 822 | 3,178 (79.45%) | 0 |
| V4.1 Alpha, only `counter` set to the built-in .20 | 2,047 | 1,953 (48.83%) | 0 |
| V4.1 Alpha, only fitted hero factors removed | 29 | 3,971 (99.28%) | 0 |

The served fit uses `counter=.275`; the simulator's built-in model uses
`.20`. Both versions apply the same counter direction and divide the
live factor by the mean factor represented by each skill's source
sample. This ablation isolates a parameter in one model on one
matchup. The same seeds control the initial stream, not later events
once branches diverge. Neither 48.83% nor 79.45% is a verified game win
rate, and the ablation does not justify changing the production fit.
The actual input power matched the UI, and none of the 84
caster-to-target resistance scale calculations was clamped. Removing
hero factors worsened the imbalance rather than explaining it away.

The Fit coordinate search adjusts counter magnitude alongside spread
and a duration-derived rate. Across passes it can also adjust pooled
hero multipliers against within-side damage shares. Its .275 is a
calibrated model parameter, not a separately measured game rule. Fit
also stores opponent-context `heroBy` values, but the runtime currently
only reads `model.hero`; no matchup correction can be inferred from
those stored values.

## Tactical damage path

The existing V4 and V4.1 tactical paths were exercised with Kimberly
`500955`, DVA `501765` and Tesla `501655`, holding target stats and the
learned-state denominator constant within each comparison. Tank to
Aircraft, Aircraft to Missile, and Missile to Tank cost exactly 20% at
`.20` and 27.5% at `.275`. Same-type and non-penalized directions were
unchanged. See `tests/sim41-tactical-counter.node.mjs`.

## Separate structural lead

The [opening packet audit](V41-KIMBERLY-OPENING-PACKET-AUDIT.md)
records this independently. Kimberly's exact `500955` is compiled as one positive hit per scheduled
cast, with `damageOverAttack=0.0887` measured per positive target entry,
not per full cast. Previously reviewed ordinary PvP openings show
multiple linked positives within one release. Preserve the observed
release, projectile, recipient and arrival boundaries before evaluating
a forecast rule: do not convert the observed packet count into a
constant multiplier or use the source median as a cast total. Keep
the separate `500960` timer and `500945` normal outside this change.

## Next validation

1. Compare a frozen .20 challenger and the free-counter control on the
   same lineage-grouped holdout, keeping label blinding and
   ordinary-versus-Champions-Duel stratification. Deduplicate and group
   both participants and repeat series transitively; exclude this exposed
   comparison from blind scoring and abstain if independent groups are
   insufficient. Compare group-weighted three-class Brier scores,
   comparable hit errors and timing by power band and type direction,
   not one win rate. If the frozen comparison is informative, compare
   fixed and free counter refits with identical train-only inputs and
   fitting budgets, without using the holdout for tuning.
2. First audit `500955` packet linkage offline; require evidence for
   count, timing and target transitions before proposing a testable
   runtime change. Do not mix the two interventions in the first
   comparison.
3. No Fit run, production model activation or engine change is part of
   this diagnostic.
