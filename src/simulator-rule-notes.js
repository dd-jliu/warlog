// Result presentation only. The note builders and rule predicates are unchanged.
import {adamEwMitigationNotes,adamEwDisplayRows,adamEwPresentationBatch,isAdamEwMitigationKind} from './sim41-adam-ew-mitigation.js'
import { luciusAidParentNotes } from './sim41-lucius-aid-parent.js'
import { luciusBreakSpeedNotes } from './sim41-lucius-break-speed.js'
import { dvaStormNotes } from './sim41-dva-storm.js'
import {dvaSteelNotes} from './sim41-dva-steel-barrage.js'
import { murphyDeclarationNotes } from './sim41-murphy-tactic-declaration.js'
import { carlieFollowupNotes } from './sim41-carlie-followup.js'
import { marshallStageNotes } from './sim41-marshall-stage.js'
import { swiftStageVetoNotes, swiftPursuitNotes } from './sim41-swift-pursuit.js'
import { marshallLowNotes } from './sim41-marshall-low-output.js'
import { murphyBaseNotes } from './sim41-murphy-base-barrier.js'
import { williamsTopNotes } from './sim41-williams-top-window.js'
import { esc } from './format.js'
import { v41BasicStarNotes, v41KimberlyTriggerNotes, v41KimberlyBarrageVolleyNotes, v41WilliamsOverwhelmNotes, v41WilliamsBaseIronWillNotes, v41LuciusLowStarNotes, v41LuciusKnightsSpiritNotes, v41CarlieInfernoBlazeLowStarNotes, v41MurphyLowStarNotes, v41KimberlyLowStarNotes, v41McGregorLowStarNotes, v41SwiftBaseLowStarNotes, v41SwiftBaseWeaknessLowStarNotes, v41TeslaLowStarNotes, v41TeslaChainLowStarNotes, v41FionaLowStarNotes, v41MorrisonLowStarNotes, v41SchuylerLowStarNotes, v41StetmannLowStarNotes, v41SchuylerBlastFrenzyLowStarNotes, v41DvaSteelBarrageLowStarNotes, v41SarahAirspaceLowStarNotes, v41WilliamsBaseIronWillLowStarNotes, v41FionaDoubleTrajectoryLowStarNotes, v41WilliamsStunBombLowStarNotes, v41MurphyBaseNormalLowStarNotes, v41KimberlyBaseBarrageLowStarNotes, v41WilliamsBaseIronWillFrontLowStarNotes, v41MarshallBaseCommandLowStarNotes, v41MurphyBaseBarrierLowStarNotes, v41ScarlettSelfTableNotes, v41DvaBaseNormalLowStarNotes, v41ScarlettArmorLowStarNotes, v41MarshallBaseNormalLowStarNotes, v41MarshallBaseRapidStartLowStarNotes, v41McGregorUnyieldingLowStarNotes, v41AdamCounterDefenseLowStarNotes } from './sim41-basic-star-output.js'
import { mcgregorEw30FirstNormalNotes } from './sim41-mcgregor-ew30-first-normal.js'
import { adamBaseNotes } from './sim41-adam-base-affinity.js'
import { gorillaEntryNotes } from './sim41-gorilla-entry.js'
import { marshallBaseNotes } from './sim41-marshall-base-window.js'
import { scarlettArmorNotes } from './sim41-scarlett-armor-amount.js'
import { scarlettTopNotes } from './sim41-scarlett-top-self.js'
import { luciusBasePrimaryWindowNotes, luciusBaseRecipientNotes } from './sim41-lucius-base-primary-window.js'
import { isV41LuciusTeamMarkerWindow } from './sim41-lucius-team-window.js'
import { isV41LuciusAidShieldWindow } from './sim41-lucius-aid-shield-window.js'
import { v41LuciusTeamShieldWindowNotes } from './sim41-lucius-team-shield-output.js'
import { v41FionaTacticCadenceNotes } from './sim41-fiona-tactic-output.js'
import { v41TeslaTacticCadenceNotes } from './sim41-tesla-tactic-output.js'
import { v41SarahAllyWindowNotes } from './sim41-sarah-ally-output.js'
import { v41ScarlettShieldWindowNotes, v41ScarlettSelfEstimateNotes, scarlettSelfShieldShareNotes } from './sim41-scarlett-shield-output.js'
import { luciusAircraftExcludedNotes } from './sim41-lucius-aircraft-output.js'
import { v41AdamTeamDefenseWindowNotes } from './sim41-adam-team-defense-output.js'
import { isV41MarshallTacticClock } from './sim41-marshall-tactic-clock.js'
import { v41McGregorSelfWindowNotes } from './sim41-mcgregor-self-window-output.js'
import { marshallTeamAttackWindowNotes } from './sim41-marshall-team-attack-window-output.js'
import { marshallAttackWindowNotes } from './sim41-marshall-attack-window-output.js'
import { v41MurphyBarrierWindowNotes } from './sim41-murphy-barrier-window-output.js'
import { skillName } from './dict/skillnames.js'
import { heroes } from './dict/heroes.js'
import { dvaOpeningNotes } from './sim41-dva-overdrive.js'
import { isSimulatorOpeningClock, simulationRulesEmptyText, normalizeSimulatorBracketSpacing } from './simulator-result.js'

const engineCopy={
 zh:{label:'模拟引擎',experimental:'实验版',hint:'V4.1 可跑任意阵容。只有符合条件的英雄才使用新规则。',unchanged:'本场未触发实验规则，保留原有技能规则。',applied:'本次试用首攻调整：',already:'首攻时机已在拟合时钟上，无需调整：',adam:'Adam 的专武减伤已排除不符合条件的目标。',sarah:'Sarah 的友方增益仅给空军。',scarlett:'Scarlett 的两项友方增益不再给自己。',williams:'Williams 的钢铁之心增益已跳过非前排英雄。',marshall:'Marshall 的快速启动增益改为给开场攻击最高且无并列的英雄。',chips:'本模型未计入芯片技能伤害。',chipsDamage:(n,m)=>`芯片技能伤害已按实测每击比率计入：${n} 枚在册，其中 ${m} 枚样本不超过 4 次，是外推值。`,assumption:'首攻调整假定已保存的开场效果没有遗漏攻速加成。'},
 en:{label:'Simulation engine',experimental:'Experimental',hint:'V4.1 runs any lineup. New rules apply only to eligible heroes.',unchanged:'No experimental rules applied in this run. Existing skill rules were kept.',applied:'Opening attack timing adjusted:',already:'Opening attack timing already on the fitted clock; no adjustment:',adam:'Adam’s exclusive-weapon protection skipped ineligible recipients.',sarah:'Sarah’s ally buff was restricted to aircraft.',scarlett:'Two Scarlett ally buffs can no longer target herself.',williams:'Williams’s Iron Will skipped recipients outside the front row.',marshall:'Marshall’s Rapid Start targeted the unique highest-attack hero at the opening.',chips:'This model leaves chip skill damage out.',chipsDamage:(n,m)=>`Chip skill damage is counted at the measured per-hit ratio: ${n} skills carry one, ${m} of them on four hits or fewer, so they are carried over rather than fitted.`,assumption:'The opening timing adjustment assumes the saved effects did not omit an attack-speed bonus.'},
 de:{label:'Simulations-Engine',experimental:'Experimentell',hint:'V4.1 simuliert jede Aufstellung. Neue Regeln gelten nur für geeignete Helden.',unchanged:'In diesem Lauf griff keine experimentelle Regel. Die bisherigen Fähigkeitsregeln blieben unverändert.',applied:'Zeitpunkt des ersten Angriffs geändert:',already:'Zeitpunkt des ersten Angriffs liegt bereits auf dem angepassten Takt; keine Änderung:',adam:'Adams Spezialwaffenschutz wurde nicht auf unzulässige Ziele angewendet.',sarah:'Sarahs Verbündetenbonus wurde auf Lufteinheiten beschränkt.',scarlett:'Zwei Verbündetenboni von Scarlett können nicht mehr sie selbst treffen.',williams:'Williams’ Schutzbonus wurde nicht auf Helden außerhalb der vorderen Reihe angewendet.',marshall:'Marshalls Schnellstart ging an den Helden mit dem eindeutig höchsten Angriff zu Kampfbeginn.',chips:'Dieses Modell rechnet den Schaden von Chip-Fähigkeiten nicht ein.',chipsDamage:(n,m)=>`Der Schaden von Chip-Fähigkeiten zählt mit dem gemessenen Verhältnis pro Treffer: ${n} Fähigkeiten tragen eines, davon ${m} auf vier oder weniger Treffern (hochgerechnet, nicht gefittet).`,assumption:'Die Anpassung setzt voraus, dass in den gespeicherten Anfangseffekten kein Angriffstempobonus fehlt.'},
}
const luciusWindowCopy={
 zh:{hero:'卢修斯',window:(level,before)=>`专武 ${level} 级，团队减伤持续时间 ${before} → 8 秒。`},
 en:{hero:'Lucius',window:(level,before)=>`Exclusive weapon Lv. ${level}: team damage-reduction duration ${before} → 8 seconds.`},
 de:{hero:'Lucius',window:(level,before)=>`Spezialwaffe Stufe ${level}: Dauer der Schadensreduktion fürs Team ${before} → 8 Sekunden.`},
}
Object.values(engineCopy).forEach(Object.freeze)
Object.freeze(engineCopy)
const localeOf=language=>Object.hasOwn(engineCopy,language)?language:'en'
export const simulatorEngineCopy=language=>engineCopy[localeOf(language)]

// Only actual fields in the existing emitted cadence receipt are displayed.
// Rank, weapon and carry details are conditions, not inferred actor metadata.
const marshallClockCopy={
 zh:(actor,slot,name,sec,rate)=>`${actor}（阵容位置 ${slot}） · ${name}：首次施放 ${sec} 秒，后续每 ${sec} 秒一次（开场冷却速度 +${rate}%）。适用条件：匹配原始普通 PvP，战斗中无其他模拟冷却速度变化；开场必须明确记录唯一一条 +41.2% 或 +42% 的战技冷却速度增益，且只携带这一战技（无同组或替代战技及槽位冲突），原始携带记录已知时须一致。已知阶位须为 26、已知非零专武阶段须一致且为 10–30 级，技能等级上限为 30 + 专武等级每满 3 级加 1（最高 40 级），阶位、专武阶段或原始携带记录已知时须为技能槽 2。专武阶段有矛盾时沿用原时序：已知完整原始记录中的专武阶段时，各视图已知且在可靠整数范围内的整数阶段值须与之相同；若选中阵容的专武值为 0、原始来源却明确为非零正值，亦排除。小数、超出可靠整数范围或格式不合法的阶段记录不算已知阶段，也不能证明已解锁。仅凭零值排除时，必须有可核实的原始零值：完整原始记录，或独立原始战报中同一英雄的明确零值及未改动的唯一战技携带；后一种情况须与各视图一致。缺失或歧义的零值本身不证明无专武；若其余条件满足仍可能沿用旧估算，不代表确认已解锁。`,
 en:(actor,slot,name,sec,rate)=>`${actor} (lineup slot ${slot}) · ${name}: First cast at ${sec} s; repeats every ${sec} s (+${rate}% opening cooldown speed). Scope: matched original ordinary PvP, no other modeled cooldown-speed changes; exactly one explicitly recorded opening tactic-cooldown bonus of +41.2% or +42%, with this sole tactic (no competing tactic family or carry-slot conflict) and matching original carries when known. Known rank must be 26; known nonzero exclusive-weapon stages must agree at Lv. 10–30; skill cap 30 plus 1 per complete 3 weapon levels (max. Lv. 40), skill slot 2 when rank, stage or original typed carry is known. Contradictory stages keep the stock clock: all known whole-number stage values within the safe integer range must agree with a known typed original stage, and a selected zero is rejected if the original source shows a known positive stage. Fractional or malformed values, or values outside the safe integer range, are unknown stage metadata and do not establish an unlock. An EW 0 veto based on zero alone requires verified original zero: a typed original opening, or an unambiguous standalone original actor with explicit zero and its unchanged matching sole tactic, with matching selected and original views in the standalone case. Missing or ambiguous zero does not establish EW 0; when other conditions pass, the legacy estimate may remain, not unlock verification.`,
 de:(actor,slot,name,sec,rate)=>`${actor} (Aufstellungsplatz ${slot}) · ${name}: Erster Einsatz nach ${sec} s; danach alle ${sec} s (+${rate} % Abklinggeschwindigkeit zu Beginn). Geltungsbereich: passender ursprünglicher regulärer PvP-Kampf, keine weiteren modellierten Änderungen der Abklinggeschwindigkeit; genau ein ausdrücklich erfasster Startbonus fürs Taktik-Abklingtempo von +41,2 % oder +42 %, nur diese Taktik (keine konkurrierende Taktikfamilie oder Platzkollision), Übereinstimmung mit bekannten ursprünglichen Fähigkeitsdaten. Bekannter Rang muss 26 sein; bekannte Spezialwaffenstufen ungleich null müssen übereinstimmend bei Stufe 10–30 liegen; Fertigkeitslimit 30 plus 1 je volle 3 Spezialwaffenstufen (max. Stufe 40), Fertigkeitsplatz 2 bei bekanntem Rang, Stufe oder typisiertem ursprünglichem Fähigkeitsdatensatz. Widersprüchliche Waffenstufen behalten den bisherigen Takt: Ist die typisierte ursprüngliche Stufe bekannt, müssen alle bekannten ganzzahligen Stufenangaben im zuverlässig darstellbaren Ganzzahlbereich damit übereinstimmen; eine gewählte Null wird bei bekannter positiver ursprünglicher Stufe ebenfalls ausgeschlossen. Bruchzahlen, fehlerhafte Angaben oder Werte außerhalb des zuverlässigen Ganzzahlbereichs gelten nicht als bekannte Stufe und belegen keine Freischaltung. Der Ausschluss allein wegen Waffenstufe 0 setzt einen belegten ursprünglichen Nullwert voraus: typisierte Originaldaten oder einen eindeutig identifizierten Helden im eigenständigen Originalbericht mit ausdrücklicher Null und unverändert passender einziger Taktik; im zweiten Fall müssen alle Ansichten übereinstimmen. Fehlende oder mehrdeutige Nullwerte belegen Waffenstufe 0 nicht; sind die übrigen Bedingungen erfüllt, kann die bisherige Schätzung bestehen bleiben, ohne Nachweis der Freischaltung.`
}
function marshallClockNotes(rows,language){
 const f=new Intl.NumberFormat(language,{maximumFractionDigits:3})
 return rows.filter(x=>isV41MarshallTacticClock(x)&&[0,1].includes(x.side)&&
   Number.isSafeInteger(x.slot)&&x.slot>=1&&x.slot<=5&&x.fromMs===8474&&
   ((x.rateBps===4120&&x.clockMs===8498)||(x.rateBps===4200&&x.clockMs===8450))).map(x=>{
   const actor=heroes[x.heroId]?.[language]||heroes[x.heroId]?.name||'#'+x.heroId
   return 'AB'[x.side]+' '+marshallClockCopy[language](actor,x.slot,skillName(x.skillId,language),f.format(x.clockMs/1000),f.format(x.rateBps/100))
 })
}

// The aid-shield note builder was taken out of the listed rules in b22db4f, so no row of this
// kind renders: the engine only ever emits 3000 → 3000 (sim41-lucius-aid-shield-window.js pins
// rule.before=3000 and AFTER=3000), a provenance receipt that changes no schedule. Skipping it
// here must therefore stay exact — only rows isV41LuciusAidShieldWindow accepts are absorbed;
// anything else with this kind, including a same-value row off the known shape, falls through to
// the unlisted-adjustment warning rather than being silently swallowed.
const isNoopLuciusAidShieldWindow=row=>row?.kind==='lucius-aid-shield-window'&&row?.fromMs===row?.toMs&&isV41LuciusAidShieldWindow(row)
function describeRules(rows,language,c,adamBatch){
 const lines=[]
 const timings=rows.filter(isSimulatorOpeningClock)
 // An opening tuple whose stock first cast already equals its target (from === to) changes no
 // schedule: say that the timing is already on the fitted clock instead of claiming an adjustment.
 const openingLine=(copy,rows)=>copy+' '+rows.map(x=>{
  const hero=x.heroId===50017?'DVA':x.heroId===50013?'McGregor':'#'+x.slot
  return 'AB'[x.side]+' '+hero
 }).join(', ')+'.'
 const adjusted=timings.filter(x=>x.stockFirstMs!==x.firstMs)
 const onFitted=timings.filter(x=>x.stockFirstMs===x.firstMs)
 if(adjusted.length)lines.push(openingLine(c.applied,adjusted))
 if(onFitted.length)lines.push(openingLine(c.already,onFitted))
 lines.push(...marshallClockNotes(rows,language))
 lines.push(...luciusBreakSpeedNotes(rows,language),...luciusAidParentNotes(rows,language),...murphyDeclarationNotes(rows,language),...carlieFollowupNotes(rows,language),...swiftPursuitNotes(rows,language),...swiftStageVetoNotes(rows,language),...marshallStageNotes(rows,language),...dvaOpeningNotes(rows,language),...dvaStormNotes(rows,language),...dvaSteelNotes(rows,language))
 lines.push(...adamBaseNotes(rows,language),...adamEwMitigationNotes(rows,language,adamBatch))
 lines.push(...v41BasicStarNotes(rows,language,skillName))
 lines.push(...v41KimberlyTriggerNotes(rows,language))
 lines.push(...v41KimberlyBarrageVolleyNotes(rows,language))
 lines.push(...marshallLowNotes(rows,language,skillName),...murphyBaseNotes(rows,language))
 lines.push(...v41WilliamsBaseIronWillNotes(rows,language,skillName))
 lines.push(...v41WilliamsOverwhelmNotes(rows,language))
 lines.push(...v41FionaTacticCadenceNotes(rows,language))
 lines.push(...v41TeslaTacticCadenceNotes(rows,language))
 lines.push(...v41SarahAllyWindowNotes(rows,language))
 lines.push(...v41ScarlettShieldWindowNotes(rows,language),...scarlettSelfShieldShareNotes(rows,language))
 lines.push(...gorillaEntryNotes(rows,language))
 lines.push(...marshallBaseNotes(rows,language),...williamsTopNotes(rows,language))
 lines.push(...scarlettArmorNotes(rows,language))
 lines.push(...scarlettTopNotes(rows,language))
 lines.push(...v41ScarlettSelfEstimateNotes(rows,language))
 lines.push(...v41AdamTeamDefenseWindowNotes(rows,language))
 lines.push(...v41McGregorSelfWindowNotes(rows,language))
 lines.push(...mcgregorEw30FirstNormalNotes(rows,language))
 lines.push(...v41LuciusTeamShieldWindowNotes(rows,language))
 // The aid-shield window is deliberately not listed. Since the WL-FIT-CLOCK refit the dictionary
 // carries the same lifetime the rule targets, so every receipt reads 3000 → 3000 and the window
 // changes no schedule (verified: 147 report pairs × 2 engines, 0 result rows differ with the
 // whole window nulled). A receipt that only reports the state it left alone is not an enabled
 // rule, so its builder stays out of the list; the module, its receipts and its wording remain.
 lines.push(...v41LuciusLowStarNotes(rows,language))
 lines.push(...v41LuciusKnightsSpiritNotes(rows,language))
 lines.push(...v41CarlieInfernoBlazeLowStarNotes(rows,language))
 lines.push(...v41MurphyLowStarNotes(rows,language))
 lines.push(...v41KimberlyLowStarNotes(rows,language))
 lines.push(...v41McGregorLowStarNotes(rows,language))
 lines.push(...v41SwiftBaseLowStarNotes(rows,language))
 lines.push(...v41SwiftBaseWeaknessLowStarNotes(rows,language))
 lines.push(...v41TeslaLowStarNotes(rows,language))
 lines.push(...v41TeslaChainLowStarNotes(rows,language))
 lines.push(...v41FionaLowStarNotes(rows,language))
 lines.push(...v41MorrisonLowStarNotes(rows,language))
 lines.push(...v41SchuylerLowStarNotes(rows,language))
 lines.push(...v41StetmannLowStarNotes(rows,language))
 lines.push(...v41SchuylerBlastFrenzyLowStarNotes(rows,language))
 lines.push(...v41DvaSteelBarrageLowStarNotes(rows,language))
 lines.push(...v41SarahAirspaceLowStarNotes(rows,language))
 lines.push(...v41WilliamsBaseIronWillLowStarNotes(rows,language))
 lines.push(...v41FionaDoubleTrajectoryLowStarNotes(rows,language),...v41WilliamsStunBombLowStarNotes(rows,language))
 lines.push(...v41MurphyBaseNormalLowStarNotes(rows,language))
 lines.push(...v41KimberlyBaseBarrageLowStarNotes(rows,language))
 lines.push(...v41WilliamsBaseIronWillFrontLowStarNotes(rows,language))
 lines.push(...v41MarshallBaseCommandLowStarNotes(rows,language))
 lines.push(...v41MurphyBaseBarrierLowStarNotes(rows,language))
 lines.push(...v41ScarlettSelfTableNotes(rows,language))
 lines.push(...v41DvaBaseNormalLowStarNotes(rows,language))
 lines.push(...v41ScarlettArmorLowStarNotes(rows,language))
 lines.push(...v41MarshallBaseNormalLowStarNotes(rows,language))
 lines.push(...v41MarshallBaseRapidStartLowStarNotes(rows,language))
 lines.push(...v41McGregorUnyieldingLowStarNotes(rows,language))
 lines.push(...v41AdamCounterDefenseLowStarNotes(rows,language))
 lines.push(...luciusBasePrimaryWindowNotes(rows,language),...luciusBaseRecipientNotes(rows,language),...luciusAircraftExcludedNotes(rows,language))
 lines.push(...marshallTeamAttackWindowNotes(rows,language),...marshallAttackWindowNotes(rows,language))
 lines.push(...v41MurphyBarrierWindowNotes(rows,language))
 const luciusWindows=rows.filter(isV41LuciusTeamMarkerWindow)
 if(luciusWindows.length){
  const locale=Object.hasOwn(luciusWindowCopy,language)?language:'en', copy=luciusWindowCopy[locale]
  const number=new Intl.NumberFormat(locale,{maximumFractionDigits:3})
  for(const row of luciusWindows){
   const before=[...new Set(row.changes.map(x=>x.fromMs))].sort((a,b)=>a-b).map(ms=>number.format(ms/1000))
   lines.push('AB'[row.side]+' '+copy.hero+' · '+skillName(row.skillId,locale)+(locale==='zh'?'：':': ')+copy.window(row.weapon,before.join('–')))
  }
 }
 return {lines,timings}
}

/** Build one localized render model. An unknown receipt stays unlisted even
 * alongside supported rows or global counters. Use the same actual builders
 * for singleton recognition and the original aggregate ordering: a count of
 * lines cannot identify which receipt was described. */
export function simulationRulePresentation(last,language){
 const locale=localeOf(language),c=engineCopy[locale]
 const recorded=last.engineApplied
 const rows=Array.isArray(recorded)?recorded:[]
 const known=[]
 let hasUnlisted=recorded!=null&&!Array.isArray(recorded)
 const adamBatch=adamEwPresentationBatch(last),adamRows=new Set(adamEwDisplayRows(rows,adamBatch))
 for(const row of rows){
  try{
   if(isAdamEwMitigationKind(row)&&!adamRows.has(row)){hasUnlisted=true;continue}
   if(isNoopLuciusAidShieldWindow(row))continue
   if(row!=null&&typeof row==='object'&&describeRules([row],locale,c,adamBatch).lines.length)known.push(row)
   else hasUnlisted=true
  }catch{hasUnlisted=true}
 }
 const {lines,timings}=describeRules(known,locale,c,adamBatch)
 if(last.adamExcluded>0)lines.push(c.adam)
 if(last.sarahExcluded>0)lines.push(c.sarah)
 if(last.scarlettExcluded>0)lines.push(c.scarlett)
 if(last.williamsExcluded>0)lines.push(c.williams)
 if(last.marshallRedirects>0)lines.push(c.marshall)
 // The chip receipt reports what was left out, so it reads as an exclusion note. With the chip
 // damage switch on the same receipt reports what was booked instead, and says how much of it is a
 // carry-over: the line follows the run, because the run is what decided.
 if(Array.isArray(last.chipNote)&&last.chipNote.some(x=>x&&x.carried>0)){
  const booked=last.chipNote.reduce((n,x)=>n+(x&&x.withDamage||0),0)
  lines.push(booked?c.chipsDamage(booked,last.chipNote.reduce((n,x)=>n+(x&&x.extrapolated||0),0)):c.chips)
 }

 // Rows prefixed with a side letter go under that column, matching the omitted-skills list.
 const sides=[[],[]],rest=[]
 for(const raw of lines){
  const line=normalizeSimulatorBracketSpacing(raw,locale)
  const side=/^([AB]) /.exec(line)
  if(side)sides[side[1]==='A'?0:1].push(line.slice(2))
  else rest.push(line)
 }
 return {sides,rest,hasUnlisted,showScope:lines.length>0,
  message:simulationRulesEmptyText(locale,hasUnlisted,c.unchanged),showMessage:hasUnlisted||lines.length===0,
  assumption:c.assumption,showAssumption:timings.some(x=>x.basis==='assumed-no-opening-75650'||x.evidence==='saved-opening-assumption'||x.evidence==='opening-speed-assumption')}
}
// Shared text-only rendering for both actual note list sites; localized
// source labels are never interpreted as HTML.
export function renderSimulatorRuleLists(note,{sides,rest}){
 const groups=note.querySelector('[data-sim-rule-groups]')
 groups.querySelectorAll('ul').forEach((ul,i)=>{ul.innerHTML=sides[i].map(line=>'<li>'+esc(line)+'</li>').join('')})
 groups.hidden=!sides[0].length&&!sides[1].length
 const other=note.querySelector('[data-sim-rules-other]')
 other.innerHTML=rest.map(line=>'<li>'+esc(line)+'</li>').join('')
 other.hidden=!rest.length
}
export function renderSimulatorEngineResult(root,last,language){
 const status=root.querySelector('[data-sim-engine-result]')
 if(!status||!last)return
 const c=simulatorEngineCopy(language)
 status.querySelector('b').textContent=last.engineEffective==='v4.1'?'V4.1 Alpha · '+c.experimental:'V4'
 const note=root.querySelector('[data-sim-experimental-notes]')
 if(!note)return
 note.hidden=last.engineEffective!=='v4.1'
 if(note.hidden)return
 const view=simulationRulePresentation(last,language)
 renderSimulatorRuleLists(note,view)
 note.querySelector('[data-sim-rules-scope]').hidden=!view.showScope
 const warning=note.querySelector('[data-sim-rules-empty]')
 warning.hidden=!view.showMessage
 warning.textContent=view.message
 const assumption=note.querySelector('[data-sim-rule-assumption]')
 assumption.hidden=!view.showAssumption
 assumption.textContent=view.assumption
}
