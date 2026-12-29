# Williams: zero- and one-star Iron Will in V4.1 Alpha

These are **two new playable exact variants of an existing tactic**, not two new skill families. V4 still schedules neither. No Fit or dictionary data changes. Both the timing and buff are **source-table estimates**, not observations from an actual low-rank fight.

## What the sources establish

Pinned client source 1.0.328 archive SHA-256: `f53659712df444fcf97f50e13ab9a6426bb3618ee258b37871f10e3a89e4486f`. Line numbers identify the start of each exact row in the named Lua member:

| Member | Zero-star row | One-star row | SHA-256 |
| --- | --- | --- | --- |
| lw_hero_skill | 500710, L208280 | 500711, L208415 | `8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5` |
| lw_hero_skill_effect_pvp | 5007100, L41486 | 5007110, L41543 | `5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a` |
| lw_buff | 500710, L11638 | 500711, L11695 | `9c52e9374da41f516d161c3c13b1e53b4af847938df9497eb8dc8b21869601d8` |

Both actions are type 2, max skill level 1; first/repeat clocks are both 10000 ms. Hero rank gates begin at 1 and 6 respectively. Their separate PvP effects request allies (target type 4), position 7/count 2, once, with the exact same-number marker as their skill. These are non-damaging tactics, not borrowed attacks. Both exact markers have type 1/subtype 1, duration `[6000,0]` ms, max level 1 and group 500710. Their parameter strings are respectively `75251;0.15;0.005` and `75251;0.25;0.005`.

**Why 25.5%, not 25%?** The first coefficient in 500711 is the intercept, not the level-one total. Section 22.5 of [FINDINGS](FINDINGS.md) distinguishes property/buff tuples (**base + growth × skill level**) from damage-ratio curves. The independently fitted five-star member has the same stat, `0.35 + 0.005 × 30 = 0.50`, consistent with that convention; it is not an amount donor. With the exact low-rank marker and its duration now resolved from the raw rows, the level-one estimates are **15.5% and 25.5%**. Neither an unverified tooltip magnitude nor a neighboring 8 s/10 s marker is substituted. To upgrade either estimate to report-verified, an ordinary PvP original must establish this exact rank, carry, caster, speed, cast, recipient, marker amount and removal/expiry; no such evidence is claimed here.

## When the estimate runs

- V4.1 Alpha, buffs enabled, full unchanged five-regular original side in a noncombined v8 ordinary human-vs-human opening. Only Williams with explicitly decoded base weapon 0 and awakening 0 qualifies. Its original hero, rank, gear, HP, skill rows and effects must match the selected formation. A synthesized player card or serialized report alone is insufficient.
- Original rank 1–5 must carry 500710; rank 6–10 must carry 500711. Only slot 2, level 1, one instance. Any optional companions must be original base skills of the same star in their own slots. Mixed, duplicate and exclusive-weapon carries are not normalized into eligibility.
- Only a uniquely present typed opening tactic-speed property (75750) of zero or +10% is modeled. Both first and repeat use 10000 ms at zero or 9090 ms at +10% (floor of 10000 / 1.1). Missing, malformed, duplicate or other speed, or a compiled dynamic tactic-speed writer on a hero or support unit on either side, vetoes the estimate. Normal-attack speed (75650) is not a substitute.
- Existing native dispatch offers marker 75251 to living original regular front slots 1 and 2. A dead front slot is not replaced by a rear hero or Gorilla; a dead caster cannot cast. No heal, shield, direct hit, static opening change or bespoke damage multiplier is added. A new valid action naturally participates in time ties and consumes the native dispatch draws; eligible simulations are not promised to retain the old random sequence. Ineligible selections retain the prior path.
- The [two-star rule](V41-WILLIAMS-BASE-IRON-WILL.md), the five-star fitted path, ambiguous intermediate ranks and exclusive variants are unchanged. Champions Duel is PvP but is outside this exact original-opening gate.

## What changes in the simulator

In a synthetic same-target probe at explicit zero speed, an isolated 10000-point hit after the first grant falls to approximately **9836.30** or **9715.64** through the existing 75251 damage-taken transform. With 9950 HP the remaining front hero consequently survives by about **114** or **234** HP rather than dying. This is not a flat damage cut equal to the advertised defense percentage. At the exact 16000 ms expiry, damage returns to stock until the next grant. Rear/Gorilla controls are unchanged. This synthetic result does not establish a real-game win rate or diagnose frontline deaths in general.

Reproduce with Node 24.24.0:

```sh
node --test tests/sim41-williams-low-iron-will.node.mjs tests/gold17-runtime-audit.node.mjs
node tests/sim41-browser.smoke.mjs --williams-low
```

All inputs to those checks are generated locally. The browser check exercises cached originals, both selectors, three languages and five 500-battle runs. It verifies there are no fresh report requests.

## 2026-12-30 update (WL-LOWSTAR-BATCH-A-20261230)

The report / peer / opening-speed gates described above are no longer wired
into the V4.1 schedule. Under the 2026-12-29 fixed-formula ruling the zero- and
one-star rows `500710` / `500711` are projected table-only by
`src/sim41-williams-base-iron-will-front-low-star.js` together with the
two-star row `500712` (weapon 0–9, parent slot 2, stat 75251, front slots 1
and 2, count 2, self weight 0). The amounts (1500 + 50·L and 2500 + 50·L bps)
and windows (6000 ms) are unchanged; the declared 10000 ms source clock is
used, or the deterministic 9090 ms clock when the selected roster actor
carries an explicit +10% `75750` writer. No opened report, awakening field,
modeled tactic-speed writer or regular-slot proof is read.
`src/sim41-williams-low-iron-will.js` stays exported and unit-tested but no
longer schedules. The projection abstains when a `500710` / `500750` / `500770`
group row is already compiled. Skill-table estimate, not report-confirmed.
