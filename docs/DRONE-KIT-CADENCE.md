# Drone kit cadence (`droneKitBurst`) — WL-KIT-CADENCE

**Status:** default-off switch, behaviour pinned. Off is byte-for-byte the pre-switch engine; the
ON arm moves the kit channel and nothing else. Nothing published moves while the default stays off.

## What the report says

The drone's own kit family (`7001xx`, in practice `700105`) repeats on a 9000 ms cycle. Inside each
cycle the log shows **three** damage actions, not one.

Measured over the 147-report `fit-audit/decoded` corpus (`/tmp/wl-cadence/measure-cadence.mjs`):

| quantity | value | caliber |
| --- | --- | --- |
| sides with a drone | 292 | 【报文】 |
| first kit damage action | `7000 ms` on 288 of 292 sides | 【报文】 |
| complete cycles sampled | 734 | 【报文】 |
| actions per complete cycle | 3, in **734 of 734** | 【报文】 |
| offsets within the cycle | `[0, +2000, +2000]` from `cycleStart`, in **734 of 734** | 【报文】 |
| deviating shapes | none | 【报文】 |
| kit channel total | 1,539,076,030 | 【报文】 |

A cycle is counted as complete only when the report runs past `cycleStart + 9000`, so a truncated
last cycle cannot bias the histogram. Because the shape is unanimous, the median shape and the only
shape are the same thing; there is no deviation to disclose.

Caliber guard, so two facts are not read as a contradiction: "one damage-type cast per side inside
20 s" counts **engine-registered loadout entries**, while the numbers above count **the report's own
damage actions**. A damage action is an `actions[]` row for a `7001xx` skill that carries `targets`;
the same timestamp also carries a bare declaration row without targets, and those are not counted.

## What the engine does

`src/sim4.js:221` `loadoutOf` compiles the drone's kit row to `every: 9000, at: 9000` — and 9000 is
`cycleStart + 2000`, i.e. the **middle** of the report's triple. So anchored to the event the engine
already keeps, the measured shape is `[-2000, 0, 0]`: one action 2000 ms earlier, two on the tick.
`src/sim4.js` lays that shape over the row when the switch is on, which is why no scheduling code
changed and no `at`/`every` rule moved.

`burst` in `src/dict/skillmodel.js` is **not** an engine input: nothing in `src/sim4.js` reads it, so
the entry's `burst: 1` was inert metadata. This switch does not start reading it either; the shape
lives in `src/drone-kit-burst.js` so the corpus citation travels with the value.

## The switch

`DRONE_KIT_BURST_DEFAULT` in `src/drone-kit-burst.js` is the single owner of the answer when a caller
states no preference, read through `?? ` so an explicit `false` still means no. It is independent of
`droneFinalAttack`: neither implies the other, and each has its own default and its own read site.

Unlike the item 56 pattern it does **not** derive anything from an environment variable; a script that
wants the ON arm passes `{ droneKitBurst: true }`.

## Not settled by this change

- **The per-event coefficient.** The engine books one cast as `enemyCount` (5) hit rows at
  `ratio` 0.8771, so 4.3855 x attack per event. The corpus' per-action kit damage is 4.4626 x attack
  (median over sides, `kitDamageMap[7001xx] / actions / 50082`) — 1.8 % apart. Two other candidate
  statistics disagree with both, because the decoded action log records a `damage` field on only
  4,084 of 12,428 kit target rows and those rows sum to 465,728,226 rather than the kit total:
  median over damage-bearing rows is 0.8697 per row, median over `kit total / all rows / attack` is
  1.0573. The denominator population is therefore unresolved, so no coefficient was retuned here.
- **The residual coverage gap.** See the run report for the ON-arm numbers.
