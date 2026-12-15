// The Statistics tab of the game, the way the page draws it: the four troop counts, the damage
// every hero dealt and took as two bars that face each other, and the equivalent damage of the
// drone under each. One renderer serves the analysis of a real report and the result of a
// simulated fight; a side without troop counts or without a drone passes null and gets a dash.
// The text is written in Chinese and translated by lang.js, like the rest of the page.
import { esc } from './format.js'
import { face, droneFace } from './art.js'
import { gorillaHp } from './sim4.js'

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

// A side without a drone, as a simulated fight has, shows no drone band at all. The troops keep
// the whole width; damage and damage taken sit side by side under them, so the panel is half as
// tall and can be read in one look.
const statsHtml = (sides, note) => {
  const drone = sides.some(s => s.drone)
  const column = (band, pick, kind, sub) => '<div class=gs-col>'
    + '<div class=gs-band>' + band + '</div>' + lines(sides, pick, kind)
    + (drone ? '<div class=gs-sub>' + sub + '</div>' + droneLine(sides, pick, kind) : '')
    + '</div>'
  return '<div class=gs>'
    + '<div class=gs-head>' + sides.map((s, j) => '<span class="' + (j ? 'b' : 'a') + '">' + (j ? '防守方' : '进攻方') + ' · <span translate=no>' + esc(s.name) + '</span></span>').join('') + '</div>'
    + '<div class=gs-band>兵力</div>' + unitsLine(sides)
    + '<div class=gs-two>'
    + column('输出', r => r.damage, 'd', '无人机等价输出')
    + column('承伤', r => r.injured, 't', '无人机等价承伤')
    + '</div>'
    + (note ? '<small class=gs-note>' + note + '</small>' : '')
    + '</div>'
}

// A real report: the heroes and the Gorilla of each side, and the drone.
export function statsPanel(a) {
  const sides = a.sides.map(s => ({
    name: s.name,
    units: s.units,
    rows: [
      ...s.heroes.map(h => ({ name: h.name, face: face(h.id, h.weapon), level: h.level, damage: h.damage, injured: h.injured })),
      ...s.support.filter(u => u.unitType === 4).map(u => ({ name: u.name, face: face(u.heroId), damage: u.damage, injured: u.injured }))
    ],
    drone: (d => (d ? { name: '无人机', label: '无人机', face: droneFace(d.level, d.skinId), level: d.level, damage: d.damage, injured: d.injured } : null))(s.support.find(u => u.unitType === 2))
  }))
  return statsHtml(sides, '')
}

// A simulated fight: the same panel over the averages of the runs. The Gorilla is on the field
// and takes damage, so it has a row of its own; the troop counts stay empty, as the engine reads
// no wounded or hospital numbers. The drone has its band: it deals the damage its hits land, which
// is what the engine replays and less than the equivalent damage a report totals for it, and it
// takes none, because the engine has no hit points for it. A hit a shield took still counts as
// damage taken, the way the report counts it.
export function simStats(sides, sim) {
  const model = sides.map((p, j) => ({
    name: p.name,
    units: null,
    rows: [
      ...(p.heroes || []).map((u, k) => ({ name: u.name, face: face(u.id, u.weapon), level: u.level, damage: sim.damage[j][k], injured: sim.taken[j][k] })),
      ...(p.gorilla && sim.takenSupport ? [{ name: p.gorilla.name, face: face(p.gorilla.id), damage: 0, injured: gorillaHp(p.gorilla) > 0 ? sim.takenSupport[j] : null }] : [])
    ],
    drone: p.droneUnit ? { name: '无人机', label: '无人机', face: droneFace(p.droneUnit.level, p.droneSkin), level: p.droneUnit.level, damage: sim.damageSupport ? sim.damageSupport[j] : null, injured: null } : null
  }))
  return statsHtml(model, '模拟含兵力、猩猩承伤、护盾与无人机命中伤害；无人机承伤未建模')
}
