# Tesla’s Electric Grid Lockdown II: target order and random draws

**Separate rear-set coverage from exact seeded parity.** The exact max-star branch 50016 / 501655 (source effect 5016550) has a three-target rear-row description and a permissive archived set reconstruction (49/49 exact rear sets with all three rears present; see [Swift and Tesla targeting](V41-SWIFT-TESLA-TARGETING.md)). That evidence does not establish ordered original recipients at selection, and it does not establish a fallback. The already measured simulation still uses a mixed weighted pool. A target-set match does not validate recipient order or the crit and damage rolls attached to each target.

## Detached synthetic observer

The fixtures keep all three original regular rear slots (3, 4, 5) and both fronts alive and targetable before both releases at 9.090 s and 18.180 s. Tesla alone acts, with that exact skill. One fixture adds a targetable Gorilla; neither uses real battle inputs. Model controls disable the other hit systems, isolate individual spread and crit draws, and prove that turning the native trace on and off leaves results unchanged. Both engines return the same native trace under the same seed; Alpha applies no special rule here.

| At the first release, 256 paired seeds per fixture | Exactly rear set 3/4/5 | Exact rear set, not in numeric order | Front selected | Gorilla selected |
| --- | ---: | ---: | ---: | ---: |
| Five regular targets only | 114 | 94 | 142 | — |
| Same five plus Gorilla | 98 | 78 | 130 | 45 |

The front and Gorilla columns can overlap. These are counts from authored synthetic seeds, not estimates of in-game probabilities. “Numeric order” is a comparison label, not a proposed game rule. No rears-depleted or replacement/fallback rule was tested.

With one acting cast, native uses draw 1 for dispatch, draws 2–4 for weighted selection without replacement, then three crit/spread pairs in the **selected order**: (5,6), (7,8), (9,10). An integer-CDF test independently checks the selected order. It also recovers the exact 32-bit spread word from each native hit’s unrounded damage and checks the corresponding crit under that recipient’s resistance. The second release repeats the same structure with offset 10. A trace reports native paid-hit order, not an independent game P1 recipient sequence.

Adding Gorilla moved a shared recipient to a different draw pair in 22 paired opening casts, including 8 where the target set was identical. For synthetic seed 2380166069 the unchanged set was exactly the three rears; order changed from 3→5→4 to 4→5→3 although Gorilla was not selected. Both slots 3 and 4 switched crit status; slot 5 kept its pair. The unchanged draw count and unchanged set therefore do not establish exact seeded parity or ownership of a given random pair. This does not show that a different order must hurt aggregate Monte Carlo predictions. The control alters only synthetic presence, not the selector or payout code.

## Evidence needed

Use an exact ordinary-PvP Tesla 5016550 release with ordered, original recipient identities and independent same-clock proof that all three rears were targetable at selection. Check declaration order separately from strictly linked positive impacts, without using future payout to authenticate launch selection. Rear-set coverage can be checked independently: the set comparison accepts all six rear permutations without assigning a draw pair to any newly selected recipient. Evaluate any rear-set-only candidate on that metric even while game ordering is unresolved; exact seeded parity or aggregate forecast changes are separate checks. A short-line comparison is another separate task, not authorization for a front/Gorilla fallback or a guessed numeric order. Do not copy a rule to the base version, passive marker or later exclusive branches.

Run: `node --test tests/v41-tesla-grid-order-observer.node.mjs`. No runtime, Fit or report input changed.
