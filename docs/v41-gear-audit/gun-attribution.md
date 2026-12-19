# Gun attribution and the fitted tier proxy

**Repository `eb9d2ed`; client tables 1.0.328.** [The source inventory](../V41-GEAR-GUN-AUDIT.md) covers 21 guns, 606 base-level links and 225 promotion links. The pinned extractor regenerates the [matrix](../gear-audit/gun-matrix.json) byte-for-byte. This follow-up adds no simulator rule, stat recalculation, Fit or release.

## What the gun rows distinguish

- All six gold and three red gun IDs have identical resolved values in all 41 base-level rows and 25 base-promotion rows. The five promotion milestone effects also match. Red versus gold differs at level 10 and 30: each red link is outgoing crit chance `50011 .025`, each gold link is attack `50008 +250`. Level 20 and 40 links match. This compares exact links, not totals or legal gold/red equipment at every code. It does not show that the milestone bonuses are accumulated, replaced, or independent of the base rows.
- Within each lower quality the resolved base/level curves also match. The army-coded purple variants have an orphan P10 monster-damage link absent on ordinary purple variants. No ordinary purple promotion track or PvP modifier follows from it. Red names or raw army codes do not change a hero's damage type or counter relation.
- Use numeric level milestones and promotion codes as separate source axes. The base-level link keys are **1 through cap+1**, including a single row for non-upgradable items. The slot, item, cap and raw rows are known; the exact client accessor between report `equipLv` and the base array and the stacking rule are not verified. Do not equate key 41 with Lv41 or apply an assumed `equipLv + 1`. The pinned `HeroEquipInfoProto` writer elides scalar zero for `equipLv` and `promote`; only at trusted, typed decode is a missing scalar compatible with that wire default. Missing in an arbitrary saved JSON is not the same proof.

## What the report actually attributes

A regular `LwBattleUnit` carries equipment in `equipInfos` and opening effects in `BattleEffectInfo`. That effect message has `effectId`, float `value`, and optional repeated `reasons`; each reason has an integer `reason` and float `value`. Warlog preserves reasons through decoding and `toPlayer` but the simulator reads the aggregate effect value. The schema provides **no verified per-item join** from a reason to a gun, level, slot or promotion; do not assume reason codes, sum them, or substitute them for final stats. The synthetic fixture deliberately uses arbitrary reason codes and a sum that disagrees with the aggregate.

| Gun effect | Existing behavior and limit |
|---|---|
| `50008` wearer attack points; `50010` wearer defense points | The tile does not grant these. Warlog uses the wearer's reported final `50015` attack and `50017` defense. Their gear share is not independently known. |
| `50011` outgoing crit chance | Uses the caster's imported aggregate, clamped to 0–1, with incoming reductions handled on the target. No extra crit chance is inferred from the current gun. |
| `50151` outgoing counter damage, P25 link .10 | Uses the caster-side imported aggregate only when that caster has the advantage over that recipient's hero type. Do not add a second .10 from the item. |
| `75150` wearer attack boost; `75953` damage to monsters | No separate opening gun application. A live `75150` skill buff is a different source. `75953` is not a PvP hit modifier. |
| Outgoing crit **damage** `50012`, incoming crit `50153`/`50154`, typed damage, procs | None linked by these gun rows. The engine can read some aggregate fields for other sources; absence on the gun is not absence from the hero. |

## Controlled fitted-tier effect

A single noncritical Morrison `502005` hit with identical hero attributes, fixed seed and no buffs/shields gave equal damage for red gun IDs `510100`, `520100`, `530100` on either side while the fitted scale was off. With the scale on and the same positive side powers, changing **only the target's** gun from `520100`/`530100` to `510100` (all Lv40/P25) changed modeled first-hit damage from **7407.337 to 7667.332** (+3.51%) in both engines. Changing only the caster gun did not change it. `gearOf` assigns a top-tier term to IDs prefixed `51` and the target-side scale's coefficient for that term is positive in this unclamped fixture. This is a fitted proxy, **not** a gun-granted defensive effect or a game observation. It is not a reason to automatically change membership of a fitted feature.

## Admission for a future change

1. **Keep the original wearer distinct from the current position.** Join only to a trusted original opening from the exact selected report and original side, proving a unique regular hero ID and original unit index. Current UI position changes move the whole hero and do not move the remembered opening effects between heroes. Same hero ID on the other side is not the same original. Unknown origin, duplicate heroes, multiple items in one slot or malformed tuples abstain. Old saves do not carry the original unit index; verify with an already opened original rather than inventing a field or refetching a report for this check.
2. **Compare equipment tuples, do not infer individual contributions.** Compare every exact equipped `(slot, equipId, equipLv, promote)` to the verified original, independent of display order, using only schema-backed zero handling. On an unchanged lineup use the authoritative aggregate exactly once. On an edit without a new verified opening aggregate, leave the original aggregate in place and explicitly label the mismatch. A swap-back of identical tuples is unchanged. The fitted proxy can still see the edited tile.
3. **Require isolated evidence for a nonzero delta.** Match at least one absolute level endpoint and a level-boundary transition for an exact gun, then separately verify promotion/milestone accumulation and the authoritative before/after final effect with only this gun edited. A reason code may help only once its meaning and relationship to the gun and repeated effects have been verified. Hold other equipment, mode, tech, heroes and buffs constant. Missing, duplicate or conflicted evidence leaves stat changes off. Verify outgoing crit chance and conditional caster-side counter separately; never grant a physical/energy modifier from a gun name or apply item effects twice.

Suggested localized UI labels: **“Original combat stats”** when verified unchanged; **“Equipment changed. Damage still uses the original combat stats; the model's gear correction can also change.”** when edited without verified new stats; **“Equipment source not verified”** otherwise. In developer diagnostics label the tier signal **“Fitted target-side gear correction (ID prefix 51)”**, not “red gear resistance,” “gun bonus,” or “updated hero stats.”

```sh
node --test tests/sim41-gun-gear-audit.node.mjs tests/v41-gun-wearer-provenance.node.mjs
```
