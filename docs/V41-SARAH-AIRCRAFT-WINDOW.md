# V4.1 Alpha: Sarah's exact 10-second aircraft marker window

Offline implementation against `52fd5e95`. Existing measured release, recipients, magnitude and damage are preserved. No report ID, first-clock assumption, user-specific history, recalibration, or new battlefield event is used to qualify the selected lineup.

| Claim | What supports it | What changes |
| --- | --- | --- |
| The exact gold Sarah tactic `50027 / 502715` has an ally branch distinct from its enemy direct hit | Pinned 1.0.328 `lw_hero_skill` lists `5027150` and `5027151`. The PvP effect table gives action type 2, troop condition 3 and marker `502715` only to `5027150`. `5027151` is action type 1, without this marker. | The existing aircraft-only recipient filter is kept. The enemy branch keeps its existing cast clock, draw, targets, timing and damage formula. Damage may change later if an older buff has expired. |
| A positive valid `5027150 → 502715` application has a nominal +10,000 ms duration | Pinned `lw_buff` has `buff_time={10000,0}`, no change by skill level, stat `75151`. Existing exposed audit in FINDINGS §44: 71 timed packets / 311 applications, all +10,000 ms relative to application. Separate strict source/recipient audit §118 reproduces 311 +10 s marker additions. | Only the armed marker's window changes from stock 28,444 to 10,000 ms. Existing cast first/repeat clocks are 9,090 / 9,090 ms and stay that way. Same stat value, RNG draws, receiver weights, no refill, and replacement rule. |
| Eligible aircraft need not always receive a buff | §118 has 18 live address omissions; condition 5 is unverified. Buff-application delay is not proven. | This is conditional on the grant the model already makes, not a reconstruction of application, stacking, missed grants, lifetime after source death, or a full-battle accuracy claim. |

Source Lua SHAs: `lw_hero_skill` `8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5`;
`lw_hero_skill_effect_pvp` `5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a`;
`lw_buff` `9c52e9374da41f516d161c3c13b1e53b4af847938df9497eb8dc8b21869601d8`.
No raw reports were used in this implementation. The stock generator stores a median of the raw absolute expiry timestamps as `durationMs` and the live scheduler adds it to the cast time. No other effects, learned state denominators or generator outputs are altered in this patch.

## Verification

- Exact regular owner and unique exact tactic family carry only. Purple Sarah `40019`, foreign owner, duplicate/sibling carry, mismatched stat or live marker, and unknown or drifted template abstain. A raw starting effects list or historical report ID is not a requirement.
- Actual isolated scheduler: parity at 19,089 ms, then the retained 9,090 ms application expires at 19,090 ms without a refresh. When Sarah casts again at 18,180 ms both models still agree there. The fixture fixes the caster's pre-renewal death to discriminate the window; it does not certify the game's death cleanup.
- Fully stock-clock, ID-free selected lineup: both Alpha arms use the same event sequence at seeds 1397, 2137, 3929, 7907. The first changed DVA hit is 19,575 ms, 3899.78→3559.62 in the three runs where Sarah cast once and then died. A seed where Sarah died before the first tactic remains byte-identical after excluding metadata. Local synthetic result only.
- Same 19-run public sync/async result, sides A and B, unchanged V4 defaults, unchanged when buffs disabled, unchanged ordinary Sarah basic and both existing Scarlett ally routes. Simulator note and Progress in zh/en/de.
- Remaining Scarlett: `502605` first source clock 1000 and stock 1000 ms since the counter-isolated refit (item 31 phase 2; the stock was 1058 ms when this was written, §161); no strict independent start/attack-speed control. `5026150 → 502600` had a separately observed +9000 ms nominal expiry (§207) but source-conditioned shield amount/split still unknown. `502615/502635` typed mitigation lifetimes are not the shield's lifetime; `502625` is source-persistent and does not have a new validated expiry or recipient selector. None is altered by this patch.

The window change described above did not alter magnitude. A later, separate [submax Gold Sarah amount correction](FINDINGS.md#gold-sarah-level-scaling-of-airspace-supremacys-allied-attack-grant) applies only to original verified five-star base lineups; the ten-second window itself is unchanged.
