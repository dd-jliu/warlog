# Adam's three-star Counter Defense: why the opening receipt is insufficient

**WL-334 · Game version 1.0.328 · Scope: ordinary, noncombined, human-vs-human v8.**
This is a source and synthetic admission finding, not an observed fight or a new V4.1 skill. The public engines and Gold17 runtime-coverage counts are unchanged.

## What the sources describe

| Row | Role | What it permits us to predict |
| --- | --- | --- |
| `502213` → `5022130` | Rank 16, three-star base Counter Defense; skill level cap 10, no exclusive weapon. The action-2 tactic has nominal initial/repeat clocks of 10,000/10,000 ms. The two effects have the same caster-side self selector but different conditions and markers. | A *candidate* issue at 10 and 20 s if net tactic speed is zero throughout those windows, the actor remains alive and can act, and scheduling is not interrupted. These are table clocks, not measured cast times. |
| Marker `502213` | Type-8 counter state. | No inference about counter triggers, retaliation, targets or damage here. |
| Marker `502223` | Separate type-1, subtype-1 status for the eligible Missile caster. PvP child has no projectile/delay. Property `76050`: `0.07 + 0.001 × skill level`; duration: `7000 + 60 × skill level` ms. | At Lv10: **+0.080 generic mitigation for 7.600 s on self**. Not a new shield, direct hit or team grant. |
| Carried skill `502223` → `5022230` | Different instruction with the same numeric ID as the dynamic marker: action 3, positional selector 7, count 2; no buff marker. | Preserve the supplied opening stat. Never schedule a second opening cast, alter the ally or add its static effect again. |

See the [original opening-property investigation and the three pinned Lua SHA-256s](V41-ADAM-SPIKE-ARMOR-OPENING.md). The compact parent description parameter is **not** the marker magnitude. In an isolated calculation with measured taken modifier 1, a known living self, no competing states and no speed change, the existing fitted state transform gives `0.92^0.098 = 0.9918618974` of the same incoming hit while active. That is a model sensitivity, **not an observed 8% or 0.81% damage change in a game**.

## What the original bytes do and do not establish

Two authored protobuf packets agree on both five-hero lineups, slot, ordinary/explicitly noncombined mode, hero identity, zero exclusive-weapon/summon/awakening fields, raw rank 16, the four legal skill carries (tactic and passive both Lv10), an explicit typed zero for `75750` (tactic speed), and a recorded total of 0.25 for `76050`. Only one packet includes a time-zero action with a `TargetHit.buffChanges` grant of marker `502223` to Adam. This grant is a **deliberate synthetic counterexample, not a claim that the game issues this tactic at time zero**.

The original opening receipts and derived players match exactly; the raw action lists do not. This holds for both front slots on both sides. A grant row positively identifies that change. Scanning the other packet's empty action list does **not** prove a complete, empty initial status set. The v8 unit has opening effects (property totals with optional reasons), not a complete list of active marker IDs, owners and expiries. The opening wire receipt explicitly records `completeEffects: false`. There is no initial-ledger completeness guarantee on action deltas; the reader may also truncate long action streams. V4.1's internal empty marker map is a model initialization, not packet evidence.

Both public engines currently leave these exact carries without a new cast in the two fixtures. A separate caster still fires beyond 20 s in each control. The conditional fixture checks the proposed windows on either side of 10,000, 17,600, 20,000 and 27,600 ms; it neither invents a simulation trace nor establishes legal game timing.

## What would unblock the player-facing estimate?

1. Supply an **original, authoritative starting-status inventory or an equivalent documented guarantee**: which markers are active on which actor, plus a guarantee that omitted markers are absent. Time-zero actions can reject a known grant but cannot certify absence by themselves. One more report with no such row, a bare zero property, a fresh JS map or a saved lineup is not the missing guarantee.
2. Independently exclude a tactic-speed writer for the entire modeled issue window (humans, supports, passives, opening buffs and recasts), or model its effects and timing. A single original `75750=0` proves that one reading; `75650` is a different property. Require the exact unchanged actor, skill stages and selected opening lineups.
3. On that evidence, test a **deterministic self write**, holding unrelated RNG draws fixed. The stock weighted recipient loop draws even from a one-element pool; do not insert this unconditional grant into that loop unmodified. Keep counter state and retaliation out. Verify self-only damage sensitivity, expiry/recast, disabled buffs, dead/capped runs and V4 parity before promoting to runtime coverage.

Reproduce the admission and sensitivity tests without a saved report:

```sh
node --test tests/v41-adam-base-counter-defense-admission.node.mjs
```
