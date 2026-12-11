export const browserLang=(navigator.language||'en').toLowerCase().split(/[-_]/)[0]
export const savedLang=localStorage.getItem('warLang')
export let language=['en','de','zh'].includes(savedLang)?savedLang:['zh','de'].includes(browserLang)?browserLang:'en'
export const phrases=`战报实验室|Battle lab|Kampflabor
战报档案|Reports|Berichte
对战模拟|Simulator|Simulator
输入战报 ID 或识别截图，再选择要查看的一方。|Enter a report ID or scan a screenshot, then select a side.|Berichts-ID eingeben oder Screenshot scannen und eine Seite wählen.
两边可用不同战报。各选一方，调整站位和装备后试算。|Choose a side from each report, then adjust positions and gear.|Pro Bericht eine Seite wählen und Positionen und Ausrüstung anpassen.
本地解析 · 不上传截图|Screenshots stay on your device|Screenshots bleiben auf deinem Gerät
模拟 1,000 场|Run 1,000 battles|1.000 Kämpfe starten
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
原战兵损|Troops lost|Verluste
原战时长|Duration|Dauer
点击英雄展开详细数据|Select a hero for details|Held für Details auswählen
选中英雄，再点另一人交换站位|Select two heroes to swap positions|Zwei Helden zum Tauschen wählen
已选|Selected|Auswahl
再点取消|Select again to cancel|Erneut antippen zum Abbrechen
还原阵容|Reset lineup|Zurücksetzen
兵力|Troops|Truppen
科技战力|Tech power|Forschungskraft
无人机等级|Drone level|Drohnenstufe
芯片总等级|Total chip level|Chip-Gesamtstufe
英雄详情与装备|Heroes & gear|Helden und Ausrüstung
装备互换|Swap gear|Ausrüstung tauschen
装备与详情|Gear & details|Ausrüstung & Details
原战输出|Damage|Schaden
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
实验试算 · 1,000 场|Trial · 1,000 battles|Test · 1.000 Kämpfe
固定随机种子 · 平均|Fixed seed · Average|Fester Startwert · Mittel
平局|Draws|Unentschieden
实验模型未校准，可能与实战胜负相反。仅代表简化规则下的胜场占比，不能当作游戏实际胜率。原战伤害受对手影响，见下方假设。|Uncalibrated simulation. Outcomes may reverse in game. These shares apply only to the simplified rules. Prior damage depends on the opponent.|Unkalibrierte Simulation. Im Spiel kann das Ergebnis umgekehrt sein. Anteile gelten nur für die vereinfachten Regeln. Ursprünglicher Schaden hängt vom Gegner ab.
无法加载预设，请手动导入战报|Import a report manually. Preset unavailable.|Vorgabe nicht verfügbar. Bericht manuell importieren.
数据不完整|Incomplete data|Unvollständige Daten
格式不支持|Unsupported format|Format nicht unterstützt
文件长度错误|Invalid file length|Ungültige Dateilänge
不是支持的战报格式|Unsupported report|Bericht nicht unterstützt
仅支持双方各 5 名英雄的单场 PvP 回放|Only single 5v5 PvP replays supported|Nur einzelne 5v5-PvP-Wiederholungen
不支持的阵容布局|Unsupported formation|Formation nicht unterstützt
请先裁剪战报截图|Crop the screenshot first|Screenshot zuerst zuschneiden
没有识别到 19 位 ID，请使用含底部编号的完整竖屏战报截图或手动输入|ID missing. Use a full portrait screenshot with ID at the bottom or enter it manually.|ID fehlt. Vollständiges Hochformat mit ID unten verwenden oder manuell eingeben.
进攻方|Attacker|Angriff
防守方|Defender|Verteidigung
读取|Load|Laden
次||
秒|s|s
槽|Slot|Platz
前|Front |Vorn 
后|Back |Hinten 
星|Stars|Sterne
阶|Tier|Stufe `.split('\n').map(x=>x.split('|'))
phrases.push(["\u6bcf\u79d2\u540c\u65f6\u884c\u52a8\uff0c\u4f18\u5148\u968f\u673a\u653b\u51fb\u5b58\u6d3b\u524d\u6392\uff0c15% \u6982\u7387\u6539\u9009\u5168\u961f\u968f\u673a\u76ee\u6807\u3002\u57fa\u7840\u8f93\u51fa\u53d6\u539f\u6218\u6bcf\u540d\u82f1\u96c4\u4f24\u5bb3\u9664\u4ee5\u539f\u6218\u65f6\u957f\uff0c\u4e0e\u5168\u961f\u5747\u503c\u6309 7:3 \u6df7\u5408\u3002\u6bcf\u6b21\u8f93\u51fa\u6d6e\u52a8 \u00b120%\uff0c20% \u6982\u7387\u66b4\u51fb\u81f3 1.6 \u500d\u3002\u88c5\u5907\u8bc4\u5206\u4e3a\u7b49\u7ea7 + \u8fdb\u9636\u7801 + \u54c1\u8d28\u9996\u4f4d \u00d7 5\uff0c\u69fd 1\u30013 \u5f71\u54cd\u8f93\u51fa\uff0c2\u30014 \u5f71\u54cd\u751f\u547d\uff0c\u6bcf\u5206\u5dee 0.5%\u3002\u4ec5\u7528\u4e8e\u6bd4\u8f83\u5047\u8bbe\uff0c\u4e0d\u662f\u6e38\u620f\u516c\u5f0f\u3002\u79d1\u6280\u548c\u65e0\u4eba\u673a\u4ec5\u901a\u8fc7\u539f\u59cb\u6570\u636e\u95f4\u63a5\u4f53\u73b0\uff0c\u672a\u91cd\u6f14\u6280\u80fd\u3001\u63a7\u5236\u3001\u62a4\u76fe\u548c\u5175\u79cd\u514b\u5236\u3002120 \u79d2\u672a\u5206\u80dc\u8d1f\u8ba1\u5e73\u5c40\u3002",'Every second both teams act together. Targets are random front-line survivors, with a 15% chance to pick from all survivors. DPS blends original damage per second and team average 70:30. Variation ±20%, 20% chance of 1.6× critical damage. Gear score = level + promotion code + first quality digit × 5. Slots 1/3 affect damage and 2/4 HP by 0.5% per point. Tech and drones are implicit. Skills, control, shields and counters are omitted. Draw at 120 s. Experimental rules only.','Beide Seiten handeln jede Sekunde gleichzeitig. Zufälliges lebendes Ziel vorne, zu 15% aus allen Reihen. Schaden pro Sekunde aus Originalkampf und Teamdurchschnitt im Verhältnis 70:30. Schwankung ±20%, 20% Chance auf 1,6-fachen Schaden. Ausrüstungswert = Stufe + Aufstiegscode + erste Qualitätsziffer × 5. Plätze 1/3 ändern Schaden, 2/4 LP um 0,5% pro Punkt. Forschung und Drohne nur indirekt. Keine Fähigkeiten, Kontrolle, Schilde oder Konter. Nach 120 s unentschieden. Experimentelle Regeln.'])
phrases.push(...`双方加成对比|Buff comparison|Buff-Vergleich
加成明细|Buff details|Buff-Details
科技加成|Research buffs|Forschungsbuffs
装饰加成|Decoration buffs|Dekorationsbuffs
皮肤加成|Skin buffs|Skin-Buffs
战术卡加成|Tactics card buffs|Taktikkarten-Buffs
其他加成|Other buffs|Sonstige Buffs
额外加成|Extra buffs|Extra-Buffs
单位加成|Unit buffs|Einheiten-Buffs`.split('\n').map(x=>x.split('|')))
const dictionary=()=>new Map(phrases.map(row=>[row[0],row[['zh','en','de'].indexOf(language)]]))
let dict=dictionary()
const tokens=new RegExp([...dict.keys()].sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^$()|[\]{}\\]/g,'\\$&')).join('|'),'g')
export function tr(s){return language==='zh'?s:s.replace(tokens,k=>dict.get(k))}
const selector=document.querySelector('#language')
selector.value=language
const originals=new WeakMap(),placeholders=new WeakMap(),titleZh=document.title
selector.onchange=()=>{language=localStorage.warLang=selector.value;dict=dictionary();document.documentElement.lang=language;document.title=tr(titleZh);localize()}
document.documentElement.lang=language
export function localize(){
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
 for(let n;n=walker.nextNode();)if(!n.parentElement.closest('#language,script,style,[translate=no]')){if(!originals.has(n))originals.set(n,n.data);let v=tr(originals.get(n));if(n.data!==v)n.data=v}
 document.querySelectorAll('[aria-label]').forEach(e=>{if(!originals.has(e))originals.set(e,e.getAttribute('aria-label'));e.ariaLabel=tr(originals.get(e))})
 document.querySelectorAll('[placeholder]').forEach(e=>{if(!placeholders.has(e))placeholders.set(e,e.getAttribute('placeholder'));e.placeholder=tr(placeholders.get(e))})
}
{document.title=tr(document.title);localize();new MutationObserver(localize).observe(document.body,{childList:true,subtree:true})}
