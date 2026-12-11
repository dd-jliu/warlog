# Assets needed for the report dictionary

Asset names below come from the game data tables (version 41102) and are the names the
client uses for its own icons. They live in the game asset bundles, so the practical way
to obtain them is to extract them from the APK by name.

## Equipment icons (24)

one per equipment id in src/dict/equipment.js.

```
icon_210100
icon_210200
icon_210300
icon_210400
icon_310100
icon_310200
icon_310300
icon_310400
icon_410100
icon_410200
icon_410300
icon_410400
icon_510100
icon_510200
icon_510300
icon_510400
icon_520100
icon_520200
icon_520300
icon_520400
icon_530100
icon_530200
icon_530300
icon_530400
```

## Drone chip icons (32)

one per chip id in src/dict/chips.js.

```
ljq_icon_wurenji_jineng_1
ljq_icon_wurenji_jineng_10
ljq_icon_wurenji_jineng_11
ljq_icon_wurenji_jineng_13
ljq_icon_wurenji_jineng_14
ljq_icon_wurenji_jineng_15
ljq_icon_wurenji_jineng_16
ljq_icon_wurenji_jineng_17
ljq_icon_wurenji_jineng_19
ljq_icon_wurenji_jineng_20
ljq_icon_wurenji_jineng_21
ljq_icon_wurenji_jineng_23
ljq_icon_wurenji_jineng_24
ljq_icon_wurenji_jineng_25
ljq_icon_wurenji_jineng_26
ljq_icon_wurenji_jineng_27
ljq_icon_wurenji_jineng_29
ljq_icon_wurenji_jineng_3
ljq_icon_wurenji_jineng_30
ljq_icon_wurenji_jineng_31
ljq_icon_wurenji_jineng_33
ljq_icon_wurenji_jineng_34
ljq_icon_wurenji_jineng_35
ljq_icon_wurenji_jineng_36
ljq_icon_wurenji_jineng_37
ljq_icon_wurenji_jineng_39
ljq_icon_wurenji_jineng_40
ljq_icon_wurenji_jineng_41
ljq_icon_wurenji_jineng_43
ljq_icon_wurenji_jineng_44
ljq_icon_wurenji_jineng_45
ljq_icon_wurenji_jineng_9
```

## Research branch icons (11)

from the alliance research table (alScienceTab).

```
UITechnology_icon_01
UITechnology_icon_02
UITechnology_icon_03
UITechnology_icon_11
UITechnology_icon_13
UITechnology_icon_22
UITechnology_icon_24
UITechnology_icon_26
UITechnology_icon_28
UITechnology_icon_30
UITechnology_icon_40
```

## Skill icons (39)

from the generic skill table; hero skill ids still need their own table.

```

skill_icon_001
skill_icon_002
skill_icon_003
skill_icon_004
skill_icon_005
skill_icon_006
skill_icon_007
skill_icon_008
skill_icon_009
skill_icon_010
skill_icon_011
skill_icon_012
skill_icon_013
skill_icon_014
skill_icon_015
skill_icon_016
skill_icon_017
skill_icon_019
skill_icon_020
skill_icon_022
skill_icon_023
skill_icon_027
skill_icon_028
skill_icon_029
skill_icon_031
skill_icon_032
skill_icon_033
skill_icon_034
skill_icon_035
skill_icon_036
skill_icon_037
skill_icon_1001
skill_icon_1002
skill_icon_1003
skill_icon_1004
skill_icon__024
skill_icon__025
skill_icon__026
```

## Battle card skill icons (12)

from battle_card_skill.

```
FX_zhanshukapai_skill_01
fx_zhanshukapai_kill_01
fx_zhanshukapai_kill_10
fx_zhanshukapai_kill_11
fx_zhanshukapai_kill_2
fx_zhanshukapai_kill_3
fx_zhanshukapai_kill_4
fx_zhanshukapai_kill_5
fx_zhanshukapai_kill_6
fx_zhanshukapai_kill_7
fx_zhanshukapai_kill_8
icon_mastery_lijijianzao
```

## Hero portraits currently bundled (16)

These are already inline in src/art.js as data URLs. Their id-to-portrait mapping was
never verified against the game, which is why the report page can show the wrong face.

```
50006
50007
50008
50009
50010
50013
50014
50015
50016
50017
50018
50019
50021
50022
50026
50027
```
