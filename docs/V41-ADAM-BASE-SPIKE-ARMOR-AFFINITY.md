# Adam: who can receive the base Counter Defense damage reduction?

**V4.1 Alpha, exact base skill 502215 only.** An existing draw could grant damage reduction to another Tank or Aircraft hero. The pinned PvP skill table gives that numerical effect to a Missile ally or to Adam himself. Where we can establish the original lineup, Alpha now rejects only the ineligible write. It does not roll a replacement recipient. This corrects an existing effect; it is not a new cast, a new scheduled skill, or an observed live-game hit.

## Source and conflict resolution

Version 1.0.328 archive SHA-256: `f53659712df444fcf97f50e13ab9a6426bb3618ee258b37871f10e3a89e4486f`.

| Archive member | Anchor | SHA-256 |
| --- | --- | --- |
| lw_hero_skill.lua | Base 502215 (line 292250); effect_pvp points through extension 1666 to 5022150 (line 391560). | `8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5` |
| lw_hero_skill_effect_pvp.lua | 5022150 (line 73974); target_type extension 19 (line 112259). | `5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a` |
| lw_buff.lua | Numeric marker 502225 (line 18820), type/subtype 1/1, stat tuple 76050;0.1;0.001. | `9c52e9374da41f516d161c3c13b1e53b4af847938df9497eb8dc8b21869601d8` |

The expanded PvP row has four parallel entries. They must be joined by column, not by marker ID alone:

| Clause | Target type | Position | Count | Troop filter | Marker |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 4 | 7 | 3 | 0 | 502235 |
| 2 | 4 | 7 | 3 | 2 (Missile) | **502225** |
| 3 | 4 | 1 (self) | 1 | 0 | 502215 |
| 4 | 4 | 1 (self) | 1 | 0 | **502225** |

The compact hero row has different counts and marker IDs. Use it for skill identity and drift detection, not as the expanded PvP row. In particular, clauses 2 and 4 share the *same* numerical marker. Other Tank/Air originals cannot satisfy either clause; Adam himself remains eligible even outside the front row. This does not establish exact positional target order, fill all eligible positions, implement type-8 counter states, or change any other skill. The raw stat tuple is not a reason to reinterpret the fitted value or its units.

## Narrow runtime contract

Apply only to a saved, ordinary, non-combined v8 player-vs-player opening with a full five-regular-original side and provable identity for the formation. The selected Adam must match the opened wire: rank 26, explicit zero exclusive weapon and awakening, exact base slot 2 at level 30, no mixed slot families and no observed tactic-speed field. The model/compiled cast must still match the pinned shape. Unproved, edited, expired, unknown-type, non-original, exclusive-weapon and differently shaped cases retain the previous behavior. This is intentionally conservative, not a rule forbidding Adam from playing alongside Gorilla.

After the existing draw, skip only the new 502225 write to a proven non-self regular Tank/Air. Do not select again or erase an older grant. Preserve Adam's own result, Missile recipients, target pool, RNG draws, cast clock (first 9.090 s; repeat 10 s), fitted magnitude (.11), and fitted duration (16.954 s). Default V4 and Fit are unchanged. The localized note is emitted only when at least one actual write was suppressed; it does not pretend the battle report confirmed the rule. Other source effects and an exact self/positional scheduler remain separate questions.

## Reproducible checks

`node --test tests/sim41-adam-base-affinity.node.mjs` uses constructed openings and a controlled before/after incoming hit; it checks actual downstream damage, previous stronger writes and selected-engine boundaries, not just receipt counts. In the 32-seed, two-orientation read-only probe, two other Tank/Air originals led to 88 denied writes and 40 unchanged self writes across 64 runs. The diagnostic hit was 10,000 before the first cast in both variants; afterwards a previously protected other hero took 10,000 instead of 9,886.4465 in the controlled configuration. All-Missile controls retained full results in all 64 runs. This is simulator evidence, not historical PvP confirmation or a win-rate estimate.

`node tests/sim41-browser.smoke.mjs --adam-base` exercises cached synthetic reports, switching languages and engines without fetching a new report. It expects no note in V4 or when explicit base identity is absent.

The recipient-only change described above retained the fitted amount. A [separate nominal amount correction](FINDINGS.md#adam-magnitude-of-the-existing-base-counter-defense-mitigation-grant) now applies to an existing eligible grant when both original base skill slots are exactly level 30; the scope and lifetime of the recipient filter do not change.


## Twin-level-30 numerical grant: when mitigation ends

The original target-only change did not alter durations. On the narrower five-star base gate described above, Alpha now ends an already-granted **502225 numerical modifier** after **8,800 ms**, instead of keeping it for the fitted **16,954 ms**. This changes neither who receives the grant nor when Adam acts. It does not time the other columns of 5022150, establish the lifetime of the entire counter state, or affect exclusive-weapon variants.

Pinned 1.0.328 `lw_buff.lua`: `buff_time` is the array field mapped at line 67. The 502225 numerical row begins at 18820 and selects extension 115 at 18831. The `[7000,60]` pair is built at 50631–50635 and assigned as `vExt[115]` at 50669. At level 30: **7,000 + 60 × 30 = 8,800 ms**. The base 502215 description pair `[7,0.06]` seconds independently agrees. This is a source-table estimate, not a measured game duration. The parser does not equate every event with a grant.

The runtime proof is the same exact, already-retained, ordinary v8 base grant used for the nominal .13 amount: five original regulars, Adam rank 26, weapon and awakening explicitly zero, no observed tactic-speed field, original slots 2 and 3 both level 30, verified self or a regular Missile hero, intact fitted caster and marker identity. A mismatch in the separate duration source guard leaves the existing amount and fitted window alone as appropriate. Other skills or owners writing 502225 keep their own duration. A shortened entry ceases contributing at its deadline but keeps its original ordering position until stock cleanup, so a refresh cannot leapfrog a later marker writing the same stat.

Tests use synthetic player openings, not real battle data. `node --test tests/sim41-adam-base-affinity.node.mjs` compares the same retained .13 grant under both windows, with Adam alive/dead, across both sides and 32 seeds. It covers the inclusive expiry boundary, reselected and non-reselected allies, equal-time casts, same-marker ownership changes, and independent same-stat writers. Browser: `node tests/sim41-browser.smoke.mjs --sarah-submax` exercises the combined amount and duration note for the qualified Adam in the mixed fixture, in three languages.
