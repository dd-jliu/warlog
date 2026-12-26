import assert from 'node:assert/strict'
import {MARSHALL_SCOPE} from './wl519-r3-copy-control.mjs'
import {marshallTopClockWire} from '../scripts/fixtures/marshall-top-clock.mjs'
import {checkMarkerInBrowser} from './simulator-scarlett-top.browser-cases.mjs'
// Four invented cached reports and the normal comparator fit the existing
// five-entry local fixture cache. No new report fetch or browser capability.
export function makeMarshallTopClockCases({read,toPlayer,fixtures}){
 return [['explicit-ew0',0,30,false],['omitted-ew',null,30,true],['ew10',10,33,true],['ew20',20,36,true]].map(([key,weapon,level,eligible],i)=>{
  const name='Synthetic Marshall top clock '+key,id=String(1000000000000000951n+BigInt(i))
  const pack=Buffer.from(marshallTopClockWire({side:0,id,name,weapon,level}))
  const p=toPlayer(read(pack),0)
  assert.equal(p.heroes[2].id,50008);assert.equal(p.heroes[2].weapon,weapon??0)
  fixtures.push(p)
  return {id,name,key,eligible,bin:pack.toString('base64')}
 })
}
const match={
 zh:/^A 马歇尔（阵容位置 3） · 指挥：齐攻：首次施放 8\.45 秒，后续每 8\.45 秒一次（开场冷却速度 \+42%）。.*缺失或歧义的零值本身不证明无专武；若其余条件满足仍可能沿用旧估算，不代表确认已解锁。$/,
 en:/^A Marshall \(lineup slot 3\) · Command: Full Assault: First cast at 8\.45 s; repeats every 8\.45 s \(\+42% opening cooldown speed\)\..*Missing or ambiguous zero does not establish EW 0; when other conditions pass, the legacy estimate may remain, not unlock verification\.$/,
 de:/^A Marshall \(Aufstellungsplatz 3\) · Befehl: Voller Angriff: Erster Einsatz nach 8,45 s; danach alle 8,45 s \(\+42 % Abklinggeschwindigkeit zu Beginn\)\..*Fehlende oder mehrdeutige Nullwerte belegen Waffenstufe 0 nicht; sind die übrigen Bedingungen erfüllt, kann die bisherige Schätzung bestehen bleiben, ohne Nachweis der Freischaltung\.$/
}
const scopedName={zh:'指挥：齐攻',en:'Command: Full Assault',de:'Befehl: Voller Angriff'}
// The separate measured team-attack window is independently admitted only at
// EW20/Lv36 or EW30/Lv40; only ew20 in this fixture set has that source pair.
// Its exact human-readable note shares skill500855 but not the clock rule.
// Keep the full sibling identity (including A and its effect), not a broad
// exception for the skill name or the words '8 seconds'.
const teamWindowNote={
 zh:'A 马歇尔 · 指挥：齐攻：首次施放时，获得攻击加成的本方存活常规英雄（包括被选中的马歇尔自己）各自从生效起计 8 秒。后续施放不变。',
 en:'A Marshall · Command: Full Assault: For living regular heroes on Marshall’s side who received the first cast’s attack buff (including Marshall himself if selected), the simulation used 8 seconds from each grant. Later casts are unchanged.',
 de:'A Marshall · Befehl: Voller Angriff: Beim ersten Einsatz galt der Angriffsbonus für jeden lebenden regulären Helden auf Marshalls Seite, der ihn erhielt (einschließlich Marshall selbst, falls ausgewählt), ab Erhalt 8 Sekunden. Spätere Einsätze bleiben unverändert.'
}
const orphan={
 zh:/首次施放 8\.45 秒|每 8\.45 秒一次|已核对战技从|获得攻击加成的队友各自从生效起计|获得攻击加成的本方存活常规英雄/u,
 en:/First cast at 8\.45 s|repeats every 8\.45 s|verified tactic begins at|For allies who received the first cast’s attack buff|For living regular heroes on Marshall’s side who received the first cast’s attack buff/u,
 de:/Erster Einsatz nach 8,45 s|danach alle 8,45 s|geprüfte Taktik startet|Beim ersten Einsatz galt der Angriffsbonus/u
}
export function checkMarshallTopClockNotes(lines,lang,version,key){
 // Only these two Marshall rules are admissible in these four invented
 // lineups. Catch wrong/old/unscoped notes even without the new skill title.
 const scoped=lines.filter(x=>x.includes(scopedName[lang])||/Marshall|马歇尔/u.test(x)||orphan[lang].test(x))
 const expected=version==='v4.1'&&key!=='explicit-ew0'
 const expectedWindow=version==='v4.1'&&key==='ew20'
 assert.equal(scoped.filter(x=>x===teamWindowNote[lang]).length,expectedWindow?1:0,lines.join(' | '))
 const actual=scoped.filter(x=>x!==teamWindowNote[lang])
 // Retain full original clock count and regex, including both denied controls.
 assert.equal(actual.length,expected?1:0,lines.join(' | '));if(expected){assert.match(actual[0],match[lang]);assert.ok(actual[0].endsWith(MARSHALL_SCOPE[lang]),'missing or misstated original Marshall scope: '+actual[0])}
}
export const checkMarshallTopClock=opts=>checkMarkerInBrowser(opts,match,checkMarshallTopClockNotes)
