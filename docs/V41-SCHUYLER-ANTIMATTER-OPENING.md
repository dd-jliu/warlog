# V4.1 Alpha: Schuyler Antimatter Armor uses the supplied opening attack

**Queue:** regular gold Schuyler `50018/501820`, exact variants `501820–501825`. Against engine baseline `d4f0aa1`, this verifies the opening attack input and the absence of a second passive application. It does not implement the Disruptive Beam marker or change either selectable engine.

## Two different uses of 501820

| Namespace | Exact source | What it establishes |
| --- | --- | --- |
| Equipped Antimatter Armor | `501820–501825` each links to its corresponding `5018200–5018250` PvP effect. Each is a self-directed type-3 opening property, `75150`, with no buff ID or projectile. The base increments are `0.11/0.15/0.19/0.23/0.27/0.31` with a `0.003` per-level term. | The skill card describes a self attack bonus. The nominal 0/90,000 ms columns are not a separate combat cast. The reported final attack is the input, not a basis for multiplying by this percentage again. |
| Enemy Disruption marker | The exact EW basic `501845/5018450` references buff `501820`. That buff is type 25 with source lifetime 2,000 ms. It is not a `75150` property write. | The observed-summary P2/P3 co-occurrences are different action IDs, not proof of which model event applies the marker. The current compiled `501845` has no buff producer. No new marker, proc probability, effect interpretation, or target rule is added. |

## Existing engine behavior verified

- Saved-player import preserves the explicit final ATK value `50015` and any separate raw opening `75150` property. The compiler reads `50015` directly. A missing final value stays missing and produces zero attack; a percentage is not a replacement for it.
- Adding each exact Antimatter Armor carry, adding the explicit property alone, and adding both give identical full outputs to the corresponding baseline across 288 paired checks: six ranks, three input controls, base and EW fixture builds, four seeds, and both engine selections. Both native basic/tactic paths continue to execute. The base fixture includes an active Gorilla because the current learned `501803` template has positive weight only for slot 6; this is a fixture condition, not an asserted game target rule.
- The positive control changes only the supplied final attack from 12,500 to 17,500. The same positive hit is exactly 1.4 times larger. The 40% is the five-star Lv.30 source value; the sensitivity check shows what a second application would do, not what the game actually applies to these synthetic values.
- No raw report was reopened. Synthetic exact-variant combinations test how the compiler handles inputs; they do not prove every lower-star configuration is available in-game.

## One remaining opening evidence requirement

Compare the same Schuyler at two independently observed levels within the exact Antimatter Armor rank, keeping gear, lineup, mode, and other opening attack modifiers fixed. Keep the explicit original `50015` and any identifiable `75150` source reason. That would separate the passive's contribution from the final total. Keep known opening values as supplied until this comparison is available. The `5018450` marker remains a separate queue item.

```bash
node --test tests/sim41-schuyler-antimatter-opening.node.mjs
```

Pinned Lua sources: `lw_hero_skill` SHA-256 `8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5`; `lw_hero_skill_effect_pvp` `5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a`; `lw_buff` `9c52e9374da41f516d161c3c13b1e53b4af847938df9497eb8dc8b21869601d8`. Source locale: skill name `2501820` and description `1501120`; EW description `hero_equip_desc_501840`.
