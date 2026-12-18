import { heroes } from './dict/heroes.js'
import { esc } from './format.js'
import { builtinModel4 } from './sim4.js'
import { makeV41DemoPair, simulate4AsyncWithEngine } from './sim41.js'

const SEED = 1397, RUNS = 1000
const model = Object.freeze({ ...builtinModel4, seed: SEED })
const scenarios = Object.freeze({ dva: 'DVA', mcgregor: 'McGregor' })
const versionName = version => version === 'v4.1' ? 'V4.1 Alpha' : 'V4'
const copy = {
  zh: { title: '固定种子模拟', language: '语言', description: '只使用内置的合成阵容和模型，不读取玩家库、战报或线上拟合参数。结果不是实战胜率。',
    setup: '内置示例', engine: '引擎', alpha: '实验版', seed: '固定种子', model: '模型', runDva: '运行 DVA', runMcGregor: '运行麦格雷戈',
    progress: '模拟进度', ready: '选择引擎后，点击任一示例运行 1,000 场。', running: '正在模拟…', done: '模拟完成。',
    error: '未能完成这次模拟，请重试。', previous: '下方保留的是上次结果；更换引擎后请重新运行。',
    sideA: 'A 方胜率', sideB: 'B 方胜率', draws: '平局', seconds: '平均战斗时长', time: n => n + ' 秒', battles: n => n + ' 场',
    first: '首攻调整', noChange: '此结果未应用实验性首攻调整。', ms: n => n + ' 毫秒', unit: '单位', dealt: '平均输出', taken: '平均承伤', drone: '无人机', gorilla: '猩猩' },
  en: { title: 'Seeded simulator', language: 'Language', description: 'Runs only with built-in synthetic lineups and model parameters. No player library, battle reports or live Fit data are used. Results are not real win rates.',
    setup: 'Built-in examples', engine: 'Engine', alpha: 'Experimental', seed: 'Fixed seed', model: 'Model', runDva: 'Run DVA', runMcGregor: 'Run McGregor',
    progress: 'Simulation progress', ready: 'Choose an engine, then run either 1,000-battle example.', running: 'Simulating…', done: 'Simulation complete.',
    error: 'The simulation could not finish. Please try again.', previous: 'This is the previous result. Run again to use the selected engine.',
    sideA: 'Side A win share', sideB: 'Side B win share', draws: 'Draws', seconds: 'Mean battle duration', time: n => n + ' s', battles: n => n + ' battles',
    first: 'Opening attack adjustment', noChange: 'No experimental opening attack adjustment was applied.', ms: n => n + ' ms', unit: 'Unit', dealt: 'Mean damage dealt', taken: 'Mean damage taken', drone: 'Drone', gorilla: 'Gorilla' },
  de: { title: 'Simulation mit festem Seed', language: 'Sprache', description: 'Verwendet nur integrierte synthetische Aufstellungen und Modellparameter. Spielerbibliothek, Kampfberichte und Live-Fit-Daten werden nicht geladen. Die Ergebnisse sind keine echten Siegquoten.',
    setup: 'Integrierte Beispiele', engine: 'Engine', alpha: 'Experimentell', seed: 'Fester Seed', model: 'Modell', runDva: 'DVA starten', runMcGregor: 'McGregor starten',
    progress: 'Simulationsfortschritt', ready: 'Engine wählen und eines der Beispiele mit je 1.000 Kämpfen starten.', running: 'Simulation läuft…', done: 'Simulation abgeschlossen.',
    error: 'Die Simulation konnte nicht abgeschlossen werden. Bitte erneut versuchen.', previous: 'Hier steht das vorige Ergebnis. Starte erneut, um die gewählte Engine zu verwenden.',
    sideA: 'Sieganteil Seite A', sideB: 'Sieganteil Seite B', draws: 'Unentschieden', seconds: 'Mittlere Kampfdauer', time: n => n + ' s', battles: n => n + ' Kämpfe',
    first: 'Anpassung des ersten Angriffs', noChange: 'Es wurde keine experimentelle Anpassung des ersten Angriffs angewandt.', ms: n => n + ' ms', unit: 'Einheit', dealt: 'Ø Schaden ausgeteilt', taken: 'Ø Schaden erlitten', drone: 'Drohne', gorilla: 'Gorilla' }
}

const el = id => document.getElementById(id)
const engine = el('labEngine'), language = el('labLanguage'), progress = el('labProgress')
const panel = el('labResult'), buttons = [...document.querySelectorAll('[data-lab-scenario]')]
const initial = (navigator.language || 'en').toLowerCase().split(/[-_]/)[0]
const knownLanguage = value => value === 'zh' || value === 'de' ? value : 'en'
let locale = knownLanguage(initial)
let active = null, last = null, failed = false
language.value = locale
progress.max = RUNS

const num = (n, digits = 0) => new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(n)
const wholeSeed = () => String(SEED)
const scenarioName = hero => locale === 'zh' && hero === 'mcgregor' ? heroes[50013].zh : scenarios[hero]
const percent = n => new Intl.NumberFormat(locale, { style:'percent', maximumFractionDigits:1 }).format(n / RUNS)
function paintProgress() {
  const count = active ? active.count : last && !failed ? RUNS : 0
  el('labProgressWrap').hidden = !active && !last
  el('labProgressCount').textContent = num(count) + ' / ' + num(RUNS)
  progress.value = count
}

function paintState() {
  const c = copy[locale]
  const busy = active !== null
  engine.disabled = busy
  buttons.forEach(button => { button.disabled = busy })
  el('labStatus').textContent = busy ? c.running : failed ? c.error : last ? c.done : c.ready
  el('labPrevious').hidden = !last || engine.value === last.version
  paintProgress()
}

function paintResult() {
  if (!last) return
  const c = copy[locale], { hero, sim, sides, version } = last
  panel.hidden = false
  panel.dataset.engineVersion = version
  panel.dataset.scenario = hero
  panel.dataset.completed = String(sim.runs)
  el('labResultTitle').textContent = versionName(version) + ' · ' + scenarioName(hero)
  el('labResultScope').textContent = c.battles(num(sim.runs)) + ' · ' + c.seed + ' ' + wholeSeed()
  const clock = sim.engineExperiment?.applied[0]
  el('labRule').textContent = clock
    ? c.first + ' · ' + scenarioName(hero) + ' · ' + c.ms(num(clock.stockFirstMs)) + ' → ' + c.ms(num(clock.firstMs))
    : c.noChange
  const scores = [[c.sideA, percent(sim.wins[0]), num(sim.wins[0]) + ' / ' + num(sim.runs)],
    [c.sideB, percent(sim.wins[1]), num(sim.wins[1]) + ' / ' + num(sim.runs)],
    [c.draws, num(sim.wins[2])], [c.seconds, c.time(num(sim.seconds, 1))]]
  el('labScores').innerHTML = scores.map(([label, value, note]) => '<div><dt>' + esc(label) + '</dt><dd>' + esc(value) +
    (note ? '<small>' + esc(note) + '</small>' : '') + '</dd></div>').join('')
  const heroName = id => (locale === 'en' ? heroes[id]?.name : heroes[id]?.[locale]) || heroes[id]?.name || '#' + id
  const cell = n => n == null ? '—' : num(n)
  el('labDetail').innerHTML = sides.map((side, j) => {
    const rows = side.heroes.map((unit, k) => [heroName(unit.id), sim.damage[j][k], sim.taken[j][k]])
    if (side.gorilla) rows.push([c.gorilla, 0, sim.takenSupport[j]])
    if (side.droneUnit) rows.push([c.drone, sim.damageSupport[j], null])
    return '<table><caption>' + esc(scenarioName(hero) + ' ' + 'AB'[j]) + '</caption><thead><tr>' +
      [c.unit, c.dealt, c.taken].map(label => '<th scope="col">' + esc(label) + '</th>').join('') +
      '</tr></thead><tbody>' + rows.map(([name, dealt, taken]) => '<tr><th scope="row">' + esc(name) + '</th><td>' +
      esc(cell(dealt)) + '</td><td>' + esc(cell(taken)) + '</td></tr>').join('') + '</tbody></table>'
  }).join('')
}

function localize() {
  const c = copy[locale]
  document.documentElement.lang = locale
  document.title = 'Warlog · ' + c.title
  for (const node of document.querySelectorAll('[data-lab-text]')) node.textContent = c[node.dataset.labText]
  engine.options[1].textContent = versionName('v4.1') + ' · ' + c.alpha
  el('labPreset').textContent = c.seed + ' ' + wholeSeed() + ' · ' + c.model + ' ' + model.id
  paintResult()
  paintState()
}

async function run(hero) {
  if (!Object.hasOwn(scenarios, hero) || active) return
  const requested = engine.value === 'v4.1' ? 'v4.1' : 'v4'
  const job = { count: 0 }
  active = job
  failed = false
  paintState()
  try {
    const sides = makeV41DemoPair({ hero, side:0 })
    const sim = await simulate4AsyncWithEngine(sides[0], sides[1], model, RUNS,
      { engineVersion: requested, taken:true, support:true }, {
        isCurrent: () => active === job,
        onProgress: count => { job.count = count; paintProgress() }
      })
    if (!sim || active !== job) return
    const version = sim.engineExperiment?.effective ?? 'v4'
    if (sim.runs !== RUNS || version !== requested) throw Error('Unexpected seeded simulation result')
    last = { hero, sides, sim, version }
    paintResult()
  } catch {
    failed = true
  } finally {
    if (active === job) { active = null; paintState() }
  }
}

for (const button of buttons) button.addEventListener('click', () => run(button.dataset.labScenario))
engine.addEventListener('change', paintState)
language.addEventListener('change', () => { locale = knownLanguage(language.value); localize() })
localize()
