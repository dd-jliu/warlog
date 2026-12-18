# Gorilla Riot Shot: a discriminating attack-property check

**Decision: Keep the Gorilla defensive in V4/V4.1.** Exact ordinary Riot Shot `800004 / 8000040` has recorded positive impacts, but neither a verified attack input nor a complete prospective recipient rule. This check prepares a comparison without creating a cast, selecting a target, or assuming a cooldown, crit rate, or damage amount.

## Source separation

In the pinned 1.0.328 tables, the original type-4 Gorilla `1000000` carries group `800000` in skill slot 2. Compare the exact four-star and five-star rows:

| Field | `800004 / 8000040` | `800005 / 8000050` |
|---|---|---|
| Source star, minimum rank, level cap | 4, 33, 25 | 5, 43, 30 |
| First display coefficient and increment in `desc_para` | 1.50, 0.0225 | 1.75, 0.0225 |
| PvP effect row | Same fields except row ID and linked marker ID | Same fields except row ID and linked marker ID |
| Marker definition | `800004`, `75950;0.015;0`, `buff_time=-1` | `800005`, identical payload and time field |

The shared PvP fields include one configured cast, position code 3, projectile `800000`, and buff condition code 8. The projectile has three visual rows but a damage count of one. Visual rows are not separately authorized damage packets. Neither the displayed coefficient, the configured clock, the marker condition, nor the long sentinel identifies the game's damage formula or runtime eligibility. Do not mix the two star tiers in the attack-property comparison.

There is one source lead for a natural comparison: Joint Attack training group `110000` configures Gorilla property `52011` and regular-hero property `52015`; it does not directly configure `52012` or `52014`. Rank rows can change `52012` alongside HP, defense, and power adjustment. Neither a training nor a rank difference is an isolated denominator change. If an unchanged-rank training comparison is already available, read both attack properties and verify the actual state rather than presuming what changed. No training purchase or upgrade is required for this work.

The [static source receipt](V41-GORILLA-RIOT-SOURCE-RECEIPT.json) records the table digests and exact row comparison (SHA-256 `be9e071445a3301321eb222835bb66d860ae34cda020b48def759c15582665e9`).

## Smallest useful observation

1. Obtain a matched pair of exact **ordinary**, P11-backed `8000040` positives with stable original Gorilla and opposing regular-hero identities, the same carried level, and strict ordered P1→P2 linkage to one positive original recipient. Keep retaliation, Hunt, new targets, and ambiguous or reused identities out.
2. Collect both positive attack properties (`52012`, `52014`) and the **gross, unclipped P2** from each, not terminal damage credit, shield debit, or HP lost. Hold the remaining effective damage context constant (including the active `75950` marker, recipient defenses, and any other relevant modifiers). An omitted crit flag cannot attest noncrit. Two expressly critical entries can still qualify if their effective crit multipliers are independently known to match.
3. Require the two properties to move by distinguishable ratios and use an independently controlled roll or justified bound on the other random-factor ratio. No ordinary engine spread is a substitute. Only compare if the two predicted proportional-ratio intervals are disjoint. A result that fits one interval is **local to that contrast** and does not establish a general damage formula or a live implementation.

The old approved accounting work (§223/§232) distinguishes direct P2 entries and gross from settlement credit. The synthetic test uses that distinction rather than repeating the totals: for two gross entries 200 and 260, credit capped by pre-impact HP 150 is 150 in both. The capped values erase the difference even when the gross comparison could distinguish the two hypotheses. Same-proportion input changes, uncertain crit, overlapping random bounds, and a mismatched star tier all fail the gate.

## Reproduce

```bash
node --test tests/gorilla-riot-outgoing-contrast.node.mjs
```

This uses authored inputs only; no battle file, result, or server is read. The diagnostic has no runtime hook. An independently verified exact consumer for the two named properties could replace the paired observation; display names and the source coefficients cannot.
