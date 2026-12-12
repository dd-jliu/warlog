import { esc, fmt } from './format.js'
import { prefix } from './prefix.js'
import { read, slot } from './read.js'
import { scan } from './ocr.js'
import { face, iconImage, gor, gearTiles, skillTiles, componentTiles, pipStyle } from './art.js'
import { buffPanel } from './buffs.js'
import { analysisPanel, comparePanel } from './analysis.js'
import { language } from './lang.js'
import { backup } from './backup.js'
import { demo445 } from './sample445.js'
import { demo520 } from './sample520.js'
import { swapGear } from './gear.js'
import { chipName, chipIcon, scienceName, scienceIcon } from './lookup.js'
import { components } from './dict/components.js'
import { toPlayer, loadPlayers, savePlayers, mergePlayers, dropPlayer, parsePlayers, playerLabel, isPlayer, isSeeded, markSeeded } from './players.js'
import { loadConfig, saveConfig, pull, push } from './cloud.js'
// The worker build (--worker) never fetches a report and keeps the library in its own database:
// the page reads /players on load and writes it back with a token. Other builds use cloud sync.
const SERVER=typeof __WARLOG_LIBRARY__!=='undefined'&&__WARLOG_LIBRARY__==='server'
const compName=c=>{const i=components[c.id]||{};return language==='zh'?i.zh:language==='de'?i.de:i.name||'#'+c.id}
let report=location.pathname.startsWith('/report')||window.__WARLOG_REPORT__===true
const main=document.querySelector('main'),msg=document.querySelector('#msg'),navLinks=[...document.querySelectorAll('nav a')]
function markNav(){navLinks.forEach((a,k)=>{a.className=k===+report?'on':''})}
markNav()
const pipCss=document.createElement('style');pipCss.textContent=pipStyle();document.head.appendChild(pipCss)
const pickBox=document.createElement('div');pickBox.id='pick';pickBox.hidden=true;document.body.appendChild(pickBox)
const cache=new Map([[demo520.id,demo520],[demo445.id,demo445]])
const binaries=new Map()
let library=loadPlayers()
let timer;export function notice(s){msg.textContent=s;clearTimeout(timer);timer=setTimeout(()=>msg.textContent='',5000)}
// One panel shows one player; h is the working copy that positions and gear swaps edit.
export function init(p){return {player:p,h:structuredClone(p.heroes),pick:null,gearPick:null,draft:null}}
let states=[init(toPlayer(demo520,1)),init(toPlayer(demo520,0))],out=''
function store(list){library=list;if(!savePlayers(list))notice('玩家库保存失败：浏览器存储空间不足');upload()}
// Worker build: the server owns the library. Reads are public, writes need the token.
const TOKEN='warlog.token.v1'
const token=()=>{try{return localStorage.getItem(TOKEN)||''}catch{return ''}}
let uploadChain=Promise.resolve()
// Writes are chained, so two quick changes cannot reach the server out of order.
function upload(){
 const t=token()
 if(!SERVER||!t)return
 uploadChain=uploadChain.then(async()=>{
  const res=await fetch('/players',{method:'PUT',headers:{'content-type':'application/json',authorization:'Bearer '+t},body:JSON.stringify({v:1,players:library})})
  if(!res.ok)throw Error((await res.json().catch(()=>({}))).error||('HTTP '+res.status))
 }).catch(e=>notice('云端写入失败 '+e.message))
}
function show(i,p){states[i]=init(p);out='';draw()}
const stat=(k,v)=>'<div><small>'+k+'</small><b>'+v+'</b></div>'
export function panel(s,i){
 const p=s.player,h=s.h,pick=s.pick
 const companion=p.gorilla?'<div class="tile companion">'+face(p.gorilla.id,0)+'<b>Gorilla</b><small translate="no">'+esc(p.gorilla.name||'Overlord')+'</small></div>':''
 const tile=k=>'<button class="tile '+(pick===k?'chosen':'')+'" onclick="choose('+i+','+k+')">'+(face(h[k].id,h[k].weapon)||'<span class=badge>?</span>')+'<b>'+esc(h[k].name)+'</b><small>'+(k<2?'前':'后')+(k+1)+' · Lv.'+h[k].level+'</small></button>'
 const gearAttrs=k=>report?null:(g,m)=>({onclick:'pickGear('+i+','+k+','+m+')',chosen:!!s.gearPick&&s.gearPick.k===k&&s.gearPick.m===m})
 const options=library.map(q=>'<option value="'+esc(q.key)+'"'+(q.key===p.key?' selected':'')+'>'+esc(playerLabel(q))+'</option>').join('')
 return `<section class="card ${i?'b':''}"><div class=pair><span class=eyebrow>${report?'REPORT　/　查看一方':i?'B　/　模拟防守方':'A　/　模拟进攻方'}</span><span class=id>战报尾号 · ${p.reportId.slice(-6)}</span></div>
 <form class=tools onsubmit="event.preventDefault();loadID(${i})"><input aria-label="战报 ID" placeholder="输入 19 位战报 ID" inputmode=numeric id=id${i} value="${esc(s.draft??p.reportId)}" onfocus="this.select()" oninput="draft(${i},this.value)"><button class=go>导入</button>${['截图识别','导入 BIN'].map((t,k)=>'<label class=btn>'+t+'<input type=file class=file accept="'+(k?'.bin':'image/*')+'" onchange="importFile(this,'+i+','+k+')"></label>').join('')}</form>
 <div id="retry${i}" role=status></div><div class=tools><select aria-label="已保存的玩家" style="flex:1" onchange="pickPlayer(${i},this.value)"><option value="">选择已保存的玩家</option>${options}</select><button type=button onclick="removePlayer(${i})">删除</button><button type=button onclick="downloadBin(${i})">保存 BIN</button></div>
 <div class=tools><button type=button onclick="exportPlayers()">导出玩家库</button><label class=btn>导入玩家库<input type=file class=file accept=".json,application/json" onchange="importPlayers(this)"></label>${SERVER?'<button type=button onclick="tokenDialog()">云端口令</button>':'<button type=button onclick="cloudDialog()">云端同步</button>'}</div><div class=links><a href="https://lastwar-fight-report-s3.akamaized.net/report/${prefix(p.reportId)}/${p.reportId}.bin" target="_blank" rel="noreferrer">↗ CDN 下载直链 · ${p.reportId}</a></div>
 <div class="pair controls"><h2><span translate=no>${esc(p.name)}</span> <small>#${esc(p.server)}</small></h2><b>${fmt(p.power)} <small>原战力</small></b></div>
 <div class=pitch><div class=row>${companion+tile(0)+tile(1)}</div><div class=row>${tile(2)+tile(3)+tile(4)}</div></div>
 <div class=pair><small>${report?'':pick==null?'选中英雄，再点另一人交换站位':'已选 '+esc(h[pick].name)+' · 再点取消'}${report?'':'　·　点击两个同类型武器可互换'}</small>${report?'':'<button style="padding:4px 9px" onclick="resetLineup('+i+')">还原阵容</button>'}</div>
 <div class=stats>${stat('兵力',fmt(p.soldiers))+stat('科技战力',fmt(p.tech))+stat('无人机等级',fmt(p.drone))+stat('芯片总等级',fmt(p.chip))}</div>
 <div class=heroes>${h.map((u,k)=>`<div class=hero><div class=hline><b>${k+1}　${esc(u.name)}</b><small>专武 Lv.${u.weapon||0}　·　HP ${fmt(u.hp)}</small></div>
 <div class=tiles>${gearTiles(u.gear,gearAttrs(k))}${skillTiles(u.skills,u.weapon)}</div></div>`).join('')}</div>
 <details ${report?'open':''}><summary>无人机与辅助单位</summary>${gor(p)}<p>无人机 Lv.${fmt(p.drone)}</p>${(p.components||[]).length?'<p>无人机组件</p>'+componentTiles(p.components,compName):''}${(p.chips||[]).map(t=>'<div class=line><span>'+iconImage(chipIcon(t.cfgId), 3)+esc(chipName(t.cfgId))+'</span><b>Lv.'+t.lv+' · '+(t.star||0)+' ★</b></div>').join('')||'无芯片记录'}</details>
 <details><summary>科技进度与加成</summary>${(p.science||[]).map(t=>'<div class=line><span>'+iconImage(scienceIcon(t.scienceTabId), 'tech')+esc(scienceName(t.scienceTabId))+'</span><b>'+(t.progress||0)+'%</b></div>').join('')}${effects(p.scienceEffects)}</details>
 ${report?buffBlock([p]):''}
 <div class=stats>${stat('装饰战力',fmt(p.decor))+stat('阵型装备',fmt(p.form))}</div>
 <small>已载入 ${p.reportId}</small> <button onclick="saveSide(${i})" style="padding:4px 8px">导出 JSON</button></section>`
}
function effects(){return ''}
// The report lists the buffs of the player being viewed; the simulator compares the two selected players.
function buffBlock(sides){
 const html=buffPanel({sides},language)
 if(!html)return ''
 return '<details open><summary>'+(sides.length>1?'双方加成对比':'加成明细')+'</summary>'+html+'</details>'
}
// The analysis needs the whole report, so it only shows when that report is still in the cache.
// The second report comes from the same cache: every report loaded or imported is kept there.
let compareId=''
// A built-in sample starts as a slim record without the action log, so re-read it before comparing.
export function pickCompare(v){
 compareId=v
 const r=v&&cache.get(v)
 if(r&&!r.actions&&backup[v])getBin(v).then(draw).catch(()=>{compareId='';draw()})
 draw()
}
function analysisCard(){
 const id=states[0].player.reportId,r=cache.get(id)
 if(!r||!r.actions)return ''
 const options='<option value="">选择另一份战报对比</option>'+[...cache.keys()].filter(k=>k!==id&&(cache.get(k).actions||backup[k])).map(k=>{const x=cache.get(k);return '<option value="'+esc(k)+'"'+(k===compareId?' selected':'')+'>'+esc(k.slice(-6)+' · '+(x.sides[0].name||'')+' vs '+(x.sides[1].name||''))+'</option>'}).join('')
 const second=compareId&&compareId!==id&&cache.get(compareId)?.actions?cache.get(compareId):null
 return '<section class="card">'+analysisPanel(r,states[0].player.side)
  +'<div class=tools><select aria-label="选择另一份战报对比" style="flex:1" onchange="pickCompare(this.value)">'+options+'</select></div>'
  +(second?comparePanel(r,second):'')+'</section>'
}
export function draft(i,v){states[i].draft=v}
export function saveSide(i){const p=states[i].player,a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({v:1,players:[p]},null,2)],{type:'application/json'}));a.download=p.reportId+'-'+p.side+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)}
export function choose(i,k){let s=states[i],p=s.pick;s.gearPick=null;if(report||p==null)s.pick=p===k?null:k;else{[s.h[k],s.h[p]]=[s.h[p],s.h[k]];s.pick=null;out=''}draw()}
export function resetLineup(i){const d=states[i].draft;states[i]=init(states[i].player);states[i].draft=d;out='';draw()}
// Simulator: pick one weapon, then another of the same slot to swap them.
export function pickGear(i,k,m){
 const s=states[i],p=s.gearPick
 if(!p||(p.k===k&&p.m===m)){s.gearPick=p?null:{k,m};return draw()}
 const result=swapGear(s.h,p,{k,m})
 if(result!=='swapped')notice('只能交换同类型的武器')
 s.gearPick=null
 if(result==='swapped')out=''
 draw()
}
export function draw(){
 main.innerHTML=`<div class="pair title"><div><h1>${report?'战报档案':'对战模拟'}</h1><p>${report?'输入战报 ID 或识别截图，再选择要导入的玩家。':'两边各选一名玩家：可从已保存的玩家里挑，也可输入战报 ID 导入。'}</p></div>${report?'<span class=tag>本地解析 · 不上传截图</span>':'<button class=go onclick="run()">▶　模拟 1,000 场</button>'}</div>
 ${report?'':'<div id=result>'+out+'</div>'}<div class="${report?'report':'grid'}">${states.slice(0,report?1:2).map(panel).join('')}</div>
 ${report?'':`<section class="card">${buffBlock(states.map(s=>s.player))}</section>`}
 ${report?analysisCard():''}
 ${report?'':`<details open><summary>试算假设与限制</summary><p>每秒同时行动，优先随机攻击存活前排，15% 概率改选全队随机目标。输出基准 = 英雄战前 HP ×（1 + 专武等级/100）×（1 + 装备评分/200），与全队均值按 7:3 混合后除以固定 60 秒；不使用原战时长、兵损和伤害。每次输出浮动 ±20%，20% 概率暴击至 1.6 倍。装备评分为等级 + 进阶码 + 品质首位 × 5，槽 1、3 影响输出，2、4 影响生命，每分 0.5%。仅用于比较假设，不是游戏公式。科技和无人机仅通过战力间接体现，未重演技能、控制、护盾和兵种克制。120 秒未分胜负计平局。</p></details>`}
 <p>默认展示两份样本。仅使用有权查看的战报。截图识别后请核对并点读取。支持单场 5 对 5 PvP，未知英雄显示编号。</p>`
}
export async function importFile(el,i,bin){let f=el.files[0];if(!f)return;try{if(bin){let bytes=new Uint8Array(await f.arrayBuffer()),r=read(bytes);binaries.set(r.id,bytes);cache.set(r.id,r);states[i].draft=r.id;askPlayer(i,r)}else{const id=await scan(f);states[i].draft=id;const box=document.getElementById('id'+i);if(box)box.value=id;notice('请核对识别的 ID，再点读取')}}catch(e){notice(e.message)}el.value=''}
// A static build never downloads a report: the player downloads the .bin from the CDN and imports it.
const STATIC=typeof __WARLOG_STATIC__!=='undefined'&&__WARLOG_STATIC__
const cdnUrl=id=>'https://lastwar-fight-report-s3.akamaized.net/report/'+prefix(id)+'/'+id+'.bin'
function fetchHint(i,id){
 const el=document.getElementById('retry'+i)
 el.innerHTML='<p class=hint>本页面不代为下载战报。请下载下面的文件，再用「导入 BIN」选择它。</p><a href="'+cdnUrl(id)+'" target="_blank" rel="noreferrer" style="display:block;color:#125c50;padding:8px">↗ 下载战报文件</a>'
}
export async function getBin(id){
 if(binaries.has(id))return binaries.get(id)
 let data
 if(backup[id]){
 const blob=new Blob([Uint8Array.from(atob(backup[id]),c=>c.charCodeAt(0))])
 data=await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 }else{
 if(STATIC)throw Error('请先下载战报文件，再导入')
 const res=await fetch('/data/'+id)
 if(!res.ok){
 const cdn=(await res.json().catch(()=>({})))?.source==='cdn'
 if(res.status===429)throw Error('请求过频，请等一分钟再试。')
 if(cdn)throw Error('战报 CDN 返回 '+res.status+'。请核对完整编号，文件也可能已失效或受限。')
 throw Error('网站访问失败 '+res.status+'，请刷新页面并检查登录状态。')
 }
 if(res.headers.get('content-type')?.includes('text/html'))throw Error('请刷新页面并重新登录。')
 data=await res.arrayBuffer()
 }
 const bytes=new Uint8Array(data),r=read(bytes)
 if(r.id!==id)throw Error('战报编号校验失败')
 binaries.set(id,bytes);cache.set(id,r);return bytes
}
export function failure(i,id,e){
 notice(e.message)
 const el=document.getElementById('retry'+i)
 el.innerHTML='<p style="padding:12px;background:#fff0df;color:#8c3514">'+esc(e.message)+'</p>'
 if(!/^\d{19}$/.test(id))return
 const similar=Object.keys(backup).find(k=>k!==id&&k.slice(0,6)===id.slice(0,6)&&Array.from({length:14},(_,j)=>k.slice(j,j+6)).some(x=>id.slice(6).includes(x)))
 if(similar){let btn=document.createElement('button');btn.textContent='是否要选之前的 '+similar+'？';btn.onclick=()=>{states[i].draft=similar;const box=document.getElementById('id'+i);if(box)box.value=similar;loadID(i)};el.append(btn)}
 let a=document.createElement('a');a.textContent='查看该编号的 CDN 原始响应';a.href=cdnUrl(id);a.rel='noreferrer';a.target='_blank';a.style='display:block;color:#125c50;padding:8px';el.append(a)
}
// A report holds two players; importing asks which one to take, then saves it to the library.
// A side that is a monster has no player to import, so the dialog leaves it out.
const importable=(r,k)=>!r.sides[k].monster&&!r.sides[k].npc
let pending=null
function askPlayer(i,r){
 pending={i,r}
 const sides=[0,1].filter(k=>importable(r,k))
 pickBox.innerHTML='<div class=pickcard role=dialog aria-modal=true aria-label="选择要导入的玩家"><h3>选择要导入的玩家</h3><p>战报 ID '+r.id+'</p>'+sides.map(k=>{const x=r.sides[k];return '<button type=button class=pickrow onclick="choosePlayer('+i+','+k+')"><b>'+['进攻方','防守方'][k]+'</b><span translate=no>'+esc(x.name)+'</span><small>'+(x.server!=null?'#'+esc(x.server)+' · ':'')+fmt(x.power)+'</small></button>'}).join('')+(sides.length>1?'<button type=button class=pickrow onclick="chooseBoth('+i+')"><b>双方都导入</b></button>':'')+'<button type=button class=pickcancel onclick="closeDialog()">取消</button></div>'
 pickBox.hidden=false
}
export function choosePlayer(i,k){
 const r=pending&&pending.r
 closeDialog()
 if(!r||!importable(r,k))return
 const p=toPlayer(r,k)
 store(mergePlayers(library,[p]))
 show(i,p)
 notice('已导入并保存 '+p.name)
}
// Import every importable side at once; the panel shows the first one, the dropdown has the rest.
export function chooseBoth(i){
 const r=pending&&pending.r
 closeDialog()
 if(!r)return
 const list=[0,1].filter(k=>importable(r,k)).map(k=>toPlayer(r,k))
 if(!list.length)return
 store(mergePlayers(library,list))
 show(i,list[0])
 notice('已导入并保存 '+list.map(p=>p.name).join('、'))
}
export function closeDialog(){pending=null;pickBox.hidden=true;pickBox.innerHTML=''}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pickBox.hidden)closeDialog()})
export function pickPlayer(i,key){const p=library.find(q=>q.key===key);if(p)show(i,p)}
export function removePlayer(i){
 const p=states[i].player
 if(!library.some(q=>q.key===p.key))return notice('该玩家不在玩家库里')
 store(dropPlayer(library,p.key));draw();notice('已从玩家库删除 '+p.name)
}
export function exportPlayers(){
 if(!library.length)return notice('玩家库是空的')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({v:1,players:library},null,2)],{type:'application/json'}));a.download='warlog-players.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)
}
export async function importPlayers(el){
 const f=el.files[0];if(!f)return
 try{const list=parsePlayers(await f.text());if(!list.length)throw Error('文件里没有可用的玩家数据');store(mergePlayers(library,list));draw();notice('已导入 '+list.length+' 名玩家')}catch(e){notice(e.message)}
 el.value=''
}
export async function loadID(i,download=false){
 const input=document.getElementById('id'+i),id=input.value.trim()
 if(!/^\d{19}$/.test(id))return failure(i,id,Error('请输入完整的 19 位数字。'))
 if(STATIC&&!binaries.has(id)&&!backup[id])return fetchHint(i,id)
 try{
 notice('正在读取战报…')
 const data=await getBin(id)
 if(download){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}));a.download=id+'.bin';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);return}
 askPlayer(i,cache.get(id))
 }catch(e){failure(i,id,e)}
}
export function downloadBin(i){loadID(i,true)}
// The trial model reads hero attributes only, so saved players carry no battle outcome.
export function run(){
 const score=(u,k)=>u.gear.filter(g=>slot(g)%2===k).reduce((s,g)=>s+(g.equipLv||0)+(g.promote||0)+Math.floor(g.equipId/100000)*5,0)
 const atk=u=>u.hp*(1+(u.weapon||0)/100)*(1+.005*score(u,1))
 let seed=1397
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const base=states.map(s=>{const avg=s.h.reduce((a,h)=>a+atk(h),0)/5;return s.h.map(u=>[u.hp*(1+.005*score(u,0)),(.7*atk(u)+.3*avg)/60])})
 let wins=[0,0,0],seconds=0
 for(let n=0;n<1000;n++){
 let hp=base.map(b=>b.map(u=>u[0])),t=0
 for(;t<120&&hp.every(b=>b.some(v=>v>0));t++){
 let delta=[[0,0,0,0,0],[0,0,0,0,0]]
 for(let j of [0,1]){
 let live=[0,1,2,3,4].filter(k=>hp[1-j][k]>0),front=live.filter(k=>k<2)
 for(let k=0;k<5;k++)if(hp[j][k]>0){let pool=front.length&&rand()>.15?front:live
 delta[1-j][pool[Math.floor(rand()*pool.length)]]+=base[j][k][1]*(.8+.4*rand())*(rand()<.2?1.6:1)}
 }
 for(let j of [0,1])for(let k=0;k<5;k++)hp[j][k]-=delta[j][k]
 }
 let [a,b]=hp.map(r=>r.some(v=>v>0));wins[a===b?2:a?0:1]++;seconds+=t
 }
 out=`<div class="card result"><div class=pair><b>实验试算 · 1,000 场</b><small>固定随机种子 · 平均 ${(seconds/1000).toFixed(1)} 秒</small></div><div class=pair><b class=score>A　${wins[0]/10}%</b><small>平局 ${wins[2]}</small><b class=score>${wins[1]/10}%　B</b></div><div class=bar style="background:linear-gradient(to left,#f69965 ${wins[1]/10}%,#ddd 0)"><div style="width:${wins[0]/10}%"></div></div><p>实验模型未校准，可能与实战胜负相反。仅代表简化规则下的胜场占比，不能当作游戏实际胜率。输出基准只来自英雄自身属性，见下方假设。</p></div>`
 draw();window.scrollTo(0,0)
}
// Cloud sync: the library is encrypted here and stored as one row in Supabase.
export function cloudDialog(){
 const c=loadConfig()||{url:'',key:'',pass:''}
 pickBox.innerHTML='<div class=pickcard role=dialog aria-modal=true aria-label="云端同步"><h3>云端同步</h3><p>玩家库加密后存到云端；地址、密钥和口令只保存在这个浏览器。</p><input id=cloudUrl placeholder="Supabase 项目地址" value="'+esc(c.url)+'"><input id=cloudKey placeholder="匿名密钥" value="'+esc(c.key)+'"><input id=cloudPass type=password placeholder="库口令" value="'+esc(c.pass)+'"><button type=button class=pickrow onclick="cloudSync()"><b>连接并同步</b></button><button type=button class=pickcancel onclick="closeDialog()">关闭</button></div>'
 pickBox.hidden=false
}
export async function cloudSync(){
 const c={url:document.getElementById('cloudUrl').value.trim(),key:document.getElementById('cloudKey').value.trim(),pass:document.getElementById('cloudPass').value}
 if(!c.url||!c.key||!c.pass)return notice('请填地址、密钥和口令')
 try{
  const merged=await syncLibrary(c)
  saveConfig(c);closeDialog();draw()
  notice('云端同步完成，共 '+merged.length+' 名玩家')
 }catch(e){notice(e.message)}
}
// Pull, merge with what this browser already has, then write the union back.
async function syncLibrary(c){
 const remote=await pull(c)
 const merged=remote?mergePlayers(library,remote):library
 store(merged)
 await push(c,merged)
 return merged
}
async function autoSync(){const c=loadConfig();if(!c)return;try{await syncLibrary(c);draw()}catch{}}
// Worker build: the token that allows writing the library; it stays in this browser.
export function tokenDialog(){
 pickBox.innerHTML='<div class=pickcard role=dialog aria-modal=true aria-label="云端口令"><h3>云端口令</h3><p>写入玩家库需要口令；只保存在这个浏览器。</p><input id=libToken type=password placeholder="写入口令" value="'+esc(token())+'"><button type=button class=pickrow onclick="tokenSave()"><b>保存并同步</b></button><button type=button class=pickcancel onclick="closeDialog()">关闭</button></div>'
 pickBox.hidden=false
}
export function tokenSave(){
 const v=document.getElementById('libToken').value.trim()
 try{localStorage.setItem(TOKEN,v)}catch{}
 closeDialog()
 notice(v?'已保存口令，正在同步':'已清除口令')
 if(v)upload()
}
// The library comes from the server on every load; a local-only player is pushed on the next change.
async function pullServer(){
 try{
  const res=await fetch('/players')
  if(!res.ok)throw Error((await res.json().catch(()=>({}))).error||('HTTP '+res.status))
  const list=((await res.json()).players||[]).filter(isPlayer)
  const merged=mergePlayers(library,list)
  if(merged.length===library.length)return
  store(merged);draw()
 }catch(e){notice('云端读取失败 '+e.message)}
}
// The six embedded reports seed the library once, so the dropdown is useful on first run.
async function seed(){
 if(isSeeded())return
 const list=[]
 for(const id of Object.keys(backup)){try{await getBin(id);const r=cache.get(id);if(r)for(const k of [0,1])if(importable(r,k))list.push(toPlayer(r,k))}catch{}}
 if(list.length)store(mergePlayers(library,list))
 markSeeded()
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
 report=!!k;markNav();out='';draw()
}))
// The first history entry carries no state, so fall back to the URL it landed on.
addEventListener('popstate',e=>{report=e.state?!!e.state.page:/report/.test(location.pathname);markNav();out='';draw()})
const params=new URLSearchParams(location.search)
const ready=report
 ?getBin(demo520.id).then(()=>{states[0]=init(toPlayer(cache.get(demo520.id),1))}).catch(()=>{})
 :Promise.all(['left','right'].map(async(key,i)=>{const id=params.get(key)||['1447880376000610520','1447880387786606626'][i];if(!backup[id])return;await getBin(id);states[i]=init(toPlayer(cache.get(id),params.get(key+'Side')==='attack'?0:1))})).catch(()=>notice('无法加载预设，请手动导入战报'))
ready.finally(()=>{draw();seed().then(SERVER?pullServer:autoSync)})
