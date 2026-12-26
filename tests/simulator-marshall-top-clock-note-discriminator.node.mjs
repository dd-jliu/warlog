import test from 'node:test'
import assert from 'node:assert/strict'
import { checkMarshallTopClockNotes } from './simulator-marshall-top-clock.browser-cases.mjs'
import {MARSHALL_SCOPE} from './wl519-r3-copy-control.mjs'

const clock={
 zh:'A 马歇尔（阵容位置 3） · 指挥：齐攻：首次施放 8.45 秒，后续每 8.45 秒一次（开场冷却速度 +42%）。适用条件：匹配原始普通 PvP，战斗中无其他模拟冷却速度变化；开场必须明确记录唯一一条 +41.2% 或 +42% 的战技冷却速度增益，且只携带这一战技（无同组或替代战技及槽位冲突），原始携带记录已知时须一致。已知阶位须为 26、已知非零专武阶段须一致且为 10–30 级，技能等级上限为 30 + 专武等级每满 3 级加 1（最高 40 级），阶位、专武阶段或原始携带记录已知时须为技能槽 2。专武阶段有矛盾时沿用原时序：已知完整原始记录中的专武阶段时，各视图已知且在可靠整数范围内的整数阶段值须与之相同；若选中阵容的专武值为 0、原始来源却明确为非零正值，亦排除。小数、超出可靠整数范围或格式不合法的阶段记录不算已知阶段，也不能证明已解锁。仅凭零值排除时，必须有可核实的原始零值：完整原始记录，或独立原始战报中同一英雄的明确零值及未改动的唯一战技携带；后一种情况须与各视图一致。缺失或歧义的零值本身不证明无专武；若其余条件满足仍可能沿用旧估算，不代表确认已解锁。',
 en:'A Marshall (lineup slot 3) · Command: Full Assault: First cast at 8.45 s; repeats every 8.45 s (+42% opening cooldown speed). Scope: matched original ordinary PvP, no other modeled cooldown-speed changes; exactly one explicitly recorded opening tactic-cooldown bonus of +41.2% or +42%, with this sole tactic (no competing tactic family or carry-slot conflict) and matching original carries when known. Known rank must be 26; known nonzero exclusive-weapon stages must agree at Lv. 10–30; skill cap 30 plus 1 per complete 3 weapon levels (max. Lv. 40), skill slot 2 when rank, stage or original typed carry is known. Contradictory stages keep the stock clock: all known whole-number stage values within the safe integer range must agree with a known typed original stage, and a selected zero is rejected if the original source shows a known positive stage. Fractional or malformed values, or values outside the safe integer range, are unknown stage metadata and do not establish an unlock. An EW 0 veto based on zero alone requires verified original zero: a typed original opening, or an unambiguous standalone original actor with explicit zero and its unchanged matching sole tactic, with matching selected and original views in the standalone case. Missing or ambiguous zero does not establish EW 0; when other conditions pass, the legacy estimate may remain, not unlock verification.',
 de:'A Marshall (Aufstellungsplatz 3) · Befehl: Voller Angriff: Erster Einsatz nach 8,45 s; danach alle 8,45 s (+42 % Abklinggeschwindigkeit zu Beginn). Geltungsbereich: passender ursprünglicher regulärer PvP-Kampf, keine weiteren modellierten Änderungen der Abklinggeschwindigkeit; genau ein ausdrücklich erfasster Startbonus fürs Taktik-Abklingtempo von +41,2 % oder +42 %, nur diese Taktik (keine konkurrierende Taktikfamilie oder Platzkollision), Übereinstimmung mit bekannten ursprünglichen Fähigkeitsdaten. Bekannter Rang muss 26 sein; bekannte Spezialwaffenstufen ungleich null müssen übereinstimmend bei Stufe 10–30 liegen; Fertigkeitslimit 30 plus 1 je volle 3 Spezialwaffenstufen (max. Stufe 40), Fertigkeitsplatz 2 bei bekanntem Rang, Stufe oder typisiertem ursprünglichem Fähigkeitsdatensatz. Widersprüchliche Waffenstufen behalten den bisherigen Takt: Ist die typisierte ursprüngliche Stufe bekannt, müssen alle bekannten ganzzahligen Stufenangaben im zuverlässig darstellbaren Ganzzahlbereich damit übereinstimmen; eine gewählte Null wird bei bekannter positiver ursprünglicher Stufe ebenfalls ausgeschlossen. Bruchzahlen, fehlerhafte Angaben oder Werte außerhalb des zuverlässigen Ganzzahlbereichs gelten nicht als bekannte Stufe und belegen keine Freischaltung. Der Ausschluss allein wegen Waffenstufe 0 setzt einen belegten ursprünglichen Nullwert voraus: typisierte Originaldaten oder einen eindeutig identifizierten Helden im eigenständigen Originalbericht mit ausdrücklicher Null und unverändert passender einziger Taktik; im zweiten Fall müssen alle Ansichten übereinstimmen. Fehlende oder mehrdeutige Nullwerte belegen Waffenstufe 0 nicht; sind die übrigen Bedingungen erfüllt, kann die bisherige Schätzung bestehen bleiben, ohne Nachweis der Freischaltung.'
}
const window={
 zh:'A 马歇尔 · 指挥：齐攻：首次施放时，获得攻击加成的本方存活常规英雄（包括被选中的马歇尔自己）各自从生效起计 8 秒。后续施放不变。',
 en:'A Marshall · Command: Full Assault: For living regular heroes on Marshall’s side who received the first cast’s attack buff (including Marshall himself if selected), the simulation used 8 seconds from each grant. Later casts are unchanged.',
 de:'A Marshall · Befehl: Voller Angriff: Beim ersten Einsatz galt der Angriffsbonus für jeden lebenden regulären Helden auf Marshalls Seite, der ihn erhielt (einschließlich Marshall selbst, falls ausgewählt), ab Erhalt 8 Sekunden. Spätere Einsätze bleiben unverändert.'
}
const old={zh:'Marshall 的已核对战技从 8.45 秒开始，每 8.45 秒一次。',en:'Marshall’s verified tactic begins at 8.45 s and repeats every 8.45 s.',de:'Marshalls geprüfte Taktik startet nach 8,45 s und wiederholt sich alle 8,45 s.'}
const partial={zh:'首次施放 8.45 秒',en:'First cast at 8.45 s',de:'Erster Einsatz nach 8,45 s'}
const orphanWindow={zh:'获得攻击加成的队友各自从生效起计 8 秒。',en:'For allies who received the first cast’s attack buff',de:'Beim ersten Einsatz galt der Angriffsbonus'}
const newOrphan={zh:'获得攻击加成的本方存活常规英雄',en:'For living regular heroes on Marshall’s side who received the first cast’s attack buff',de:'Beim ersten Einsatz galt der Angriffsbonus für jeden lebenden regulären Helden auf Marshalls Seite'}
const selfClause={zh:'（包括被选中的马歇尔自己）',en:' (including Marshall himself if selected)',de:' (einschließlich Marshall selbst, falls ausgewählt)'}
const slot={zh:'阵容位置 3',en:'lineup slot 3',de:'Aufstellungsplatz 3'}
for(const lang of ['zh','en','de']){
 const c=clock[lang],w=window[lang]
 const check=(lines,key='ew20',version='v4.1')=>checkMarshallTopClockNotes(lines,lang,version,key)
 const reject=(lines,key='ew20',version='v4.1')=>assert.throws(()=>check(lines,key,version),{name:'AssertionError'})
 test(lang+' accepts precisely the two distinct same-skill rules for ew20 Alpha and the clock alone for legacy/ew10',()=>{
  check([c,w]);check([w,c]);check([c],'omitted-ew');check([c],'ew10')
  check([],'explicit-ew0');for(const key of ['explicit-ew0','omitted-ew','ew10','ew20'])check([],key,'v4')
 })
 test(lang+' rejects missing or duplicate clock, even with a valid sibling',()=>{
  reject([w]);reject([c,c,w]);reject([c,c],'ew10');reject([],'omitted-ew')
 })
 test(lang+' rejects malformed clock duration, side, slot or incomplete scope',()=>{
  for(const broken of [c.replace(lang==='de'?'8,45':'8.45','17'),c.replace(/^A /,'B '),c.replace(slot[lang],slot[lang].replace('3','2')),c.slice(0,-12)]){
   reject([broken,w]);reject([c,broken,w])
  }
 })
 test(lang+' rejects old/unscoped timings, alone or alongside the real clock, on positive and negative controls',()=>{
  for(const bad of [old[lang],partial[lang]]){
   reject([bad,w]);reject([c,w,bad]);reject([bad],'explicit-ew0');reject([bad],'ew20','v4')
  }
 })
 test(lang+' rejects absent, duplicate, malformed and wrongly scoped team-window siblings',()=>{
  reject([c]);reject([c,w,w]);reject([c,w.replace(' 8 ',' 18 ')]);reject([c,w.replace(/^A /,'B ')]);reject([c,w.slice(0,-8)])
  reject([c,w,orphanWindow[lang]]);reject([c,orphanWindow[lang]]);reject([c,w,newOrphan[lang]]);reject([c,newOrphan[lang]]);assert.ok(w.includes(selfClause[lang]));reject([c,w.replace(selfClause[lang],'')])
 })
 test(lang+' rejects the otherwise exact sibling in all other stages or V4',()=>{
  for(const key of ['omitted-ew','ew10'])reject([c,w],key)
  reject([w],'explicit-ew0');reject([c],'explicit-ew0')
  for(const key of ['explicit-ew0','omitted-ew','ew10','ew20']){
   reject([w],key,'v4');reject([c],key,'v4');reject([orphanWindow[lang]],key,'v4')
  }
 })
 test(lang+' rejects missing or altered exact source-scope conditions without losing the r2 sibling or numeric guards',()=>{
  const scope=MARSHALL_SCOPE[lang];assert.ok(c.endsWith(scope))
  const terms={
   zh:['唯一一条 +41.2% 或 +42%','无同组或替代战技及槽位冲突','原始携带记录已知时须一致','已知非零专武阶段须一致且为 10–30 级','阶位、专武阶段或原始携带记录已知时须为技能槽 2','各视图已知且在可靠整数范围内的整数阶段值须与之相同','小数、超出可靠整数范围或格式不合法的阶段记录不算已知阶段，也不能证明已解锁。','选中阵容的专武值为 0、原始来源却明确为非零正值','可核实的原始零值','后一种情况须与各视图一致','独立原始战报中同一英雄的明确零值及未改动的唯一战技携带','缺失或歧义的零值本身不证明无专武','开场冷却速度 +42%','后续每 8.45 秒一次'],
   en:['exactly one explicitly recorded opening tactic-cooldown bonus of +41.2% or +42%','no competing tactic family or carry-slot conflict','matching original carries when known','known nonzero exclusive-weapon stages must agree at Lv. 10–30','skill slot 2 when rank, stage or original typed carry is known','all known whole-number stage values within the safe integer range must agree with a known typed original stage','Fractional or malformed values, or values outside the safe integer range, are unknown stage metadata and do not establish an unlock.','a selected zero is rejected if the original source shows a known positive stage','verified original zero','matching selected and original views in the standalone case','an unambiguous standalone original actor with explicit zero and its unchanged matching sole tactic','Missing or ambiguous zero does not establish EW 0','+42% opening cooldown speed','repeats every 8.45 s'],
   de:['genau ein ausdrücklich erfasster Startbonus fürs Taktik-Abklingtempo von +41,2 % oder +42 %','keine konkurrierende Taktikfamilie oder Platzkollision','Übereinstimmung mit bekannten ursprünglichen Fähigkeitsdaten','bekannte Spezialwaffenstufen ungleich null müssen übereinstimmend bei Stufe 10–30 liegen','Fertigkeitsplatz 2 bei bekanntem Rang, Stufe oder typisiertem ursprünglichem Fähigkeitsdatensatz','müssen alle bekannten ganzzahligen Stufenangaben im zuverlässig darstellbaren Ganzzahlbereich damit übereinstimmen','Bruchzahlen, fehlerhafte Angaben oder Werte außerhalb des zuverlässigen Ganzzahlbereichs gelten nicht als bekannte Stufe und belegen keine Freischaltung.','eine gewählte Null wird bei bekannter positiver ursprünglicher Stufe ebenfalls ausgeschlossen','belegten ursprünglichen Nullwert','im zweiten Fall müssen alle Ansichten übereinstimmen','einen eindeutig identifizierten Helden im eigenständigen Originalbericht mit ausdrücklicher Null und unverändert passender einziger Taktik','Fehlende oder mehrdeutige Nullwerte belegen Waffenstufe 0 nicht','+42 % Abklinggeschwindigkeit zu Beginn','danach alle 8,45 s']
  }[lang]
  for(const term of terms){assert.ok(c.includes(term),term);reject([c.replace(term,'[missing]'),w]);reject([c.replace(term,''),w])}
  reject(['extra '+c,w]);reject([c+' extra',w]);check([c,w])
 })
 test(lang+' leaves an unrelated note outside the exact Marshall discriminator',()=>{
  check(['A Fiona · unrelated',c,w]);check(['A Fiona · unrelated'],'explicit-ew0')
 })
}
