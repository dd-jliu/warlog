// Renders the battle analysis of one report and the comparison of two reports.
// The text is written in Chinese and translated by lang.js, like the rest of the page.
import { esc, fmt } from './format.js'
import { analyze, advice, mirror, compareReports } from './analyze.js'
import { skills as skillTable } from './dict/skills.js'
import { skillIcons } from './dict/skillicons.js'
import { buffChart } from './buffs.js'
import { iconImage } from './art.js'
import { scienceName, scienceIcon } from './lookup.js'

const pct = v => (v == null ? '—' : (v * 100).toFixed(1) + '%')
const share = (part, whole) => (whole > 0 ? part / whole : null)
const RATES = ['critRate', 'frontShare']
const COUNTS = ['weapon', 'drone', 'chip', 'soldiers', 'remaining', 'control']

const metric = (key, v) => {
  if (v == null) return '—'
  if (RATES.includes(key)) return pct(v)
  if (COUNTS.includes(key)) return Math.round(v).toLocaleString('en-US')
  return fmt(v)
}
const delta = (key, d) => {
  if (d == null) return '—'
  const sign = d > 0 ? '+' : ''
  if (RATES.includes(key)) return sign + (d * 100).toFixed(1) + 'pp'
  if (COUNTS.includes(key)) return sign + Math.round(d).toLocaleString('en-US')
  return sign + fmt(d)
}

const skillIcon = id => {
  const name = skillTable[id]?.[2]
  const src = name && skillIcons[name]
  return src ? '<img class="iconimg" alt="" src="' + src + '">' : ''
}
// Skills have no readable name in the data, so a skill without an icon shows its id.
const skillCell = id => (id ? skillIcon(id) || '<span class=muted>#' + id + '</span>' : '<span>其他</span>')

// The three skills that dealt the most damage; skill 0 is an action without a skill id.
const topSkills = h => {
  const list = h.skills.filter(k => k.damage > 0).slice(0, 3)
  if (!list.length) return '—'
  return list.map(k => '<span>' + skillCell(k.skillId) + fmt(k.damage) + '</span>').join('')
}

const HEAD = '<div class=h>英雄</div><div class=h>输出</div><div class=h>占比</div><div class=h>承伤</div><div class=h>暴击率</div><div class=h>被控</div><div class=h>主要技能</div>'

const row = (h, s) => '<div translate=no>' + esc(h.name) + '</div>'
  + '<div>' + fmt(h.damage) + '</div>'
  + '<div>' + pct(share(h.damage, s.heroDamage)) + '</div>'
  + '<div>' + fmt(h.injured) + '</div>'
  + '<div>' + pct(h.critRate) + '</div>'
  + '<div>' + (h.control || '—') + '</div>'
  + '<div class=sk>' + topSkills(h) + '</div>'

const sideHead = (a, j) => {
  const s = a.sides[j]
  // A monster side has no player name, so it shows its monster id instead.
  const who = s.monster ? '怪物 <span translate=no>#' + s.monster + '</span>' : '<span translate=no>' + esc(s.name) + '</span>'
  return '<h4 class=ah>' + (j ? '防守方' : '进攻方') + ' · ' + who + '</h4>'
}

const sideBlock = (a, j) => {
  const s = a.sides[j]
  return sideHead(a, j)
    + '<div class=atable>' + HEAD + s.heroes.map(h => row(h, s)).join('') + '</div>'
    + '<div class=asum>总输出 ' + fmt(s.damage)
    + ' · 支援单位输出占比 ' + pct(share(s.supportDamage, s.damage))
    + ' · 兵力剩余 ' + fmt(s.remaining) + ' / ' + fmt(s.soldiers)
    + ' · 暴击率 ' + pct(s.critRate) + '</div>'
}

const noteText = (n, a) => {
  const who = n.side != null ? (n.side ? '防守方' : '进攻方') : ''
  switch (n.kind) {
    case 'gap': return n.label + ': ' + (n.behind ? '防守方' : '进攻方') + ' 落后 ' + n.pct.toFixed(1) + '%'
    case 'focus': return who + ' 输出集中在 ' + n.hero + ' (' + pct(n.share) + ')'
    case 'control': return n.hero + ' 被控制次数 ' + n.count
    case 'front': return who + ' 前排承伤占比 ' + pct(n.share)
    case 'support': return who + ' 支援单位输出占比 ' + pct(n.share)
    case 'crit': return who + ' 暴击率更高: ' + pct(n.rate) + ' (对方 ' + pct(n.other) + ')'
    default: return '胜负未判定: 双方都还有兵力'
  }
}

const adviceText = n => {
  switch (n.kind) {
    case 'gap': return n.label + ': ' + (n.diff < 0 ? '落后 ' : '领先 ') + (n.ratio != null ? Math.abs(n.ratio * 100).toFixed(1) + '%' : Math.abs(Math.round(n.diff))) + ' (你 ' + metric(n.key, n.mine) + ' · 对方 ' + metric(n.key, n.theirs) + ')'
    case 'carry': return '输出集中在 ' + n.hero + ' (' + pct(n.share) + '), 建议培养第二输出点'
    case 'weak': return n.hero + ' 输出占比仅 ' + pct(n.share) + ', 装备评分 ' + fmt(n.gear) + ', 专武 Lv.' + n.weapon
    default: return n.hero + ' 全场没有造成伤害 (技能释放次数 ' + n.casts + '), 检查是否被控制或站位'
  }
}

const adviceBlock = (a, j) => {
  const list = advice(a, j)
  if (!list.length) return ''
  return '<h4 class=ah>建议</h4><ul class=notes>' + list.map(n => '<li>' + adviceText(n) + '</li>').join('') + '</ul>'
    + '<small>以下建议来自这份战报的数值对比，不是游戏公式的结论。</small>'
}

const mirrorBlock = (a, j) => {
  const list = mirror(a, j)
  if (!list.length) return ''
  const row = (tag, h) => '<div>' + tag + '</div><div>' + h.level + ' · ' + h.star + '</div><div>' + h.weapon + '</div><div>' + fmt(h.gearScore) + '</div><div>' + pct(h.share) + '</div><div>' + pct(h.critRate) + '</div><div>' + (h.control || '—') + '</div>'
  return '<h4 class=ah>同英雄对比</h4><div class=atable><div class=h>英雄</div><div class=h>等级 · 星级</div><div class=h>专武</div><div class=h>装备评分</div><div class=h>输出占比</div><div class=h>暴击率</div><div class=h>被控</div>'
    + list.flatMap(m => [row('你 · ' + esc(m.name), m.mine), row('对方 · ' + esc(m.name), m.theirs)]).join('') + '</div>'
}

// Why the fight went the way it did: the verdict, the observations, the advice for one
// side, the same hero on both sides, and one table per side.
const analysisTop = (a, side) => {
  const head = a.winner == null
    ? '时长 ' + a.duration.toFixed(1) + ' 秒 · 胜负未判定'
    : '时长 ' + a.duration.toFixed(1) + ' 秒 · ' + (a.winner ? '防守方' : '进攻方') + ' <span translate=no>' + esc(a.sides[a.winner].name) + '</span> 获胜'
  const notes = a.notes.length ? '<ul class=notes>' + a.notes.map(n => '<li>' + noteText(n, a) + '</li>').join('') + '</ul>' : ''
  const stray = a.stray.damage > 0 ? '<div class=asum>未归属伤害 (召唤物) ' + fmt(a.stray.damage) + '</div>' : ''
  return '<div class=pair><b>战报分析</b><small>' + head + '</small></div>'
    + notes + adviceBlock(a, side) + mirrorBlock(a, side) + sideBlock(a, 0) + sideBlock(a, 1) + stray
    + '<small>数据来自这份战报的动作日志与每单位统计，只描述数值，不解释游戏规则。</small>'
}

export function analysisPanel(report, side = 0) {
  return analysisTop(analyze(report), side)
}

// Attribute rows for the two-column table. dir says which side is ahead: 1 the higher
// value, -1 the lower one, 0 neither, because a bigger number is not always better.
const SIDE_ROWS = [
  ['power', '英雄战力', 1],
  ['tech', '科技战力', 1],
  ['soldierPower', '兵力战力', 1],
  ['card', '战术卡战力', 1],
  ['decor', '装饰战力', 1],
  ['form', '阵型装备', 1],
  ['gear', '装备评分', 1],
  ['weapon', '专武等级', 1],
  ['drone', '无人机等级', 1],
  ['chip', '芯片总等级', 1],
  ['soldiers', '兵力', 1],
  ['remaining', '兵力剩余', 1],
  ['damage', '总输出', 1],
  ['injured', '承伤', -1],
  ['critRate', '暴击率', 1],
  ['control', '被控制次数', -1],
  ['frontShare', '前排承伤占比', 0]
]
const sidePick = (s, key) => (key in s.profile ? s.profile[key] : s[key])

// Both sides as two columns of the same attributes.
export function sideCompare(a) {
  const [x, y] = a.sides
  const cell = (key, v, lead) => '<div' + (lead ? ' class=lead' : '') + '>' + metric(key, v) + '</div>'
  const rows = SIDE_ROWS.map(([key, label, dir]) => {
    const p = sidePick(x, key)
    const q = sidePick(y, key)
    const ahead = !dir || p == null || q == null || p === q ? -1 : (dir > 0 ? p > q : p < q) ? 0 : 1
    return '<div>' + label + '</div>' + cell(key, p, ahead === 0) + cell(key, q, ahead === 1)
  }).join('')
  return '<h4 class=ah>双方属性对比</h4><div class="atable c3"><div class=h>指标</div><div class=h><span translate=no>' + esc(x.name) + '</span> · 进攻方</div><div class=h><span translate=no>' + esc(y.name) + '</span> · 防守方</div>' + rows + '</div>'
}

// One line per research branch: the same branch of both sides always sits on the same row.
export function scienceRows(sides) {
  const lists = sides.map(s => new Map((s.science || []).map(t => [t.scienceTabId, t.progress || 0])))
  const ids = [...new Set(lists.flatMap(m => [...m.keys()]))].sort((a, b) => a - b)
  return ids.map(id => ({ id, progress: lists.map(m => (m.has(id) ? m.get(id) : null)) }))
}

// Research progress of both sides as two bars per branch, on a 0-100% scale.
export function scienceCompare(report) {
  const sides = report.sides || []
  const rows = scienceRows(sides)
  if (!rows.length) return ''
  const head = '<div class=h>科技分支</div>' + sides.map((s, i) => '<div class=h>' + (i ? '防守方' : '进攻方') + ' · <span translate=no>' + esc(s.name) + '</span></div>').join('')
  const body = rows.map(row => {
    const lead = row.progress.every(v => v != null) && row.progress[0] !== row.progress[1] ? (row.progress[0] > row.progress[1] ? 0 : 1) : -1
    // The defender's value sits left of its bar, so both numbers face each other in the middle.
    const cells = row.progress.map((v, i) => {
      const bar = '<span class=track><i style="width:' + (v == null ? 0 : Math.min(100, Math.max(0, v))) + '%"></i></span>'
      const value = '<b>' + (v == null ? '—' : v + '%') + (lead === i ? '<i class=up>▲</i>' : '') + '</b>'
      return '<div class="c ' + (i ? 'b' : 'a') + (lead === i ? ' lead' : '') + '">' + (i ? value + bar : bar + value) + '</div>'
    }).join('')
    return '<div class=n translate=no>' + iconImage(scienceIcon(row.id), 'tech') + esc(scienceName(row.id)) + '</div>' + cells
  }).join('')
  return '<h4 class=ah>科技进度对比</h4><div class="cmp n' + sides.length + '">' + head + body + '</div>'
}

// The bottom of the analysis page: research progress and buffs as aligned two-column charts.
export function detailCompare(report, lang = 'name') {
  return scienceCompare(report) + '<h4 class=ah>双方加成对比</h4>' + buffChart(report.sides || [], lang)
}

// How often each skill was cast, how often it hit and how much it dealt.
export function castPanel(a) {
  const block = j => {
    const rows = []
    for (const h of a.sides[j].heroes) {
      h.skills.filter(k => k.casts > 0).forEach((k, i) => {
        rows.push('<div>' + (i ? '' : '<span translate=no>' + esc(h.name) + '</span>') + '</div>'
          + '<div class=sk>' + skillCell(k.skillId) + '</div>'
          + '<div>' + k.casts + '</div><div>' + k.hits + '</div><div>' + fmt(k.damage) + '</div><div>' + pct(share(k.damage, h.damage)) + '</div>')
      })
    }
    return sideHead(a, j) + '<div class="atable c6"><div class=h>英雄</div><div class=h>技能</div><div class=h>释放次数</div><div class=h>命中</div><div class=h>伤害</div><div class=h>占该英雄</div>' + rows.join('') + '</div>'
  }
  return '<h4 class=ah>技能触发次数</h4>' + block(0) + block(1)
}

// Damage per second for both sides, with the biggest cast of each second marked, and the
// highest-damage casts in time order.
export function timelinePanel(a) {
  const who = new Map()
  for (const s of a.sides) {
    for (const h of s.heroes) who.set(h.index, h.name)
    for (const u of s.support) who.set(u.index, u.name)
  }
  const top = new Map()
  for (const e of a.events) {
    if (!(e.damage > 0) || e.side < 0) continue
    const key = Math.floor(e.t) + ':' + e.side
    if (!top.has(key) || e.damage > top.get(key).damage) top.set(key, e)
  }
  const max = Math.max(1, ...a.timeline.flatMap(b => b.damage))
  const mark = (sec, side) => {
    const e = top.get(sec + ':' + side)
    return '<i class="m s' + side + '">' + (e && e.skillId ? skillIcon(e.skillId) : '') + '</i>'
  }
  const cols = a.timeline.map(b => {
    const sec = Math.round(b.t)
    const ha = Math.max(1, Math.round((b.damage[0] / max) * 100))
    const hb = Math.max(1, Math.round((b.damage[1] / max) * 100))
    return '<div class=tlcol>' + mark(sec, 0) + mark(sec, 1)
      + '<div class=tlbar><i class=a style="height:' + ha + '%"></i><i class=b style="height:' + hb + '%"></i></div><small>' + sec + '</small></div>'
  }).join('')
  const biggest = a.events.filter(e => e.damage > 0 && e.side >= 0).sort((x, y) => y.damage - x.damage).slice(0, 40).sort((x, y) => x.t - y.t)
  const rows = biggest.map(e => '<div>' + e.t.toFixed(1) + ' 秒</div>'
    + '<div>' + (e.side ? '防守方' : '进攻方') + ' · <span translate=no>' + esc(who.get(e.index) || '#' + e.index) + '</span></div>'
    + '<div class=sk>' + skillCell(e.skillId) + '</div>'
    + '<div>' + fmt(e.damage) + '</div>'
    + '<div>' + e.hits + ' 次命中' + (e.crits ? ' · 暴击 ' + e.crits : '') + '</div>').join('')
  return '<h4 class=ah>时间线</h4><small>每秒双方输出 · 上排进攻方，下排防守方，方块是该秒伤害最高的一次释放</small><div class=tl>' + cols + '</div>'
    + '<h4 class=ah>事件列表</h4><small>伤害最高的 40 次释放，按时间排序。</small><div class=evlist>' + rows + '</div>'
}

// Everything the analysis tab shows above the two detail panels.
export function analysisPage(report, side = 0) {
  const a = analyze(report)
  return analysisTop(a, side) + sideCompare(a) + castPanel(a) + timelinePanel(a)
}

const resultText = r => (r === 'win' ? '胜' : r === 'lose' ? '负' : '未判定')

const pairBlock = p => {
  const rows = p.rows.map(r => {
    const big = RATES.includes(r.key) ? Math.abs(r.diff) >= 0.05 : Math.abs(r.diff) >= Math.max(1, Math.abs(r.a) * 0.1)
    return '<div>' + r.label + '</div><div>' + metric(r.key, r.a) + '</div><div>' + metric(r.key, r.b) + '</div><div' + (big ? ' style="font-weight:600"' : '') + '>' + delta(r.key, r.diff) + '</div>'
  }).join('')
  const heroes = p.heroes
    .filter(h => Math.abs((h.b.share ?? 0) - (h.a.share ?? 0)) >= 0.05 || h.a.control !== h.b.control)
    .map(h => '<li>' + esc(h.name) + ' 输出占比 ' + pct(h.a.share) + ' → ' + pct(h.b.share) + ' · 暴击率 ' + pct(h.a.critRate) + ' → ' + pct(h.b.critRate) + ' · 被控 ' + h.a.control + ' → ' + h.b.control + '</li>')
  return '<h4 class=ah><span translate=no>' + esc(p.name) + '</span> · A: ' + resultText(p.resultA) + ' → B: ' + resultText(p.resultB) + '</h4>'
    + '<div class="atable c4"><div class=h>指标</div><div class=h>A</div><div class=h>B</div><div class=h>变化</div>' + rows + '</div>'
    + (heroes.length ? '<ul class=notes>' + heroes.join('') + '</ul>' : '')
}

export function comparePanel(ra, rb) {
  const c = compareReports(ra, rb)
  const head = '<div class=pair><b>战报对比</b><small>A · <span translate=no>' + esc(ra.id.slice(-6)) + '</span> · ' + ra.duration.toFixed(1) + ' 秒 / B · <span translate=no>' + esc(rb.id.slice(-6)) + '</span> · ' + rb.duration.toFixed(1) + ' 秒</small></div>'
  if (!c.pairs.length) return head + '<small>两份战报里没有同名玩家，无法按玩家对比。</small>'
  return head + c.pairs.map(pairBlock).join('') + '<small>变化 = B 减 A；只列出两份战报里同名的玩家与英雄。</small>'
}
