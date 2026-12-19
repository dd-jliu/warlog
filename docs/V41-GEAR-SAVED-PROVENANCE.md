# Equipment levels and saved-stat provenance

**Scope:** Last War 1.0.328 table inventory; Warlog `eb9d2ed`. The four slots have complete checked source identities and independent upgrade ladders. **No nonzero old-to-new change in a wearer's final combat stats is verified.** This is separate from knowing what an item lists and which fitted features Warlog already reads.

## Catalog and ladder reconciliation

The union of the four published matrices, the checked-in `src/dict/equipment.js`, and the 1.0.328 `lw_equip` table contain exactly the same **84 IDs**. All dictionary slot, quality, icon and locale keys match. Within each slot, qualities 2–6 contain **3/3/6/6/3** rows. Match by ID and source slot, not localized name or the leading quality-like digits. The 84 IDs use only 28 name keys.

| Slot / source sheet | Items | Base level links | Level milestones | Base promotion links | Promotion milestones | Explicit P25 conversions |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 [Gun](V41-GEAR-GUN-AUDIT.md) | 21 | 606 | 54 | 225 | 48 | 3 |
| 2 [Armor](v41-gear-audit/armor.md) | 21 | 606 | 54 | 225 | 48 | 3 |
| 3 [Chip](V41-GEAR-CHIP-AUDIT.md) | 21 | 606 | 54 | 225 | 48 | 3 |
| 4 [Radar](v41-gear-audit/radar.md) | 21 | 606 | 54 | 225 | 48 | 3 |
| **Total** | **84** | **2,424** | **216** | **900** | **192** | **12** |

Each link is an item/key/attribute-row entry, not a distinct effect. The joins resolve to **1,188 distinct attribute rows**, with no unresolved links. The Gun and Armor manifests keep the literal base key; Radar labels the same sequence `level = key - 1`; Chip keeps the cap, promotion range and milestones but not each intermediate base row ID. Counting the pinned tables reconciles all four without treating any listed milestone as an applied effect.

- **Level:** match the current `lw_equip_upgrade` row by `(slot, quality, army_type)`. Quality 2 has one base key and no matching current upgrade rule. Qualities 3/4/5/6 have limits 15/30/40/40; the raw base keys run `1..cap+1` and upgrade-cost keys run `1..cap`. For all 2,424 base links, the linked attribute ID ends in `key - 1`. This strongly supports zero-based labels for the *source axis*, but no available game accessor verifies that a live `equipLv` loads `basic_attributes[equipLv + 1]`, or how it combines that row with level and promotion bonuses. Level milestones are a separate map with keys 10/20/30/40 where authored.
- **Promotion:** the generic cost table has explicit input levels 0–25, with row ID one greater than input level and no next cost at 25. Quality-5/6 item rows independently link promotion base keys 1–25, whose attribute IDs end in the key; additional milestones are at 5/10/15/20/25. Code 0 is not a linked promotion base row. Exactly three quality-4 IDs per slot contain an isolated P10 milestone but no base promotion track. Do not infer legal P10 states or legal lower-red states from those rows. Each slot has exactly three explicit standard-gold P25 replacements, to its `51`-prefix red ID; no other conversion is implied.
- **Variants:** the three red IDs in each slot share all four source ladders; this does not merge their identities or prove that their army eligibility is identical. Some standard gold variants use different attribute IDs with equal vectors. Source equality is not automatic engine parity: the current fitted feature counts only IDs prefixed `51`, not `52`/`53`. Nothing here redefines that fitted feature.

## Player data pipeline and support mask

`HeroEquipInfoProto` has exactly `equipId` (#1), `equipLv` (#2), and `promote` (#3), with no separate equipment awakening or effect fields. Warlog keeps the three values separate; the squad display prints the reported `equipLv` directly when present. Simulator gear tiles show pips from `floor(promote / 5)`, clamped to 0–5, not a resolved base stat; the squad history also uses the tier remainder `promote % 5`. For example, 24 and 25 correspond arithmetically to four stars/tier four and five stars/tier zero. Unchanged display and zero pips do not distinguish omitted promotion from an explicit zero.

`read.js` takes each actor's gear from `LwBattleUnit.equipInfos` (#11), aggregate effects from #6, and the saved starting HP from #9 with #7 `maxHp` fallback. `BattleEffectInfo` itself has an effect ID, value, and optional repeated `reasons`; each reason only has a float value and an integer reason code. Neither the wire structure nor its checked consumers define the reason code as an item ID, slot, level or promotion. The available client declarations describe serialization, not reason attribution or a stacking formula. The parser and `toPlayer` **preserve** nested reasons if present; JSON/IndexedDB snapshots retain them as data. No claim is made about population or completeness in real saves. The separate `HeroEffectProto` used by hero-info metadata has only effect ID and value.

| Evidence available | What can be used | What remains held |
| --- | --- | --- |
| Exact source ID and source level/promotion key | Inspect cap, linked row, and exact authored milestone; no missing-to-zero conversion. | Runtime lookup, legal loadout and sum of accompanying effects. |
| Unchanged saved wearer | Continue using saved HP and final Attack 50015, Defense 50017, crit 50011/50012, and other imported fields. Preserve omissions separately from explicit zero at audit boundary. | Adding item 50005/50008/50010 or percentage boosts to already-final values. |
| An edited same-slot gear tuple | Show the change and recompute only the *existing* model's target-side level, promotion and prefix-count covariates. | Reassigning HP, attack, defense, crit, resistance or battle power to match the tiles; any game stat prediction. |
| Source or saved mitigation effect | Identify 76058 physical (Armor), 76059 energy (Radar), 76057 all (Chip), incoming chance 50153 (Armor P25), incoming damage 50154 (Radar P25), and outgoing conditional 50151 (Gun P25) with distinct semantics. Current readers consume saved aggregates, not raw tile milestones. | Literal or stacked equipment damage multiplier. Chip P25 50152 is conditional incoming reduction when the wearer counters the attacker and has no current direct V4/V4.1 consumer. |
| Unknown/ambiguous ID or stage, incomplete effect attribution | Preserve known metadata and hold. | Inferring missing zeros, treating aliased items as interchangeable, or selecting a nearby row by name. |

`swapGear` only moves equipment rows and sorts slots; the simulator edits a copy and the original saved player remains intact. `restoreSimulationInputs` matches the same report-side/hero IDs and fills only specified missing simulation inputs; for regular heroes this is soldiers, not replacement HP, Attack, gear or effect breakdown. It cannot turn the untouched opening statistics into authoritative statistics for a different loadout. V4 and V4.1 start with the same `lineUp4` opening-stat and fitted scale inputs.

## Why a reversible round trip is not enough

An identical exact tuple is a genuine no-op; moving equipment back also restores the original metadata. Neither proves a nonzero combat change. Even if an old item provided .10 resistance and a replacement provided .20 in isolation, a recorded .40 total is compatible with additive stacking (new total .50) and remaining-share multiplication (new total about .467). Both can round-trip to .40. Without an independently verified aggregation and item-to-wearer mapping, neither an exact level match nor a reverse operation validates the new total.

Admission requires either a trusted final opening snapshot for the **same wearer and the new exact loadout**, with other stats/context and missing fields accounted for, or evidence that binds both the old and new item terms to the same wearer and final field and validates the ordering, caps and rounding. An isolated same-wearer below/at/above boundary pair, an unchanged/no-op, swap-back, and damage-type / crit negatives should precede any release. A separate verified 50152 condition must not be baked into universal mitigation. No new or sealed report, account, model fit or production state was read or changed.

## Reproduce

Run `node --test tests/v41-gear-saved-provenance.node.mjs` for a completely synthetic wire→saved→swap/restore→compiled-input check. The four source sheets are linked above. Decode the pinned Lua tables with the companion JSON schemas; compare each ID, each literal key→attribute reference and each milestone to the matching sheet where present. The key names are `basic_attributes`, `addition_attributes`, `basic_attributes_promote` and `addition_attributes__promote`. The checked-in schema SHA-256 is `890281964af91f8182bc1fe290be1fcbf756aacae05e3aa7c145ccd60f6d779b`.

| Source table | Lua data SHA-256 | JSON schema SHA-256 |
| --- | --- | --- |
| `lw_equip` | `0773705733d25685be4793bf02c5e82e3e7d74fc45baedbbec71ff1ba7c5e4a0` | `cd50d76467fb7c5cf2356670592b4d0893391a4b9f9ee7afc0754990b0d728d2` |
| `lw_equip_attribute` | `641fe25efe00ce844f4a4e62e617b00ef390b29856e07e0fc0ac9378d1f95f4a` | `f6be7ee71bac390ebece30a015808d6a1d493d207ff3e1b12fb9bd5a42f2973f` |
| `lw_equip_upgrade` | `2786d490a64cb049791395d529f580a278d3974cc53999b14fde884bfc7c0444` | `663eb51c772ec8601b878262832f21c80aeae6b0cb6b7a644a5deb75f28d8cda` |
| `lw_equip_promote` | `cabf5fc8fa9446cfde473c16953bc31fa15ac02e92cc6222d98765a98f7360b2` | `dce8a74664833575dca3a5a2a0cd3edd104400410eff23c5e07e211d36a63be0` |
| `lw_effect_number` | `cef225a3dd8db4eafcb754960a3687d6a8a4e50080ac582695f4dcf15553e01d` | `ffd3995e8294225f979238ed4a39135527722660a5cb4c430dbda8f499f74090` |
