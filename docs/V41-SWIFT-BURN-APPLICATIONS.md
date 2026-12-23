# Swift: observe Burn application opportunities without inventing periodic damage

**Diagnostic only.** In V4.1, request both `trace: true` and `offlineSwiftBurnTrace: true` to see an optional `swiftBurnCandidate` on qualifying native hits in the first retained fight only. This additive field is not a real battle log, not a population-wide count and not a new damaging skill. Leave the option off to retain the original result. It never schedules a cast, changes a target or RNG draw, writes a live combat buff, adds damage, or modifies V4/Fit.

## Verified source constraints

- Source archive 1.0.328: `lw_hero_skill`, `lw_hero_skill_effect_pvp` and `lw_buff`. In the skill namespace, 501520 means **Precise Guidance**, a passive. In the buff namespace it means **Burn**. They are not interchangeable.
- Enhanced normal 501545 → 5015450 names one primary and buff 501520. Enhanced tactic 501555 → 5015550 names one three-target branch and buff 501520. Their English and Chinese descriptions explicitly add **one stack**, not one per visual projectile.
- The EN/ZH Burn card (`buff_effect_501520`) says 10 s, once per second, capped on each enemy at the number of Missile heroes in Swift's squad, up to 5. The buff record independently has time 10,000 ms and max_level 5. The [existing approved aggregate](FINDINGS.md) (§28.3) records **340 Burn changes** with absolute recorded end = application + 10,000 ms. This does not specify whether a repeat refreshes one stack, all stacks, or a capped oldest stack.
- The Burn card says 10% of Swift's ATK per second as physical damage; the numerical source tuple `1;50015;0.08;1000;0` contains 0.08. Neither alone authorizes modeled 8% or 10% ticks. A P4 field already included in damage must not be added again.
- Winning Pursuit 5015610 has maximum-Burn condition 7 and param 501520; it **also** names the marker as a possible output. The code records neither an extra stack on that shot nor any consumption: selection is not consumption. The separate 5015620 self action is not a Burn producer.

## What a receipt actually proves

The observer reuses the already validated five-star, non-awakened regular Swift (current narrow boundary: ordinary PvP v8, EW10–30, eligible parent-linked loadout and a scheduled 501555). It observes an actual model-owned basic or tactic packet. For each distinct **regular enemy** that takes positive unabsorbed damage and survives, it records a source-backed **application opportunity** on that same target. It observes the model's existing target draw; it does not assert those are the game's correct recipients. No substitute for an unaddressed declaration, Gorilla, drone, killing blow, or fully absorbed hit.

`candidateOrdinalForThisTarget` counts these two producers' eligible opportunities from this Swift in the first traced fight, **not active stacks**. It may exceed the cap, need not reset at ten seconds, and has no gameplay reader. `openingSquadStackLimit` describes the selected starting regular lineup only; it is not recomputed on deaths. `nominalDurationMs` is a table property, not a claimed start or expiry for an observed server marker. The enclosing trace clock is the simulator's immediate payment, not a measured P3/P4 arrival (see [the separate timing audit](V41-SWIFT-INTERVAL-ORDER.md)).

## Remaining gameplay gates

Match same-owner PvP P3 application, exact recipient/instance, replenishment at cap, absolute end/removal and linked P4 tick on permitted reports. Separate one-per-recipient from actual misses, blocked/absorbed impacts, the 501561 shot, and any competing state. Verify flat vs per-stack tick, numerical coefficient, snapshot/live ATK and expiry/refresh policy before a combat reader, and distinguish most-stacks from its tie/zero-stack fallback before changing targeting. No winner/time/HP totals were used to infer those rules.
