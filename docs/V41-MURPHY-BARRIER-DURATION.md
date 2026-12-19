# Murphy Ironclad Barrier II: verified nominal duration

**V4.1 Alpha only; a matching opened ordinary-PvP original is required.** The current duration correction is restricted to regular Murphy `50006`, exact tactic `500655 / 5006550`, raw rank 26, exclusive weapon 15, and carried level 35. The simulator still uses its existing recipient draw and `76051=.311` read, with no Murphy HP shield and no added Gorilla grant. Timing follows the existing 9,090 ms cast schedule. V4 and Fit are untouched.

## How the source was read

The pinned client 1.0.328 skill row stores `effect_pvp` as indirect array index 1137; the Lua value pool resolves it to `[5006550]`. PvP effect `5006550` writes `500615` and has no separate buff projectile. The buff schema defines `buff_time` as another indirect array. For `500615`, its raw index **14** resolves to **`[8000, 0]`**, not 14 seconds. The EW15 row carries tactic family `500650` and raises its level to 35. Its separate `500661 → 500640` child does not inherit the parent's duration. Earlier parent ranks use other markers and durations; none are broadened by this change.

One already approved ordinary v8 original has ordered writes linked to the same exact owner/carry on both casts. Starts 9,090 / 18,180 ms and raw deadlines 17,090 / 26,180 ms each give +8,000 ms on all six original recipients. This is a repeat in one lineage, not twelve independent samples. It supports the nominal duration, not a change to recipients or effect strength. The float32 game value near .305 does not replace the incumbent .311 in this change.

## Test boundary

The detached shadow separately tests incoming physical and energy probes at duration−1 ms and at expiry, a 1,090 ms gap, the reapplication at the native next cast, and the second expiry. The test keeps existing selection/RNG and a peer shield grant fixed. The generic `76051` reader still affects both probe types while active; duration-only is **not** a correction to type applicability, mitigation stacking, shield amounts, or frontline death prediction. Battle-dependent damage and shield consumption can change when a marker expires; the grant itself is unchanged.

The selected-engine test exercises synthetic parser → saved player → restored working lineup → public sync/async Alpha. Missing original, nonordinary or unknown mode/version, mismatched original/team/owner/carry, and disabled numerical buffs leave the incumbent path. It reads no replay actions or outcomes, and no new report is fetched by this feature.

Client source SHA-256: `lw_hero_skill.lua` `8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5`; `lw_hero_skill_effect_pvp.lua` `5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a`; `lw_buff.lua` `9c52e9374da41f516d161c3c13b1e53b4af847938df9497eb8dc8b21869601d8`; `lw_hero_unique_weapon.lua` `edf10249df323a79e5d7619d2c0aade9a292057ffb63e5498a09d003cbfd20bc`.

Run `node --test tests/sim41-murphy-barrier-opened.node.mjs`.
