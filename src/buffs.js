import { esc, fmt } from './format.js'
import { effects } from './dict/effects.js'

// The battle mail folds every buff into its combat details, grouped by where it comes from.
export const sources = [
  ['science', '科技加成'],
  ['deco', '装饰加成'],
  ['skin', '皮肤加成'],
  ['card', '战术卡加成'],
  ['other', '其他加成'],
  ['extra', '额外加成'],
  ['unit', '单位加成']
]

// These effect-number rows have no mail label. APS_science and the game locale
// identify the truck nodes (13_2/13_3) and mastery nodes (14–16, Ultimate Defense I/II).
// Each pair of mastery nodes grants the same effect ID, so use the combined stat name.
const researchEffectLabels = {
  75350: { name: 'Truck Attack Boost', zh: '货车攻击强化', de: 'LKW-Sturmverstärkung' },
  75351: { name: 'Truck Defense Boost', zh: '货车防御强化', de: 'LKW-Sicherungsverstärkung' },
  76151: { name: 'Tank Hero Damage Reduction', zh: '坦克英雄伤害减免', de: 'Schadensreduzierung für Panzerhelden' },
  76152: { name: 'Missile Hero Damage Reduction', zh: '导弹英雄伤害减免', de: 'Schadensreduzierung für Raketenfahrzeughelden' },
  76153: { name: 'Aircraft Hero Damage Reduction', zh: '飞机英雄伤害减免', de: 'Schadensreduzierung für Flugzeughelden' },
}

export function buffName(id, lang = 'name') {
  const e = effects[id]
  const research = researchEffectLabels[id]
  return e?.[lang] || e?.name || research?.[lang] || research?.name || '#' + id
}

// Type 1 and 2 are ratios the game prints as percentages; 0 and 5 are plain numbers.
export const isRatioBuff = id => [1, 2].includes(effects[id]?.type)

export function buffValue(id, val) {
  if (val == null) return '—'
  const ratio = isRatioBuff(id)
  const n = ratio ? val * 100 : val
  const text = ratio ? n.toFixed(2) + '%' : Math.round(n).toLocaleString('en-US')
  const shown = ratio ? Number(n.toFixed(2)) : Math.round(n)
  return (shown > 0 ? '+' : '') + text
}

// The game sometimes sends an effect with no value at all. Such an entry says nothing about what
// the player has, so it never becomes a row: the panel must not show it as a buff worth 0.
const valued = b => typeof b.val === 'number' && Number.isFinite(b.val)

// One row per effect and source; the same effect twice in one source adds up.
// The report repeats some otherEffects entries in extraEffects and the mail counts them once.
export function buffRows(sides) {
  const seen = new Map()
  const repeated = sides.map(side => new Set((side.buffs || [])
    .filter(b => b.src === 'other' && valued(b))
    .map(b => b.id + '|' + b.val)))
  for (const [src] of sources) {
    sides.forEach((side, index) => {
      for (const b of side.buffs || []) {
        if (b.src !== src || !valued(b)) continue
        if (src === 'extra' && repeated[index].has(b.id + '|' + b.val)) continue
        const key = src + '|' + b.id
        if (!seen.has(key)) seen.set(key, { src, id: b.id, sum: sides.map(() => 0), has: sides.map(() => false) })
        const row = seen.get(key)
        row.has[index] = true
        row.sum[index] += b.val
      }
    })
  }
  return [...seen.values()]
}

const power = (sides, src) => {
  const values = sides.map(s => s.powers?.[src]).filter(v => typeof v === 'number' && v > 0)
  return values.length ? ' · ' + values.map(fmt).join(' / ') : ''
}

// One side prints a single column; two or more compare the sides and bold the highest value.
// Both sides on one line per effect and source, with a bar per side scaled to the larger
// value of that line, so the same buff of both players always lines up.
export function buffChart(sides, lang = 'name') {
  const rows = buffRows(sides)
  if (!rows.length) return ''
  const head = '<div class=h>加成</div>' + sides.map((s, i) => '<div class=h>' + (i ? '防守方' : '进攻方') + ' · <span translate=no>' + esc(s.name) + '</span></div>').join('')
  const body = sources.map(([src, label]) => {
    const list = rows.filter(x => x.src === src)
    if (!list.length) return ''
    const lines = list.map(row => {
      const max = Math.max(0, ...row.sum.map(v => Math.abs(v)))
      const lead = row.has.every(Boolean) && row.sum[0] !== row.sum[1] ? (row.sum[0] > row.sum[1] ? 0 : 1) : -1
      // The defender's value sits left of its bar, so both numbers face each other in the middle.
      const cells = row.sum.map((v, i) => {
        const bar = '<span class=track><i style="width:' + (row.has[i] && max > 0 ? Math.round(Math.abs(v) / max * 100) : 0) + '%"></i></span>'
        const value = '<b>' + (row.has[i] ? buffValue(row.id, v) : '—') + (lead === i ? '<i class=up>▲</i>' : '') + '</b>'
        return '<div class="c ' + (i ? 'b' : 'a') + (lead === i ? ' lead' : '') + '">' + (i ? value + bar : bar + value) + '</div>'
      }).join('')
      return '<div class=n translate=no title="#' + row.id + '">' + esc(buffName(row.id, lang)) + '</div>' + cells
    }).join('')
    return '<h4>' + label + power(sides, src) + '</h4>' + lines
  }).join('')
  return '<div class="cmp n' + sides.length + '">' + head + body + '</div>'
}

export function buffPanel(r, lang = 'name', mark) {
  const sides = r.sides || []
  const rows = buffRows(sides)
  if (!rows.length) return ''
  const head = '<div class=bhead><span></span>' + sides.map(s => '<span translate=no>' + esc(s.name) + '</span>').join('') + '</div>'
  const body = sources.map(([src, label]) => {
    const list = rows.filter(x => x.src === src)
    if (!list.length) return ''
    const lines = list.map(row => {
      const texts = row.sum.map((v, i) => row.has[i] ? buffValue(row.id, v) : '—')
      const top = row.has.every(Boolean) && new Set(texts).size > 1 ? Math.max(...row.sum) : null
      const cells = row.sum.map((v, i) => '<span class="' + (row.has[i] ? (top != null && v === top ? 'win' : '') : 'none') + '">' + texts[i] + (mark?.('buff.' + row.src + '.' + row.id) || '') + '</span>').join('')
      return '<div class=brow title="#' + row.id + '"><span class=n translate=no>' + esc(buffName(row.id, lang)) + '</span>' + cells + '</div>'
    }).join('')
    return '<h4>' + label + power(sides, src) + '</h4>' + lines
  }).join('')
  return '<div class="buffs n' + sides.length + '">' + head + body + '</div>'
}
