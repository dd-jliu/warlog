# Gold 17: basic-attack target selectors by hero and variant

**Question.** Does every regular caster in positions 1/3/4 pick the opponent's position 1, and every caster in positions 2/5 pick position 2? In the current simulator, **no**. In the actual game, the aggregate evidence does not establish that universal rule or give a reliable per-hero cross-map. Keep these questions separate.

The tested standard is each side's own regular slots **1 to 5**, front left/right, then rear left/middle/right. A report's original regular indices 1–5 and 6–10 each map to that side's local slots 1–5 (subtract five on side 1); neither side is renumbered because it is displayed on the right. Gorilla slots are not part of this five-position hypothesis. The proposed local map is `[1,2,1,1,2]` in caster-slot order.

## Exact current engine scope

This inventory uses the [Gold 17 scope](V41-ALPHA17-ALL-SKILLS-PLAN.md), baseline `93545d6`. It finds **33 basic-attack source groups / 198 ranks** whose compact source is an ordinary periodic basic. **29 exact native positive rows** across all 17 owners use the learned model; each currently takes one opponent per cast. **33 additional Alpha-only rows** can run as already-labeled same-group table estimates and inherit their donor's selector, not independent evidence. **136** have neither positive path. Missing rows, a same-name EW stage, and a generic trigger flag are not licenses to borrow a selector.

Of the 29 exact native positives, only two pass the compiler's rule threshold. The score is on earlier P1 declarations with exactly one regular enemy address, not a held-out game test. The exact `[1,2,1,1,2]` rule is not an implemented candidate in the legacy scorer, so its score cannot be recovered from only the published winner rule and positional histograms.

| Exact native basic | No opposing Gorilla, both fronts alive: caster-slot 1→5 | Legacy best-rule score | While an opposing Gorilla is alive |
| --- | --- | ---: | --- |
| Williams EW `500745` | `[1,2,1,2,1]` (odd/even); differs at casters 4 and 5 | 93.4% of 519 tested declarations | Bypasses the lane, draws weighted targets; slot 2 then slot 1 are most common |
| Sarah `502705` | `[1,1,1,2,2]` (left three/right two); differs at casters 2 and 4 | 93.1% of 967 tested declarations | Bypasses the lane, draws weighted targets; slot 2 ≈82.97% with all six alive |

With either engine rule active and no opposing Gorilla, the dead-front controls returned slot 2 for **all** caster slots when front 1 alone was depleted, slot 1 when front 2 alone was depleted, and slot 3 when both fronts were depleted. A Gorilla on the caster's own side alone does not bypass the rule. With an opposing Gorilla, or on any of the other 27 native rows, the selector draws from live slots with the learned positive weights. It has no positional fallback beyond this pool; if the only weighted slots are unavailable, the cast has no modeled hit despite other live candidates.

## Hero-by-hero current exposure

The notes describe **model weights**, not server rules. A listed predominant slot assumes all five regular targets plus an opposing Gorilla are live. Thin rows are shown because they are real current model behaviors, not because they have reliable generalization.

| Gold hero | Exact native basic variants | Current targeting observation |
| --- | --- | --- |
| Murphy | `500645` | Pooled weights; front 1 leads, Gorilla is next. Base `500605` lacks a positive native row. |
| Williams | `500705 / 500745` | Base `500705` has only slot-1 weight (9 declarations); if it is down there is no hit. EW uses the conditional lane above. |
| Marshall | `500845` | Pooled weights favor rear slot 5. The learned own-slot rule scored 82.5%, below threshold. |
| McGregor | `501304 / 501305 / 501345 / 501375` | First two thin base rows are concentrated on slot 2; EW rows have wider distributions with slot 1 highest. EW1 and EW30 remain distinct. |
| Kimberly | `500945` | Pooled weights favor slot 2 but include all three rear slots. Base `500905` is not a positive native row. |
| Morrison | `502005` | Pooled weights slot 2/Gorilla are nearly equal (119/116). EW `502045` lacks a positive row. |
| Stetmann | `501005` | Pooled weights favor slot 2 then 1; both replaced EW normal families are unmodeled. |
| Fiona | `501404 / 501405` | Base pooling favors slot 2, no Gorilla weight; `501404` has only seven declarations. EW `501445` is unmodeled. |
| Carlie | `501904 / 501905` | Higher row favors front 1 then 2 despite a subthreshold 88.0% odd/even guess. Lower row has eight slot-1-only weights. |
| Swift | `501505 / 501545` | Thin base `501505` has only rear slot 4 weighted (seven declarations). The EW normal spreads across the five, with slot 2 highest. |
| DVA | `501755` | Pooled weights heavily favor front slots 1/2; no Gorilla weight. Base `501705` lacks a positive native row. |
| Schuyler | `501803 / 501845` | Thin `501803` has only Gorilla weight (15 declarations): no hit without a live one. EW Gorilla weight leads, with front slots 1/2 next. |
| Tesla | `501605 / 501645` | Base thin row has seven slot-1 weights. EW pooling favors slot 2 then 1 and includes Gorilla. |
| Adam | `502205 / 502245` | Broad weighted spreads including rear slots. The larger EW row favors slot 2 only modestly. |
| Lucius | `502104 / 502105 / 502145` | Two distinct base rows, one has four total declarations; EW pooling strongly favors both fronts, then Gorilla. |
| Sarah | `502705` | Conditional lane above, not a five-slot universal rule. Her Aircraft ally tactic is outside this audit. |
| Scarlett | `502605` | Weighted pool favors slot 1; the 76.4% learned own-slot rule is not used. Local Alpha additionally projects the same weighted pool to eligible EW0 slot-1 carries `502600–502604`; these are [unverified estimates](FINDINGS-SCARLETT-INFERNO-STRIKE.md), not newly measured targeting. |

Pinned 1.0.328 exact linked PvP source rows confirm that the **configuration is not uniform**: most use position code `3`; Marshall `5008450` uses `12`, McGregor EW `5013450/5013750` and Lucius `5021040/5021050/5021450` use `9`, Adam `5022050/5022450` use `4`, and Swift `5015050/5015450` use `0`. Williams `500745` links to the same `5007050` row as base `500705`. None of those code numbers alone establishes a tested 1/3/4→1 cross-map, an impact target, or the behavior when a front or Gorilla dies. A source cast count of one is not independent proof of a hit.

## What is actually known about original slots

The previously exposed, sanitized ordinary Sarah opening evidence with Gorilla alive has **one** left-lane declaration (to Gorilla; no ordinary front comparison), and six right-lane declarations across three known components (five to front 2, one to front 1). The right-side counterexample rules out making that group *always* pick front 2 when Gorilla is present. The old summary has no sufficient exact caster-slot cross-tab, so it does not distinguish an original caster in slot 4 from one in slot 5 for this new hypothesis. In another already exposed Schuyler control, two exact ordered normal arrivals targeted regular rear slot 3 while a later Gorilla declaration lacked an exact P2 counterpart. The pre-issue living-front condition is not established by that summary, so it is not a qualified all-live counterexample. Training-table caster-entry counts are not independent game lineages.

Verify the hypothesis on future authorized evidence only by freezing exact owner/carry/effect, original side-local caster slot, verified living front slots and Gorilla state immediately before the P1, and a unique P1→P2 link. Score declarations and positive arrivals separately, stratify by caster slot and presence of Gorilla, and include matched front-1/out, front-2/out and both-out controls. Do not mix normal releases with counters, repeated charge packets, or summoned units. Until there is a comparable per-slot sample or an independently decoded server rule, leave the production selector and fitting untouched.

## Run the synthetic selector matrix

`WARLOG_TARGET_MATRIX=1 node --test tests/sim41-gold17-basic-target-map.node.mjs` emits the full per-rank status and current weights. Four checks validate **11,600 first native casts** (29 IDs, five caster slots, 10 Gorilla/dead-front combinations, two orientations and four seeds) against an independent reconstruction of the native target draw before damage, and 66 selected-engine first casts for the additional estimates with/without an opposing Gorilla. No test opens a raw report or reads a result label. See also the [front-slot exposure control](V41-FRONT-SLOT-TARGET-ROUTING.md) for the separate synthetic damage/shield experiments.

Pinned PvP effects Lua SHA-256: `5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a`.
