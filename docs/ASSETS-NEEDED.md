# Assets needed for the report dictionary

Asset names come from the game data tables and are the names the client uses for its
own icons. They live in the game asset bundles, so the practical way to obtain them is to
extract them from the APK by name. Regenerate this file with
tools/dict/build_assets_md.py after rebuilding the dictionaries.

## Hero portraits (72)

one per hero in src/dict/heroes.js, keyed by the hero appearance id.

```
DVA_Awaken/hero_icon_DVA_awaken
McGregor_Unique/hero_icon_Ewan_McGregor_ur
Nimitz_Unique/hero_icon_Nimitz_zw
Tesla_Awaken/hero_icon_Tesla_awaken
hero_icon000
hero_icon013
hero_icon_Adam
hero_icon_Alex
hero_icon_Alex_ur
hero_icon_Audie_Murphy
hero_icon_Audie_Murphy_zw
hero_icon_Basilone
hero_icon_Cage
hero_icon_Carly
hero_icon_Carly_zw
hero_icon_Cruzo
hero_icon_David_Stirling
hero_icon_David_Stirling_ur
hero_icon_Doctor_Poison
hero_icon_Doctor_Poison3_ur
hero_icon_Ewan_McGregor
hero_icon_Farhad
hero_icon_Fiona
hero_icon_Gump
hero_icon_Hyeok
hero_icon_Katyusha
hero_icon_Katyusha_awaken
hero_icon_Katyusha_zw
hero_icon_Kiliian
hero_icon_Lucius
hero_icon_MissHot
hero_icon_MissHot_UR
hero_icon_Monica
hero_icon_Morrison
hero_icon_Nimitz
hero_icon_Revenger
hero_icon_Rick
hero_icon_Sally_Ride
hero_icon_Stetman
hero_icon_Tesla
hero_icon_Tesla_zw
hero_icon_Tom
hero_icon_Tom_zw
hero_icon_black_widow
hero_icon_doss
hero_icon_dva
hero_icon_dva_zw
hero_icon_elsa
hero_icon_gump3
hero_icon_hager
hero_icon_lambo
hero_icon_lambo_ur
hero_icon_m_sara_ur
hero_icon_richard
hero_icon_sara
ljq_saijis3_chuzheng_munaiyi
survivor/worker_icon_10008
world_monster_boss_big_new_S1_daodan
world_monster_boss_big_new_S1_feiji
world_monster_boss_big_new_S1_tank
wxy_zhuzai_zhanying_touxiang00
wxy_zhuzai_zhanying_touxiang01
wxy_zhuzai_zhanying_touxiang02
wxy_zhuzai_zhanying_touxiang03
wxy_zhuzai_zhanying_touxiang04
wxy_zhuzai_zhanying_touxiang05
zxl_zhuzai_touxiang_00
zxl_zhuzai_touxiang_01
zxl_zhuzai_touxiang_02
zxl_zhuzai_touxiang_03
zxl_zhuzai_touxiang_04
zxl_zhuzai_touxiang_05
```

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

## Not listed yet

- Hero skills: lw_hero_skill resolves every skill id in a report, but its icon column is a
  numeric id that still needs an icon table, and its name column is a locale key.
- Research tabs: a report names its tabs through the tab column of APS_science, but each tab
  holds many research items, so the branch name and icon need the tab table, which does not
  load yet.
