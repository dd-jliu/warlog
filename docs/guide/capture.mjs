// Drives a headless Chrome over the DevTools protocol and photographs the upload dialog in the
// four states the guide shows. Needs the preview: npm start, then
//   node --experimental-websocket docs/guide/capture.mjs
// Writes English screenshots and shots.json by default. Pass --de to capture German
// screenshots and write ignored shots.de.json instead.
import { spawn } from 'node:child_process'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { backup } from '../../src/backup.js'

const args = process.argv.slice(2)
if (args.length && (args.length !== 1 || args[0] !== '--de')) {
  throw Error('Usage: node docs/guide/capture.mjs [--de]')
}
const lang = args.length ? 'de' : 'en'
const here = dirname(fileURLToPath(import.meta.url))
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const PORT = Number(process.env.GUIDE_PORT || 9333)
const BASE = process.env.WARLOG_URL || 'http://127.0.0.1:8787'
const VW = 700
const VH = 1200
const DSF = 2
const PAD = 0
const sleep = ms => new Promise(r => setTimeout(r, ms))

async function launch() {
  const profile = resolve(here, '.chrome-profile')
  await rm(profile, { recursive: true, force: true })
  const child = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + profile, '--window-size=' + VW + ',' + VH, 'about:blank'], { stdio: 'ignore' })
  for (let i = 0; i < 80; i++) {
    try {
      const list = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json()
      const page = list.find(t => t.type === 'page')
      if (page) return { child, profile, wsUrl: page.webSocketDebuggerUrl }
    } catch { /* not up yet */ }
    await sleep(250)
  }
  child.kill()
  throw Error('Chrome did not open its debugging port')
}

function connect(wsUrl) {
  const ws = new WebSocket(wsUrl)
  const pending = new Map()
  let id = 0
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data)
    const slot = m.id && pending.get(m.id)
    if (!slot) return
    pending.delete(m.id)
    m.error ? slot.rej(Error(m.error.message)) : slot.res(m.result)
  })
  const ready = new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej) })
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })) })
  return { ready, send }
}

const reportId = Object.keys(backup)[0]
const binPath = resolve(here, reportId + '.bin')
const shotsDir = resolve(here, 'shots')

const { child, profile, wsUrl } = await launch()
const { ready, send } = connect(wsUrl)
await ready
await send('Page.enable')
await send('Runtime.enable')
await send('DOM.enable')

const evaluate = async expression => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text)
  return r.result.value
}
const waitFor = async (expression, ms = 20000) => {
  const started = Date.now()
  while (Date.now() - started < ms) {
    if (await evaluate(expression)) return
    await sleep(100)
  }
  throw Error('timed out waiting for ' + expression)
}
// One selector gives its box; an array of selectors gives the box around all of them.
const boxOf = sel => {
  const list = Array.isArray(sel) ? sel : [sel]
  return '(()=>{const l=[' + list.map(s => 'document.querySelector(' + JSON.stringify(s) + ')').join(',') + '].filter(Boolean);if(!l.length)return null;const r=l.map(e=>e.getBoundingClientRect());const x=Math.min(...r.map(b=>b.left)),y=Math.min(...r.map(b=>b.top));return JSON.stringify({x:x,y:y,w:Math.max(...r.map(b=>b.right))-x,h:Math.max(...r.map(b=>b.bottom))-y})})()'
}
const rect = async sel => JSON.parse(await evaluate(boxOf(sel)))
const click = async sel => {
  const r = await rect(sel)
  if (!r) throw Error('no element for ' + sel)
  const x = r.x + r.w / 2, y = r.y + r.h / 2
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 })
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 })
}
const typeInto = async (sel, text) => {
  await click(sel)
  await send('Input.insertText', { text })
  // The dialog field reacts to change, which the browser fires when the field loses focus.
  await evaluate('document.activeElement&&document.activeElement.blur()')
}
const setFile = async (sel, file) => {
  const { root } = await send('DOM.getDocument', { depth: -1 })
  const { nodeId } = await send('DOM.querySelector', { nodeId: root.nodeId, selector: sel })
  if (!nodeId) throw Error('no file input for ' + sel)
  await send('DOM.setFileInputFiles', { files: [file], nodeId })
}
const shoot = async (file, clip) => {
  const r = await send('Page.captureScreenshot', { format: 'png', clip: { x: clip.x, y: clip.y, width: clip.width, height: clip.height, scale: 1 }, captureBeyondViewport: true })
  await writeFile(resolve(shotsDir, file), Buffer.from(r.data, 'base64'))
}
// clip: a function returning the region to photograph, so a dialog that grew is measured again.
const step = async (lang, name, clipOf, targets) => {
  const clip = await clipOf()
  const hl = {}
  for (const key of Object.keys(targets)) {
    const r = await rect(targets[key])
    if (!r) throw Error('step ' + name + ': nothing matches ' + targets[key])
    hl[key] = { x: Math.round(r.x - clip.x), y: Math.round(r.y - clip.y), w: Math.round(r.w), h: Math.round(r.h) }
  }
  const file = lang + '-' + name + '.png'
  await shoot(file, clip)
  return { file, w: Math.round(clip.width), h: Math.round(clip.height), hl }
}
const around = r => ({ x: Math.max(0, r.x - PAD), y: Math.max(0, r.y - PAD), width: Math.min(VW, r.w + PAD * 2), height: r.h + PAD * 2 })

const out = {}
try {
  await mkdir(shotsDir, { recursive: true })
  await writeFile(binPath, gunzipSync(Buffer.from(backup[reportId], 'base64')))
  await send('Emulation.setDeviceMetricsOverride', { width: VW, height: VH, deviceScaleFactor: DSF, mobile: false })
  await send('Page.addScriptToEvaluateOnNewDocument', { source: "try{localStorage.setItem('warLang','" + lang + "')}catch(e){}" })
  await send('Page.navigate', { url: BASE + '/report' })
  await waitFor("!!document.querySelector('#uploadId')")
  await sleep(800)
  const steps = {}

  // A: the upload tab with the ID typed in.
  await typeInto('#uploadId', reportId)
  steps.A = await step(lang, 'A', async () => {
    const card = await rect('main .card')
    return { x: 0, y: 0, width: VW, height: card.y + card.h + 24 }
  }, { tab: 'nav a[href="/report"]', id: '#uploadId', go: 'form.tools button.go' })

  // B: the dialog with no ID yet, where the ID can be typed or scanned from a screenshot.
  await evaluate("(()=>{const e=document.querySelector('#uploadId');e.value='';e.dispatchEvent(new Event('change',{bubbles:true}))})()")
  await click('form.tools button.go')
  await waitFor("!!document.querySelector('#pick .pickcard')")
  await sleep(300)
  steps.B = await step(lang, 'B', async () => around(await rect('#pick .pickcard')), { id: '#pick .pickcard input:not(.file)', scan: '#pick .pickcard label.btn:has(input[accept="image/*"])' })

  // C: the ID is in, so the download link is there next to the file picker.
  await typeInto('#pick .pickcard input:not(.file)', reportId)
  await waitFor("!!document.querySelector('#pick .pickcard a.dl')")
  await sleep(300)
  steps.C = await step(lang, 'C', async () => around(await rect('#pick .pickcard')), { dl: '#pick .pickcard a.dl', pick: '#pick .pickcard label.btn:has(input[accept=".bin"])' })

  // D: the file is read, so both sides and the confirm button are there.
  await setFile('#pick .pickcard input.file[accept=".bin"]', binPath)
  await waitFor("!!document.querySelector('#pick .pickcard .pickrow')")
  await sleep(400)
  steps.D = await step(lang, 'D', async () => around(await rect('#pick .pickcard')), { sides: '#pick .pickcard .pickrow', go: '#pick .pickcard button.go' })

  out[lang] = steps
  await writeFile(resolve(here, lang === 'de' ? 'shots.de.json' : 'shots.json'), JSON.stringify(out, null, 2) + '\n')
  console.log('captured ' + Object.keys(out).map(l => l + ':' + Object.keys(out[l]).join('/')).join(' '))
} finally {
  child.kill()
  await rm(profile, { recursive: true, force: true })
  await rm(binPath, { force: true })
}
