# V4.1 Alpha: Scarlett's exact 9-second shield window

The first production-shaped change is an adapter for regular **gold Scarlett 50026 / 502615 / 5026150 → 502600**. It corrects the nominal lifetime of the existing compiled shield, 27,444→9,000 ms. It does not set the shield amount, infer adjacent targets, change the caster's cadence, or touch two distinct 76050 mitigation markers.

- Pinned 1.0.328 `lw_hero_skill_effect_pvp` ties `5026150` to the three fixed branches `502615|502600|502635`. `lw_buff` assigns `502600` type 9 (shield), nominal 9,000 ms. `502615` and `502635` are type 1, stat 76050. Neither the independent 502625 ally marker nor the purple Scarlett skill tree qualifies.
- The already opened exact §207 receipt found 17 early positive signed shield grants across 15 old reports / eight known independent components with nominal expiry +9,000 ms. This is a timing comparison anchored to application, not evidence for the shield-amount operand. In two older pre-depleted cases, observed signed amounts matched 6% of start HP, not caster maximum HP, so current estimate, slot split and replacement policy are deliberately unchanged. No raw reports were used in this implementation.
- Current generator mixes shield-grant target marker expiry timestamps when measuring `shield.durationMs`. That estimate is 27,444; the exact scope changes no generator code or other learned rows. It preserves current application clock and recipient logic. It treats the source constant as a nominal window for later applications, but the prior comparison is early-only and does not prove later extensions, stacking or cleanse behavior.

## Boundary checks

1. The real detached Alpha core, with two recipients and four fixed seeds, uses the real 9.090 s issue and 9.090 s repeat; synthetic observation hits differ only in absorption across 18.090, 18.179 s. At 18.089 s both arms absorb, and after the next existing cast (18.181 s) both absorb again. Gross hit amounts and the two independent 76050 lifetimes stay identical.
2. An overlapping older, different shield with 600 left absorbs first. For three 400-damage hits (18.089, 18.090, 18.181), absorption is 400/400/400 stock vs 400/200/400 corrected: the independent remainder is not removed with Scarlett's shield.
3. Two shield casts on the same millisecond, Scarlett's normal refresh at 18.180 s and an independent 731-point shield, still add their new balances. The prior Scarlett grant is replaced rather than stacked in both arms. Proof is the next large hit's exact absorption, 54,542 + 731 in these test units, not a new game formula.
4. Reverse polarity, unsupported compiled lifetimes, another rank/owner, duplicate carry, purple Scarlett and nonregular actors abstain. No shield payout or fit update is introduced for a disabled shield path. V4 stock engine SHA-256 `e5b6808569e962e5a3d048145de028b72bb5ef92f6df4a44c81fe8a64ac7cff3`.

`node --test tests/sim41-scarlett-shield-window.node.mjs`

Sources: `lw_hero_skill` SHA-256 `8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5`;
`lw_hero_skill_effect_pvp` `5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a`;
`lw_buff` `9c52e9374da41f516d161c3c13b1e53b4af847938df9497eb8dc8b21869601d8`.

- The ordinary selected-lineup test (no source report ID) used seed 1397 and native clocks. Scarlett casts at 9.090 s and falls at 13.050 s; the subsequent 18.850 s hit stays 4,097.36 gross while absorption goes from 4,097.36 to 0 without a refresh. This is a local synthetic result, not a reconstruction of actual death cleanup.
- The active Sarah aircraft and McGregor EW30 rules run alongside this adapter with all three localized result notes and Progress statements. Switching off shields disables only this shield-window rule; switching off numerical buffs does not.
