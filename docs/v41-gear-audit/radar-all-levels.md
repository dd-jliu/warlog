# Radar at every configured level: source values versus wearer totals

This supplements the [Radar identity and threshold audit](radar.md) with the exact numeric progression at Last War 1.0.328 and Warlog `eb9d2ed`. It tests gear interpretation; it does not change the simulator. The [existing identity matrix](radar.json) ties 21 exact Radar IDs to their roles, rarity, and source reference rows. The [numeric projection](radar-level-values.json) independently verifies those references and stores the equal value curves once, without the extracted Lua or local paths.

## What changes in the source tables

There are **606 level references** from Radar items (267 distinct attribute rows) and **225 promotion references** (25 distinct attribute rows). Source array position and named milestone keys are separate axes. For example, `basic_attributes[41]` is a literal array index, while 40 is a key in `addition_attributes`. The source establishes those two structural facts, not which index the battle report's `equipLv` uses. Promotions likewise have separate base and milestone rows. Missing rows, and sparse milestones without base rows, are not applied zeroes or per-item live eligibility.

| Quality group | Exact source base quantities from first to last index | Authored named milestones |
| --- | --- | --- |
| 2, three items, one row each | Raw ATK 50008 = 19.29 | None; no matching level-up schedule |
| 3, three items, 16 rows each | Raw ATK 50008: 41.66 → 72.90 | None; cap 15 |
| 4, six items, 31 rows each | HP 50005: 4,043.68 → 10,109.18; raw DEF 50010: 25.68 → 64.19; monster-only 76053: .025 → .0625 | Level 10/20/30 each adds a distinct .02 source row of 76053; only the 311400/321400/331400 variants list a separate promotion-10 row, with no promotion-base ladder |
| 5, six items, 41 level and 25 promotion-base rows each | HP: 18,813.12 → 56,439.34; raw DEF: 119.45 → 358.35; HP/DEF boosts 75050/75250 each .025 → .075 | Level 10/30: raw DEF +100; 20/40: energy resistance 76059 +.10 |
| 6, three items, same number of rows | Numerically the **same base level and promotion-base curves** as quality 5, despite different item identities | Level 10/20/30/40: energy resistance 76059 +.10 |

For both quality 5 and 6, the authored promotion-base rows 1–25 range from HP 4,063.40 to 169,307.94, raw DEF 25.80 to 1,074.98, and HP/DEF boosts each .0025 to .075. These are row values, not quantities to add across each preceding promotion code. The separate milestones are P5/P15 raw DEF +300, P10/P20 energy resistance +.20, P25 incoming **critical damage** reduction `50154 +.30`. No Radar row gives `76058` physical resistance or `50153` incoming crit chance. Red's four level and two promotion energy entries separately sum to .40 as a table check; their coexistence or combination into a wearer's final resistance is unverified. Only the exact IDs 410400/420400/430400 reference the conversion tuple `[25,510400]`; a like-named quality-5 variant is not another conversion.

For reference, the independent slot-4 level-cost rows have sums of **1,800 / 32,500 / 195,000 / 195,000** stone quantities at quality 3/4/5/6 and **45,000 / 1,218,750 / 29,250,000 / 29,250,000** of raw resource code 2. These sum the authored step rows, not purchase recommendations, event-discount quotes, or promotion costs. Generic promotion cost inputs do not grant eligibility to any Radar or imply an awakening field.

## What can safely be modeled today

- **Saved final inputs stay with the bearer.** Equipment tuples carry only `equipId/equipLv/promote`. Unit effects and starting HP come through separate wire fields. Actual save/restore and gear/position-swap controls preserve each bearer's supplied HP, ATK `50015`, DEF `50017`, resistances and crit fields. The source ATK/DEF fields `50008/50010`, percentages and resistance milestones are not separate additions to those final values. An absent aggregate remains unresolved, even if a model reader numerically defaults to zero.
- **Type and crit are separate.** In both actual simulator paths, at fixed DEF, gear metadata, power and other context, an explicit wearer `76059=.40` gives an Energy gross ratio of `.6^.059034682 = .97029374` and a Physical ratio of 1 in an unclamped fixture. `50154=.30` leaves the fixed-roll crit boundary unchanged and multiplies successful critical gross in **both** Physical and Energy by `1−.2749×.30 = .91753`; noncritical gross is unchanged by 50154. A Radar can therefore affect Physical crit damage without providing Physical resistance. Purple `76053` is monsters-only and is not read by this model. These are native reader sensitivities, not game damage estimates.
- **Metadata itself is a separate fitted input.** At the same wearer fields and same item, synthetic `equipLv 9→10` changes Physical and Energy gross by `exp(−.00521133)≈.994802` from the generic fit term alone. This is not a physical-resistance source or a reconstructed gear stat. The existing top-tier covariate counts prefix 51, not all quality-6 aliases; do not silently change it or double-count it.

**Hold final recomposition.** For a change, require authoritative final fields for the changed loadout on the *same original wearer*, or independently validated old/new item decomposition with the exact item, wire-level mapping and distinction between base, milestone and promotion state. Hold the other gear, troop state, progress effects and power context fixed, and check explicit omission vs zero. One narrow verification should vary the relevant aggregate on either side of the known boundary and include Physical noncrit, Energy noncrit, Physical crit and Energy crit controls. Until then an item-only source lookup may return the separate terms, never a derived wearer total.

    node scripts/inspect-v41-radar-level-state.mjs 510400 41 40 25
    node --test tests/v41-radar-all-levels.node.mjs tests/v41-radar-gear-audit.node.mjs

The CLI arguments after the item ID are **literal base array index, separate source level-milestone key, and source promotion code**, not a battle record tuple. The command displays separate source rows and always returns a null wearer aggregate. No raw or sealed report was read; no Fit, release or change to production code.
