# V4.1 Alpha: Tesla's base tactic repeat estimate

This changes only the already-scheduled five-star Tesla Electric Grid Lockdown
(`50016 / 501615 / 5016150`) recurrence from 10,000 to an estimated 9,090 ms.
It requires a selected lineup with exactly one numeric +10% opening Skill
Cooldown Speed (`75750`) entry. The 9,090 ms first cast is unchanged. The stock
target weighting, damage, buffs, effects, and other tactics are unchanged.
The changed repeat time can still alter later battle interactions.

## Exact scope and source

- Pinned 1.0.328 tables: `lw_hero_skill` (SHA-256 `8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5`),
  `lw_hero_skill_effect_pvp` (`5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a`)
  and `lw_hero_unique_weapon` (`edf10249df323a79e5d7619d2c0aade9a292057ffb63e5498a09d003cbfd20bc`).
  They describe the rank-26 base tactic and 10,000 ms timing. EW1 replaces the
  normal attack; EW10 replaces the tactic. The rule only accepts exact weapon
  levels 0–9, legitimate skill levels, and no contradictory visible carries.
- Only explicit non-report inputs qualify. Saved or opened reports use the
  stock cadence at EW0–9: normalized opening values do not establish original
  tactic speed. A future report path needs a separate typed 75750 receipt.
  Missing weapon data, absent/duplicate/nonmatching speed and modeled
  dynamic cooldown changes use the existing cadence.
- Super Sensing's source pool 499 lists a nominal +10% `75750`; that is not
  evidence of the selected hero's full opening stat. The estimate never
  infers speed from that passive or from attack speed (`75650`).
- At the `44a42d9` baseline the aggregate has four casts from three
  report-actor pairs, so its 9,090 ms recurrence supplies only one possible
  distinct gap. The source interval is still 10,000 ms. Flooring a
  hypothetical `10000 / 1.10` is compatible with that gap, but the actor's
  speed, any intervening changes, and a game-wide formula are unverified.
  Fiona's evidence does not establish Tesla's timing.
- The configured internal cooldown is 9,090 ms after a release. This is
  an Alpha estimate assuming the opening speed remains relevant, not a
  finding about the original game. A release-verification sample needs
  independent exact ordered repeats on the same carry and explicit speed, an
  audit of speed changes and resets, and a same-branch control.

V4, the fixed synthetic lab, and the shared Fit model are not changed. The
EW10+ tactic, lower-star variants, EMP, normal-attack projectile behavior,
rear-target fallback and real-game accuracy are outside this change.
