# V4.1 Alpha: Sarah Super Sensing is an opening property, not a cast

**Queue:** gold Sarah `50027/502730`, exact variants `502730–502735`. The opening-state check is verified for each variant. General cooldown-speed handling remains open. No engine behavior, fit, or release changed.

## What is already in the input

All six pinned 1.0.328 variants are action type 3, with the same `property_out_of_battle` pool entry `499`: +20% hero HP (`75050`), attack (`75150`), and defense (`75250`), and +10% Skill Cooldown Speed (`75750`). They have no PvP effect link or marker. The displayed 0/90,000 ms columns do not provide a separate cast or a permanent runtime effect to add. Do not copy Lucius's similarly named `502130–502135` family: it uses the same property pool but has distinct PvP effect links, not aliases for Sarah.

| Input | Established behavior | Do not infer |
| --- | --- | --- |
| Opening HP | The importer takes the supplied starting HP with a max-HP fallback, and the engine uses the saved HP directly. | Do not use terminal HP, replace actual opening HP with capacity/max when the starting field is present, or add 20% again. |
| Final attack and defense | Unit effects `50015` and `50017` survive player import. V4 compiles their reported values directly, and both engine selections use those values. | The final values already represent the input totals; a carry or source percentage does not isolate its contribution to those totals. Do not recompute or multiply them. |
| Opening `75750` | An explicit value survives normal report and saved-player import. The existing accepted opening summary found explicit +10% among all 29 exact Sarah tactic carries it examined. Sarah's `502715` already compiles a 9,090 ms first cast and 9,090 ms repeat from the observed clock. | Do not add a +10% marker, apply +10% again to 9,090 ms, or treat a missing value as a proven zero. The same +10% cohort cannot distinguish a fixed 9,090 ms clock from a 10,000 ms base adjusted by opening haste. This is not a per-tier attribution of the 29 old observations. |

## Synthetic import and engine checks

The test starts with in-memory synthetic report wire data and runs `read → toPlayer → parsePlayers → restoreSimulationInputs → lineUp4`. It checks final attack and defense and actual starting HP against different max and terminal HP values. Explicit zero, missing entry, missing value, two conflicting entries, and known +10% are distinct throughout the import. Restoring from the same source does not overwrite the saved opening effect list.

Across 88 paired runs (four seeds, two engine selections, and 11 exact-carry/input alternatives), the same opening totals give identical outputs. Tactic casts remain at 9.090, 18.180, and 27.270 s; basic attacks remain one second apart. Explicit +20% still gives those same **model** clocks today, not evidence that the game ignores it. A positive control changing the supplied final attack changes an actual basic hit; the no-double-application result is not caused by an inert input path.

## Smallest next evidence step

Keep the no-double-application behavior. For `502715/5027150–1` in independently observed ordinary PvP, compare an exact same-level, same-slot Sarah with one explicit opening `75750` value different from +10% against a +10% control. Confirm stable opening effects and no intervening dynamic cooldown change. Compare the first phase-11 release and an uncensored repeat separately from either effect's application or flight time. Pre-register fixed 9,090 ms against source-base scaling (for example 8,333 ms at explicit +20%, not a second division of 9,090). No new report was opened for this research.

```bash
node --test tests/sim41-sarah-super-sensing-opening.node.mjs
```

Pinned Lua sources: `lw_hero_skill` SHA-256 `8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5`; `lw_hero_skill_effect_pvp` `5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a`. Source locale: skill name `220384` and description `220385`.
