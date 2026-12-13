// The per-second timeline of a simulated fight as one inline SVG: the hit points each side has
// left as two lines, and the damage each side deals in every second as two rows of bars. No
// chart library and no stylesheet, so the page embeds the markup as it is. The labels are
// written in Chinese and translated by lang.js, like the rest of the page.
const COLOR = ['#13967e', '#f69965']
const W = 640
const LEFT = 44
const RIGHT = 8
const HP_TOP = 18
const HP_HEIGHT = 78
const DMG_LABEL = 108
const DMG_TOP = [112, 150]
const DMG_HEIGHT = 34
const AXIS_Y = 200
const HEIGHT = 206

const sum = list => list.reduce((a, b) => a + b, 0)
const clamp01 = v => (v > 0 ? (v < 1 ? v : 1) : 0)
const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : 0)

// `initial` is the hit points each side started with, so a line shows the share that is left.
export function timelineSvg(series, initial = [1, 1]) {
  const buckets = series?.buckets || []
  if (!buckets.length) return ''
  const n = buckets.length
  const step = n > 1 ? (W - LEFT - RIGHT) / (n - 1) : 0
  const x = i => LEFT + i * step
  const width = n > 1 ? Math.max(1, step - 1) : 6
  const peak = Math.max(1, ...buckets.flatMap(b => b.damage.map(num)))

  const lines = [0, 1].map(j => {
    const points = buckets.map((b, i) => {
      const left = clamp01(sum(b.hp[j].map(num)) / Math.max(1, num(initial[j])))
      return x(i).toFixed(1) + ',' + (HP_TOP + (1 - left) * HP_HEIGHT).toFixed(1)
    }).join(' ')
    return '<polyline fill="none" stroke="' + COLOR[j] + '" stroke-width="2" stroke-linejoin="round" points="' + points + '"/>'
  }).join('')

  const bars = [0, 1].map(j => buckets.map((b, i) => {
    const h = Math.max(1, (num(b.damage[j]) / peak) * DMG_HEIGHT)
    return '<rect x="' + (x(i) - width / 2).toFixed(1) + '" y="' + (DMG_TOP[j] + DMG_HEIGHT - h).toFixed(1) + '" width="' + width.toFixed(1) + '" height="' + h.toFixed(1) + '" fill="' + COLOR[j] + '"/>'
  }).join('')).join('')

  const every = Math.max(1, Math.ceil(n / 10))
  const ticks = buckets.map((b, i) => (i % every ? '' : '<text x="' + x(i).toFixed(1) + '" y="' + AXIS_Y + '" font-size="9" text-anchor="middle" fill="#888">' + (b.t / 1000) + '秒</text>')).join('')

  const side = (j, y) => '<text x="2" y="' + y + '" font-size="11" font-weight="600" fill="' + COLOR[j] + '">' + (j ? 'B' : 'A') + '</text>'
  const labels = '<text x="0" y="12" font-size="10" fill="#666">剩余生命</text>'
    + side(0, HP_TOP + 12) + side(1, HP_TOP + 26)
    + '<text x="0" y="' + DMG_LABEL + '" font-size="10" fill="#666">每秒伤害</text>'
    + side(0, DMG_TOP[0] + 22) + side(1, DMG_TOP[1] + 22)
  const rules = '<line x1="' + LEFT + '" x2="' + (W - RIGHT) + '" y1="' + (HP_TOP + HP_HEIGHT) + '" y2="' + (HP_TOP + HP_HEIGHT) + '" stroke="#ddd"/>'
    + DMG_TOP.map(y => '<line x1="' + LEFT + '" x2="' + (W - RIGHT) + '" y1="' + (y + DMG_HEIGHT) + '" y2="' + (y + DMG_HEIGHT) + '" stroke="#ddd"/>').join('')

  return '<svg viewBox="0 0 ' + W + ' ' + HEIGHT + '" style="width:100%;height:auto;display:block" role="img" aria-label="战斗时间线">'
    + labels + rules + bars + lines + ticks + '</svg>'
}
