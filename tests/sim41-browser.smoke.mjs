// Run from the checkout: node tests/sim41-browser.smoke.mjs [--screenshot]
// Synthetic browser acceptance only. No inputs, reports, production endpoints,
// installs, personal profile, or checkout build outputs.
import assert from 'node:assert/strict'
import { STEEL_SCOPE, STEEL_PROGRESS } from './wl517-r3-copy-control.mjs'
import { runAudit as gold17RuntimeAudit } from '../scripts/gold17-runtime-audit.mjs'
import { spawn, spawnSync } from 'node:child_process'
import { cpSync, existsSync, lstatSync, mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { setTimeout as wait } from 'node:timers/promises'

const wantsScreenshot = process.argv[2] === '--screenshot' && process.argv.length === 3
const droneInputOnly = process.argv[2] === '--drone-input' && process.argv.length === 3
const scarlettArmorOnly = process.argv[2] === '--scarlett-armor' && process.argv.length === 3
const gorillaDuelOnly = process.argv[2] === '--gorilla-duel-entry' && process.argv.length === 3
const fixedEwGroup = /^--fixed-ew-admission-([012])$/.exec(process.argv[2]??'')
const fixedEwOnly = !!fixedEwGroup&&process.argv.length===3
const lockedEwStarsOnly = process.argv[2] === '--locked-ew-stars' && process.argv.length === 3
const basicStarOriginOnly = lockedEwStarsOnly || (process.argv[2] === '--basic-star-origin' && process.argv.length === 3)
const gorillaEntryOnly = gorillaDuelOnly || (process.argv[2] === '--gorilla-entry' && process.argv.length === 3)
const marshallMidOnly = process.argv[2] === '--marshall-mid' && process.argv.length === 3
const marshallLowOnly = marshallMidOnly || (process.argv[2] === '--marshall-low' && process.argv.length === 3)
const williamsLowOnly = process.argv[2] === '--williams-low' && process.argv.length === 3
const murphyTacticOnly=process.argv[2]==='--murphy-tactic-declaration'&&process.argv.length===3
const luciusBreakOnly=process.argv[2]==='--lucius-break-speed'&&process.argv.length===3
const dvaStormOnly=process.argv[2]==='--dva-storm-window'&&process.argv.length===3
const dvaOverdriveOnly=dvaStormOnly||(process.argv[2]==='--dva-overdrive-opening'&&process.argv.length===3)
const marshallTopClockOnly=process.argv[2]==='--marshall-top-clock'&&process.argv.length===3
const marshallStageOnly=marshallTopClockOnly||(process.argv[2]==='--marshall-stage-gate'&&process.argv.length===3)
const carlieOnly=process.argv[2]==='--carlie-followup'&&process.argv.length===3
const carlieInfernoBlazeLowStarOnly=process.argv[2]==='--carlie-inferno-blaze-low-star'&&process.argv.length===3
const swiftBaseWeaknessLowStarOnly=process.argv[2]==='--swift-base-weakness-low-star'&&process.argv.length===3
const swiftStageControls=process.argv[2]==='--swift-stage-controls'&&process.argv.length===3
const swiftStageOnly=swiftStageControls||(process.argv[2]==='--swift-stage-gate'&&process.argv.length===3)
const swiftMitigationControls=process.argv[2]==='--swift-mitigation-controls'&&process.argv.length===3
const swiftOnly=swiftStageOnly||swiftMitigationControls||(process.argv[2]==='--swift-pursuit'&&process.argv.length===3)
const sarahSubmaxOnly = process.argv[2] === '--sarah-submax' && process.argv.length === 3
const adamBaseOnly = process.argv[2] === '--adam-base' && process.argv.length === 3
const adamEwMitigationOnly=process.argv[2]==='--adam-ew-mitigation'&&process.argv.length===3
const marshallBaseOnly = process.argv[2] === '--marshall-base' && process.argv.length === 3
const scarlettTopOnly = process.argv[2] === '--scarlett-top' && process.argv.length === 3
const luciusOnly = process.argv[2] === '--lucius-base' && process.argv.length === 3
const mcgregorEw30Only = process.argv[2] === '--mcgregor-ew30' && process.argv.length === 3
const luciusEnergyTypedGroup=/^--lucius-energy-typed-([01])$/.exec(process.argv[2]??"")
const luciusEnergyTypedOnly=!!luciusEnergyTypedGroup&&process.argv.length===3
const murphyPhysicalTypedGroup=/^--murphy-physical-typed-([01])$/.exec(process.argv[2]??"")
const murphyPhysicalTypedOnly=!!murphyPhysicalTypedGroup&&process.argv.length===3
const regularRun=process.argv.length===2
const countAssertions=async run=>{
  const names=['ok','equal','notEqual','deepEqual','notDeepEqual','strictEqual','notStrictEqual','partialDeepStrictEqual','match','doesNotMatch','throws','doesNotThrow','rejects','doesNotReject','fail','ifError']
  const originals={}
  let count=0
  for(const name of names){
    const original=assert[name]
    if(typeof original!=='function')continue
    originals[name]=original
    assert[name]=(...args)=>{count++;return original(...args)}
  }
  try{const cases=await run();return {assertions:count,cases}}finally{for(const [name,original] of Object.entries(originals))assert[name]=original}
}
assert.ok(process.argv.length === 2 || wantsScreenshot || luciusOnly || mcgregorEw30Only || droneInputOnly || scarlettTopOnly || marshallBaseOnly || adamBaseOnly || carlieOnly || carlieInfernoBlazeLowStarOnly || swiftBaseWeaknessLowStarOnly || murphyTacticOnly || luciusBreakOnly || dvaOverdriveOnly || swiftOnly || marshallStageOnly || sarahSubmaxOnly || williamsLowOnly || marshallLowOnly || scarlettArmorOnly || gorillaEntryOnly || basicStarOriginOnly || fixedEwOnly || adamEwMitigationOnly || luciusEnergyTypedOnly || murphyPhysicalTypedOnly,
  'Only --screenshot, --lucius-base, --mcgregor-ew30, --scarlett-top, --marshall-base, --adam-base, --sarah-submax, --carlie-followup, --carlie-inferno-blaze-low-star, --swift-base-weakness-low-star, --murphy-tactic-declaration, --lucius-break-speed, --dva-overdrive-opening, --dva-storm-window, --swift-pursuit, --swift-mitigation-controls, --swift-stage-gate, --swift-stage-controls, --marshall-stage-gate, --marshall-top-clock, --williams-low, --marshall-low, --marshall-mid, --scarlett-armor, --gorilla-entry, --gorilla-duel-entry, --basic-star-origin, --drone-input, --adam-ew-mitigation, --lucius-energy-typed-0, --lucius-energy-typed-1, --murphy-physical-typed-0 or --murphy-physical-typed-1 is accepted')
const root = fileURLToPath(new URL('../', import.meta.url))
const chrome = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'
].find(existsSync)
assert.ok(chrome && existsSync(join(root, 'src/sim41.js')), 'V4.1 source and installed Chrome/Chromium are required')
const scratch = mkdtempSync(join(tmpdir(), 'warlog-sim41-browser-'))
const profile = join(scratch, 'chrome')
const labPath = '/lab/seeded-sim', labScript = labPath + '/app.js'
const pathAllowlist = new Set(['/', '/progress', '/app.js', '/players', '/model', '/favicon.ico', labPath, labScript])
const labOnly = new Set([labPath, labScript, '/favicon.ico']), labRequests = new Set()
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
const { skillName } = await import('../src/dict/skillnames.js')
const { makeV41DemoPair, simulate4WithEngine } = await import('../src/sim41.js')
const fixtureModel = { ...builtinModel4, id: FIXTURE_MODEL_ID }
const fixtureNames = ['Synthetic cache A', 'Synthetic cache B']
const heroes = [
  [[50017, 'DVA', [501755, 501765, 501785]], [50013, 'McGregor', [501345, 501355]],
    [50008, 'Marshall', [500845]], [50006, 'Murphy', [500645]], [50019, 'Carlie', [501905]]],
  [[50007, 'Kimberly', [500745]], [50015, 'Mason', [501545]], [50020, 'Ivy', [502005]],
    [50016, 'Tesla', [501645]], [50014, 'Swift', [501445]]]
]
const fixtures = fixtureNames.map((name, side) => ({
  v: 1, name, side, server: 98765, reportId: side ? '1000000000000000002' : '1000000000000000001',
  power: 8100000 + side * 20000, soldiers: 2500, maxSoldierCount: 2500, drone: 1, gorilla: null,
  droneUnit: { id: 1000, level: 1, attack: 0, skills: [] },
  heroes: heroes[side].map(([id, name, skillIds], slot) => ({
    id, name, level: 150, hp: 1250000 + slot * 45000, soldiers: 500, gear: [],
    skills: skillIds.map((skillId, k) => ({ skillId, skillLv: 30, slot: k + 1 })),
    effects: [{ effectId: 50015, value: 32000 + slot * 1250 },
      ...(id === 50017 ? [{ effectId: 75650, value: 0 }] : [])]
  }))
}))
// The cached no-recorded-opening-speed case alone is not proof of an
// unlocked exclusive weapon. Keep it as an explicit negative and use a
// separate saved-player input with the exact current five-star EW gate.
const alphaFixtureName = 'Synthetic Alpha DVA'
const alphaUnknownFixtureName = 'Synthetic Alpha DVA unknown eligibility'
const alphaUnknownFixture = { ...fixtures[0], name: alphaUnknownFixtureName, reportId: '1000000000000000005',
  heroes: fixtures[0].heroes.map(hero => ({ ...hero, effects: hero.effects.filter(e => e.effectId !== 75650) }))
}
const alphaUnknownDva = alphaUnknownFixture.heroes.find(hero => hero.id === 50017)
assert.ok(!Object.hasOwn(alphaUnknownDva,'star') && !Object.hasOwn(alphaUnknownDva,'weapon'))
// Only the selected DVA's own rank and EW fields differ; omitted-skill
// display fixtures and all original positive assertions remain the same.
fixtures.push({ ...alphaUnknownFixture, name: alphaFixtureName, reportId: '1000000000000000003',
  heroes: alphaUnknownFixture.heroes.map(hero => hero.id === 50017 ? { ...hero, star:26, weapon:30 } : hero)
}, alphaUnknownFixture)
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
  }), ...(droneInputOnly ? [l(8,u(1,1000),u(2,1),u(3,11),u(16,2),l(5,u(1,700105),u(2,34),u(3,1)),l(6,u(1,50082),f(2,5000)))] : [])])
const marshalReport = read(marshalBin)
assert.equal(marshalReport.id, marshalId)
const marshalPlayer = toPlayer(marshalReport,0)
for(const hero of marshalPlayer.heroes)delete hero.soldiers // existing UI restoration loads the cached original
fixtures.push(marshalPlayer)
if (droneInputOnly) {
  assert.equal(marshalPlayer.droneUnit.attack,5000)
  delete marshalPlayer.droneUnit.attack // recovered from the original synthetic BIN by the real run()
  const cases=[['Missing',{skills:[{skillId:700105,skillLv:34}]}],
    ['No attack skill',{skills:[],attack:5000}],['Explicit zero',{skills:[{skillId:700105,skillLv:34}],attack:0}]]
  for (const [j,[name,drone]] of cases.entries()) fixtures.push({...fixtures[0],name,reportId:'100000000000000001'+j,
    droneUnit:{id:1000,level:1,...drone}})
}
const scarlettCases = scarlettTopOnly || marshallBaseOnly || adamBaseOnly ? (await import('./simulator-scarlett-top.browser-cases.mjs')).makeScarlettBrowserCases({u,l,f,read,toPlayer,fixtures},marshallBaseOnly,adamBaseOnly) : []
const adamEwMitigationCases=adamEwMitigationOnly?(await import('./simulator-adam-ew-mitigation.browser-cases.mjs')).makeAdamEwMitigationCases({u,l,f,read,toPlayer,fixtures}):[]
const fixedEwCases=fixedEwOnly?(await import("./simulator-fixed-ew-admission.browser-cases.mjs")).makeFixedEwCases({u,l,f,read,toPlayer,fixtures},Number(fixedEwGroup[1])):[]
const basicOriginCases=basicStarOriginOnly?(await import('./simulator-basic-star-origin.browser-cases.mjs')).makeBasicOriginCases({u,l,f,read,toPlayer,fixtures,lockedOnly:lockedEwStarsOnly}):[]
const armorCases=scarlettArmorOnly?(await import('./simulator-scarlett-armor.browser-cases.mjs')).makeScarlettArmorCases({u,l,f,read,toPlayer,fixtures}):[]
const gorillaEntryCases = gorillaEntryOnly ? (await import('./simulator-gorilla-entry.browser-cases.mjs')).makeGorillaEntryCases({read,toPlayer,fixtures},gorillaDuelOnly) : []
const marshallLowCases = marshallLowOnly ? (await import('./simulator-marshall-low.browser-cases.mjs')).makeMarshallLowBrowserCases({u,l,f,read,toPlayer,fixtures},marshallMidOnly) : []
const williamsCases = williamsLowOnly ? (await import('./simulator-williams-low.browser-cases.mjs')).makeWilliamsLowBrowserCases({u,l,f,read,toPlayer,fixtures}) : []
const murphyTacticCases=murphyTacticOnly?(await import('./simulator-murphy-tactic.browser-cases.mjs')).makeMurphyTacticCases({u,l,f,read,toPlayer,fixtures}):[]
const luciusBreakCases=luciusBreakOnly?(await import('./simulator-lucius-break.browser-cases.mjs')).makeLuciusBreakBrowserCases({u,l,f,read,toPlayer,fixtures}):[]
const luciusEnergyTypedCases=luciusEnergyTypedOnly?(await import('./simulator-lucius-energy-typed.browser-cases.mjs')).makeLuciusEnergyTypedCases({u,l,f,read,toPlayer,fixtures},Number(luciusEnergyTypedGroup[1])):[]
const murphyPhysicalTypedCases=murphyPhysicalTypedOnly?(await import('./simulator-murphy-physical-typed.browser-cases.mjs')).makeMurphyPhysicalTypedCases({u,l,f,read,toPlayer,fixtures},Number(murphyPhysicalTypedGroup[1])):[]
const dvaOverdriveCases=dvaStormOnly?(await import('./simulator-dva-storm.browser-cases.mjs')).makeStormBrowserCases({u,l,f,read,toPlayer,fixtures}):dvaOverdriveOnly?(await import('./simulator-dva-overdrive.browser-cases.mjs')).makeOverdriveBrowserCases({u,l,f,read,toPlayer,fixtures}):[]
const marshallStageCases=marshallTopClockOnly?(await import('./simulator-marshall-top-clock.browser-cases.mjs')).makeMarshallTopClockCases({read,toPlayer,fixtures}):marshallStageOnly?(await import('./simulator-marshall-stage.browser-cases.mjs')).makeMarshallStageCases({u,l,f,read,toPlayer,fixtures}):[]
const carlieCases=carlieOnly?(await import('./simulator-carlie-followup.browser-cases.mjs')).makeCarlieCases({u,l,f,read,toPlayer,fixtures}):[]
const carlieInfernoBlazeCases=carlieInfernoBlazeLowStarOnly||regularRun?(await import('./simulator-carlie-inferno-blaze-low-star.browser-cases.mjs')).makeCarlieInfernoBlazeCases({u,l,f,read,toPlayer,fixtures}):[]
const swiftBaseWeaknessCases=swiftBaseWeaknessLowStarOnly||regularRun?(await import('./simulator-swift-base-weakness-low-star.browser-cases.mjs')).makeSwiftBaseWeaknessCases({u,l,f,read,toPlayer,fixtures}):[]
const swiftCases=swiftStageOnly?(await import('./simulator-swift-stage.browser-cases.mjs')).makeSwiftStageCases({u,l,f,read,toPlayer,fixtures},swiftStageControls)
 :swiftOnly?(await import('./simulator-swift-pursuit.browser-cases.mjs')).makeSwiftCases({u,l,f,read,toPlayer,fixtures},swiftMitigationControls):[]
const sarahCases = sarahSubmaxOnly ? (await import('./simulator-sarah-submax.browser-cases.mjs')).makeSarahBrowserCases({u,l,f,read,toPlayer,fixtures}) : []
const luciusCases = luciusOnly ? ['eligible','omitted-ew','edited-roster','combined'].map((key,i)=>{
  const id='100000000000000000'+(5+i), name='Synthetic base Lucius '+key
  const pack=Buffer.concat([u(1,id),u(2,8),u(20,8),...(key==='combined'?[u(23,1)]:[]),
    ...[name,'Synthetic base Lucius wire opponent'].map(n=>l(6,l(1,l(2,Buffer.from(n)),u(4,98765)),u(6,8100000),u(14,2500))),
    ...[[50006,50009,50022,50021,50027],[50007,50010,50016,50017,50014]].flat().map((h,k)=>{
      const lucius=k===3, skills=lucius?[[502105,25],[502115,30],[502125,28],[502135,1]]:[]
      return l(8,u(1,h),u(2,150),u(3,k+1),u(7,30000000),u(9,30000000),u(10,26),u(13,500),u(16,1),
        ...(lucius&&key!=='omitted-ew'?[u(18,0)]:[]),l(24,u(1,7),l(2,u(6,500))),
        ...skills.map(([skill,lv],slot)=>l(5,u(1,skill),u(2,lv),u(3,slot+1))),l(6,u(1,50015),f(2,10000)))
    })])
  const report=read(pack)
  assert.equal(report.id,id)
  const player=toPlayer(report,0)
  assert.equal(player.heroes[3]?.id,50021)
  assert.equal(player.heroes[3]?.weapon,0,'wire absence must stay a genuine normalized zero negative')
  if(key==='edited-roster')[player.heroes[0],player.heroes[3]]=[player.heroes[3],player.heroes[0]]
  for(const hero of player.heroes)delete hero.soldiers // open already cached bytes through the app’s normal restoration
  fixtures.push(player)
  return {id,name,key,bin:pack.toString('base64')}
}) : []
const mcgregorOpponent='Synthetic EW30 McGregor wire opponent'
const mcgregorCases=[]
if(mcgregorEw30Only){
  const { originalOpeningWire }=await import('../src/opening-wire.js')
  const { openedMcgregorEw30FirstNormal }=await import('../src/sim41-mcgregor-ew30-first-normal.js')
  for(const [i,key] of ['cold-complete','eligible','other-pvp-mode','explicit-speed-zero','edited-position'].entries()){
    const id=String(1000000000000000020n+BigInt(i)), name='Synthetic EW30 McGregor '+key
    const actionRows=[[501375,40,1],[501355,40,2],[501325,40,3],[501330,1,4],[501360,1,5],[501361,1,6],[501362,1,7]]
    const pack=Buffer.concat([u(1,id),u(2,key==='other-pvp-mode'?24:8),u(20,8),u(23,0),
      ...[name,mcgregorOpponent].map(n=>l(6,l(1,l(2,Buffer.from(n)),u(4,98765)),u(6,8100000),u(14,2500))),
      ...[[50006,50009,50013,50022,50021],[50007,50010,50016,50017,50027]].flat().map((h,k)=>{
        const exact=k===2, enemyNormal=k===6
        const carries=exact?actionRows:enemyNormal?[[501005,30,1]]:[]
        return l(8,u(1,h),u(2,150),u(3,k+1),u(7,30000000),u(9,30000000),u(10,26),u(13,500),u(16,1),
          ...(exact?[u(18,30)]:[]),l(24,u(1,7),l(2,u(6,500))),
          ...carries.map(([skill,lv,slot])=>l(5,u(1,skill),u(2,lv),u(3,slot))),l(6,u(1,50015),f(2,10000)),
          ...(exact&&key==='explicit-speed-zero'?[l(6,u(1,75650),f(2,0))]:[]))
      })])
    const plain=read(pack), original=read(pack,{openingWire:true})
    const player=toPlayer(plain,0)
    const raw=originalOpeningWire(original,{reportId:id,side:0,slot:3,heroId:50013})
    assert.equal(plain.id,id);assert.equal(player.heroes[2].id,50013)
    if(key==='other-pvp-mode'){
      assert.equal(plain.type,24);assert.equal(raw,null)
    }else{
      assert.equal(raw.weapon.value,30)
      assert.deepEqual(raw.skillCarry.rows.map(x=>[x.skillId,x.skillLv,x.slot]),actionRows)
      assert.equal(raw.attackSpeed.status,key==='explicit-speed-zero'?'present':'unobserved')
      if(key==='explicit-speed-zero')assert.equal(raw.attackSpeed.value,0)
    }
    if(key==='edited-position')[player.heroes[1],player.heroes[2]]=[player.heroes[2],player.heroes[1]]
    const shouldMatch=key==='cold-complete'||key==='eligible'
    assert.deepEqual(openedMcgregorEw30FirstNormal(player,original),shouldMatch?{slot:3}:null)
    if(key==='cold-complete'){
      assert.ok(player.heroes.every(hero=>hero.soldiers>0))
      assert.ok(!player.drone&&!player.droneUnit&&!player.gorilla)
    }else{
      // The normal Simulator loads already cached bytes to restore missing soldiers.
      for(const hero of player.heroes)delete hero.soldiers
    }
    fixtures.push(player)
    if(key==='eligible')fixtures.push(toPlayer(plain,1))
    mcgregorCases.push({id,name,key,bin:pack.toString('base64')})
  }
}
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
  const bundle = readFileSync(join(scratch, 'src/.build/client.txt'))
  const template = readFileSync(join(scratch, 'src/page.html'), 'utf8')
  const workerPath=join(scratch,'dist/server/index.js')
  const worker = (await import(pathToFileURL(workerPath).href)).default
  const get = path => worker.fetch(new Request('https://warlog.invalid' + path))
  let artifact
  if(luciusOnly||mcgregorEw30Only||droneInputOnly||scarlettTopOnly||marshallBaseOnly||adamBaseOnly||carlieOnly||carlieInfernoBlazeLowStarOnly||swiftBaseWeaknessLowStarOnly||murphyTacticOnly||luciusBreakOnly||dvaOverdriveOnly||swiftOnly||marshallStageOnly||sarahSubmaxOnly||williamsLowOnly||marshallLowOnly||scarlettArmorOnly||gorillaEntryOnly||basicStarOriginOnly||fixedEwOnly||adamEwMitigationOnly||luciusEnergyTypedOnly||murphyPhysicalTypedOnly){
    const sha256=bytes=>createHash('sha256').update(bytes).digest('hex')
    const home=await get('/'), app=await get('/app.js'), invented=await get('/simulator')
    assert.equal(home.status,200);assert.equal(app.status,200);assert.equal(invented.status,404)
    assert.equal(await home.text(),template,'Serve the compiled app template, with only synthetic bootstrap added')
    assert.deepEqual(Buffer.from(await app.arrayBuffer()),bundle,'Loopback serves exactly the compiled client bytes')
    artifact={ workerSha256:sha256(readFileSync(workerPath)),clientSha256:sha256(bundle),
      pinnedBuiltHomeSha256:sha256(template),reportPayloadSourcesExcluded:true }
  }
  const labDocument = await get(labPath)
  assert.equal(labDocument.status, 200)
  assert.match(labDocument.headers.get('x-robots-tag'), /noindex/i)
  assert.match(labDocument.headers.get('content-security-policy'), /connect-src 'none'/)
  const labHtml = await labDocument.text()
  assert.match(labHtml, /name="robots" content="noindex, nofollow"/)
  assert.ok(labHtml.includes(labScript))
  assert.doesNotMatch(labHtml, /<nav|href=| src="\/app\.js/i)
  assert.equal((await get(labPath + '/')).status, 404, 'Only the exact direct page route is registered')
  assert.equal((await worker.fetch(new Request('https://warlog.invalid' + labPath, { method:'POST' }))).status, 405)
  const labBundle = await get(labScript)
  assert.equal(labBundle.status, 200)
  assert.match(labBundle.headers.get('content-type'), /javascript/)
  assert.doesNotMatch(await labBundle.text(), /warlog\.players|warlog\.reports|["']\/(?:players|reports|model|data)["']|indexedDB|localStorage|sessionStorage/)
  for (const route of ['/', '/progress', '/squad', '/analysis', '/report', '/app.js']) {
    assert.ok(!(await (await get(route)).text()).includes(labPath), 'Public route or bundle advertises lab: ' + route)
  }
  const appTag = /<script src="\/app\.js\?v=\d+"><\/script>/
  assert.ok(appTag.test(template), 'Fixture could not insert empty-library bootstrap before app.js')
  // Exercise the real legacy-cache migration into IndexedDB. The empty mock
  // server library in rows mode does not delete these browser-only squads.
  const seededCache = JSON.stringify(JSON.stringify({ v: 1, players: fixtures }))
  const seededReports = JSON.stringify(JSON.stringify({reports:[
    ...(mcgregorEw30Only?[]:[{ id:marshalId,side:0,at:1,bin:marshalBin.toString('base64') }]),
    ...[...luciusCases,...mcgregorCases,...scarlettCases,...marshallStageCases,...carlieCases,...(carlieInfernoBlazeLowStarOnly?carlieInfernoBlazeCases.filter(c=>c.bin):[]),...(swiftBaseWeaknessLowStarOnly?swiftBaseWeaknessCases.filter(c=>c.bin):[]),...murphyTacticCases,...luciusBreakCases.filter(c=>c.bin),...dvaOverdriveCases.filter(c=>c.bin),...swiftCases,...sarahCases,...williamsCases,...marshallLowCases,...armorCases,...basicOriginCases.filter(c=>c.bin),...fixedEwCases.filter(c=>c.bin),...adamEwMitigationCases.filter(c=>c.bin),...gorillaEntryCases.filter(c=>c.bin)].map(({id,bin},i)=>({id,bin,side:0,at:i+2}))]}))
  const html = template.replace(appTag, match =>
    '<script>localStorage.setItem("warlog.players.seeded","1");' +
    'if(!localStorage.getItem("warLang"))localStorage.setItem("warLang","en");' +
    'if(!sessionStorage.getItem("sim41.fixture.seeded")){' +
    'localStorage.setItem("warlog.players.v1",' + seededCache + ');localStorage.setItem("warlog.reports.v1",' + seededReports + ');sessionStorage.setItem("sim41.fixture.seeded","1");}</script>' + match)

  stage = 'loopback allowlist and deny-only proxy'
  site = createServer(async (req, res) => {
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
    if (path === labPath || path === labScript) {
      // The public pages below are bootstrapped with synthetic cache data. The
      // lab is instead served byte-for-byte by the built production Worker.
      const response = await worker.fetch(new Request(origin + req.url))
      res.writeHead(response.status, Object.fromEntries(response.headers)).end(Buffer.from(await response.arrayBuffer()))
      return
    }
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
  let labSession = false
  const requestedLocal=new Set()
  subscribers.add(row => {
    if (row.sessionId !== session || row.method !== 'Network.requestWillBeSent') return
    const url = row.params.request.url
    if (/^https?:/.test(url) && !url.startsWith(origin + '/')) appOutside.add(url)
    if(url.startsWith(origin+'/')){
      const path=new URL(url).pathname
      requestedLocal.add(path)
      if(labSession)labRequests.add(path)
    }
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
     'if(!s||!p)return null;const notes=document.querySelector("[data-sim-experimental-notes]");return {label:s.querySelector("b").textContent,scope:notes.innerText,scopeHidden:notes.hidden,' +
     'stale:!p.hidden,progress:document.querySelector("#simProgressBar").value,done:document.querySelector("#simProgress").hidden,' +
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
  const noDemo = 'document.querySelector("[data-engine-demo], [data-lab-scenario], [data-seeded-lab], .sim-engine-demo") === null'
  assert.equal(await evalJs(noDemo), true, 'Ordinary Simulator still advertises a synthetic example')
  await waitUntil(() => localPaths.has('/players') && localPaths.has('/model'), 'local synthetic model and no remote player library')
  // An HTTP request alone does not mean model fetch+JSON handling has finished.
  // Read the model receipt on the real Progress route, then return via its SPA nav.
  await click('nav a[href="/progress"]')
  await waitUntil(() => evalJs('location.pathname==="/progress" && Array.from(document.querySelectorAll("main li span[translate=no]"))' +
    '.some(e=>e.textContent===' + JSON.stringify(FIXTURE_MODEL_ID) + ')'), 'ready synthetic model is displayed on Progress')
  await click('nav a[href="/"]')
  assert.equal(await waitUntil(engine, 'return to Simulator after model load'), 'v4')
  await checkNoOverflow(1280)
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
  const troopUnavailable = {
    zh: /剩余生命比例折算兵力.*不能给出存活人数或下一场可参战人数/,
    en: /troop strength from remaining HP.*cannot tell how many soldiers survived or can fight in the next battle/,
    de: /Truppenstärke anhand der verbleibenden Lebenspunkte.*wie viele Soldaten überlebt haben oder im nächsten Kampf einsatzbereit/
  }
  const checkTroopNote = row => {
    assert.equal(row.troopNotes.length, 1, 'Expected one explanation in the existing Troops band')
    assert.match(row.troopNotes[0], troopUnavailable[row.locale])
    assert.equal(row.troopRows, 0, 'Simulated results must not show casualty buckets or pretend to be a real settlement')
  }
  const droneCopy = {
    zh: ['无人机命中伤害', '无人机承伤（未建模）'],
    en: ['Drone hit damage', 'Drone damage taken (not modeled)'],
    de: ['Trefferschaden der Drohne', 'Schaden an der Drohne (nicht modelliert)']
  }
  const checkDroneCopy = row => {
    assert.deepEqual(row.droneStats.map(r => r.heading), droneCopy[row.locale])
    for (const [i, expected] of ['0', '—'].entries()) {
      assert.ok(row.droneStats[i].values.length > 0)
      assert.ok(row.droneStats[i].values.every(v => v === expected))
    }
  }
  const ordinary = [], resultScreenshots = []
  const regular = async (version, expectDva = false, expectMarshall = false) => {
    if(expectDva)await selectValue('#language','zh')
    stage = version + ' selected cached players 500-battle run'
    // Mock only the trusted click's initial seed draw. CDP returns after the
    // real handler starts; restore immediately, before reading any result.
    await evalJs('(() => {window.__smokeSeedReads=0;const original=Math.random;' +
      'window.__smokeRestoreSeed=()=>{Math.random=original;delete window.__smokeRestoreSeed};' +
      'Math.random=()=>{window.__smokeSeedReads++;return 1397/4294967296};return true;})()')
    try { await click('#simRun') } finally { await evalJs('window.__smokeRestoreSeed?.()') }
    const wanted = version === 'v4' ? /^V4(?:$|[ ·(])/ : /^V4\.1(?:$|[ ·(])/
    let row = await waitUntil(async () => {
      const item = await result()
      return item && wanted.test(item.label) && !item.stale && item.done && item.progress === 500 && item
    }, stage, 25000)
    assert.equal(await engine(), version)
    assert.equal(await evalJs('window.__smokeSeedReads'), 1)
    assert.equal(row.model, FIXTURE_MODEL_ID)
    const snapshot = () => evalJs(`(() => {
      const area=document.querySelector('[data-sim-run-battles]')
      return {total:Number(area.dataset.simRunBattles),max:document.querySelector('#simProgressBar').max,
        progress:document.querySelector('#simProgressCount').textContent,
        seed:Number(area.querySelector('.sim-result-meta > div:last-child dd').textContent.replace(/[^0-9]/g,'')),
        title:area.querySelector('h2').textContent,
        locale:document.documentElement.lang,
        troopNotes:[...document.querySelectorAll('[data-sim-stats] [data-sim-troop-settlement="unavailable"]')].map(e=>e.textContent),
        troopRows:document.querySelectorAll('[data-sim-stats] .gs-units, [data-sim-stats] [data-troop-settlement]').length,
        droneStats:[...document.querySelectorAll('[data-sim-stats] .gs-sub')].map(e=>({heading:e.textContent,
          values:[...e.nextElementSibling.querySelectorAll('.gs-body b')].map(b=>b.textContent)})),
        wins:[...area.querySelectorAll('[data-sim-win-count]')].map(e=>Number(e.dataset.simWinCount)),
        widths:[...area.querySelectorAll('.sim-result-bar i')].map(e=>Number.parseFloat(e.style.width)),
        draws:Number(area.querySelector('[data-sim-draw-count]').textContent),
        omitted:document.querySelector('[data-sim-omissions] [data-skill="501785"]')?.textContent,
        open:document.querySelector('[data-sim-omissions]')?.open }
    })()`)
    const initial=await snapshot()
    checkTroopNote(initial)
    checkDroneCopy(initial)
    assert.equal(initial.total,500)
    assert.equal(initial.max,500)
    assert.equal(initial.progress,'500 / 500')
    assert.equal(initial.wins[0]+initial.wins[1]+initial.draws,500)
    for(const [i,n] of [initial.wins[0],initial.draws,initial.wins[1]].entries())
      assert.ok(Math.abs(initial.widths[i]-n/5)<1e-8,'Win bar must use the 500 completed runs')
    if(expectDva){
      const name=lang=>skillName(501785,lang).replace(/<[^>]+>/g,'')
      assert.equal(initial.omitted,name('zh'))
      await click('[data-sim-omissions] summary')
      await evalJs('window.__localeSeedReads=0;window.__localeRandom=Math.random;' +
        'Math.random=()=>{window.__localeSeedReads++;return window.__localeRandom()};true')
      try {
        for(const lang of ['en','de','zh','en']){
          assert.equal(await selectValue('#language',lang),lang)
          const localized=await snapshot()
          assert.equal(localized.locale,lang)
          checkTroopNote(localized)
          checkDroneCopy(localized)
          assert.deepEqual([localized.wins,localized.draws,localized.widths,localized.seed,localized.total],
            [initial.wins,initial.draws,initial.widths,initial.seed,initial.total])
          assert.equal(localized.omitted,name(lang))
          assert.ok(localized.open,'The expanded skill detail should stay open across languages')
          assert.equal(await evalJs('document.querySelector("#simRun").disabled'),false)
        }
        assert.equal(await evalJs('window.__localeSeedReads'),0,'Switching result language must not start another run')
      } finally { await evalJs('Math.random=window.__localeRandom;delete window.__localeRandom') }
      assert.equal(await evalJs('document.querySelector("#simRun").textContent'),'Run 500 battles')
      assert.equal(await evalJs('document.querySelector("[data-sim-stat-average]").textContent'),'Average of 500 battles')
      assert.ok(await evalJs('!!document.querySelector("[data-sim-experimental-notes] li") && !document.querySelector("[data-sim-rule-assumption]").hidden'))
      if(wantsScreenshot){
        for(const [width,height] of [[1280,900],[390,844]]){
          await viewport(width,height);await checkNoOverflow(width)
          await evalJs('window.scrollTo(0,Math.max(0,document.querySelector(".result").offsetTop-document.querySelector("#simDock").offsetHeight-8))')
          const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false})
          const path=join(mkdtempSync(join(tmpdir(),'warlog-result-shot-')),'simulator-result-'+width+'.png')
          writeFileSync(path,Buffer.from(data,'base64'),{mode:0o600})
          resultScreenshots.push({path,width})
        }
        await viewport(1280,900)
      }
      row=await result()
    }
    assert.equal(row.scopeHidden, version === 'v4')
    if(version==='v4.1'&&!expectMarshall){
      const sameResult=await evalJs('document.querySelector("[data-sim-team-wins=a]").dataset.simWinCount')
      for(const lang of ['zh','en','de','en']){
        assert.equal(await selectValue('#language',lang),lang)
        const rendered=await evalJs('(()=>{const e=document.querySelector("[data-sim-experimental-notes]");return {label:e.querySelector("h3").innerText,scope:e.querySelector("[data-sim-rules-scope]").hidden,empty:e.querySelector("[data-sim-rules-empty]").hidden,items:e.querySelector("[data-sim-rule-groups]").hidden,other:e.querySelector("[data-sim-rules-other]").hidden,sideCount:e.querySelectorAll("[data-sim-rule-groups] li").length,otherCount:e.querySelectorAll("[data-sim-rules-other] li").length,n:e.querySelectorAll("li").length,winning:document.querySelector("[data-sim-team-wins=a]").dataset.simWinCount};})()')
        assert.match(rendered.label,{zh:/本场启用/,en:/enabled for these lineups/,de:/Aufstellungen aktive/}[lang])
        assert.equal(rendered.scope,!expectDva);assert.equal(rendered.empty,expectDva)
        // The DVA saved-opening timing summary is global, not an A/B-prefixed actor rule.
        assert.equal(rendered.items,true);assert.equal(rendered.other,!expectDva)
        assert.equal(rendered.sideCount,0);assert.equal(rendered.otherCount,expectDva?1:0)
        assert.equal(rendered.n>0,expectDva);assert.equal(rendered.winning,sameResult)
      }
    }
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
      'return {score:row.textContent,modelLine:e.querySelector("[data-sim-model-id]").textContent,' +
      'stats:[...e.querySelectorAll(".gs .gs-row:not(.gs-sub + .gs-row) .gs-body")].map(el=>[el.querySelector("b").textContent,el.querySelector("i").style.width])};})()')
    assert.equal(stats.stats.length, 20, 'Missing the ten heroes’ damage/damage-taken statistics')
    assert.ok(stats.stats.some(([_, bar]) => Number.parseFloat(bar) > 0), 'Synthetic fixture did not exercise nonzero damage')
    ordinary.push({ version, completed: row.progress, effectiveVersion: row.label.split(' · ')[0], model: row.model, stats })
  }
  if(scarlettTopOnly||marshallBaseOnly||adamBaseOnly||carlieOnly||carlieInfernoBlazeLowStarOnly||swiftBaseWeaknessLowStarOnly||murphyTacticOnly||luciusBreakOnly||dvaOverdriveOnly||swiftOnly||marshallStageOnly||sarahSubmaxOnly||williamsLowOnly||marshallLowOnly||scarlettArmorOnly||gorillaEntryOnly||basicStarOriginOnly||fixedEwOnly||adamEwMitigationOnly||luciusEnergyTypedOnly||murphyPhysicalTypedOnly){
    const {checkScarlettInBrowser}=await import('./simulator-scarlett-top.browser-cases.mjs')
    const common={selectValue,click,evalJs,result,waitUntil}
    const cases=adamEwMitigationOnly
      ? await (await import("./simulator-adam-ew-mitigation.browser-cases.mjs")).checkAdamEwMitigationCases({...common,fixtures:adamEwMitigationCases})
      : fixedEwOnly
      ? await (await import("./simulator-fixed-ew-admission.browser-cases.mjs")).checkFixedEwCases({...common,fixtures:fixedEwCases})
      : basicStarOriginOnly
      ? await (await import('./simulator-basic-star-origin.browser-cases.mjs')).checkBasicOrigin({...common,fixtures:basicOriginCases})
      : scarlettArmorOnly
      ? await (await import('./simulator-scarlett-armor.browser-cases.mjs')).checkScarlettArmor({...common,fixtures:armorCases})
      : gorillaEntryOnly
      ? await (await import('./simulator-gorilla-entry.browser-cases.mjs')).checkGorillaEntryInBrowser({...common,fixtures:gorillaEntryCases})
      : marshallLowOnly
      ? await (await import('./simulator-marshall-low.browser-cases.mjs')).checkMarshallLowInBrowser({...common,fixtures:marshallLowCases})
      : williamsLowOnly
      ? await (await import('./simulator-williams-low.browser-cases.mjs')).checkWilliamsLowInBrowser({...common,fixtures:williamsCases})
      : luciusBreakOnly
      ? await (await import('./simulator-lucius-break.browser-cases.mjs')).checkLuciusBreakInBrowser({...common,fixtures:luciusBreakCases})
      : murphyTacticOnly
      ? await (await import('./simulator-murphy-tactic.browser-cases.mjs')).checkMurphyTactic({...common,fixtures:murphyTacticCases})
      : dvaStormOnly
      ? await (await import('./simulator-dva-storm.browser-cases.mjs')).checkStormInBrowser({...common,fixtures:dvaOverdriveCases})
      : dvaOverdriveOnly
      ? await (await import('./simulator-dva-overdrive.browser-cases.mjs')).checkOverdriveInBrowser({...common,fixtures:dvaOverdriveCases})
      : marshallTopClockOnly
      ? await (await import('./simulator-marshall-top-clock.browser-cases.mjs')).checkMarshallTopClock({...common,fixtures:marshallStageCases})
      : marshallStageOnly
      ? await (await import('./simulator-marshall-stage.browser-cases.mjs')).checkMarshallStage({...common,fixtures:marshallStageCases})
      : carlieOnly
      ? await (await import('./simulator-carlie-followup.browser-cases.mjs')).checkCarlie({...common,fixtures:carlieCases})
      : carlieInfernoBlazeLowStarOnly
      ? await (await import('./simulator-carlie-inferno-blaze-low-star.browser-cases.mjs')).checkCarlieInfernoBlaze({...common,fixtures:carlieInfernoBlazeCases})
      : swiftBaseWeaknessLowStarOnly
      ? await (await import('./simulator-swift-base-weakness-low-star.browser-cases.mjs')).checkSwiftBaseWeakness({...common,fixtures:swiftBaseWeaknessCases})
      : swiftStageOnly
      ? await (await import('./simulator-swift-stage.browser-cases.mjs')).checkSwiftStage({...common,fixtures:swiftCases})
      : swiftOnly
      ? await (await import('./simulator-swift-pursuit.browser-cases.mjs')).checkSwift({...common,fixtures:swiftCases})
      : sarahSubmaxOnly
      ? await (await import('./simulator-sarah-submax.browser-cases.mjs')).checkSarahInBrowser({...common,fixtures:sarahCases})
      : luciusEnergyTypedOnly
      ? await (await import('./simulator-lucius-energy-typed.browser-cases.mjs')).checkLuciusEnergyTypedInBrowser({...common,fixtures:luciusEnergyTypedCases})
      : murphyPhysicalTypedOnly
      ? await (await import('./simulator-murphy-physical-typed.browser-cases.mjs')).checkMurphyPhysicalTypedInBrowser({...common,fixtures:murphyPhysicalTypedCases})
      : await checkScarlettInBrowser({...common,fixtures:scarlettCases},marshallBaseOnly,adamBaseOnly)
    assert.deepEqual([...forbiddenLocal],[]);assert.deepEqual([...appOutside],[])
    const freshBinRequests=[...requestedLocal].filter(path=>/^\/(?:data|reports?)(?:\/|$)/.test(path))
    assert.deepEqual(freshBinRequests,[])
    console.log(JSON.stringify({ok:true,browser:product,route:'/',artifact,cases,
      network:{browserDenyProxyProven:proxyProof,appExternalRequests:appOutside.size,freshBinRequests}}))
  }else if(droneInputOnly){
    const {checkDroneInputInBrowser}=await import('./simulator-drone-input.browser-cases.mjs')
    const cases=await checkDroneInputInBrowser({selectValue,click,evalJs,result,waitUntil,marshalName})
    assert.deepEqual([...forbiddenLocal],[]);assert.deepEqual([...appOutside],[])
    console.log(JSON.stringify({ok:true,browser:product,route:'/',artifact,cases,
      network:{browserDenyProxyProven:proxyProof,appExternalRequests:appOutside.size,forbiddenLocalRoutes:forbiddenLocal.size}}))
  }else if(mcgregorEw30Only){
    stage='read synthetic EW30 McGregor IndexedDB keys'
    const keys=await waitUntil(()=>evalJs(`new Promise((resolve,reject)=>{
      const r=indexedDB.open('warlog.reports')
      r.onupgradeneeded=()=>{r.transaction.abort();reject(Error('Report DB not initialized'))}
      r.onerror=()=>reject(r.error)
      r.onsuccess=()=>{const db=r.result,q=db.transaction('bins','readonly').objectStore('bins').getAllKeys();
        q.onerror=()=>{db.close();reject(q.error)};q.onsuccess=()=>{db.close();resolve(q.result)}}
    })`),'real IndexedDB cache')
    assert.deepEqual([...keys].sort(),mcgregorCases.map(x=>x.id).sort())
    assert.equal(await evalJs('localStorage.getItem("warlog.reports.v1")'),null)
    assert.equal(await evalJs('location.pathname'),'/')
    await evalJs(`(()=>{
      const old=IDBObjectStore.prototype.get
      window.__mcgregorBinReads=[]
      window.__restoreMcgregorBinProbe=()=>{IDBObjectStore.prototype.get=old}
      IDBObjectStore.prototype.get=function(key){
        if(this.name==='bins')window.__mcgregorBinReads.push(key)
        return old.call(this,key)
      }
    })()`)
    const copy={
      zh:/^A 麦格雷戈：.*技能表估算：若释放普攻，首发为 1\.35 秒，后续间隔仍为 1\.35 秒。.*不是命中时间。$/,
      en:/^A McGregor: Estimate.*if he attacks.*first basic attack is issued at 1\.35 s.*repeat interval stays 1\.35 s.*dispatch time, not impact time\.$/,
      de:/^A McGregor: Schätzung.*Falls er angreift.*Standardangriff nach 1,35 s.*Intervall bleibt 1,35 s.*Startzeitpunkt, nicht der Trefferzeitpunkt\.$/
    }
    const noteLines=()=>evalJs('Array.from(document.querySelectorAll("[data-sim-experimental-notes] li"),x=>{const c=x.parentElement.parentElement,h=c.tagName==="DIV"?c.querySelector(":scope>b"):null;return (h?h.textContent+" ":"")+x.textContent})')
    const scores=()=>evalJs(`(() => {
      const area=document.querySelector('[data-sim-run-battles]')
      return {total:Number(area.dataset.simRunBattles),seed:Number(area.querySelector('.sim-result-meta > div:last-child dd').textContent.replace(/[^0-9]/g,'')),max:document.querySelector('#simProgressBar').max,
        wins:[...area.querySelectorAll('[data-sim-win-count]')].map(e=>Number(e.dataset.simWinCount)),draws:Number(area.querySelector('[data-sim-draw-count]').textContent)}
    })()`)
    const cases=[]
    const chooseMcgregor=async (side,name)=>{
      const selector='#playerSelect'+side
      const option=await waitUntil(()=>evalJs('Array.from(document.querySelector('+JSON.stringify(selector)+').options)'+
        '.find(o=>o.textContent.startsWith('+JSON.stringify(name+' #')+'))?.value'),name+' selector')
      assert.equal(await selectValue(selector,option),option)
      await waitUntil(()=>evalJs('document.querySelectorAll("#versus .vside")['+side+'].textContent.includes('+
        JSON.stringify(name)+')'),name+' lineup')
    }
    async function mcgregorTrial({key},version,timing){
      stage='actual Simulator / McGregor '+key+' '+version
      assert.equal(await selectValue('#language','en'),'en')
      assert.equal(await selectValue('#simEngine',version),version)
      await evalJs('(() => {window.__smokeSeedReads=0;const original=Math.random;'+
        'window.__smokeRestoreSeed=()=>{Math.random=original;delete window.__smokeRestoreSeed};'+
        'Math.random=()=>{window.__smokeSeedReads++;return 1397/4294967296};return true;})()')
      try{await click('#simRun')}finally{await evalJs('window.__smokeRestoreSeed?.()')}
      const want=version==='v4'?/^V4(?:$|[ ·(])/:/^V4\.1(?:$|[ ·(])/
      const row=await waitUntil(async()=>{const x=await result();return x&&want.test(x.label)&&
        !x.stale&&x.done&&x.progress===500&&x},stage,25000)
      assert.equal(row.model,FIXTURE_MODEL_ID)
      assert.equal(row.scopeHidden,version==='v4')
      const score=await scores()
      assert.equal(score.total,500);assert.equal(score.seed,1397);assert.equal(score.max,500)
      assert.equal(score.wins[0]+score.wins[1]+score.draws,500)
      assert.equal(await evalJs('window.__smokeSeedReads'),1)
      const notes={}
      if(timing)for(const [lang,regex] of Object.entries(copy)){
        assert.equal(await selectValue('#language',lang),lang)
        await waitUntil(()=>evalJs('document.documentElement.lang === '+JSON.stringify(lang)),'McGregor locale '+lang)
        const found=(await noteLines()).filter(x=>regex.test(x))
        assert.equal(found.length,1,(await noteLines()).join(' | '))
        assert.deepEqual(await scores(),score)
        assert.equal(await evalJs('window.__smokeSeedReads'),1,'language change must not start another trial')
        notes[lang]=found[0]
      }
      else assert.doesNotMatch((await noteLines()).join(' | '),/McGregor.*(?:first basic attack|if he attacks|Standardangriff)|麦格雷戈.*首发/i,
        'The EW30 first-dispatch note leaked into a nonadmitted case')
      cases.push({key,version,completed:row.progress,scopeHidden:row.scopeHidden,notes})
    }
    await chooseMcgregor(1,mcgregorOpponent)
    for(const fixture of mcgregorCases){
      await chooseMcgregor(0,fixture.name)
      if(fixture.key==='eligible')await mcgregorTrial(fixture,'v4',false)
      await mcgregorTrial(fixture,'v4.1',fixture.key==='eligible')
    }
    stage='McGregor synthetic-only network and cached-original receipt'
    const binReads=await evalJs('window.__restoreMcgregorBinProbe();window.__mcgregorBinReads')
    assert.deepEqual([...new Set(binReads)].sort(),mcgregorCases.filter(x=>x.key!=='cold-complete').map(x=>x.id).sort())
    assert.deepEqual([...forbiddenLocal],[])
    assert.deepEqual([...appOutside],[])
    const freshBinRequests=[...requestedLocal].filter(path=>/^\/(?:data|reports?)(?:\/|$)/.test(path))
    assert.deepEqual(freshBinRequests,[])
    console.log(JSON.stringify({ok:true,browser:product,route:'/',artifact,cases,indexedDbFixtureBins:keys.length,
      network:{browserDenyProxyProven:proxyProof,appExternalRequests:appOutside.size,
        forbiddenLocalRoutes:forbiddenLocal.size,freshBinRequests,requestedLocal:[...requestedLocal].sort()},
      indexedDbBinReads:mcgregorCases.map(({id,key})=>({key,reads:binReads.filter(x=>x===id).length}))}))
  }else if(luciusOnly){
    stage='verify migrated synthetic Lucius BINs without an HTTP route'
    const keys=await waitUntil(()=>evalJs(`new Promise((resolve,reject)=>{
      const r=indexedDB.open('warlog.reports')
      r.onupgradeneeded=()=>{r.transaction.abort();reject(Error('Report DB not initialized'))}
      r.onerror=()=>reject(r.error)
      r.onsuccess=()=>{const db=r.result,q=db.transaction('bins','readonly').objectStore('bins').getAllKeys();
        q.onerror=()=>{db.close();reject(q.error)};q.onsuccess=()=>{db.close();resolve(q.result)}}
    })`),'real IndexedDB cache')
    assert.deepEqual([...keys].sort(),[marshalId,...luciusCases.map(x=>x.id)].sort())
    assert.equal(await evalJs('localStorage.getItem("warlog.reports.v1")'),null)
    assert.equal(await evalJs('location.pathname'),'/')
    // Observe BIN keys only, never inspect or modify stored values.
    await evalJs(`(()=>{
      const old=IDBObjectStore.prototype.get
      window.__luciusBinReads=[]
      window.__restoreLuciusBinProbe=()=>{IDBObjectStore.prototype.get=old}
      IDBObjectStore.prototype.get=function(key){
        if(this.name==='bins')window.__luciusBinReads.push(key)
        return old.call(this,key)
      }
    })()`)
    const copy={
      zh:/^A 卢修斯 · 骑士精神：若施加主减伤，按技能表估算持续 8 秒。战报未确认实际移除时间。$/,
      en:/^A Lucius · Knight's Spirit: when granted, the primary damage reduction is modeled to last 8 seconds, based on the skill table. Actual removal timing is not verified by reports.$/,
      de:/^A Lucius · Ritterlichkeit: Bei Anwendung hält die primäre Schadensreduktion nach Schätzung aus der Fähigkeitstabelle 8 Sekunden. Der tatsächliche Zeitpunkt der Entfernung ist nicht durch Berichte bestätigt.$/
    }
    const recipientCopy={
      zh:/^A 卢修斯 · 骑士精神.*额外减伤仅限空军.*没有改选目标。$/,
      en:/^A Lucius · Knight's Spirit: the skill table limits the extra damage reduction to Aircraft.*without choosing a replacement\.$/,
      de:/^A Lucius · Ritterlichkeit: Laut Fähigkeitstabelle.*Luftwaffenhelden.*ohne Ersatz übersprungen\.$/
    }
    const noteLines=()=>evalJs('Array.from(document.querySelectorAll("[data-sim-experimental-notes] li"),x=>{const c=x.parentElement.parentElement,h=c.tagName==="DIV"?c.querySelector(":scope>b"):null;return (h?h.textContent+" ":"")+x.textContent})')
    const scores=()=>evalJs(`(() => {
      const area=document.querySelector('[data-sim-run-battles]')
      return {total:Number(area.dataset.simRunBattles),seed:Number(area.querySelector('.sim-result-meta > div:last-child dd').textContent.replace(/[^0-9]/g,'')),max:document.querySelector('#simProgressBar').max,
        wins:[...area.querySelectorAll('[data-sim-win-count]')].map(e=>Number(e.dataset.simWinCount)),draws:Number(area.querySelector('[data-sim-draw-count]').textContent)}
    })()`)
    const cases=[]
    const chooseLucius=async fixture=>{
      const option=await waitUntil(()=>evalJs('Array.from(document.querySelector("#playerSelect0").options)' +
        '.find(o=>o.textContent.startsWith('+JSON.stringify(fixture.name+' #')+'))?.value'),fixture.key+' selector')
      assert.equal(await selectValue('#playerSelect0',option),option)
      await waitUntil(()=>evalJs('document.querySelector("#versus .vside").textContent.includes('+JSON.stringify(fixture.name)+')'),fixture.key+' lineup')
    }
    async function luciusTrial(key,version,eligible){
      stage='actual Simulator / '+key+' '+version
      assert.equal(await selectValue('#language','en'),'en')
      assert.equal(await selectValue('#simEngine',version),version)
      await evalJs('(() => {window.__smokeSeedReads=0;const original=Math.random;' +
        'window.__smokeRestoreSeed=()=>{Math.random=original;delete window.__smokeRestoreSeed};' +
        'Math.random=()=>{window.__smokeSeedReads++;return 1397/4294967296};return true;})()')
      try{await click('#simRun')}finally{await evalJs('window.__smokeRestoreSeed?.()')}
      const want=version==='v4'?/^V4(?:$|[ ·(])/:/^V4\.1(?:$|[ ·(])/
      const row=await waitUntil(async()=>{const x=await result();return x&&want.test(x.label)&&
        !x.stale&&x.done&&x.progress===500&&x},stage,25000)
      assert.equal(row.model,FIXTURE_MODEL_ID)
      assert.equal(row.scopeHidden,version==='v4')
      const score=await scores()
      assert.equal(score.total,500);assert.equal(score.seed,1397);assert.equal(score.max,500)
      assert.equal(score.wins[0]+score.wins[1]+score.draws,500)
      assert.equal(await evalJs('window.__smokeSeedReads'),1)
      const notes={}
      if(eligible) for(const [lang,regex] of Object.entries(copy)){
        assert.equal(await selectValue('#language',lang),lang)
        await waitUntil(()=>evalJs('document.documentElement.lang === '+JSON.stringify(lang)),'Lucius locale '+lang)
        const found=(await noteLines()).filter(x=>regex.test(x))
        assert.equal(found.length,1,(await noteLines()).join(' | '))
        assert.deepEqual(await scores(),score)
        assert.equal(await evalJs('window.__smokeSeedReads'),1,'language change must not start another trial')
        const secondary=(await noteLines()).filter(x=>recipientCopy[lang].test(x))
        assert.equal(secondary.length,1,(await noteLines()).join(' | '))
        notes[lang]={primary:found[0],secondary:secondary[0]}
      }
      else {
        assert.doesNotMatch((await noteLines()).join(' | '),/Lucius.*(?:Knight.s Spirit|primary damage reduction)|卢修斯.*主减伤|Lucius.*Ritterlichkeit/i)
        if(version==='v4.1')assert.match(row.scope,/(?:no.*(?:rules?|changes?).*(?:applied|changed)|nothing changed)/i)
      }
      cases.push({key,version,completed:row.progress,scopeHidden:row.scopeHidden,notes})
    }
    await chooseLucius(luciusCases[0])
    await luciusTrial('eligible','v4',false)
    await luciusTrial('eligible','v4.1',true)
    for(const fixture of luciusCases.slice(1)){
      await chooseLucius(fixture)
      await luciusTrial(fixture.key,'v4.1',false)
    }
    stage='synthetic-only Lucius network receipt'
    const binReads=await evalJs('window.__restoreLuciusBinProbe();window.__luciusBinReads')
    assert.deepEqual([...new Set(binReads)].sort(),luciusCases.map(x=>x.id).sort())
    assert.deepEqual([...forbiddenLocal],[])
    assert.deepEqual([...appOutside],[])
    const freshBinRequests=[...requestedLocal].filter(path=>/^\/(?:data|reports?)(?:\/|$)/.test(path))
    assert.deepEqual(freshBinRequests,[])
    console.log(JSON.stringify({ok:true,browser:product,route:'/',artifact,cases,indexedDbFixtureBins:keys.length,
      network:{browserDenyProxyProven:proxyProof,appExternalRequests:appOutside.size,
        forbiddenLocalRoutes:forbiddenLocal.size,freshBinRequests,requestedLocal:[...requestedLocal].sort()},
      indexedDbBinReads:luciusCases.map(({id,key})=>({key,reads:binReads.filter(x=>x===id).length}))}))
  }else{
  await regular('v4')
  const selectedStock = (await result()).label
  assert.equal(await selectValue('#simEngine', 'v4.1'), 'v4.1')
  const previous = await result()
  assert.equal(previous.label, selectedStock)
  assert.equal(previous.stale, true)
  await regular('v4.1')
  assert.deepEqual(ordinary[0].stats, ordinary[1].stats, 'Same saved army, fixed seed and parameters must produce identical displayed stats when no V4.1 rule changes')
  const acceptedOrdinary = ordinary.map(({ stats, ...receipt }) => receipt)

  stage = 'ordinary DVA unknown eligibility abstains'
  const alphaUnknownOption = await waitUntil(() => evalJs('Array.from(document.querySelector("#playerSelect0").options)' +
    '.find(o=>o.textContent.startsWith(' + JSON.stringify(alphaUnknownFixtureName + ' #') + '))?.value'), 'ordinary unknown Alpha fixture')
  assert.equal(await selectValue('#playerSelect0', alphaUnknownOption), alphaUnknownOption)
  await waitUntil(() => evalJs('document.querySelector("#versus .vside").textContent.includes(' + JSON.stringify(alphaUnknownFixtureName) + ')'),
    'ordinary unknown Alpha fixture selected')
  assert.equal(await selectValue('#simEngine','v4'),'v4')
  await regular('v4')
  const unknownStock = ordinary.at(-1)
  assert.equal(await selectValue('#simEngine','v4.1'),'v4.1')
  await regular('v4.1')
  const unknownAlpha = ordinary.at(-1)
  assert.deepEqual(unknownAlpha.stats, unknownStock.stats, 'Missing EW/rank must preserve the same displayed stock stats')
  const unknownEligibility = await evalJs('({notes:document.querySelectorAll("[data-sim-experimental-notes] li").length,assumptionHidden:document.querySelector("[data-sim-rule-assumption]").hidden})')
  assert.deepEqual(unknownEligibility,{notes:0,assumptionHidden:true},'Missing rank/weapon plus missing opening speed is not an admitted assumption')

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

  stage = 'normal Simulator preferences survive reload'
  const preferenceProbe = () => evalJs(`({
    time:performance.timeOrigin, engine:document.querySelector('#simEngine')?.value,
    sides:[0,1].map(i=>document.querySelector('#playerSelect'+i)?.value)
  })`)
  const selectedPreferences = await preferenceProbe()
  assert.equal(selectedPreferences.engine, 'v4.1')
  assert.ok(selectedPreferences.sides.every(Boolean))
  const reloadPreferences = async (engine, lastTime) => {
    await send('Page.reload', {})
    await waitUntil(async () => {
      const current = await preferenceProbe()
      return current.time !== lastTime && current.engine === engine &&
        current.sides.every((value,i) => value === selectedPreferences.sides[i])
    }, 'saved normal players and engine after reload')
  }
  await reloadPreferences('v4.1',selectedPreferences.time)
  assert.equal(await selectValue('#simEngine','v4'),'v4')
  await reloadPreferences('v4',(await preferenceProbe()).time)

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
  const locales = [], audit = gold17RuntimeAudit()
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
    const coverage = await evalJs(`(() => {
      const group = document.querySelector('section[aria-labelledby="progress-stage-developing"] [data-progress-runtime-coverage]');
      return group && { title: group.querySelector('h4').innerText, labels: [...group.querySelectorAll('li strong')].map(e => e.innerText),
        scope: group.querySelector(':scope > p').innerText, width: group.getBoundingClientRect().width, overflow: group.scrollWidth - group.clientWidth };
    })()`)
    assert.ok(coverage && coverage.width > 0 && coverage.overflow <= 1, 'Visible development coverage fits the narrow viewport: ' + lang)
    assert.match(coverage.title, { zh: /合成测试/, en: /synthetic tests/, de: /synthetischen Tests/ }[lang])
    assert.equal(coverage.labels.length, 2)
    assert.ok(coverage.labels[0].includes(String(audit.native.modeled.definitions)))
    assert.ok(coverage.labels[1].includes(String(audit.runtime.observedAlphaOnly.definitions)))
    for(const n of [audit.runtime.nativeModeledOrObservedExtra.definitions,audit.runtime.nativeModeledOrObservedExtra.families])
      assert.match(coverage.scope,new RegExp('\\b'+n+'\\b'))
    const features=await evalJs('document.querySelector("[data-progress-current-rules]").innerText')
    const inventory=await evalJs('document.querySelector("[data-progress-source-inventory]").nextElementSibling.innerText')
    assert.match(features,{zh:/斯威夫特/,en:/Swift/,de:/Swift/}[lang])
    assert.match(features,{zh:/实战上限尚未确认/,en:/in-game cap remains unverified/,de:/tatsächliche Limit ist nicht bestätigt/}[lang])
    for(const n of [17,168,718,450,255,195])assert.match(inventory,new RegExp('\\b'+n+'\\b'))
    assert.equal(await evalJs('document.querySelector("[data-progress-included]").open'),false)
    await click('[data-progress-included] summary')
    const candidateNotes = await evalJs(`(() => {
      const group = document.querySelector('section[aria-labelledby="progress-stage-done"] [data-progress-included]');
      return group && { title: group.querySelector('summary').innerText, heroes: [...group.querySelectorAll('li strong')].map(e => e.textContent), notes: [...group.querySelectorAll('li p')].map(e => e.textContent) };
    })()`)
    assert.ok(candidateNotes, 'All included release rows stay out of the development backlog: ' + lang)
    assert.match(candidateNotes.title, { zh: /本版改动/, en: /changes in this build/, de: /Änderungen in dieser Version/ }[lang])
    assert.doesNotMatch(row.copy,/尚未发布|not yet released|noch nicht veröffentlicht/)
    assert.equal(candidateNotes.heroes.length, 8)
    assert.equal(candidateNotes.notes.length, 8)
    assert.equal(candidateNotes.heroes[5],STEEL_PROGRESS[lang][0],lang+' DVA Steel Barrage II row')
    const steelRow=candidateNotes.heroes[5]+' '+candidateNotes.notes[5]
    for(const term of [...STEEL_SCOPE[lang],...STEEL_PROGRESS[lang]])assert.ok(steelRow.includes(term),lang+' DVA scope: '+term)
    assert.doesNotMatch(steelRow,/钢铁弹幕Ⅱ型/)
    assert.match(candidateNotes.heroes[0], lang === 'zh' ? /麦格雷戈/ : /McGregor/)
    assert.match(candidateNotes.heroes[1], lang === 'zh' ? /卢修斯/ : /Lucius/)
    assert.match(candidateNotes.heroes[2], lang === 'zh' ? /卢修斯/ : /Lucius/)
    assert.match(candidateNotes.heroes[3], lang === 'zh' ? /墨菲/ : /Murphy/)
    assert.match(candidateNotes.notes[2], {zh:/也不重抽/, en:/without drawing again/, de:/kein Ersatzziel/}[lang])
    assert.match(candidateNotes.notes[3], {zh:/不代表.*减少 32%/, en:/not a flat 32% cut/, de:/nicht pauschal um 32 %/}[lang])
    assert.match(candidateNotes.heroes[4], /Scarlett/)
    assert.match(candidateNotes.notes[4], { zh: /27\.18 秒改为 9 秒/, en: /9 s per grant instead of 27\.18 s/, de: /9 s statt 27,18 s/ }[lang])
    assert.match(candidateNotes.heroes[6], { zh: /不等于零伤害/, en: /not zero damage/, de: /nicht null Schaden/ }[lang])
    assert.match(candidateNotes.notes[7], { zh: /原始战报和历史存档保留/, en: /Raw reports and previous saves are retained/, de: /Originalberichte und frühere Speicherstände bleiben erhalten/ }[lang])
    await click('[data-progress-included] summary')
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
  assert.equal(await evalJs(noDemo), true, 'Progress must not advertise a synthetic example')
  await checkNoOverflow(390)
  assert.ok(!localPaths.has(labPath) && !localPaths.has(labScript), 'Normal routes must not load lab resources')

  stage = 'direct unlisted lab with browser storage and API tripwires'
  await send('Page.enable', {})
  const { identifier:labTripwire } = await send('Page.addScriptToEvaluateOnNewDocument', { source: '(() => {' +
    'const denied=[];window.__labDenied=denied;for(const name of ["localStorage","sessionStorage","indexedDB","cookieStore","fetch","XMLHttpRequest","Worker"]){' +
    'Object.defineProperty(window,name,{configurable:true,get(){denied.push(name);throw Error("Lab tried "+name)}});}' +
    'Object.defineProperty(document,"cookie",{configurable:true,get(){denied.push("cookie:get");throw Error("Lab read cookies")},set(){denied.push("cookie:set");throw Error("Lab wrote cookies")}});' +
    'document.addEventListener("securitypolicyviolation",e=>denied.push(e.violatedDirective));})()' })
  await viewport(1280, 900)
  labSession = true
  await send('Page.navigate', { url: origin + labPath + '?left=1000000000000000001&report=1000000000000000002' })
  await waitUntil(() => evalJs('Boolean(document.querySelector("[data-lab-scenario]:not([disabled])"))'), 'direct routed lab ready')
  assert.deepEqual(await evalJs('window.__labDenied'), [], 'The browser tripwire did not initialize cleanly')
  assert.equal(await evalJs('document.querySelector("#labEngine").value'), 'v4')
  assert.equal(await evalJs('document.querySelectorAll("nav,a,#simDock,#playerSelect0,#playerSelect1,input[type=file]").length'), 0)
  assert.match(await evalJs('document.querySelector("#labPreset").textContent'), /(?:1[.\s,]?)397.*builtin-v4/)
  assert.equal(await checkNoOverflow(1280), 1280)
  const resultProbe = '(() => { const x=document.querySelector("#labResult"), counts=window.__labCounts;' +
    'if(x.hidden || !counts || counts.at(-1)!==1000 || document.querySelector("#labEngine").disabled)return null;' +
    'return {v:x.dataset.engineVersion,hero:x.dataset.scenario,n:Number(x.dataset.completed),counts,' +
    'scope:document.querySelector("#labResultScope").textContent, rule:document.querySelector("#labRule").textContent,' +
    'score:[...document.querySelectorAll("#labScores dd")].map(e=>e.firstChild.nodeValue),' +
    'outcome:document.querySelector("#labScores").innerHTML+"|"+document.querySelector("#labDetail").innerHTML}; })()'
  const trials = []
  const runLab = async (hero, version, lang) => {
    stage = 'direct lab ' + hero + ' ' + version + ' ' + lang
    assert.equal(await selectValue('#labLanguage', lang), lang)
    assert.equal(await selectValue('#labEngine', version), version)
    await evalJs('(() => {window.__labObserver?.disconnect();const p=document.querySelector("#labProgress");window.__labCounts=[];' +
      'window.__labObserver=new MutationObserver(()=>{if(window.__labCounts.at(-1)!==p.value)window.__labCounts.push(p.value)});' +
      'window.__labObserver.observe(p,{attributes:true,attributeFilter:["value"]});return true})()')
    await click('[data-lab-scenario="' + hero + '"]')
    const row = await waitUntil(async () => {
      const current = await evalJs(resultProbe)
      return current?.v === version && current.hero === hero && current.n === 1000 && current
    }, stage, 25000)
    assert.ok(row.counts.length >= 2 && row.counts.every((n, k) => !k || n > row.counts[k-1]), 'Actual progress did not increase monotonically')
    const pair = makeV41DemoPair({ hero, side:0 })
    const direct = simulate4WithEngine(...pair, { ...builtinModel4, seed:1397 }, 1000, { engineVersion:version, taken:true, support:true })
    assert.deepEqual(row.score.slice(0,3), [
      ...direct.wins.slice(0,2).map(n => new Intl.NumberFormat(lang,{style:'percent',maximumFractionDigits:1}).format(n/1000)),
      new Intl.NumberFormat(lang).format(direct.wins[2])
    ], 'Visible outcome must match the native fixed-seed engine run')
    if (version === 'v4.1') for(const clock of direct.engineExperiment.applied) {
      const number = n => new Intl.NumberFormat(lang).format(n)
      assert.ok(row.rule.includes(number(clock.stockFirstMs)) && row.rule.includes(number(clock.firstMs)))
    }
    assert.deepEqual(await evalJs('window.__labDenied'), [], 'The lab attempted to use browser storage or a network API')
    trials.push({ version, hero, locale:lang, completed:row.n, progressUpdates:row.counts.length })
    return row.outcome
  }
  await runLab('dva', 'v4', 'en')
  assert.equal(await selectValue('#labEngine', 'v4.1'), 'v4.1')
  assert.equal(await evalJs('document.querySelector("#labResult").dataset.engineVersion'), 'v4')
  assert.equal(await evalJs('document.querySelector("#labPrevious").hidden'), false)
  const first = await runLab('dva', 'v4.1', 'en')
  assert.equal(await runLab('dva', 'v4.1', 'en'), first, 'Same selected engine, pick and seed changed visible outcome bytes')
  assert.equal(await selectValue('#labEngine', 'v4'), 'v4')
  assert.equal(await evalJs('document.querySelector("#labResult").dataset.engineVersion'), 'v4.1')
  assert.equal(await evalJs('document.querySelector("#labPrevious").hidden'), false)
  await runLab('mcgregor', 'v4', 'en')
  await viewport(390, 844)
  await runLab('mcgregor', 'v4.1', 'de')

  stage = 'direct lab three languages at desktop and mobile'
  const labLocales = []
  const titles = {en:'Seeded simulator',zh:'固定种子模拟',de:'Simulation mit festem Seed'}
  const notices = {en:'No player library',zh:'不读取玩家库',de:'Spielerbibliothek'}
  const screenshots = []
  for (const [width, height] of [[1280,900],[390,844]]) {
    await viewport(width, height)
    for (const [lang, heading] of Object.entries(titles)) {
      assert.equal(await selectValue('#labLanguage', lang), lang)
      assert.equal(await evalJs('document.documentElement.lang'), lang)
      assert.equal(await evalJs('document.querySelector("main h1").textContent'), heading)
      assert.ok((await evalJs('document.querySelector("[data-lab-text=description]").textContent')).includes(notices[lang]))
      assert.equal(await evalJs('document.querySelector("#labProgress").value'), 1000)
      labLocales.push({ lang, width:await checkNoOverflow(width) })
    }
    if (wantsScreenshot) {
      await selectValue('#labLanguage', width === 390 ? 'zh' : 'en')
      await evalJs('window.scrollTo(0,0);new Promise(resolve=>requestAnimationFrame(()=>resolve(true)))')
      const { data } = await send('Page.captureScreenshot', { format:'png', fromSurface:true, captureBeyondViewport:false })
      const png = Buffer.from(data, 'base64')
      assert.equal(png.readUInt32BE(16), width)
      const path = join(mkdtempSync(join(tmpdir(), 'warlog-seeded-shot-')), 'seeded-sim-' + width + '.png')
      writeFileSync(path, png, { mode:0o600 })
      screenshots.push({ path,width })
    }
  }
  assert.ok(labRequests.has(labPath) && labRequests.has(labScript), 'Chrome did not request the lab route and its own entry')
  assert.deepEqual([...labRequests].filter(path=>!labOnly.has(path)), [])
  assert.deepEqual(await evalJs('window.__labDenied'), [])
  labSession = false
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier:labTripwire })
  await send('Page.navigate', { url: origin + '/' })
  assert.equal(await waitUntil(engine, 'ordinary page after leaving the lab'), 'v4')
  assert.equal(await evalJs(noDemo), true)

  stage = 'regular Carlie Inferno Blaze low-star browser cases'
  await viewport(1280, 900)
  const carlieInfernoBlazeBrowser = await countAssertions(() =>
    import('./simulator-carlie-inferno-blaze-low-star.browser-cases.mjs')
      .then(m => m.checkCarlieInfernoBlaze({ selectValue, click, evalJs, result, waitUntil, fixtures: carlieInfernoBlazeCases })))
  stage = 'regular Swift Weakness Targeting low-star browser cases'
  const swiftBaseWeaknessBrowser = await countAssertions(() =>
    import('./simulator-swift-base-weakness-low-star.browser-cases.mjs')
      .then(m => m.checkSwiftBaseWeakness({ selectValue, click, evalJs, result, waitUntil, fixtures: swiftBaseWeaknessCases })))

  stage = 'synthetic-only request receipts'
  assert.equal(forbiddenLocal.size, 0, 'The fixture unexpectedly tried a non-allowlisted local route')
  assert.equal(appOutside.size, 0, 'The app unexpectedly tried to request a nonlocal URL')
  assert.ok(localPaths.has('/progress'), 'Direct /progress did not load from the loopback fixture')
  console.log(JSON.stringify({ ok: true, browser: product, fixture: 'synthetic demos and migrated cached players; backup excluded; no real reports',
    network: { browserDenyProxyProven: proxyProof, appExternalRequests: appOutside.size, forbiddenLocalRoutes: forbiddenLocal.size },
    trials, lab:{ deterministicRepeat:true, requests:[...labRequests], locales:labLocales, screenshots }, ordinary: acceptedOrdinary, resultScreenshots, ordinaryAlphaUnknown: { version: unknownAlpha.effectiveVersion, completed: unknownAlpha.completed, ...unknownEligibility, sameSeedDisplayedStockStats:true }, ordinaryAlpha: { version: ordinaryAlpha.effectiveVersion, completed: ordinaryAlpha.completed }, sameSeedDisplayedStats: true, staleChecks: 3, narrowSimulator, locales,
    browserCases: {
      carlieInfernoBlazeLowStar: { assertions: carlieInfernoBlazeBrowser.assertions, runs: carlieInfernoBlazeBrowser.cases.length,
        cases: carlieInfernoBlazeBrowser.cases.map(({ key, version, completed }) => ({ key, version, completed })) },
      swiftBaseWeaknessLowStar: { assertions: swiftBaseWeaknessBrowser.assertions, runs: swiftBaseWeaknessBrowser.cases.length,
        cases: swiftBaseWeaknessBrowser.cases.map(({ key, version, completed }) => ({ key, version, completed })) },
      totalAssertions: carlieInfernoBlazeBrowser.assertions + swiftBaseWeaknessBrowser.assertions
    } }))
  }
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
