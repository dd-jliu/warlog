// Renders the battle analysis of one report and the comparison of two reports.
// The text is written in Chinese and translated by lang.js, like the rest of the page.
import { esc, fmt } from './format.js'
import { analyze, advice, mirror, compareReports } from './analyze.js'
import { skills as skillTable } from './dict/skills.js'
import { skillIcons } from './dict/skillicons.js'

const pct = v => (v == null ? '—' : (v * 100).toFixed(1) + '%')
const share = (part, whole) => (whole > 0 ? part / whole : null)
const RATES = ['critRate', 'frontShare']
const COUNTS = ['weapon', 'drone', 'chip', 'soldiers', 'control']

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

// The three skills that dealt the most damage; skill 0 is an action without a skill id.
const topSkills = h => {
  const list = h.skills.filter(k => k.damage > 0).slice(0, 3)
  if (!list.length) return '—'
  return list.map(k => '<span>' + (k.skillId ? skillIcon(k.skillId) : '其他 ') + fmt(k.damage) + '</span>').join('')
}

const HEAD = '<div class=h>英雄</div><div class=h>输出</div><div class=h>占比</div><div class=h>承伤</div><div class=h>暴击率</div><div class=h>被控</div><div class=h>主要技能</div>'

const row = (h, s) => '<div translate=no>' + esc(h.name) + '</div>'
  + '<div>' + fmt(h.damage) + '</div>'
  + '<div>' + pct(share(h.damage, s.heroDamage)) + '</div>'
  + '<div>' + fmt(h.injured) + '</div>'
  + '<div>' + pct(h.critRate) + '</div>'
  + '<div>' + (h.control || '—') + '</div>'
  + '<div class=sk>' + topSkills(h) + '</div>'

const sideBlock = (a, j) => {
  const s = a.sides[j]
  // A monster side has no player name, so it shows its monster id instead.
  const who = s.monster ? '怪物 <span translate=no>#' + s.monster + '</span>' : '<span translate=no>' + esc(s.name) + '</span>'
  return '<h4 class=ah>' + (j ? '防守方' : '进攻方') + ' · ' + who + '</h4>'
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

export function analysisPanel(report, side = 0) {
  const a = analyze(report)
  const head = a.winner == null
    ? '时长 ' + a.duration.toFixed(1) + ' 秒 · 胜负未判定'
    : '时长 ' + a.duration.toFixed(1) + ' 秒 · ' + (a.winner ? '防守方' : '进攻方') + ' <span translate=no>' + esc(a.sides[a.winner].name) + '</span> 获胜'
  const notes = a.notes.length ? '<ul class=notes>' + a.notes.map(n => '<li>' + noteText(n, a) + '</li>').join('') + '</ul>' : ''
  const stray = a.stray.damage > 0 ? '<div class=asum>未归属伤害 (召唤物) ' + fmt(a.stray.damage) + '</div>' : ''
  return '<div class=pair><b>战报分析</b><small>' + head + '</small></div>'
    + notes + adviceBlock(a, side) + mirrorBlock(a, side) + sideBlock(a, 0) + sideBlock(a, 1) + stray
    + '<small>数据来自这份战报的动作日志与每单位统计，只描述数值，不解释游戏规则。</small>'
}

export function comparePanel(ra, rb) {
  const c = compareReports(ra, rb)
  const head = '<div class=pair><b>战报对比</b><small>A · <span translate=no>' + esc(ra.id.slice(-6)) + '</span> · ' + ra.duration.toFixed(1) + ' 秒 / B · <span translate=no>' + esc(rb.id.slice(-6)) + '</span> · ' + rb.duration.toFixed(1) + ' 秒</small></div>'
  if (!c.pairs.length) return head + '<small>两份战报里没有同名玩家，无法按玩家对比。</small>'
  return head + c.pairs.map(pairBlock).join('') + '<small>变化 = B 减 A；只列出两份战报里同名的玩家与英雄。</small>'
}
