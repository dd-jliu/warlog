import { troopInputNotes } from './simulator-troop-input.js'
import { esc, gameColorText } from './format.js'
import { skillName } from './dict/skillnames.js'
import { simulationOmissionDetails, williamsOverwhelmLabel } from './sim41-basic-star-output.js'

// The regular Simulator and its dock use this count. Engine and lab defaults are independent.
export const SIMULATOR_BATTLE_COUNT = 500

const copy = {
 zh:{run:n=>`模拟 ${n} 场`,progress:'模拟进度',trial:n=>`实验试算 · ${n} 场`,average:'平均战斗时长',
  fit:'拟合模型',engine:'模拟引擎',seed:'随机种子',seconds:n=>`${n} 秒`,draws:'平局',
  rules:'本场启用的实验规则',ruleScope:'这里只列出这组阵容符合条件的实验规则，不代表每场都会触发。明确标出的次数是本批模拟汇总，不是单场的施放或叠层次数，也不是游戏实测数据。',ruleUnlisted:'本次引擎记录了调整，但暂时没有对应的显示说明。',stats:'战斗统计',averageOf:n=>`${n} 场平均`,drone:'无人机',
  noCasts:'本次模拟未安排以下单位施放技能。',unresolvedSkill:'技能名称待确认',omitted:'本次模拟未安排施放的技能',
  caveat:'这些是简化模型的模拟胜场占比，不是游戏实际胜率。结果可能与实战相反。伤害按技能时间线计算，具体假设见下方。'},
 en:{run:n=>`Run ${n} battles`,progress:'Simulation progress',trial:n=>`Trial · ${n} battles`,average:'Average battle duration',
  fit:'Model fit',engine:'Simulation engine',seed:'Random seed',seconds:n=>`${n} s`,draws:'Draws',
  rules:'Experimental rules enabled for these lineups',ruleScope:'These lineups are eligible for the listed rules, which may not trigger in every battle. Explicitly reported counts are totals across this simulation trial, not per-battle casts or stacks or measurements from the game.',ruleUnlisted:'The engine recorded an adjustment that this view cannot describe yet.',stats:'Battle statistics',averageOf:n=>`Average of ${n} battles`,drone:'Drone',
  noCasts:'No skill casts are scheduled for these units in this simulation.',unresolvedSkill:'Unresolved skill name',omitted:'Skills without scheduled casts in this simulation',
  caveat:'These win shares are estimates from the simplified model, not actual in-game win rates. Real outcomes may be reversed. Damage comes from the skill timeline; see the assumptions below.'},
 de:{run:n=>`${n} Kämpfe starten`,progress:'Simulationsfortschritt',trial:n=>`Test · ${n} Kämpfe`,average:'Mittlere Kampfdauer',
  fit:'Modellanpassung',engine:'Simulations-Engine',seed:'Zufallsstartwert',seconds:n=>`${n} s`,draws:'Unentschieden',
  rules:'Für diese Aufstellungen aktive experimentelle Regeln',ruleScope:'Die aufgeführten Regeln gelten nur für geeignete Aufstellungen und greifen möglicherweise nicht in jedem Kampf. Ausdrücklich angegebene Anzahlen sind Summen dieses Simulationslaufs, keine Einsatz- oder Stapelzahlen pro Kampf und keine Messwerte aus dem Spiel.',ruleUnlisted:'Die Engine hat eine Anpassung erfasst, für die hier noch keine Beschreibung vorliegt.',stats:'Kampfstatistik',averageOf:n=>`Mittel aus ${n} Kämpfen`,drone:'Drohne',
  noCasts:'Für diese Einheiten sind in dieser Simulation keine Fähigkeitseinsätze vorgesehen.',unresolvedSkill:'Fähigkeitsname ungeklärt',omitted:'Fähigkeiten ohne geplanten Einsatz in dieser Simulation',
  caveat:'Diese Sieganteile sind Schätzungen des vereinfachten Modells, keine tatsächlichen Siegquoten im Spiel. Reale Kämpfe können umgekehrt ausgehen. Der Schaden folgt der Fähigkeits-Zeitleiste; die Annahmen stehen unten.'}
}
const localeOf = language => Object.hasOwn(copy,language) ? language : 'en'
const integerFormats = new Map(Object.keys(copy).map(locale=>[locale,new Intl.NumberFormat(locale)]))
const percentFormats = new Map(Object.keys(copy).map(locale=>[locale,new Intl.NumberFormat(locale,{style:'percent',maximumFractionDigits:1})]))
const integers = locale => integerFormats.get(locale)
const percents = locale => percentFormats.get(locale)
const maybe = (value, formatter) => Number.isFinite(value) ? formatter.format(value) : '—'

// Only these two legacy, untyped receipts identify an opening attack. Never
// label an unfamiliar, newly added experimental effect as an opening attack.
const openingChanges = [
  [50017,501755,675,1650,1350], [50013,501345,1000,1350,1350]
]
export function isSimulatorOpeningClock(row) {
  return row!=null && row.kind==null && [0,1].includes(row.side)
    && Number.isInteger(row.slot) && row.slot >= 1 && row.slot <= 5
    && openingChanges.some(([hero,skill,oldMs,newMs,repeat]) =>
      row.heroId===hero && row.skillId===skill && row.stockFirstMs===oldMs
      && row.firstMs===newMs && row.repeatMs===repeat)
}
export function simulationRulesEmptyText(language, recorded, unchanged) {
  return recorded ? copy[localeOf(language)].ruleUnlisted : unchanged
}
export function simulationDockText(language, count=0) {
  const locale=localeOf(language), c=copy[locale], format=integers(locale)
  const total=format.format(SIMULATOR_BATTLE_COUNT)
  return {run:c.run(total),progress:c.progress,count:format.format(count)+' / '+total}
}

export function simulationScore(wins, language) {
  const [a,b,draws] = wins
  const completed = a+b+draws
  const shares = completed ? [a/completed,b/completed,draws/completed] : [0,0,0]
  return {completed, widths:shares.map(x=>100*x), labels:shares.map(x=>percents(localeOf(language)).format(x))}
}
const sidesHtml = (items, render) => items.map((side,i)=>side.length
  ? '<div><b>'+('AB'[i])+'</b>'+render(side)+'</div>' : '').join('')
const unitName = (u,c) => esc(u.name||(u.id===1000?c.drone:'#'+u.id))
// Source-localized bracket labels are unchanged; add the missing presentation
// gap only in EN/DE, with or without the game's optional color wrapper.
export function normalizeSimulatorBracketSpacing(value,language){
  if(language!=='en'&&language!=='de')return value
  return value.replace(/(\[(?:Tactics Boost|Troop Type Boost|Tactics Enhancement|Kampffähigkeitsverstärkung|Truppentyp-Boost|Kampffähigkeits-Verstärkung)\](?:<\/color>)?)(?=[^\s<,.;:!?])/gi,'$1 ')
}
const skillLabel = (id, locale) => {
  const canonical=skillName(id,locale), knownFallback=String(id)==='500780' && canonical==='#500780'
  const inner=knownFallback ? gameColorText(williamsOverwhelmLabel(locale)) :
    canonical==='#'+id ? esc(copy[locale].unresolvedSkill)+' <small class=sim-unresolved-skill-id>#'+esc(id)+'</small>' :
    gameColorText(normalizeSimulatorBracketSpacing(canonical,locale))
  return '<span data-skill="'+esc(id)+'">'+inner+'</span>'
}

export function simulatorResultHtml(result, language, {omissionsOpen=false}={}) {
  const locale=localeOf(language), c=copy[locale], fmt=integers(locale)
  const {completed,widths,labels}=simulationScore(result.wins,locale)
  const count=fmt.format(completed), draws=fmt.format(result.wins[2])
  const duration=maybe(result.seconds,new Intl.NumberFormat(locale,{minimumFractionDigits:1,maximumFractionDigits:1}))
  const meta=(label,value)=>`<div><dt>${esc(label)}</dt><dd>${value}</dd></div>`
  // Draw from stable IDs on every render, including a language change to an existing result.
  const schedule=result.schedule
  const mute=schedule.map(side=>side.filter(u=>!u.scheduled).map(u=>unitName(u.unit,c)))
  const partial=simulationOmissionDetails(schedule).map(side=>side.map(({unit,omitted})=>
    '<li><span>'+unitName(unit,c)+'</span> <span class=sim-omitted-skills>'+omitted.map(id=>skillLabel(id,locale)).join(locale==='zh'?'、':', ')+'</span></li>'
  ))
  return `<section class="card result" translate=no aria-labelledby=simTrialHeading data-sim-run-battles="${completed}">
    <h2 id=simTrialHeading>${esc(c.trial(count))}</h2>
    <dl class=sim-result-meta>
      ${meta(c.average,duration==='—'?'—':esc(c.seconds(duration)))}
      ${meta(c.fit,`<span data-sim-model-id>${esc(result.modelId)}</span>`)}
      <div data-sim-engine-result><dt>${esc(c.engine)}</dt><dd><b></b></dd></div>
      ${meta(c.seed,maybe(result.seed,fmt))}
    </dl>
    <div class=sim-result-scores>
      <b class=score data-sim-team-wins=a data-sim-win-count="${result.wins[0]}">A ${esc(labels[0])}</b>
      <div class=sim-result-draws>${esc(c.draws)} <b data-sim-draw-count>${esc(draws)}</b></div>
      <b class=score data-sim-team-wins=b data-sim-win-count="${result.wins[1]}">${esc(labels[1])} B</b>
    </div>
    <div class=sim-result-bar aria-hidden=true><i class=a style="width:${widths[0]}%"></i><i class=tie style="width:${widths[2]}%"></i><i class=b style="width:${widths[1]}%"></i></div>
    ${troopInputNotes(result.troopInputDifferences,locale).map(row=>`<p class=sim-result-caveat data-sim-troop-input-side="${row.side}">${esc(row.text)}</p>`).join('')}
    <section class=sim-result-notes data-sim-experimental-notes hidden><h3>${esc(c.rules)}</h3><p data-sim-rules-scope hidden>${esc(c.ruleScope)}</p><div class=sim-omission-groups data-sim-rule-groups hidden><div><b>A</b><ul></ul></div><div><b>B</b><ul></ul></div></div><ul data-sim-rules-other hidden></ul><p data-sim-rules-empty hidden></p><p data-sim-rule-assumption hidden></p></section>
    <p class=sim-result-caveat>${esc(c.caveat)}</p>
  </section>`
   +(mute.some(side=>side.length)?`<section class="card sim-result-omissions" translate=no><p>${esc(c.noCasts)}</p><div class=sim-omission-groups>${sidesHtml(mute,items=>'<p>'+items.join(locale==='zh'?'、':', ')+'</p>')}</div></section>`:'')
   +(partial.some(side=>side.length)?`<details class="card sim-result-omissions" data-sim-omissions translate=no${omissionsOpen?' open':''}><summary>${esc(c.omitted)}</summary><div class=sim-omission-groups>${sidesHtml(partial,items=>'<ul>'+items.join('')+'</ul>')}</div></details>`:'')
   +`<section class=card><div class=pair><h2 translate=no>${esc(c.stats)}</h2><small data-sim-stat-average translate=no>${esc(c.averageOf(count))}</small></div>${result.statsHtml}</section>`
}
