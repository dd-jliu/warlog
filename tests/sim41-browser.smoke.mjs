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
// Minimal synthetic ordinary report, through the real reader and local library migration.
const { read } = await import('../src/read.js')
const { toPlayer } = await import('../src/players.js')
const v = x => { let n=BigInt(x);const out=[];do{const b=Number(n&127n);n>>=7n;out.push(b|(n?128:0))}while(n);return Buffer.from(out) }
const u = (i,x) => Buffer.concat([v(i*8),v(x)])
const l = (i,...a) => {const b=Buffer.concat(a);return Buffer.concat([v(i*8+2),v(b.length),b])}
const f = (i,x) => {const b=Buffer.alloc(4);b.writeFloatLE(x);return Buffer.concat([v(i*8+5),b])}
const marshalName = 'Synthetic cached Marshall', marshalId = '1000000000000000004'
const marshalBin = Buffer.concat([u(1,marshalId),u(2,8),u(20,8),
  ...[marshalName,'Synthetic wire defender'].map(name=>l(6,l(1,l(2,Buffer.from(name)),u(4,98765)),u(6,8100000),u(14,2500))),
  ...[[50008,50017,50019,50021,50006],[50016,50007,50019,50017,50018]].flat().map((id,k)=>{
    const abilities=k===0?[500825,500845]:k===5?[501645]:[]
    return l(8,u(1,id),u(2,150),u(3,k+1),u(7,1500000),u(9,1500000),u(13,500),u(16,1),l(24,u(1,7),l(2,u(6,500))),
      ...abilities.map((skill,j)=>l(5,u(1,skill),u(2,30),u(3,j+1))),
      l(6,u(1,50015),f(2,k===3?49000:20000+k*1000)))
  })])
const marshalReport = read(marshalBin)
assert.equal(marshalReport.id, marshalId)
const marshalPlayer = toPlayer(marshalReport,0)
for(const hero of marshalPlayer.heroes)delete hero.soldiers // existing UI restoration loads the cached original
fixtures.push(marshalPlayer)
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
  const built = spawnSync(process.execPath, ['scripts/build.mjs', '--static'], {
    cwd: scratch, env: { PATH: process.env.PATH ?? '/usr/bin:/bin', HOME: scratch }, encoding: 'utf8', timeout: 35000
  })
  assert.equal(built.status, 0, built.stderr || built.error?.message || 'Isolated build failed')
  const bundle = readFileSync(join(scratch, 'src/.build/client.txt'))
  const template = readFileSync(join(scratch, 'src/page.html'), 'utf8')
  const appTag = /<script src="\/app\.js\?v=\d+"><\/script>/
  assert.ok(appTag.test(template), 'Fixture could not insert empty-library bootstrap before app.js')
  // Exercise the real legacy-cache migration into IndexedDB. The empty mock
  // server library in rows mode does not delete these browser-only squads.
  const seededCache = JSON.stringify(JSON.stringify({ v: 1, players: fixtures }))
  const seededReports = JSON.stringify(JSON.stringify({reports:[{ id:marshalId,side:0,at:1,bin:marshalBin.toString('base64') }]}))
  const html = template.replace(appTag, match =>
    '<script>localStorage.setItem("warlog.players.seeded","1");' +
    'if(!localStorage.getItem("warLang"))localStorage.setItem("warLang","en");' +
    'if(!sessionStorage.getItem("sim41.fixture.seeded")){' +
    'localStorage.setItem("warlog.players.v1",' + seededCache + ');localStorage.setItem("warlog.reports.v1",' + seededReports + ');sessionStorage.setItem("sim41.fixture.seeded","1");}</script>' + match)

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
  const supportCopy = {
    zh: { heading: '部分支持与已知限制', drone: /已支持的无人机技能伤害和增益/, untargetable: /无人机不会被选为攻击目标/,
      progressGorilla: /猩猩带兵入场、可以承伤，但还不会造成伤害/, simulatorGorilla: /猩猩带战报里的生命与士兵入场，只承伤、不施放技能/ },
    en: { heading: 'Partial support and known limits', drone: /damage and buffs from supported drone skills/, untargetable: /the drone cannot be targeted/,
      progressGorilla: /The Gorilla brings troops and can take damage, but does not deal damage/, simulatorGorilla: /the Gorilla .* only takes damage, it casts nothing/ },
    de: { heading: 'Teilweise unterstützt und bekannte Grenzen', drone: /Schaden und Buffs unterstützter Drohnenfähigkeiten/, untargetable: /die Drohne kann nicht als Ziel gewählt werden/,
      progressGorilla: /Der Gorilla bringt Truppen mit und kann Schaden nehmen, teilt in der Simulation aber keinen Schaden aus/, simulatorGorilla: /der Gorilla .* nimmt nur Schaden, er setzt keine Fähigkeit ein/ }
  }
  const checkNoOverflow = async width => {
    await evalJs('new Promise(resolve=>requestAnimationFrame(()=>resolve(true)))')
    const size = await evalJs('({viewport:document.documentElement.clientWidth, document:document.documentElement.scrollWidth, body:document.body.scrollWidth})')
    assert.equal(size.viewport, width, 'Unexpected viewport')
    assert.ok(size.document <= width && size.body <= width, 'Horizontal spill: ' + JSON.stringify(size))
    return size.document
  }

  stage = 'V4 default simulator'
  await viewport(1280, 900)
  await send('Page.navigate', { url: origin + '/' })
  assert.equal(await waitUntil(engine, 'initial Simulator chooser'), 'v4')
  assert.equal(await evalJs('document.querySelector("#simRun").disabled'), true)
  assert.equal(await evalJs('document.querySelector("#simEngineHint").hidden'), true)
  await waitUntil(() => localPaths.has('/players') && localPaths.has('/model'), 'local synthetic model and no remote player library')
  // An HTTP request alone does not mean model fetch+JSON handling has finished.
  // Read the model receipt on the real Progress route, then return via its SPA nav.
  await click('nav a[href="/progress"]')
  await waitUntil(() => evalJs('location.pathname==="/progress" && Array.from(document.querySelectorAll("main li span[translate=no]"))' +
    '.some(e=>e.textContent===' + JSON.stringify(FIXTURE_MODEL_ID) + ')'), 'ready synthetic model is displayed on Progress')
  await click('nav a[href="/"]')
  assert.equal(await waitUntil(engine, 'return to Simulator after model load'), 'v4')
  await checkNoOverflow(1280)
  const trials = []
  const run = async (version, demo, title) => {
    stage = version + ' ' + title + ' 1,000-battle demo'
    await evalJs('(() => { const w=window;w.__engineObserver?.disconnect();w.__testCounts=[];' +
      'const p=document.querySelector("#simProgress"),b=document.querySelector("#simProgressBar");' +
      'const o=new MutationObserver(()=>{const n=b.value;if((!p.hidden||n===1000)&&w.__testCounts.at(-1)!==n)w.__testCounts.push(n)});'+
      'o.observe(p,{attributes:true,attributeFilter:["hidden"]});o.observe(b,{attributes:true,attributeFilter:["value"]});w.__engineObserver=o;return true;})()')
    await click('[data-engine-demo="' + demo + '"]')
    const wanted = version === 'v4' ? 'V4 · ' : 'V4.1 Alpha · '
    const row = await waitUntil(async () => {
      const item = await result()
      return item && item.label.startsWith(wanted) && item.label.endsWith('(' + title + ')') &&
        !item.stale && item.done && item.progress === 1000 && item
    }, stage, 25000)
    assert.equal(await engine(), version)
    assert.equal(row.model, builtinModel4.id, 'Built-in demos must keep their fixed parameter preset despite a mock active fit')
    assert.equal(row.scopeHidden, version === 'v4')
    if (version === 'v4.1') {
      assert.match(row.scope, /opening|first|timing/i)
      assert.ok(row.scope.includes(title), 'The result scope must name the affected demo hero')
    }
    const counts = await evalJs('window.__testCounts')
    assert.equal(counts.at(-1), 1000, 'Progress did not actually reach 1,000')
    assert.ok(counts.every((n, k) => !k || n > counts[k - 1]), 'Observed progress did not increase monotonically')
    trials.push({ version, demo, completed: row.progress, progressUpdates: counts.length, effectiveVersion: row.label.split(' · ')[0], model: row.model })
  }
  await run('v4', 'dva', 'DVA')
  await run('v4', 'mcgregor', 'McGregor')
  stage = 'stock result stays stock after switching'
  const stockLabel = (await result()).label
  await selectValue('#simEngine', 'v4.1')
  assert.equal(await engine(), 'v4.1')
  let previous = await result()
  assert.equal(previous.label, stockLabel)
  assert.equal(previous.stale, true)
  assert.equal(await evalJs('document.querySelector("#simEngineHint").hidden'), false)
  assert.match(await evalJs('document.querySelector("#simEngineHint").textContent'), /V4\.1.*(?:lineup|eligible|selected engine)/i)

  await run('v4.1', 'dva', 'DVA')
  if (wantsScreenshot) {
    stage = 'synthetic mobile screenshot'
    await viewport(390, 844)
    await selectValue('#language', 'zh')
    await evalJs('window.scrollTo(0,0); new Promise(resolve=>requestAnimationFrame(()=>resolve(true)))')
    assert.deepEqual(await evalJs('Array.from(document.querySelectorAll(".sim-picker select"),e=>e.value)'), ['', ''])
    const shown = await result()
    assert.ok(shown.label.startsWith('V4.1') && shown.label.endsWith('(DVA)') && shown.done && !shown.stale)
    await checkNoOverflow(390)
    const { data } = await send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false })
    const png = Buffer.from(data, 'base64')
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
    assert.equal(png.readUInt32BE(16), 390)
    const path = join(mkdtempSync(join(tmpdir(), 'warlog-sim41-shot-')), 'simulator-v41-dva-390.png')
    writeFileSync(path, png, { mode: 0o600 })
    console.log(JSON.stringify({ screenshotPath: path, width: 390, height: png.readUInt32BE(20), engine: 'V4.1', fixture: 'synthetic DVA' }))
    await viewport(1280, 900)
    await selectValue('#language', 'en')
  }
  await run('v4.1', 'mcgregor', 'McGregor')
  stage = 'experimental result stays historical after switching back'
  const experimentLabel = (await result()).label
  await selectValue('#simEngine', 'v4')
  assert.equal(await engine(), 'v4')
  previous = await result()
  assert.equal(previous.label, experimentLabel)
  assert.equal(previous.stale, true)
  assert.equal(await evalJs('document.querySelector("#simEngineHint").hidden'), true)

  stage = 'choosing two actual cached synthetic players'
  assert.deepEqual(await evalJs('Array.from(document.querySelectorAll(".sim-picker select"),e=>e.value)'), ['', ''])
  for (const [i, name] of fixtureNames.entries()) {
    const selector = '#playerSelect' + i
    const option = await waitUntil(() => evalJs('Array.from(document.querySelector(' + JSON.stringify(selector) + ').options)' +
      '.find(o=>o.textContent.startsWith(' + JSON.stringify(name + ' #') + '))?.value'), 'cached synthetic player in selector ' + i)
    assert.equal(await selectValue(selector, option), option)
    await waitUntil(() => evalJs('document.querySelectorAll("#versus .vside")[' + i + '].textContent.includes(' + JSON.stringify(name) + ')'),
      'cached synthetic player selected ' + i)
  }
  assert.equal(await evalJs('document.querySelector("#simRun").disabled'), false)
  assert.equal(await evalJs('localStorage.getItem("warlog.players.v1")'), null, 'The fixture should have migrated into the real cache')
  const ordinary = []
  const regular = async (version, expectDva = false, expectMarshall = false) => {
    stage = version + ' selected cached players 1,000-battle run'
    // Mock only the trusted click's initial seed draw. CDP returns after the
    // real handler starts; restore immediately, before reading any result.
    await evalJs('(() => {window.__smokeSeedReads=0;const original=Math.random;' +
      'window.__smokeRestoreSeed=()=>{Math.random=original;delete window.__smokeRestoreSeed};' +
      'Math.random=()=>{window.__smokeSeedReads++;return 1397/4294967296};return true;})()')
    try { await click('#simRun') } finally { await evalJs('window.__smokeRestoreSeed?.()') }
    const wanted = version === 'v4' ? /^V4(?:$|[ ·(])/ : /^V4\.1(?:$|[ ·(])/
    const row = await waitUntil(async () => {
      const item = await result()
      return item && wanted.test(item.label) && !item.stale && item.done && item.progress === 1000 && item
    }, stage, 25000)
    assert.equal(await engine(), version)
    assert.equal(await evalJs('window.__smokeSeedReads'), 1)
    assert.equal(row.model, FIXTURE_MODEL_ID)
    assert.equal(row.scopeHidden, version === 'v4')
    if (version === 'v4.1') {
      if (expectDva) {
        assert.match(row.label, /^V4\.1 Alpha(?: · |$)/i)
        assert.match(row.scope, /(?:timing|first|opening).*DVA/i)
        assert.match(row.scope, /assum.*(?:attack.speed|speed bonus)/i, 'Missing the saved-opening-speed assumption')
      } else if (expectMarshall) {
        assert.match(row.scope, /Marshall.*Rapid Start.*highest.attack/i)
      } else {
        assert.match(row.scope, /(?:no.*(?:rules?|changes?).*(?:applied|changed)|nothing changed)/i,
          'An ordinary V4.1 result with explicit speed must say no experiment changed this run')
      }
      assert.doesNotMatch(row.scope, /\bfall(?:s|back|s back)?\b|\bused V4(?:[ .:]|$)/i)
    }
    const stats = await evalJs('(() => {const e=document.querySelector("#result"); const row=e.querySelector(".result .score").parentElement;' +
      'return {score:row.textContent,modelLine:e.querySelector(".result > .pair small").textContent,' +
      'stats:[...e.querySelectorAll(".gs .gs-body")].map(el=>[el.querySelector("b").textContent,el.querySelector("i").style.width])};})()')
    assert.equal(stats.stats.length, 20, 'Missing the ten heroes’ damage/damage-taken statistics')
    assert.ok(stats.stats.some(([_, bar]) => Number.parseFloat(bar) > 0), 'Synthetic fixture did not exercise nonzero damage')
    ordinary.push({ version, completed: row.progress, effectiveVersion: row.label.split(' · ')[0], model: row.model, stats })
  }
  await regular('v4')
  const selectedStock = (await result()).label
  assert.equal(await selectValue('#simEngine', 'v4.1'), 'v4.1')
  previous = await result()
  assert.equal(previous.label, selectedStock)
  assert.equal(previous.stale, true)
  await regular('v4.1')
  assert.deepEqual(ordinary[0].stats, ordinary[1].stats, 'Same saved army, fixed seed and parameters must produce identical displayed stats when no V4.1 rule changes')
  const acceptedOrdinary = ordinary.map(({ stats, ...receipt }) => receipt)

  stage = 'ordinary DVA Alpha assumption'
  const alphaOption = await waitUntil(() => evalJs('Array.from(document.querySelector("#playerSelect0").options)' +
    '.find(o=>o.textContent.startsWith(' + JSON.stringify(alphaFixtureName + ' #') + '))?.value'), 'ordinary Alpha fixture')
  assert.equal(await selectValue('#playerSelect0', alphaOption), alphaOption)
  await waitUntil(() => evalJs('document.querySelector("#versus .vside").textContent.includes(' + JSON.stringify(alphaFixtureName) + ')'),
    'ordinary Alpha fixture selected')
  await regular('v4.1', true)
  const ordinaryAlpha = ordinary.at(-1)

  stage = 'ordinary Marshall from original IndexedDB BIN'
  const marshalOption = await waitUntil(() => evalJs('Array.from(document.querySelector("#playerSelect0").options)' +
    '.find(o=>o.textContent.startsWith(' + JSON.stringify(marshalName + ' #') + '))?.value'), 'ordinary Marshall cached fixture')
  assert.equal(await selectValue('#playerSelect0', marshalOption), marshalOption)
  await waitUntil(() => evalJs('document.querySelector("#versus .vside").textContent.includes(' + JSON.stringify(marshalName) + ')'),
    'ordinary Marshall fixture selected')
  await regular('v4.1', false, true)
  assert.equal(await evalJs('localStorage.getItem("warlog.reports.v1")'), null, 'Original reports migrated to IndexedDB')

  stage = 'localized Simulator support assumptions'
  await click('details.sim-assumptions summary')
  for (const [lang, expected] of Object.entries(supportCopy)) {
    assert.equal(await selectValue('#language', lang), lang)
    const assumptions = await evalJs('document.querySelector("details.sim-assumptions[open] > p")?.textContent')
    assert.match(assumptions, expected.drone, 'Simulator drone damage: ' + lang)
    assert.match(assumptions, expected.untargetable, 'Simulator drone targeting: ' + lang)
    assert.match(assumptions, expected.simulatorGorilla, 'Simulator Gorilla damage: ' + lang)
  }
  assert.equal(await selectValue('#language', 'en'), 'en')
  await click('details.sim-assumptions summary')
  stage = 'narrow Simulator and Progress'
  await viewport(390, 844)
  const narrowSimulator = await checkNoOverflow(390)
  await click('nav a[href="/progress"]')
  const progress = 'document.querySelector("#progress-engine-versions")'
  await waitUntil(() => evalJs('location.pathname==="/progress" && Boolean(' + progress + ')'), 'navigating to Progress')
  const locales = []
  for (const [lang, expected] of Object.entries(localeCopy)) {
    assert.equal(await selectValue('#language', lang), lang)
    const row = await evalJs('(() => {const e=' + progress + ';return {lang:e.lang,title:e.querySelector("h2").textContent,' +
      'copy:e.textContent,history:e.lastElementChild.textContent,stages:[...e.querySelectorAll("li[data-progress-stage]")]' +
      '.map(li=>({key:li.dataset.progressStage,copy:li.textContent}))};})()')
    assert.equal(row.lang, lang)
    assert.match(row.title, /V4\.1/)
    assert.match(row.copy, /Alpha|实验版|experimental|experimentell/i)
    assert.deepEqual(row.stages.map(stage => stage.key), ['goal', 'done', 'developing', 'plan'])
    row.stages.forEach((stage, i) => assert.match(stage.copy, expected.stages[i]))
    assert.match(row.history, expected.history)
    assert.match(row.history, expected.v4Only)
    assert.match(row.history, /V4(?!\.1)/)
    const expectedSupport = supportCopy[lang]
    const notes = await evalJs('(() => { const header = [...document.querySelectorAll("main section.card > h2")]' +
      '.find(el => el.textContent === ' + JSON.stringify(expectedSupport.heading) + ');' +
      'return header && [...header.parentElement.querySelectorAll("li")].map(el => el.textContent); })()')
    assert.ok(notes, 'Progress retains the known limits section: ' + lang)
    const supportNotes = notes.filter(text => expectedSupport.drone.test(text))
    assert.equal(supportNotes.length, 1, 'Progress drone damage: ' + lang)
    assert.match(supportNotes[0], expectedSupport.untargetable, 'Progress drone targeting: ' + lang)
    assert.match(supportNotes[0], expectedSupport.progressGorilla, 'Progress Gorilla damage: ' + lang)
    locales.push({ lang, documentWidth: await checkNoOverflow(390) })
  }
  await send('Page.navigate', { url: origin + '/progress' })
  await waitUntil(() => evalJs(progress + '?.lang === "de"'), 'direct /progress reload with localization')
  await checkNoOverflow(390)

  stage = 'synthetic-only request receipts'
  assert.equal(forbiddenLocal.size, 0, 'The fixture unexpectedly tried a non-allowlisted local route')
  assert.equal(appOutside.size, 0, 'The app unexpectedly tried to request a nonlocal URL')
  assert.ok(localPaths.has('/progress'), 'Direct /progress did not load from the loopback fixture')
  console.log(JSON.stringify({ ok: true, browser: product, fixture: 'synthetic demos and migrated cached players; backup excluded; no real reports',
    network: { browserDenyProxyProven: proxyProof, appExternalRequests: appOutside.size, forbiddenLocalRoutes: forbiddenLocal.size },
    trials, ordinary: acceptedOrdinary, ordinaryAlpha: { version: ordinaryAlpha.effectiveVersion, completed: ordinaryAlpha.completed }, sameSeedDisplayedStats: true, staleChecks: 3, narrowSimulator, locales }))
  await rpc('Browser.close').catch(() => {})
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
