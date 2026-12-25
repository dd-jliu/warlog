import {browserFixedEwAdmission} from './sim41-fixed-ew-admission.js'
import {isLuciusAidParentCarry,luciusAidParentReport,luciusAidParentNotes} from './sim41-lucius-aid-parent.js'
import {luciusBreakSpeedReport,luciusBreakSpeedNotes} from './sim41-lucius-break-speed.js'
import {dvaStormNotes} from './sim41-dva-storm.js'
import {isMurphyTacticCarry,murphyTacticReport,murphyDeclarationNotes} from './sim41-murphy-tactic-declaration.js'
import {hasCarlieFollowup,carlieFollowupReport,carlieFollowupNotes} from './sim41-carlie-followup.js'
import {isMarshallStageCarry,marshallStageReport,marshallStageNotes} from './sim41-marshall-stage.js'
import {isSwiftStageVetoCarry,swiftVetoReport,isSwiftStageVetoReceipt,swiftStageVetoNotes,isSwiftPursuitCarry,swiftPursuitReport,isSwiftPursuitReceipt,swiftPursuitNotes} from './sim41-swift-pursuit.js'
import {isMarshallLowEstimate,isMarshallLowCarry} from './sim41-marshall-low-command.js'
import {marshallLowNotes} from './sim41-marshall-low-output.js'
import {murphyBaseNotes} from './sim41-murphy-base-barrier.js'
import {v41BrowserMurphyBaseReport} from './sim41-browser-opening.js'
import { williamsTopNotes } from './sim41-williams-top-window.js'
import { esc, fmt } from './format.js'
import { read } from './read.js'
import { scan } from './ocr.js'
import { pipStyle } from './art.js'
import { init, playerCard, playerOptions, simPlayerPicker, buffBlock, cdnUrl } from './player-card.js'
import { analysisCopy, analysisPage, comparePanel, detailCompare } from './analysis.js'
import { language } from './lang.js'
import { readSimulationSelections, writeSimulationSelection, resolveSimulationSelection, simulatorSnapshotIdentity, simulatorManualPickKey, isSimulatorEngine, readSimulationEngine, writeSimulationEngine } from './sim-selection-memory.js'
import { backup } from './backup.js'
import { swapGear } from './gear.js'
import { toPlayer, fillSquadFromReport, restoreSimulationInputs, loadPlayers, savePlayers, mergePlayers, withPlayerKey, parsePlayers, isPlayer, isFullSquad, isSeeded, markSeeded, sliceLuciusAidLineup, prepareLuciusAidPlayer, captureLuciusAidHpSelection, withLuciusAidImportedAt, mergeLuciusAidFilledPlayer } from './players.js'
import { lacksSquadData, fillFromReport } from './squad-backfill.js'
import { loadReports, loadReportBin, saveReport, dropReport, fromBase64, toBase64, isReportId } from './reports.js'
import { builtinModel4, isV4 } from './sim4.js'
import { v41BasicStarNotes, v41KimberlyTriggerNotes, v41KimberlyBarrageVolleyNotes, v41WilliamsOverwhelmNotes, v41WilliamsBaseIronWillNotes, v41LuciusLowStarNotes, v41MurphyLowStarNotes, simulationScheduleStatus } from './sim41-basic-star-output.js'
import { mcgregorEw30FirstNormalNotes } from './sim41-mcgregor-ew30-first-normal.js'
import { adamBaseNotes } from './sim41-adam-base-affinity.js'
import { v41BrowserScarlettArmorReport, marshallLowSourceInput, v41BrowserWilliamsLowReport, v41BrowserAdamBaseReport, v41BrowserOpenedReport, v41BrowserMurphyAmountReport, v41BrowserMcgregorEw30Report, v41BrowserLuciusBasePrimaryReport, v41BrowserScarlettTopReport, v41BrowserMarshallBaseReport, v41BrowserWilliamsTopReport, v41BrowserSarahAmountReport } from './sim41-browser-opening.js'
import { browserBasicStarOrigin } from './sim41-basic-star-origin.js'
import { browserGorillaEntryReport, gorillaEntryNotes } from './sim41-gorilla-entry.js'
import { marshallBaseNotes } from './sim41-marshall-base-window.js'
import { scarlettArmorNotes } from './sim41-scarlett-armor-amount.js'
import { scarlettTopNotes } from './sim41-scarlett-top-self.js'
import { luciusBasePrimaryWindowNotes, luciusBaseRecipientNotes } from './sim41-lucius-base-primary-window.js'
import { isV41LuciusTeamMarkerWindow } from './sim41-lucius-team-window.js'
import { v41LuciusTeamShieldWindowNotes, v41LuciusAidShieldWindowNotes } from './sim41-lucius-team-shield-output.js'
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
import { simulate4AsyncWithEngine } from './sim41.js'
import { progressEngineHtml } from './simulator-progress.js'
import { skillName } from './dict/skillnames.js'
import { simStats } from './stats.js'
import { troopInputDifferences } from './simulator-troop-input.js'
import {dvaOverdriveReport,isDvaOverdriveCarry,dvaOpeningNotes} from './sim41-dva-overdrive.js'
import { isSimulatorOpeningClock, simulationRulesEmptyText, SIMULATOR_BATTLE_COUNT, simulationDockText, simulationScore, simulatorResultHtml } from './simulator-result.js'
import { simulationSideSummary, simulationSideSummaryHtml } from './sim-side-summary.js'
import { battleTimeMs, compareSquadPower, mergeSquadSnapshots, orderSquadTimeline, squadIdentity, squadTimeline } from './squad-history.js'
import { battleDate, bindGrowthTips, growthMarkers, squadProgressHtml } from './squad-progress.js'
// The player library lives on the host: the page reads /players on load and writes it back after
// every change. No credential is involved, so a saved player is shared without any setup.
// Five tabs: 0 simulator, 1 squad, 2 analysis, 3 report uploader, 4 progress.
const pageOf=p=>p.startsWith('/squad')?1:p.startsWith('/analysis')?2:p.startsWith('/report')||window.__WARLOG_REPORT__===true?3:p.startsWith('/progress')?4:0
let page=pageOf(location.pathname)
const main=document.querySelector('main'),msg=document.querySelector('#msg'),navLinks=[...document.querySelectorAll('nav a')]
function markNav(){navLinks.forEach((a,k)=>{a.className=k===page?'on':''})}
markNav()
const pipCss=document.createElement('style');pipCss.textContent=pipStyle();document.head.appendChild(pipCss)
const pickBox=document.createElement('div');pickBox.id='pick';pickBox.hidden=true;document.body.appendChild(pickBox)
// Report metadata is loaded separately from the Base64 payload in IndexedDB.
let storedReports=[]
const reportsReady=loadReports().then(rows=>{storedReports=rows})
const cache=new Map()
const binaries=new Map()
let library=[],squadSnapshots=[]
let libraryRevision=0
const libraryReady=loadPlayers().then(rows=>{
 squadSnapshots=rows
 library=mergePlayers([],rows)
})
// The model the page simulates with: the built-in v4 skill timeline. A v4 model fitted on the
// server replaces it; a model of another version is ignored.
let model=builtinModel4
let modelMetrics=null, modelPending=true
let timer;export function notice(s){msg.textContent=s;clearTimeout(timer);timer=setTimeout(()=>msg.textContent='',5000)}
const states=[init(),init()]
const pendingPicks=[null,null]
const manuallyChanged=[false,false]
const canRun=()=>states.every(s=>s.player)&&!pendingPicks.some(Boolean)
// Preserve the result card while editing the lineup. Only current results belong in the header.
let last=null,resultStale=false
let engineVersion=readSimulationEngine()
const engineCopy={
 zh:{label:'模拟引擎',experimental:'实验版',hint:'V4.1 可跑任意阵容。只有符合条件的英雄才使用新规则。',unchanged:'本场未触发实验规则，保留原有技能规则。',applied:'本次试用首攻调整：',adam:'Adam 的专武减伤已排除不符合条件的目标。',sarah:'Sarah 的友方增益仅给空军。',scarlett:'Scarlett 的两项友方增益不再给自己。',williams:'Williams 的钢铁之心增益已跳过非前排英雄。',marshall:'Marshall 的快速启动增益改为给开场攻击最高且无并列的英雄。',assumption:'首攻调整假定已保存的开场效果没有遗漏攻速加成。'},
 en:{label:'Simulation engine',experimental:'Experimental',hint:'V4.1 runs any lineup. New rules apply only to eligible heroes.',unchanged:'No experimental rules applied in this run. Existing skill rules were kept.',applied:'Opening attack timing adjusted:',adam:'Adam’s exclusive-weapon protection skipped ineligible recipients.',sarah:'Sarah’s ally buff was restricted to aircraft.',scarlett:'Two Scarlett ally buffs can no longer target herself.',williams:'Williams’s Iron Will skipped recipients outside the front row.',marshall:'Marshall’s Rapid Start targeted the unique highest-attack hero at the opening.',assumption:'The opening timing adjustment assumes the saved effects did not omit an attack-speed bonus.'},
 de:{label:'Simulations-Engine',experimental:'Experimentell',hint:'V4.1 simuliert jede Aufstellung. Neue Regeln gelten nur für geeignete Helden.',unchanged:'In diesem Lauf griff keine experimentelle Regel. Die bisherigen Fähigkeitsregeln blieben unverändert.',applied:'Zeitpunkt des ersten Angriffs geändert:',adam:'Adams Spezialwaffenschutz wurde nicht auf unzulässige Ziele angewendet.',sarah:'Sarahs Verbündetenbonus wurde auf Lufteinheiten beschränkt.',scarlett:'Zwei Verbündetenboni von Scarlett können nicht mehr sie selbst treffen.',williams:'Williams’ Schutzbonus wurde nicht auf Helden außerhalb der vorderen Reihe angewendet.',marshall:'Marshalls Schnellstart ging an den Helden mit dem eindeutig höchsten Angriff zu Kampfbeginn.',assumption:'Die Anpassung setzt voraus, dass in den gespeicherten Anfangseffekten kein Angriffstempobonus fehlt.'},
}
const luciusWindowCopy={
 zh:{hero:'卢修斯',window:(level,before)=>`专武 ${level} 级，团队减伤持续时间 ${before} → 8 秒。`},
 en:{hero:'Lucius',window:(level,before)=>`Exclusive weapon Lv. ${level}: team damage-reduction duration ${before} → 8 seconds.`},
 de:{hero:'Lucius',window:(level,before)=>`Spezialwaffe Stufe ${level}: Dauer der Schadensreduktion fürs Team ${before} → 8 Sekunden.`},
}
const engineText=()=>engineCopy[language]??engineCopy.en
function drawEnginePicker(){
 const select=document.getElementById('simEngine')
 if(!select)return
 const c=engineText()
 document.getElementById('simEngineLabel').textContent=c.label
 select.options[1].textContent='V4.1 Alpha · '+c.experimental
 select.value=engineVersion
 const hint=document.getElementById('simEngineHint')
 hint.hidden=engineVersion!=='v4.1'
 hint.textContent=c.hint
}
function changeEngine(event){
 const next=event.currentTarget.value
 if(!isSimulatorEngine(next)||next===engineVersion)return
 engineVersion=next
 writeSimulationEngine(next)
 activeSimulation=null
 resultStale=!!last
 draw()
}
function drawEngineResult(){
 const status=main.querySelector('[data-sim-engine-result]')
 if(!status||!last)return
 const c=engineText()
 const label=last.engineEffective==='v4.1'?'V4.1 Alpha · '+c.experimental:'V4'
 status.querySelector('b').textContent=label
 const note=main.querySelector('[data-sim-experimental-notes]')
 note.hidden=last.engineEffective!=='v4.1'
 if(note.hidden)return
 const lines=[]
 const timings=last.engineApplied.filter(isSimulatorOpeningClock)
 if(timings.length)lines.push(c.applied+' '+timings.map(x=>{
  const hero=x.heroId===50017?'DVA':x.heroId===50013?'McGregor':'#'+x.slot
  return 'AB'[x.side]+' '+hero
 }).join(', ')+'.')
 const marshallCadence=last.engineApplied.filter(isV41MarshallTacticClock)
 for(const x of marshallCadence){
  const sec=new Intl.NumberFormat(language,{maximumFractionDigits:3}).format(x.clockMs/1000)
  lines.push(language==='zh'?`Marshall 的已核对战技从 ${sec} 秒开始，每 ${sec} 秒一次。`:language==='de'?`Marshalls geprüfte Taktik startet nach ${sec} s und wiederholt sich alle ${sec} s.`:`Marshall’s verified tactic begins at ${sec} s and repeats every ${sec} s.`)
 }
 lines.push(...luciusBreakSpeedNotes(last.engineApplied,language),...luciusAidParentNotes(last.engineApplied,language),...murphyDeclarationNotes(last.engineApplied,language),...carlieFollowupNotes(last.engineApplied,language),...swiftPursuitNotes(last.engineApplied,language),...swiftStageVetoNotes(last.engineApplied,language),...marshallStageNotes(last.engineApplied,language),...dvaOpeningNotes(last.engineApplied,language),...dvaStormNotes(last.engineApplied,language))
 lines.push(...adamBaseNotes(last.engineApplied,language))
 lines.push(...v41BasicStarNotes(last.engineApplied,language,skillName))
 lines.push(...v41KimberlyTriggerNotes(last.engineApplied,language))
 lines.push(...v41KimberlyBarrageVolleyNotes(last.engineApplied,language))
 lines.push(...marshallLowNotes(last.engineApplied,language,skillName),...murphyBaseNotes(last.engineApplied,language))
 lines.push(...v41WilliamsBaseIronWillNotes(last.engineApplied,language,skillName))
 lines.push(...v41WilliamsOverwhelmNotes(last.engineApplied,language))
 lines.push(...v41FionaTacticCadenceNotes(last.engineApplied,language))
 lines.push(...v41TeslaTacticCadenceNotes(last.engineApplied,language))
 lines.push(...v41SarahAllyWindowNotes(last.engineApplied,language))
 lines.push(...v41ScarlettShieldWindowNotes(last.engineApplied,language),...scarlettSelfShieldShareNotes(last.engineApplied,language))
 lines.push(...gorillaEntryNotes(last.engineApplied,language))
 lines.push(...marshallBaseNotes(last.engineApplied,language),...williamsTopNotes(last.engineApplied,language))
 lines.push(...scarlettArmorNotes(last.engineApplied,language))
 lines.push(...scarlettTopNotes(last.engineApplied,language))
 lines.push(...v41ScarlettSelfEstimateNotes(last.engineApplied,language))
 lines.push(...v41AdamTeamDefenseWindowNotes(last.engineApplied,language))
 lines.push(...v41McGregorSelfWindowNotes(last.engineApplied,language))
 lines.push(...mcgregorEw30FirstNormalNotes(last.engineApplied,language))
 lines.push(...v41LuciusTeamShieldWindowNotes(last.engineApplied,language))
 lines.push(...v41LuciusAidShieldWindowNotes(last.engineApplied,language))
 lines.push(...v41LuciusLowStarNotes(last.engineApplied,language))
 lines.push(...v41MurphyLowStarNotes(last.engineApplied,language))
 lines.push(...luciusBasePrimaryWindowNotes(last.engineApplied,language),...luciusBaseRecipientNotes(last.engineApplied,language),...luciusAircraftExcludedNotes(last.engineApplied,language))
 lines.push(...marshallTeamAttackWindowNotes(last.engineApplied,language),...marshallAttackWindowNotes(last.engineApplied,language))
 lines.push(...v41MurphyBarrierWindowNotes(last.engineApplied,language))
 const luciusWindows=last.engineApplied.filter(isV41LuciusTeamMarkerWindow)
 if(luciusWindows.length){
  const locale=Object.hasOwn(luciusWindowCopy,language)?language:'en', copy=luciusWindowCopy[locale]
  const number=new Intl.NumberFormat(locale,{maximumFractionDigits:3})
  for(const row of luciusWindows){
   const before=[...new Set(row.changes.map(x=>x.fromMs))].sort((a,b)=>a-b).map(ms=>number.format(ms/1000))
   lines.push('AB'[row.side]+' '+copy.hero+' · '+skillName(row.skillId,locale)+(locale==='zh'?'：':': ')+copy.window(row.weapon,before.join('–')))
  }
 }
 if(last.adamExcluded>0)lines.push(c.adam)
 if(last.sarahExcluded>0)lines.push(c.sarah)
 if(last.scarlettExcluded>0)lines.push(c.scarlett)
 if(last.williamsExcluded>0)lines.push(c.williams)
 if(last.marshallRedirects>0)lines.push(c.marshall)
 // Rows prefixed with a side letter go under that column, matching the omitted-skills list.
 const sides=[[],[]], rest=[]
 for(const line of lines){
  const side=/^([AB]) /.exec(line)
  if(side)sides[side[1]==='A'?0:1].push(line.slice(2))
  else rest.push(line)
 }
 const groups=note.querySelector('[data-sim-rule-groups]')
 groups.querySelectorAll('ul').forEach((ul,i)=>{ul.innerHTML=sides[i].map(line=>'<li>'+esc(line)+'</li>').join('')})
 groups.hidden=!sides[0].length&&!sides[1].length
 const other=note.querySelector('[data-sim-rules-other]')
 other.innerHTML=rest.map(line=>'<li>'+esc(line)+'</li>').join('')
 other.hidden=!rest.length
 note.querySelector('[data-sim-rules-scope]').hidden=lines.length===0
 const empty=note.querySelector('[data-sim-rules-empty]')
 empty.hidden=lines.length>0
 empty.textContent=simulationRulesEmptyText(language,last.engineApplied.length!==0,c.unchanged)
 const assumption=note.querySelector('[data-sim-rule-assumption]')
 assumption.hidden=!timings.some(x=>x.basis==='assumed-no-opening-75650'||x.evidence==='saved-opening-assumption'||x.evidence==='opening-speed-assumption')
 assumption.textContent=c.assumption
}
function versusHtml(){
 const [a,b]=states
 const score=last?simulationScore(last.wins,language):null
 const mid=score&&!resultStale
  ?`<div class=vmid><div class=vshare><i class=a style="width:${score.widths[0]}%"></i><i class=b style="width:${score.widths[1]}%"></i></div><div class=vnum translate=no>A ${esc(score.labels[0])} · ${esc(score.labels[1])} B</div></div>`
  :(last&&resultStale
   ?'<div class=vmid><div class=vshare style="visibility:hidden"></div><div class=vnum>上次结果</div></div>'
   :'<div class=vmid><span class=vs>VS</span></div>')
 const name=({player:p,h})=>p?`<span class=sim-side-id><span class=sim-side-name translate=no title="${esc(p.name)}">${esc(p.name)}</span>${simulationSideSummaryHtml(simulationSideSummary(p,h))}</span>`:'<span class="sim-unselected sim-side-name">未选玩家</span>'
 return `<div class=vwrap><div class="vside a"><small>A</small>${name(a)}</div>${mid}<div class="vside b">${name(b)}<small>B</small></div></div>`
}
let uploadChain=Promise.resolve()
let libraryOff=false
let cloudReadSucceeded=false
let playerSyncMode='snapshot'

// The API replaces one shared Postgres snapshot. Serialize writes from this tab.
function upload(snapshot, change){
 const attempt=uploadChain.then(async()=>{
  if(libraryOff)return '云端玩家库不可用'
  if(!cloudReadSucceeded)return '云端玩家库未读取，暂未同步'
  try{
   let url='/players', method='PUT', contentType='application/json', body={v:1,players:snapshot.map(({cloudSnapshot,...player})=>player)}
   if(playerSyncMode==='rows'){
    if(change.remove){
     method='DELETE';body=undefined
     url+='?'+new URLSearchParams({id:change.remove.reportId,side:change.remove.side})
    }else if(change.bytes){
     method='POST'
     contentType='application/octet-stream'
     url+='?'+new URLSearchParams({side:change.add.length===2?'both':change.add[0].side})
     body=change.bytes
    }else{
     method='POST'
     body={v:1,players:change.add.map(({cloudSnapshot,...player})=>player)}
    }
   }
   const res=await fetch(url,{method,headers:{'content-type':contentType},body:contentType==='application/json'?JSON.stringify(body):body,signal:AbortSignal.timeout(15000)})
   if(res.status===404){libraryOff=true;return '云端玩家库不可用'}
   const result=await res.json().catch(()=>({}))
   if(!res.ok)return '云端玩家库同步失败 · HTTP '+res.status+(result.error?' · '+result.error:'')
   if(method==='POST'&&result.saved===new Set(change.add.map(p=>p.reportId+':'+p.side)).size){
    const saved=new Set(change.add.map(p=>p.reportId+':'+p.side))
    const canonical=new Map((result.players||[]).map(p=>[p.reportId+':'+p.side,p]))
    if(change.bytes&&(canonical.size!==saved.size||[...saved].some(key=>!isPlayer(canonical.get(key)))))return '云端玩家库同步失败'
    if(change.revision===libraryRevision){
     await saveLibrary(squadSnapshots.map(p=>{
      const key=p.reportId+':'+p.side
      return saved.has(key)?{...(canonical.get(key)||p),cloudSnapshot:true}:p
     }))
    }
    return '云端玩家库已同步'
   }
   if((method==='PUT'&&result.saved===snapshot.length)||(method==='DELETE'&&result.deleted===true)){
    return '云端玩家库已同步'
   }
   return '云端玩家库同步失败'
  }catch{return '云端玩家库同步失败'}
 })
 uploadChain=attempt
 return attempt
}

function saveLibrary(list){
 squadSnapshots=list.map(withPlayerKey)
 library=mergePlayers([],squadSnapshots)
 libraryRevision++
 return savePlayers(squadSnapshots)
}

async function store(change){
 if(change.add){
  const known=new Map(squadSnapshots.map(p=>[p.reportId+':'+p.side,p]))
  const importedAt=new Date().toISOString()
  change.add=change.add.map(p=>{
   const prior=known.get(p.reportId+':'+p.side)
   const next=change.bytes&&prior?fillSquadFromReport(prior,p):p
   return withLuciusAidImportedAt(next,next.importedAt??prior?.importedAt??importedAt)
  })
 }
 const removed=change.remove
 const next=removed
  ?squadSnapshots.filter(p=>playerSyncMode==='rows'?p.reportId!==removed.reportId||p.side!==removed.side:p.key!==removed.key)
  :mergeSquadSnapshots(squadSnapshots,change.add)
 const local=saveLibrary(next)
 const cloud=upload(library,{...change,revision:libraryRevision})
 const saved=await local
 return (saved?'本地玩家库已保存':'本地玩家库保存失败')+' · '+await cloud
}
function show(i,p){
 pendingPicks[i]=null
 activeSimulation=null
 states[i]={...init(p),query:states[i].query}
 last=null;resultStale=false
 draw()
}
// A report holds two players; a side that is a monster has no player to import, and a side that
// entered the fight below its full squad is not a line-up worth importing.
const importable=(r,k)=>!r.sides[k].monster&&!r.sides[k].npc&&isFullSquad(r.sides[k])
const pickerOptions=new WeakMap()
function drawPlayerOptions(i){
 const sel=document.getElementById('playerSelect'+i)
 if(!sel)return
 const s=states[i],player=pendingPicks[i]?.player??s.player,key=simulatorManualPickKey(player)
 // A deep link or a cleared library can leave a selected player outside the saved list.
 const rows=player&&key&&!library.some(p=>simulatorManualPickKey(p)===key)?[player,...library]:library
 const options=playerOptions(rows,simulatorManualPickKey,key,s.query,'选择玩家')
 if(pickerOptions.get(sel)!==options){sel.innerHTML=options;pickerOptions.set(sel,options)}
 if(sel.value!==key)sel.value=key
}
// Filter only the matching select so typing does not move the caret or the page.
export function searchPlayer(i,v){
 const s=states[i]
 if(!s)return
 s.query=v
 drawPlayerOptions(i)
}
// Squad tab: one saved player, read-only, with the data behind the line-up.
let squadKey='',squadQuery='',squadProgressOpen=false,squadDetailKey=null,squadCurrent=null
let squadChartEntries=[],squadBaseline=null
const squadDetailId=({player})=>player.reportId+':'+player.side
export function pickSquad(key){squadKey=key;squadDetailKey=null;draw()}
export function toggleSquadProgress(){
 squadProgressOpen=!squadProgressOpen
 squadDetailKey=null
 draw()
 document.getElementById('see-squad-progress')?.focus({preventScroll:true})
}
main.addEventListener('click',event=>{
 const point=event.target.closest('[data-progress-point]')
 if(!point||point.getAttribute('aria-current')==='true')return
 const entry=squadChartEntries[Number(point.dataset.progressPoint)]
 if(!entry)return
 squadDetailKey=squadDetailId(entry)
 const chart=point.closest('#squad-progress')
 chart.querySelector('[aria-current=true]')?.setAttribute('aria-current','false')
 point.setAttribute('aria-current','true')
 main.querySelector('#squad-profile').innerHTML=squadProfile(entry)
})
bindGrowthTips(main)
// One row per player: the strongest snapshot of that player. A snapshot saved before the
// Overlord data was read carries no bond rating, so that part is taken from another snapshot
// of the same player when one of them has it.
function squadRows(){
 const groups=new Map()
 for(const snapshot of squadSnapshots){
  const key=squadIdentity(snapshot)
  const group=groups.get(key)
  if(group)group.push(snapshot)
  else groups.set(key,[snapshot])
 }
 return [...groups.values()].map(group=>{
  const strongest=group.reduce((a,b)=>compareSquadPower(b,a)>0?b:a)
  if(!strongest.gorilla||strongest.gorilla.train)return strongest
  const withTrain=[...group].filter(p=>p.gorilla?.train).sort((a,b)=>compareSquadPower(b,a))[0]
  return withTrain?{...strongest,gorilla:{...strongest.gorilla,train:withTrain.gorilla.train}}:strongest
 })
}
export function searchSquad(query){
 squadQuery=query
 const select=document.getElementById('squadPlayerSelect')
 if(select)select.innerHTML=playerOptions(squadRows(),squadIdentity,select.value,query)
}
function squadProfile(entry){
 return playerCard({state:init(withOverlordData(entry.player)),index:0,mode:'squad',mark:growthMarkers(entry.changes),baseline:squadBaseline,lang:language,date:battleDate(battleTimeMs(entry.player.battleTime))})
}
function squadHtml(){
 const title='<div class="pair title"><div><h1>阵容</h1><p>选一名已保存的玩家，查看阵容和详细数据。</p></div></div>'
 const rows=squadRows()
 const p=rows.find(q=>squadIdentity(q)===squadKey)||rows[0]||null
 const key=p?squadIdentity(p):''
 const options=playerOptions(rows,squadIdentity,key,squadQuery)
 const toggle='<button id="see-squad-progress" type="button" class="progress-trigger" aria-expanded="'+squadProgressOpen+'" aria-controls="squad-progress" onclick="toggleSquadProgress()"'+(p?'':' disabled')+'>'+(squadProgressOpen?'收起成长报告':'查看成长')+'</button>'
 const search='<input aria-label="搜索玩家" placeholder="名字 / 服务器 / 兵种" value="'+esc(squadQuery)+'" oninput="searchSquad(this.value)">'
 const picker='<section class="card"><div class=tools>'+search+'<select id="squadPlayerSelect" aria-label="已保存的玩家" style="flex:1" onchange="pickSquad(this.value)">'+options+'</select>'+toggle+'</div></section>'
 if(!p)return title+picker+'<section class="card"><p>还没有选玩家。玩家库是空的，或先在模拟页导入一名玩家。</p></section>'
 const entries=squadTimeline(p,squadSnapshots)
 squadBaseline=entries.length>1?entries[0].player:null
 squadChartEntries=squadProgressOpen?orderSquadTimeline(entries):[]
 const current=squadProgressOpen
  ?squadChartEntries.find(entry=>squadDetailId(entry)===squadDetailKey)||squadChartEntries.at(-1)
  :entries.at(-1)
 squadCurrent=current?current.player:null
 return title+picker+squadProgressHtml(squadChartEntries,current,squadProgressOpen)
  +'<div id="squad-profile">'+squadProfile(current)+'</div><div id="growth-tip" role="tooltip" hidden></div>'
}
function effects(){return ''}
// A snapshot saved before the Overlord data was read carries no bond rating and no training
// levels. The same player in another snapshot has them, so the card shows those instead of
// nothing; every other number of the card stays the one of the snapshot on display.
function withOverlordData(player){
 if(!player?.gorilla||player.gorilla.train)return player
 const key=squadIdentity(player)
 const same=squadSnapshots.filter(p=>squadIdentity(p)===key&&p.gorilla?.train)
 if(!same.length)return player
 const source=[...same].sort((a,b)=>compareSquadPower(b,a))[0]
 return {...player,gorilla:{...player.gorilla,train:source.gorilla.train}}
}
// Keep the refreshed record in the library, so the next visit shows it right away.
function saveFilled(filled){
 const next=squadSnapshots.map(q=>q.reportId===filled.reportId&&q.side===filled.side?mergeLuciusAidFilledPlayer(q,filled):q)
 saveLibrary(next)
}
// The squad tab shows one saved player: fill it from its report when it still lacks the data.
// A record whose report was already tried and could not fill is not retried, so a missing
// report or a report without the fields does not repeat the lookup on every redraw.
let squadRefreshing=false
const squadRefillTried=new Set()
const squadRefillKey=p=>p.reportId+':'+p.side
async function refreshSquadPlayer(){
 if(squadRefreshing)return
 const player=squadCurrent
 if(!player||!lacksSquadData(player)||squadRefillTried.has(squadRefillKey(player)))return
 squadRefreshing=true
 try{
  const filled=await fillFromReport(player,ensureReport)
  if(filled===player){squadRefillTried.add(squadRefillKey(player));return}
  saveFilled(filled)
  if(lacksSquadData(filled))squadRefillTried.add(squadRefillKey(filled))
  draw()
 }finally{squadRefreshing=false}
}
// A report read from IndexedDB or from the embedded snapshots; nothing is fetched from the game CDN.
export async function getBin(id){
 if(binaries.has(id))return binaries.get(id)
 if(!backup[id])throw Error('这份战报不在本机，请先上传 .bin 文件')
 const blob=new Blob([Uint8Array.from(atob(backup[id]),c=>c.charCodeAt(0))])
 const data=await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const bytes=new Uint8Array(data),r=read(bytes)
 if(r.id!==id)throw Error('战报编号校验失败')
 binaries.set(id,bytes);cache.set(id,r);return bytes
}
async function ensureReport(id){
 const c=cache.get(id)
 if(c&&c.actions)return c
 const bin=await loadReportBin(id)
 if(bin){
  const bytes=fromBase64(bin),r=read(bytes)
  binaries.set(r.id,bytes);cache.set(r.id,r)
  return r
 }
 if(backup[id]){await getBin(id);return cache.get(id)}
 throw Error('这份战报不在本机，请先上传 .bin 文件')
}
// One dialog for every upload. As soon as the ID is complete the host fetches the .bin, unless
// fetching is paused for everyone; then the player downloads it and the file is read here. The
// confirm step saves the report and the chosen side in this browser.
let up=null
// The host answers whether it may fetch a report. A pause is global: once the game CDN has
// throttled the host, every browser falls back to the manual download instead of asking again.
let fetchState={known:false,paused:false,blockedUntil:0,retryIn:0,reason:''}
async function refreshFetchState(){
 try{
  const res=await fetch('/data/status',{cache:'no-store'})
  if(!res.ok)return fetchState
  const d=await res.json()
  fetchState={known:true,paused:!!d.paused,blockedUntil:d.blockedUntil||0,retryIn:d.retryIn||0,reason:d.reason||''}
 }catch{}
 return fetchState
}
export function openUpload(target){
 const box=document.getElementById('uploadId')
 up={target,id:box?box.value.trim():'',clicked:false,report:null,bytes:null,file:'',side:null,fetching:false,tried:'',status:refreshFetchState()}
 renderUpload()
 maybeFetch()
}
function renderUpload(){
 const u=up,ok=isReportId(u.id)
 // The host fetches the report itself while it is allowed to; the manual link stays either way.
 const auto=u.report?'':(u.fetching?'<small>正在自动获取战报…</small>'
  :fetchState.paused?'<small>自动获取已暂停，请手动下载战报后上传。</small>'
  :fetchState.known&&ok?'<small>ID 完整后会自动获取；也可以手动下载。</small>'+(u.tried===u.id?'<button type=button onclick="uploadFetch()">重新获取</button>':'')
  :'')
 const step1='<div class=step><b>1</b><div><h4>下载战报文件</h4>'
  +'<input aria-label="战报 ID" placeholder="输入 19 位战报 ID" inputmode=numeric value="'+esc(u.id)+'" onchange="uploadId(this.value)">'
  +'<label class=btn>截图识别<input type=file class=file accept="image/*" onchange="uploadScan(this)"></label>'
  +(ok?'<a class=dl href="'+cdnUrl(u.id)+'" target="_blank" rel="noreferrer" onclick="uploadClicked()">↗ 下载 '+u.id+'.bin</a>'+(u.clicked?'<span class=ok>✅ 已点击下载</span>':''):'<small>先填完整的 19 位战报 ID。</small>')
  +auto
  +'</div></div>'
 const step2='<div class=step><b>2</b><div><h4>上传 .bin 文件</h4><label class=btn>选择文件<input type=file class=file accept=".bin" onchange="uploadBin(this)"></label>'
  +(u.report?'<small>已读取 '+esc(u.file)+' · 战报 ID '+u.report.id+' · '+u.report.duration.toFixed(1)+' 秒</small>':'<small>把第 1 步下载的文件选进来。</small>')
  +'</div></div>'
 const arg=k=>typeof k==='number'?String(k):"'"+k+"'"
 const row=(k,label,name,power)=>'<button type=button class="pickrow'+(u.side===k?' chosen':'')+'" onclick="uploadPick('+arg(k)+')"><b>'+label+'</b>'+(name?'<span translate=no>'+esc(name)+'</span><small>'+fmt(power)+'</small>':'')+'</button>'
 const sides=u.report?[0,1].filter(k=>importable(u.report,k)):[]
 const step3=u.report
  ?'<div class=step><b>3</b><div><h4>选择导入哪一方</h4>'+sides.map(k=>row(k,['进攻方','防守方'][k],u.report.sides[k].name,u.report.sides[k].power)).join('')+(sides.length>1?row('both','双方都导入'):'')+'<button type=button class=go onclick="uploadConfirm()">'+(u.side==null?'只上传战报':'确认导入')+'</button></div></div>'
  :'<div class="step off"><b>3</b><div><h4>选择导入哪一方</h4><small>读完文件后可选。</small></div></div>'
 pickBox.innerHTML='<div class="pickcard wide" role=dialog aria-modal=true aria-label="上传战报"><h3>上传战报</h3>'+step1+step2+step3+'<button type=button class=pickcancel onclick="closeDialog()">取消</button></div>'
 pickBox.hidden=false
}
export function uploadId(v){
 if(!up)return
 up.id=v.trim();up.clicked=false
 const box=document.getElementById('uploadId');if(box)box.value=up.id
 renderUpload()
 maybeFetch()
}
export function uploadClicked(){if(up){up.clicked=true;renderUpload()}}
export async function uploadScan(el){
 const f=el.files[0];if(!f||!up)return
 try{up.id=await scan(f);up.clicked=false;const box=document.getElementById('uploadId');if(box)box.value=up.id}catch(e){notice(e.message)}
 el.value=''
 renderUpload()
 maybeFetch()
}
export async function uploadBin(el){
 const f=el.files[0];if(!f||!up)return
 try{
  const bytes=new Uint8Array(await f.arrayBuffer()),r=read(bytes)
  if(isReportId(up.id)&&up.id!==r.id)notice('文件里的战报 ID 是 '+r.id+'，以文件为准')
  up.report=r;up.bytes=bytes;up.file=f.name;up.side=null;up.id=r.id
 }catch(e){notice(e.message)}
 el.value=''
 renderUpload()
}
// A report the browser already has costs no request; otherwise the host fetches it. A paused
// host, a throttled answer and a plain failure all end in the manual download.
async function maybeFetch(force){
 const u=up
 if(!u||!isReportId(u.id)||u.report||u.fetching)return
 if(!force&&u.tried===u.id)return
 u.fetching=true
 renderUpload()
 try{
  const id=u.id,local=await loadReportBin(id)
  if(up!==u||u.id!==id||u.report)return
  if(local){
   const bytes=fromBase64(local),r=read(bytes)
   u.report=r;u.bytes=bytes;u.file=u.id+'.bin';u.side=null;u.tried=u.id
   return
  }
  if(backup[u.id]){
   const bytes=await getBin(u.id),r=read(bytes)
   u.report=r;u.bytes=bytes;u.file=u.id+'.bin';u.side=null;u.tried=u.id
   return
  }
  await u.status
  if(up!==u)return
  if(!fetchState.known||fetchState.paused)return
  u.tried=u.id
  const res=await fetch('/data/'+u.id,{cache:'no-store'})
  if(up!==u)return
  if(res.ok){
   const bytes=new Uint8Array(await res.arrayBuffer()),r=read(bytes)
   if(r.id!==u.id)throw Error('战报编号校验失败')
   u.report=r;u.bytes=bytes;u.file=u.id+'.bin';u.side=null
   return
  }
  const info=await res.json().catch(()=>({}))
  if((info.source==='cdn'&&(res.status===429||res.status===503))||info.source==='paused'){
   fetchState={known:true,paused:true,blockedUntil:info.blockedUntil||0,retryIn:info.retryIn||0,reason:info.reason||''}
   notice(info.source==='cdn'?'游戏 CDN 限流，自动获取已暂停，请手动下载战报后上传。':'自动获取已暂停，请手动下载战报后上传。')
  }else if(info.source==='limit')notice('自动获取太频繁，请手动下载战报后上传。')
  else if(info.source==='cdn')notice('战报 CDN 返回 '+res.status+'。请核对完整编号，文件也可能已失效或受限。')
  else notice('自动获取失败，请手动下载战报后上传。')
 }catch(e){notice(e.message)}
 finally{if(up===u){u.fetching=false;renderUpload()}}
}
export function uploadFetch(){maybeFetch(true)}
export function uploadPick(k){if(up){up.side=k==='both'?'both':+k;renderUpload()}}
// Keep the local report, player import and cloud submission independent.
async function submitReport(bytes,id){
 try{
  const response=await fetch('/reports',{method:'POST',headers:{'content-type':'application/octet-stream'},body:bytes})
  const body=await response.json().catch(()=>({}))
  if(!response.ok)return '云端战报上传失败 · HTTP '+response.status+(body.error?' · '+body.error:'')
  if(body.skipped)return '云端样本池跳过了非玩家对战战报'
  if(body.id===id)return '云端已接收战报'
 }catch{}
 return '云端战报上传失败'
}
export async function uploadConfirm(){
 const u=up
 if(!u||!u.report)return notice('请先上传 .bin 文件')
 await firstLibraryPull
 if(up!==u)return
 const r=u.report,sides=[0,1].filter(k=>importable(r,k))
 const local=saveReport({id:r.id,side:sides.length?(u.side==='both'?null:u.side):null,at:Date.now(),bin:toBase64(u.bytes),names:[r.sides[0].name,r.sides[1].name]})
 const cloud=submitReport(u.bytes,r.id)
 cache.set(r.id,r);binaries.set(r.id,u.bytes)
 analysisId=r.id;analysisFailed=false;analysisSide=u.side==='both'||u.side==null?0:u.side;compareId=''
 const list=(u.side==='both'?sides:sides.filter(k=>k===u.side)).map(k=>toPlayer(r,k))
 const playerStatus=list.length?store({add:list,bytes:u.bytes}):Promise.resolve('')
 const target=u.target
 closeDialog()
 if(target>=0&&list.length)show(target,list[0]);else draw()

 const saved=await local
 const oldReports=storedReports
 storedReports=await loadReports()
 for(const {id} of oldReports){
  if(!storedReports.some(entry=>entry.id===id)&&!backup[id]){
   if(id!==analysisId&&id!==compareId){cache.delete(id);binaries.delete(id)}
  }
 }
 if(page===2)draw()
 const localStatus=(saved?'已保存战报 ':'本地战报保存失败 · ')+r.id
 const statuses=await Promise.all([cloud,playerStatus])
 notice([localStatus,...statuses].filter(Boolean).join(' · '))
}
export function closeDialog(){up=null;pickBox.hidden=true;pickBox.innerHTML=''}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pickBox.hidden)closeDialog()})
// Analysis tab: one report from the dropdown, the advice side, and an optional second report.
let analysisId='',analysisSide=0,compareId='',analysisFailed=false,renderedAnalysisId=null
const labelOf=(id,entry)=>{const r=cache.get(id),names=r?[r.sides[0].name,r.sides[1].name]:(entry&&entry.names)||[];return names.length?id.slice(-6)+' · '+names[0]+' vs '+names[1]:id.slice(-6)}
const option=(id,entry,sel)=>'<option value="'+esc(id)+'"'+(id===sel?' selected':'')+'>'+esc(labelOf(id,entry))+'</option>'
function reportOptions(skip,sel,c){
 const stored=storedReports
 const mine=stored.filter(e=>e.id!==skip).map(e=>option(e.id,e,sel)).join('')
 const samples=Object.keys(backup).filter(id=>id!==skip&&!stored.some(e=>e.id===id)).map(id=>option(id,null,sel)).join('')
 return (mine?'<optgroup label="'+esc(c.uploaded)+'">'+mine+'</optgroup>':'')+(samples?'<optgroup label="'+esc(c.samples)+'">'+samples+'</optgroup>':'')
}
export function pickAnalysis(v){
 analysisId=v;compareId='';analysisFailed=false
 const entry=storedReports.find(e=>e.id===v)
 analysisSide=entry&&entry.side!=null?entry.side:0
 if(v&&!cache.get(v)?.actions)ensureReport(v).then(()=>{if(analysisId===v)draw()})
  .catch(()=>{if(analysisId===v){analysisFailed=true;draw()}})
 draw()
}
export function pickSide(v){analysisSide=+v;draw()}
export function pickCompare(v){
 compareId=v
 if(v&&!cache.get(v)?.actions)ensureReport(v).then(()=>{if(compareId===v)draw()})
  .catch(()=>{if(compareId===v){compareId='';draw()}})
 draw()
}
export async function dropAnalysis(){
 const id=analysisId
 if(!id)return
 if(!await dropReport(id))return notice('本地战报删除失败')
 storedReports=await loadReports()
 cache.delete(id);binaries.delete(id)
 if(analysisId===id){analysisId='';compareId='';analysisFailed=false}
 draw()
 notice('已删除这份战报')
}
// Entering the analysis tab initially shows the newest uploaded report.
function openAnalysis(){if(analysisId)return draw();loadDefaultAnalysis().then(draw).catch(()=>draw())}
async function loadDefaultAnalysis(){
 await reportsReady
 if(analysisId)return
 const first=storedReports[0], id=first?first.id:demo520.id
 analysisId=id;analysisFailed=false
 analysisSide=first&&first.side!=null?first.side:0
 try{await ensureReport(id)}catch{if(analysisId===id)analysisFailed=true}
}
function analysisHtml(){
 const stored=storedReports,full=analysisId&&cache.get(analysisId),c=analysisCopy(language)
 const r=full&&full.actions?full:null
 const second=compareId&&compareId!==analysisId&&cache.get(compareId)?.actions?cache.get(compareId):null
 const title='<div class="pair title analysis-title" translate="no"><div><h1>'+esc(c.title)+'</h1><p>'+esc(c.intro)+'</p></div></div>'
 const field=(id,label,changed,options)=>'<label for="'+id+'"><span>'+esc(label)+'</span>'
   +'<select id="'+id+'" aria-label="'+esc(label)+'" onchange="'+changed+'(this.value)">'+options+'</select></label>'
 const picker='<section class="card analysis-pickers" translate="no">'
  +'<div class="analysis-pick-main">'+field('analysisReportSelect',c.choose,'pickAnalysis','<option value="">'+esc(c.choose)+'</option>'+reportOptions('',analysisId,c))
  +(stored.some(e=>e.id===analysisId)?'<button id="analysisRemove" type="button" onclick="dropAnalysis()">'+esc(c.remove)+'</button>':'')
  +'</div>'
  +(r?'<div class="analysis-pick-filters">'
   +field('analysisSideSelect',c.sideLabel,'pickSide','<option value="0"'+(analysisSide===0?' selected':'')+'>'+esc(c.attack)+'</option><option value="1"'+(analysisSide===1?' selected':'')+'>'+esc(c.defense)+'</option>')
   +field('analysisCompareSelect',c.compare,'pickCompare','<option value="">'+esc(c.compare)+'</option>'+reportOptions(analysisId,compareId,c))+'</div>':'')
  +'</section>'
 if(!r){
  const failed=analysisId&&analysisFailed
  const body=failed?'<p role="alert">'+esc(c.failed)+'</p><button id="analysisRetry" type="button" onclick="pickAnalysis(document.getElementById(\'analysisReportSelect\').value)">'+esc(c.retry)+'</button>'
    :analysisId?'<p role="status">'+esc(c.loading)+'</p>'
    :'<p>'+esc(c.empty)+'</p><a class="analysis-upload-link" href="/report">'+esc(c.upload)+'</a>'
  return title+picker+'<section class="card analysis-empty" translate="no">'+body+'</section>'
 }
 const players=[0,1].map(k=>init(toPlayer(r,k)))
 return title+picker
  +'<section class="card analysis-content">'+analysisPage(r,analysisSide,language)+(second?'<details class="analysis-extra" data-analysis-keep="comparison" open><summary id="analysisComparison" translate="no">'+esc(c.comparison)+'</summary>'+comparePanel(r,second,language)+'</details>':'')+'</section>'
  +'<details class="card analysis-extra" data-analysis-keep="lineups"><summary id="analysisLineups" translate="no">'+esc(c.lineups)+'</summary><div class="grid">'+players.map((s,i)=>playerCard({state:s,index:i,mode:'analysis',lang:language})).join('')+'</div></details>'
  +'<details class="card analysis-extra" data-analysis-keep="buffs"><summary id="analysisBuffs" translate="no">'+esc(c.buffs)+'</summary>'+detailCompare(r,language)+'</details>'
}
function drawAnalysis(){
 const same=renderedAnalysisId===analysisId
 const open=new Map(same?[...main.querySelectorAll('details[data-analysis-keep]')].map(e=>[e.dataset.analysisKeep,e.open]):[])
 const focused=main.contains(document.activeElement)?document.activeElement.id:''
 main.innerHTML=analysisHtml()
 for(const d of main.querySelectorAll('details[data-analysis-keep]')){
  if(open.has(d.dataset.analysisKeep))d.open=open.get(d.dataset.analysisKeep)
 }
 if(focused)document.getElementById(focused)?.focus({preventScroll:true})
 renderedAnalysisId=analysisId
}
// Progress tab: a plain-language note on what the simulator does, how accurate it is and what is next.
function modelProgress(){
 const correction=model.scale===0?'已关闭':'已开启'
 const items=[
  '模型 <span translate=no>'+esc(model.id||'V4')+'</span>',
  '伤害校正 · '+correction
 ]
 if(modelPending){items.push('正在读取已发布模型');return items}
 const metrics=modelMetrics
 const after=metrics?.after
 if(!after){items.push('当前模型没有可显示的留出集评估数据');return items}
 const pct=n=>(100*n).toFixed(1)+'%'
 if(Number.isFinite(metrics.train)&&Number.isFinite(metrics.test)){
  items.push('评估样本 · '+metrics.train+' 场训练，'+metrics.test+' 场留出')
 }
 if(Number.isFinite(after.accuracy)&&Number.isFinite(after.decided)&&after.decided>0){
  items.push('胜负预测正确 · '+Math.round(after.accuracy*after.decided)+'/'+after.decided+'（'+pct(after.accuracy)+'）')
 }
 if(Number.isFinite(after.durationMae)){
  items.push('战斗时长平均绝对误差 · '+after.durationMae.toFixed(1)+' 秒')
 }
 if(Number.isFinite(after.damageMape)){
  items.push('英雄伤害占本方总伤害比例的平均相对误差 · '+pct(after.damageMape))
 }
 if(Number.isFinite(after.brier)){
  const before=metrics.before?.brier
  items.push('Brier 分数（越低越好） · '+(Number.isFinite(before)?before.toFixed(3)+' → ':'')+after.brier.toFixed(3))
 }
 return items
}
function progressHtml(){
 const sec=(h,items)=>'<section class="card"><h2>'+h+'</h2><ul class=notes>'+items.map(t=>'<li>'+t+'</li>').join('')+'</ul></section>'
 return '<div class="pair title progress-title"><div><h1>模拟器进展</h1><p>V4 根据真实战报估算阵容、技能和装备变化对战斗的影响。</p></div></div><div class=report>'
  +progressEngineHtml(language)
  +sec('已上线',[
   'A/B 玩家选择和模拟进度固定在顶部，运行时可查看实时进度。',
   '带猩猩的阵容在玩家名称后的阵容缩写前显示 G；英雄仍按站位排序。',
   '英雄按样本中的施法间隔和目标规则释放技能。模拟包含兵种克制、增益和护盾。',
   '可以互换英雄站位或同类型装备。修改后请重新模拟，上次结果会保留并标记为旧结果。',
   '换装会影响装备评分。模拟中的基础攻击和生命仍来自战报。'])
  +sec('当前模型与历史评估',[
   '以下是发布模型当时的留出集评估，不是新一轮独立盲测。',
   ...modelProgress()])
  +sec('离线验证中',[
   '正在用旧战报分别核对技能施放、命中和护盾记录。离线结论尚未并入线上模型。',
   '已经查看过的战报只用于复查，不再算作独立验证样本。'])
  +sec('接下来做什么',[
   '收集未查看、未参与拟合的 PvP 战报，按阵容和对手分组后做独立验证。',
   '先核对命中次数、目标和伤害，再比较战斗时长和胜负。'])
  +sec('部分支持与已知限制',[
   '模型包含已支持的无人机技能伤害和增益，无人机不会被选为攻击目标。猩猩带兵入场、可以承伤，但还不会造成伤害。',
   '有兵力数据时按剩余生命比例估算剩余兵力。缺少兵力数据时，按可被攻击的单位是否还存活判定落败。',
   '基础暴击按战报属性计算。暴击类增益和控制效果尚未实现。',
   '伤害校正按目标抗性、双方战力比和目标装备调整伤害。',
   '需要更多战力差距大的对局来校准伤害和胜负预测。极端战力差的对局仍可能判反。',
   '结果是当前模型下模拟场次的胜场占比，实战结果可能不同。'])
  +'</div>'
}
function uploadHtml(){
 return '<div class="pair title"><div><h1>战报上传</h1><p>输入战报 ID 或识别截图，点上传：服务器会自动获取并解析战报；自动获取不可用时，再手动下载文件上传。</p></div></div>'
  +'<section class="card"><form class=tools onsubmit="event.preventDefault();openUpload(-1)"><input aria-label="战报 ID" placeholder="输入 19 位战报 ID" inputmode=numeric id=uploadId onfocus="this.select()"><button class=go>上传</button></form>'
  +'<div class=tools><button type=button onclick="reloadHeroes()">重新载入已保存的英雄</button><small>重新读取玩家库，每小时也会自动刷新一次。</small></div></section>'
}
export function saveSide(i){const p=states[i]?.player;if(!p)return;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({v:1,players:[p]},null,2)],{type:'application/json'}));a.download=p.reportId+'-'+p.side+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)}
function redrawLineup(){
 const handler=main.contains(document.activeElement)?document.activeElement.getAttribute('onclick'):null
 const {scrollX,scrollY}=window
 draw()
 if(handler){
  const button=[...main.querySelectorAll('button[onclick]')].find(el=>el.getAttribute('onclick')===handler)
  button?.focus({preventScroll:true})
 }
 window.scrollTo({left:scrollX,top:scrollY,behavior:'instant'})
}
// Only the simulator swaps heroes; the analysis tab shows the line-up as it was.
export function choose(i,k){
 const s=states[i]
 if(page!==0||!s?.player)return
 const p=s.pick
 s.gearPick=null
 if(p==null)s.pick=k
 else if(p===k)s.pick=null
 else{[s.h[k],s.h[p]]=[s.h[p],s.h[k]];s.pick=null;activeSimulation=null;resultStale=!!last}
 redrawLineup()
}
export function resetLineup(i){
 const s=states[i]
 if(!s?.player)return
 states[i]={...init(s.player),query:s.query};activeSimulation=null;resultStale=!!last;redrawLineup()
}
// Simulator: pick one weapon, then another of the same slot to swap them.
export function pickGear(i,k,m){
 const s=states[i]
 if(!s?.player)return
 const p=s.gearPick
 if(!p||(p.k===k&&p.m===m)){s.gearPick=p?null:{k,m};return redrawLineup()}
 const result=swapGear(s.h,p,{k,m})
 if(result!=='swapped')notice('只能交换同类型的武器')
 s.gearPick=null
 if(result==='swapped'){activeSimulation=null;resultStale=!!last}
 redrawLineup()
}
export function draw(){
 const versus=document.getElementById('versus')
 if(versus)versus.innerHTML=page===0?versusHtml():''
 const dock=document.getElementById('simDock')
 const actions=document.getElementById('simActions')
 if(dock)dock.toggleAttribute('data-simulator',page===0)
 if(actions){
  if(page!==0)actions.replaceChildren()
  else{
   // Keep the dock controls mounted while its results, library and stats redraw.
   if(!actions.firstElementChild){actions.innerHTML=`<div class="pair sim-command"><h1>对战模拟</h1><button type=button class=go id=simRun onclick="run()" translate=no disabled></button></div>
   <div class=sim-engine translate=no><label id=simEngineLabel for=simEngine></label><select id=simEngine aria-describedby=simEngineHint><option value=v4>V4</option><option value=v4.1>V4.1</option></select><small id=simEngineHint hidden></small></div>
   <div class=sim-pickers>${states.map((_,i)=>simPlayerPicker(i)).join('')}</div>
   <div id=simProgress class=sim-progress hidden><label for=simProgressBar translate=no></label><span id=simProgressCount translate=no></span><progress id=simProgressBar max=${SIMULATOR_BATTLE_COUNT} value=0></progress></div>`
    document.getElementById('simEngine').addEventListener('change',changeEngine)
   }
   drawEnginePicker()
   states.forEach((s,i)=>{
    const input=document.getElementById('playerSearch'+i)
    if(input.value!==s.query)input.value=s.query
    drawPlayerOptions(i)
   })
   paintSimulationProgress()
  }
 }
 if(page===1){
  main.innerHTML=squadHtml()
  const chart=main.querySelector('[data-growth-scroll]')
  const point=chart?.querySelector('[aria-current=true]')
  if(point)chart.scrollLeft=point.offsetLeft-chart.clientWidth/2
  refreshSquadPlayer()
  return
 }
 if(page===2){drawAnalysis();return}
 if(page===3){main.innerHTML=uploadHtml();return}
 if(page===4){
  const previous=main.querySelector('.progress-hero-details')
  const summaryFocused=previous?.querySelector('summary')===document.activeElement
  main.innerHTML=progressHtml()
  const details=main.querySelector('.progress-hero-details')
  if(previous?.open)details.open=true
  if(summaryFocused)details.querySelector('summary').focus({preventScroll:true})
  return
 }
 const buffs=buffBlock(states.flatMap(s=>s.player?[s.player]:[]),()=>'',language)
 const assumptionsOpen=main.querySelector('details.sim-assumptions')?.open??false
 const previousOmissions=main.querySelector('[data-sim-omissions]')
 const omissionsOpen=previousOmissions?.open??false
 const omissionsFocused=previousOmissions?.querySelector('summary')===document.activeElement
 const emptyLineup=i=>`<section class="sim-empty sim-empty-${i===0?'a':'b'}" aria-labelledby="simEmpty${i}">
 <div class=sim-empty-shape aria-hidden=true>${'<i></i>'.repeat(5)}</div>
 <div><h2 id="simEmpty${i}">${i===0?'进攻阵容待选':'防守阵容待选'}</h2><p>从上方选择玩家以查看阵容。</p></div></section>`
 main.innerHTML=`<div class=sim-intake><p>两边各选一名玩家：可从已保存的玩家里挑，也可以上传战报导入。</p><a class=sim-intake-action href="/report">导入战报</a></div>
 <div id=result>${last?`<p class="result-status" role="status"${resultStale?'':' hidden'}>阵容已修改。下方显示上次模拟结果，请重新模拟。</p>`+simulatorResultHtml(last,language,{omissionsOpen}):''}</div>
 <div class="grid sim-lineups">${states.map((s,i)=>s.player?playerCard({state:s,index:i,mode:'sim',lang:language}):emptyLineup(i)).join('')}</div>
 ${buffs?`<section class=card>${buffs}</section>`:''}
 <details class=sim-assumptions${assumptionsOpen?' open':''}><summary>试算假设与限制</summary><p>每个英雄按样本池里实测的间隔，释放它携带且被样本池见过该英雄释放的技能；一次命中造成 战报里的英雄攻击 × 该技能实测的伤害/攻击 比值，再按模型的浮动比例随机变化，并按该英雄战报里的暴击率与暴击伤害暴击。目标按技能选：能解释九成以上施法的规则直接重演，其余按实测的站位权重抽取，猩猩按实测比例分摊命中。战前生命直接取战报里的值；战报没有下发生命值的英雄按 0 处理。兵种克制：坦克受到导弹的伤害减少 20%，导弹受到飞机的伤害减少 20%，飞机受到坦克的伤害减少 20%，其余组合不减伤。增益效果按实测重演：一次施法把它带的增益发给实测落点的单位，命中按施法者与目标当时的增益状态相对该技能实测时的状态缩放；暴击类增益与控制未重演；护盾按实测重演：一次施法把护盾发给实测落点的己方单位，命中先扣护盾再扣生命；命中再乘上承伤刻度：按目标抗性包、双方战力比与目标装备拟合的倍率，把技能表预测值校到战报实际值（实测只解释刻度方差的 16%，新战报里约四成单位落在 0.8–1.25 倍之间）；猩猩带战报里的生命与士兵入场，只承伤、不施放技能；模型包含已支持的无人机技能伤害和增益，无人机不会被选为攻击目标；样本池里没有的技能不释放；只施放一次的技能按实测时刻施放一次。胜负按剩余兵力判：单位剩余士兵按剩余生命比例折算，一方士兵全灭即判负。超过模型的时长上限仍未分胜负计平局。仅用于比较假设，不是游戏公式。</p></details>
 <p>仅使用有权查看的战报。支持单场 5 对 5 PvP，未知英雄显示编号。</p>`
 drawEngineResult()
 if(omissionsFocused)main.querySelector('[data-sim-omissions] summary')?.focus({preventScroll:true})
}
export async function pickPlayer(i,key){
 if(page!==0||!states[i])return
 if(!key){
  manuallyChanged[i]=true
  writeSimulationSelection(i,null)
  return show(i,null)
 }
 const player=library.find(q=>simulatorManualPickKey(q)===key)??(simulatorManualPickKey(states[i].player)===key?states[i].player:null)
 if(!player)return drawPlayerOptions(i)
 manuallyChanged[i]=true
 writeSimulationSelection(i,simulatorSnapshotIdentity(player)?player:null)
 const pick={player}
 pendingPicks[i]=pick
 activeSimulation=null
 paintSimulationProgress()
 const filled=await fillFromReport(player,ensureReport)
 // A slower selection must not replace a newer one or survive a page change.
 if(pendingPicks[i]!==pick)return
 if(filled!==player)saveFilled(filled)
 show(i,filled)
}
export async function removePlayer(i){
 const p=states[i]?.player
 if(!p)return
 await firstLibraryPull
 if(!library.some(q=>q.key===p.key))return notice('该玩家不在玩家库里')
 const status=store({remove:p});draw()
 notice('已从玩家库删除 '+p.name+' · '+await status)
}
export function exportPlayers(){
 if(!library.length)return notice('玩家库是空的')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({v:1,players:library.map(({cloudSnapshot,...p})=>p)},null,2)],{type:'application/json'}));a.download='warlog-players.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)
}
export async function importPlayers(el){
 const f=el.files[0];if(!f)return
 try{await firstLibraryPull;const list=parsePlayers(await f.text(),{snapshots:playerSyncMode==='rows'});if(!list.length)throw Error('文件里没有可用的玩家数据');const status=store({add:list});draw();notice('已导入 '+list.length+' 名玩家 · '+await status)}catch(e){notice(e.message)}
 el.value=''
}
// Saves the .bin of the player shown on one side, when this browser still has it.
export async function downloadBin(i){
 const id=states[i]?.player?.reportId
 if(!id)return
 try{
  if(!binaries.has(id))await ensureReport(id)
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([binaries.get(id)],{type:'application/octet-stream'}));a.download=id+'.bin';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
 }catch(e){notice(e.message)}
}
// The model reads hero attributes and skills only, so saved players carry no battle outcome.
// Every click draws a new seed, so two runs of the same line-up differ a little. The fitter and
// the backtest keep the model's own seed: comparing two models needs the same random stream.
let activeSimulation=null
function paintSimulationProgress(){
 const job=activeSimulation?.isCurrent()?activeSimulation:null
 const button=document.getElementById('simRun')
 const progress=document.getElementById('simProgress')
 const bar=document.getElementById('simProgressBar')
 const text=simulationDockText(language,job?.count??bar?.value??0)
 if(button){
  button.disabled=!!job||!canRun()
  if(button.textContent!==text.run)button.textContent=text.run
 }
 if(!progress)return
 const label=progress.querySelector('label'), count=document.getElementById('simProgressCount')
 if(label.textContent!==text.progress)label.textContent=text.progress
 progress.hidden=!job
 if(count.textContent!==text.count)count.textContent=text.count
 if(job)bar.value=job.count
}
export async function run(){
 if(page!==0||!canRun()||activeSimulation?.isCurrent())return
 const selected=states.slice()
 const lineups=selected.map(s=>sliceLuciusAidLineup(s.player,s.h))
 const summaries=selected.map(({player},i)=>simulationSideSummary(player,lineups[i]))
 const requestedEngine=engineVersion
 const luciusAidHpSelections=requestedEngine==='v4.1'?selected.map(({player},i)=>captureLuciusAidHpSelection(player,lineups[i])):null
 const runModel={...model,seed:((Math.random()*4294967296)>>>0)||1}
 const job={count:0,isCurrent:()=>activeSimulation===job&&page===0&&engineVersion===requestedEngine&&selected.every((state,i)=>state===states[i]&&state.h.length===lineups[i].length&&state.h.every((h,k)=>h===lineups[i][k]))}
 activeSimulation=job
 paintSimulationProgress()
 let sides,sim
 try{
  const reports=await Promise.all(selected.map(({player:p})=>{
   const missing=p.heroes.some(h=>h.soldiers==null)||(p.drone>0&&!p.droneUnit)||(p.droneUnit&&p.droneUnit.attack==null)||(p.gorilla&&(p.gorilla.soldiers==null||p.gorilla.effects==null))
   const available=cache.has(p.reportId)||backup[p.reportId]||storedReports.some(r=>r.id===p.reportId)
   return missing&&available?ensureReport(p.reportId).catch(()=>null):null
  }))
  if(!job.isCurrent())return
  sides=selected.map(({player},i)=>restoreSimulationInputs(prepareLuciusAidPlayer(player,lineups[i]),reports[i]))
  // Reuse already-opened originals only; these Alpha rules do not initiate a read.
  const selectedOriginals=requestedEngine==='v4.1'?selected.map(({player},i)=>reports[i]??cache.get(player.reportId)??null):null
  const murphyBaseReports=selectedOriginals?.map((report,i)=>v41BrowserMurphyBaseReport(sides[i],report,binaries.get(sides[i].reportId)))
  const openedReports=selectedOriginals?.map((r,i)=>v41BrowserOpenedReport(selected[i].player,r,binaries.get(selected[i].player.reportId)))
  // Match the selected original itself, not a byte reparse performed by a hero rule.
  const basicStarOriginReports=selectedOriginals?.map((r,i)=>browserBasicStarOrigin(sides[i],r,binaries.get(sides[i].reportId)))
  const fixedEwAdmissionReports=selectedOriginals?.map((r,i)=>browserFixedEwAdmission(sides[i],r,binaries.get(sides[i].reportId),selected[i].player))
  const gorillaEntryReports=selectedOriginals?.map((r,i)=>browserGorillaEntryReport(sides[i],r,binaries.get(sides[i].reportId),selected[i].player))
  const dvaOverdriveReports=sides.some(p=>p?.heroes?.some(isDvaOverdriveCarry))?selectedOriginals?.map((view,i)=>dvaOverdriveReport(sides[i],view,binaries.get(sides[i].reportId),selected[i].player)):undefined
  const marshallStageReports=sides.some(p=>p?.heroes?.some(isMarshallStageCarry))?selectedOriginals?.map((view,i)=>
    marshallStageReport(sides[i],view,binaries.get(sides[i].reportId),selected[i].player)):undefined
  const luciusAidParentReports=requestedEngine==='v4.1'&&sides.some(p=>p?.heroes?.some(isLuciusAidParentCarry))?selectedOriginals?.map((view,i)=>
    luciusAidParentReport(sides[i],view,binaries.get(sides[i].reportId),selected[i].player,luciusAidHpSelections?.[i])):undefined
  const luciusBreakSpeedReports=requestedEngine==='v4.1'&&sides.some(p=>p?.heroes?.some(h=>h?.id===50021&&h.weapon===30&&isLuciusAidParentCarry(h)))?selectedOriginals?.map((view,i)=>
    luciusBreakSpeedReport(sides[i],view,binaries.get(sides[i].reportId),selected[i].player)):undefined
  const murphyTacticReports=requestedEngine==='v4.1'&&sides.some(p=>p?.heroes?.some(isMurphyTacticCarry))?selectedOriginals?.map((view,i)=>
    murphyTacticReport(sides[i],view,binaries.get(sides[i].reportId),selected[i].player)):undefined
  const carlieFollowupReports=requestedEngine==='v4.1'&&sides.some(p=>p?.heroes?.some(hasCarlieFollowup))?selectedOriginals?.map((view,i)=>
    carlieFollowupReport(sides[i],view,binaries.get(sides[i].reportId),selected[i].player)):undefined
  const swiftVetoReports=sides.some(p=>p?.heroes?.some(isSwiftStageVetoCarry))?selectedOriginals?.map((view,i)=>
    swiftVetoReport(sides[i],view,binaries.get(sides[i].reportId),selected[i].player)):undefined
  const swiftPursuitReports=sides.some(p=>p?.heroes?.some(isSwiftPursuitCarry))?selectedOriginals?.map((view,i)=>
    swiftPursuitReport(sides[i],view,binaries.get(sides[i].reportId),selected[i].player)):undefined
  const marshallLowReports=sides.some(p=>p?.heroes?.some(isMarshallLowCarry))?selectedOriginals?.map((report,i)=>
    marshallLowSourceInput(sides[i],report,binaries.get(sides[i].reportId),selected[i].player)):undefined
  const williamsLowReports=openedReports?.map((report,i)=>
    v41BrowserWilliamsLowReport(sides[i],report,binaries.get(sides[i].reportId)))
  const adamBaseReports=openedReports?.map((report,i)=>
    v41BrowserAdamBaseReport(sides[i],report,binaries.get(sides[i].reportId)))
  const murphyAmountReports=openedReports?.map((report,i)=>
    v41BrowserMurphyAmountReport(sides[i],report,binaries.get(sides[i].reportId)))
  const mcgregorEw30OpenedReports=openedReports?.map((report,i)=>
    v41BrowserMcgregorEw30Report(sides[i],report,binaries.get(sides[i].reportId)))
  const sarahAmountReports=openedReports?.map((report,i)=>
    v41BrowserSarahAmountReport(sides[i],report,binaries.get(sides[i].reportId)))
  const williamsTopReports=openedReports?.map((report,i)=>
    v41BrowserWilliamsTopReport(sides[i],report,binaries.get(sides[i].reportId)))
  const marshallBaseReports=openedReports?.map((report,i)=>
    v41BrowserMarshallBaseReport(sides[i],report,binaries.get(sides[i].reportId)))
  const scarlettArmorReports=openedReports?.map((report,i)=>
    v41BrowserScarlettArmorReport(sides[i],report,binaries.get(sides[i].reportId)))
  const scarlettTopReports=openedReports?.map((report,i)=>
    v41BrowserScarlettTopReport(sides[i],report,binaries.get(sides[i].reportId)))
  const luciusBasePrimaryReports=openedReports?.map((report,i)=>
    v41BrowserLuciusBasePrimaryReport(sides[i],report,binaries.get(sides[i].reportId)))
  sim=await simulate4AsyncWithEngine(sides[0],sides[1],runModel,SIMULATOR_BATTLE_COUNT,{taken:true,support:true,droneInputNote:true,...(requestedEngine==='v4.1'?{engineVersion:requestedEngine,allowSavedOpeningAssumption:true,openedReports,fixedEwAdmissionReports,basicStarOriginReports,basicStarOriginViews:selectedOriginals,luciusAidParentReports,luciusBreakSpeedReports,murphyTacticReports,murphyBaseReports,carlieFollowupReports,swiftPursuitReports,swiftVetoReports,marshallStageReports,dvaOverdriveReports,gorillaEntryReports,marshallLowReports,williamsLowReports,adamBaseReports,marshallOpenedReports:openedReports,murphyAmountReports,mcgregorEw30OpenedReports,luciusBasePrimaryReports,scarlettArmorReports,scarlettTopReports,marshallBaseReports,williamsTopReports,sarahAmountReports}:{})},{
   isCurrent:job.isCurrent,onProgress:count=>{job.count=count;paintSimulationProgress()}
  })
  if(!sim||!job.isCurrent())return
 }catch(e){
  if(job.isCurrent())notice(e.message)
  return
 }finally{
  if(activeSimulation===job){activeSimulation=null;paintSimulationProgress()}
 }
 // Keep the result's original lineup and skill IDs, not previously localized markup.
 last={wins:sim.wins,seconds:sim.seconds,modelId:runModel.id,seed:runModel.seed,
  troopInputDifferences:troopInputDifferences(sides,sim,SIMULATOR_BATTLE_COUNT),
  schedule:simulationScheduleStatus(sides,sim.engineExperiment),statsHtml:simStats(sides,sim,summaries),
  engineEffective:sim.engineExperiment?.effective??'v4',engineApplied:sim.engineExperiment?.applied??[],
  adamExcluded:sim.engineRules?.adamExcludedRecipients??0,sarahExcluded:sim.engineRules?.sarahExcludedRecipients??0,
  scarlettExcluded:sim.engineRules?.scarlettExcludedRecipients??0,williamsExcluded:sim.engineRules?.williamsExcludedRecipients??0,
  marshallRedirects:sim.engineRules?.marshallRapidStartRedirects??0}
 resultStale=false
 draw();window.scrollTo(0,0)
}
// Saved players come from the host. They were read once on load only, so the page also refreshes
// them every hour and on demand from the Upload tab.
let refreshing=null
async function refreshLibrary(){
 if(refreshing)return refreshing
 const run=(async()=>{
  await libraryReady
  await uploadChain
  if(libraryOff)return false
  const revision=libraryRevision
  const before=JSON.stringify(squadSnapshots)
  const res=await fetch('/players',{signal:AbortSignal.timeout(10000)})
  if(res.status===404){libraryOff=true;return false}
  if(!res.ok)throw Error((await res.json().catch(()=>({}))).error||('HTTP '+res.status))
  const data=await res.json()
  if(!Array.isArray(data.players))throw Error('Invalid player library response')
  const list=data.players.filter(isPlayer).map(withPlayerKey)
  cloudReadSucceeded=true
  playerSyncMode=data.mode==='rows'?'rows':'snapshot'
  if(revision!==libraryRevision)return false
  // The server owns previously synced snapshots. Keep browser-only squads, but
  // do not bring back a row another device has removed.
  const merged=playerSyncMode==='rows'
   ?mergeSquadSnapshots(squadSnapshots.filter(p=>!p.cloudSnapshot),list.map(p=>({...p,cloudSnapshot:true})))
   :mergeSquadSnapshots(squadSnapshots,list)
  if(JSON.stringify(merged)===before)return false
  if(!await saveLibrary(merged))notice('本地玩家库保存失败')
  return true
 })()
 refreshing=run
 try{return await run}finally{refreshing=null}
}
export async function reloadHeroes(){
 try{
  const changed=await refreshLibrary()
  draw()
  notice((changed?'已刷新玩家库，共 ':'玩家库已是最新，共 ')+library.length+' 名玩家')
 }catch(e){notice('刷新失败 '+e.message)}
}
// Pull the shared player library without echoing the snapshot back to Postgres.
async function pullServer(){try{if(await refreshLibrary())draw()}catch(e){notice('云端读取失败 '+e.message)}}
// The six embedded reports seed the library once, so the dropdown is useful on first run.
async function seed(){
 if(isSeeded())return
 const list=[]
 for(const id of Object.keys(backup)){try{await getBin(id);const r=cache.get(id);if(r)for(const k of [0,1])if(importable(r,k))list.push(toPlayer(r,k))}catch{}}
 const seeded=mergeSquadSnapshots(list,squadSnapshots)
 if(await saveLibrary(seeded))markSeeded()
 draw()
 draw()
}
// Dictionary-backed labels are rendered per language, so redraw when the language changes.
document.querySelector('#language').addEventListener('change',draw)
draw()
// Switching pages never reloads: app.js is 1.8 MB and the host sends it with no-store.
navLinks.forEach((a,k)=>a.addEventListener('click',e=>{
 if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
 e.preventDefault()
 history.pushState({page:k},'',a.href)
 activeSimulation=null;pendingPicks.fill(null);page=k;markNav();last=null;if(k===2)openAnalysis();else draw()
}))
// The first history entry carries no state, so fall back to the URL it landed on.
addEventListener('popstate',e=>{activeSimulation=null;pendingPicks.fill(null);page=e.state?e.state.page:pageOf(location.pathname);markNav();last=null;if(page===2)openAnalysis();else draw()})
const params=new URLSearchParams(page===0?location.search:"")
const remembered=readSimulationSelections()
const initialStates=states.slice()
const firstLibraryPull=libraryReady.then(pullServer)
const ready=page===2?loadDefaultAnalysis():Promise.resolve()
const seededLibrary=Promise.allSettled([ready,reportsReady,firstLibraryPull]).then(seed)
const stillUnselected=i=>!manuallyChanged[i]&&!pendingPicks[i]&&states[i]===initialStates[i]
const restorePlayer=(i,p)=>{
 if(!p||!stillUnselected(i))return false
 states[i]={...init(p),query:states[i].query}
 draw()
 return true
}
async function initializeSimulatorPlayer(key,i){
 const id=params.get(key)
 // A valid shared report wins on this side without changing the remembered choice.
 if(id&&Object.hasOwn(backup,id)){
  try{
   await getBin(id)
   const r=cache.get(id)
   if(r){
    restorePlayer(i,toPlayer(r,params.get(key+'Side')==='attack'?0:1))
    return
   }
  }catch{notice('无法加载预设，请手动上传战报')}
 }
 if(!remembered[i])return
 await libraryReady
 const local=resolveSimulationSelection(remembered[i],squadSnapshots)
 // A synchronized row may have been deleted remotely. Confirm it against
 // the refreshed library; a failed refresh leaves the exact cache available.
 if(!stillUnselected(i)||(local?.cloudSnapshot!==true&&restorePlayer(i,local)))return
 await firstLibraryPull
 if(!stillUnselected(i)||restorePlayer(i,resolveSimulationSelection(remembered[i],squadSnapshots))||local?.cloudSnapshot===true)return
 await seededLibrary
 restorePlayer(i,resolveSimulationSelection(remembered[i],squadSnapshots))
}
Promise.allSettled(['left','right'].map(initializeSimulatorPlayer))
Promise.all([ready,reportsReady,libraryReady]).finally(draw)
// A fitted model is data, not code: the page asks for it, so a new model needs no redeploy. Only
// a v4 model is taken; the pool still holds the v3 fits.
fetch('/model').then(r=>r.ok?r.json():null).then(d=>{
 if(isV4(d?.model)){model=d.model;modelMetrics=d.metrics??null}
}).catch(()=>{}).finally(()=>{
 modelPending=false
 if(page===4)draw()
})
// Players synced from another browser show up without a reload.
setInterval(()=>{refreshLibrary().then(changed=>{if(changed)draw()}).catch(()=>{})},3600000)
