# V4.1 Alpha: Adam base Spike Armor uses the supplied opening total

**Queue:** regular gold Adam `50022/502220`, exact base variants `502220–502225`. This check is about the opening mitigation input, not a change to the exclusive-weapon target restriction, team defense, or counterattacks.

## Separate the base property from the later marker

In the pinned 1.0.328 tables, the six base carries link to `5022200–5022250` (one exact effect per star tier). Every linked effect is action type 3, positional selector `7`, with neither a projectile nor a buff ID. The source property is `76050`, with base values `0.025/0.04/0.055/0.07/0.085/0.10` and a per-level term `0.001`. The skill text identifies the opening protection as front-row damage reduction. The 0/90,000 ms columns do not schedule another PvP action.

The numeric `502225` also names the type-1 **dynamic** damage-reduction marker under the separate Counter Defense effects `5022540` and `5022550`. That marker is not a second representation of the base `5022250` instruction. The existing front-row Missile rule is still confined to the exact `5022550` branch; the `502272` team defense is separate.

An accepted exposed opening snapshot records a regular Adam with a combined `76050` value near 0.569. It does not isolate a contribution from Spike Armor. The normal player engine reads a supplied `76050` value into the unit's static damage-taken package. Preserving that total is supported; adding the skill-table value or moving an assumed component to another hero is not.

## What was verified

- All six base carries produce no separate event in the actual compiler. Across 192 paired runs (six ranks, two opening-property profiles, four seeds, both sides, and both engine selections), the observed opening input and full outputs are unchanged by adding the exact carry. Missing `76050` is not filled from the skill card.
- A positive control uses the same successful ordinary hit. Supplying a synthetic 0.569 total changes the hit precisely through the existing static scale. Inflating that total with another 0.130 changes the hit again; the runtime does not make that addition. These are synthetic sensitivity checks, not a game stacking estimate.
- Swapping two selected slots in a synthetic input keeps each recorded total on its saved hero. This describes the current predictor; it does not certify the game would leave the static contribution on that hero after changing positions.
- An independent EW10 fixture keeps its supplied static 0.569 and still exercises the already modeled `502225` and `502272` at 9.090 s. The base carry contributes no event, and this result does not resolve actual counterattacks or same-ID effect stacking in the game.

## One remaining evidence requirement

Use an independently observed ordinary-PvP pair with the same exact base carry and level and the same recipient swapped between a front and rear slot. Hold gear, research, troop count, and other opening modifiers fixed. Preserve both typed recipients' explicit opening `76050` and its recorded source reason if available, before any Counter Defense or other active mitigation. This would test whether a position edit should move a separately attributable opening contribution. Until then keep the recorded total, do not synthesize missing input, and do not regrant the passive.

No report was reopened. Neither engine, the fit, nor any release changed.

```bash
node --test tests/sim41-adam-spike-armor-opening.node.mjs
```

Pinned Lua sources: `lw_hero_skill` SHA-256 `8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5`; `lw_hero_skill_effect_pvp` `5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a`; `lw_buff` `9c52e9374da41f516d161c3c13b1e53b4af847938df9497eb8dc8b21869601d8`. Source locale: `skill_name_502220` and `skill_desc_502220`.
