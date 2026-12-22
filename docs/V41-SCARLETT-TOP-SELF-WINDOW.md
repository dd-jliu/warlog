# Gold Scarlett: five-star Flame Barrier self protection

This V4.1 Alpha estimate shortens an **existing** self-protection grant from 27,180 ms to 9,000 ms. It does not schedule another skill or change the cast clock, recipient, shield, or magnitude. Default V4 and shared Fit are unchanged.

## Why nine seconds

The reviewed 1.0.328 sources distinguish a single cast from its three outputs:

| Source | Exact input | What it establishes |
|---|---|---|
| `lw_hero_skill` | Skill 502615, row/extension references at lines 307505 and 392021 | Gold Scarlett's five-star tactic, minimum rank 26; skill level cap 30. |
| `lw_hero_skill_effect_pvp` | Effect 5026150 (line 80130) | Targets 1/13/13, counts 1/1/1. Only the first lane is the self marker. |
| `lw_buff` | Marker 502615 (line 20986); extension index 15 (line 50427) | Type 1, property 76050, base 0.18 plus 0.002 per level; nominal time [9000, 0]. |

Source SHA-256, in the same order:
- `8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5`
- `5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a`
- `9c52e9374da41f516d161c3c13b1e53b4af847938df9497eb8dc8b21869601d8`

The [historical marker audit](V41-SCARLETT-SELF-MITIGATION-CLOCK.md) contains four nine-second grants in **one** ordinary PvP lineup lineage; its aggregate does not establish this exact raw rank, skill level, weapon or slot. The Alpha estimate is **not report-verified**. An independent lineage showing the exact carry and an unrefreshed hit spanning expiry would test whether the nominal end matches the actual combat boundary.

## Admission and consequences

- An original noncombined ordinary-v8 human PvP opening must prove Gold Scarlett's exact rank 26, **explicit EW0**, slot-2 level-30 502615, and a compatible unique five-hero formation and legal carries. Saved-only, edited, other-mode and ambiguous inputs keep their previous behavior. No report fetch is initiated. The existing fitted cadence is not changed. A truly unobserved tactic-speed row is allowed; if 75750 is present it must be a single well-formed +10% row consistent with the retained clock. A present row lacking a value is not an absent row. Lower-star projections still require that +10% observation.
- Only a dynamic self grant that the simulator actually makes is changed. Each grant retains the level-30 value 0.24. At 9,090 / 18,180 / 27,270 ms the stock caster re-applies it. After 18,090 and 27,180 ms the previous grant has elapsed, leaving two 90 ms unprotected gaps before reapplication. These are **simulator timings**, not observed game timings.
- In the synthetic fixed-seed control, incoming 10,000 damage is about 9,734.64 while this marker is active, and 10,000 in either gap. This is the calibrated engine response, not a claim that the nominal 0.24 directly removes exactly 24% of every real hit.
- No change to the independently modeled adjacent 502600 shield or the 502635 ally marker (0.30 / 18,444 ms). Regrant preserves the stock key's ordering relative to other writers of the same property. Tests cover no grant (cap, death, dynamic effects disabled), four seeds, both sides, async/sync and default V4 parity. The notice in Chinese, English and German counts actual grants across the batch; no grant emits no such notice.

Run with Node 24.24.0: `node --test tests/sim41-scarlett-top-self.node.mjs`, and `node tests/sim41-browser.smoke.mjs --scarlett-top` for the synthetic browser route. No new or sealed PvP reports are used.
