# V4.1 Alpha: Carlie Aircraft Specialist preserves the supplied opening stats

**Queue:** regular gold Carlie `50019/501962`, exact EW20 Lv.1 carry and source effect `5019620`. Against engine baseline `847a737`, this verifies existing opening inputs without certifying the PvP recipients of the source property. No engine behavior, fit, or release changed.

## Source and observed limits

The pinned 1.0.328 weapon row `50019020` first adds `501962`. The skill and its PvP effect are type 3, with no configured buff ID or projectile. The skill lists a flat +7.5% for hero HP (`75050`), attack (`75150`), and defense (`75250`). The 0/90,000 ms columns do not supply a second cast or an active buff lifetime.

Do not turn the source selector into a new runtime grant. The Aircraft Specialist locale and the skill row identify Aircraft and troop code `3`, but the exact Carlie PvP effect `5019620` encodes troop selector `1`. The same-name DVA effect `5017800` uses `3`. These are observed source values, not proof that the codes can be interpreted identically in all contexts. The recipient scope remains unconfirmed; neither a Tank grant nor an Aircraft grant can be inferred from this discrepancy.

The existing exposed summary has 13 exact `501962` carries and no matching active action. Similar opening properties also occur below the weapon threshold, and the summary has no exact adjacent-level control. It does not isolate this skill's contribution to any individual unit's reported total.

## Existing engine behavior verified

- The actual compiler creates no `501962` event. Normal saved-player input preserves each hero's supplied opening HP, final attack (`50015`), and final defense (`50017`). Separate raw percentages travel with that hero; carrying the skill does not recalculate those totals or allocate the percentages to neighbors.
- Across 88 paired runs (11 controlled input alternatives, four seeds, both engine selections), the full outputs are identical when the final opening values are held fixed. This covers EW19 without the carry, EW20 and EW30 with the exact carry, and raw property placements on Aircraft, non-Aircraft, or all synthetic allies. The Carlie basic attack and tactic still deal damage. The synthetic placements distinguish the model input paths; they do not establish which allies get the property in the game.
- In the positive control, changing an ally's **supplied final** HP, attack, and defense changes the compiled values. With a 7.5% higher final attack, its same positive basic hit is exactly 7.5% higher; the engine does not add another 7.5% from the carry.

## One remaining evidence requirement

Use an independent ordinary-PvP EW19/EW20 pair with the exact Lv.1 carry at EW20 and the same mixed team and equipment. Compare opening HP, `50015`, `50017`, and any source reason for `75050/75150/75250` on the same **non-Carlie** Aircraft and non-Aircraft teammates. This avoids attributing Carlie's own weapon-level growth to an ally property. Until the recipient and source contribution are independently identifiable, preserve supplied totals and add no effect from the skill card or from a troop code.

No report was reopened. This does not address the separate `501961` grant, the `501963` summon, or `76052` opening mitigation.

```bash
node --test tests/sim41-carlie-aircraft-specialist-opening.node.mjs
```

Pinned Lua sources: `lw_hero_skill` SHA-256 `8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5`; `lw_hero_skill_effect_pvp` `5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a`; `lw_hero_unique_weapon` `edf10249df323a79e5d7619d2c0aade9a292057ffb63e5498a09d003cbfd20bc`. Source locale: `hero_equip_skill_name_501780` and `hero_equip_skill_desc_501780`.
