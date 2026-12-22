# Murphy Ironclad Barrier II: verified nominal duration

**V4.1 Alpha only; a matching opened ordinary-PvP original is required.** The current duration correction is restricted to regular Murphy `50006`, exact tactic `500655 / 5006550`, raw rank 26, and one of two exact exclusive-weapon/carried-level pairs: 15/35 or 30/40. The simulator still uses its existing recipient draw and `76051=.311` read, with no Murphy HP shield and no added Gorilla grant. Timing follows the existing 9,090 ms cast schedule. V4 and Fit are untouched.

## How the source was read

The pinned client 1.0.328 skill row stores `effect_pvp` as indirect array index 1137; the Lua value pool resolves it to `[5006550]`. PvP effect `5006550` writes `500615` and has no separate buff projectile. The buff schema defines `buff_time` as another indirect array. For `500615`, its raw index **14** resolves to **`[8000, 0]`**, not 14 seconds. The EW15 row carries tactic family `500650` and raises its level to 35. Its separate `500661 → 500640` child does not inherit the parent's duration. EW30 retains the same parent family and sets the level cap to 40. Its distinct `500662 / 500663 → 500641` branches, and `500664`, are not changed. Earlier parent ranks use other markers and durations; none are broadened by this change.

The already approved EW15 ordinary v8 original has ordered writes linked to the same exact owner/carry on both casts. Starts 9,090 / 18,180 ms and raw deadlines 17,090 / 26,180 ms each give +8,000 ms on all six original recipients. This is a repeat in one lineage, not twelve independent samples. It supports the nominal duration, not a change to recipients or effect strength. The float32 game value near .305 does not replace the incumbent .311 in this change.

The independently checked EW30/Lv40 ordinary v8 original has two strictly linked casts from the same raw-rank-26 owner. The first declaration at 9,090 ms has its parent grant at 9,354 ms (+264 ms) and a 17,354 ms deadline on six original recipients, including Gorilla. The repeat grants at its 18,180 ms declaration and ends at 26,180 ms on four regular originals. Both give +8,000 ms from the grant, with an 826 ms gap between those windows. The separate `5006630 → 500641` child grant at 9,090 ms is not the first parent grant. The repeat’s observed magnitude near .320 does not replace .311. This corrects nominal duration **when applied**, not the modeled application time, grant admission, recipient set, magnitude, or any separate exclusive-weapon effect.

## Test boundary

The detached shadow separately tests incoming physical and energy probes at duration−1 ms and at expiry, the native 1,090 ms gap when the grants stay attached to the modeled cast clocks, reapplication, and the second expiry. This synthetic gap is not the observed EW30 gap. The test keeps existing selection/RNG and a peer shield grant fixed. The generic `76051` reader still affects both probe types while active; duration-only is **not** a correction to type applicability, mitigation stacking, shield amounts, or frontline death prediction. Battle-dependent damage and shield consumption can change when a marker expires; the grant itself is unchanged.

The selected-engine test exercises synthetic parser → saved player → restored working lineup → public sync/async Alpha. Missing original, nonordinary or unknown mode/version, mismatched original/team/owner/carry, and disabled numerical buffs leave the incumbent path. It reads no replay actions or outcomes, and no new report is fetched by this feature.

Client source SHA-256: `lw_hero_skill.lua` `8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5`; `lw_hero_skill_effect_pvp.lua` `5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a`; `lw_buff.lua` `9c52e9374da41f516d161c3c13b1e53b4af847938df9497eb8dc8b21869601d8`; `lw_hero_unique_weapon.lua` `edf10249df323a79e5d7619d2c0aade9a292057ffb63e5498a09d003cbfd20bc`.

Run `node --test tests/sim41-murphy-barrier-opened.node.mjs`.


### Opened-original carry coherence

The 8-second override declines when regular rank-26 Murphy's explicitly
carried rows contradict the two verified loadout stages. In this gate, both
stages accept the tracked rank-26 normal, tactic, Stand Firm and passive
IDs (500645/500655/500625/500635). The auxiliary IDs are 500660/500661 at
EW15 and 500662/500663/500664 at EW30; Tank Specialist 500664 is not admitted
at EW15. Auxiliary/static rows use level one and levelled rows remain
bounded by the carried weapon cap. Unknown IDs, malformed levels or slot
duplicates leave native output unchanged. Optional rows may be omitted.
This is a proof boundary for the existing override, not a catalog of
every legal live-game loadout, and it does not schedule companion effects.

## Separate exact EW15/Lv35 nominal value

The duration-only change above did not alter amount. A later narrow
V4.1 change uses the exact EW15/Lv35 nominal **0.305** instead of the
pooled **0.311** for the same compiled 500615/76051 grant, only on the
verified raw rank-26 ordinary PvP original. The pinned 1.0.328
`5006550 → 500615` row has raw `lw_buff.para=76051;0.2;0.003`
([Findings §§22.5 and 30](FINDINGS.md)); the raw property uses a
one-based level, so 0.2 + 0.003 × 35 = 0.305. The already-checked
float32 writes in the first two EW15 casts agree. This is one original
lineage: a known nominal status value, not evidence that every registered
packet is reduced by 30.5% or that .305 is independently fitted.

This amount requires a separate parser-bound original noncombined-v8
receipt: exact actor, stage and intact supplied lineup and frozen
HP/carry/effect/gear projection. Missing, stale, copied, combined,
edited, nonordinary and unmatched receipts preserve the prior numerical
model; the older duration gate remains unchanged. The simulator may
reparse only bytes already in memory for this receipt; those bytes do
not upgrade another hero's receipt. The EW15 change left EW30/Lv40 at .311 and 8 seconds. A [separate EW30
amount correction](V41-MURPHY-EW30-MARKER-AMOUNT.md) now admits the
slot-2 original at .320 without changing that duration.

Own-side target pool and draws, modeled grant clock, 8-second first and
repeat expiry, shield handling and Gorilla behavior are unchanged. The
existing live 76051 reader still has no physical/energy discriminator.
The same-seed synthetic comparison keeps the existing pooled reference
and finds identical gross before, between and after the active windows.
Within either window a matched, unchanged attack to an affected target
has ratio `((1−.305)/(1−.311))^.098 ≈ 1.00085008` versus the prior
Alpha duration and amount. This measured simulator ratio is not a game
fit, and shield absorption can still respond normally to a changed gross
hit. V4 and shared Fit/model remain byte-unchanged. No real or sealed
report was opened for this change.
