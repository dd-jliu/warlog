# Fixed-formula low-star base normal: DVA Vortex Missile

Task `WL-BATCH-B-DVA-20261230`, 2026-12-30. This implements the 2026-12-29
fixed-description/formula ruling for the DVA base normal family in V4.1 only.
It is a **skill-table estimate, not battle-report-confirmed**
(`evidence: 'skill-table-estimate'`, `reportVerified: false`).

## Scope

| Family | Projected variants | Donor (unchanged) | Not touched |
| --- | --- | --- | --- |
| DVA `501700` Vortex Missile | `501700`–`501704` (stars 0–4) | fitted EW `501755` | base top `501705`, EW `501750`–`501755`, DVA first-normal rule, Steel Barrage `501710`–`501715` |

Five variants. Weapon 0 only: EW1 replaces base `501700` with the `501750`
family, so a positive or unknown weapon value abstains. No EW low-star variant
is scheduled.

## Source rows (pinned 1.0.328 compact dictionary, `src/dict/heroskills.js`)

All six rows declare `g 501700`, `at 1`, `na 1`, `iv 1350`, `cd 1350`, `rg 40`,
`pr 1`, `dt 2`, `oc "4"` and no `dp` / `bf` / `pp` or any other selector or
child field. The projection refuses to run if any of these drifts.

| Skill star | Row | `nr` (rank window) | `ml` | `dr` |
| --- | --- | --- | --- | --- |
| 0 | `501700` | 1–5 | 1 | 1 |
| 1 | `501701` | 6–10 | 1 | 1.3 |
| 2 | `501702` | 11–15 | 5 | 1.7 |
| 3 | `501703` | 16–20 | 10 | 2.2 |
| 4 | `501704` | 21–25 | 20 | 2.85 |
| 5 (not projected) | `501705` | 26–30 | 30 | 3.7 |

## Formula

`damageRatio = 0.7524 * (declared dr / 3.7)` on the declared 1350 ms source
clock for the first cast and every repeat. Star tiers replace, never add.

`0.7524` is the fitted `damageOverAttack.median` of the EW five-star donor
`501755` (`src/skillmodel.js`, `n = 611`) at its reference level. It is **not**
the ratio `loadoutOf` compiles for the donor at a carried level
(`0.6715610385233346` at Lv30): `src/dict/skilllevels.js` moves `501755` away
from its reference level (entry `[40, 0.3951, 1, 40]`), while rows
`501700`–`501705` carry no level entry, so the projected ratio is
level-invariant by source. Both facts are guarded; a changed level entry fails
closed.

## Disclosed assumptions and uncovered semantics

- Clock: the EW donor clock (first 1650, repeat 675) differs from the base
  source clock (1350/1350). The source clock is authoritative here.
- Target selection inherits the donor regular-slot single-target draw
  `{1:825, 2:713, 3:14, 4:52, 5:40}` (no Gorilla key). That distribution comes
  from the EW donor and was not validated for the base rows.
- The donor target-rule accuracy 0.597 is below the 0.9 threshold, so `rule`
  stays null. No base native positive cohort exists.
- No child skill, buff, shield or marker is projected.

## Guards

Hero `50017` Air; `weapon === 0` only; exact source row, rank band and skill
level cap; carry rows and parent slot 1 (`lowStarParentRow` with
`replacedGroups: [501750]`); abstains when the family, the replacement family,
the five-star row or the donor is already compiled; idempotent; V4.1 only under
`!isDemo && useBuffs`; donor fit and level-table drift closure.

## Independent review fix (2026-12-30)

The first implementation emitted `donorRatio` from the compiled donor template
(`donor.ratio`, 0.6716 at Lv30) while scaling `damageRatio` from the measured
median 0.7524. The receipt therefore failed its own validator
(`isDvaBaseNormalLowStarReceipt` requires `donorRatio === 0.7524` and
`damageRatio === donorRatio * damageRatioFactor`), so no receipt ever reached
the receipt filter, the notes or the progress census. The receipt now records
the measured median it scales from; the level-table facts above were added to
the guards and to the disclosures.

## Tests

`tests/v41-dva-base-vortex-missile.node.mjs` (15 tests): per-rank V4
abstention and V4.1 projection with real trace events and receipts, weapon
boundary, donor clock in both engines, source rows, donor fit, factor table,
receipt tampering, trilingual notes, idempotency and four fail-closed mutation
checks.
