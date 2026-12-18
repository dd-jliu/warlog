# Schuyler Blast Frenzy: star counts and rear-row targeting

**Keep the V4/V4.1 target selection unchanged for now.** For regular Schuyler `50018`, the shared Blast Frenzy description begins with one preferred rear-row target. This does not conflict with three targets at five stars: the two-star and four-star enhancement entries each add one target. What remains unverified is how strongly the game prioritizes the rear row, whether and when it includes Gorilla, and how it fills a shortage.

## Exact source and runtime scope

The pinned 1.0.328 English and Chinese locale entries agree: base description key `1501810` describes one preferred rear unit, and key `1501811` adds a target at both star milestones. The exact PvP rows use position code 10 and one configured cast. [Source anchors and hashes](V41-SCHUYLER-BLAST-FRENZY-TARGET-SOURCE.json) are separate from the following runtime and archive observations.

| Stars | Base carry / exact PvP effect | Source target count | Current base V4/V4.1 scheduling |
|---:|---|---:|---|
| 0 | 501810 / 5018100 | 1 | Not scheduled |
| 1 | 501811 / 5018110 | 1 | Not scheduled |
| 2 | 501812 / 5018120 | 2 | Not scheduled |
| 3 | 501813 / 5018130 | 2 | Not scheduled |
| 4 | 501814 / 5018140 | 3 | Not scheduled |
| 5 | 501815 / 5018150 | 3 | Immediate weighted direct hit, first 9090 ms, repeat 10000 ms |

The three-target named EW10+ Plasma Blast `501855/5018550` is a separate control, not a basis for live status effects or a targeting fallback. This check also does not use or change EMP, stun, or the basic attack.

The legacy generated `501815` summary (at `9eb6a75`) has six declarations, all with three opposing addresses, across four caster records. Its declaration slots are 2/3/4/5/Gorilla with counts 1/6/6/4/1. Five casts have some damage and the legacy export counts 15 hit entries. The old generator groups by bare action ID, counts addresses from the declaration, and counts damage on later rows separately. It cannot certify exact mode, typed eligibility, or a uniquely linked positive P2 per address. Neither a recorded front address nor a Gorilla occurrence shows whether every rear unit was available at selection.

## Synthetic reachability, not game probabilities

Both released engines have the same direct cast in the fixed fixture. The default pool weights slots 2/3/4/5 and Gorilla by 1/6/6/4/1, respectively; slot 1 has zero weight. For 256 predeclared seeds, the first modeled cast has:

| Initial opposing roster | Modeled selections |
|---|---|
| Five living regular heroes; no Gorilla | 192 all-rear subsets, 64 with front slot 2 included |
| Five living regular heroes and Gorilla | 135 all-rear subsets, 52 with front slot 2 included, 75 with Gorilla included. Categories can overlap. |
| Two living rear heroes plus both front heroes, no Gorilla | The tested seeds use slots 2/3/4 |
| Both fronts live and no rear, no Gorilla | The tested seeds use only slot 2 |
| Only front slot 1 lives | The event has no hit in the tested seeds |

For the first two fixtures the full V4 and V4.1 results match with the same seed. These are software counterexamples to a hard rear-only filter or a universal front fallback in the current model. They do not measure the game's rate, prove the game has that defect, or justify copying the slot weights into lower stars.

**Smallest discriminating evidence:** One ordinary v8 exact five-star release with the three original rear units independently certified alive and targetable at declaration, plus an otherwise matched case with one rear unit explicitly unavailable. Preserve the ordered original addresses and separately link the strict positive P2, with no reused slots or unknown competing target restriction. A front/Gorilla declaration in the first case would reject a strict rear-first rule under those conditions. The second case can distinguish a documented front fallback, a Gorilla fallback, and a short group size. Do not treat a missing P2 as a miss, or fill a new target from a later event.

```bash
node --test tests/v41-schuyler-blast-frenzy-targets.node.mjs
```

All test inputs are synthetic or existing shipped metadata. No report, Fit, runtime change, or release.
