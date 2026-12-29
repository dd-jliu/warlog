# Sarah base Airspace Supremacy (502710-502714): low-star dual-branch table projection

Scope: Sarah (50027, Aircraft) base tactic family `502710`. Evidence: the pinned
dictionary rows in `src/dict/heroskills.js`, the fitted `502715` skill model in
`src/skillmodel.js`, the pinned 1.0.328 `lw_hero`, `lw_hero_skill`,
`lw_hero_skill_effect_pvp`, `lw_buff` and `lw_hero_unique_weapon` tables (all
five SHA-256 pinned and re-read by
`scripts/audit-v41-sarah-airspace-source.mjs`), and authored synthetic lineups
only. No raw report, winner or end-state was opened.

This projects the **enemy-branch damage and the ally buff only**. It is not the
skill's total damage, and nothing here claims to represent it.

## What is implemented

A V4.1-only table projection of a carried `502710`-`502714` row, compiled from
its declared star tier using the already-fitted five-star `502715` as donor.
Both source branches are projected:

- **Enemy branch** (source effect `50271x1`): ratio = fitted five-star
  `damageOverAttack` median 1.402 x (declared `dp0` base / five-star `dp0` base
  1.844). Declared `dp0` bases are 0.488 / 0.635 / 0.832 / 1.088 / 1.425 for
  502710-502714. The source enemy effect fires the same-star Phantom Shot
  bullet (`pvp_bullet` 50270x), so the factor is the declared `dp0` base; neither
  the tactic row `dr` nor the normal row `dr` is used.
- **Ally branch** (source effect `50271x0`): the star's own `lw_buff` row
  `50271x`, `para` `75151;base;0.001` with base 0.045 / 0.070 / 0.070 / 0.095 /
  0.095, lasting 10000 ms (`lw_buff.buff_time`). The base is the source value,
  not a value derived from the donor's fitted 0.15.
- Clock = declared source clock 10000 ms for the first cast and every repeat.
- Enemy target selection inherited from the donor: slots 82/86/87/82/88 and
  Gorilla 49, up to six distinct living targets, rule null.
- Marker recipient weights (94/90/83/88/7), count 5 and self weight 89 inherited
  from the fitted donor marker.

`502715`, its 10-second ally window (`src/sim41-sarah-ally-window.js`), the
submax amount estimate (`src/sim41-sarah-ally-amount.js`), the Aircraft-only
recipient scope (`src/sim41-sarah-scope.js`), V4 and Fit are unchanged. The
projection is gated on buffs being enabled, so buffs-off keeps the stock
forecast.

## Limits that must stay visible

- **Level-invariant.** The `dp0` per-level terms (0.009 / 0.012 / 0.015 / 0.020 /
  0.026) and the `para` per-level term 0.001 are declared but not applied. Both
  branches are fixed star-tier reference values, not validated per skill level.
  Star tiers replace, never add.
- **Linear `dp0` scaling is unproven.** No fitted data supports scaling the donor
  ratio linearly by the declared `dp0` base.
- **Clock.** The source declares `iv` = `cd` = 10000 ms; the donor's fitted
  9090 ms stays scoped to `502715`.
- **Recipients.** Lower-star target selection and marker recipients were not
  separately validated. The engine's Aircraft-only recipient exclusion is keyed
  to the exact five-star marker `502715` and does **not** cover these projected
  markers, so a projected marker can land on a non-Aircraft ally.
- **No weapon gate.** Pinned 1.0.328 has no Sarah unique-weapon row and no
  exclusive-weapon family (`unique_weapon_open` is empty and no weapon row names
  hero 50027). No EW low-star variant exists or is projected; the projection
  abstains if any Sarah row outside the four base groups appears in the pinned
  dictionary.
- **Skill level.** The carried level is bounded by the tier cap (`ml`) but does
  not scale either branch.
- All of this is a skill-table estimate, not report-confirmed.

## Reproduction

`node --test tests/v41-sarah-airspace-supremacy-low-star.node.mjs` covers the
declared rows, the native five-star path, real dispatch on the declared clock,
real enemy damage against the donor, the projected 10-second marker at the
declared `lw_buff.para` base, an in-engine ally damage rise that is monotone in
the declared base, buffs-off parity, the rank and level boundaries, the
competing-parent cases and receipt forgery.

`node scripts/audit-v41-sarah-airspace-source.mjs <LOCAL_LUA_DIR>` re-reads the
five pinned 1.0.328 tables and checks every declared constant against them. It
opens no report, fit, database or production resource.
