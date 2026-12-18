# Stetmann base Lightning Rush: exact target scope

**Decision: Keep the current V4/V4.1 selector.** Gorilla can be one of the selected targets for base max-rank Lightning Rush (Stetmann `50010`, exact skill `501015`, effect `5010150`). The archive contradicts both a blanket Gorilla exclusion and a requirement to include it. It does not show that the engine's current slot weights are correct. No runtime change or new validation claim follows from this check.

## Source and current model

The pinned 1.0.328 source links `501015` to `5010150` with target type `{1:0}`, position code `14`, candidate count `5`, configured cast count `1`, projectile `501035`, and damage delay `0`. The table's first/repeat clocks are 10000/10000 ms. These are configuration fields, not observed hit counts, eligibility rules, or guarantees of immediate damage. No buff marker is listed for this exact effect.

At revision `0e26051`, V4 and V4.1 both compile the exact base carry at 9090/9090 ms. They select up to five distinct living targets with positive historical weights. Gorilla has weight 10 and competes with the regular slots. There is no deterministic selector. The engine currently settles those hits at release, not after projectile travel.

## Previously exposed comparisons

The existing 67-file manifest was verified by SHA-256 `6fb09a545f191505f2a57b04d971085fb4ba77ecb182a36e9d833ad0e972109b`. Only exact original Lv30 `501015` actors in the already-opened mode 8 and mode 9 reports entered the action comparison. The check requires a unique, ordered same-clock P11→P1 and a distinct later P2 with the same cast key and original typed recipients. It rejects ambiguous position reuse and reports only positive damage presence, not amounts, winners, or settlement.

| Slice | Source reports / original carries | Strict releases | Strict positive P2 frames |
|---|---:|---:|---:|
| Ordinary PvP, mode 8 | 1 / 1 | 3 | 1 |
| Mode 9, separate context | 4 / 5 | 8 | 7 |

- In ordinary mode 8 (old report suffix `0481584`), the first release at 9090 ms declared five recipients. A single positive P2 at +1144 ms hit the same five: four regular heroes and the original Gorilla. The other two releases have no admissible positive frame in this check. They are not labeled misses.
- Mode 9 includes first releases where the Gorilla was selected and where it was omitted despite positive opening HP and no disqualifying earlier lifecycle record. This does not certify every unit's eligibility at cast time, the cause of the omission, or a deterministic selection rule. These four reports occupy three positively linked identity components and are not held-out validation.
- Across the two mode slices, all eight admissible positive P2s were single frames with four or five recipients. None of their positive recipients was outside the declaration. Observed delays span 1140–1475 ms; that range is descriptive, not a prospective timer. One frame contains four positives despite five declarations, so declaration count is not actual hit count.

In a synthetic lineup with five regular candidates and Gorilla, V4 and V4.1 produced identical full output across 64 fixed seeds: 45 runs picked Gorilla and 19 did not. Without it, the control picked all five regular candidates. The synthetic proportions only show which branches the engine can reach, not the game's probabilities or a fitted outcome.

**Next evidence:** Another independent ordinary-PvP lineup with explicit recipient eligibility, original slot and Gorilla provenance, and ordered release/impact controls. Keep target selection, actual positive count, and projectile arrival separate. Do not copy this result into the lower ranks or the EW30 replacement.

Anonymized archive receipt: `8260f0cf7657400cdd21eed8b2eafcc721cd2f9f737fd76a2427ca9208d5a87b`. Neither the engine, localization, nor Fit was changed.
