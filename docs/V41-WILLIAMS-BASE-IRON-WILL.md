# V4.1 Alpha: Williams base Iron Will, two-star rank

The previously unscheduled exact **50007 / 500712 / 5007120** base tactic can now apply its modeled defense bonus. This is a **skill-table estimate**, not a battle-report verification or a fix for all frontline matchups.

- The original carry is non-awakened, no-exclusive-weapon Williams at raw rank 11–15, skill Lv. 1–5, on a full five-regular roster. Saved player normalization does not preserve awakening: a report-linked selection needs a matching already-parsed original whose exact regular Williams carried a decodable, explicit zero in wire field 25. An omitted or malformed field, a cloned/serialized report, or a displayed zero without this decoder receipt is unknown and does not qualify. The same original hero, rank, carry and opening inputs must match; position and gear edits do not replace that identity. A non-report fixture must explicitly give awakening level zero. Missing or conflicting originals keep stock; nothing is fetched. No neighboring rank or exclusive tactic is substituted. A short roster is out of scope because the existing regular buff pool indexes by position.
- In the pinned 1.0.328 sources, action type 2 has friendly position 7/count 2, one activation, no damage projectile or child, and exact marker 500712. The marker is type 1, property 75251, 25% base plus 0.5 percentage point per skill level (25.5–27.5%), lasting 8,000 ms. It goes to living regular front slots 1 and 2, including Williams only if he stands there; an empty or defeated front is not replaced by a rear hero or Gorilla.
- The 10,000 ms table clock starts and repeats at 10,000 ms for explicit zero opening 75750, or the projected 9,090 ms for explicit +10%. Missing, conflicting or other opening speed, or a modeled dynamic tactic-speed grant, declines the estimate. The clock is projected from the supplied speed, not newly measured for this rank.
- The already-shared V4.1 75251 consumer translates an active defense marker through the existing damage-taken model; **+27.5% defense is not a flat 27.5% damage cut**. No direct damage, shield, starting-stat adjustment, global multiplier, opening change to another skill, or V4/Fit change was made. This does not change any exclusive-weapon Iron Will branch.

Sources (pinned 1.0.328): lw_hero_skill SHA-256 8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5; lw_hero_skill_effect_pvp 5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a; lw_buff 9c52e9374da41f516d161c3c13b1e53b4af847938df9497eb8dc8b21869601d8. See [the tank targeting audit](v41-gold-targets/tanks.md#williams-50007-11-families-46-definitions) for broader unresolved rank and exclusive-weapon behavior.

Run: node --test tests/sim41-williams-base-iron-will.node.mjs.

The browser and engine share the same integer rank predicate (raw ranks 11–15); the browser only re-decodes bytes already in memory for the selected original report. Invalid bytes and report-ID mismatches keep the existing opened report without upgrading its evidence. The reconstructed report-linked rule is intentionally limited to original ordinary PvP mode-8 packets. Champions Duel is PvP but remains outside this specific provenance receipt; its normalized zero is not substituted. The candidate uses the existing opt-in opening wire observer and does not change the report parser.

## 2026-12-30 update (WL-LOWSTAR-BATCH-A-20261230)

The two-star row `500712` no longer requires an opened original, an awakening
proof or a tactic-speed proof. Under the 2026-12-29 fixed-formula ruling it is
projected table-only by
`src/sim41-williams-base-iron-will-front-low-star.js` (weapon 0–9, parent slot
2, rank 11–15, Lv. 1–5, 2500 + 50·L bps, 8000 ms window, front slots 1 and 2,
declared 10000 ms clock or the deterministic 9090 ms clock for an explicit
+10% `75750` writer on the actor). `src/sim41-williams-base-iron-will.js`
stays exported and keeps its own unit-level contract, but it is no longer wired
into V4.1. Skill-table estimate, not report-confirmed.
