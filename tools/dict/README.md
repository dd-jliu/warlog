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
