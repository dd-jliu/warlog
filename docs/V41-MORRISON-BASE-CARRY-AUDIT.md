# Morrison base families: exact carry status in V4 and V4.1 (audit)

Scope: the four Morrison (`50020`) base families `502000`, `502010`, `502020` and
`502030`, all 24 exact source rows. This note changes no engine behaviour and reads no
battle report. It records what the pinned source dictionary declares, what the measured
V4 table holds, what the V4.1 lower-star projection admits, and what the stock loadout
compiler schedules.

Evidence class: source tables (`src/dict/heroskills.js`, generated from the pinned 1.0.328
tables), engine state (`src/dict/skillmodel.js`, `src/dict/castinterval.js`, `src/sim4.js`,
`src/sim41-basic-star-rules.js`, `src/sim41.js`) and offline synthetic probes. No live
report, no sealed sample, no Fit run.

Exact version: `agent/minimax` at `39191d12bb8c3430bea84797f3d2895dcaf1f49c`, Node v24.24.0.

Reproducible check: `node scripts/probe-v41-morrison-base-carries.mjs`. The probe is
read-only, uses one synthetic hero per row and prints a single JSON object with `rows`
and `guards`.

## 1. Status per family

| Family | Exact ids | Source declares | Measured V4 row | V4.1 lower-star projection | Stock V4 schedules |
| --- | --- | --- | --- | --- | --- |
| Full-Auto Machine Gun `502000` | `502000`–`502005` | normal attack, `iv`=`cd`=1000 ms, damage ratio 1 / 1.3 / 1.7 / 2.2 / 2.85 / 3.7 | only `502005`, first cast 1000 ms, interval 1000 ms | `502000`–`502004` admitted from donor `502005` | only `502005` |
| Armor-Piercing Shot `502010` | `502010`–`502015` | tactic, `iv`=`cd`=10000 ms | only `502015`, first cast 9090 ms, interval 9090 ms | none | only `502015` |
| Full Firepower `502020` | `502020`–`502025` | passive, `iv`=90000 ms, `tt`=3, `at`=3 | none | none | none |
| Super Sensing `502030` | `502030`–`502035` | passive, `iv`=90000 ms, `tt`=2, `at`=3 | none | none | none |

In the probe fixture, a synthetic Morrison carrying one of the 22 ids without a measured
row is not scheduled at all by the stock compiler: `skillOf` returns null and
`sourceIdOf` finds no donor, because the drone-skill table has no entry for these hero
skills.

### Lower-star admission for the normal attack

`applyV41BasicStar` (`src/sim41.js:139`) admits `502000`–`502004` in the V4.1 path and
records the addition as `kind: 'basic-star-addition'`, `evidence: 'skill-table-estimate'`,
`reportVerified: false`, `sourceVersion: '1.0.328'`. The ratio is the donor's modeled
ratio times `rankFactor`, where `rankFactor` is the source damage ratio divided by the
five-star ratio 3.7: 0.2703, 0.3514, 0.4595, 0.5946 and 0.7703. First cast and repeat are
both 1000 ms, the selector is `["3", null, 0]`, the variant is native with no weapon
levels, and the admitted skill-level cap is the source `ml` (1, 1, 5, 10, 20).

### Guard outcomes measured by the probe

| Fixture | Result |
| --- | --- |
| `502002` at skill level 1, no weapon | applied, donor `502005`, rankFactor 0.4595 |
| `502002` at skill level 6, no weapon | `unverified-basic-star-skill-level-or-slot` |
| `502002` at skill level 1, `weapon: 1` | `unverified-basic-star-weapon-group` |
| `502002` at skill level 1, `weapon: 0` | applied, donor `502005`, rankFactor 0.4595 |
| `502002` alongside the measured tactic `502015` | applied, donor `502005`, rankFactor 0.4595 |
| `502012` (tactic low rank) | `missing-or-competing-basic-star-carry` |
| `502025` (Full Firepower) | `missing-or-competing-basic-star-carry` |
| `502035` (Super Sensing) | `missing-or-competing-basic-star-carry` |
| `502002` plus `502003` in one hero | `missing-or-competing-basic-star-carry` |

### Observations that need a source cross-check

- `502015` has a measured first cast of 9090 ms while the source row declares
  `iv`=`cd`=10000 ms. This note records the existing measured table and makes no new
  timing claim.
- The compact source dictionary repeats tactic damage ratios across stars
  (1, 1.3, 1.3, 1.7, 1.7, 2.2). Any rank-ratio use must be cross-checked against the
  pinned 1.0.328 table first; the tactic low ranks are not admitted anywhere today.

## 2. What this note does not establish

- No claim about the game's actual low-rank first release, target or settlement. The
  lower-star admission is a table estimate, not report-verified behaviour.
- No claim that the tactic low ranks may borrow the `502015` approximation; they
  currently abstain, which matches the recorded backlog instruction.
- No claim that either passive is or is not already included in opening attributes.
- No exclusive-weapon family (`502040`–`502091`) is covered; WL-208 keeps them
  season-deferred on this server.
- Nothing here authorizes a default V4 change, a Fit change, a deployment or a release.

## 3. Open evidence gates

- `502000`: verify low-rank first release, target and settlement on authorized controls,
  and keep the projection out of weapon families.
- `502010`: per rank, check same-instance carry, clock and distinct packets; do not
  borrow the `502015` approximation.
- `502020` and `502030`: toggle the exact skill in one configuration and inspect each
  hero's opening fields; do not treat 90000 ms as a passive cadence.
