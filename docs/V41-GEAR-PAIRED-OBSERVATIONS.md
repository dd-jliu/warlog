# Paired loadout observations: offline acceptance check

`validateGearPairedSnapshots` in `scripts/audit-v41-gear-paired-snapshot.mjs` accepts a sanitized same-wearer **before / after / restored** observation. It returns differences between supplied final opening statistics, not statistics inferred from equipment configuration. No runtime, Fit or report parser imports it.

| Input | Requirements |
| --- | --- |
| Three captures | `{before, after, restored}`, each `{captureKey, kind, context, gear, stats}`; distinct opaque capture keys, `kind: 'opening-final'`. Separate observations, not copies with changed labels. |
| Context | Same `gameBuild`, `mode`, `wearerKey`, `heroId`, `side` (0/1), regular `slot` (1–5), `level`, `rank`, `awakening`, `exclusiveLevel`, and actual `troops`. `lineupKey` identifies identical other units, positions, equipment and supporting lineup; `modifiersKey` identifies identical troop composition, research, skin, buffs and other opening modifiers. Derive those opaque keys from reviewed context, not a generic “same” flag. `statPrecision` is the same known representation in each capture. |
| Gear | Four explicit slot keys `1`–`4` (gun, armor, chip, radar). Each value is the exact `{equipId, equipLv, promote}` tuple or explicit `null` for an unchanged empty slot. Omitted values and orphan rows are not defaults. Exactly one occupied slot changes; every slot must return to the exact original tuple. |
| Final statistics | `stats`: named `hp` plus numeric effect-ID keys for explicitly observed final values. Require HP, 50015 Attack and 50017 Defense, plus the slot mask below and any other known final field supplied in any capture. No strings, missing values or item-only base points. The restored numbers must equal their original values at the capture precision. |

| Changed slot | Additional required observed fields |
| --- | --- |
| Gun | 50011 outgoing crit chance, 50012 outgoing crit damage, 50151 outgoing counter bonus |
| Armor | 76058 physical resistance, 50153 incoming crit chance, 50154 incoming crit damage control |
| Chip | 50011 outgoing crit chance, 76057 all-type resistance, 50152 incoming counter condition value |
| Radar | 76059 energy resistance, 50154 incoming crit damage, 50153 incoming crit chance control |

The pinned [source ledger](V41-GEAR-ALL-LEVELS.md) only verifies that each supplied gear label is within the exact item's independent level and promotion axes. It does not derive a base-row key or establish that a specific level/promotion combination is equipable. Capturing a different item and promotion together yields only the measured delta for the whole tuple, not independent causes.

An accepted result includes the slot, the actually changed tuple field names, and the observed `after − before` value for each checked final statistic in its original units. `hold` results never return partial deltas. A round trip is a control on the supplied data; it does not authenticate the captures, demonstrate coverage of unrevealed modifiers, or prove an item stacking rule. The operator must independently verify a genuine single edit, fixed conditions and the provenance of the final field measurements. Existing saved effects and generic fit covariates are not an observation of the changed loadout.

Synthetic examples and negative controls:

```sh
node --test tests/v41-gear-paired-snapshot.node.mjs
```
