// Run from the checkout: node tests/sim41-browser.smoke.mjs [--screenshot]
// Synthetic browser acceptance only. No inputs, reports, production endpoints,
// installs, personal profile, or checkout build outputs.
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { cpSync, existsSync, lstatSync, mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as wait } from 'node:timers/promises'

const wantsScreenshot = process.argv[2] === '--screenshot' && process.argv.length === 3
assert.ok(process.argv.length === 2 || wantsScreenshot, 'Only the fixed --screenshot option is accepted')
const root = fileURLToPath(new URL('../', import.meta.url))
const chrome = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'
].find(existsSync)
assert.ok(chrome && existsSync(join(root, 'src/sim41.js')), 'V4.1 source and installed Chrome/Chromium are required')
const scratch = mkdtempSync(join(tmpdir(), 'warlog-sim41-browser-'))
const profile = join(scratch, 'chrome')
const pathAllowlist = new Set(['/', '/progress', '/app.js', '/players', '/model', '/favicon.ico'])
const localPaths = new Set(), forbiddenLocal = new Set(), appOutside = new Set()
const canary = 'network-isolation.test'
let proxyProof = false
let browser, browserClosed, site, proxy, origin = '', authority = '', stage = 'private synthetic build'
const pending = new Map(), subscribers = new Set()

function listenLocal(server) {
  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => resolve(server.address().port))
  })
}
async function stopServer(server) {
  if (!server?.listening) return
  const stopped = new Promise(resolve => server.close(resolve))
  server.closeAllConnections()
  await stopped
}
const csp = "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-src 'none'; object-src 'none'"
const FIXTURE_MODEL_ID = 'synthetic-fit-v4-smoke'
const { builtinModel4 } = await import('../src/sim4.js')
const fixtureModel = { ...builtinModel4, id: FIXTURE_MODEL_ID }
const fixtureNames = ['Synthetic cache A', 'Synthetic cache B']
const heroes = [
  [[50017, 'DVA', [501755, 501765]], [50013, 'McGregor', [501345, 501355]],
    [50008, 'Marshall', [500845]], [50006, 'Murphy', [500645]], [50019, 'Carlie', [501905]]],
  [[50007, 'Kimberly', [500745]], [50015, 'Mason', [501545]], [50020, 'Ivy', [502005]],
    [50016, 'Tesla', [501645]], [50014, 'Swift', [501445]]]
]
const fixtures = fixtureNames.map((name, side) => ({
  v: 1, name, side, server: 98765, reportId: side ? '1000000000000000002' : '1000000000000000001',
  power: 8100000 + side * 20000, soldiers: 2500, maxSoldierCount: 2500, drone: 0, gorilla: null,
  heroes: heroes[side].map(([id, name, skillIds], slot) => ({
    id, name, level: 150, hp: 1250000 + slot * 45000, soldiers: 500, gear: [],
    skills: skillIds.map((skillId, k) => ({ skillId, skillLv: 30, slot: k + 1 })),
    effects: [{ effectId: 50015, value: 32000 + slot * 1250 },
      ...(id === 50017 ? [{ effectId: 75650, value: 0 }] : [])]
  }))
}))
const alphaFixtureName = 'Synthetic Alpha DVA'
fixtures.push({ ...fixtures[0], name: alphaFixtureName, reportId: '1000000000000000003',
  heroes: fixtures[0].heroes.map(hero => ({ ...hero, effects: hero.effects.filter(e => e.effectId !== 75650) }))
})
const h=(id,skill)=>({id,name:'Fixture '+id,level:150,hp:7e6,soldiers:500,gear:[],effects:[{effectId:50015,value:20e3}],
 skills:skill?[{skillId:skill,skillLv:37,slot:2}]:[]});
const custom=(name,id,ids,skill)=>({...fixtures[0],name,reportId:id,heroes:ids.map(x=>h(x,x===50007?skill:0)),power:8100000});
fixtures.push(custom('Williams rear fixture','1000000000000000004',[50022,50015,50007,50017,50006],500755));
fixtures.push(custom('Williams front fixture','1000000000000000005',[50007,50015,50022,50017,50006],500755));
fixtures.push(custom('Williams team fixture','1000000000000000006',[50022,50015,50007,50017,50006],500775));
const api = key => JSON.stringify(key === '/players'
  ? { v: 1, mode: 'rows', players: [] }
  : { v: 1, model: fixtureModel, id: FIXTURE_MODEL_ID, metrics: null })
const failProxy = (host, socket) => {
  if (host === canary + ':443' || host === canary) proxyProof = true
  socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n')
}
function installPipe(process) {
  let seq = 0, buf = ''
  const writer = process.stdio[3], reader = process.stdio[4]
  writer.on('error', () => {})
  reader.setEncoding('utf8')
  reader.on('data', chunk => {
    buf += chunk
    let at
    while ((at = buf.indexOf('\0')) >= 0) {
      const row = JSON.parse(buf.slice(0, at))
      buf = buf.slice(at + 1)
      if (row.id) {
        const receipt = pending.get(row.id)
        if (!receipt) continue
        pending.delete(row.id); clearTimeout(receipt.timer)
        if (row.error) receipt.reject(Error(receipt.method + ': ' + row.error.message))
        else receipt.resolve(row.result)
      } else {
        for (const listener of subscribers) listener(row)
      }
    }
  })
  return (method, params = {}, sessionId, timeout = 10000) => new Promise((resolve, reject) => {
    const id = ++seq
    const timer = setTimeout(() => {
      pending.delete(id)
      reject(Error('Chrome command timeout: ' + method))
    }, timeout)
    pending.set(id, { method, timer, reject, resolve })
    writer.write(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }) + '\0', error => {
      if (!error) return
      pending.delete(id); clearTimeout(timer); reject(Error('Chrome pipe closed: ' + method))
    })
  })
}
const waitUntil = async (probe, reason, deadline = 15000) => {
  const end = Date.now() + deadline
  do {
    const value = await probe()
    if (value) return value
    await wait(35)
  } while (Date.now() < end)
  throw Error('Timed out: ' + reason)
}

try {
  cpSync(join(root, 'src'), join(scratch, 'src'), { recursive: true, filter(path) {
    return !['.build', 'backup.js', 'sample445.js', 'sample520.js'].includes(basename(path)) && !lstatSync(path).isSymbolicLink()
  } })
  // Do not seed, read, copy, or bundle even backup reports.
  writeFileSync(join(scratch, 'src/backup.js'), 'export const backup = Object.freeze({})\n')
  mkdirSync(join(scratch, 'scripts'))
  cpSync(join(root, 'scripts/build.mjs'), join(scratch, 'scripts/build.mjs'))
  cpSync(join(root, 'package.json'), join(scratch, 'package.json'))
  symlinkSync(join(root, 'node_modules'), join(scratch, 'node_modules'), 'dir')
  const built = spawnSync(process.execPath, ['scripts/build.mjs', '--worker'], {
    cwd: scratch, env: { PATH: process.env.PATH ?? '/usr/bin:/bin', HOME: scratch }, encoding: 'utf8', timeout: 35000
  })
  assert.equal(built.status, 0, built.stderr || built.error?.message || 'Isolated build failed')
  assert.match(built.stdout,/for Cloudflare Workers/);
  const bundle = readFileSync(join(scratch, 'src/.build/client.txt'))
  const template = readFileSync(join(scratch, 'src/page.html'), 'utf8')
  const appTag = /<script src="\/app\.js\?v=\d+"><\/script>/
  assert.ok(appTag.test(template), 'Fixture could not insert empty-library bootstrap before app.js')
  // Exercise the real legacy-cache migration into IndexedDB. The empty mock
  // server library in rows mode does not delete these browser-only squads.
  const seededCache = JSON.stringify(JSON.stringify({ v: 1, players: fixtures }))
  const html = template.replace(appTag, match =>
    '<script>localStorage.setItem("warlog.players.seeded","1");' +
    'if(!localStorage.getItem("warLang"))localStorage.setItem("warLang","en");' +
    'if(!sessionStorage.getItem("sim41.fixture.seeded")){' +
    'localStorage.setItem("warlog.players.v1",' + seededCache + ');sessionStorage.setItem("sim41.fixture.seeded","1");}</script>' + match)

  stage = 'loopback allowlist and deny-only proxy'
  site = createServer((req, res) => {
    const end = (status, type, body) => res.writeHead(status, {
      'Cache-Control': 'no-store', 'Content-Security-Policy': csp,
      'X-Content-Type-Options': 'nosniff', 'Content-Type': type
    }).end(body)
    if (req.headers.host !== authority || req.method !== 'GET' || !req.url?.startsWith('/') || req.url.startsWith('//'))
      return end(403, 'text/plain', 'Local fixture only')
    const path = new URL(req.url, origin).pathname
    if (!pathAllowlist.has(path)) {
      forbiddenLocal.add(path)
      return end(403, 'text/plain', 'Fixture does not serve this route')
    }
    localPaths.add(path)
    if (path === '/' || path === '/progress') return end(200, 'text/html; charset=utf-8', html)
    if (path === '/app.js') return end(200, 'application/javascript; charset=utf-8', bundle)
    if (path === '/favicon.ico') return end(204, 'text/plain', '')
    return end(200, 'application/json', api(path))
  })
  const port = await listenLocal(site)
  authority = '127.0.0.1:' + port; origin = 'http://' + authority
  proxy = createServer((req, res) => {
    if (req.headers.host === canary) proxyProof = true
    res.writeHead(403, { Connection: 'close' }).end()
  })
  proxy.on('connect', (req, socket) => failProxy(req.url, socket))
  proxy.on('upgrade', (_req, socket) => socket.destroy())
  const proxyPort = await listenLocal(proxy)

  stage = 'isolated fresh Chrome'
  browser = spawn(chrome, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--use-mock-keychain',
    '--disable-sync', '--disable-extensions', '--disable-background-networking', '--disable-breakpad',
    '--disable-default-apps', '--disable-component-update', '--disable-quic',
    '--force-webrtc-ip-handling-policy=disable_non_proxied_udp',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
    '--proxy-server=http://127.0.0.1:' + proxyPort,
    '--proxy-bypass-list=<-loopback>;' + authority,
    '--remote-debugging-pipe', '--user-data-dir=' + profile, 'about:blank'
  ], {
    detached: true,
    env: { HOME: scratch, CFFIXED_USER_HOME: scratch, TMPDIR: scratch, PATH: '/usr/bin:/bin', LANG: 'en_US.UTF-8' },
    stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe']
  })
  browserClosed = new Promise(resolve => browser.once('close', resolve))
  browser.on('error', () => {})
  browser.once('close', () => {
    for (const item of pending.values()) { clearTimeout(item.timer); item.reject(Error('Chrome exited')) }
    pending.clear()
  })
  const rpc = installPipe(browser)
  const { product } = await rpc('Browser.getVersion')
  const attach = async targetId => (await rpc('Target.attachToTarget', { targetId, flatten: true })).sessionId
  // A reserved test name, no Internet resolution. The browser must send it only
  // to our loopback deny-only proxy, which cannot forward any connection.
  const isolationTarget = (await rpc('Target.createTarget', { url: 'about:blank' })).targetId
  await rpc('Page.navigate', { url: 'https://' + canary + '/' }, await attach(isolationTarget)).catch(() => {})
  await waitUntil(() => proxyProof, 'Chrome external-proxy guard', 4000)
  await rpc('Target.closeTarget', { targetId: isolationTarget })

  const { targetInfos } = await rpc('Target.getTargets')
  const target = targetInfos.find(row => row.type === 'page' && row.url === 'about:blank')
  assert.ok(target, 'Missing clean fixture tab')
  const session = await attach(target.targetId)
  const send = (method, params) => rpc(method, params, session)
  subscribers.add(row => {
    if (row.sessionId !== session || row.method !== 'Network.requestWillBeSent') return
    const url = row.params.request.url
    if (/^https?:/.test(url) && !url.startsWith(origin + '/')) appOutside.add(url)
  })
  await send('Network.enable', {})
  const evalJs = async expression => {
    const response = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (response.exceptionDetails) throw Error('Fixture page evaluation failed: ' + response.exceptionDetails.exception?.description)
    return response.result.value
  }
  const viewport = (width, height) => send('Emulation.setDeviceMetricsOverride', {
    width, height, screenWidth: width, screenHeight: height, deviceScaleFactor: 1, mobile: width < 600
  })
  // Match browser automation's selectOption: real change handling without
  // depending on a native menu rendered outside the headless page surface.
  const selectValue = (selector, value) => evalJs('(() => {const e=document.querySelector(' + JSON.stringify(selector) + ');' +
    'const v=' + JSON.stringify(value) + ';if(!e||!Array.from(e.options).some(o=>o.value===v))return null;' +
    'e.focus();e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}));return e.value;})()')
  const click = async selector => {
    const box = await evalJs('(() => { const el=document.querySelector(' + JSON.stringify(selector) + ');' +
      'if(!el||el.disabled)return null;el.scrollIntoView({block:"center"});const r=el.getBoundingClientRect();' +
      'const x=r.x+r.width/2,y=r.y+r.height/2;return el.contains(document.elementFromPoint(x,y))?{x,y}:null;})()')
    assert.ok(box, 'Trusted click could not reach ' + selector)
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', clickCount: 1, ...box })
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, ...box })
  }
  const engine = () => evalJs('document.querySelector("#simEngine")?.value')
  const result = () => evalJs('(() => { const s=document.querySelector("[data-sim-engine-result]"),p=document.querySelector(".result-status");' +
     'if(!s||!p)return null;const span=s.querySelector("span");return {label:s.querySelector("b").textContent,scope:span.textContent,scopeHidden:span.hidden,' +
     'stale:getComputedStyle(p).visibility==="visible",progress:document.querySelector("#simProgressBar").value,done:document.querySelector("#simProgress").hidden,' +
     'model:document.querySelector("[data-sim-model-id]")?.textContent}; })()')
  // Check localized headings and the meaning of each stage, not one exact translation.
  const localeCopy = {
    zh: { stages: [/模型|行为|机制/, /阵容|引擎|规则/, /验证|证据|待/, /逐|比较|核对|验证/],
      history: /历史|评估/, v4Only: /仅|只/ },
    en: { stages: [/model|mechanic|behavior/i, /lineup|engine|rules?/i, /validat|evidence|pending/i, /A\/B|compar|check|validat/i],
      history: /historical|previous/i, v4Only: /only/i },
    de: { stages: [/Modell|Mechanik|Verhalten/i, /Aufstellung|Engine|Regel/i, /Prüfung|Belege|Nachweis/i, /A\/B|vergleich|prüf/i],
      history: /Auswertung|historisch/i, v4Only: /nur/i }
  }
  const checkNoOverflow = async width => {
    await evalJs('new Promise(resolve=>requestAnimationFrame(()=>resolve(true)))')
    const size = await evalJs('({viewport:document.documentElement.clientWidth, document:document.documentElement.scrollWidth, body:document.body.scrollWidth})')
    assert.equal(size.viewport, width, 'Unexpected viewport')
    assert.ok(size.document <= width && size.body <= width, 'Horizontal spill: ' + JSON.stringify(size))
    return size.document
  }

  stage = 'Williams cached controls'
  await viewport(1280,900);
  await send('Page.navigate',{url:origin+'/'});
  assert.equal(await waitUntil(engine,'simulator chooser'),'v4');
  await waitUntil(()=>localPaths.has('/players')&&localPaths.has('/model'),'local model/library');
  const pick=async (i,name)=>{
    const selector='#playerSelect'+i;
    const value=await waitUntil(()=>evalJs('Array.from(document.querySelector('+JSON.stringify(selector)+').options).find(o=>o.textContent.startsWith('+JSON.stringify(name+' #')+'))?.value'),'cached '+name);
    assert.equal(await selectValue(selector,value),value);
    await waitUntil(()=>evalJs('document.querySelectorAll("#versus .vside")['+i+'].textContent.includes('+JSON.stringify(name)+')'),'selected '+name);
  };
  await pick(1,fixtureNames[1]);
  assert.equal(await selectValue('#simEngine','v4.1'),'v4.1');
  const cases=[];
  for(const [name,flag] of [['Williams rear fixture',true],['Williams front fixture',false],['Williams team fixture',false]]){
    await pick(0,name);
    stage=name;
    await evalJs('window.__origRandom=Math.random;Math.random=()=>1397/4294967296');
    try{await click('#simRun')}finally{await evalJs('Math.random=window.__origRandom;delete window.__origRandom')}
    const row=await waitUntil(async()=>{const v=await result();return v&&!v.stale&&v.done&&v.progress===1000&&v},name,30000);
    assert.match(row.label,/V4.1 Alpha/);
    assert.equal(row.scope.includes('Iron Will skipped'),flag,row.scope);
    assert.equal(row.model,FIXTURE_MODEL_ID);
    cases.push({name,hasWilliamsExclusion:flag,battles:row.progress});
  }
  assert.equal(await evalJs('localStorage.getItem("warlog.players.v1")'),null);
  await viewport(390,844);
  await click('nav a[href="/progress"]');
  await waitUntil(()=>evalJs('location.pathname==="/progress" && Boolean(document.querySelector("[data-progress-williams-front]"))'), 'Progress');
  const locales=[];
  for(const [lang,regex] of [['en',/front-row heroes/],['zh',/钢铁之心.*前排/],['de',/vorderen Reihe/]]){
    assert.equal(await selectValue('#language',lang),lang);
    const copy=await evalJs('document.querySelector("[data-progress-williams-front]").textContent');
    assert.match(copy,regex);await checkNoOverflow(390);locales.push(lang);
  }
  assert.equal(forbiddenLocal.size,0);
  assert.equal(appOutside.size,0);
  console.log(JSON.stringify({ok:true,workerBuilt:true,cases,progress:locales,noExternal:true,noUnexpectedLocal:true}));

} catch (error) {
  console.error(stage + ': ' + error.message)
  process.exitCode = 1
} finally {
  for (const item of pending.values()) clearTimeout(item.timer)
  if (browser?.pid) {
    await Promise.race([browserClosed, wait(700)])
    if (browser.exitCode === null && browser.signalCode === null) {
      try { process.kill(-browser.pid, 'SIGTERM') } catch {}
      await Promise.race([browserClosed, wait(700)])
    }
    if (browser.exitCode === null && browser.signalCode === null) {
      try { process.kill(-browser.pid, 'SIGKILL') } catch {}
      await browserClosed
    }
  }
  await Promise.all([stopServer(site), stopServer(proxy)])
  // macOS may initialize a final empty ~/Library tree as Chrome helpers exit.
  // Let those writes settle before discarding this run's private temporary home.
  if (browser?.pid) await wait(950)
  rmSync(scratch, { recursive: true, force: true, maxRetries: 3 })
  if (browser?.pid) {
    await wait(300)
    if (existsSync(scratch)) rmSync(scratch, { recursive: true, force: true, maxRetries: 3 })
  }
}
