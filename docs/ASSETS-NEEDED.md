# Assets still needed

Asset names the dictionaries reference but the repo does not ship yet. Icons live in
assets/icons (inlined by src/dict/icons.js) and hero portraits in assets/portraits
(inlined by src/dict/portraits.js). Rerun tools/dict/build_assets_md.py after changing
the dictionaries.

## Icons referenced but not shipped (4)

```
icon_530100  (equipment 530100)
icon_530200  (equipment 530200)
icon_530300  (equipment 530300)
icon_530400  (equipment 530400)
```

## Hero portraits referenced but not shipped (18 of 91)

The asset names come from the icon field of src/dict/heroes.js. Awaken and unique
variants fall back to the base portrait when their own file is absent.

```
DVA_Awaken/hero_icon_DVA_awaken
McGregor_Unique/hero_icon_Ewan_McGregor_ur
Nimitz_Unique/hero_icon_Nimitz_zw
Tesla_Awaken/hero_icon_Tesla_awaken
hero_icon013
hero_icon116
hero_icon_Katyusha_awaken
hero_icon_lambo_ur
ljq_saijis3_chuzheng_munaiyi
survivor/worker_icon_10008
wxy_zhuzai_zhanying_touxiang03
wxy_zhuzai_zhanying_touxiang05
zyf_S4_tiangou_datouxiang
zyf_S4_wushi_datouxiang
zyf_S5_quanshou_datouxiang
zyf_S6_boss_daodan_datouxiang
zyf_S6_boss_feiji_datouxiang
zyf_S6_boss_tanke_datouxiang
```

## Gorilla skill icons

The asset pack ships 5 gorilla skill icons, mapped by skill slot:

```
ljq_zhuzai_jineng_xingxing_01  shipped
ljq_zhuzai_jineng_xingxing_02  shipped
ljq_zhuzai_jineng_xingxing_03  shipped
ljq_zhuzai_jineng_xingxing_04  shipped
ljq_zhuzai_jineng_xingxing_05  shipped
```
