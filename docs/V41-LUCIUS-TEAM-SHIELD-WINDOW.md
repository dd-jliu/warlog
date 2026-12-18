# V4.1 Alpha: Lucius's existing 8-second team shield

**Separate scope:** the already-released rule changes the two energy-mitigation markers `502115/502119`. This candidate only changes the lifetime of the **team shield itself**, not those two markers, the separate Shield Breaker aid, the shield amount/recipient split, the issue/arrival clock, or layer order. V4 and Fit are untouched.

| Verified source identity | Existing normalized shield window | Candidate nominal duration when the shield is applied |
| --- | ---: | ---: |
| Gold Lucius `50021`, EW10–29, `502155/5021550→502120` | 26,186 ms | 8,000 ms |
| Gold Lucius `50021`, EW30, `502165/5021650→502122` | 26,184 ms | 8,000 ms |

The 1.0.328 effect table has one shield writer per marker: `5021550` is the only one for `502120`, `5021650` the only one for `502122`. Both are type-9 shield markers with `buff_time={8000,0}`. FINDINGS §34.1 / §44 compared **1,138 existing exact team shield applications** across 220 timed packets, all nominal +8,000 ms relative to application. This is separate from the observed 3,000 ms for aid `5021451→502121` / `5021452→502123`. The current model's separate aid proxies (whose loaded windows are 21,200 / 18,715 ms) are kept exactly as before; no claim that their real trigger, recipient, time, amount or effective duration is now predicted. Multiple layers and arrival order remain game-validation questions.

The selected-lineup path shares the previously validated ownership/carry guard for the team skill, then verifies the existing native-shield template amounts and per-slot weights match that exact branch. It changes only that object's lifetime. No raw report, special preset, mode or prebattle speed is required. Invalid/competing carry, mismatched stage, unknown template and disabled shield simulation leave the old rule. If numerical buffs are turned off while shields remain on, the shield can still be handled independently.

## Verification

- Use strict exact native windows: first team shield at 9.090 s still absorbs at 17.089 s, expires at 17.090 s, and the next existing tactic at 18.180 s re-arms normally. Incoming gross damage is equal at matched clocks in both arms. Shields-off and the two already-published reduction behaviors remain unchanged.
- With another owner's pre-existing shield of 600 and incoming hits of 400, an older shield is still spent first: old absorption `400/400/400`, candidate `400/200/400`. This verifies the simulator's unchanged policy, not game priority.
- An independently authored +3 s Shield Breaker at 16.000 s is untouched. Its positive remainder protects the 18.999 s recipient and runs out at 19.000 s without being extended, removed, or copied to the team scope. At the same time the actual stock auxiliary rows keep their original, separately unverified proxy durations.
- Plain selected-lineup fixture, no evidence injected: at 18.000 s both EW10 and EW30 arms receive the same 8,195.02 gross hit. The old team shield absorbs it; the corrected team shield has expired and absorbs 0. No new issue, target or order is introduced. V4, sync/async and Fiona guarded carries as well as other released Alpha changes stay intact. All notes in zh/en/de.
- A separate fixed-old-67 opening review of Scarlett's exact gold 502605 found 18/18 ordered 1000 ms openings with 4000 ms repeated intervals, and one unscored missing first clock. However no fully eligible explicit mode 8 case remained after the conservative pre-issue hostile-address check; all 19 opening awakening fields were omitted. **Scarlett's first clock is not changed here.**

`node --test tests/sim41-lucius-team-shield-window.node.mjs tests/simulator-progress.node.mjs`

Pinned source Lua SHA-256: `lw_hero_skill` `8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5`;
`lw_hero_skill_effect_pvp` `5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a`;
`lw_buff` `9c52e9374da41f516d161c3c13b1e53b4af847938df9497eb8dc8b21869601d8`.
