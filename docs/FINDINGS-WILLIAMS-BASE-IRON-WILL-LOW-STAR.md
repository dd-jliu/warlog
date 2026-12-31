# Williams base Iron Will, three- and four-star (500713, 500714): low-star table projection

Scope: Williams (50007, Tank) base tactic family `500710`, tiers `500713` (3★)
and `500714` (4★) only. Evidence: the pinned dictionary rows in
`src/dict/heroskills.js`, the fitted `500715` skill model in
`src/skillmodel.js`, the pinned 1.0.328 `lw_hero`, `lw_hero_skill`,
`lw_hero_skill_effect_pvp`, `lw_buff` and `lw_hero_unique_weapon` tables (all
five SHA-256 pinned and re-read by
`scripts/audit-v41-williams-iron-will-source.mjs`), and authored synthetic
lineups only. No raw report, winner or end-state was opened.

The zero-, one- and two-star estimates
(`src/sim41-williams-low-iron-will.js`, `src/sim41-williams-base-iron-will.js`),
the fitted five-star `500715`, the exclusive-weapon families `500740`, `500750`,
`500760`, `500770`, `500780`, `500790`, `500799`, V4 and Fit are unchanged. No
exclusive-weapon low-star row is projected.

## What is implemented

A V4.1-only table projection of a carried `500713` / `500714` row:

- **Buff-only family.** The source effect `50071x0` is a single ally marker
  write (`pvp_actionType` 2, `target_type` {1: 4}, one activation, no
  projectile). The projected row has `ratio` 0, `enemyCount` 0 and no `dr`
  scaling; `damage_ratio` is 1 on every row of the family.
- **Amount** = the star's own `lw_buff.para` intercept plus 0.005 per carried
  skill level: `0.25 + 0.005 × Lv` for `500713` (Lv 1–10 → 0.255–0.300) and
  `0.35 + 0.005 × Lv` for `500714` (Lv 1–20 → 0.355–0.450). This is the
  convention of the existing two-star rule (`2500 + 50 × lv` basis points) and
  of FINDINGS §22.5 (base + growth × level). The donor's fitted 0.50 is not
  used.
- **Duration** = `lw_buff.buff_time` 8000 ms for both tiers. The donor's fitted
  10000 ms is not inherited.
- **Clock** = the declared source clock, 10000 ms for the first cast and every
  repeat. The donor's fitted 9090 ms first cast stays scoped to `500715`.
- **Marker id** = the carried skill id (`500713` / `500714`), effect `75251`.
- **Recipients**: the source declares `pos_condition` 0 (no position
  restriction) for these tiers, unlike the two-front code of `500710`–`500712`.
  The marker therefore inherits the fitted five-star `500715` template: five
  ally slots at weights 3/1/4/4/4, `count` 5, self weight 4.
- **Weapon boundary**: the pinned unique-weapon rows keep `500710` in the skill
  list at weapon levels 1–9, replace `500710` with `500750` at level 10 and
  `500750` with `500770` at level 30, so a carried `500713` / `500714` row
  requires weapon 0–9 and abstains at EW10+.
- **Guards**: exact Williams 50007 Tank actor with a positive level, known
  distinct carries, exactly one `500710`-group parent in carry slot 2 that is
  neither the five-star nor a replaced family, rank 16–20 / 21–25, carried level
  within the tier cap, and no already compiled `500710` / `500750` / `500770`
  group row on the unit. The projection runs only in v4.1 with buffs enabled, so
  buffs-off keeps the stock forecast.

## Limits that must stay visible

- **Recipient scope is adopted from the donor.** The five-slot, self-inclusive
  recipient template comes from the fitted five-star `500715` marker; the
  lower-star recipient scope was not independently validated. The queue lists
  this as the open validation item for the family.
- **Amount is level-scaled, not a fixed tier reference.** A projection that
  assumed a level-invariant value would contradict the existing 0★/1★/2★
  receipts.
- **Duration and clock are source readings**, not report evidence.
- **No damage, shield, child, trigger or second marker** is projected; `+30%`
  defense is not a flat 30% damage cut, because the shared 75251 consumer
  applies its existing damage-taken transform.
- All of this is a skill-table estimate, not report-confirmed.

## Reproduction

`node --test tests/v41-williams-base-iron-will-low-star.node.mjs` covers the
declared rows, the native five-star path, real dispatch on the declared clock
without damage, the compiled 8-second marker at every carried level, an
in-engine damage-taken reduction that is monotone in the amount and expires at
8 seconds, buffs-off and V4 parity, the rank / level / weapon boundaries, the
competing-parent and already-scheduled cases, receipt forgery and the trilingual
disclosure.

`node scripts/audit-v41-williams-iron-will-source.mjs <LOCAL_LUA_DIR>` re-reads
the five pinned 1.0.328 tables and checks every declared constant, including the
EW10 / EW30 replacement stages. It opens no report, fit, database or production
resource.
