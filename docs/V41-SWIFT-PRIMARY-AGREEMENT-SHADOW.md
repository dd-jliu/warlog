# Detached Swift Targeted Strike II: only a jointly ranked primary

Pinned source identifies Swift `50015 / 501545 / 5015450` (EW `5015`) as a one-primary action against the opponent with lowest current HP percentage. It does not resolve the opening-versus-maximum HP denominator. Its projectile `501531`, Burn `501520`, and child/splash `501533` are distinct objects; the detached check never assigns a victim to a child, moves a native damage award, or carries Burn to a different unit. See [source families](V41-SWIFT-TESLA-TARGETING.md) and the [existing denominator diagnostic](V41-SWIFT-PRIMARY-HP-DIAGNOSTIC.md).

The earlier observer scores a finished trace. The new probe uses the same comparator at the native **issue**, after reading the stock weighted draw but before native payout, while current HP, typed eligibility, and the set of ready actions are still observable. An authored fixture must bind the exact EW carry and both original five-slot rosters. Each enemy original has explicit eligibility and separately attested opening and max HP. At the first native 1,350 ms issue, without a same-clock competitor or support/summon ambiguity, the probe emits **one independent intent address** only when both ratios have the same unique minimum. Verified full opening HP is a special case, not an inference from marching at full capacity. Genuine underfill is admissible only when both known denominators still agree on that minimum. Missing provenance, ties, different minima, later issues, and incomplete rosters abstain.

| Fixed synthetic profile | Comparison at the allowed issue | Result |
| --- | --- | --- |
| Explicit full opening HP for all five originals | Both ratios select slot 2 | 16/16 projected primary intents at slot 2, both sides and eight seeds |
| Slot 1 starts 45,000 / 50,000; slot 2 was already hit | Both ratios still select slot 2 | 16/16 projected primary intents at slot 2 |
| Slot 1 instead starts 45,000 / 100,000, same native initial state | Current/max selects slot 1; current/opening selects slot 2 | Abstention, not a projected replacement |

The native weighted draw can select other slots. The original issue-time draw and the two native payout draws remain intact: no shadow outcome, changed HP, damage redirection, or replacement of the actual selector. Instrumented and uninstrumented native results are identical in both supported and refused synthetic cases, including both orders of same-clock issue. This does not establish a real game's packet order, live eligibility, or impact arithmetic.

## Why a normal saved-player selection cannot use it yet

A synthetic wire round trip established two separate gaps. `read` records regular `maxHp` and `unitIndex`, but `toPlayer` and `restoreSimulationInputs` do not carry them to the compiled ordinary roster. Separately, `read` falls back from an absent opening value to max HP; that path is indistinguishable from explicit full opening HP in the parsed side. `isFullSquad` also returns true when troop capacity is unavailable, so it cannot certify either denominator or recipient eligibility. These are provenance gaps, not to be repaired by treating unknown as equal or importing terminal HP. Even when the input gap is bridged, validate an authorized, strictly ordered original P1 selection against a discriminator and retain P2/child/Burn/award evidence separately. No fresh/raw/sealed report, runtime change, Fit, or deployment is part of this test.

Run `node --test tests/v41-swift-primary-agreement.node.mjs tests/v41-swift-primary-hp.node.mjs tests/sim41-sarah-super-sensing-opening.node.mjs` (base `767428a`).
