# Chip slot: source coverage and simulator boundaries

Evidence state: **source verified; item stacking and post-swap stat reconstruction not verified.** Source is the local extracted 1.0.328 game table, not a live game test. The complete detached `V41-GEAR-CHIP-MATRIX.json` enumerates the 21 items and their audited level, promotion and milestone boundaries. It contains selected named fields, not copies of raw game table rows. JSON extraction alone omits extension indices needed for several chip rows. Scope is slot 3 worn equipment, excluding drone skill chips.

| Quality / chip family | Exact IDs | Ordinary level span | Additional level entries | Promotion / conversion entries |
|---|---|---|---|---|
| 2 / M2 | 110300, 120300, 130300 | 0 only, no upgrade row | None; baseline 1215 Hero HP (50005) | None in these item rows |
| 3 / M3 | 210300, 220300, 230300 | 0–15 | Hero HP (50005), no separate milestones | None |
| 4 / M4 Jackal | 310300, 311300, 320300, 321300, 330300, 331300 | 0–30 | Baseline HP, Attack (50008), monster-only damage (75953); +.02 75953 entries at 10/20/30 | Only 311300/321300/331300 have a promotion-addition entry, at code 10: .02 75953. No separate promotion baseline or conversion pointer. |
| 5 / M5 Hunter | 410300, 411300, 420300, 421300, 430300, 431300 | 0–40 | +250 50008 at level 10/30, +.02 all resistance (76057) at 20/40 | 1–25 baseline rows plus the five promotion milestones below. Only 410300/420300/430300 have an explicit raw conversion pointer, each [25, 510300]; do not infer which deployed variant selector runs. |
| 6 / M6 Athena’s Crown | 510300, 520300, 530300 | 0–40 | +.025 wearer’s outgoing Crit Rate (50011) at 10/20/30/40 | 1–25 baseline rows, same five promotion milestones, no further target pointer in these rows. No separate awakening field is present in the pinned item schema. |

## M5/M6 exact promotion distinction

- 5: Hero Attack (50008) +750.
- 10: Resistance to all Damage Types (76057) +.04.
- 15: Hero Attack (50008) +750.
- 20: Resistance to all Damage Types (76057) +.04.
- 25: Reduce Damage When Countering Enemies (50152) +.05, on damage **received** by the wearer when the wearer counters the attacker. It is not incoming crit chance, crit damage, a universal incoming 5% cut, or an outgoing damage buff. The direction is from the effect's named condition, not verification of the game stacking algorithm.

The two .04 source promotion grants explain a nominal +8 points; they are not the total of the item or a proof of 0.92× final damage. For comparison, the level-40 baseline row independently lists 76057=.06, 75150=.075, HP=37626.23, Attack=1791.73. The promotion-25 baseline row independently lists 76057=.06, 75150=.075, HP=112871.96, Attack=5374.86. Preserve the two baseline paths and milestone lists separately. No proven consumer says which entries replace, accumulate, or cap. The .025 level entries refer to outgoing crit chance on the wearer and must not go into 50153/50154.

## Simulator, pinned 6775c89

- Unchanged lineup: keep recorded final HP, 50015 Attack, 50011 outgoing Crit Rate, 76057 all resistance and other snapshot effects. Source 50008 and 75150 are not an invitation to add those values over recorded final Attack.
- Same-slot swap: `swapGear` only changes gear arrays. The runtime keeps the original bearer’s HP, Attack, Crit and resistance. Generic fitted level, promotion and tier covariates move with the gear; the code does not perform item-local actor stat recalculation. Direct 50152 application was not found in either engine; it is not one of the crit or static scale readers.
- 76057 is a single recorded target feature. Unclamped, its isolated change 0→.08 applies `0.92 ^ 0.7677767671870661` (about .938×), not .92×. This is a statistical reader, not the game's exact damage rule. The target log-scale includes other effects and a .1–10 cap. No direct inference about stacking/caps in the game.
- Fitted gear tier recognises only strings starting 51, so exact source-equivalent red chip 510300 counts as tier 1 while 520300 and 530300 count as tier 0. One counted tier changes gross target scale by exp(.03449774) before clamping. This is a reproducible asymmetry, not permission to change a trained feature’s meaning without a matched validation.
- Four detached authored tests cover unchanged aggregate fields after swap, variant tier asymmetry, the fitted resistance response (physical/energy/unknown), and 50152 not being crit/resistance. No reports, outcomes, optimization or production modifications.
