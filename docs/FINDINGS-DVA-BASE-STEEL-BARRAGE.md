# DVA base Steel Barrage (501710-501714): low-star table projection

Scope: DVA (50017, Aircraft) base tactic family `501710`. Evidence: the pinned
dictionary rows in `src/dict/heroskills.js`, the fitted `501715` skill model in
`src/skillmodel.js`, the pinned Gold17 census
(`docs/v41-alpha17/legal-carry-census.json`, `docs/GOLD17-EW-CARRY-CENSUS.md`)
and authored synthetic lineups only. The pinned 1.0.328 tables archive was not
re-read for this change; no raw report, winner or end-state was opened.

## What is implemented

A V4.1-only table projection of a carried `501710`-`501714` row, compiled from
its declared star tier using the already-fitted five-star `501715` as donor:

- ratio = fitted five-star `damageOverAttack` median 1.7707 x (declared dr /
  donor dr 3.7); declared dr 1 / 1.3 / 1.7 / 2.2 / 2.85 for 501710-501714;
- clock = declared source clock 10000 ms for the first cast and every repeat;
- target selection inherited from the donor: all five regular slots and Gorilla
  at weight 1, up to six distinct living targets, rule null;
- no buff, marker or child is projected (the base rows declare no `bf`/`bc`/`dp`,
  so no `501742` marker is written), and the catalog-only `501799` triggered
  attack is not projected.

`501715`, the `501760`-`501765` exclusive-weapon family, V4 and Fit are
unchanged. The `501765` Steel Barrage II common-window rule
(`src/sim41-dva-steel-barrage.js`) is untouched.

## Limits that must stay visible

- **Single-sample donor.** The fitted `501715` model rests on one cast by one
  caster: 1 damaging cast, 6 hits, 5 of them critical, one `damageOverAttack`
  observation (p25 = median = p75 = 1.7707), `intervalMs` null, `burst` 1. Every
  projected tier inherits that single-sample ratio. The projection fails closed
  if that fitted row changes.
- **Linear dr scaling is unproven.** No fitted data supports scaling the ratio
  linearly by the declared dr.
- **Clock.** The source table declares `iv` = `cd` = 10000 ms. The donor's fitted
  9090 ms first cast and its absent repeat stay scoped to `501715`, which
  compiles exactly one resolution; the projected tiers repeat on the declared
  10000 ms clock. That recurrence is a source-table reading, not report evidence.
- **Recipients.** The pinned dictionary declares no per-tier candidate count, so
  none was invented; lower-star target selection was not separately validated.
  A candidate weight is not a proven hit count.
- **Weapon boundary.** The pinned census stage milestones keep `501710` at
  weapon stage 1 and replace it with the `501760` family at stage 10, so a
  carried `501710`-`501714` row requires weapon 0-9 and abstains at EW10+.
- **Skill level.** The carried level is bounded by the tier cap (`ml`) but does
  not scale the ratio: a fixed star-tier reference value, not validated per
  skill level.
- All of this is a skill-table estimate, not report-confirmed.

## Not implemented

The base normal `501700`-`501705` still compiles nothing (see
[FINDINGS-DVA-BASE-VORTEX-MISSILE.md](FINDINGS-DVA-BASE-VORTEX-MISSILE.md)),
and the `501760`-`501764` exclusive-weapon lower tiers stay inactive below five
stars.

## Reproduction

`node --test tests/v41-dva-base-steel-barrage-low-star.node.mjs` covers the
declared rows, the native five-star path, real dispatch on the declared clock,
real damage against the donor, real target counts, the weapon and rank
boundaries, the competing-parent cases and receipt forgery.
