import { esc, fmt, range } from './format.js'
import { prefix } from './prefix.js'
import { read, slot } from './read.js'
import { scan } from './ocr.js'
import { face, icon, iconImage, skills, gor, gearTiles, skillTiles, starStyle } from './art.js'
import { buffPanel } from './buffs.js'
import { language } from './lang.js'
import { backup } from './backup.js'
import { demo445 } from './sample445.js'
import { demo520 } from './sample520.js'
import { gearName, gearIcon, gearRankText } from './gear.js'
import { chipName, chipIcon, scienceName, scienceIcon } from './lookup.js'
const report=location.pathname.startsWith('/report'),main=document.querySelector('main'),msg=document.querySelector('#msg')
document.querySelectorAll('nav a')[+report].className='on'
const starCss=document.createElement('style');starCss.textContent=starStyle();document.head.appendChild(starCss)
const cache=new Map([[demo520.id,demo520],[demo445.id,demo445]])
let timer;export function notice(s){msg.textContent=s;clearTimeout(timer);timer=setTimeout(()=>msg.textContent='',5000)}
export function init(r,j){return {r,j,h:structuredClone(r.sides[j].heroes),pick:null}}
let states=[init(demo520,1),init(demo520,0)],out=''
export function change(i,r,j){states[i]=init(r,j);out='';draw()}
export function sideReport(i){return states[i].r}
const stat=(k,v)=>'<div><small>'+k+'</small><b>'+v+'</b></div>'
export function panel(s,i){
 let {r,j,h,pick}=s,x=r.sides[j]
 const companion=x.gorilla?'<div class="tile companion">'+face(x.gorilla.id,0)+'<b>Gorilla</b><small translate="no">'+esc(x.gorilla.name||'Overlord')+'</small></div>':''
 const tile=k=>'<button class="tile '+(pick===k?'chosen':'')+'" onclick="choose('+i+','+k+')">'+(face(h[k].id,h[k].weapon)||'<span class=badge>?</span>')+'<b>'+esc(h[k].name)+'</b><small>'+(k<2?'前':'后')+(k+1)+' · Lv.'+h[k].level+'</small></button>'
 const pickSide=r.sides.map((v,k)=>'<button class="'+(j===k?'active':'')+'" onclick="change('+i+',sideReport('+i+'),'+k+')">'+['原攻方','原守方'][k]+' · '+'<span translate=no>'+esc(v.name)+'</span></button>').join('')
 return `<section class="card ${i?'b':''}"><div class=pair><span class=eyebrow>${report?'REPORT　/　查看一方':i?'B　/　模拟防守方':'A　/　模拟进攻方'}</span><span class=id>战报尾号 · ${r.id.slice(-6)}</span></div>
 <form class=tools onsubmit="event.preventDefault();loadID(${i})"><input aria-label="战报 ID" placeholder="输入 19 位战报 ID" inputmode=numeric id=id${i} value="${r.id}" onfocus="this.select()"><button class=go>读取</button>${['截图识别','导入 BIN'].map((t,k)=>'<label class=btn>'+t+'<input type=file class=file accept="'+(k?'.bin':'image/*')+'" onchange="importFile(this,'+i+','+k+')"></label>').join('')}</form>
 <div id="retry${i}" role=status></div><div class="tools"><select aria-label="载入已保存战报" style="flex:1" onchange="if(this.value){document.getElementById('id${i}').value=this.value;loadID(${i})}"><option value="">已保存的 6 场战报</option>${Object.keys(backup).map(k=>'<option>'+k+'</option>').join('')}</select><button type=button onclick="downloadBin(${i})">保存 BIN</button></div><div class=links><a href="https://lastwar-fight-report-s3.akamaized.net/report/${prefix(r.id)}/${r.id}.bin" target="_blank" rel="noreferrer">↗ CDN 下载直链 · ${r.id}</a></div><div class=select>${pickSide}</div>
 <div class="pair controls"><h2><span translate=no>${esc(x.name)}</span> <small>#${esc(x.server)}</small></h2><b>${fmt(x.power)} <small>原战力</small></b></div>
 <p>原战兵损 ${fmt(x.lost)}　·　原战时长 ${r.duration.toFixed(1)} 秒</p><div class=pitch><div class=row>${companion+tile(0)+tile(1)}</div><div class=row>${tile(2)+tile(3)+tile(4)}</div></div>
 <div class=pair><small>${report?'点击英雄展开详细数据':pick==null?'选中英雄，再点另一人交换站位':'已选 '+esc(h[pick].name)+' · 再点取消'}</small>${report?'':'<button style="padding:4px 9px" onclick="change('+i+',sideReport('+i+'),'+j+')">还原阵容</button>'}</div>
 <div class=stats>${stat('兵力',fmt(x.soldiers))+stat('科技战力',fmt(x.tech))+stat('无人机等级',fmt(x.drone))+stat('芯片总等级',fmt(x.chip))}</div>
 <div class=heroes>${h.map((u,k)=>`<div class=hero><div class=hline><b>${k+1}　${esc(u.name)}</b><small>专武 Lv.${u.weapon||0}　·　HP ${fmt(u.hp)}</small></div>
 <div class=tiles>${gearTiles(u.gear)}${skillTiles(u.skills)}</div>
 <details ${pick===k?'open':''}><summary>装备与详情</summary>
 <p>原战输出 ${fmt(u.damage)}　暴击 ${u.crit} 次　专武原战力 ${fmt(u.wp)}</p>
 ${u.gear.map((g,m)=>`<div class=line><span>${iconImage(gearIcon(g.equipId), slot(g))}槽 ${slot(g)} · ${esc(gearName(g.equipId))} · Lv.${g.equipLv||0} · ${gearRankText(g.promote)}</span>${report?'':`<select aria-label="同槽互换" onchange="swapGear(${i},${k},${m},this.value)"><option value="">交换给…</option>${h.map((v,l)=>k===l?'':'<option value="'+l+'">'+esc(v.name)+'</option>').join('')}</select>`}</div>`).join('')}
 ${report?effects(u.effects):''}</details></div>`).join('')}</div>
 <details ${report?'open':''}><summary>无人机与辅助单位</summary>${gor(x)}<p>无人机 Lv.${fmt(x.drone)}</p>${(x.chips||[]).map(t=>'<div class=line><span>'+iconImage(chipIcon(t.cfgId), 3)+esc(chipName(t.cfgId))+'</span><b>Lv.'+t.lv+' · '+(t.star||0)+' ★</b></div>').join('')||'无芯片记录'}</details>
 <details><summary>科技进度与加成</summary>${(x.science||[]).map(t=>'<div class=line><span>'+iconImage(scienceIcon(t.scienceTabId), 'tech')+esc(scienceName(t.scienceTabId))+'</span><b>'+(t.progress||0)+'%</b></div>').join('')}${effects(x.scienceEffects)}</details>
 ${report?buffBlock([x]):''}
 <div class=stats>${stat('装饰战力',fmt(x.decor))+stat('阵型装备',fmt(x.form))}</div>
 <small>已载入 ${r.id}</small> <button onclick="saveSide(${i})" style="padding:4px 8px">导出 JSON</button></section>`
}
function effects(){return ''}
// The report lists the buffs of the side being viewed; the simulator compares the two selected sides.
function buffBlock(sides){
 const html=buffPanel({sides},language)
 if(!html)return ''
 return '<details open><summary>'+(sides.length>1?'双方加成对比':'加成明细')+'</summary>'+html+'</details>'
}
export function saveSide(i){const s=states[i],a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({reportId:s.r.id,side:s.j,...s.r.sides[s.j],editedHeroes:s.h},null,2)],{type:'application/json'}));a.download=s.r.id+'-'+s.j+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)}
export function choose(i,k){let s=states[i],p=s.pick;if(report||p==null)s.pick=p===k?null:k;else{[s.h[k],s.h[p]]=[s.h[p],s.h[k]];s.pick=null;out=''}draw()}
export function swapGear(i,k,m,v){if(!v)return;let h=states[i].h,g=h[k].gear,n=h[v].gear,t=n.findIndex(e=>slot(e)===slot(g[m]));if(t<0)return notice('对方无同槽装备');[n[t],g[m]]=[g[m],n[t]];states[i].pick=k;out='';draw()}
export function draw(){
 document.querySelectorAll('input[inputmode]').forEach((e,i)=>states[i].draft=e.value)
 main.innerHTML=`<div class="pair title"><div><h1>${report?'战报档案':'对战模拟'}</h1><p>${report?'输入战报 ID 或识别截图，再选择要查看的一方。':'两边可用不同战报。各选一方，调整站位和装备后试算。'}</p></div>${report?'<span class=tag>本地解析 · 不上传截图</span>':'<button class=go onclick="run()">▶　模拟 1,000 场</button>'}</div>
 ${report?'':'<div id=result>'+out+'</div>'}<div class="${report?'report':'grid'}">${states.slice(0,report?1:2).map(panel).join('')}</div>
 ${report?'':`<section class="card">${buffBlock(states.map(s=>s.r.sides[s.j]))}</section>`}
 ${report?'':`<details open><summary>试算假设与限制</summary><p>每秒同时行动，优先随机攻击存活前排，15% 概率改选全队随机目标。基础输出取原战每名英雄伤害除以原战时长，与全队均值按 7:3 混合。每次输出浮动 ±20%，20% 概率暴击至 1.6 倍。装备评分为等级 + 进阶码 + 品质首位 × 5，槽 1、3 影响输出，2、4 影响生命，每分差 0.5%。仅用于比较假设，不是游戏公式。科技和无人机仅通过原始数据间接体现，未重演技能、控制、护盾和兵种克制。120 秒未分胜负计平局。</p></details>`}
 <p>默认展示两份样本。仅使用有权查看的战报。截图识别后请核对并点读取。支持单场 5 对 5 PvP，未知英雄显示编号。</p>`
 states.forEach((s,i)=>{if(s.draft!=null&&document.getElementById('id'+i))document.getElementById('id'+i).value=s.draft})
}
export async function importFile(el,i,bin){let f=el.files[0];if(!f)return;try{if(bin){let bytes=new Uint8Array(await f.arrayBuffer()),r=read(bytes);binaries.set(r.id,bytes);cache.set(r.id,r);document.querySelector('#id'+i).value=r.id;change(i,r,states[i].j);notice('已导入本地战报')}else{document.querySelector('#id'+i).value=await scan(f);notice('请核对识别的 ID，再点读取')}}catch(e){notice(e.message)}el.value=''}
const binaries=new Map()
export async function getBin(id){
 if(binaries.has(id))return binaries.get(id)
 let data
 if(backup[id]){
 const blob=new Blob([Uint8Array.from(atob(backup[id]),c=>c.charCodeAt(0))])
 data=await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 }else{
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
 if(similar){let btn=document.createElement('button');btn.textContent='是否要选之前的 '+similar+'？';btn.onclick=()=>{document.getElementById('id'+i).value=similar;loadID(i)};el.append(btn)}
 let a=document.createElement('a');a.textContent='查看该编号的 CDN 原始响应';a.href='https://lastwar-fight-report-s3.akamaized.net/report/'+prefix(id)+'/'+id+'.bin';a.rel='noreferrer';a.target='_blank';a.style='display:block;color:#125c50;padding:8px';el.append(a)
}
export async function loadID(i,download=false){
 const input=document.getElementById('id'+i),id=input.value.trim()
 if(!/^\d{19}$/.test(id))return failure(i,id,Error('请输入完整的 19 位数字。'))
 try{
 notice('正在读取战报…')
 const data=await getBin(id)
 if(document.getElementById('id'+i).value.trim()!==id)return
 if(download){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}));a.download=id+'.bin';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}
 change(i,cache.get(id),states[i].j);notice((backup[id]?'已读取私有副本 ':'已读取 ')+id)
 }catch(e){failure(i,id,e)}
}
export function downloadBin(i){loadID(i,true)}
export function run(){
 if(states.some((s,i)=>s.r.id!==document.querySelector("#id"+i).value.trim()))return notice("请先读取新编号或恢复已载入的 ID")
 const score=(u,k)=>u.gear.filter(g=>slot(g)%2===k).reduce((s,g)=>s+(g.equipLv||0)+(g.promote||0)+Math.floor(g.equipId/100000)*5,0)
 let seed=1397
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const base=states.map(s=>s.h.map(u=>{
 const orig=s.r.sides[s.j].heroes.find(v=>v.id===u.id),avg=s.h.reduce((a,h)=>a+h.damage,0)/5
 return [u.hp*(1+.005*(score(u,0)-score(orig,0))),(.7*u.damage+.3*avg)/s.r.duration*(1+.005*(score(u,1)-score(orig,1)))]}))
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
 out=`<div class="card result"><div class=pair><b>实验试算 · 1,000 场</b><small>固定随机种子 · 平均 ${(seconds/1000).toFixed(1)} 秒</small></div><div class=pair><b class=score>A　${wins[0]/10}%</b><small>平局 ${wins[2]}</small><b class=score>${wins[1]/10}%　B</b></div><div class=bar style="background:linear-gradient(to left,#f69965 ${wins[1]/10}%,#ddd 0)"><div style="width:${wins[0]/10}%"></div></div><p>实验模型未校准，可能与实战胜负相反。仅代表简化规则下的胜场占比，不能当作游戏实际胜率。原战伤害受对手影响，见下方假设。</p></div>`
 draw();window.scrollTo(0,0)
}
// Dictionary-backed labels are rendered per language, so redraw when the language changes.
document.querySelector('#language').addEventListener('change',draw)
if(report)getBin(demo520.id).then(()=>change(0,cache.get(demo520.id),1)).catch(draw);else{const params=new URLSearchParams(location.search);Promise.all(["left","right"].map(async(key,i)=>{let id=params.get(key)||["1447880376000610520","1447880387786606626"][i];if(!backup[id])return;await getBin(id);states[i]=init(cache.get(id),params.get(key+"Side")==="attack"?0:1)})).catch(()=>notice("无法加载预设，请手动导入战报")).finally(draw)}
