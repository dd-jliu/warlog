# Fixed-formula low-star batch B: Kimberly base Barrage Strike

Task `WL-LOWSTAR-BATCH-B-20261230`, 2026-12-30, on top of `3705756` (batch A).
This implements the 2026-12-29 fixed-description/formula ruling
(`PROJECT_RULES.md`, "低星技能实现策略") for one base low-star family in V4.1
only (`!isDemo && useBuffs`). It is a **bounded skill-table estimate, not
battle-report-confirmed**. No EW low-star family is expanded, and no paid,
auth, dependency or network behavior is touched.

Scope note: batch B was split across parallel workers. This branch implements
sub-task 1 only (`WL-KIMBERLY-BASE-TACTIC-LOW-STAR`). DVA base Vortex Missile
`501700`–`501704` and Scarlett Armored Shell `502620`–`502624` are handled in
separate worktrees and are **not** part of this commit.

## Scope

| Family | Projected variants | Module | Not touched |
| --- | --- | --- | --- |
| Kimberly base Barrage Strike (base tactic) | `500910`–`500914` (stars 0–4) | `src/sim41-kimberly-base-barrage-low-star.js` | fitted EW donor `500955`, EW `500950`–`500955` and its volley module, top `500915` (no fitted model), inert `500960` timer suppression, `500970` static marker scope, base normal `500900`–`500905` module |

5 projected variants.

## Fixed source values used

From `src/dict/heroskills.js` (hero `50009`, group `500910`):

| Row | star | rank band `nr` | level cap `ml` | declared `dr` | configured packets |
| --- | --- | --- | --- | --- | --- |
| `500910` | 0 | 1–5 | 1 | 1 | 8 |
| `500911` | 1 | 6–10 | 1 | 1.3 | 8 |
| `500912` | 2 | 11–15 | 5 | 1.3 | 12 |
| `500913` | 3 | 16–20 | 10 | 1.7 | 12 |
| `500914` | 4 | 21–25 | 20 | 1.7 | 16 |
| `500915` (top, not projected) | 5 | 26–30 | 30 | 2.2 | 16 |

Every row declares `at 1`, `iv = cd = 10000`, `rg 35`, `pr 2`, `dt 2`,
`oc "4"`, and no `na`, `dp` or `bf`. The configured packet counts and the
nominal 200 ms interval come from the pinned 1.0.328 target audit
(`docs/v41-gold-targets/tanks.md`, `500910` row: "8 for 500910/11, 12 for
500912/13, 16 for 500914/15, nominal interval 200 ms") and
`docs/FINDINGS-KIMBERLY-BASE-COVERAGE.md`.

## Exact projected model

- **Clock:** one dispatch at `10000 ms` and every `10000 ms` (base source
  `iv`/`cd`). The donor's fitted `9090 ms` clock and the EW `100 ms` entry
  spacing are never copied.
- **Packets:** each dispatch expands into `N = 8/8/12/12/16` packets through
  the existing runtime volley convention (`volley` on the compiled row), so
  every packet is paid the per-packet ratio and draws its own target.
- **Per-packet ratio:** `0.0887 * (declared dr / 2.2)`, where `0.0887` is the
  fitted EW five-star `500955` per-entry `damageOverAttack` median and `2.2` its
  declared `dr`. Exact ratios: `0.0403181818…` (`500910`),
  `0.0524136364…` (`500911`, `500912`), `0.0685409091…` (`500913`, `500914`).
  Star tiers replace, never add.
- **Targets:** each packet independently draws one opposing target **with
  replacement** from the donor-inherited weights
  `{1:24, 2:31, 3:21, 4:29, 5:25, gorilla:20}` (total 129). The compiled row
  keeps `rule: null` (donor target-rule accuracy `0.331` is below the `0.9`
  threshold), `enemyCount 1`, `buffs []`, `shield null`.
- **Not modeled:** arrival timing. The engine settles all `N` entries at the
  dispatch clock against the dispatch-time live roster, so the nominal offsets
  `0, 200, …, (N-1)*200 ms` are disclosed source metadata only; per-packet
  launch order, re-targeting after a kill and separate damage-roll authority
  are not simulated. No `dp`, buff, marker, child, `500970` static marker or
  `500960` timer is projected.

## Guards

`lowStarActorOK` (hero `50009`, Tank, positive actor level, matching HP, slot
1–5, non-Gorilla), weapon `0..9` only (EW10 replaces the base tactic with the
`500950` family; a positive, missing or non-integer weapon abstains),
`lowStarCarryRows`, `lowStarParentRow` (`starGroup 500910`, `five 500915`,
`parentSlot 2`, `replacedGroups [500950]`, `accept 500910..500914`), level cap
`skillLv <= ml`, rank window `nr <= star < nr + 5`, exact compact-row keys
including the absent `na/dp/bf` family, donor-fit drift closure
(`500955` first/interval `9090`, median `0.0887`, `n 5487`, exact
`enemySlots`, no buffs/shield), and abstention when any `500910`/`500950`
family row, the donor or the top row is already compiled (so a second call is
idempotent). V4, Fit, buffs-off and demo paths never project.

## Receipts and notes

Receipts carry `evidence: 'skill-table-estimate'`, `reportVerified: false`,
`sourceVersion: '1.0.328'`, `packetCount`, `perPacketRatio`,
`damageRatioFactor`, `donorRatio`, `donorSkillId`, `clockMs`, `repeatMs`,
`nominalPacketIntervalMs`, `nominalPacketOffsetsMs`,
`arrivalTimingSimulated: false`, the inherited `targetWeights`,
`targetGorillaWeight`, `targetWeightTotal`, `targetWeightsInheritedFrom` and
the source note. The trilingual (zh/en/de) notes disclose the packet count and
per-packet ratio, that all packets settle at the dispatch clock and arrival
timing is not simulated, that the target distribution including the Gorilla
share `20/129` and the non-front slots is inherited from the EW donor and was
not validated for the base rows, that no base native positive cohort exists,
the weapon `0–9` boundary and that the estimate is not report-confirmed.

## Wiring, output and progress copy

- `src/sim41.js`: the projection runs in the single V4.1 `!isDemo && useBuffs`
  path, next to the batch A projections; it abstains on an already compiled
  family row, so no fitted `skillOf` row is overwritten and nothing is
  scheduled twice.
- `src/sim41-basic-star-output.js`: the receipt predicate is added to the
  schedule-status additions and exported as
  `v41KimberlyBaseBarrageLowStarNotes`.
- `src/simulator-rule-notes.js`: the note builder is rendered.
- `src/simulator-progress.js`: the guarded low-star census copy is now
  **120 variants (58 normals, 62 tactics) across fourteen heroes**; the five
  Kimberly base Barrage Strike tactics are added. Kimberly was already one of
  the fourteen heroes through `sim41-kimberly-low-star.js`, so the hero count
  does not change. The coverage scope sentence keeps its audit-derived
  `115`/`65` numbers and was not re-derived.
  Superseded on 2026-12-30 by the integrated tree at `2ede768` (plus the
  `wl-batch-b-lowfix-20261230` lowfix commit), where the merged census is
  **130 variants (63 normals, 67 tactics) across fifteen heroes**. The
  120 / 58 / 62 / fourteen figures in this section are this branch's own
  snapshot and are kept as history.
  Superseded again on 2026-12-30 by the integrated tree at `4b8e05e`, where the
  guarded low-star census in `src/simulator-progress.js` (the authoritative
  surface) is **140 variants (68 normals, 72 tactics) across sixteen heroes**.
  The 130 / 63 / 67 / fifteen figures in the note above are themselves a branch
  snapshot and are kept as history.
- `scripts/gold17-runtime-audit.mjs`, its counts and the `docs/v41-alpha17`
  manifest are not changed. The frozen `docs/v41-alpha17/queue.md` and
  `skill-gaps.json` rows for this family are stale snapshots and were not
  regenerated.

## Residual unmodeled branches

No base native positive cohort exists: the four previously exposed ordinary PvP
samples contain no regular Kimberly actor, and the `500915` observation
(13 single-target positives on six opponents) is not a selector proof. The
exact base launch producer, arrival grid, per-projectile target order,
candidate mask at launch, replacement/radius rule, Gorilla eligibility and
front priority are not established; the EW `500950` stack and extra-target
behavior is not copied. The estimate is bounded to the numeric table values
above.

## Tests

- New: `tests/v41-kimberly-base-barrage-low-star.node.mjs` (sources, formula,
  clock, packet expansion, with-replacement draw, rank/level/weapon/carry/group
  negatives, V4 and buffs-off abstention, donor and dictionary drift,
  idempotency, receipt tampering, trilingual notes).
- Updated old-policy test: `tests/v41-kimberly-base-carries.node.mjs` — the
  `500910` stages 0/1/9 "never scheduled" assertion is superseded; the base
  normal `500900` negative control and the fitted EW positive controls are
  kept.
- Updated census tests: `tests/sim41-morrison-fiona-low-star-cross.node.mjs`
  (module list, counts, copy needles) and
  `tests/simulator-progress.node.mjs` (exact guarded-row wording).

Run: `node --test tests/v41-kimberly-base-barrage-low-star.node.mjs
tests/v41-kimberly-base-carries.node.mjs
tests/sim41-morrison-fiona-low-star-cross.node.mjs
tests/simulator-progress.node.mjs`.
