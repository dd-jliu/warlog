# Verify source facts only, not game runtime behavior.
from argparse import ArgumentParser
import hashlib
from importlib.util import module_from_spec, spec_from_file_location
import io
import json
from pathlib import Path
import sys
from unittest.mock import patch
from zipfile import ZipFile

sys.dont_write_bytecode = True
spec = spec_from_file_location("gold17_source", Path(__file__).with_name("gold17-ew-carry-audit.py"))
gold = module_from_spec(spec)
spec.loader.exec_module(gold)

def verify(archive):
    def require(condition, label):
        if not condition:
            raise ValueError(label)
    require(hashlib.sha256(archive.read_bytes()).hexdigest() == gold.ARCHIVE, "archive digest")
    with ZipFile(archive) as z:
        def table(name):
            raw = z.read("tables_lua/" + name + ".lua")
            require(hashlib.sha256(raw).hexdigest() == gold.TABLES[name], name + " digest")
            with patch("builtins.open", return_value=io.StringIO(raw.decode())):
                return gold.load_table(name)
        skills, effects, weapons = (table(n) for n in ("lw_hero_skill", "lw_hero_skill_effect_pvp", "lw_hero_unique_weapon"))
    child, parent = (gold.row(skills, n) for n in (501961, 501955))
    require(int(child["triggerType"]) == int(child["pvp_triggerType"]) == 6, "generic and PvP type 6")
    require(str(child["triggerParam"]) == "501950" and not child.get("pvp_triggerParam"), "only the shared parent argument")
    require(int(parent["group"]) == 501950 and int(parent["star"]) == 5, "five-star same-family parent")
    fx = gold.row(effects, next(iter(child["effect_pvp"].values())))
    require(int(fx["pvp_actionType"]) == 1 and str(fx["pvp_pos_num"]) == "1" and str(fx["pvp_buff_ID"]) == "501922", "carried child effect")
    def carries(n):
        return {int(i) for i in str(gold.row(weapons, 50019000+n)["skillist"]).split(";") if i}
    require(all((501961 in carries(n)) == (n >= 10) for n in range(1,31)), "EW1–30 introduction")
    return {"sourceVersion":"1.0.328", "archiveSHA256":gold.ARCHIVE, "genericAndPvPTrigger":6, "sharedParentGroup":501950,
            "fiveStarParent":501955, "supplement":501961, "introducedAtEW":10, "sourceSingleTarget":True,
            "unmodeledGrant":501922, "runtimeOrReportVerification":False}

if __name__ == "__main__":
    ap = ArgumentParser(description=__doc__)
    ap.add_argument("--archive", required=True, type=Path)
    print(json.dumps(verify(ap.parse_args().archive), sort_keys=True))
