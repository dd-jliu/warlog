#!/usr/bin/env python3
"""Emit the pinned 1.0.328 slot-1 gear source matrix; no report or network I/O."""

import argparse
import hashlib
import json
import re
from collections import Counter
from pathlib import Path

from parse_skill_lua import load_table


PINS = {
    "lw_equip": (
        "0773705733d25685be4793bf02c5e82e3e7d74fc45baedbbec71ff1ba7c5e4a0",
        "cd50d76467fb7c5cf2356670592b4d0893391a4b9f9ee7afc0754990b0d728d2",
    ),
    "lw_equip_attribute": (
        "641fe25efe00ce844f4a4e62e617b00ef390b29856e07e0fc0ac9378d1f95f4a",
        "f6be7ee71bac390ebece30a015808d6a1d493d207ff3e1b12fb9bd5a42f2973f",
    ),
    "lw_equip_promote": (
        "cabf5fc8fa9446cfde473c16953bc31fa15ac02e92cc6222d98765a98f7360b2",
        "dce8a74664833575dca3a5a2a0cd3edd104400410eff23c5e07e211d36a63be0",
    ),
    "lw_equip_upgrade": (
        "2786d490a64cb049791395d529f580a278d3974cc53999b14fde884bfc7c0444",
        "663eb51c772ec8601b878262832f21c80aeae6b0cb6b7a644a5deb75f28d8cda",
    ),
    "lw_equip_upgrade_old": (
        "a899d8284feafeee3e3ffe73e77caee74130ade24bdc3405cb306d76268a17c8",
        "5016abac47e14d865d306a9c87bca832b72c6bd642a2ddebe289d178e4588c92",
    ),
    "lw_effect_number": (
        "cef225a3dd8db4eafcb754960a3687d6a8a4e50080ac582695f4dcf15553e01d",
        "ffd3995e8294225f979238ed4a39135527722660a5cb4c430dbda8f499f74090",
    ),
}
EN_PIN = "cea34a24d1fd0e70c3e6cdf604181bc53aa55df39733169886cb37add2f9072d"
BASE = "93545d6cd055e2f62ce9392b26f49e44b6219790"
GUN_IDS = (
    110100, 120100, 130100, 210100, 220100, 230100, 310100, 311100, 320100,
    321100, 330100, 331100, 410100, 411100, 420100, 421100, 430100, 431100,
    510100, 520100, 530100,
)
EFFECTS = {
    50008: ("flat attribute points", "wearer attack input", "separate from imported final attack 50015"),
    50010: ("flat attribute points", "wearer defense input", "separate from imported final defense 50017"),
    50011: ("rate fraction", "wearer outgoing crit chance", "read only from the imported aggregate"),
    50151: ("percent fraction", "wearer outgoing damage on troop-type advantage",
            "read only from the imported aggregate; requires the caster to counter the target"),
    75150: ("percent fraction", "wearer attack boost",
            "opening attribute not read separately; dynamic 75150 is a different path"),
    75953: ("percent fraction", "wearer outgoing damage against monsters only",
            "no scoped PvP consumer or grant"),
}
FIELDS = {
    "basic_attributes": "baseLevelRowsByTableKey",
    "addition_attributes": "levelMilestones",
    "basic_attributes_promote": "basePromotionRows",
    "addition_attributes__promote": "promotionMilestones",
}


def sha(value):
    return hashlib.sha256(value).hexdigest()


def read_table(lua_dir, json_dir, name):
    """Verify both files before resolving flattened Lua data and vExt."""
    lua = lua_dir / (name + ".lua")
    schema = json_dir / (name + ".json")
    raw_schema = schema.read_bytes()
    if (sha(lua.read_bytes()), sha(raw_schema)) != PINS[name]:
        raise ValueError(f"Unpinned input table: {name}")
    packed = json.loads(raw_schema)
    index = {
        spec[0]: (key[2:-1] if key.startswith("b'") else key,
                  len(spec) > 2 and bool(spec[2]))
        for key, spec in packed.get("b'index'", packed.get("index")).items()
    }
    table = load_table(lua)
    pool = table.get("vExt", {})
    return {
        key: {field: pool[cell] if indirect and cell is not None else cell
              for col, cell in row.items() if col in index
              for field, indirect in [index[col]]}
        for key, row in table["data"].items() if isinstance(row, dict)
    }


def ordered_pairs(values):
    return [[key, values[key]] for key in sorted(values)]


def inventory(tables, lang):
    gear = tables["lw_equip"]
    attributes = tables["lw_equip_attribute"]
    steps = tables["lw_equip_promote"]
    eligible = sorted(row["id"] for row in gear.values() if row.get("slot") == 1)
    if eligible != list(GUN_IDS):
        raise ValueError("Incomplete or changed slot-1 inventory")
    items, used_attributes = [], set()
    for id_ in eligible:
        row = gear[id_]
        keys = ("slot", "quality", "army_type")
        match = [r for r in tables["lw_equip_upgrade"].values()
                 if all(row[k] == r[k] for k in keys)]
        if len(match) != int(row["quality"] >= 3):
            raise ValueError(f"Ambiguous current upgrade rule: {id_}")
        upgrade = match[0] if match else None
        sources = {out: ordered_pairs(row[raw]) for raw, out in FIELDS.items()}
        for pairs in sources.values():
            used_attributes.update(v for _, v in pairs)
        cap = upgrade["highest_level"] if upgrade else None
        if [k for k, _ in sources["baseLevelRowsByTableKey"]] != list(range(1, (cap or 0) + 2)):
            raise ValueError(f"Unexpected base row keys: {id_}")
        if (row["quality"] >= 5) != bool(sources["basePromotionRows"]):
            raise ValueError(f"Unexpected promotion data: {id_}")
        transition = row["target_promote"]
        if transition and (set(transition) != {1, 2} or transition[1] != 25
                           or transition[2] not in GUN_IDS):
            raise ValueError(f"Unknown slot-1 transition: {id_}")
        quality = row["quality"]
        admission = ("UR max-level policy and account unlocks"
                     if quality == 5 else "MR tier; lower cached rows are not eligibility proof"
                     if quality == 6 else "no ordinary promotion in this source guide")
        items.append({
            "equipId": id_, "slot": row["slot"], "nameKey": row["name"], "name": lang[row["name"]],
            "rarityCode": quality, "armyTypeCode": row["army_type"],
            "unlockLevelRaw": row["unlock_level"], "isCraftRaw": row["is_craft"],
            "levelUpgradeRow": upgrade["id"] if upgrade else None, "highestLevel": cap,
            "gearAwakening": None, "promotionAdmission": admission,
            "targetPromotion": {"code": transition[1], "equipId": transition[2]} if transition else None,
            **sources,
        })
    source_values = {k: attributes[k]["effects"] for k in sorted(used_attributes)}
    observed_effect_ids = {k for a in source_values.values() for k in a}
    if observed_effect_ids != set(EFFECTS):
        raise ValueError("Unreviewed slot-1 effect ID")
    names = tables["lw_effect_number"]
    descriptions = {
        k: {
            "name": re.sub(r"<[^>]*>", "", lang[names[k]["name"]]),
            "effectTypeRaw": names[k]["type"], "unit": v[0],
            "scope": v[1], "existingEngineReader": v[2],
        } for k, v in EFFECTS.items()
    }
    if "Gear Factory reaches Lv. 20" not in lang["150010"] or "600" not in lang["item_desc_510033"]:
        raise ValueError("Unreviewed guide")
    return {
        "schema": "warlog/v41-gun-gear-source-v1", "sourceVersion": "1.0.328",
        "engineAuditCommit": BASE, "sourceConfidence": "source-only",
        "baseLevelRowKeyToWireEquipLv": None,
        "promoteHelpLocaleKeys": ["150010", "red_equip_open_plot_1", "red_equip_open_plot_2",
                                  "item_desc_510032", "item_desc_510033"],
        "sourcePins": {k: {"luaSha256": v[0], "jsonSchemaSha256": v[1]} for k, v in PINS.items()},
        "englishLocaleSha256": EN_PIN,
        "counts": {"itemIds": len(items), "referencedAttributes": len(source_values),
                   "itemCountsByQuality": dict(sorted(Counter(x["rarityCode"] for x in items).items())),
                   "levelRows": sum(len(x["baseLevelRowsByTableKey"]) for x in items),
                   "promotionRows": sum(len(x["basePromotionRows"]) for x in items)},
        "effectDefinitions": descriptions,
        "sourceAttributeRows": source_values,
        "promotionProgression": [steps[k] for k in sorted(steps)],
        "legacySlot1UpgradeRowsNotUsed": [
            [x["id"], x["quality"], x["army_type"], x["highest_level"]]
            for x in tables["lw_equip_upgrade_old"].values() if x["slot"] == 1
        ],
        "items": items,
    }


def build(lua_dir, json_dir, en):
    text = en.read_bytes()
    if sha(text) != EN_PIN:
        raise ValueError("Unpinned English locale")
    return inventory({k: read_table(lua_dir, json_dir, k) for k in PINS}, json.loads(text))


def serialize(matrix):
    # Keep one exact item or referenced row per line for reviewable diffs.
    sections = ("sourceAttributeRows", "promotionProgression", "legacySlot1UpgradeRowsNotUsed", "items")
    header = {k: v for k, v in matrix.items() if k not in sections}
    blocks = [json.dumps(header, ensure_ascii=False, indent=2)[:-2]]
    compact = lambda x: json.dumps(x, ensure_ascii=False, separators=(",", ":"))
    for name in sections:
        values = matrix[name]
        if isinstance(values, dict):
            rows = ["    " + compact(str(k)) + ": " + compact(v) for k, v in values.items()]
            blocks.append(f'  "{name}": {{\n' + ",\n".join(rows) + "\n  }")
        else:
            rows = ["    " + compact(v) for v in values]
            blocks.append(f'  "{name}": [\n' + ",\n".join(rows) + "\n  ]")
    return ",\n".join(blocks) + "\n}"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--lua-dir", type=Path, required=True)
    parser.add_argument("--json-dir", type=Path, required=True)
    parser.add_argument("--en", type=Path, required=True)
    args = parser.parse_args()
    print(serialize(build(args.lua_dir, args.json_dir, args.en)))


if __name__ == "__main__":
    main()
