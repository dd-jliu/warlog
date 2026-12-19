# Adam Counter Defense II: exact PvP recipient ranks

**Decision:** leave the current V4.1 recipient exception confined to exact carried skill `502255`, its `5022550` PvP effect and the existing own-side `502225` Spike Armor write. Do not copy it to the other five ranks or to Adam's separate team defense, nor infer actual counterattack recipients. This is a detached, synthetic recipient audit at `22ef0f6`. No raw report, holdout, runtime or Fit change.

## Generic card vs linked PvP actions

Regular gold Adam is `50022`. The EW table replaces base group `502210` with `502250` at EW level 10 and retains that group through level 30. EW level is not skill star. The common English key `skill_desc_502250` describes squad Counter Defense and a defense increase. The compact skill dictionary preserves the generic `0/5/0` and `0/5/2` metadata at every rank. Neither can replace the effect row linked from `effect_pvp`.

All six linked effects are action type 2, friendly target type 4 on each clause, with no projectile. The triples below are the raw **position / nominal count / troop condition** fields, in the same order as the buff IDs, after expanding the Lua table's extended values. Position `1` is the self-position-coded branch; `0` is unpositioned. Troop code `2` is the Missile-filtered branch. A nominal count is not evidence that six units, a Gorilla, or a drone received it. The current model interprets the max-rank `5` branch as regular front-row only; its code does not define the game's complete eligibility, selection order or fallback.

| Carry (star) | Exact linked PvP effect | Counter-state marker | Separate team-defense marker | Spike Armor marker |
|---|---|---|---|---|
| `502250` (0) | `5022500` | `502250`: `1/1/0` | — | `502220`: `1/1/2` |
| `502251` (1) | `5022510` | `502251`: `1/1/0` | — | `502221`: `1/1/2` |
| `502252` (2) | `5022520` | `502252`: `1/1/0` | — | `502222`: `1/1/2` |
| `502253` (3) | `5022530` | `502253`: `1/1/0` | — | `502223`: `1/1/2` |
| `502254` (4) | `5022540` | `502254`: `0/6/0` | — | `502225`: `0/6/2` |
| `502255` (5) | `5022550` | `502255`: `0/6/0` | `502272`: `0/6/0` | `502225`: `5/3/2` |

The linked four-star and five-star effects share buff `502225` but **not** its positional condition or nominal count. Base effect `5022150` is a third writer of that buff, with its own clauses. The passive carry `502225` of group `502220` is not a dynamic writer. All six counter-state markers are buff type 8; `502272` and the Spike Armor markers are type 1. Seeing one of the latter does not establish a type-8 grant on the same unit. Only `5022550` links `502272`; nothing in the lapsed-window study establishes the other ranks' recipients. See [the existing team-window receipt](V41-ADAM-TEAM-DEFENSE-WINDOW.md): it is deliberately limited to typed regular `502255` recipients and excluded 92 nonregular addresses before eligibility was determined.

## Current selected engines

- **Ranks `502250–502254`:** no compiled tactic or marker write in either selection. Neither a fitting donor nor the max-star guard implements those carriers. The result is a coverage gap, not evidence that those heroes do not cast in game.
- **Rank `502255`:** V4 compiles two independent own-side writes, `502225` with draw count 2 and `502272` with count 5. No reader/writer implements the type-8 state. Alpha uses the same drawn candidates, but only grants the first marker to a drawn regular Missile in slot 1 or 2. That branch restriction checks the carried exact ID and compiled marker; it is not the separate EW-level, exact skill-level and ownership validation used for the `502272` window. It does not refill an ineligible draw. With two live Missile fronts and Adam in the rear, the second eligible front was missed in 64 of 128 mirrored synthetic schedules (64 seeds, each checked on both sides). This is not a game grant rate. A base `502215` carry remains unchanged.
- **Short selected rosters:** the numerical team marker pools by array ordinal up to the **larger of the two regular-roster lengths**. With the same two originals, Gorilla and drone, both selection paths write `502272` to the two originals and not the supports against another two-hero team. Against a five-hero opponent, both support entries take two measured regular ordinals and are written too, even though the drone is non-targetable and physically slot 7. With five original allies, the same supports do not enter. Dead but present originals get no write and do not collapse formation ordinals. With one original and either support at ordinal 2, V4 also writes `502225` to the support; Alpha's existing post-draw guard rejects it. This is a scheduler artifact, not proof either support should receive or be denied team defense in game. Do not use the historical nonregular exclusion as an in-game denial.

The detached test instruments the actual before-removal draw/write point without replacing the sampler. For each fixture the instrumented result must equal the corresponding **public selected engine** result. The ordinary suites compare both sides, a deliberately contradictory EW9 max-star carry, early-ranked missing carries, one or two eligible front originals, dead slots, supports and disabled buffs. They add no events, change no durations and inspect no damage outcomes.

```sh
node --test tests/v41-adam-ew-recipient-ranks.node.mjs \
  tests/sim41-adam-scope.node.mjs tests/sim41-adam-team-defense-window.node.mjs \
  tests/sim41-adam-spike-armor-opening.node.mjs
```

## Next discriminating evidence

Find one authorized ordinary-PvP **EW10–30 four-star `502254/5022540`** with a live regular Missile in a rear slot throughout an exact declaration/application pair. Keep the original typed caster and recipient IDs, same action ID, ordered P1 target and P3 application of buff `502225`. A linked positive rear grant refutes copying the current max-star front-only guard to this rank. An unaddressed rear, a missing P3, a death/reused slot, or a same-ID buff from `5022150` does not. Retain a same-rank non-Missile control and an exact max-rank rear/front control before generalizing.

Team support scope is a different check: use `5022550/502272` with separately typed nonregular addresses, an intact positive regular control, and unchanged original allied identities at declaration and application. Until support eligibility is established, neither aliasing to the opposing side's width nor hard-coding a sixth buff recipient provides a justified game selector. No need to fit new amounts, timers, damage or reaction triggers for either check.

Pinned 1.0.328 primary artifacts (SHA-256): `lw_hero_skill.lua` `8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5`; `lw_hero_skill_effect_pvp.lua` `5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a`; `lw_buff.lua` `9c52e9374da41f516d161c3c13b1e53b4af847938df9497eb8dc8b21869601d8`; `lw_hero_unique_weapon.lua` `edf10249df323a79e5d7619d2c0aade9a292057ffb63e5498a09d003cbfd20bc`. The separate English locale hash is `cea34a24d1fd0e70c3e6cdf604181bc53aa55df39733169886cb37add2f9072d`; its associated release was not established.
