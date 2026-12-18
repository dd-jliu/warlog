# Gun slot source audit: Last War 1.0.328

**Decision: source inventory only.** The 21 exact slot-1 item IDs and their item-local attribute rows are known. Applying them to an edited lineup is on hold: the snapshot contains aggregate opening stats, not independently verified old and new item contributions. This audit adds no runtime rule.

The [machine matrix](gear-audit/gun-matrix.json) retains all 606 base-level links, 225 promotion links, each exact milestone, and the 298 referenced attribute rows without guessing totals. It is generated from the pinned 1.0.328 Lua tables, companion JSON schemas, and English locale. Source is separate from the current Warlog engine at `93545d6`. The catalog does not establish that every item variant can be obtained or equipped on any account.

## Exact item IDs and progression keys

| Gun ID | English source name | Quality | Raw army | Craft flag | Current max level | Base row keys | Promotion rows | Direct target link |
|---:|---|---:|---:|---:|---:|---:|---:|---|
| `110100` | M2 Light Turret | 2 | 0 | 0 | – | 1 | – | – |
| `120100` | M2 Light Turret | 2 | 0 | 0 | – | 1 | – | – |
| `130100` | M2 Light Turret | 2 | 0 | 0 | – | 1 | – | – |
| `210100` | M3 Turret | 3 | 0 | 1 | 15 | 1–16 | – | – |
| `220100` | M3 Turret | 3 | 0 | 0 | 15 | 1–16 | – | – |
| `230100` | M3 Turret | 3 | 0 | 0 | 15 | 1–16 | – | – |
| `310100` | M4-A "Destroyer" Cannon | 4 | 0 | 1 | 30 | 1–31 | – | – |
| `311100` | M4-A "Destroyer" Cannon | 4 | 1 | 0 | 30 | 1–31 | – | – |
| `320100` | M4-A "Destroyer" Cannon | 4 | 0 | 0 | 30 | 1–31 | – | – |
| `321100` | M4-A "Destroyer" Cannon | 4 | 2 | 0 | 30 | 1–31 | – | – |
| `330100` | M4-A "Destroyer" Cannon | 4 | 0 | 0 | 30 | 1–31 | – | – |
| `331100` | M4-A "Destroyer" Cannon | 4 | 3 | 0 | 30 | 1–31 | – | – |
| `410100` | M5-A "Thor" Railgun | 5 | 0 | 1 | 40 | 1–41 | 1–25 | P25→510100 |
| `411100` | M5-A "Thor" Railgun | 5 | 1 | 0 | 40 | 1–41 | 1–25 | – |
| `420100` | M5-A "Thor" Railgun | 5 | 0 | 0 | 40 | 1–41 | 1–25 | P25→510100 |
| `421100` | M5-A "Thor" Railgun | 5 | 2 | 0 | 40 | 1–41 | 1–25 | – |
| `430100` | M5-A "Thor" Railgun | 5 | 0 | 0 | 40 | 1–41 | 1–25 | P25→510100 |
| `431100` | M5-A "Thor" Railgun | 5 | 3 | 0 | 40 | 1–41 | 1–25 | – |
| `510100` | M6-A "Puma" Cannon | 6 | 0 | 0 | 40 | 1–41 | 1–25 | – |
| `520100` | M6-A "Hermes" Ballistic Missile | 6 | 2 | 0 | 40 | 1–41 | 1–25 | – |
| `530100` | M6-A "Ragnarok" Cluster Missile | 6 | 3 | 0 | 40 | 1–41 | 1–25 | – |

- Current upgrade limits come from the exact `(slot, quality, army_type)` join to `lw_equip_upgrade`, not the legacy table. Quality 2 has one base row and no current upgrade entry; the others have caps 15, 30 or 40. A dash means no corresponding row or link, not an explicit zero.
- The base-attribute arrays are keyed 1 through cap+1, whereas level milestones are keyed directly as 10, 20, 30 or 40. The available client material does not verify the accessor converting wire `equipLv` to a base row key. The matrix preserves the raw keys, does not call key 41 a legal Lv41, and does not authorize an index-1 lookup. Promotion keys are separate again: the app displays `promote / 5` as stars and the remainder as tier, and source promotion-cost rows explicitly span code 0 through 25.
- The pinned client guide (English key `150010`) describes promotion of max-level UR gear at Gear Factory Lv20, one grid per promotion, the switch from UR to MR blueprints in the fourth-star band, and the five-star MR conversion. Its opening and item notices additionally describe item Lv40 and total UR upgrade level 600 (`red_equip_open_plot_1/2`, `item_desc_510032/33`). These are client-stated prerequisites, not account-side verification.
- Standard gold IDs 410100, 420100 and 430100 explicitly link promotion code 25 to red 510100. At 24→25, the source cost includes ten units of item `7016`. The other gold and red item IDs have no matching predecessor/target link in this table. Source tables do not establish that lower MR promotion rows are valid equipped states. The three army-coded quality-4 IDs contain a raw P10 addition link with no base promotion track; the guide describes normal promotion for UR only, so the orphan SSR row is not admitted as a legal promotion.
- `army_type` is a raw item field. Code 0 must not be reverse-engineered from a name or treated as a verified restriction. Names and raw codes do not prove an equipped hero changes its troop type or damage type. None of the slot-1 item rows or the equip wire schema exposes a separate gear awakening field.

## Offensive and related source effects

| Effect | Meaning in source | Index/units | Existing Warlog use |
|---:|---|---|---|
| 50008 | Hero Attack | Flat wearer attack points | Not read from the tile; the engine reads imported final 50015. |
| 50010 | Hero Defense | Flat wearer defense points | Not read from the tile; the engine reads imported final 50017. |
| 50011 | Crit Rate | Outgoing crit-probability fraction; .025 displays as 2.5% | Uses the imported aggregate and clamps it to [0,1]. It is not incoming crit chance or crit damage. |
| 50151 | Damage Boost When Countering Enemies | Outgoing fractional bonus when the wearer has the troop-type counter advantage; .10 displays as 10% | Imported as `counterBoost` and read on the caster side only when troop types satisfy the existing counter relation. |
| 75150 | Boost Hero Attack | Wearer attack percentage field | Not read separately from the opening gear tile or opening effect list. The runtime reader for live 75150 writes is a different source. |
| 75953 | Increase Damage to Monsters | Wearer outgoing damage against monsters only; .02 displays as 2% | No new PvP consumer or grant. Do not treat it as a physical or energy multiplier. |

The slot-1 joins identify no item-local 50012 (outgoing crit damage), 50153/50154 (incoming crit), physical/energy-specific modifier, or independently scheduled proc. This is a statement about these pinned table links, not a proof about unrelated game state or future versions.

| Exact boundary | Linked value |
|---|---|
| Quality-4 level 10 / 20 / 30 | Each links 10001 → 75953 .02; monster damage only. |
| Quality-5 level 10 / 30 versus 20 / 40 | 20005 → 50008 +250 points versus 20001 → 50011 .025, respectively. |
| Quality-6 level 10 / 20 / 30 / 40 | Each links 20001 → 50011 .025. |
| Quality-5/6 promotion 5 / 15 | 20009 → 50008 +750 points. |
| Quality-5/6 promotion 10 / 20 | 20014 → 50011 .05. |
| Quality-5/6 promotion 24 versus 25 | P24 has no new milestone link; P25 links 20015 → 50151 .10. Exact P25 base row 510125 contains 50008 8062.29, 50010 1074.98, 50011 .15, and 75150 .075. |
| Gold 410100 and red 510100 base row key 41 | Attribute row 410140: 50008 2687.59, 50010 358.35, 50011 .15 and 75150 .075; keep the raw row key separate from wire level and from P25. |

No sum of previous milestone links, level rows and promotion rows is asserted to be the final stat display. Item-local units and scope are verified from the effect definitions, but stacking/rounding and whether the effect is already included in the observed aggregate remain distinct evidence gates. In particular, do not add another .10 counter term or .025 crit term on top of a verified final value.

## What a tile swap changes today

The wire `HeroEquipInfoProto` carries only `equipId`, `equipLv`, and `promote`. The ordinary report parser places those rows in `gear` and preserves the separately reported hero `effects`; the saved-lineup restoration path does not rebuild hero effects after an edit. `swapGear` checks the slot, exchanges the tiles, and sorts the equipment arrays. Synthetic tests show that the old bearer retains final attack, defense, crit probability, crit multiplier, counter boost and HP after the swap. They are not updated stats for the new gun.

The fitted **target-side** scale still sees total gear level, promotion and a top-tier term. Its present definition counts IDs prefixed `51` only: `510100` contributes one, but equally capped quality-6 `520100` and `530100` contribute zero. This is a finding about the existing fitted feature, not a recommendation to change its membership or use it as an item-stat formula. A swap can change that feature without correcting the offensive attributes. Do not add a second item term or widen the fitted feature by inference.

## Reproduce and qualify a future change

```sh
PYTHONDONTWRITEBYTECODE=1 python3 tools/dict/audit_v41_gun_gear_source.py \
  --lua-dir "$LUA_DIR" --json-dir "$JSON_DIR" --en "$EN_JSON" > /tmp/warlog-gun-matrix.json
cmp /tmp/warlog-gun-matrix.json docs/gear-audit/gun-matrix.json
node --test tests/sim41-gun-gear-audit.node.mjs
```

The repro rejects table or locale drift. No report, private path, or source archive is included. Source definitions and synthetic engine behavior are verified separately. Before changing the model, obtain authorized paired opening stats for the same wearer and configuration with only an exact gun changed, match the source row accessor and contributions, and validate caster/target type and crit boundaries without double counting. Keep saved pre-swap values intact until there is sufficient evidence to reconcile the new lineup.
