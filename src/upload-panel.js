// The report upload dialog as HTML. It lives in its own module so src/ui.js and the
// contract tests render the exact same markup. The public auto-fetch route is off by
// default, so whenever the entered report id is complete the dialog shows the generated
// CDN download link and the URL itself for the player to download the .bin and upload it.
import { esc, fmt } from './format.js'
import { cdnUrl } from './player-card.js'
import { isReportId } from './reports.js'
import { isFullSquad } from './players.js'

export const importable=(r,k)=>!r.sides[k].monster&&!r.sides[k].npc&&isFullSquad(r.sides[k])

// The download link and the copyable URL for a complete 19-digit report id. The URL comes
// from cdnUrl(); an incomplete or invalid id renders nothing, so no link or bogus URL appears.
export function uploadDownloadHtml(id,clicked=false){
 const value=String(id??'').trim()
 if(!isReportId(value))return ''
 const url=cdnUrl(value)
 return '<a class=dl href="'+esc(url)+'" target="_blank" rel="noopener noreferrer" onclick="uploadClicked()">↗ 下载 '+esc(value)+'.bin</a>'
  +(clicked?'<span class=ok>✅ 已点击下载</span>':'')
  +'<div class=cdnurl><small>复制下面的下载链接，在浏览器打开即可下载战报：</small><code translate=no>'+esc(url)+'</code></div>'
}

export function uploadDialogHtml(u,fetchState){
 const ok=isReportId(u.id)
 // The host fetches the report itself only while the route is switched on; the generated
 // download link stays whenever the id is complete, in the paused and failed states too.
 const auto=u.report?'':(u.fetching?'<small>正在自动获取战报…</small>'
  :fetchState.paused?'<small>自动获取已暂停，请点击或复制下面的下载链接下载战报后上传。</small>'
  :fetchState.known&&ok?'<small>ID 完整后会自动获取；也可以手动下载。</small>'+(u.tried===u.id?'<button type=button onclick="uploadFetch()">重新获取</button>':'')
  :'')
 const step1='<div class=step><b>1</b><div><h4>下载战报文件</h4>'
  +'<input aria-label="战报 ID" placeholder="输入 19 位战报 ID" inputmode=numeric value="'+esc(u.id)+'" onchange="uploadId(this.value)">'
  +'<label class=btn>截图识别<input type=file class=file accept="image/*" onchange="uploadScan(this)"></label>'
  +(ok?uploadDownloadHtml(u.id,u.clicked):'<small>先填完整的 19 位战报 ID。</small>')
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
 return '<div class="pickcard wide" role=dialog aria-modal=true aria-label="上传战报"><h3>上传战报</h3>'+step1+step2+step3+'<button type=button class=pickcancel onclick="closeDialog()">取消</button></div>'
}
