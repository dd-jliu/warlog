# Gold Scarlett: base Inferno Strike scheduling

## Stock baseline before the lower-rank Alpha projection

At the time of this audit (historical), the audited model and both selected
engines dispatched only five-star `502605`, at 1,058 ms and every 4,000 ms
thereafter in the stock synthetic case. The source lists 1,000 ms initial
and 4,000 ms repeat. The two initial values described different layers, not
a proved 58 ms game delay. Since the counter-isolated refit (item 31 phase
2) the fitted row shows `firstCastMs` 1,000 ms and `intervalMs` 4,000 ms, so
both engines now dispatch `502605` at 1,000 ms and every 4,000 ms: a skill
with a cadence opens at its declared `cd` when `cd` differs from `iv` and
the fit shows exactly those two numbers (`src/sim4.js`).
The lower five exact carries are unscheduled in both engines.

The fitted five-star branch draws one enemy; all regular slots and Gorilla
have positive weights, with opposing front 1 highest. This is a fitted
distribution, not a fixed in-game lane, guarantee, or fallback order.
Three fixed-seed synthetic comparisons kept both engines identical for
Scarlett's exact attack rows. The regression does not exercise each
possible target, and no new damage or protective effect is added.

The scoped census of four already-exposed ordinary PvP reports contains no
regular Gold Scarlett actor. It cannot resolve the base ranks, onset, or
target choice. For a targeting change, require an exact-rank original
carry with comparable opening attack speed, paired caster positions,
known live eligibility, and dispatch-to-impact links. No outcomes were
inspected. See [the promoted-hero audit](V41-PROMOTED-ALL-SKILL-TARGETS.md).

## Bounded lower-rank Alpha projection

The stock audit above predates local commit `6046271`. The projection is not a report-confirmed behavior or a deployment claim.
Only legal native Gold Scarlett carries `502600–502604`, exact
exclusive-weapon level 0, skill slot 1 and matching star bands are
eligible. The source clocks are 1,000/4,000 ms on these five ranks.
Each damage estimate scales the fitted median of the exact five-star
native donor (`502605`, 278 ratio samples) by that rank's source
ratio divided by 3.7. The single-enemy weights, including Gorilla,
are inherited estimates, not a lane rule. The donor itself retains
1,000/4,000 ms and its existing fitted behavior (1,058 ms until the
counter-isolated refit). Unknown rank,
missing/positive weapon, competing carry, or source clock/structure drift
leaves the existing schedule untouched. V4, Fit and the underlying
dictionary remain unchanged; this does not add a report-confirmed rank.
