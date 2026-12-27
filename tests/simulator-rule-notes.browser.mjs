// Reproducible, local synthetic actual-DOM test. Run with Node 24 after npm ci:
// node tests/simulator-rule-notes.browser.mjs. A fresh private browser, a
// deny-only loopback proxy and an explicit fixture request allowlist supply
// the same isolation pattern as the existing ordinary synthetic Chrome smoke.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {existsSync,mkdtempSync,mkdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawn,spawnSync} from 'node:child_process'
import {createServer} from 'node:http'
import {setTimeout as wait} from 'node:timers/promises'
const root=fileURLToPath(new URL('../',import.meta.url))
// Deliberately do not run an inherited CHROME_BIN or a real browser profile.
const chrome=['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
 '/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].find(existsSync)
assert.ok(chrome,'Chrome or Chromium is required')
const scratch=mkdtempSync(join(tmpdir(),'warlog-rule-render-')),home=join(scratch,'home'),temp=join(scratch,'tmp'),profile=join(scratch,'profile')
for(const p of [home,temp,profile])mkdirSync(p)
const env={HOME:home,CFFIXED_USER_HOME:home,TMPDIR:temp,PATH:'/usr/bin:/bin',LANG:'en_US.UTF-8'}
const csp="default-src 'none'; script-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'"
const html='<!doctype html><meta charset="utf-8"><div id="fixture"></div><pre id="receipt">PENDING</pre><script src="/fixture.js"></script>'
const canary='network-isolation.test' // reserved synthetic name; the deny-only proxy never forwards it
const allow=new Set(['/fixture.html','/fixture.js','/favicon.ico']),served=new Set(),forbidden=new Set(),outside=new Set(),requests=new Set()
const socketErrors=[],pending=new Map(),subscribers=new Set(),serverSockets=new Map()
const chromeExited=Error('Chrome exited')
// DIAGNOSTIC ONLY: record this private synthetic browser's lifecycle, not CDP
// payloads. Do not change the original close deadline or acceptance criteria.
const lifecycle=[],diagnosticClock=process.hrtime.bigint()
const record=(event,details={})=>lifecycle.push({ms:Number((process.hrtime.bigint()-diagnosticClock)/1000000n),event,...details})
const pipeState=stream=>stream?{closed:stream.closed,destroyed:stream.destroyed,
 readable:stream.readable,readableEnded:stream.readableEnded,
 writable:stream.writable,writableEnded:stream.writableEnded,writableFinished:stream.writableFinished}:null
const lifecycleState=()=>({process:browser?{exitCode:browser.exitCode,signalCode:browser.signalCode,killed:browser.killed}:null,
 fd3:pipeState(browser?.stdio[3]),fd4:pipeState(browser?.stdio[4]),processExit:browserProcessExit,
 closed:browserExit,forcedTeardown,pending:pending.size,socketErrors:[...socketErrors]})
let site,proxy,browser,browserClosed,browserProcessExit=null,browserExit=null,forcedTeardown=false,receipt=null,authority='',origin='',proxyProof=false,fixtureCsp=null
// Only explicit fixed error codes are allowed in diagnostic records; raw
// messages, paths, URLs and arbitrary codes never enter lifecycle snapshots.
const safeErrorCodes=new Set(['EPIPE','ECONNRESET','ETIMEDOUT','ECONNREFUSED','ENOTCONN','EBADF','EADDRINUSE','EACCES','EPERM','ESRCH','ENOENT',
 'ERR_STREAM_DESTROYED','ERR_STREAM_WRITE_AFTER_END','ERR_STREAM_PREMATURE_CLOSE','ERR_SOCKET_CLOSED'])
const safeErrorCode=err=>safeErrorCodes.has(err?.code)?err.code:'unknown'
const rememberSocketError=where=>err=>socketErrors.push(where+': '+safeErrorCode(err))
const within=(promise,ms)=>new Promise((resolve,reject)=>{
 const timer=setTimeout(()=>resolve(null),ms)
 promise.then(value=>{clearTimeout(timer);resolve(value)},error=>{clearTimeout(timer);reject(error)})
})
const listenLocal=(server,name)=>{
 // Persistent error reporting is required even after the initial listen succeeds.
 server.on('error',rememberSocketError(name+' server'))
 const active=new Set();serverSockets.set(server,active)
 server.on('connection',socket=>{active.add(socket);socket.once('close',()=>active.delete(socket))})
 return new Promise((resolve,reject)=>{
  server.once('error',reject)
  server.listen(0,'127.0.0.1',()=>{server.removeListener('error',reject);resolve(server.address().port)})
 })
}
const stopServer=async server=>{
 if(!server?.listening)return
 const done=new Promise((resolve,reject)=>server.close(error=>error?reject(error):resolve(true)))
 if(await within(done,1500))return
 // Closing remaining connections is a fallback, never a successful gate.
 forcedTeardown=true;server.closeAllConnections()
 for(const socket of serverSockets.get(server)??[])socket.destroy()
 assert.equal(await within(done,1500),true,'Local server did not stop')
}
// An observed local transport error is a failing gate, not a swallowed pass.
function installPipe(child){
 let seq=0,buf=''
 const writer=child.stdio[3],reader=child.stdio[4]
 writer.on('error',rememberSocketError('CDP write'));reader.on('error',rememberSocketError('CDP read'))
 for(const [name,stream] of [['fd3',writer],['fd4',reader]]){
  for(const event of ['end','finish','close'])stream.on(event,hadError=>record(name+' '+event,
   {state:pipeState(stream),...(event==='close'?{hadError:hadError??null}:{})}))
  stream.on('error',error=>record(name+' error',{code:safeErrorCode(error)}))
 }
 reader.setEncoding('utf8');reader.on('data',chunk=>{buf+=chunk;let at
  while((at=buf.indexOf('\0'))>=0){const row=JSON.parse(buf.slice(0,at));buf=buf.slice(at+1)
   if(row.id){const p=pending.get(row.id);if(!p)continue;pending.delete(row.id);clearTimeout(p.timer);if(row.error)p.reject(Error(p.method+': '+row.error.message));else p.resolve(row.result)}
   else for(const listener of subscribers)listener(row)
  }
 })
 return (method,params={},sessionId,timeout=10000)=>new Promise((resolve,reject)=>{
  const id=++seq,timer=setTimeout(()=>{pending.delete(id);reject(Error('Chrome command timeout: '+method))},timeout)
  pending.set(id,{method,timer,resolve,reject});writer.write(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})})+'\0',error=>{
   if(error){pending.delete(id);clearTimeout(timer);reject(Error('Chrome pipe closed: '+method))}
  })
 })
}
const waitUntil=async(probe,reason,timeout=15000)=>{const end=Date.now()+timeout
 do{const result=await probe();if(result)return result;await wait(35)}while(Date.now()<end)
 throw Error('Timed out: '+reason)
}
try{
 const report=await build({stdin:{sourcefile:'renderer-dom-fixture.mjs',resolveDir:root,contents:`
import {runSimulatorRuleRenderCases} from './tests/simulator-rule-notes.browser-cases.mjs'
const out=document.getElementById('receipt'),fixture=document.getElementById('fixture')
try {const result=runSimulatorRuleRenderCases(fixture);fixture.replaceChildren();out.textContent=JSON.stringify({status:'PASS',...result})}
catch(e){fixture.replaceChildren();out.textContent=JSON.stringify({status:'FAIL',message:String(e?.message??e)})}
`},bundle:true,format:'iife',platform:'browser',write:false,logLevel:'warning'})
 const script=report.outputFiles[0].contents
 // The only actual document/script are synthetic in-memory fixtures on one loopback authority.
 site=createServer((req,res)=>{
  const end=(status,type,body)=>res.writeHead(status,{'Cache-Control':'no-store','Content-Security-Policy':csp,'X-Content-Type-Options':'nosniff','Content-Type':type}).end(body)
  if(req.method!=='GET'||req.headers.host!==authority||!allow.has(req.url)){forbidden.add(String(req.url));return end(403,'text/plain','Local fixture only')}
  served.add(req.url)
  if(req.url==='/fixture.html')return end(200,'text/html; charset=utf-8',html)
  if(req.url==='/fixture.js')return end(200,'application/javascript; charset=utf-8',script)
  return end(204,'text/plain','')
 })
 site.on('clientError',(error,socket)=>{rememberSocketError('fixture client')(error);socket.destroy()})
 const port=await listenLocal(site,'fixture');authority='127.0.0.1:'+port;origin='http://'+authority
 // No HTTP or CONNECT branch opens a remote socket or resolves an outside host.
 proxy=createServer((req,res)=>{if(req.headers.host===canary)proxyProof=true;res.writeHead(403,{Connection:'close'}).end()})
 proxy.on('connect',(req,socket)=>{
  if(req.url===canary+':443'||req.url===canary)proxyProof=true
  socket.on('error',rememberSocketError('deny proxy socket'))
  socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n')
 })
 proxy.on('upgrade',(_req,socket)=>socket.destroy())
 proxy.on('clientError',(error,socket)=>{rememberSocketError('deny proxy client')(error);socket.destroy()})
 const proxyPort=await listenLocal(proxy,'deny proxy')
 const version=spawnSync(chrome,['--version'],{env,encoding:'utf8',timeout:10000});assert.equal(version.status,0,version.stderr||version.error?.message)
 browser=spawn(chrome,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--use-mock-keychain',
  '--disable-sync','--disable-extensions','--disable-background-networking','--disable-breakpad','--disable-default-apps','--disable-component-update','--disable-quic',
  '--force-webrtc-ip-handling-policy=disable_non_proxied_udp','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
  '--proxy-server=http://127.0.0.1:'+proxyPort,'--proxy-bypass-list=<-loopback>;'+authority,
  '--remote-debugging-pipe','--user-data-dir='+profile,'about:blank'],{env,detached:true,stdio:['ignore','ignore','ignore','pipe','pipe']})
 record('child created',lifecycleState())
 browser.once('spawn',()=>record('child spawn',lifecycleState()))
 browser.once('exit',(code,signal)=>{
  browserProcessExit={code,signal}
  record('child exit',{code,signal,state:lifecycleState()})
 })
 browser.on('error',error=>record('child error',{code:safeErrorCode(error)}))
 browserClosed=new Promise(resolve=>browser.once('close',(code,signal)=>{
  browserExit={code,signal}
  record('child close',{code,signal,state:lifecycleState()})
  for(const p of pending.values()){clearTimeout(p.timer);p.reject(chromeExited)}pending.clear()
  resolve(browserExit)
 }));browser.on('error',rememberSocketError('Chrome process'))
 const rpc=installPipe(browser),{product}=await rpc('Browser.getVersion')
 const attach=async id=>(await rpc('Target.attachToTarget',{targetId:id,flatten:true})).sessionId
 // Prove the browser's reserved synthetic request reaches the local deny-only proxy, which cannot forward it.
 const guardTarget=(await rpc('Target.createTarget',{url:'about:blank'})).targetId
 await rpc('Page.navigate',{url:'https://'+canary+'/'},await attach(guardTarget)).catch(()=>{})
 await waitUntil(()=>proxyProof,'Chrome external-proxy guard',4000)
 await rpc('Target.closeTarget',{targetId:guardTarget})
 const target=(await rpc('Target.createTarget',{url:'about:blank'})).targetId,session=await attach(target)
 subscribers.add(row=>{
  if(row.sessionId!==session)return
  if(row.method==='Network.requestWillBeSent'){
   const url=row.params.request.url
   if(/^https?:/.test(url)&&!url.startsWith(origin+'/'))outside.add(url)
   if(url.startsWith(origin+'/'))requests.add(new URL(url).pathname)
  }
  if(row.method==='Network.responseReceived'&&row.params.response.url===origin+'/fixture.html')
   fixtureCsp=Object.entries(row.params.response.headers).find(([name])=>name.toLowerCase()==='content-security-policy')?.[1]??null
 })
 await rpc('Network.enable',{},session);await rpc('Page.enable',{},session)
 await rpc('Page.navigate',{url:origin+'/fixture.html'},session)
 const evalJs=async expression=>{const out=await rpc('Runtime.evaluate',{expression,returnByValue:true},session);assert.ok(!out.exceptionDetails,'Actual renderer evaluation failed');return out.result?.value}
 const text=await waitUntil(async()=>{const v=await evalJs('document.getElementById("receipt")?.textContent');return v&&v!=='PENDING'?v:null},'actual renderer receipt',15000)
 const result=JSON.parse(text);assert.equal(result.status,'PASS',result.message);assert.deepEqual(result.results.map(r=>r.locale),['zh','en','de'])
 assert.equal(result.checks,167+1+3*(18*2+1+2+4+1+3+2)+3*10+3*10+3*10+3*10+3*12,'all incumbent 167 plus 148 new locale/source/Murphy/Progress DOM assertions plus 30 WL-449 low-star Knight\'s Spirit assertions plus 30 WL-404 low-star Lightning Chain assertions plus 30 WL-414 low-star Inferno Blaze assertions plus 30 WL-402 low-star Weakness Targeting assertions plus 36 WL-409 low-star Steel Barrage assertions must execute')
 assert.deepEqual(await evalJs('Array.from(document.scripts,s=>s.src)'),[origin+'/fixture.js'])
 assert.equal(fixtureCsp,csp,'actual document must use script-only local CSP')
 for(const path of ['/fixture.html','/fixture.js'])assert.ok(served.has(path)&&requests.has(path),'Missing ordinary fixture request '+path)
 assert.ok([...requests].every(path=>allow.has(path)));assert.equal(outside.size,0,'Unexpected outside app request');assert.equal(forbidden.size,0,'Unexpected local route')
 assert.ok(proxyProof);assert.deepEqual(socketErrors,[],'Local browser transport error')
 assert.equal(browserExit,null,'Chrome exited before the requested close')
 // Browser.close may close the transport before its RPC reply. Accept only the
 // exact process-close event here, and still require an observed clean exit.
 record('Browser.close request',lifecycleState())
 let closeAck=false
 try{await rpc('Browser.close',{},undefined,5000);closeAck=true;record('Browser.close RPC fulfilled',lifecycleState())}
 catch(error){
  record('Browser.close RPC rejected',{exactProcessClose:error===chromeExited,code:safeErrorCode(error),state:lifecycleState()})
  if(error!==chromeExited)throw error
 }
 if(closeAck){
  // The acknowledged shutdown is the final command; no outstanding writes
  // are allowed. Gracefully half-close only our own idle CDP write stream.
  // Leave the read stream active for Chrome's natural EOF and child close.
  assert.equal(pending.size,0,'Pending CDP commands after Browser.close')
  const writer=browser.stdio[3]
  if(!writer.destroyed&&!writer.writableEnded){
   record('fd3 graceful end request',lifecycleState());writer.end()
  }
 }
 const closeObservation=await within(browserClosed,5000)
 record('post-RPC close observation',{observation:closeObservation,state:lifecycleState()})
 assert.deepEqual(closeObservation,{code:0,signal:null},'Chrome did not close naturally with exit code 0')
 assert.deepEqual(browserProcessExit,{code:0,signal:null},'Chrome process did not exit naturally with exit code 0')
 receipt={ok:true,browser:version.stdout.trim(),product,...result}
} finally {
 record('cleanup begin',lifecycleState())
 try{
 for(const p of pending.values())clearTimeout(p.timer)
 if(browser?.pid&&!browserExit){
  await within(browserClosed,700)
  if(!browserExit){
   forcedTeardown=true
   record('cleanup TERM request',lifecycleState())
   try{process.kill(-browser.pid,'SIGTERM')}catch(error){rememberSocketError('Chrome TERM')(error)}
   await within(browserClosed,700)
  }
  if(!browserExit){
   forcedTeardown=true
   record('cleanup KILL request',lifecycleState())
   try{process.kill(-browser.pid,'SIGKILL')}catch(error){rememberSocketError('Chrome KILL')(error)}
   assert.ok(await within(browserClosed,3000),'Chrome did not stop')
  }
 }
 await Promise.all([stopServer(site),stopServer(proxy)])
 if(browser?.pid)await wait(950)
 rmSync(scratch,{recursive:true,force:true,maxRetries:3})
 }finally{
  record('cleanup end',lifecycleState())
  console.error(JSON.stringify({diagnostic:'WL508 private CDP close lifecycle',events:lifecycle}))
 }
}
// A DOM result is not a successful gate until all browser/server teardown
// checks have finished. Late transport/server/route failures remain failures.
assert.ok(receipt);assert.equal(forcedTeardown,false,'Forced cleanup cannot pass')
assert.deepEqual(browserExit,{code:0,signal:null},'Chrome did not close cleanly')
assert.deepEqual(browserProcessExit,{code:0,signal:null},'Chrome process did not exit cleanly')
assert.deepEqual(socketErrors,[],'Local browser or server transport error')
assert.ok([...requests].every(path=>allow.has(path)));assert.equal(outside.size,0,'Unexpected outside app request');assert.equal(forbidden.size,0,'Unexpected local route')
assert.ok(proxyProof);assert.equal(fixtureCsp,csp,'actual document must use script-only local CSP')
for(const path of ['/fixture.html','/fixture.js'])assert.ok(served.has(path)&&requests.has(path),'Missing ordinary fixture request '+path)
console.log(JSON.stringify({...receipt,browserProcessExit,browserExit,network:{browserDenyProxyProven:proxyProof,appExternalRequests:outside.size,forbiddenLocalRoutes:forbidden.size,scriptOnlyLocalCsp:fixtureCsp===csp,localRequests:[...requests]}}))
