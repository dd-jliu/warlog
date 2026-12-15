import { esc, fmt } from './format.js'
import { prefix } from './prefix.js'
import { read, slot } from './read.js'
import { scan } from './ocr.js'
import { face, iconImage, gor, drone, droneIcon, skills, gearTiles, skillTiles, componentTiles, pipStyle } from './art.js'
import { icons } from './dict/icons.js'
import { buffPanel } from './buffs.js'
import { analysisPage, comparePanel, detailCompare } from './analysis.js'
import { language } from './lang.js'
import { backup } from './backup.js'
import { demo520 } from './sample520.js'
import { gearSlot, swapGear } from './gear.js'
import { chipName, chipIcon, scienceName, scienceIcon } from './lookup.js'
import { components } from './dict/components.js'
import { droneSkinFor } from './dict/drone.js'
import { toPlayer, fillSquadFromReport, restoreSimulationInputs, loadPlayers, savePlayers, mergePlayers, parsePlayers, playerLabel, playerParts, armyLabel, armyMajority, isPlayer, isFullSquad, isSeeded, markSeeded } from './players.js'
import { loadReports, loadReportBin, saveReport, dropReport, fromBase64, toBase64, isReportId } from './reports.js'
import { simulate4, builtinModel4, isV4, loadoutOf, droppedOf } from './sim4.js'
import { skillName } from './dict/skillnames.js'
import { simStats } from './stats.js'
import { battleTimeMs, compareSquadPower, mergeSquadSnapshots, orderSquadTimeline, squadIdentity, squadTimeline } from './squad-history.js'
import { battleDate, bindGrowthTips, growthMarkers, squadProgressHtml } from './squad-progress.js'
// The player library lives on the host: the page reads /players on load and writes it back after
// every change. No credential is involved, so a saved player is shared without any setup.
const compName=c=>{const i=components[c.id]||{};return language==='zh'?i.zh:language==='de'?i.de:i.name||'#'+c.id}
// The skin the drone wears: the one the report names, or the one its level unlocks.
const droneSkinName=p=>{const s=droneSkinFor(p.droneSkin,p.drone);return s?(language==='zh'?s.zh:s.name):''}
// A skill name from the game carries colour tags; the page keeps the text and the colour. An id
// the name table does not know is shown as the id. The names are written when a trial is
// rendered, so a language change rewrites them in place.
const skillHtml=id=>{const n=skillName(id,language);return esc(n.startsWith('#')?String(id):n).replace(/&lt;color=(#[0-9a-fA-F]{6})&gt;/g,'<span style="color:$1">').replace(/&lt;\/color&gt;/g,'</span>')}
document.querySelector('#language')?.addEventListener('change',()=>{document.querySelectorAll('[data-skill]').forEach(el=>{el.innerHTML=skillHtml(Number(el.dataset.skill))})})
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
// One panel shows one player; h is the working copy that positions and gear swaps edit.
export function init(p){return {player:p,h:structuredClone(p.heroes),pick:null,gearPick:null,query:''}}
let states=[init(toPlayer(demo520,1)),init(toPlayer(demo520,0))],out=''
// Preserve the result card while editing the lineup. Only current results belong in the header.
let last=null,resultStale=false
function versusHtml(){
 const [a,b]=states.map(s=>s.player)
 const mid=out&&last&&!resultStale
  ?`<div class=vmid><div class=vshare><i class=a style="width:${last.wins[0]/10}%"></i><i class=b style="width:${last.wins[1]/10}%"></i></div><div class=vnum>A ${last.wins[0]/10}% · ${last.wins[1]/10}% B</div></div>`
  :(out&&resultStale
   ?'<div class=vmid><div class=vshare style="visibility:hidden"></div><div class=vnum>上次结果</div></div>'
   :'<div class=vmid><span class=vs>VS</span></div>')
 return `<div class=vwrap><div class="vside a"><small>A</small><span translate=no>${esc(a.name)}</span></div>${mid}<div class="vside b"><span translate=no>${esc(b.name)}</span><small>B</small></div></div>`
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
 squadSnapshots=list
 library=mergePlayers([],list)
 libraryRevision++
 return savePlayers(list)
}

async function store(change){
 if(change.add){
  const known=new Map(squadSnapshots.map(p=>[p.reportId+':'+p.side,p]))
  const importedAt=new Date().toISOString()
  change.add=change.add.map(p=>{
   const prior=known.get(p.reportId+':'+p.side)
   const next=change.bytes&&prior?fillSquadFromReport(prior,p):p
   return {...next,importedAt:next.importedAt??prior?.importedAt??importedAt}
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
function show(i,p){states[i]=init(p);out='';draw()}
const stat=(k,v)=>'<div><small>'+k+'</small><b>'+v+'</b></div>'
const cdnUrl=id=>'https://lastwar-fight-report-s3.akamaized.net/report/'+prefix(id)+'/'+id+'.bin'
// A report holds two players; a side that is a monster has no player to import, and a side that
// entered the fight below its full squad is not a line-up worth importing.
const importable=(r,k)=>!r.sides[k].monster&&!r.sides[k].npc&&isFullSquad(r.sides[k])
// A search matches the name, the server, the line-up initials, the power and the troop type:
// typing missile finds a 4M+1A line-up as well, because missile is what it is mostly made of.
const playerMatches=(p,q)=>{
 const k=playerParts(p)
 return [p.name,p.server,k.heroes,k.power,armyLabel(p),...armyMajority(p)].join(' ').toLowerCase().includes(q)
}
// Keep the selected player visible while filtering a dropdown in place.
const savedPlayerKey=p=>p.key
function playerOptions(rows,keyOf,selected,query){
 const q=query.trim().toLowerCase()
 return '<option value="">选择已保存的玩家</option>'+rows
  .filter(p=>!q||keyOf(p)===selected||playerMatches(p,q))
  .map(p=>{
   const key=keyOf(p),troops=armyLabel(p)
   return '<option value="'+esc(key)+'"'+(key===selected?' selected':'')+'>'+esc(playerLabel(p)+(troops?' · '+troops:''))+'</option>'
  }).join('')
}
// Filtering in place: a full redraw would drop the caret out of the search box.
export function searchPlayer(i,v){
 const s=states[i]
 if(!s)return
 s.query=v
 const sel=document.getElementById('playerSelect'+i)
 if(sel)sel.innerHTML=playerOptions(library,savedPlayerKey,s.player.key,s.query||'')
}
// view renders a read-only panel for the analysis tab; otherwise the panel is a simulator side.
// solo adds what the squad tab shows for one player: hero data, research progress and buffs.
export function panel(s,i,view=false,solo=false,mark=()=>'',baseline=null){
 const p=s.player,h=s.h,pick=s.pick
 const companion=p.gorilla?'<div class="tile companion">'+face(p.gorilla.id,0)+'<b>Gorilla</b><small translate="no">'+esc(p.gorilla.name||'Overlord')+'</small></div>':''
 const tile=k=>'<button class="tile '+(pick===k?'chosen':'')+'" onclick="choose('+i+','+k+')">'+(face(h[k].id,h[k].weapon)||'<span class=badge>?</span>')+'<b>'+esc(h[k].name)+'</b><small>'+(k<2?'前':'后')+(k+1)+' · Lv.'+h[k].level+'</small></button>'
 const gearAttrs=k=>view?null:(g,m)=>({onclick:'pickGear('+i+','+k+','+m+')',chosen:!!s.gearPick&&s.gearPick.k===k&&s.gearPick.m===m})
 const options=playerOptions(library,savedPlayerKey,s.player.key,s.query||'')
 const date=solo?battleDate(battleTimeMs(p.battleTime)):''
 const gearGrowth=u=>solo?g=>{
  const key='gear.'+u.id+'.'+gearSlot(g)
  const level=g.equipLv!=null?'<small>Lv.'+esc(g.equipLv)+'</small>':''
  return level+mark(key+'.item',key+'.level',key+'.stars',key+'.tier')
 }:null
 const skillGrowth=u=>solo?v=>mark('skill.'+u.id+'.'+v.skillId):null
 const componentGrowth=solo?c=>{
  const key='component.'+(c.slot??Math.floor(c.id/100)%10)
  return mark(key+'.level',key+'.progress')
 }:null
 // One row of chips, icon and stars only, and one row of components, under the drone block.
 const chipRow=(p.chips||[]).length?skills(p.chips,t=>icons[chipIcon(t.cfgId)]||'',t=>(t.star||0)+' ★'+mark('chip.'+t.cfgId+'.star')+mark('chip.'+t.cfgId+'.level'),t=>chipName(t.cfgId)+' · Lv.'+t.lv):'<p>无芯片记录</p>'
 const componentRow=(p.components||[]).length?componentTiles(p.components,compName,componentGrowth):''
 return `<section class="card ${i?'b':''}"><div class=pair><span class=eyebrow>${solo?'阵容':view?(i?'防守方':'进攻方'):i?'B / 模拟防守方':'A / 模拟进攻方'}</span><span class=id>${date?esc(date)+' · ':''}战报尾号 · ${p.reportId.slice(-6)}</span></div>
 
 ${view?'':'<div class=tools><input aria-label="搜索玩家" placeholder="名字 / 服务器 / 兵种" value="'+esc(s.query||'')+'" oninput="searchPlayer('+i+',this.value)"><select id="playerSelect'+i+'" aria-label="已保存的玩家" style="flex:1" onchange="pickPlayer('+i+',this.value)">'+options+'</select><button type=button onclick="removePlayer('+i+')">删除</button></div>'}
 <div class=links><a href="${cdnUrl(p.reportId)}" target="_blank" rel="noreferrer">↗ CDN 下载直链 · ${p.reportId}</a></div>
 <div class="pair controls"><h2><span translate=no>${esc(p.name)}</span> <small>#${esc(p.server)}</small>${armyLabel(p)?' <small>'+esc(armyLabel(p))+'</small>':''}</h2><b>${fmt(p.power)}${mark('power')} <small>原战力</small></b></div>
 ${baseline?'<p class=growth-reference>基准战力 · '+fmt(baseline.power)+' <small> · 战报 '+esc(baseline.reportId)+'</small></p>':''}
 <div class=pitch><div class=row>${companion+tile(0)+tile(1)}</div><div class=row>${tile(2)+tile(3)+tile(4)}</div></div>
 <div class=pair><small>${view?'':pick==null?'选中英雄，再点另一人交换站位':'已选 '+esc(h[pick].name)+' · 再点取消'+(view?'':' · 点击两个同类型武器可互换')}</small>${view?'':'<button style="padding:4px 9px" onclick="resetLineup('+i+')">还原阵容</button>'}</div>
 <div class=stats>${stat('兵力',fmt(p.soldiers)+mark('soldiers'))+stat('科技战力',fmt(p.tech)+mark('tech'))+stat(droneIcon(p.drone,p.droneSkin)+'无人机等级',fmt(p.drone)+mark('drone'))+stat('芯片总等级',fmt(p.chip)+mark('chip'))}</div>
 ${solo?heroTable(p,mark):''}
 <div class=heroes>${h.map((u,k)=>`<div class=hero><div class=hline><b>${k+1} · ${esc(u.name)}</b><small>专武 Lv.${u.weapon||0} · HP ${fmt(u.hp)}</small></div>
 <div class=tiles>${gearTiles(u.gear,gearAttrs(k),gearGrowth(u))}${skillTiles(u.skills,u.weapon,skillGrowth(u))}</div></div>`).join('')}</div>
 <details ${view?'open':''}><summary>无人机与辅助单位</summary>${drone(p,solo?mark:null,droneSkinName(p))}${chipRow}${componentRow}${gor(p,solo?mark:null)}</details>
 ${view&&!solo?'':'<details><summary>科技进度与加成</summary>'+(p.science||[]).map(t=>'<div class=line><span>'+iconImage(scienceIcon(t.scienceTabId), 'tech')+esc(scienceName(t.scienceTabId))+'</span><b>'+(t.progress||0)+'%'+mark('research.'+t.scienceTabId)+'</b></div>').join('')+'</details>'}
 ${solo?buffBlock([p],mark):''}
 <div class=stats>${stat('装饰战力',fmt(p.decor)+mark('decor'))+stat('阵型装备',fmt(p.form)+mark('form'))}</div>
 <small>已载入 ${p.reportId}</small> ${view?'':'<button onclick="saveSide('+i+')" style="padding:4px 8px">导出 JSON</button>'}</section>`
}
// The numbers behind the tiles of one player; nothing here is a battle outcome.
function heroTable(p,mark){
 const head='<div class=h>英雄</div><div class=h>等级</div><div class=h>星级</div><div class=h>HP</div><div class=h>专武等级</div><div class=h>专武战力</div>'
 const rows=p.heroes.map((u,k)=>{
  const key='hero.'+u.id+'.'
  return '<div translate=no>'+(k+1)+' · '+esc(u.name)+'</div><div>Lv.'+(u.level||0)+mark(key+'level')+
   '</div><div>'+(u.star||0)+' ★'+mark(key+'star')+'</div><div>'+fmt(u.hp)+mark(key+'hp')+
   '</div><div>Lv.'+(u.weapon||0)+mark(key+'weapon')+'</div><div>'+fmt(u.wp)+mark(key+'wp')+'</div>'
 }).join('')
 return '<h4 class=ah>英雄数据</h4><div class="atable c6">'+head+rows+'</div>'
}
// Squad tab: one saved player, read-only, with the data behind the line-up.
let squadKey='',squadQuery='',squadProgressOpen=false,squadDetailKey=null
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
function squadRows(){
 const groups=new Map()
 for(const snapshot of squadSnapshots){
  const key=squadIdentity(snapshot)
  const prior=groups.get(key)
  if(!prior||compareSquadPower(snapshot,prior)>0)groups.set(key,snapshot)
 }
 return [...groups.values()]
}
export function searchSquad(query){
 squadQuery=query
 const select=document.getElementById('squadPlayerSelect')
 if(select)select.innerHTML=playerOptions(squadRows(),squadIdentity,select.value,query)
}
function squadProfile(entry){
 return panel(init(entry.player),0,true,true,growthMarkers(entry.changes),squadBaseline)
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
 return title+picker+squadProgressHtml(squadChartEntries,current,squadProgressOpen)
  +'<div id="squad-profile">'+squadProfile(current)+'</div><div id="growth-tip" role="tooltip" hidden></div>'
}
function effects(){return ''}
// The report lists the buffs of the player being viewed; the simulator compares the two selected players.
function buffBlock(sides,mark){
 const html=buffPanel({sides},language,mark)
 if(!html)return ''
 return '<details open><summary>'+(sides.length>1?'双方加成对比':'加成明细')+'</summary>'+html+'</details>'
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
 analysisId=r.id;analysisSide=u.side==='both'||u.side==null?0:u.side;compareId=''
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
let analysisId='',analysisSide=0,compareId=''
const labelOf=(id,entry)=>{const r=cache.get(id),names=r?[r.sides[0].name,r.sides[1].name]:(entry&&entry.names)||[];return names.length?id.slice(-6)+' · '+names[0]+' vs '+names[1]:id.slice(-6)}
const option=(id,entry,sel)=>'<option value="'+esc(id)+'"'+(id===sel?' selected':'')+'>'+esc(labelOf(id,entry))+'</option>'
function reportOptions(skip,sel){
 const stored=storedReports
 const mine=stored.filter(e=>e.id!==skip).map(e=>option(e.id,e,sel)).join('')
 const samples=Object.keys(backup).filter(id=>id!==skip&&!stored.some(e=>e.id===id)).map(id=>option(id,null,sel)).join('')
 return (mine?'<option disabled>已上传战报</option>'+mine:'')+(samples?'<option disabled>内置样本</option>'+samples:'')
}
export function pickAnalysis(v){
 analysisId=v;compareId=''
 const entry=storedReports.find(e=>e.id===v)
 analysisSide=entry&&entry.side!=null?entry.side:0
 if(v)ensureReport(v).then(draw).catch(e=>{analysisId='';notice(e.message);draw()})
 draw()
}
export function pickSide(v){analysisSide=+v;draw()}
export function pickCompare(v){
 compareId=v
 if(v)ensureReport(v).then(draw).catch(()=>{compareId='';draw()})
 draw()
}
export async function dropAnalysis(){
 const id=analysisId
 if(!id)return
 if(!await dropReport(id))return notice('本地战报删除失败')
 storedReports=await loadReports()
 cache.delete(id);binaries.delete(id)
 if(analysisId===id){analysisId='';compareId=''}
 draw()
 notice('已删除这份战报')
}
// Entering the analysis tab with nothing selected shows the newest uploaded report.
function openAnalysis(){if(analysisId)return draw();loadDefaultAnalysis().then(draw).catch(()=>draw())}
async function loadDefaultAnalysis(){
 await reportsReady
 if(analysisId)return
 const first=storedReports[0]
 analysisId=first?first.id:demo520.id
 analysisSide=first&&first.side!=null?first.side:0
 try{await ensureReport(analysisId)}catch{analysisId=''}
}
function analysisHtml(){
 const stored=storedReports,full=analysisId&&cache.get(analysisId)
 const r=full&&full.actions?full:null
 const second=compareId&&compareId!==analysisId&&cache.get(compareId)?.actions?cache.get(compareId):null
 const title='<div class="pair title"><div><h1>战报分析</h1><p>选一份已上传的战报：分析在最上面，下面是输出与承伤面板，其余表格收在「详细数据」里。</p></div></div>'
 const picker='<section class="card"><div class=tools>'
  +'<select aria-label="选择战报" style="flex:1" onchange="pickAnalysis(this.value)"><option value="">选择战报</option>'+reportOptions('',analysisId)+'</select>'
  +(stored.some(e=>e.id===analysisId)?'<button type=button onclick="dropAnalysis()">删除这份战报</button>':'')
  +'</div>'
  +(r?'<div class=tools><select aria-label="建议对象" onchange="pickSide(this.value)"><option value="0"'+(analysisSide===0?' selected':'')+'>建议给进攻方</option><option value="1"'+(analysisSide===1?' selected':'')+'>建议给防守方</option></select>'
   +'<select aria-label="选择另一份战报对比" style="flex:1" onchange="pickCompare(this.value)"><option value="">选择另一份战报对比</option>'+reportOptions(analysisId,compareId)+'</select></div>':'')
  +'</section>'
 if(!r)return title+picker+'<section class="card"><p>还没有选战报。上传一份，或从下拉里选一份内置样本。</p></section>'
 const players=[0,1].map(k=>init(toPlayer(r,k)))
 return title+picker
  +'<section class="card">'+analysisPage(r,analysisSide,language)+(second?comparePanel(r,second):'')+'</section>'
  +'<div class=grid>'+players.map((s,i)=>panel(s,i,true)).join('')+'</div>'
  +'<section class="card">'+detailCompare(r,language)+'</section>'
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
 return '<div class="pair title"><div><h1>模拟器进展</h1><p>V4 根据真实战报估算阵容、技能和装备变化对战斗的影响。</p></div></div><div class=report>'
  +sec('当前模型与留出集评估',modelProgress())
  +sec('现在会什么',[
   '英雄按样本中的施法间隔和目标规则释放技能。模拟包含兵种克制、增益和护盾。',
   '伤害校正按目标抗性、双方战力比和目标装备调整伤害。',
   '可以互换英雄站位或同类型装备。修改后请重新模拟，上次结果会保留并标记为旧结果。',
   '换装会影响装备评分。模拟中的基础攻击和生命仍来自战报。'])
  +sec('部分实现与待完善',[
   '无人机只应用已建模的增益。猩猩可以承伤并带兵入场。两者的输出伤害尚未实现。',
   '有兵力数据时按剩余生命比例估算剩余兵力。缺少兵力数据时，按可被攻击的单位是否还存活判定落败。',
   '基础暴击按战报属性计算。暴击类增益和控制效果尚未实现。',
   '需要更多战力差距大的对局来校准伤害和胜负预测。极端战力差的对局仍可能判反。'])
  +sec('它不保证什么',[
   '结果是当前模型下模拟场次的胜场占比，实战结果可能不同。'])
  +'</div>'
}
function uploadHtml(){
 return '<div class="pair title"><div><h1>战报上传</h1><p>输入战报 ID 或识别截图，点上传：服务器会自动获取并解析战报；自动获取不可用时，再手动下载文件上传。</p></div></div>'
  +'<section class="card"><form class=tools onsubmit="event.preventDefault();openUpload(-1)"><input aria-label="战报 ID" placeholder="输入 19 位战报 ID" inputmode=numeric id=uploadId onfocus="this.select()"><button class=go>上传</button></form>'
  +'<div class=tools><button type=button onclick="reloadHeroes()">重新载入已保存的英雄</button><small>重新读取玩家库，每小时也会自动刷新一次。</small></div></section>'
}
export function saveSide(i){const p=states[i].player,a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({v:1,players:[p]},null,2)],{type:'application/json'}));a.download=p.reportId+'-'+p.side+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)}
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
 if(page!==0)return
 let s=states[i],p=s.pick
 s.gearPick=null
 if(p==null)s.pick=k
 else if(p===k)s.pick=null
 else{[s.h[k],s.h[p]]=[s.h[p],s.h[k]];s.pick=null;resultStale=!!out}
 redrawLineup()
}
export function resetLineup(i){states[i]=init(states[i].player);resultStale=!!out;redrawLineup()}
// Simulator: pick one weapon, then another of the same slot to swap them.
export function pickGear(i,k,m){
 const s=states[i],p=s.gearPick
 if(!p||(p.k===k&&p.m===m)){s.gearPick=p?null:{k,m};return redrawLineup()}
 const result=swapGear(s.h,p,{k,m})
 if(result!=='swapped')notice('只能交换同类型的武器')
 s.gearPick=null
 if(result==='swapped')resultStale=!!out
 redrawLineup()
}
export function draw(){
 const versus=document.getElementById('versus')
 if(versus)versus.innerHTML=page===0?versusHtml():''
 if(page===1){
  main.innerHTML=squadHtml()
  const chart=main.querySelector('[data-growth-scroll]')
  const point=chart?.querySelector('[aria-current=true]')
  if(point)chart.scrollLeft=point.offsetLeft-chart.clientWidth/2
  return
 }
 if(page===2){main.innerHTML=analysisHtml();return}
 if(page===3){main.innerHTML=uploadHtml();return}
 if(page===4){main.innerHTML=progressHtml();return}
 main.innerHTML=`<div class="pair title"><div><h1>对战模拟</h1><p>两边各选一名玩家：可从已保存的玩家里挑，也可以上传战报导入。</p></div><button class=go onclick="run()">▶ 模拟 1,000 场</button></div>
 <div id=result>${out?`<p class="result-status" role="status"${resultStale?'':' style="visibility:hidden"'}>阵容已修改。下方显示上次模拟结果，请重新模拟。</p>`+out:''}</div><div class=grid>${states.map((s,i)=>panel(s,i)).join('')}</div>
 <section class="card">${buffBlock(states.map(s=>s.player))}</section>
 <details open><summary>试算假设与限制</summary><p>每个英雄按样本池里实测的间隔，释放它携带且被样本池见过该英雄释放的技能；一次命中造成 战报里的英雄攻击 × 该技能实测的伤害/攻击 比值，再按模型的浮动比例随机变化，并按该英雄战报里的暴击率与暴击伤害暴击。目标按技能选：能解释九成以上施法的规则直接重演，其余按实测的站位权重抽取，猩猩按实测比例分摊命中。战前生命直接取战报里的值；战报没有下发生命值的英雄按 0 处理。兵种克制：坦克受到导弹的伤害减少 20%，导弹受到飞机的伤害减少 20%，飞机受到坦克的伤害减少 20%，其余组合不减伤。增益效果按实测重演：一次施法把它带的增益发给实测落点的单位，命中按施法者与目标当时的增益状态相对该技能实测时的状态缩放；暴击类增益与控制未重演；护盾按实测重演：一次施法把护盾发给实测落点的己方单位，命中先扣护盾再扣生命；命中再乘上承伤刻度：按目标抗性包、双方战力比与目标装备拟合的倍率，把技能表预测值校到战报实际值（实测只解释刻度方差的 16%，新战报里约四成单位落在 0.8–1.25 倍之间）；猩猩带战报里的生命与士兵入场，只承伤、不施放技能；无人机只重演它发出的增益，不重演它的伤害；样本池里没有的技能不释放；只施放一次的技能按实测时刻施放一次。胜负按剩余兵力判：单位剩余士兵按剩余生命比例折算，一方士兵全灭即判负。超过模型的时长上限仍未分胜负计平局。仅用于比较假设，不是游戏公式。</p></details>
 <p>默认展示两份样本。仅使用有权查看的战报。支持单场 5 对 5 PvP，未知英雄显示编号。</p>`
}
export function pickPlayer(i,key){
 const p=library.find(q=>q.key===key)
 if(!p)return
 // The search text survives the pick, so a second player can be chosen from the same list.
 const query=states[i].query
 states[i]=init(p);states[i].query=query;out='';draw()
 // Clearing the result above the panels can leave the replaced picker off screen.
 const picker=document.getElementById('playerSelect'+i)
 if(!picker)return
 picker.focus({preventScroll:true})
 const rect=picker.getBoundingClientRect()
 const stickyBottom=document.getElementById('versus')?.getBoundingClientRect().bottom??0
 if(rect.top<Math.max(0,stickyBottom)||rect.bottom>window.innerHeight){
  picker.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})
 }
}
export async function removePlayer(i){
 const p=states[i].player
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
 const id=states[i].player.reportId
 try{
  if(!binaries.has(id))await ensureReport(id)
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([binaries.get(id)],{type:'application/octet-stream'}));a.download=id+'.bin';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
 }catch(e){notice(e.message)}
}
// The model reads hero attributes and skills only, so saved players carry no battle outcome.
// Every click draws a new seed, so two runs of the same line-up differ a little. The fitter and
// the backtest keep the model's own seed: comparing two models needs the same random stream.
let simulationRequest=0
export async function run(){
 const request=++simulationRequest
 const selected=states.slice()
 const reports=await Promise.all(selected.map(({player:p})=>{
  const missing=p.heroes.some(h=>h.soldiers==null)||(p.drone>0&&!p.droneUnit)||(p.droneUnit&&p.droneUnit.attack==null)||(p.gorilla&&(p.gorilla.soldiers==null||p.gorilla.effects==null))
  const available=cache.has(p.reportId)||backup[p.reportId]||storedReports.some(r=>r.id===p.reportId)
  return missing&&available?ensureReport(p.reportId).catch(()=>null):null
 }))
 if(request!==simulationRequest||page!==0||selected.some((state,i)=>state!==states[i]))return
 const sides=selected.map(({player,h},i)=>restoreSimulationInputs({...player,heroes:h},reports[i]))
 const sim=simulate4(sides[0],sides[1],{...model,seed:(Math.random()*4294967296)>>>0},1000,{taken:true,support:true})
 const w=sim.wins
 last={wins:w,seconds:sim.seconds}
 resultStale=false
 // A unit whose skills the sample pool has never seen casts nothing, so it deals no damage. A unit
 // that casts some of its skills and carries others the pool has no measurement for leaves those
 // out, so the page names them. The drone is a unit like a hero here.
 const unitsOf=i=>[...sides[i].heroes,...(sides[i].droneUnit?[sides[i].droneUnit]:[])]
 const unitName=u=>esc(u.name||(u.id===1000?'无人机':'#'+u.id))
 // A dropped skill is named when the name table knows it, and left as its id when it does not.
 const skillLabel=id=>'<span translate=no data-skill="'+id+'">'+skillHtml(id)+'</span>'
 const mute=[0,1].map(i=>unitsOf(i).filter(u=>!loadoutOf(u).length).map(unitName))
 const partial=[0,1].map(i=>unitsOf(i).filter(u=>loadoutOf(u).length&&droppedOf(u).length).map(u=>unitName(u)+'（'+droppedOf(u).map(skillLabel).join('、')+'）'))
 // One line per side, so a long list on one side does not run into the other.
 const lines=list=>list.map((l,i)=>l.length?'AB'[i]+' '+l.join('、'):'').filter(Boolean).join('<br>')
 out=`<div class="card result"><div class=pair><b>实验试算 · 1,000 场</b><small>随机种子 · 平均 ${sim.seconds.toFixed(1)} 秒 · 模型 <span translate=no>${esc(model.id)}</span></small></div><div class=pair><b class=score>A ${w[0]/10}%</b><small>平局 ${w[2]}</small><b class=score>${w[1]/10}% B</b></div><div class=bar style="background:linear-gradient(to left,#ef4444 ${w[1]/10}%,#2c3a63 0)"><div style="width:${w[0]/10}%"></div></div><p>试算结果只代表这套简化规则下的胜场占比，可能与实战胜负相反，不能当作游戏实际胜率。输出来自技能时间线，见下方假设。</p></div>`
  +(mute.some(l=>l.length)?`<div class="card"><small>这些单位没有模型认识的技能，本次试算里不会造成伤害：<br>${lines(mute)}</small></div>`:'')
  +(partial.some(l=>l.length)?`<div class="card"><small>这些技能模型没有可用的测量，本次试算里不参与施放：<br>${lines(partial)}</small></div>`:'')
  +`<div class="card"><div class=pair><b>战斗统计</b><small>1,000 场平均</small></div>${simStats(sides,sim)}</div>`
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
  const list=data.players.filter(isPlayer)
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
 page=k;markNav();out='';if(k===2)openAnalysis();else draw()
}))
// The first history entry carries no state, so fall back to the URL it landed on.
addEventListener('popstate',e=>{page=e.state?e.state.page:pageOf(location.pathname);markNav();out='';if(page===2)openAnalysis();else draw()})
const params=new URLSearchParams(location.search)
const ready=page===2
 ?loadDefaultAnalysis()
 :page===1||page===3||page===4
  ?Promise.resolve()
  :Promise.all(['left','right'].map(async(key,i)=>{const id=params.get(key)||['1447880376000610520','1447880387786606626'][i];if(!backup[id])return;await getBin(id);states[i]=init(toPlayer(cache.get(id),params.get(key+'Side')==='attack'?0:1))})).catch(()=>notice('无法加载预设，请手动上传战报'))
const firstLibraryPull=libraryReady.then(pullServer)
Promise.all([ready,reportsReady,libraryReady]).finally(()=>{draw();firstLibraryPull.then(seed)})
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
