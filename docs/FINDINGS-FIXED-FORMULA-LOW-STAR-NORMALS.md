# Fixed-formula low-star base normals: Fiona Double Trajectory and Williams Stun Bomb

Task `WL-FIXED-FORMULA-NORMALS`, 2026-12-29. This implements the 2026-12-29
fixed-description/formula policy for two base normal-attack families in V4.1
only. It is a **skill-table / fixed-description estimate, not
battle-report-confirmed**.

## Scope

| Family | Projected variants | Donor (unchanged) | Not touched |
| --- | --- | --- | --- |
| Fiona `501400` Double Trajectory | `501400`–`501403` (stars 0–3) | fitted `501405` | fitted `501404`, `501405`, EW `501440`–`501445`, Atomic Blast `501410`–`501415` and its cadence rule |
| Williams `500700` Stun Bomb | `500700`–`500704` (stars 0–4) | fitted `500705` | fitted `500705`, EW `500740`–`500744` (`sim41-williams-low-star.js`), all Iron Will families |

Nine variants in total. No EW behavior is changed.

## Source rows (pinned 1.0.328 compact dictionary)

Both families declare the same fixed values: `at 1`, `na 1`, `iv 1350`,
`cd 1350`, `rg 40`, `pr 1`, `dt 1`, `oc "1"`, and no `dp` / `bf` / `pp` (or any
other selector or child field). The projection refuses to run if any of these
fields drifts, or if an extra field appears.

| Skill star | `nr` (rank window) | `ml` | `dr` |
| --- | --- | --- | --- |
| 0 | 1–5 | 1 | 1 |
| 1 | 6–10 | 1 | 1.3 |
| 2 | 11–15 | 5 | 1.7 |
| 3 | 16–20 | 10 | 2.2 |
| 4 | 21–25 | 20 | 2.85 |
| 5 (donor) | 26–30 | 30 | 3.7 |

The fixed description agrees with the ladder: Fiona's four-star extra damage is
185% (total 285% = 2.85x) and her five-star extra is 270% (total 370% = 3.7x),
with lower stars at 100/130/170/220%. Williams Stun Bomb uses the same fixed
`dr` ladder. Only Fiona's zero- to three-star rows are projected here; the
four-star `501404` keeps its own fitted model.

## Formula

```
ratio   = donor.ratio * (entry.dr / donor.dr)     // donor.dr = 3.7
at      = every = 1350                            // declared source clock
```

- Fiona donor `501405`: fitted ratio `0.6785`, first/repeat 1350 ms.
- Williams donor `500705`: fitted ratio `0.8914`, first/repeat 1350 ms.
- Star tiers replace, never add. No level scaling is invented beyond the
  existing model/loadout convention: the ratio is a fixed star-tier reference
  value, not validated per skill level.
- The projected row copies the donor template exactly (selector, `rule`, slot
  weights, `gorilla`, `enemyCount`, buff state, `shield: null`, `buffs: []`)
  and changes only the skill id, the timing and the ratio. Copies are made; the
  donor object is never mutated.

## Guards

- Exact hero (Fiona `50014`, Williams `50007`), regular actor, positive level,
  lineup slot 1–5, `army` matching, not Gorilla.
- Base weapon only: `weapon` must be exactly `0`. A positive or unknown weapon
  value abstains.
- Rank window must match the carried skill's star tier; `skillLv <= ml`.
- Carry validation through `sim41-low-star-guards.js`: known ids, distinct
  slots 1–8, exactly one parent of the group, parent in slot 1, no carried
  replacement group (`501440` / `500740`), no carried donor.
- Abstains if `skillOf(skillId)` already exists for a projected id, if the
  donor fit or the donor template drifted, or if a same-group / replacement
  skill is already compiled on the unit (including `501404`/`501405`,
  `500705`, `500740`–`500744`, an earlier projection, or a second call).
- Runs only in V4.1 under `!isDemo && useBuffs`; V4 and buffs-off keep the
  stock forecast.
- Receipt math is exact (`exactFactor` / `exactRatio`); a tampered receipt is
  not listed in the notes.

## Residual unmodeled semantics (not verified)

- Fiona `501400`–`501403` share the fitted `501405` selector: limited slot
  weights, no observed Gorilla weight, and the fitted target rule scored 0.734
  (below the 0.9 threshold), so `rule` stays null and the learned pool is used.
  That lower-star target selection is adopted from the donor and was not
  independently validated.
- The `501401 -> death_rattle 25621` projectile link is **not** additionally
  modeled.
- Williams `500700`–`500704` share the fitted `500705` slot-1-only template;
  there is no fallback when slot 1 is unavailable, and the source wording does
  not identify additional small-area impact targets.
- The child projectile `25612` (damage 100, collision limit -1, count 1)
  referenced by the `500701` projectile is **not** additionally modeled.
- Both families are primary direct-hit projections only. None of these
  projective semantics is claimed as verified.

## Wiring

- `src/sim41-fiona-base-double-trajectory-low-star.js`
- `src/sim41-williams-stun-bomb-low-star.js`
- `src/sim41.js` (V4.1, `!isDemo && useBuffs`)
- `src/sim41-basic-star-output.js`, `src/simulator-rule-notes.js` (zh/en/de
  notes and schedule status)
- `src/simulator-progress.js`: 110 variants (53 normals / 57 tactics) across
  14 heroes
  Superseded on 2026-12-30 by the integrated tree at `4b8e05e`, where the
  guarded low-star census in `src/simulator-progress.js` (the authoritative
  surface) is **140 variants (68 normals, 72 tactics) across sixteen heroes**.
  The 110 / 53 / 57 / 14 figures in this section are this branch's own snapshot
  and are kept as history.
- `tests/v41-fixed-formula-normals-low-star.node.mjs`; counts and needles in
  `tests/sim41-morrison-fiona-low-star-cross.node.mjs` and
  `tests/simulator-progress.node.mjs`

`scripts/gold17-runtime-audit.mjs` and its generic runtime counts are
unchanged.
