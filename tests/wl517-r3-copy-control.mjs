// Independent presentation contract for actual WL517 receipt scope. Do not
// import production copy or infer qualification from the rendered text.
export const STEEL_SCOPE = {
 en: [
  'Source-table estimate (1.0.328; not battle-report-verified)', 'DVA rank 26, EW Lv. 10–29 only',
  'Matching original ordinary PvP', 'five distinct living regular, unawakened Lv. 31+ heroes per side at opening (positive HP)',
  'DVA’s side must be exactly DVA, Schuyler, Carlie, Morrison and Gold Sarah',
  'No Lucius on either side, no opposing DVA, no summon or extra combat unit',
  'opening attack speed is unobserved (not verified zero)', 'no competing speed or marker source',
  'one positive gross damage hit on each of the five enemy slots with all ten heroes alive',
  'The clock estimate uses DVA’s five source-described self stacks, not a separately modeled buff or stack state', 'Opening conditions not met retain stock timing', 'leaves the first and already pending normal unchanged',
  'next 675 ms interval (stock 1350 ms) only if both due times are strictly before the common 4-second window expires: start before 2650 ms after the grant',
  'All ten must remain alive at each settlement to continue',
  'Any death, a competing active attack-speed buff on DVA or an equal-time competing live action withdraws pending shortening, restores its stock due and stops shortening from that grant',
  'Completed shortening is still counted, even if that hit causes a death',
  'Raw source lists 5 s; only separated grants more than 5 s apart with no pending shortened repeat, not refresh, smaller stack counts or real impact timing'
 ],
 zh: [
  '技能表估算（1.0.328，非战报实测）', '仅限阶位26、专武10–29级DVA', '核对未改动的原始普通PvP',
  '双方开场各5名不同且存活的常规英雄（初始生命值大于零），均未觉醒、等级至少31', 'DVA一方必须正好为DVA、斯凯勒、卡莉、莫里森和金色萨拉',
  '双方均无卢修斯，对方无另一名DVA，无召唤物或额外战斗单位',
  '开场攻速未观测到（不代表已核实为零）', '无竞争攻速或标记来源',
  '钢铁雨帘Ⅱ型的实际模拟伤害须对敌方5个位置各有一次正伤害（吸收前），且增益时10名英雄均存活',
  '只用来源描述的DVA自身5层估算普攻间隔，不模拟独立增益或层数状态', '不满足准入则沿用原模拟时序', '首次及已排定的普攻不受本规则影响',
  '只有原间隔1350毫秒及缩短后675毫秒的到期时刻均严格早于4秒共同窗口结束，才可缩短下一次间隔：须在增益后2650毫秒之前开始',
  '后续每次结算必须10名英雄均存活才可继续',
  '任一英雄阵亡、DVA身上竞争的攻速增益已生效或存活单位有同一时刻的竞争动作，均撤回尚未释放的缩短普攻，恢复原定释放时刻，并停止此次增益继续缩短',
  '已完成的缩短普攻仍计数，即使该攻击造成阵亡',
  '原始表为5秒，只模拟分离的增益（间隔超过5秒且无待释放的缩短普攻），不模拟刷新、较少层数或实际命中时间'
 ],
 de: [
  'Tabellenschätzung (1.0.328; nicht durch Kampfberichte bestätigt)', 'DVA Rang 26, nur Spezialwaffe Stufe 10–29', 'Passende ursprüngliche reguläre PvP-Aufstellungen',
  'je fünf verschiedene lebende reguläre, nicht erweckte Helden ab Stufe 31 bei Kampfbeginn (positive LP)',
  'DVAs Seite muss genau aus DVA, Schuyler, Carlie, Morrison und goldener Sarah bestehen',
  'Auf keiner Seite Lucius, keine gegnerische DVA, keine Beschwörung oder zusätzliche Kampfeinheit',
  'Start-Angriffstempo nicht beobachtet (kein belegter Nullwert)', 'keine konkurrierende Tempo- oder Markerquelle',
  'je einen positiven Bruttoschadenstreffer auf allen fünf Gegnerplätzen erzielen, während alle zehn Helden bei der Gewährung leben',
  'Die Zeitschätzung nutzt fünf in der Quelle beschriebene eigene Stapel von DVA, keinen separat modellierten Bonus oder Stapelzustand', 'Sind die Startbedingungen nicht erfüllt, bleibt das bisherige Timing erhalten', 'Der erste und bereits eingeplante Standardangriff bleiben unverändert',
  'auf 675 ms (bisher 1350 ms) verkürzen, wenn beide Fälligkeiten strikt vor Ablauf des gemeinsamen 4-Sekunden-Fensters liegen: Beginn vor 2650 ms nach Gewährung',
  'Für die Fortsetzung müssen bei jeder Abrechnung alle zehn leben',
  'Jeder Tod, ein aktiver konkurrierender Angriffstempobonus auf DVA oder eine zeitgleiche konkurrierende Aktion eines lebenden Helden zieht eine ausstehende Verkürzung zurück, stellt den ursprünglichen Termin wieder her und beendet die Verkürzung aus dieser Gewährung',
  'Abgeschlossene Verkürzungen zählen weiter, auch wenn der Treffer einen Tod verursacht',
  'Die Quelldaten nennen 5 s; nur getrennte Effekte im Abstand von mehr als 5 s ohne ausstehenden verkürzten Angriff, keine Erneuerung, geringeren Stapel oder tatsächlichen Trefferzeiten'
 ]
}
export const STEEL_CORE = {
 en:['Vortex Missile II basic attack','Steel Barrage II','Precision Upgrade','30 + 1 per complete 3 weapon levels','Super Sensing Lv. 1','slot 4','Vortex Missile II Lv. 1–30'],
 zh:['涡流飞弹Ⅱ型普攻','钢铁雨帘Ⅱ型','武装升级','上限30＋专武等级每满3级加1','1级超级感应','槽4','附加涡流飞弹Ⅱ型1–30级'],
 de:['Hurrikan-Raketen II als Standardangriff','Stahlhagel II','Upgrade der Bewaffnung','Limit 30 plus 1 je volle 3 Waffenstufen','Supersinn Stufe 1','Platz 4','Hurrikan-Raketen II Stufe 1–30']
}
export const STEEL_PROGRESS = {
 en:['DVA · Steel Barrage II (exclusive weapon Lv. 10–29)','EW Lv. 10–19: exact original five-family carry','supplemental Vortex Missile II Lv. 1–30 in slot 5','EW Lv. 20–29 additionally requires exactly one original Lv. 1 Aircraft Specialist in recorded skill slot 5 or 6','supplemental Vortex Missile II in the other slot','No new Specialist cast or opening bonus is added','EW Lv. 30, lower stars and lesser stacks are excluded'],
 zh:['DVA · 钢铁雨帘Ⅱ型（专武10–29级）','专武10–19级：原始五组技能组合','槽5为1–30级附加涡流飞弹Ⅱ型','专武20–29级保留相同五组技能和等级限制，另外仅携带一个原始1级飞机专家（记录技能槽5或6）','附加涡流飞弹Ⅱ型占另一个槽','不因此新增专家施放或开场增益','专武30级、低星和较少层数不在本规则内'],
 de:['DVA · Stahlhagel II (Spezialwaffe Stufe 10–29)','Spezialwaffe Stufe 10–19: ursprüngliche fünf Fähigkeitsfamilien','ergänzende Hurrikan-Raketen II Stufe 1–30 auf Platz 5','Spezialwaffe Stufe 20–29 benötigt zusätzlich genau einen ursprünglichen Flugzeug-Experten Stufe 1 auf erfasstem Fertigkeitsplatz 5 oder 6','ergänzenden Hurrikan-Raketen II auf dem anderen Platz','Kein neuer Spezialisten-Einsatz oder Anfangsbonus','Stufe 30, niedrigere Sterne und geringere Stapelzahl sind ausgeschlossen']
}
