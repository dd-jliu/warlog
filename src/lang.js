export const browserLang=(navigator.language||'en').toLowerCase().split(/[-_]/)[0]
export const savedLang=localStorage.getItem('warLang')
export let language=['en','de','zh'].includes(savedLang)?savedLang:['zh','de'].includes(browserLang)?browserLang:'en'
export const phrases=`战报实验室|Battle lab|Kampflabor
战报档案|Reports|Berichte
对战模拟|Simulator|Simulator
输入战报 ID 或识别截图，再选择要导入的玩家。|Enter a report ID or scan a screenshot, then choose a player to import.|Berichts-ID eingeben oder Screenshot scannen und einen Spieler zum Import wählen.
两边各选一名玩家：可从已保存的玩家里挑，也可输入战报 ID 导入。|Pick one player per side from the saved players, or import by report ID.|Pro Seite einen Spieler wählen: aus den gespeicherten oder per Berichts-ID importieren.
本地解析 · 不上传截图|Screenshots stay on your device|Screenshots bleiben auf deinem Gerät
模拟进度|Simulation progress|Simulationsfortschritt
导入战报|Import a report|Bericht importieren
进攻阵容待选|Attacking lineup not selected|Angriffsaufstellung nicht gewählt
防守阵容待选|Defending lineup not selected|Verteidigungsaufstellung nicht gewählt
从上方选择玩家以查看阵容。|Choose a player above to see their lineup.|Wähle oben einen Spieler, um die Aufstellung zu sehen.
查看一方|Select side|Seite wählen
模拟防守方|Defender|Verteidigung
模拟进攻方|Attacker|Angriff
战报尾号|Report ending|ID-Endung
战报 ID|Report ID|Berichts-ID
输入 19 位战报 ID|Enter the 19-digit report ID|19-stellige Berichts-ID eingeben
截图识别|Scan image|Bild scannen
导入 BIN|Import BIN|BIN importieren
保存 BIN|Save BIN|BIN speichern
下载直链|direct download|Direktdownload
载入已保存战报|Open saved report|Bericht öffnen
已保存的 6 场战报|6 saved reports|6 gespeicherte Berichte
原攻方|Attacker|Angriff
原守方|Defender|Abwehr
原战力|Original power|Kampfkraft
点击英雄展开详细数据|Select a hero for details|Held für Details auswählen
选中英雄，再点另一人交换站位|Select two heroes to swap positions|Zwei Helden zum Tauschen wählen
点击两个同类型武器可互换|Click two weapons of the same type to swap them|Zwei Waffen desselben Typs anklicken, um sie zu tauschen
只能交换同类型的武器|Only weapons of the same type can be swapped|Nur Waffen desselben Typs können getauscht werden
已选|Selected|Auswahl
再点取消|Select again to cancel|Erneut antippen zum Abbrechen
还原阵容|Reset lineup|Zurücksetzen
兵力|Troops|Truppen
模拟器按剩余生命比例折算兵力，不能给出存活人数或下一场可参战人数。|The model estimates troop strength from remaining HP. It cannot tell how many soldiers survived or can fight in the next battle.|Die Simulation schätzt die Truppenstärke anhand der verbleibenden Lebenspunkte. Sie kann nicht ermitteln, wie viele Soldaten überlebt haben oder im nächsten Kampf einsatzbereit sind.
英雄战力|Hero power|Heldenkraft
科技战力|Tech power|Forschungskraft
专武等级|Exclusive weapon level|Spezialwaffenstufe
无人机等级|Drone level|Drohnenstufe
芯片总等级|Total chip level|Chip-Gesamtstufe
英雄详情与装备|Heroes & gear|Helden und Ausrüstung
装备互换|Swap gear|Ausrüstung tauschen
装备与详情|Gear & details|Ausrüstung & Details
暴击|Critical hits|Kritische Treffer
专武原战力|Weapon power|Waffenkraft
专武|Exclusive weapon|Spezialwaffe
进阶码|Promotion code|Aufstiegscode
同槽互换|Swap matching gear|Gleichen Platz tauschen
交换给|Swap with|Tauschen mit
对方无同槽装备|No matching gear|Keine passende Ausrüstung
技能|Skills|Fähigkeiten
无人机与辅助单位|Gorilla & drone|Gorilla und Drohne
未出战|Not deployed|Nicht eingesetzt
无人机|Drone|Drohne
无芯片记录|No chips recorded|Keine Chips erfasst
无人机组件|Drone components|Drohnenkomponenten
芯片|Chip|Chip
科技进度与加成|Research progress|Forschungsfortschritt
科技分支|Research branch|Forschungszweig
装饰战力|Decoration power|Dekorationskraft
阵型装备|Formation gear|Formationsausrüstung
已载入|Loaded|Geladen
导出 JSON|Export JSON|JSON exportieren
试算假设与限制|Model assumptions & limits|Modellannahmen und Grenzen
默认展示两份样本。仅使用有权查看的战报。截图识别后请核对并点读取。支持单场 5 对 5 PvP，未知英雄显示编号。|Use only authorized reports. Check the scanned ID before loading. Supports single 5v5 PvP battles. Unknown heroes appear by ID.|Nur berechtigte Berichte verwenden. Gescannte ID vor dem Laden prüfen. Unterstützt einzelne 5v5-PvP-Kämpfe. Unbekannte Helden erscheinen als ID.
已导入本地战报|Local report imported|Lokaler Bericht importiert
请核对识别的 ID，再点读取|Check the ID and press Load|ID prüfen und Laden drücken
请求过频，请等一分钟再试。|Too many requests. Retry in a minute.|Zu viele Anfragen. In einer Minute erneut versuchen.
战报 CDN 返回|Report CDN returned|Berichts-CDN meldet
。请核对完整编号，文件也可能已失效或受限。|. Check the ID. The file may have expired or access may be restricted.|. ID prüfen. Datei eventuell abgelaufen oder Zugriff eingeschränkt.
网站访问失败|Request failed|Anfrage fehlgeschlagen
，请刷新页面并检查登录状态。|. Refresh and check your sign-in.|. Seite aktualisieren und Anmeldung prüfen.
请刷新页面并重新登录。|Refresh and sign in again.|Aktualisieren und erneut anmelden.
战报编号校验失败|Report ID mismatch|Berichts-ID stimmt nicht überein
是否要选之前的|Use saved report|Gespeicherten Bericht verwenden
查看该编号的 CDN 原始响应|Open CDN response|CDN-Antwort öffnen
请输入完整的 19 位数字。|Enter all 19 digits.|Alle 19 Ziffern eingeben.
正在读取战报|Loading report|Bericht wird geladen
已读取私有副本|Loaded private copy|Private Kopie geladen
已读取|Loaded|Geladen
请先读取新编号或恢复已载入的 ID|Load the new ID or restore the current ID first|Neue ID laden oder bisherige ID wiederherstellen
上次结果|Previous result|Vorheriges Ergebnis
阵容已修改。下方显示上次模拟结果，请重新模拟。|Lineup changed. The results below are from the previous run. Run the simulation again.|Aufstellung geändert. Unten steht das vorherige Ergebnis. Simulation erneut starten.
平局|Draws|Unentschieden
试算结果只代表这套简化规则下的胜场占比，可能与实战胜负相反，不能当作游戏实际胜率。输出只来自英雄自身属性，见下方假设。|These shares apply only to the simplified rules and may reverse in game; they are not the real win rate. The damage baseline comes from hero attributes only.|Diese Anteile gelten nur für die vereinfachten Regeln und können im Spiel umgekehrt sein; sie sind keine echte Siegquote. Die Schadensbasis stammt nur aus Heldenattributen.
无法加载预设，请手动导入战报|Import a report manually. Preset unavailable.|Vorgabe nicht verfügbar. Bericht manuell importieren.
数据不完整|Incomplete data|Unvollständige Daten
格式不支持|Unsupported format|Format nicht unterstützt
文件长度错误|Invalid file length|Ungültige Dateilänge
不是支持的战报格式|Unsupported report|Bericht nicht unterstützt
仅支持双方各 5 名英雄的单场 PvP 回放|Only single 5v5 PvP replays supported|Nur einzelne 5v5-PvP-Wiederholungen
不支持的阵容布局|Unsupported formation|Formation nicht unterstützt
请先裁剪战报截图|Crop the screenshot first|Screenshot zuerst zuschneiden
没有识别到 19 位 ID，请使用含底部编号的完整竖屏战报截图或手动输入|ID missing. Use a full portrait screenshot with ID at the bottom or enter it manually.|ID fehlt. Vollständiges Hochformat mit ID unten verwenden oder manuell eingeben.
截图识别组件加载失败，请手动输入 ID|The scanner could not load. Please enter the ID manually.|Die Scan-Komponente konnte nicht geladen werden. Bitte die ID manuell eingeben.
进攻方|Attacker|Angriff
防守方|Defender|Verteidigung
读取|Load|Laden
导入|Import|Importieren
选择要导入的玩家|Choose a player to import|Zu importierenden Spieler wählen
选择已保存的玩家|Select a saved player|Gespeicherten Spieler wählen
选择玩家|Select player|Spieler wählen
未选玩家|Not selected|Nicht ausgewählt
搜索玩家|Search players|Spieler suchen
名字 / 服务器 / 兵种|Name / server / troop type|Name / Server / Truppentyp
已保存的玩家|Saved players|Gespeicherte Spieler
删除|Remove|Entfernen
导出玩家库|Export players|Spieler exportieren
导入玩家库|Import players|Spieler importieren
取消|Cancel|Abbrechen
已导入并保存|Imported and saved|Importiert und gespeichert
已从玩家库删除|Removed from the library|Aus der Bibliothek entfernt
该玩家不在玩家库里|Not in the player library|Nicht in der Spielerbibliothek
玩家库是空的|Player library is empty|Spielerbibliothek ist leer
本地玩家库保存失败|Player library could not be saved locally|Spielerbibliothek konnte lokal nicht gespeichert werden
本地玩家库已保存|Player library saved locally|Spielerbibliothek lokal gespeichert
云端玩家库已同步|Player library synced to the server|Spielerbibliothek mit dem Server synchronisiert
云端玩家库同步失败|Player library sync failed|Synchronisierung der Spielerbibliothek fehlgeschlagen
云端玩家库未读取，暂未同步|Cloud library has not been read. Changes were not synced.|Die Cloud-Spielerbibliothek wurde noch nicht geladen. Änderungen wurden nicht synchronisiert.
云端玩家库不可用|Cloud player library is unavailable|Cloud-Spielerbibliothek ist nicht verfügbar
名玩家|players|Spieler
文件不是有效的 JSON|Not a valid JSON file|Keine gültige JSON-Datei
文件里没有玩家列表|No player list in the file|Keine Spielerliste in der Datei
文件里没有可用的玩家数据|No usable player data in the file|Keine nutzbaren Spieldaten in der Datei
次||
秒|s|s
槽|Slot|Platz
前|Front |Vorn 
后|Back |Hinten 
星|Stars|Sterne
阶|Tier|Stufe `.split('\n').map(x=>x.split('|'))
phrases.push(["每秒同时行动；每个存活英雄按模型的前排偏好在存活前排中随机选目标，其余时候从全队存活目标中选。每秒输出 = 速率 × 英雄系数 × 战报里的英雄攻击；英雄系数由样本池拟合，模型里没有的英雄取 1。目标防御按 防御常数 /（防御常数 + 目标防御）减伤。每次出手按模型的浮动比例随机变化，并按该英雄战报里的暴击率与暴击伤害暴击。战前生命直接取战报里的值，只决定存活；战报没有下发生命值的英雄按 0 处理，从第一秒起不出手也不被攻击。不使用原战时长、兵损和伤害；装备、科技和无人机已经包含在战报的属性里，所以单独换装备不再改变结果。兵种克制：坦克受到导弹的伤害减少 20%，导弹受到飞机的伤害减少 20%，飞机受到坦克的伤害减少 20%，其余组合不减伤。未重演技能、控制和护盾。超过模型的时长上限仍未分胜负计平局。仅用于比较假设，不是游戏公式。",'Every second both sides act together. Each living hero picks a random living front-line target with the front-row bias of the model, and any living target otherwise. Damage per second = rate x hero factor x the attack the report gives the hero; the hero factors are fitted on the sample pool, and a hero the model does not list counts as 1. The defence of a target cuts the damage by defence constant / (defence constant + target defence). Every hit varies by the spread of the model and crits with the crit rate and crit damage the report gives that hero. Pre-battle hit points are taken from the report and only decide survival; a hero whose report sends no hit points counts as 0, so it never acts and is never targeted. The original duration, troops lost and damage are not used. Gear, tech and drones are already inside the attributes the report carries, so swapping gear alone no longer changes the result. Troop counters: a tank takes 20% less from a missile, a missile takes 20% less from an aircraft, an aircraft takes 20% less from a tank, and every other pairing is unchanged. Skills, control and shields are omitted. A fight still undecided after the time limit of the model is a draw. Experimental rules only.','Beide Seiten handeln jede Sekunde gleichzeitig. Jeder lebende Held wählt mit der Frontreihen-Verzerrung des Modells ein zufälliges lebendes Ziel vorne, sonst ein beliebiges lebendes Ziel. Schaden pro Sekunde = Rate x Heldenfaktor x dem Angriffswert des Helden aus dem Bericht; die Heldenfaktoren sind auf dem Sample-Pool gefittet, ein nicht gelisteter Held zählt 1. Die Verteidigung eines Ziels senkt den Schaden um Verteidigungskonstante / (Verteidigungskonstante + Verteidigung des Ziels). Jeder Treffer schwankt um die Streuung des Modells und kritisiert mit der Krit-Quote und dem Krit-Schaden, die der Bericht für diesen Helden nennt. LP vor dem Kampf stammen direkt aus dem Bericht und entscheiden nur über das Überleben; ein Held ohne LP im Bericht zählt 0, handelt also nie und wird nie angegriffen. Ursprüngliche Dauer, Verluste und Schaden werden nicht verwendet. Ausrüstung, Forschung und Drohnen stecken bereits in den Attributen des Berichts, ein reiner Ausrüstungstausch ändert das Ergebnis also nicht mehr. Truppengattungen: ein Panzer nimmt 20% weniger Schaden von Raketen, eine Rakete 20% weniger von Flugzeugen, ein Flugzeug 20% weniger von Panzern, jede andere Paarung bleibt unverändert. Keine Fähigkeiten, Kontrolle oder Schilde. Ein nach dem Zeitlimit des Modells unentschiedener Kampf ist ein Unentschieden. Experimentelle Regeln.'])
phrases.push(...`双方加成对比|Buff comparison|Buff-Vergleich
加成明细|Buff details|Buff-Details
科技加成|Research buffs|Forschungsbuffs
装饰加成|Decoration buffs|Dekorationsbuffs
皮肤加成|Skin buffs|Skin-Buffs
战术卡加成|Tactics card buffs|Taktikkarten-Buffs
其他加成|Other buffs|Sonstige Buffs
额外加成|Extra buffs|Extra-Buffs
单位加成|Unit buffs|Einheiten-Buffs
本页面不代为下载战报。请下载下面的文件，再用「导入 BIN」选择它。|This page does not download reports for you. Download the file below, then pick it with "Import BIN".|Diese Seite lädt Berichte nicht für dich herunter. Lade die Datei unten herunter und wähle sie dann mit „BIN importieren“.
↗ 下载战报文件|↗ Download the report file|↗ Berichtsdatei herunterladen
请先下载战报文件，再导入|Download the report file first, then import it|Lade zuerst die Berichtsdatei herunter und importiere sie
双方都导入|Import both|Beide importieren
云端同步|Cloud sync|Cloud-Sync
玩家库加密后存到云端；地址、密钥和口令只保存在这个浏览器。|The library is encrypted before it leaves this browser; URL, key and passphrase stay on this device.|Die Bibliothek wird vor dem Hochladen verschlüsselt; URL, Schlüssel und Passwort bleiben auf diesem Gerät.
Supabase 项目地址|Supabase project URL|Supabase-Projekt-URL
匿名密钥|anon public key|Öffentlicher anon-Schlüssel
库口令|Library passphrase|Bibliotheks-Passwort
连接并同步|Connect and sync|Verbinden und synchronisieren
关闭|Close|Schließen
请填地址、密钥和口令|Fill in the URL, key and passphrase|URL, Schlüssel und Passwort ausfüllen
云端同步完成，共|Cloud sync done,|Cloud-Sync fertig,
云端读取失败|Cloud read failed|Cloud-Lesen fehlgeschlagen
云端写入失败|Cloud write failed|Cloud-Schreiben fehlgeschlagen\n云端口令|Cloud token|Cloud-Token\n写入玩家库需要口令；只保存在这个浏览器。|Writing to the library needs a token; it stays on this device.|Schreiben in die Bibliothek braucht ein Token; es bleibt auf diesem Gerät.\n写入口令|Write token|Schreib-Token\n保存并同步|Save and sync|Speichern und synchronisieren\n已保存口令，正在同步|Token saved, syncing|Token gespeichert, wird synchronisiert\n已清除口令|Token cleared|Token gelöscht
加载中…|Loading…|Wird geladen…`.split('\n').map(x=>x.split('|')))
phrases.push(...`战报分析|Battle analysis|Kampf-Analyse
时长|Duration|Dauer
获胜|wins|gewinnt
胜负未判定|Undecided|Nicht entschieden
双方都还有兵力|Both sides still have troops|Beide Seiten haben noch Truppen
英雄|Hero|Held
输出|Damage|Schaden
占比|Share|Anteil
承伤|Damage taken|Erlittener Schaden
暴击率|Crit rate|Krit-Quote
被控|Controlled|Kontrolliert
主要技能|Top skills|Top-Fähigkeiten
其他|Other|Sonstige
观察|Observations|Beobachtungen
总输出|Total damage|Gesamtschaden
支援单位输出占比|Support damage share|Anteil Unterstützungsschaden
兵力剩余|Troops left|Verbleibende Truppen
落后|behind|zurück
输出集中在|Damage concentrated on|Schaden konzentriert auf
被控制次数|Times controlled|Kontrollanzahl
前排承伤占比|Front-line damage share|Anteil Frontlinie
暴击率更高|higher crit rate|höhere Krit-Quote
对方|the other side|die andere Seite
召唤物|Summons|Beschwörungen
未归属伤害|Unattributed damage|Nicht zugeordneter Schaden
怪物|Monster|Monster
建议|Advice|Empfehlungen
同英雄对比|Same hero on both sides|Derselbe Held auf beiden Seiten
你|you|du
等级 · 星级|Level · Stars|Stufe · Sterne
装备评分|Gear score|Ausrüstungswert
输出占比|Damage share|Schadensanteil
战报对比|Report comparison|Berichtsvergleich
指标|Metric|Kennzahl
变化|Change|Änderung
胜|win|Sieg
负|loss|Niederlage
未判定|undecided|unentschieden
领先|ahead|vorn
选择另一份战报对比|Compare with another report|Mit einem anderen Bericht vergleichen
建议培养第二输出点|build a second damage dealer|einen zweiten Schadensverursacher aufbauen
输出占比仅|damage share only|Schadensanteil nur
全场没有造成伤害|dealt no damage at all|hat überhaupt keinen Schaden verursacht
检查是否被控制或站位|check control and positioning|Kontrolle und Positionierung prüfen
技能释放次数|skill casts|Fähigkeitseinsätze
以下建议来自这份战报的数值对比，不是游戏公式的结论。|This advice comes from the numbers in this report, not from the game's formulas.|Diese Empfehlungen stammen aus den Zahlen dieses Berichts, nicht aus den Spielformeln.
两份战报里没有同名玩家，无法按玩家对比。|The two reports share no player name, so they cannot be compared per player.|Die beiden Berichte haben keinen gemeinsamen Spielernamen, daher ist kein Vergleich pro Spieler möglich.
变化 = B 减 A；只列出两份战报里同名的玩家与英雄。|Change = B minus A; only players and heroes that appear in both reports are listed.|Änderung = B minus A; nur Spieler und Helden, die in beiden Berichten vorkommen.
数据来自这份战报的动作日志与每单位统计，只描述数值，不解释游戏规则。|Numbers come from this report's action log and per-unit totals. They describe what happened; they do not explain the game's rules.|Die Zahlen stammen aus dem Aktionsprotokoll und den Einheitenwerten dieses Berichts. Sie beschreiben, was passiert ist, und erklären keine Spielregeln.`.split('\n').map(x=>x.split('|')))
phrases.push(...`战报上传|Upload report|Bericht hochladen
上传战报|Upload report|Bericht hochladen
上传|Upload|Hochladen
输入战报 ID 或识别截图，再点上传：ID 完整后会生成下载链接，点击或复制链接下载战报 .bin 文件，再上传该文件。|Enter a report ID or scan a screenshot, then press Upload: once the ID is complete a download link is generated; download the .bin file from the link and upload it.|Berichts-ID eingeben oder Screenshot scannen und Hochladen drücken: Sobald die ID vollständig ist, wird ein Download-Link erzeugt; die .bin-Datei über den Link herunterladen und hochladen.
下载战报文件|Download the report file|Berichtsdatei herunterladen
已点击下载|Download clicked|Download angeklickt
先填完整的 19 位战报 ID。|Enter the full 19-digit report ID first.|Zuerst die vollständige 19-stellige Berichts-ID eingeben.
复制下面的下载链接，在浏览器打开即可下载战报：|Copy the download link below and open it in a browser to download the report:|Download-Link unten kopieren und im Browser öffnen, um den Bericht herunterzuladen:
上传 .bin 文件|Upload the .bin file|.bin-Datei hochladen
选择文件|Choose file|Datei wählen
把第 1 步下载的文件选进来。|Pick the file downloaded in step 1.|Die in Schritt 1 geladene Datei wählen.
正在自动获取战报…|Fetching the report…|Bericht wird geladen…
ID 完整后会自动获取；也可以手动下载。|The report is fetched once the ID is complete; download it by hand if that fails.|Sobald die ID vollständig ist, wird der Bericht geladen; sonst manuell herunterladen.
重新获取|Fetch again|Erneut laden
自动获取已暂停，请点击或复制下面的下载链接下载战报后上传。|Auto-fetch is paused. Click or copy the download link below to download the report and upload it.|Automatisches Laden ist pausiert. Bericht über den Download-Link unten anklicken oder kopieren, herunterladen und hochladen.
游戏 CDN 限流，自动获取已暂停，请点击或复制下面的下载链接下载战报后上传。|The game CDN throttled us. Auto-fetch is paused; click or copy the download link below to download the report and upload it.|Das Spiel-CDN hat gedrosselt. Automatisches Laden ist pausiert; Bericht über den Download-Link unten anklicken oder kopieren, herunterladen und hochladen.
自动获取太频繁，请点击或复制下面的下载链接下载战报后上传。|Too many auto-fetches. Click or copy the download link below to download the report and upload it.|Zu viele automatische Abrufe. Bericht über den Download-Link unten anklicken oder kopieren, herunterladen und hochladen.
自动获取失败，请点击或复制下面的下载链接下载战报后上传。|Auto-fetch failed. Click or copy the download link below to download the report and upload it.|Automatisches Laden fehlgeschlagen. Bericht über den Download-Link unten anklicken oder kopieren, herunterladen und hochladen.
已读取|Read|Gelesen
选择导入哪一方|Choose which side to import|Zu importierende Seite wählen
读完文件后可选。|Available once the file is read.|Verfügbar, sobald die Datei gelesen ist.
确认导入|Confirm import|Import bestätigen
只上传战报|Upload the report only|Nur den Bericht hochladen
请先上传 .bin 文件|Upload the .bin file first|Zuerst die .bin-Datei hochladen
已保存战报|Report saved|Bericht gespeichert
本地战报保存失败|Report could not be saved locally|Bericht konnte lokal nicht gespeichert werden
本地战报删除失败|Report could not be deleted locally|Bericht konnte lokal nicht gelöscht werden
云端战报上传失败|Cloud report upload failed|Bericht konnte nicht hochgeladen werden
云端已接收战报|Cloud received the report|Bericht wurde empfangen
云端样本池跳过了非玩家对战战报|The cloud pool skipped this non-PvP report|Der Cloud-Datenpool hat diesen Nicht-PvP-Bericht übersprungen
并导入|and imported|und importiert
文件里的战报 ID 是|The report ID in the file is|Die Berichts-ID in der Datei ist
以文件为准|the file wins|die Datei gilt
这份战报不在本机，请先上传 .bin 文件|This report is not on this device; upload the .bin first|Dieser Bericht ist nicht auf diesem Gerät; zuerst die .bin hochladen
选择战报|Select a report|Bericht wählen
已上传战报|Uploaded reports|Hochgeladene Berichte
内置样本|Built-in samples|Eingebaute Beispiele
建议对象|Advice for|Empfehlungen für
下载|Download|Herunterladen
伤害|Damage|Schaden
删除这份战报|Delete this report|Diesen Bericht löschen
已删除这份战报|Report deleted|Bericht gelöscht
建议给进攻方|Advice for the attacker|Empfehlungen für den Angreifer
建议给防守方|Advice for the defender|Empfehlungen für den Verteidiger
选一份已上传的战报：分析在最上面，下面是输出与承伤面板，其余表格收在「详细数据」里。|Pick an uploaded report: the analysis is on top, then the damage dealt and taken panel; the other tables sit under "Detailed data".|Einen hochgeladenen Bericht wählen: oben die Analyse, darunter das Panel für verursachten und erlittenen Schaden; die übrigen Tabellen stehen unter „Detaildaten“.
还没有选战报。上传一份，或从下拉里选一份内置样本。|No report selected. Upload one, or pick a built-in sample from the dropdown.|Kein Bericht gewählt. Einen hochladen oder ein Beispiel aus der Liste wählen.
双方属性对比|Side-by-side attributes|Attribute beider Seiten
兵力战力|Troop power|Truppenkraft
战术卡战力|Tactical card power|Taktikkartenkraft
技能触发次数|Skill casts|Fähigkeitseinsätze
释放次数|Casts|Einsätze
命中|Hits|Treffer
占该英雄|Share of the hero|Anteil des Helden
时间线|Timeline|Zeitleiste
每秒双方输出 · 上排进攻方，下排防守方，方块是该秒伤害最高的一次释放|Damage per second for both sides · attacker on top, defender below; the square is the biggest cast of that second|Schaden pro Sekunde für beide Seiten · oben Angreifer, unten Verteidiger; das Kästchen ist der größte Einsatz der Sekunde
事件列表|Event list|Ereignisliste
伤害最高的 40 次释放，按时间排序。|The 40 highest-damage casts, in time order.|Die 40 schadenstärksten Einsätze, zeitlich sortiert.
次命中|hits|Treffer
两边各选一名玩家：可从已保存的玩家里挑，也可以上传战报导入。|Pick one player per side from the saved players, or upload a report to import one.|Pro Seite einen Spieler wählen: aus den gespeicherten oder einen Bericht hochladen.
仅使用有权查看的战报。支持单场 5 对 5 PvP，未知英雄显示编号。|Only use reports you may view. Supports a single 5v5 PvP fight; an unknown hero shows its ID.|Nur Berichte verwenden, die du ansehen darfst. Unterstützt einen einzelnen 5-gegen-5-PvP-Kampf; unbekannte Helden zeigen ihre Nummer.
无法加载预设，请手动上传战报|Could not load the presets; upload a report instead|Die Vorlagen konnten nicht geladen werden; bitte einen Bericht hochladen`.split('\n').map(x=>x.split('|')))
phrases.push(...`重新载入已保存的英雄|Reload saved heroes|Gespeicherte Helden neu laden
重新读取玩家库，每小时也会自动刷新一次。|The player library is re-read here and once an hour automatically.|Die Spielerbibliothek wird hier und automatisch einmal pro Stunde neu gelesen.
已刷新玩家库，共|Player library reloaded,|Spielerbibliothek neu geladen,
玩家库已是最新，共|Player library is up to date,|Spielerbibliothek ist aktuell,
刷新失败|Reload failed|Neuladen fehlgeschlagen
这个浏览器没有配置云端同步|No cloud sync is configured in this browser|In diesem Browser ist kein Cloud-Sync konfiguriert
科技进度对比|Research progress comparison|Forschungsfortschritt im Vergleich
加成|Buff|Buff`.split('\n').map(x=>x.split('|')))
phrases.push(...`阵容|Squad|Trupp
选一名已保存的玩家，查看阵容和详细数据。|Pick a saved player to see the line-up and its detailed data.|Einen gespeicherten Spieler wählen, um Aufstellung und Detaildaten zu sehen.
还没有选玩家。玩家库是空的，或先在模拟页导入一名玩家。|No player selected. The library is empty, or import a player on the Simulator tab first.|Kein Spieler gewählt. Die Bibliothek ist leer oder zuerst einen Spieler im Simulator importieren.
英雄数据|Hero data|Heldendaten
等级|Level|Stufe
星级|Stars|Sterne
专武战力|Weapon power|Waffenkraft`.split('\n').map(x=>x.split('|')))
phrases.push(...`模型|Model|Modell
样本池上传失败：需要先填写云端口令|Sample pool upload failed: set the cloud token first|Upload in den Sample-Pool fehlgeschlagen: zuerst das Cloud-Token eintragen`.split('\n').map(x=>x.split('|')))
phrases.push(...`战斗时间线 · 每秒|Battle timeline · per second|Kampfzeitleiste · pro Sekunde
剩余生命|Hit points left|Verbleibende LP
每秒伤害|Damage per second|Schaden pro Sekunde
这些英雄没有模型认识的技能，本次试算里不会造成伤害：|The model knows no skill of these heroes, so they deal no damage here:|Das Modell kennt keine Fähigkeit dieser Helden, daher verursachen sie hier keinen Schaden:
试算结果只代表这套简化规则下的胜场占比，可能与实战胜负相反，不能当作游戏实际胜率。输出来自技能时间线，见下方假设。|These shares apply only to the simplified rules and may reverse in game; they are not the real win rate. The damage comes from the skill timeline.|Diese Anteile gelten nur für die vereinfachten Regeln und können im Spiel umgekehrt sein; sie sind keine echte Siegquote. Der Schaden stammt aus der Fähigkeits-Zeitleiste.`.split('\n').map(x=>x.split('|')))
phrases.push(["每个英雄按样本池里实测的间隔，释放它携带且被样本池见过该英雄释放的技能；一次命中造成 战报里的英雄攻击 × 该技能实测的伤害/攻击 比值，再按模型的浮动比例随机变化，并按该英雄战报里的暴击率与暴击伤害暴击。目标按技能选：能解释九成以上施法的规则直接重演，其余按实测的站位权重抽取，猩猩按实测比例分摊命中。战前生命直接取战报里的值；战报没有下发生命值的英雄按 0 处理。兵种克制：坦克受到导弹的伤害减少 27.5%，导弹受到飞机的伤害减少 27.5%，飞机受到坦克的伤害减少 27.5%，其余组合不减伤。增益效果按实测重演：一次施法把它带的增益发给实测落点的单位，命中按施法者与目标当时的增益状态相对该技能实测时的状态缩放；暴击类增益与控制未重演；护盾按实测重演：一次施法把护盾发给实测落点的己方单位，命中先扣护盾再扣生命；命中再乘上承伤刻度：按目标抗性包、双方战力比与目标装备拟合的倍率，把技能表预测值校到战报实际值（实测只解释刻度方差的 16%，新战报里约四成单位落在 0.8–1.25 倍之间）；猩猩带战报里的生命与士兵入场，只承伤、不施放技能；模型包含已支持的无人机技能伤害和增益，无人机不会被选为攻击目标；样本池里没有的技能不释放；只施放一次的技能按实测时刻施放一次。胜负按剩余兵力判：单位剩余士兵按剩余生命比例折算，一方士兵全灭即判负。超过模型的时长上限仍未分胜负计平局。仅用于比较假设，不是游戏公式。",'Each hero casts the skills it carries that the sample pool has seen that hero cast, each on the interval the pool measured. A hit deals the attack the report gives the hero times the damage per point of attack measured for that skill, varies by the spread of the model and crits with the crit rate and crit damage the report gives that hero. Targets follow the skill: a rule that explains 90% or more of its casts is replayed, and any other skill draws its targets from the measured slot weights, with the Gorilla taking the share of the hits the log shows. Pre-battle hit points come from the report; a hero whose report sends no hit points counts as 0. Troop counters: a tank takes 27.5% less from a missile, a missile takes 27.5% less from an aircraft, an aircraft takes 27.5% less from a tank, and every other pairing is unchanged. Buffs are replayed as measured: a cast hands the buffs it applies to the units the log shows them land on, and a hit is scaled by the buff state of its caster and its target against the state that skill was measured in. Crit buffs and control are not replayed; shields are replayed as measured: a cast hands the shield it gives to the units of its own side the log shows it land on, and a hit eats the shield before it reaches the hit points; a hit is then scaled by the damage-taken scale: a factor fitted on the resistance package of the target, the power ratio of the two sides and the gear of the target, which moves the value the skill table predicts to the value the report shows (the fit explains 16% of the variance, and about four units in ten land within 0.8 to 1.25 times on reports it never saw); the Gorilla stands on the field with the hit points and the soldiers the report gives it and only takes damage, it casts nothing; the model includes damage and buffs from supported drone skills, but the drone cannot be targeted; a skill the pool has never seen is not cast, and a skill that is cast once goes off once, at the moment the log shows. The winner is the side with troops left: a unit keeps the share of its soldiers its remaining hit points allow, and a side with no soldiers left has lost. A fight still undecided after the time limit of the model is a draw. Experimental rules only.','Jeder Held setzt die Fähigkeiten ein, die er trägt und die der Sample-Pool bei diesem Helden gesehen hat, jeweils im gemessenen Intervall. Ein Treffer verursacht den Angriffswert des Helden aus dem Bericht mal dem für diese Fähigkeit gemessenen Schaden pro Angriffspunkt, schwankt um die Streuung des Modells und kritisiert mit Krit-Quote und Krit-Schaden aus dem Bericht. Ziele folgen der Fähigkeit: eine Regel, die 90% oder mehr der Einsätze erklärt, wird nachgespielt, jede andere Fähigkeit zieht ihre Ziele aus den gemessenen Platzgewichten, wobei der Gorilla den Anteil der Treffer abbekommt, den das Protokoll zeigt. LP vor dem Kampf stammen aus dem Bericht; ein Held ohne LP im Bericht zählt 0. Truppengattungen: ein Panzer nimmt 27,5% weniger Schaden von Raketen, eine Rakete 27,5% weniger von Flugzeugen, ein Flugzeug 27,5% weniger von Panzern, jede andere Paarung bleibt unverändert. Buffs werden wie gemessen nachgespielt: Ein Einsatz gibt die Buffs, die er anwendet, an die Einheiten weiter, auf denen sie im Protokoll landen, und ein Treffer wird mit dem Buff-Zustand von Angreifer und Ziel relativ zum Zustand skaliert, in dem diese Fähigkeit gemessen wurde. Krit-Buffs und Kontrolle werden nicht nachgespielt; Schilde werden wie gemessen nachgespielt: Ein Einsatz gibt den Schild an die Einheiten der eigenen Seite weiter, auf denen er im Protokoll landet, und ein Treffer zehrt zuerst am Schild, bevor er die LP erreicht; ein Treffer wird danach mit dem Schadensfaktor skaliert: einem auf das Widerstandspaket des Ziels, das Kräfteverhältnis beider Seiten und die Ausrüstung des Ziels gefitteten Faktor, der den von der Fähigkeitstabelle vorhergesagten Wert auf den Wert des Berichts bringt (der Fit erklärt 16% der Varianz, und rund vier von zehn Einheiten liegen bei neuen Berichten innerhalb von 0,8 bis 1,25); der Gorilla steht mit den LP und den Soldaten aus dem Bericht auf dem Feld und nimmt nur Schaden, er setzt keine Fähigkeit ein; das Modell berücksichtigt Schaden und Buffs unterstützter Drohnenfähigkeiten, aber die Drohne kann nicht als Ziel gewählt werden; eine Fähigkeit, die der Pool nie gesehen hat, wird nicht eingesetzt, und eine Fähigkeit, die einmal eingesetzt wird, geht einmal im gemessenen Moment los. Es gewinnt die Seite, die noch Truppen hat: eine Einheit behält so viele Soldaten, wie ihre verbleibenden LP erlauben, und eine Seite ohne Soldaten hat verloren. Ein nach dem Zeitlimit des Modells unentschiedener Kampf ist ein Unentschieden. Experimentelle Regeln.'])
phrases.push(...`阵亡|Killed|Gefallen
住院|Hospital|Krankenhaus
受伤|Injured|Verwundet
存活|Survive|Überlebt
无人机等价输出|Drone equivalent damage|Äquivalenter Drohnenschaden
无人机等价承伤|Drone equivalent damage taken|Äquivalenter erlittener Drohnenschaden
无人机攻击力未知，本次未计算其技能的直接伤害。|Drone attack power is unknown. Its direct skill damage was not calculated.|Der Angriffswert der Drohne ist unbekannt. Der direkte Schaden ihrer Fähigkeiten wurde nicht berechnet.
无人机命中伤害|Drone hit damage|Trefferschaden der Drohne
无人机承伤（未建模）|Drone damage taken (not modeled)|Schaden an der Drohne (nicht modelliert)
战斗统计|Battle statistics|Kampfstatistik
模拟含兵力、猩猩承伤、护盾与无人机命中伤害；无人机承伤未建模|The engine simulates the troops, the Gorilla taking damage, the shields and the hits the drone lands; the drone taking damage is not modelled|Die Simulation rechnet Truppen, den Schaden am Gorilla, die Schilde und die Treffer der Drohne mit; der Schaden an der Drohne ist nicht modelliert
详细数据|Detailed data|Detaildaten`.split('\n').map(x=>x.split('|')))
phrases.push(...`进展|Progress|Fortschritt
V4 根据真实战报估算阵容、技能和装备变化对战斗的影响。|V4 uses battle reports to estimate how lineups, skills and gear affect a fight.|V4 schätzt anhand von Kampfberichten, wie Aufstellungen, Fähigkeiten und Ausrüstung einen Kampf beeinflussen.
已上线|Available now|Bereits verfügbar
A/B 玩家选择和模拟进度固定在顶部，运行时可查看实时进度。|A/B player selection and live progress stay pinned at the top while the simulation runs.|A/B-Spielerauswahl und Live-Fortschritt bleiben während der Simulation oben sichtbar.
带猩猩的阵容在玩家名称后的阵容缩写前显示 G；英雄仍按站位排序。|Lineups with a Gorilla show G before the lineup initials next to the player name. Hero initials still follow position order.|Bei Aufstellungen mit Gorilla steht ein G vor dem Aufstellungskürzel neben dem Spielernamen. Die Heldenkürzel folgen weiterhin der Position.
当前模型与历史评估|Current model and past evaluation|Aktuelles Modell und bisherige Auswertung
以下是发布模型当时的留出集评估，不是新一轮独立盲测。|These holdout results were recorded for the published model at the time. They are not from a new independent blind test.|Diese Ergebnisse stammen aus der damaligen Auswertung des veröffentlichten Modells mit zurückgehaltenen Berichten, nicht aus einem neuen unabhängigen Blindtest.
离线验证中|In offline validation|In der Offline-Prüfung
正在用旧战报分别核对技能施放、命中和护盾记录。离线结论尚未并入线上模型。|We are checking skill casts, hits and shield events separately against past battle reports. These findings are not in the live model yet.|Wir prüfen Fähigkeitseinsätze, Treffer und Schildereignisse getrennt anhand älterer Kampfberichte. Die Erkenntnisse sind noch nicht im Live-Modell.
已经查看过的战报只用于复查，不再算作独立验证样本。|Previously reviewed reports are used only for regression checks, not independent validation.|Bereits gesichtete Berichte dienen nur zur Überprüfung bisheriger Ergebnisse, nicht zur unabhängigen Validierung.
收集未查看、未参与拟合的 PvP 战报，按阵容和对手分组后做独立验证。|Collect unseen PvP reports that were not used for fitting, then group them by lineup and opponent for independent validation.|Für die unabhängige Validierung werden neue, noch nicht ausgewertete PvP-Berichte gesammelt, die nicht zur Modellanpassung dienten. Sie werden nach Aufstellung und Gegner gruppiert.
先核对命中次数、目标和伤害，再比较战斗时长和胜负。|Check hit counts, targets and damage first, then compare fight duration and outcomes.|Zuerst Trefferzahlen, Ziele und Schaden prüfen, danach Kampfdauer und Ausgang vergleichen.
部分支持与已知限制|Partial support and known limits|Teilweise unterstützt und bekannte Grenzen
伤害校正 · |Damage correction · |Schadenskorrektur · 
已开启|On|An
已关闭|Off|Aus
正在读取已发布模型|Loading the published model|Das veröffentlichte Modell wird geladen
当前模型没有可显示的留出集评估数据|No holdout metrics available for this model|Für dieses Modell liegen keine Testergebnisse vor
评估样本 · |Evaluation sample · |Teststichprobe · 
场训练，| training, | Training, 
场留出| holdout| Test
胜负预测正确 · |Correct winner predictions · |Korrekte Siegprognosen · 
战斗时长平均绝对误差 · |Fight duration mean absolute error · |Mittlerer absoluter Fehler der Kampfdauer · 
英雄伤害占本方总伤害比例的平均相对误差 · |Mean relative error in hero damage share · |Mittlerer relativer Fehler des Heldenschadensanteils · 
Brier 分数（越低越好） · |Brier score (lower is better) · |Brier-Score (niedriger ist besser) · 
部分实现与待完善|Partial support and next steps|Teilweise unterstützt und nächste Schritte
英雄按样本中的施法间隔和目标规则释放技能。模拟包含兵种克制、增益和护盾。|Heroes cast using observed timings and targeting rules. The simulation includes unit counters, buffs and shields.|Helden nutzen beobachtete Zauberintervalle und Zielregeln. Die Simulation berücksichtigt Konter, Buffs und Schilde.
伤害校正按目标抗性、双方战力比和目标装备调整伤害。|Damage correction accounts for target resistance and gear as well as the power ratio between sides.|Die Schadenskorrektur berücksichtigt Resistenz und Ausrüstung des Ziels sowie das Kräfteverhältnis.
可以互换英雄站位或同类型装备。修改后请重新模拟，上次结果会保留并标记为旧结果。|Swap hero positions or gear of the same type, then rerun the simulation. The previous result stays visible and is marked as outdated.|Tausche Heldenpositionen oder Ausrüstung desselben Typs und starte die Simulation erneut. Das vorige Ergebnis bleibt sichtbar und wird als veraltet markiert.
换装会影响装备评分。模拟中的基础攻击和生命仍来自战报。|Gear swaps affect the gear score. Base attack and HP still come from the report.|Ausrüstungstausch ändert den Ausrüstungswert. Basisangriff und LP stammen weiterhin aus dem Bericht.
模型包含已支持的无人机技能伤害和增益，无人机不会被选为攻击目标。猩猩带兵入场、可以承伤，但还不会造成伤害。|The model includes damage and buffs from supported drone skills, but the drone cannot be targeted. The Gorilla brings troops and can take damage, but does not deal damage in the simulation.|Das Modell berücksichtigt Schaden und Buffs unterstützter Drohnenfähigkeiten, aber die Drohne kann nicht als Ziel gewählt werden. Der Gorilla bringt Truppen mit und kann Schaden nehmen, teilt in der Simulation aber keinen Schaden aus.
有兵力数据时按剩余生命比例估算剩余兵力。缺少兵力数据时，按可被攻击的单位是否还存活判定落败。|Remaining troops are estimated from remaining HP. When troop data is missing, a side loses once it has no surviving targetable units.|Verbleibende Truppen werden anhand der LP geschätzt. Ohne Truppendaten verliert eine Seite, sobald keine angreifbare Einheit überlebt.
基础暴击按战报属性计算。暴击类增益和控制效果尚未实现。|Base critical hits use report stats. Critical-hit buffs and crowd control are still pending.|Basis-Krits verwenden Berichtswerte. Krit-Buffs und Kontrolleffekte fehlen noch.
需要更多战力差距大的对局来校准伤害和胜负预测。极端战力差的对局仍可能判反。|We need more reports with large power gaps to calibrate damage and winner predictions. Extreme matchups can still produce the wrong winner.|Wir brauchen mehr Berichte mit großen Kraftunterschieden, um Schaden und Siegprognosen zu kalibrieren. Bei extremen Paarungen kann der falsche Sieger vorhergesagt werden.
结果是当前模型下模拟场次的胜场占比，实战结果可能不同。|Results show the share of trials won under the current model. Live battles can turn out differently.|Die Ergebnisse zeigen den Sieganteil im aktuellen Modell. Echte Kämpfe können anders ausgehen.
关键保护|Key protection|Wichtiger Schutz
战末仍有生命|HP remaining at battle end|Am Kampfende noch LP
保护覆盖命中|Hits covered by protection|Durch Schutz abgedeckte Treffer
覆盖期间记录承伤|Logged damage during coverage|Erfasster Schaden während des Schutzes
仅显示已识别的减伤增益。多个技能可能覆盖同一命中，记录承伤不等于减免量。|Shows recognized damage reduction buffs. Skills can cover the same hit. Logged damage is the recorded damage during coverage.|Zeigt erkannte Schadensminderungsbuffs. Mehrere Fähigkeiten können denselben Treffer abdecken. Angegeben ist der erfasste Schaden während des Schutzes.
关键窗口内没有可确认的减伤覆盖记录。|No confirmed damage reduction coverage in the key windows.|Kein bestätigter Schadensminderungsschutz in den wichtigen Phasen.
关键伤害窗口|Key damage windows|Wichtige Schadensphasen
该段伤害领先|logged damage lead in this window|Schadensvorsprung in dieser Phase
主要目标|Main target|Hauptziel
实际兵种对位|Observed unit-type matchups|Beobachtete Truppentyp-Duelle
不利兵种对位命中|Hits into a counter|Treffer gegen einen Konter
命中比例仅统计双方兵种已知的有效伤害事件。|Counts include only damaging hits where both unit types are known.|Gezählt werden nur schadenswirksame Treffer mit bekannten Truppentypen auf beiden Seiten.
没有记录到可确认的不利兵种命中。|No confirmed hits into a unit-type counter.|Keine bestätigten Treffer gegen einen Truppentyp-Konter.
没有可用的伤害事件。|No usable damage events.|Keine auswertbaren Schadensereignisse.
下一场可以试什么|What to test next|Was du als Nächstes testen kannst
试换前排 1 和前排 2|Try swapping Front 1 and Front 2|Vorne 1 und 2 testweise tauschen
承受该段对方记录伤害的|took this share of the opponent’s logged damage in the window|erlitt diesen Anteil des gegnerischen Schadens in dieser Phase
另一名前排起始生命更高。用相同对手重新模拟，比较前排承伤和战后剩余兵力。|The other front hero starts with more HP. Simulate against the same opponent and compare front-row damage taken and surviving troops.|Der andere Frontheld startet mit mehr LP. Simuliere gegen denselben Gegner und vergleiche den Schaden in der ersten Reihe und die überlebenden Truppen.
这份战报没有足够证据推荐具体换位。|This report has too little evidence for a specific swap.|Dieser Bericht liefert zu wenig Hinweise für einen konkreten Tausch.
动作日志不完整，关键窗口仅供参考。|The action log is incomplete. Use these windows as a guide.|Das Aktionsprotokoll ist unvollständig. Die Phasen dienen zur Orientierung.
其他观察|Other observations|Weitere Beobachtungen
模拟器进展|Simulator progress|Simulator-Fortschritt
这台试算器，是把真实战报拆开、量出每一下伤害怎么来的之后照着做的。这里记着它现在会什么、接下来做什么、还有哪些做不到。|This simulator was built by taking real battle reports apart and measuring where every point of damage comes from. This page records what it does today, what comes next and what it still cannot do.|Dieser Simulator entstand, indem echte Kampfberichte zerlegt und gemessen wurde, woher jeder Schadenspunkt kommt. Diese Seite hält fest, was er heute kann, was als Nächstes kommt und was er noch nicht kann.
现在会什么|What it does today|Was er heute kann
英雄按真实节奏放技能：不再每秒固定打一套，而是照着战报里实测的间隔，放它带的技能。|Heroes cast at their real rhythm: no longer one fixed set every second, but the skills they carry, on the intervals the reports show.|Helden setzen ihre Fähigkeiten im echten Rhythmus ein: nicht mehr jede Sekunde ein festes Set, sondern die Fähigkeiten, die sie tragen, in den im Bericht gemessenen Abständen.
增益和护盾照战报重演：一次施法把增益和护盾发给实际落到的单位；挨打时先扣护盾，再扣生命。|Buffs and shields are replayed as the reports show them: a cast hands them to the units they really landed on, and a hit eats the shield before it reaches the hit points.|Buffs und Schilde werden wie im Bericht nachgespielt: Ein Einsatz gibt sie an die Einheiten, auf denen sie wirklich landeten, und ein Treffer zehrt zuerst am Schild, dann an den LP.
猩猩和兵力：猩猩带着战报里的生命和士兵上场挨打；哪一方的士兵先打光，哪一方就判负。|Gorilla and troops: the Gorilla stands on the field with the hit points and the soldiers the report gives it and takes damage; the side whose soldiers run out first loses.|Gorilla und Truppen: Der Gorilla steht mit den LP und den Soldaten aus dem Bericht auf dem Feld und nimmt Schaden; die Seite, deren Soldaten zuerst aufgebraucht sind, verliert.
换站位：在页面上点两个英雄就能对调，结果会跟着变。|Swapping positions: click two heroes on the page to trade their slots, and the result follows.|Plätze tauschen: Zwei Helden auf der Seite anklicken tauscht ihre Plätze, und das Ergebnis ändert sich mit.
换武器：现在也会改变结果，但只认装备的等级、进阶和高阶件数；攻击和生命还是照战报里的数值，所以有些对调结果不变。|Swapping weapons now changes the result too, but only through the level, the promotion and the number of top-tier pieces of the gear; attack and hit points still come from the report, so some swaps change nothing.|Waffen tauschen ändert jetzt ebenfalls das Ergebnis, aber nur über Stufe, Aufwertung und Anzahl der hochstufigen Teile der Ausrüstung; Angriff und LP stammen weiter aus dem Bericht, daher ändern manche Tausche nichts.
伤害校正（刚做完，要不要默认打开还没定）：战报里实际打出的伤害，和按技能表算出来的预期伤害并不一样；差多少，主要看挨打的人身上的抗性、双方战力差多少、以及他穿的装备。|Damage correction (just finished, whether it should be on by default is still open): the damage a report actually shows is not what the skill table predicts; the gap depends mostly on the resistances of the target, the power gap between the two sides and the gear it wears.|Schadenskorrektur (gerade fertig, ob sie standardmäßig an sein soll, ist noch offen): Der Schaden, den ein Bericht zeigt, ist nicht der, den die Fähigkeitstabelle vorhersagt; die Lücke hängt vor allem von den Resistenzen des Ziels, dem Kräfteunterschied beider Seiten und seiner Ausrüstung ab.
现在准到什么程度|How accurate it is|Wie genau er ist
胜负：线上模型在没见过的战报里，猜对大约 85%。|Win or loss: the live model guesses right on about 85% of the reports it has never seen.|Sieg oder Niederlage: Das Live-Modell liegt bei rund 85% der Berichte richtig, die es nie gesehen hat.
战斗时长：平均差 6.5 秒。|Battle length: off by 6.5 seconds on average.|Kampfdauer: im Schnitt 6,5 Sekunden daneben.
每个英雄打了多少伤害：还有明显误差，大约差一倍，这是接下来要改的。|How much damage each hero dealt: still clearly off, by about a factor of two, and that is next on the list.|Wie viel Schaden jeder Held verursacht hat: noch deutlich daneben, etwa um den Faktor zwei, das kommt als Nächstes.
接下来做什么|What comes next|Was als Nächstes kommt
把新抓的战报放进战报库（现在 72 份），让模型见到战力差更大的对局。|Put the newly fetched reports into the report library (72 today), so the model sees fights with a wider power gap.|Die neu geholten Berichte in die Berichtsbibliothek legen (heute 72), damit das Modell Kämpfe mit größerem Kräfteunterschied sieht.
让上面那个伤害校正公平地参与校准，再决定页面上要不要默认打开。|Let the damage correction above take part in the calibration on fair terms, then decide whether it should be on by default on the page.|Die Schadenskorrektur oben fair in die Kalibrierung einbeziehen und dann entscheiden, ob sie auf der Seite standardmäßig an sein soll.
士兵、无人机和猩猩还要再打磨：士兵现在只按剩余生命折算；无人机和猩猩只挨打、不出手，它们打出的伤害还没算进去。|Soldiers, the drone and the Gorilla still need polish: soldiers are only converted from remaining hit points; the drone and the Gorilla only take damage and never strike, so the damage they deal is not counted yet.|Soldaten, Drohne und Gorilla brauchen noch Feinschliff: Soldaten werden nur aus den verbleibenden LP umgerechnet; Drohne und Gorilla nehmen nur Schaden und schlagen nicht zurück, ihr Schaden zählt noch nicht.
换武器现在是权宜之计：要做到真正换装，得知道每件装备加多少攻击和生命，游戏里没有这张表。|Swapping weapons is a stopgap: a real swap needs to know how much attack and hit points each piece of gear adds, and the game ships no such table.|Waffen tauschen ist eine Übergangslösung: Für einen echten Tausch müsste man wissen, wie viel Angriff und LP jedes Ausrüstungsteil bringt, und das Spiel liefert keine solche Tabelle.
还没做的：暴击类增益和控制效果。|Not done yet: crit buffs and control effects.|Noch nicht gemacht: Krit-Buffs und Kontrolleffekte.
之后还要优化技能释放：现在技能的间隔、目标数量和落点照战报实测重演，接下来要让释放时机更贴近实战。|Skill casting comes later: today the interval, the number of targets and where a skill lands are replayed as measured, and next the timing of casts should come closer to real fights.|Das Einsetzen der Fähigkeiten kommt später: Heute werden Abstand, Zielanzahl und Landepunkt wie gemessen nachgespielt, als Nächstes soll der Zeitpunkt näher an echten Kämpfen liegen.
已知会判错：战力差好几倍的极端对局，胜负可能判反。|Known to be wrong: in extreme fights with a power gap of several times, the winner may come out reversed.|Bekannt falsch: In extremen Kämpfen mit mehrfachem Kräfteunterschied kann der Sieger verdreht sein.
它不保证什么|What it does not promise|Was er nicht verspricht
结果只代表这套简化规则下谁赢的场次多，可能和实际打起来相反，不是游戏里的真实胜率。|A result only says which side wins more often under these simplified rules; it may be the opposite of a real fight and is not the real win rate in the game.|Ein Ergebnis sagt nur, welche Seite unter diesen vereinfachten Regeln öfter gewinnt; es kann im echten Kampf umgekehrt sein und ist keine echte Siegquote im Spiel.`.split('\n').map(x=>x.split('|')))
phrases.push(...`查看成长|See progress|Fortschritt ansehen
收起成长报告|Hide progress|Fortschritt ausblenden
成长报告|Squad progress|Truppfortschritt
阵容战力|Squad power|Truppkampfkraft
战斗日期未知|Battle date unknown|Kampfdatum unbekannt
较低战力|Lower power|Niedrigere Kampfkraft
较高战力|Higher power|Höhere Kampfkraft
基准战力|Baseline power|Ausgangskampfkraft
技能等级|Skill level|Fähigkeitsstufe
装备品质|Gear quality|Ausrüstungsqualität
个百分点|pp|Pp.
芯片等级|Chip level|Chipstufe
芯片星级|Chip stars|Chipsterne
组件等级|Component level|Komponentenstufe
组件进度|Component progress|Komponentenfortschritt
英雄等级|Hero level|Heldenstufe
英雄星级|Hero stars|Heldensterne
专武等级|Exclusive weapon level|Spezialwaffenstufe
装备更换|Gear replaced|Ausrüstung gewechselt
装备星级|Gear stars|Ausrüstungssterne
装备阶级|Gear tier|Ausrüstungsrang
装备等级|Gear level|Ausrüstungsstufe
科技进度|Research progress|Forschungsfortschritt`.split('\n').map(x=>x.split('|')))
phrases.push(...`本次模拟未安排以下单位施放技能。|No skill casts are scheduled for these units in this simulation.|Für diese Einheiten sind in dieser Simulation keine Fähigkeitseinsätze vorgesehen.
本次模拟未安排施放的技能|Skills without scheduled casts in this simulation|Fähigkeiten ohne geplanten Einsatz in dieser Simulation`.split('\n').map(x=>x.split('|')))
phrases.push(...`Gorilla · 无人机与辅助单位|Gorilla & drone|Gorilla und Drohne
这份存档没有主宰训练数据，重新导入战报可以补齐。|This save carries no Overlord training data. Import the report again to fill it in.|Dieser Speicherstand trägt keine Overlord-Trainingswerte. Importiere den Bericht erneut, um sie zu ergänzen.`.split('\n').map(x=>x.split('|')))
phrases.push(...`专武攻击强化|Exclusive weapon attack boost|Spezialwaffen-Angriffsverstärkung
专武生命强化|Exclusive weapon HP boost|Spezialwaffen-LP-Verstärkung
专武防御强化|Exclusive weapon defense boost|Spezialwaffen-Verteidigungsverstärkung`.split('\n').map(x=>x.split('|')))
const dictionary=()=>new Map(phrases.map(row=>[row[0],row[['zh','en','de'].indexOf(language)]]))
let dict=dictionary()
const tokens=new RegExp([...dict.keys()].sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^$()|[\]{}\\]/g,'\\$&')).join('|'),'g')
export function tr(s){return language==='zh'?s:s.replace(tokens,k=>dict.get(k))}
const selector=document.querySelector('#language')
selector.value=language
// The inline script in page.html may already have painted the header and title; keep the Chinese source.
const zh=window.__WARLOG_ZH__||null
const originals=new WeakMap(),placeholders=new WeakMap(),titleZh=(zh&&zh.title)||document.title
selector.onchange=()=>{language=localStorage.warLang=selector.value;dict=dictionary();document.documentElement.lang=language;document.title=tr(titleZh);localize()}
document.documentElement.lang=language
export function localize(){
 const navZh=zh&&zh.nav
 // Write only on a change: every write is a mutation that calls localize again.
 if(navZh)document.querySelectorAll('nav a').forEach((a,i)=>{if(navZh[i]==null)return;const v=tr(navZh[i]);if(a.textContent!==v)a.textContent=v})
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
 for(let n;n=walker.nextNode();)if(!n.parentElement.closest('#language,script,style,[translate=no]'+(navZh?',nav a':''))){if(!originals.has(n))originals.set(n,n.data);let v=tr(originals.get(n));if(n.data!==v)n.data=v}
 document.querySelectorAll('[aria-label]').forEach(e=>{if(!originals.has(e))originals.set(e,e.getAttribute('aria-label'));e.ariaLabel=tr(originals.get(e))})
 document.querySelectorAll('[placeholder]').forEach(e=>{if(!placeholders.has(e))placeholders.set(e,e.getAttribute('placeholder'));e.placeholder=tr(placeholders.get(e))})
}
{document.title=tr(titleZh);localize();new MutationObserver(localize).observe(document.body,{childList:true,subtree:true})}
