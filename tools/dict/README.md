# Dictionary pipeline

The dictionaries in src/dict are generated from the game's own data tables, so a
game update only needs a rerun instead of hand edits.

1. Ask the game's check-version endpoint for the current table version:

       https://lastwar-serverlist-cf.lastwarapp.net/gameservice/getlsu3dversion.php
       ?packageName=com.fun.lastwar.gp&platform=Android&appVersion=1.0.370&gm=0
       &server=&uid=&deviceId=&table_env=table_online&buildId=1911&returnJson=1&unityVersion=440

   The response carries table_version as version,size,md5.

2. Download the archive:

       https://lastwar-cdn.akamaized.net/hotupdate/table/table_{version}_{md5}.data

3. Unzip the entries you need, patch their headers and dump them to JSON
   (needs a Lua 5.3 interpreter):

       unzip table.data lw_hero lw_equip -d tables
       for t in lw_hero lw_equip; do
         python3 tools/dict/patch_header.py tables/$t tables/$t.patched
         lua tools/dict/dump.lua tables/$t.patched dict/$t.json
       done

4. Build the dictionaries:

       python3 tools/dict/build_dict.py --tables dict \
         --reference <entity-id-reference.mdx from the reverse-engineering repo>

Names that resolve to a locale key (nameKey) still need the game's locale
archive to become readable text.

5. Assets come from the UI icon pack of the reverse-engineering repo
   (Ogxcoders/last-war-survival-game-RE, release assets-1.0.328). Only the zip
   directory and the wanted members are read:

       python3 tools/dict/fetch_assets.py --out /tmp/portraits
       cwebp -quiet -resize 64 64 -q 82 in.png -o assets/portraits/in.webp
       python3 tools/dict/build_portraits.py
       python3 tools/dict/build_assets_md.py

   Gear, chip and research icons are built the same way into assets/icons
   with tools/dict/build_icons.py.

6. Hero skill icons need the Lua table. The JSON dump drops the table's own
   vExt pool, and the icon column is only an index into that pool, so an index
   from one table version points at a different sprite in another one:

       python3 tools/dict/parse_skill_lua.py <lw_hero_skill.lua> tools/dict/skill-sprites.json
       python3 tools/dict/build_skills.py --table dict/lw_hero_skill.json \
         --sprites tools/dict/skill-sprites.json
       python3 tools/dict/build_skillicons.py

   The sprites themselves come from the same UI icon pack into assets/skills.
   A skill whose sprite is missing from the pack keeps its name in the
   dictionary and falls back to a blank tile in the view.

7. The unique weapon raises the cap of a hero's first three skills, and the
   curve lives in the unique weapon table:

       python3 tools/dict/build_weapon_caps.py --tables <json dir>

8. Unique weapon icons live in `assets/weapons` (`cell_01..60.webp`) and are
   mapped to heroes in `tools/dict/weapons-map.json`. The map was confirmed
   icon by icon against `lw_hero_unique_weapon.lua` and the UI icon pack; see
   `assets/weapons/README.md` for the source, licence and the confirmed
   cell -> archive icon table. Rebuild the dictionary after editing the map:

       python3 tools/dict/build_weapons.py

9. Unique weapon strengthen badge icons live in `assets/weapon-buffs`
   (`slot_1..3.webp`) and are mapped by strengthen slot (1 attack, 2 HP,
   3 defense) in `tools/dict/weapon-buffs-map.json`. Unlike the game-data
   dictionaries, these three bitmaps were supplied by the project owner as
   captures of their own game client; see `assets/weapon-buffs/README.md` for
   the source, processing and provenance. Rebuild after editing the map:

       python3 tools/dict/build_weapon_buffs.py
