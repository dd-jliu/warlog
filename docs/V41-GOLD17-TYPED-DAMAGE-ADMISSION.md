# WL-474: Gold17 typed damage packet admission expansion

## 中文

类型化伤害包准入扩展覆盖全部 17 名 Gold17 英雄的普通、战技和补充技能三类。

源表参数来自 `src/dict/heroskills.js`（技能清单）和 `src/dict/herotype.js`（伤害类型）。引擎机制已由 `src/scalemodel.js` 的 `baseLogScale` 实现：物理英雄（类型 0）匹配物理抗性 76058，能量英雄（类型 1）匹配能量抗性 76059。未知类型取两者均值。

17 名英雄的伤害类型分布：
- 能量（5 名）：Kimberly、Stetmann、Tesla、DVA、Schuyler
- 物理（12 名）：Murphy、Williams、Marshall、McGregor、Fiona、Swift、Carlie、Morrison、Lucius、Adam、Scarlett、Sarah

Fiona（50014）和 Morrison（50020）无独立战技（at=2），其补充技能为 at=3 被动。类型化抗性对两类技能均适用。

验证测试：`tests/sim41-gold17-typed-damage-admission.node.mjs`

## English

Typed damage packet admission expansion covers all 17 Gold17 heroes' normal, tactic and supplemental skill categories.

Source parameters come from `src/dict/heroskills.js` (skill inventory) and `src/dict/herotype.js` (damage type). The engine mechanism is implemented by `src/scalemodel.js` `baseLogScale`: physical heroes (type 0) match physical resistance 76058, energy heroes (type 1) match energy resistance 76059. Unknown type uses the mean of both.

17 heroes damage type distribution:
- Energy (5): Kimberly, Stetmann, Tesla, DVA, Schuyler
- Physical (12): Murphy, Williams, Marshall, McGregor, Fiona, Swift, Carlie, Morrison, Lucius, Adam, Scarlett, Sarah

Fiona (50014) and Morrison (50020) have no separate tactic (at=2); their supplemental skills are at=3 passives. Typed resistance applies to both skill categories.

Verification test: `tests/sim41-gold17-typed-damage-admission.node.mjs`

## Deutsch

Die typisierte Schadenspaket-Zulassungserweiterung deckt alle 17 Gold17-Helden ab: normale, taktische und ergänzende Fähigkeitskategorien.

Quellparameter stammen aus `src/dict/heroskills.js` (Fähigkeitsinventar) und `src/dict/herotype.js` (Schadenstyp). Der Engine-Mechanismus ist in `src/scalemodel.js` `baseLogScale` implementiert: Physische Helden (Typ 0) passen zur physischen Resistenz 76058, Energie-Helden (Typ 1) passen zur Energiieresistenz 76059. Unbekannter Typ verwendet den Durchschnitt beider.

17 Helden Schadenstyp-Verteilung:
- Energie (5): Kimberly, Stetmann, Tesla, DVA, Schuyler
- Physisch (12): Murphy, Williams, Marshall, McGregor, Fiona, Swift, Carlie, Morrison, Lucius, Adam, Scarlett, Sarah

Fiona (50014) und Morrison (50020) haben keine separate Taktik (at=2); ihre ergänzenden Fähigkeiten sind at=3-Passiva. Die typisierte Resistenz gilt für beide Fähigkeitskategorien.

Verifizierungstest: `tests/sim41-gold17-typed-damage-admission.node.mjs`
