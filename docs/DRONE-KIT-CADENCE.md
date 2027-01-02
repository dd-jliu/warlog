# Drone kit cadence (`droneKitBurst`) — WL-KIT-CADENCE

**Status:** default-off switch, behaviour pinned. The corpus claim it was opened for — "three damage
actions per cycle" — is **measured false** (below), so the ON arm has no support in the reports and
**the default stays off with no reason on file to flip it**; that would take its own owner ruling.
Off is byte-for-byte the pre-switch engine; the ON arm moves the kit channel and nothing else.

## What the report says

The drone's own kit family (`7001xx`, in practice `700105`) repeats on a 9000 ms cycle. Inside each
cycle the log carries **three `7001xx` action rows**, and they are **one cast decomposed into its
phases** — `phase` 1 declaration, `phase` 2 damage, `phase` 3 buff. Only phase 2 carries damage, and
that holds for every channel that was checked, with no exception.

Measured over the 147-report `fit-audit/decoded` corpus (`measure-cadence.mjs` for the row grid,
`phases.mjs` and `quotients.mjs` for the phase split; all parse-only, no engine run):

| quantity | value | caliber |
| --- | --- | --- |
| sides with a drone | 292 | 【报文】 |
| complete cycles sampled | 734 | 【报文】 |
| kit **action rows** per complete cycle | 3, in **734 of 734** | 【报文】 |
| row offsets within the cycle | `[0, +2000, +2000]` from `cycleStart`, in **734 of 734** | 【报文】 |
| kit **damage-bearing** rows per cycle | **1**, in **262 of 262** sides (per-side share min = med = max = **0.3333**) | 【报文】 |
| the split by phase | phase 1 **1,022 rows / 0 damage** · phase 2 **983 rows / 4,084 damage rows (99.98 % of its rows)** · phase 3 **980 rows / 0 damage** | 【报文】 |
| where the damage phase sits | `cycleStart + 2000` = `7000 + n*9000 + 2000` — the tick the engine already keeps (`at: 9000`) | 【报文】 |
| the worn chips under the same test | 8,845 rows over phase 1 / 3 / 7, **0** of them damage-bearing | 【报文】 |
| kit channel total | 1,539,076,030 | 【报文】 |

A cycle counts as complete only when the report runs past `cycleStart + 9000`, so a truncated last
cycle cannot bias the histogram. `cycleStart = 7000 + n*9000`.

**What this supersedes.** Commit `404ad56` stated the log shows three damage actions per cycle, and
the run report carried a **29.19 pp "kit cadence collapse"** reading — that the engine had collapsed
three logged events into one. **Both are void: the kit channel never had three damage events.** The
`phase` field was already present on every decoded action row and was not read; grouping by it
resolves the three rows back into one cast. Because the engine's single event sits on the
damage-bearing phase's own tick, **the off arm is already at the report's damage cadence**.

The anchor `1,539,076,030` is not in question — it is the packet's kit bucket, summed from
`skillDamageMap` keys `^7001\d\d` on the drone unit, and it reproduces. What is *not* a competing
total is the row-level `465,728,226`: it is the damage-bearing phase's rows and nothing else, so
dividing the bucket by three, or by 3.30, has no basis either way.

## What the engine does

`src/sim4.js:221` `loadoutOf` compiles the drone's kit row to `every: 9000, at: 9000`, which is
`cycleStart + 2000` — exactly where the report's damage row sits. `burst: 1` on the `700105` entry is
the same statement from the fitting side: `scripts/skillmodel.mjs:410` defines `burst` as
`casts ÷ distinct cast-moments`, so three phase rows sharing one cast moment *is* `burst: 1`. It is
not a suppressed count of three, and `src/sim4.js` does not read the field at all, so `burst` remains
inert metadata either way.

With the switch on, `DRONE_KIT_BURST_OFFSETS` lays the **row grid** over the event the entry already
has, which books one cast as three damage events. Measured on the corpus that is the whole of the ON
arm's overshoot: `Σsupport` moves ×2.68 against a bucket that holds one event per cycle, so the ON
arm over-counts the kit channel by roughly three; **22.6 % is only how much of that survives into
`damageSupport`, which mixes kit and chips.** No coefficient was retuned, and none of this supports
flipping the default.

## The switch

`DRONE_KIT_BURST_DEFAULT` in `src/drone-kit-burst.js` is the single owner of the answer when a caller
states no preference, read through `?? ` so an explicit `false` still means no. It is independent of
`droneFinalAttack`: neither implies the other, and each has its own default and its own read site.

Unlike the item 56 pattern it does **not** derive anything from an environment variable; a script that
wants the ON arm passes `{ droneKitBurst: true }`.

## Not settled by this change

- **What share of the packet kit bucket the engine's kit channel is meant to reach.** That is the
  remaining coverage question — not cadence (settled above), and not the per-hit coefficient, where
  the two calibers are 0.84 % apart (measured `0.8697 × attack` over the 4,084 damage rows against
  the fitted `ratio` `0.8771`). `src/sim4.js` exports one per-side scalar (`result.damageSupport`),
  so answering it needs a kit/chip ledger. That was **item 72** (`warlog-wl-support-ledger`), delivered on
  branch `wl/support-ledger-20270101` as `opts.supportLedger` (off by default, v4 only), and this branch
  deliberately did not model chip-skill damage. **It still does not**: the chip channel arrived in item 74
  on `wl/chip-damage-impl-20270101`, behind `src/chip-damage.js` whose default was off at this writing; the
  WL-CHIP-DAMAGE-FLIP (item 78) turned that default to on, so the engines' published support totals now
  carry the chip channel. The figures quoted here are row counts and the kit's per-hit caliber, and a chip
  moves neither, so this document's cadence readings stand as the off-arm anchors for the kit channel.
  See `docs/CHIP-DAMAGE-MODEL.md`, sections 5, 6 and 10.
- **Whether the row grid is worth keeping.** `[-2000, 0, 0]` reproduces the report's row timestamps;
  it does not reproduce its damage count. `tests/drone-kit-burst.node.mjs` pins the switch's
  behaviour — where the rows land, that chips do not move, that the default is off — and asserts
  nothing about how many damage events the report contains.
