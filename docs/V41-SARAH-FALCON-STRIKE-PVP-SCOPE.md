# V4.1 Alpha: Sarah Falcon Strike is not a missing PvP attack

**Queue:** gold Sarah `50027/502720`, exact variants `502720–502725`. All six are now checked for their PvP exclusion. No runtime rule, damage multiplier, fitted parameter, or published engine changed.

## Source and runtime agree on scope

In the pinned 1.0.328 tables, all six Falcon Strike variants are property-only entries (action type 3) with no listed PvP effect. Their only property is `75953`, Increase Damage to Monsters. The skill text restricts it to rear-row Aircraft dealing damage to monsters. The nominal 0/90,000 ms columns do not make a periodic opponent attack. In the separate purple source tree, owner `40019` has family `401920` and not `502720`; the names do not establish an alias.

| Gold carry | Source stat base | Source per-level term | PvP behavior |
| ---: | ---: | ---: | --- |
| 502720 | 0.06 | 0.0015 | No cast; no PvP hit modifier |
| 502721 | 0.09 | 0.0015 | No cast; no PvP hit modifier |
| 502722 | 0.12 | 0.0015 | No cast; no PvP hit modifier |
| 502723 | 0.15 | 0.0015 | No cast; no PvP hit modifier |
| 502724 | 0.18 | 0.0015 | No cast; no PvP hit modifier |
| 502725 | 0.21 | 0.0015 | No cast; no PvP hit modifier |

The actual `loadoutOf` and `lineUp4` paths do not schedule any rank or consume `75953` as a PvP static modifier. Direct checks supplied each exact carry, the explicit positive property already present on rear-row Aircraft, or both. Across 288 paired checks (six ranks, three input profiles, four seeds, both sides, and both public engines), the full simulated outputs were equal to the corresponding baseline. Sarah still makes one `502715` tactic at 9.090 s, with positive hits on all five living opposing heroes and the opposing Gorilla in this synthetic lineup. The valid Aircraft ATK property `75155` changes these same hits as a positive control. A PvP Gorilla is not a monster-damage target.

This closes only the PvP exclusion check. Do not add a periodic event, import a passive from the purple tree, or count this as an Alpha prediction rule or a working PvE bonus. If PvE simulation enters scope, first compare the same rear-row Aircraft against the same typed monster, with and without the exact property and with other opening attributes fixed.

## Separate blocker: Airspace Supremacy enemy arrival

The neighboring `50027/502710` row is not closed. Its direct `5027151` branch is separate from the already shipped Aircraft mark. Already exposed exact positive arrivals span +1,140–1,528 ms, vary even with the same caster slot and declared target slots, and have documented recipients that depleted between issue and an observed arrival. These observations do not supply a model-owned arrival clock or cancellation rule. A release-safe test needs a clock derived from pre-arrival inputs, then independent alive/depleted and same-clock ordering controls. Do not use the already observed P2 as a forecast or change the damage to compensate. No report was reopened for this note.

```bash
node --test tests/sim41-sarah-falcon-strike-scope.node.mjs
```

Pinned Lua sources: `lw_hero` SHA-256 `aeeb35c7c215e10d6117e5979336876165acb92fb6b922a793e18cfcb2f59d05`; `lw_hero_skill` `8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5`; `lw_hero_skill_effect_pvp` `5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a`. Source locale: `skill_name_502720` and `skill_desc_502720`.
