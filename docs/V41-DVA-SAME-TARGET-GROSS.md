# DVA 501765: same five targets, different gross per hit

**Finding:** target choice, flight time and unrelated skills cannot explain
this particular difference in gross. The strongest already-known mitigation
writer fixes are too small by themselves, and the most comparable prior
critical hits disagree by recipient. Do not tune a common damage factor.

## Fixed exposed baseline

The [opening attribution](./V41-OPENING-EXCESS-ATTRIBUTION.md) provides the
previously exposed labels (case A). This pass used only the old anonymized
model packet receipt, the prior summary, and new artificial lineups. No
game report, new damage field, win/loss or terminal data was opened. Model
source is c60cd50, unchanged from the earlier e7b8d9e simulation used here.

The first DVA 50017 / skill 501765 / damage branch 5017650 has five distinct
regular recipients in both. The old gross on those five together was
**2.144M**; the same recipients in V4 averaged **4.858M**, versus **4.187M**
with saved-only Alpha or **4.287M** with the matching original cache.
Exclude Gorilla and all other actors. Do not treat different Alpha seeds
or cache paths as real additional observations.

The strongest raw evidence is the earlier explicit-critical subset
within this exact cast. Both typed targets are missile heroes and carry
starting 76059 energy resistance **.40** and 50154 critical-damage
reduction **.40**. The previously reported V4 gross ratios were
**3.38–3.71×** for the high-error recipient (slot 2, two comparable
modeled crits) and **0.94–1.27×** for the lower-error recipient (slot 5,
four comparable modeled crits). One common multiplier would need to be
**0.270–0.296** for the former and **0.787–1.064** for the latter.
There is no intersection. Compare these as historical conditional
ranges, not calibrated expectations or repeated game observations.

## What the factor trace resolves

The observer replays a synthetic DVA attack through the exact native
damage expression, without modifying release or settlement time.
Output is identical to uninstrumented Alpha, and all five gross values
reconstruct from their factors. The powers/gear/base stats of the
artificial lineup are not those of the exposed report.

| Candidate | What the code and fixture demonstrate | What is not established |
|---|---|---|
| Roll versus critical damage | Holding the positive branch fixed makes critical *chance* irrelevant. The two starting .40 critical-damage reductions contribute the same share, **0.89004** each when used once. If a distinct dynamic .40 is also supplied, code multiplies another 0.89004. An actual successful synthetic roll with effective multiplier ≤1 is displayed as non-crit by `crit > 1`. | No evidence that this pair has that second live crit-reduction write, that starting and live effects represent the same source, or that unmarked real hits are noncritical. A reporting limitation is not a cause of the two confirmed positive-crit ratios. |
| Static and dynamic mitigation | DVA damage type is energy. The static scale reads 76059, not 76058; the common .40 is not a distinguishing field. General 76050 is already in the static scale; a genuinely separate live 76050 is also read by the dynamic state expression. Dynamic `takenModifier` has no damage type: equal .2089 76051 (physical) and 76052 (energy) both produced **0.977297×**. | Same ID does not prove the same grant was counted twice. Target DEF/gear/power and other resistance can still differ. Removing a physical-only dynamic reduction from an energy hit with the historical denominator frozen would *increase* its gross, not solve this excess. |
| Multiple live writers | In the artificial high-error configuration 734025/.28, 734125/.60 and 502272/.10 all survive as separate 75251 writers, but the effective map sees only .10. Replacing it by .60 yields **0.923605×**; representing the product of those three known reductions yields **0.885157×**. A shield changes the HP debit, not gross (**1.000000×**). | Neither strongest nor product is verified game stacking. Even the product sensitivity would leave the prior high ratio near **2.99–3.28×** if it were the only change. This is not a bound for unobserved modifiers and does not justify removing shields or changing damage. |
| Denominator and cohort | The same compiled 501765 packet uses median **2.5989**, common measured dealt **1.2554** and taken **.4112**, and common measured static dealt **1.2981** and countered share **.0758** (264 entries). Same attacker/output scale, shared denominators and same troop pairing cancel in a per-packet target contrast; target-specific live states/rolls do not. | The baseline is pooled and the damage median does not prove a causal coefficient. It is not keyed by exact critical provenance, recipient type and ordered effective state. In particular, treating all **264/736** non-truthy-crit positive rows as explicitly noncritical is not justified by this audit. |

### A concrete producer/consumer mismatch

The archived skill-table generator tests truthiness of the crit field,
so absent and explicit zero feed the same base cohort. It also picks
damage from all its resolved positive rows and observes a marker snapshot
at a millisecond, not a fully ordered, typed impact. Its state projection
does not carry an explicit remove bit. A synthetic grant at the same
millisecond *after* impact can be included in the measured reference
state that the runtime divides by. Effect IDs are then flattened by map iteration,
not necessarily chronology: refreshing an earlier-inserted marker still
lost to a later-inserted one in the synthetic trainer probe.

The actual runtime respects whether its own dispatcher applied the
same-ms grant before the hit. In four synthetic seeds, moving the
normalized grant to the very same clock as the attack (not moving
the attack) produced **.10 when the grant executed first (2/4)**
and **.60 when it executed after (2/4)**. Thus the training and runtime
state observations need not be equivalent even at one timestamp. That is
a real code/path distinction; it is not evidence that the high-error real
hit had just those statuses in just that order.

The live-state factor is `(live/measured)^0.098` for taken state.
Changing only the map consumer while freezing the pooled denominator
is not a clean correction; in a synthetic matched-state example,
normalizing both under the same new scope cancels completely. The
direction and scale of real reclassification are not identified here.

## One discriminating next test

Use an **ordered, same-original-recipient two-stratum contrast** for this
exact branch, under existing labels if available and a separately
authorized sample otherwise. Predeclare two same-hero/build/weapon and
same-skill-level positives with explicit crit marks and independently
verified pre-impact state; prefer repeated casts from the same
pairing. In one stratum exact 734125/.60 is demonstrably active
alongside 734025/.28. In the other it is demonstrably absent, expired,
or applied after the positive P2 at the same millisecond. Hold exact
target and all other relevant pre-hit effects fixed as far as the
witness allows; do not identify absence from omitted fields. Compare
normalized gross and the logged crit flag with one fixed formula in
both strata, and preserve the same state projection on both the live
numerator and the reference denominator.

If the residual only changes with the strictly prior, additional
writer, investigate scope/stacking with an ordered negative. If the
residual remains in same-state, same-crit contrasts, move to the
base cohort/critical-magnitude question; do not use an inferred no-crit
population to fit it. Previously exposed strict controls provided
five eligible positive hits across three reports but **no same recipient
in opposite writer strata**, so this game discriminator is not yet
available from the archive summary. No single offset, ratio, battle
prediction or production change follows from this pass.

[Independent synthetic and anonymized receipt](./V41-DVA-SAME-TARGET-GROSS-RECEIPT.json).
