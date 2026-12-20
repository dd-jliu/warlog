# V4.1 Alpha: Adam's team-defense window

Scope: regular gold Adam **50022 / 502255 / 5022550 → 502272**, exclusive weapon Lv.10–30 and exactly observed skill levels. The team defense marker already exists. Its current nominal 18,754 ms is replaced with `7000 + 60 × carried skill level`, only for the existing application. The same stat 75251=.10, recipients, selection draws, placement, first/repeat clocks, and existing effective-state math are preserved. No raw report ID or player identity qualifies a selected lineup.

An observed tactic level also has to fit the carried weapon. The generated
[`weaponSkillCaps`](../src/dict/weaponcaps.js) comes from
`lw_hero_unique_weapon.skill_level` for the first three skills. EW10 admits
Lv.33 but not Lv.36; EW29 cannot carry Lv.40, while EW30 can. A contradictory
pair retains the current unadjusted Alpha behavior and emits no duration
note. This does not reject the selected lineup, clamp its recorded level,
or change the independent Spike Armor recipient rule.

| Tactic level | Source time after application | Strict old regular-recipient entries | Explicit mode 8 subset |
| --- | ---: | ---: | ---: |
| 26 | 8,560 ms | 23 / 23 | — |
| 33 | 8,980 ms | 76 / 76 | 24 / 24 |
| 36 | 9,160 ms | 224 / 224 | 114 / 114 |
| 37 | 9,220 ms | 211 / 211 | 112 / 112 |
| 40 | 9,400 ms | 18 / 18 | 10 / 10 |
| Total | — | **552 / 552** | **260 / 260** |

Previously exposed fixed old-67 manifest; 128 ordered parent/application packets, 49 qualifying sources by report-side, no match to stock 18,754 ms. The explicit mode 8 subset has 64 packets and 17 sources. Excludes 92 nonregular addresses; no new, sealed or held-out files, victory direction, HP, or damage fields. The new script looks only at original typed owners/carries and exact allied P1 addresses/ordered P3 typed marker; timestamp and skill levels are actual fields, not mined by closeness. Its unsigned identity values are used to reject duplicate inputs and never printed. This is post-application duration, not a reconstruction of application: observed P1→P3 varies from 0 to 450 ms, so the existing model's application time is not declared accurate. Covered levels came from mixed exposed modes; no whole-battle or holdout improvement is claimed.

Pinned source: `lw_hero_skill` SHA-256 `8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5`; `lw_hero_skill_effect_pvp` `5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a`; `lw_buff` `9c52e9374da41f516d161c3c13b1e53b4af847938df9497eb8dc8b21869601d8`; `lw_hero_unique_weapon` `edf10249df323a79e5d7619d2c0aade9a292057ffb63e5498a09d003cbfd20bc`. Among 1967 PvP effect rows, only `5022550` writes `502272`; only tactic `502255` references that effect row. `502225` has three source writers (base, sibling rank and this weapon tactic) and different live/static roles. The Type-8 Counter Defense `502255`, its reaction, reset/overlap, the EW30 `502290` trigger, and `502225` Spike Armor are not changed. The 1.0.328 formula is not extrapolated to unobserved skill levels.

## Reproduce

`node scripts/audit-v41-adam-team-defense-clock.mjs OLD_MANIFEST.json 6fb09a545f191505f2a57b04d971085fb4ba77ecb182a36e9d833ad0e972109b`: anonymous receipt reproduced twice, SHA-256 `d2debfeca88d227c1fc558097431b7c402e55e1a6a6e6c3081717de3a10c63b1`. Incorrect manifest argument is refused before opening any BIN.

`node --test tests/audit-v41-adam-team-defense-clock.node.mjs tests/sim41-adam-team-defense-window.node.mjs tests/simulator-progress.node.mjs`: strict synthetic wire guards, actual native before/at/after observations, plain selected engine, and zh/en/de. Lv.26 detached test cuts off at 17.650 s and resumes on the unchanged 18.180 s cast. The plain selected path (no report ID, four fixed seeds) first changes a hit at 18.000 s, including 5677.59→5736.52 on seed 1397; both use the same event sequence. Lv.37 regular uninterrupted refreshes are identical in the selected fixture, and a detached missing-refresh control verifies cutoff at 18.310 s. Buffs-off parity, V4 defaults, and 19-run public sync/async match. Sarah, Scarlett and McGregor retain their own active rules. V4 stock engine SHA-256 `e5b6808569e962e5a3d048145de028b72bb5ef92f6df4a44c81fe8a64ac7cff3`; no Fit or shared deployment change from this patch.
