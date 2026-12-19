#!/usr/bin/env python3
"""Inventory the pinned slot-3 authored links, not the game's runtime stat formula."""
import argparse
import collections
import json
from pathlib import Path
import re

from audit_v41_gun_gear_source import EN_PIN, FIELDS, PINS, ordered_pairs, read_table, sha

BASE = "eb9d2ed"
SLOT = 3
IDS = (
    110300,120300,130300,210300,220300,230300,
    310300,311300,320300,321300,330300,331300,
    410300,411300,420300,421300,430300,431300,510300,520300,530300,
)
TRANSITIONS = {410300:510300,420300:510300,430300:510300}
LEVEL_ADDITIONS = {
    2:[], 3:[], 4:[[n,10001] for n in (10,20,30)],
    5:[[10,20005],[20,20007],[30,20005],[40,20007]],
    6:[[n,20001] for n in (10,20,30,40)],
}
PROMOTION_UR_MR = [[5,20009],[10,20013],[15,20009],[20,20013],[25,20016]]
EFFECTS = {
    50005: ("wearer HP input", "saved start HP is separate; no item-to-final-HP delta"),
    50008: ("wearer attack input", "saved final attack 50015 is separate; no item-to-final-attack delta"),
    50011: ("wearer outgoing crit chance", "read only from the saved final 50011 field"),
    50152: ("incoming damage only when the wearer counters the attacker",
            "no reader; keep detached counter-cohort comparison only"),
    75150: ("wearer attack percentage input", "not read as separate opening bonus; dynamic 75150 is different"),
    75953: ("wearer outgoing damage against monsters", "no PvP consumer or grant"),
    76057: ("wearer incoming all-type resistance", "saved aggregate only in fitted target scaling"),
}


def require(ok, label):
    if not ok:
        raise ValueError(f"Unreviewed slot-3 source: {label}")


def inventory(tables, lang):
    gear = tables["lw_equip"]
    attrs = tables["lw_equip_attribute"]
    ids = tuple(sorted(k for k, row in gear.items() if row.get("slot")==SLOT))
    require(ids==IDS, "item inventory")
    items, used, counts = [], set(), collections.Counter()
    for item in ids:
        row=gear[item]
        quality=row["quality"]
        rules = [r for r in tables["lw_equip_upgrade"].values()
                 if all(row[k]==r[k] for k in ("slot","quality","army_type"))]
        require(len(rules)==int(quality>=3), f"{item} current upgrade identity")
        rule=rules[0] if rules else None
        cap=rule["highest_level"] if rule else None
        require(cap=={2:None,3:15,4:30,5:40,6:40}[quality], f"{item} current cap")
        refs = {out:ordered_pairs(row[raw]) for raw,out in FIELDS.items()}
        for name,pairs in refs.items():
            counts[name]+=len(pairs)
            used.update(attr for _,attr in pairs)
        require([i for i,_ in refs["baseLevelRowsByTableKey"]]==list(range(1,(cap or 0)+2)),
                f"{item} base indices")
        require(refs["levelMilestones"]==LEVEL_ADDITIONS[quality], f"{item} level milestones")
        require([i for i,_ in refs["basePromotionRows"]]==(list(range(1,26)) if quality>=5 else []),
                f"{item} base promotion indices")
        expected_promo = PROMOTION_UR_MR if quality>=5 else [[10,10001]] if quality==4 and row["army_type"] else []
        require(refs["promotionMilestones"]==expected_promo, f"{item} promotion milestones")
        transition=row["target_promote"]
        require(transition==({1:25,2:TRANSITIONS[item]} if item in TRANSITIONS else {}), f"{item} transition")
        items.append({
            "equipId":item, "slot":SLOT, "name":lang[row["name"]], "nameKey":row["name"],
            "rarityCode":quality, "armyTypeCode":row["army_type"], "unlockLevelRaw":row["unlock_level"],
            "isCraftRaw":row["is_craft"], "levelUpgradeRow":rule["id"] if rule else None,
            "highestLevel":cap, "gearAwakening":None,
            "targetPromotion":{"code":25,"equipId":transition[2]} if transition else None,
            **refs,
        })
    source_values = {k:attrs[k]["effects"] for k in sorted(used)}
    require(set(EFFECTS)=={k for row in source_values.values() for k in row}, "allowed effect list")
    require({k:v for k,v in source_values.items() if 50152 in v}=={20016:{50152:.05}},
            "isolated conditional effect row")
    steps=tables["lw_equip_promote"]
    require([(r["id"],r["level"]) for _,r in sorted(steps.items())]==list(zip(range(1,27),range(26))),
            "generic promotion table")
    names=tables["lw_effect_number"]
    require('link="tech_special_desc_012"' in lang[names[50152]["name"]] and
            "Base damage reduction starts at 20%" in lang["tech_special_desc_012"],
            "condition help")
    return {
        "schema":"warlog/v41-chip-gear-source-v1", "sourceVersion":"1.0.328", "engineAuditCommit":BASE,
        "englishLocaleSha256":EN_PIN,
        "sourcePins":{k:{"luaSha256":a,"jsonSchemaSha256":b} for k,(a,b) in PINS.items()},
        "sourceConfidence":"source-only",
        "directRuntimeDeltaSupported":[],
        "baseLevelRowKeyToWireEquipLv":None,
        "promotionStacking":None,
        "counterReductionHelpKey":"tech_special_desc_012",
        "counts":{"itemIds":len(items),"sourceAttributeRows":len(source_values),**counts,
                  "explicitTransitions":len(TRANSITIONS)},
        "effectDefinitions":{
            key:{"name":re.sub(r"<[^>]*>","",lang[names[key]["name"]]),"rawType":names[key]["type"],
                 "scope":scope,"verifiedReader":reader,"gearDeltaSupported":False}
            for key,(scope,reader) in sorted(EFFECTS.items())
        },
        "sourceAttributeRows":source_values,
        "promotionProgression":[r for _,r in sorted(steps.items())],
        "legacySlot3UpgradeRowsNotUsed":[[r[k] for k in ("id","quality","army_type","highest_level")]
            for _,r in sorted(tables["lw_equip_upgrade_old"].items()) if r["slot"]==SLOT],
        "items":items,
    }



def serialize(matrix):
    sections=("sourceAttributeRows","promotionProgression","items")
    head=json.dumps({k:v for k,v in matrix.items() if k not in sections},indent=2,ensure_ascii=False)
    compact=lambda v:json.dumps(v,ensure_ascii=False,separators=(",",":"))
    parts=[head[:-2]]
    for key in sections:
        block=matrix[key]
        if isinstance(block,dict):
            lines=[f'    {compact(str(k))}: {compact(v)}' for k,v in block.items()]
            parts.append(f'  "{key}": {{\n'+",\n".join(lines)+"\n  }")
        else:
            parts.append(f'  "{key}": [\n'+",\n".join("    "+compact(v) for v in block)+"\n  ]")
    return ",\n".join(parts)+"\n}"


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--lua-dir",type=Path,required=True)
    parser.add_argument("--json-dir",type=Path,required=True)
    parser.add_argument("--en",type=Path,required=True)
    args=parser.parse_args()
    english=args.en.read_bytes()
    require(sha(english)==EN_PIN, "English locale hash")
    print(serialize(inventory({k:read_table(args.lua_dir,args.json_dir,k) for k in PINS},json.loads(english))))


if __name__=="__main__":
    main()
