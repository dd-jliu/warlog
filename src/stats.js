// The Statistics tab of the game, the way the page draws it: the four troop counts, the damage
// every hero dealt and took as two bars that face each other, and the equivalent damage of the
// drone under each. One renderer serves the analysis of a real report and the result of a
// simulated fight; a side without troop counts or without a drone passes null and gets a dash.
// The text is written in Chinese and translated by lang.js, like the rest of the page.
import { esc } from './format.js'
import { face, droneFace } from './art.js'
import { gorillaHp } from './sim4.js'
import { isOrdinaryReportAnalysis } from './report-analysis-mode.js'
import { simulationSideSummaryHtml } from './sim-side-summary.js'
import { soldierSettlement } from './soldier-settlement.js'

const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : 0)

// The game cuts a number down to one decimal instead of rounding it: 14.295M shows as 14.2M.
export const short = v => (v == null ? '—' : Math.abs(v) >= 1e6 ? (Math.floor(Math.abs(v) / 1e5) / 10).toFixed(1) + 'M' : Math.round(v).toLocaleString('en-US'))

// The smallest bar still shows a sliver, so a unit that dealt almost nothing is not invisible.
const width = (v, max) => (v > 0 && max > 0 ? Math.max(1.5, Math.min(100, (v / max) * 100)) : 0)

const cell = (row, j, value, max, kind) => (row
  ? '<div class="gs-cell ' + (j ? 'b' : 'a') + '"' + (row.name ? ' title="' + esc(row.name) + '"' : '') + '>'
    + '<div class=gs-face>' + (row.face || '<span>' + esc(row.label) + '</span>') + (row.level ? '<em>Lv.' + row.level + '</em>' : '') + '</div>'
    + '<div class=gs-body><b>' + short(value) + '</b><div class="gs-bar ' + kind + '"><i style="width:' + width(num(value), max).toFixed(1) + '%"></i></div></div></div>'
  : '<div class="gs-cell none"></div>')

// One line per unit of both sides, on one scale, so the two sides can be read against each other.
const lines = (sides, pick, kind) => {
  const rows = sides.map(s => s.rows || [])
  const max = Math.max(1, ...rows.flat().map(r => num(pick(r))))
  const n = Math.max(0, ...rows.map(r => r.length))
  let out = ''
  for (let i = 0; i < n; i++) out += '<div class=gs-row>' + [0, 1].map(j => cell(rows[j][i], j, rows[j][i] ? pick(rows[j][i]) : null, max, kind)).join('') + '</div>'
  return out
}

// The drone has a scale of its own, as in the game: it is read against the other drone.
const droneLine = (sides, pick, kind) => {
  const drones = sides.map(s => s.drone || null)
  const max = Math.max(1, ...drones.filter(Boolean).map(d => num(pick(d))))
  return '<div class=gs-row>' + [0, 1].map(j => cell(drones[j], j, drones[j] ? pick(drones[j]) : null, max, kind)).join('') + '</div>'
}

// The report calls the game's Hospital `injured` and its Injured `wounded` (see src/analyze.js).
const UNITS = [['killed', '阵亡', 'k'], ['hospital', '住院', ''], ['injured', '受伤', ''], ['survive', '存活', 's']]
const unitsLine = sides => '<div class=gs-units>' + [0, 1].map(j => {
  // The defender reads the other way round, so both rows meet in the middle as in the game.
  const cells = (j ? [...UNITS].reverse() : UNITS)
    .map(([key, label, cls]) => '<div class="' + cls + '"><small>' + label + '</small><b>' + (sides[j].units ? Math.round(num(sides[j].units[key])).toLocaleString('en-US') : '—') + '</b></div>')
    .join('')
  return '<div class="gs-u ' + (j ? 'b' : 'a') + '">' + cells + '</div>'
}).join('') + '</div>'


const REPORT_TROOPS = {
  zh: { killed: '阵亡', hospital: '住院', light: '轻伤', survive: '存活',
    a: '进攻方', b: '防守方', entry: '实际入场', missing: '未记录', derived: '按记录推算', conflict: '记录不一致',
    reported: '明写存活', computed: '入场减损失',
    issue: '兵数记录不一致；不补算缺项。', adjusted: '战报另有调整项；不补算缺项。' },
  en: { killed: 'Killed', hospital: 'Hospitalized', light: 'Light injuries', survive: 'Survived',
    a: 'Attacker', b: 'Defender', entry: 'Troops at entry', missing: 'Not recorded', derived: 'Calculated', conflict: 'Counts differ',
    reported: 'Recorded survivors', computed: 'Entry minus losses',
    issue: 'Some troop counts disagree. Missing values are not calculated.', adjusted: 'An additional adjustment is recorded. Missing values are not calculated.' },
  de: { killed: 'Gefallen', hospital: 'Im Lazarett', light: 'Leicht verwundet', survive: 'Überlebt',
    a: 'Angreifer', b: 'Verteidiger', entry: 'Truppen zu Beginn', missing: 'Nicht erfasst', derived: 'Berechnet', conflict: 'Werte weichen ab',
    reported: 'Erfasste Überlebende', computed: 'Beginn minus Verluste',
    issue: 'Truppenangaben widersprechen sich. Fehlende Werte werden nicht berechnet.', adjusted: 'Eine zusätzliche Anpassung ist erfasst. Fehlende Werte werden nicht berechnet.' }
}

const reportTroopsLine = (sides, language) => {
  const locale = ['zh', 'en', 'de'].includes(language) ? language : 'en'
  const c = REPORT_TROOPS[locale], fmt = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 })
  const value = n => esc(n === null ? c.missing : fmt.format(n))
  return '<div class="gs-units gs-report-troops" data-troop-settlement translate="no">' + sides.map(({ units: model }, j) => {
    const side = j ? 'b' : 'a'
    const keys = ['killed', 'hospital', 'light', 'survive']
    const cells = (j ? keys.reverse() : keys).map(key => {
      const row = model.units[key]
      const decoration = key === 'killed' ? 'k' : key === 'survive' ? 's' : ''
      const status = row.state === 'derived' ? c.derived : row.state === 'conflict' ? c.conflict : row.state === 'unknown' ? c.missing : ''
      return '<div class="' + decoration + '" data-troop-kind="' + key + '" data-troop-state="' + row.state + '"><small>'
        + esc(c[key]) + '</small>' + (row.value === null ? '<span aria-hidden="true">—</span>' : '<b>' + value(row.value) + '</b>')
        + (status ? '<small>' + esc(status) + '</small>' : '') + '</div>'
    }).join('')
    const alive = model.units.survive
    const note = alive.state === 'conflict'
      ? '<small class="gs-troop-wide" data-troop-conflict>' + esc(c.reported) + ': ' + value(alive.reported)
        + (alive.fromLoss !== null ? ' · ' + esc(c.computed) + ': ' + value(alive.fromLoss) : '') + '</small>'
      : ''
    return '<div class="gs-u ' + side + '"><small class="gs-troop-wide" data-troop-entry>' + esc(c[side]) + ' · '
      + esc(c.entry) + ': ' + value(model.entry) + '</small>' + cells + note
      + (model.issues.length ? '<small class="gs-troop-wide">' + esc(c.issue) + '</small>' : '')
      + (model.adjusted ? '<small class="gs-troop-wide">' + esc(c.adjusted) + '</small>' : '') + '</div>'
  }).join('') + '</div>'
}

// Unverified modes expose literal wire fields, not the ordinary PvP category mapping
// or arithmetic. Keep each typed row separate and preserve explicit zero vs omission.
const RAW_TROOPS = {
  zh:{title:'战报兵数字段（此模式的结算规则未验证）', sides:['进攻方','防守方'], missing:'未记录',
    fields:['入场字段','结算兵数字段','类型','总数字段','损失字段','死亡字段','受伤字段','负伤字段','调整字段']},
  en:{title:'Recorded troop fields (settlement rules not verified for this mode)', sides:['Attacker','Defender'], missing:'Not recorded',
    fields:['Entry field','End count field','Type','Total field','Loss field','Dead field','Injured field','Wounded field','Adjustment field']},
  de:{title:'Erfasste Truppenfelder (Abrechnung für diesen Modus nicht bestätigt)', sides:['Angreifer','Verteidiger'], missing:'Nicht erfasst',
    fields:['Startfeld','Endbestandsfeld','Typ','Gesamtfeld','Verlustfeld','Todesfeld','Verletztenfeld','Verwundetenfeld','Anpassungsfeld']},
}
const recordedTroopFields = (report, language) => {
  const locale=['zh','en','de'].includes(language)?language:'en'
  const c=RAW_TROOPS[locale], fmt=new Intl.NumberFormat(locale)
  const row=(field,label,value,signed=false)=>{
    const seen=Number.isSafeInteger(value)&&(signed||value>=0)
    return '<span data-troop-raw-field="'+field+'" data-troop-raw-state="'+(seen?'observed':'unknown')+'">'
      +esc(label)+': '+(seen?'<b>'+esc(fmt.format(value))+'</b>':esc(c.missing))+'</span>'
  }
  return '<div class="gs-units gs-report-troops" data-troop-mode="observed-only" translate="no"><p>'+esc(c.title)+'</p>'
    +[0,1].map(j=>{
      const side=report?.sides?.[j]
      const raw=Array.isArray(side?.lostDetail)?side.lostDetail:[]
      const labels=['soldierId','total','lost','dead','injured','wounded','degrade']
      return '<div class="gs-u '+(j?'b':'a')+'"><strong>'+esc(c.sides[j])+'</strong>'
        +row('soldiers',c.fields[0],side?.soldiers)+row('soldierCount',c.fields[1],side?.soldierCount)
        +raw.map(item=>'<div class="gs-troop-wide" data-troop-raw-row>'+labels.map((key,i)=>row(key,c.fields[i+2],item?.[key],key==='degrade')).join(' · ')+'</div>').join('')
        +'</div>'
    }).join('')+'</div>'
}

// A side without a drone, as a simulated fight has, shows no drone band at all. The troops keep
// the whole width; damage and damage taken sit side by side under them, so the panel is half as
// tall and can be read in one look.
const statsHtml = (sides, note, drawTroops = unitsLine, summaries = null) => {
  const drone = sides.some(s => s.drone)
  const column = (band, pick, kind, sub) => '<div class=gs-col>'
    + '<div class=gs-band>' + band + '</div>' + lines(sides, pick, kind)
    + (drone ? '<div class=gs-sub>' + sub + '</div>' + droneLine(sides, pick, kind) : '')
    + '</div>'
  return '<div class=gs' + (summaries ? ' data-sim-stats' : '') + '>'
    + '<div class=gs-head' + (summaries ? ' data-sim-side-head' : '') + '>' + sides.map((s, j) => {
      const role = j ? '防守方' : '进攻方'
      const side = j ? 'b' : 'a'
      return summaries
        ? '<div class="' + side + ' sim-side-id"><div class=sim-stats-name><span>' + role + '</span> · <span class=sim-side-name translate=no title="' + esc(s.name) + '">' + esc(s.name) + '</span></div>' + simulationSideSummaryHtml(summaries[j]) + '</div>'
        : '<span class="' + side + '">' + role + ' · <span translate=no>' + esc(s.name) + '</span></span>'
    }).join('') + '</div>'
    + '<div class=gs-band>兵力</div>' + drawTroops(sides)
    + '<div class=gs-two>'
    + column('输出', r => r.damage, 'd', '无人机等价输出')
    + column('承伤', r => r.injured, 't', '无人机等价承伤')
    + '</div>'
    + (note ? '<small class=gs-note>' + note + '</small>' : '')
    + '</div>'
}

// A real report: the heroes and the Gorilla of each side, and the drone.
export function statsPanel(a, report, language = 'zh') {
  const ordinary=isOrdinaryReportAnalysis(report)
  const sides = a.sides.map((s, j) => ({
    name: s.name,
    units: ordinary ? soldierSettlement(report?.sides?.[j]) : null,
    rows: [
      ...s.heroes.map(h => ({ name: h.name, face: face(h.id, h.weapon), level: h.level, damage: h.damage, injured: h.injured })),
      ...s.support.filter(u => u.unitType === 4).map(u => ({ name: u.name, face: face(u.heroId), damage: u.damage, injured: u.injured }))
    ],
    drone: (d => (d ? { name: '无人机', label: '无人机', face: droneFace(d.level, d.skinId), level: d.level, damage: d.damage, injured: d.injured } : null))(s.support.find(u => u.unitType === 2))
  }))
  return statsHtml(sides, '', ordinary ? model => reportTroopsLine(model, language) : () => recordedTroopFields(report, language))
}

// A simulated fight: the same panel over the averages of the runs. The Gorilla is on the field
// and takes damage, so it has a row of its own; the troop counts stay empty, as the engine reads
// no wounded or hospital numbers. The drone has its band: it deals the damage its hits land, which
// is what the engine replays and less than the equivalent damage a report totals for it, and it
// takes none, because the engine has no hit points for it. A hit a shield took still counts as
// damage taken, the way the report counts it.
export function simStats(sides, sim, summaries = null) {
  const model = sides.map((p, j) => ({
    name: p.name,
    units: null,
    rows: [
      ...(p.heroes || []).map((u, k) => ({ name: u.name, face: face(u.id, u.weapon), level: u.level, damage: sim.damage[j][k], injured: sim.taken[j][k] })),
      ...(p.gorilla && sim.takenSupport ? [{ name: p.gorilla.name, face: face(p.gorilla.id), damage: 0, injured: gorillaHp(p.gorilla) > 0 ? sim.takenSupport[j] : null }] : [])
    ],
    drone: p.droneUnit ? { name: '无人机', label: '无人机', face: droneFace(p.droneUnit.level, p.droneSkin), level: p.droneUnit.level, damage: sim.damageSupport ? sim.damageSupport[j] : null, injured: null } : null
  }))
  return statsHtml(model, '模拟含兵力、猩猩承伤、护盾与无人机命中伤害；无人机承伤未建模', unitsLine, summaries)
}
