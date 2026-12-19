# Chip: exact authored ranks and reconstruction boundaries

Pinned source: Last War 1.0.328 with extended Lua values decoded. Baseline: Warlog `eb9d2ed`. The [exact source matrix](chip.json) covers all 21 worn chip IDs: 606 literal base links, 54 level milestone links, 225 promotion-base links, 48 promotion milestone links, 299 referenced attribute rows and three explicit conversion pointers. It extends the [prior boundary summary](../V41-GEAR-CHIP-AUDIT.md); it is not a gear-stat or damage reconstruction. Drone skill chips are not in slot 3.

| Quality / series | Exact worn chip IDs | Current cap / literal base key range | Authored bonus paths |
|---|---|---|---|
| 2 / M2 | 110300, 120300, 130300 | No current upgrade row / key 1 | No milestones; base HP only |
| 3 / M3 | 210300, 220300, 230300 | 15 / 1–16 | No milestones; base HP only |
| 4 / M4 basic variants | 310300, 320300, 330300 | 30 / 1–31 | Each level 10/20/30: `10001 → 75953 +.02`, monster damage only |
| 4 / M4 alternate variants | 311300, 321300, 331300 | 30 / 1–31 | Same level additions plus authored promotion code 10 → `10001`; no promotion-base rows |
| 5 / M5 basic variants | 410300, 420300, 430300 | 40 / 1–41 | Level 10/30: `20005 → 50008 +250`; level 20/40: `20007 → 76057 +.02`. Promotion-base keys 1–25. Each explicitly points `[25,510300]`. |
| 5 / M5 alternate variants | 411300, 421300, 431300 | 40 / 1–41 | Same M5 level and promotion bonuses; no explicit conversion pointer |
| 6 / M6 | 510300, 520300, 530300 | 40 / 1–41 | Level 10/20/30/40: `20001 → 50011 +.025` outgoing crit chance. Promotion-base keys 1–25. No further conversion pointer. |

All nine M5/M6 rows link the same promotion additions: `5/15 → 20009` (+750 attack input), `10/20 → 20013` (+.04 all-type resistance), `25 → 20016` (+.05 conditional incoming `50152`). The nominal +.08 from the two promotion milestones is not the final chip value; base rows can independently contain `76057=.06`. Do not sum the level path, promotion-base path, and both milestone paths without evidence of actual replacement and stacking. All 299 source rows are recorded rather than deduplicating variant identities by apparent equal endpoint values.

The base keys are literal indices. This source gives a current level cap and row order, not a decoded mapping from saved `equipLv` to an array key. Generic promotion-cost rows 0–25 do not make every item/code combination obtainable. Purple specialized rows that carry a code-10 addition are not thereby a proven ordinary promotion path. The current caps are not the old slot-3 upgrade table, and neither the pinned equipment row nor the saved gear shape establishes a separate awakening value.

## Runtime support mask

Safe now: exact source lookup and audit, preserve the saved finalized hero and opening effects, and leave the existing fitted gear covariates as they were trained. **No item-local delta is supported for any rank.**

| Source effect | Current behavior and reason to hold reconstruction |
|---|---|
| `50005` HP / `50008` attack | Item inputs. The sim uses saved opening HP and final attack `50015`. Raw increments are not independent final-HP or final-attack changes. |
| `75150` attack percent | The opening gear contribution is not read separately. A temporary `75150` skill buff uses a separate reader; it is not a second chip grant. |
| `50011` outgoing crit chance | Reads the saved wearer total, not a fresh item grant. Not incoming crit chance `50153` or incoming crit damage `50154`. |
| `76057` all-type resistance | Reads one saved incoming field only with fitted scaling and positive powers on both sides. Unclamped contribution is `(1 - value)^0.7677767672`. Neither the game stacking nor a post-swap delta follows from this coefficient. |
| `75953` outgoing monster damage | No PvP consumer or grant. Its purple level and alternate promotion effects cannot become PvP multipliers. |
| `50152` type-conditional incoming reduction | No active reader. Never add to all resistance, crit mitigation, or the attacker's `50151` outgoing counter boost. |

Equip moves currently change saved gear rows and fitted `gearLevel/gearPromote/gearTier` covariates, not hero attribute ownership. All 831 synthetic base/promotion row fixtures preserved HP, attack, crit and resistance with unchanged inputs. Fitted `gearTier` still counts prefix `51` only; giving equal quality-6 variants an equal new covariate changes the trained input and is separate work. The preferred first reconstruction gate is one paired wearer/edit with admitted item IDs and levels, exact changed opening fields with units and provenance, and a negative comparison that already includes the bonus in its final stat. Do not use a rank boundary as a substitute for that evidence.

## Detached `50152` direction and denominator

Effect name `effect_number_name_50152` links to game help `tech_special_desc_012`. The pinned EN, ZH and DE texts agree: the **defender must have the troop-type advantage over the attacking unit**, and the help names 20% base damage reduction. This is separate from the neighboring `50151` offensive benefit for an advantaged attacker. Eligible incoming directions: Missile→Tank, Aircraft→Missile, Tank→Aircraft. Reverse, same-type and untyped support are not positive controls. In particular Aircraft→Tank does not protect Tank Kimberly through this chip effect.

The colocated test runs 48 eligible and 96 reverse or same-type synthetic cases across both public engine choices, both damage categories, with and without fitted scaling, in both orientations. Exact saved `.05` and its binary32 equivalent produce identical output to absence. Putting it on the attacker instead also does nothing. This demonstrates the missing reader, not the game's exact fraction or shield ordering.

The help describes a separate calculation, but that wording does not discriminate two combinations with the base cut: for an isolated raw hit of 1, base cut .20 and exact chip value .05, a separate factor gives `.80 × .95 = .76`; extending the same base cut gives `.80 - .05 = .75`. Relative to existing .80 these are .95 and .9375, respectively. Test-only arithmetic compares them at fixed inputs, never picks one as production behavior.

The stock denominator in `counterOver` is `1 - c·p`, where `c` is the **model's** base cut and `p` is the sampled share of the skill's noncritical hits where defender counters attacker. Existing damage ratios were measured from realized noncritical hits. If they already include chip effects, multiplying the live forecast without accounting for the reference sample can reapply part of the old cut. Let `I` be the eligible direction indicator and `q = E[I·x]` for sampled defender field `x=50152`. The joined reference mean would be `1 - c·p - (1-c)·q` for the separate multiplier, or `1 - c·p - q` for the uncapped additive hypothesis. Multiplying two separate cohort means is not generally equivalent. The existing per-skill tables do not store `q` or an eligible assigned target's typed provenance. Even a joined mean only preserves that defined mean, not the measured median or fit accuracy.

**Release gate:** do not enable either formula or reconstruct a new item bonus from a saved item ID. An authorized comparison needs the same supported skill/attacker and matched typed defenders with explicit opening 50152 on and off, actual final DEF/resistance/power and gear changes recorded, and linked gross noncrit impact separate from shield/HP settlement. Include reverse/same-type negatives; a promotion change alone may alter several baseline attributes. For a fitted-engine change, independently resolve the reference hit cohort and evaluate the separate and additive alternatives before choosing an admission rule. No reports, Fit, runtime files, or deployment were changed by this audit.

```sh
python3 tools/dict/audit_v41_chip_gear_source.py --lua-dir "$LUA_DIR" \
  --json-dir "$JSON_DIR" --en "$EN_JSON" > /tmp/warlog-chip-source.json
cmp /tmp/warlog-chip-source.json docs/v41-gear-audit/chip.json
node --test tests/v41-chip-full-ranks.node.mjs tests/gear-chip-audit.node.mjs
```
