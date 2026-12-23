# Unique weapon icons

The 60 files in this directory (`cell_01.webp` .. `cell_60.webp`, 64x64) are the
unique weapon icons of the 15 heroes that own one, four tiers each (weapon
level 1-9, 10-19, 20-29 and 30+). They total 133,324 bytes of image data
(~130.2 KiB); `du -sk` reports 244 KB because each small file occupies a 4 KB
filesystem block. `tools/dict/weapons-map.json` maps each hero id to its four
cells; `tools/dict/build_weapons.py` inlines them into `src/dict/weapons.js`.

## Source

- Reverse-engineering repository: `Ogxcoders/last-war-survival-game-RE`
- Release zip: tag `assets-1.0.328` points at commit
  `e1c94f0d9acee838ae61fcc7b37c8a9d6b1bd26b`; the archive
  `LastWar_1.0.328_Assets_Part1_UI_Icons.zip` (498,004,792 bytes) comes from
  that tag
- Members: `UI_Icons/text/zxl_zhanbao_wuqi01..28.png` and
  `UI_Icons/text/zyf_zhanbao_wuqi30..61.png` (162x170 PNG)
- Table: `tables_lua/lw_hero_unique_weapon.lua` (`hero`, `lv`, `model_icon_path`),
  taken from `main@23be695cfa227a235396568fde31ed136d579c6a` (sha256
  `edf10249df323a79e5d7619d2c0aade9a292057ffb63e5498a09d003cbfd20bc`). The table
  is absent at the tag commit (it was added later in `a9031543`), so the zip
  and the table come from different commits.

The PNGs were read member by member from the zip central directory with HTTP
Range requests (the pattern in `tools/dict/fetch_assets.py`); the archive was
never downloaded whole and the PNGs are not committed. Each member was compared
one by one with the matching `cell_NN.webp` after normalising the content
bounding box: the 57 plain icons correlate at 0.83-0.98, and the three
grey-background icons `zyf_zhanbao_wuqi51/52/53` were matched visually to
`cell_15/51/34`. The archive numbering is therefore not the cell numbering;
the table below is the confirmed one (also stored under `_cells` in
`tools/dict/weapons-map.json`).

## Licence

The reverse-engineering repository ships no LICENSE file. Its README states that
game assets and code belong to their respective owners and are provided for
educational and research purposes only. Only the 64x64 webp copies already in
this directory are shipped in warlog.

## Confirmed cell -> archive icon

| cell | archive icon | cell | archive icon | cell | archive icon |
| --- | --- | --- | --- | --- | --- |
| cell_01 | `zxl_zhanbao_wuqi10` | cell_02 | `zyf_zhanbao_wuqi57` | cell_03 | `zyf_zhanbao_wuqi46` |
| cell_04 | `zxl_zhanbao_wuqi20` | cell_05 | `zyf_zhanbao_wuqi32` | cell_06 | `zxl_zhanbao_wuqi01` |
| cell_07 | `zyf_zhanbao_wuqi59` | cell_08 | `zyf_zhanbao_wuqi48` | cell_09 | `zxl_zhanbao_wuqi22` |
| cell_10 | `zxl_zhanbao_wuqi05` | cell_11 | `zxl_zhanbao_wuqi26` | cell_12 | `zyf_zhanbao_wuqi42` |
| cell_13 | `zyf_zhanbao_wuqi58` | cell_14 | `zxl_zhanbao_wuqi08` | cell_15 | `zyf_zhanbao_wuqi51` |
| cell_16 | `zyf_zhanbao_wuqi30` | cell_17 | `zxl_zhanbao_wuqi16` | cell_18 | `zyf_zhanbao_wuqi31` |
| cell_19 | `zyf_zhanbao_wuqi44` | cell_20 | `zyf_zhanbao_wuqi50` | cell_21 | `zxl_zhanbao_wuqi21` |
| cell_22 | `zxl_zhanbao_wuqi13` | cell_23 | `zyf_zhanbao_wuqi47` | cell_24 | `zxl_zhanbao_wuqi27` |
| cell_25 | `zyf_zhanbao_wuqi33` | cell_26 | `zxl_zhanbao_wuqi12` | cell_27 | `zyf_zhanbao_wuqi37` |
| cell_28 | `zxl_zhanbao_wuqi28` | cell_29 | `zyf_zhanbao_wuqi39` | cell_30 | `zyf_zhanbao_wuqi35` |
| cell_31 | `zyf_zhanbao_wuqi40` | cell_32 | `zyf_zhanbao_wuqi36` | cell_33 | `zyf_zhanbao_wuqi45` |
| cell_34 | `zyf_zhanbao_wuqi53` | cell_35 | `zxl_zhanbao_wuqi11` | cell_36 | `zxl_zhanbao_wuqi06` |
| cell_37 | `zyf_zhanbao_wuqi49` | cell_38 | `zxl_zhanbao_wuqi02` | cell_39 | `zyf_zhanbao_wuqi54` |
| cell_40 | `zyf_zhanbao_wuqi41` | cell_41 | `zxl_zhanbao_wuqi15` | cell_42 | `zxl_zhanbao_wuqi14` |
| cell_43 | `zyf_zhanbao_wuqi61` | cell_44 | `zxl_zhanbao_wuqi19` | cell_45 | `zyf_zhanbao_wuqi55` |
| cell_46 | `zyf_zhanbao_wuqi38` | cell_47 | `zxl_zhanbao_wuqi07` | cell_48 | `zxl_zhanbao_wuqi25` |
| cell_49 | `zyf_zhanbao_wuqi34` | cell_50 | `zxl_zhanbao_wuqi18` | cell_51 | `zyf_zhanbao_wuqi52` |
| cell_52 | `zyf_zhanbao_wuqi56` | cell_53 | `zxl_zhanbao_wuqi03` | cell_54 | `zyf_zhanbao_wuqi43` |
| cell_55 | `zyf_zhanbao_wuqi60` | cell_56 | `zxl_zhanbao_wuqi04` | cell_57 | `zxl_zhanbao_wuqi23` |
| cell_58 | `zxl_zhanbao_wuqi24` | cell_59 | `zxl_zhanbao_wuqi17` | cell_60 | `zxl_zhanbao_wuqi09` |
