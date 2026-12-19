# Exact Lv40 Armor exchange: one incoming-crit counterfactual

**Keep the correction detached.** Three already reviewed captures supplied a limited comparison: for the exact Lv40 `410200` P24 and `510200` P25 armor exchange, Swift's final incoming crit-chance reduction (`50153`) was 7.4% → 22.4% and McGregor's was 22.4% → 7.4%. Both had 40% final physical resistance (`76058`) at the comparison points. That reciprocal .15 change agrees with the [1.0.328 item row](armor.md) `20017 → 50153 +.15` at P25. The capture context and other opening values, including DEF and HP, were not identical. This is a credible narrow field hypothesis, not a fully matched stat delta, a stacking law, or proof that swapping these items transfers all their protection.

## Isolate the exact field and the current fitted reader

The authored test exchanges only those two existing armor tuples between those two regular original wearers. It then replaces their **one** `50153` aggregate field by the corresponding supplied endpoint. It never adds a source multiplier or a second entry. Other effects (including incoming crit damage `50154`, both resistances, and outgoing crit), gear, HP, DEF, power, soldiers and formation remain as in the edited fixture. Reversing the exchange restores the original inputs; unchanged, already-adjusted, wrong item/level/promotion/owner, duplicate or omitted fields, changed context and cross-slot cases do not receive the correction.

Using the current reader to convert the two aggregate values is a separate step: `max(0, casterRate − 1.133 × target50153)` (no live effect in these fixtures). At a fixed attacker rate of 55%, the modeled pre-roll thresholds are **46.6158%** and **29.6208%**. The difference is **16.995 percentage points**, not 15% damage, not 15% off the attacker's rate, and not a claim about the game's own critical roll. A roll that remains critical retains its original multiplier. Critical status in these tests is unambiguous: the authored corrected critical multiplier is above one.

Matched physical and energy tactics hit the same five original targets in the same order. Across 96 fixed seeds for each engine × damage type, the detached field replacement prevented 15 Swift crits and added 17 McGregor crits; the other targets did not change. V4 and V4.1 gave the same contrast. These exact synthetic counts are a control on the native computation, not a reported win or an estimate from the three observations. At zero attacker crit rate there is no effect.

### Stock metadata is a different branch

With fitted scaling off the uncorrected equipment exchange changes **no hit or crit**. With scaling on, the same Lv40 P24→P25 metadata changes the existing generic red-prefix and promotion terms. In the fixed unclamped fixture it raises matched gross on the newly red wearer by **2.79084%**, and gives the reciprocal factor to the other wearer, while leaving the critical rolls unchanged. This is an existing fitted covariate, not that armor's literal damage or mitigation. A result difference after a visual swap cannot by itself prove the crit stat was recomputed. The test did not alter that branch, DEF, the shield path, or any fitted parameter.

## Remaining gate

Keep the [paired-opening acceptance gate](../V41-GEAR-PAIRED-OBSERVATIONS.md) for a runtime candidate. Establish same wearer, verified exact weapon tuple, formation, troops, mode and modifiers under before / exchange / restored captures; explicitly verify other opening fields, including HP, DEF, 76058 and 50154. Keep a no-op case and the opposite direction. Do not copy different-context HP/DEF, infer a raw-level offset, equate a different red ID with 510200, or generalize the .15 field hypothesis to other item ranks, bearers, full gear swaps or simultaneous edits. No raw or sealed report was opened in this run.

Reproduce at baseline `767428a` with `node --test tests/v41-armor-p25-crit-exchange.node.mjs`. No application imports, default changes, Fit or deployment.
