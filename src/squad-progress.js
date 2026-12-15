import { equipment } from './dict/equipment.js'
import { esc, fmt } from './format.js'
import { language, tr } from './lang.js'
import { isRatioBuff } from './buffs.js'
import { playerParts } from './players.js'
import { squadPower } from './squad-history.js'

const signed = n => new Intl.NumberFormat({ zh: 'zh-CN', en: 'en-GB', de: 'de-DE' }[language], {
  maximumFractionDigits: 4, signDisplay: 'always'
}).format(n)

function growthDelta({ unit, from, to, subject, label }) {
  if (unit === 'gear') {
    return tr('装备品质') + ' ' + signed(equipment[to].quality - equipment[from].quality)
  }
  const ratio = unit === 'buff' && isRatioBuff(subject.buff)
  const amount = (to - from) * (ratio ? 100 : 1)
  const suffix = ratio || unit === 'percent' ? ' ' + tr('个百分点') : unit === 'stars' ? ' ★' : ''
  return tr(label) + ' ' + signed(amount) + suffix
}

export function growthMarkers(changes) {
  const byKey = new Map(changes.filter(change => change.up).map(change => [change.key, change]))
  return (...keys) => {
    const notes = keys.map(key => byKey.get(key)).filter(Boolean).map(growthDelta)
    if (!notes.length) return ''
    const label = notes.join(' · ')
    return '<button type="button" class="growth-up" aria-label="'+esc(label)+'" data-growth-tip="'+esc(label)+'">↑</button>'
  }
}

export function bindGrowthTips(root) {
  let active
  function position() {
    const tip = root.querySelector('#growth-tip')
    if (!active || !tip || !root.contains(active)) return
    const box = active.getBoundingClientRect()
    const width = document.documentElement.clientWidth
    tip.hidden = box.bottom < 0 || box.top > innerHeight || box.right < 0 || box.left > width
    if (tip.hidden) return
    const maxLeft = width - tip.offsetWidth - 8
    tip.style.left = Math.max(8, Math.min(maxLeft, box.left + (box.width - tip.offsetWidth) / 2)) + 'px'
    const above = box.top - tip.offsetHeight - 8
    tip.style.top = (above >= 8 ? above : box.bottom + 8) + 'px'
  }

  function show(event) {
    const arrow = event.target.closest('.growth-up')
    const tip = root.querySelector('#growth-tip')
    if (!arrow || !tip) return
    if (event.type === 'click') arrow.focus({ preventScroll: true })
    active = arrow
    tip.textContent = arrow.dataset.growthTip
    position()
  }

  function hide() {
    active = null
    const tip = root.querySelector('#growth-tip')
    if (tip) tip.hidden = true
  }

  for (const type of ['pointerover', 'focusin', 'click']) root.addEventListener(type, show)
  for (const type of ['pointerout', 'focusout']) {
    root.addEventListener(type, event => {
      if (event.target === active) hide()
    })
  }
  window.addEventListener('scroll', position, true)
  window.addEventListener('resize', position)
  root.addEventListener('keydown', event => {
    if (event.key === 'Escape') hide()
  })
}

export function battleDate(at, withTime = true) {
  return at == null ? '' : new Intl.DateTimeFormat(
    { zh: 'zh-CN', en: 'en-GB', de: 'de-DE' }[language],
    { dateStyle: 'medium', ...(withTime ? { timeStyle: 'short' } : {}) }
  ).format(at)
}

export function squadProgressHtml(entries, activeEntry, open) {
  if (!open) return '<section id="squad-progress" hidden></section>'
  const player = activeEntry.player
  const activeIndex = entries.indexOf(activeEntry)
  const dated = entries[0].at !== null
  const firstLabel = dated ? battleDate(entries[0].at, false) : tr('较低战力')
  const lastLabel = dated
    ? (battleDate(entries.at(-1).at, false) || tr('战斗日期未知'))
    : tr('较高战力')
  const powers = entries.map(({ player }) => squadPower(player))
  const values = powers.filter(power => power !== null)
  const lo = values.length ? Math.min(...values) : 0
  const hi = values.length ? Math.max(...values) : 0
  const xs = entries.map((_, i) => entries.length === 1 ? 50 : 2 + i * 96 / (entries.length - 1))
  const ys = powers.map(p => p === null ? 92 : lo === hi ? 50 : 84 - (p - lo) * 68 / (hi - lo))
  const points = entries.map((entry, i) => {
    const active = i === activeIndex
    const name = esc([fmt(powers[i]), battleDate(entry.at), entry.player.reportId].filter(Boolean).join(' · '))
    return `<button type="button" class="growth-point${entry.changes.length ? ' changed' : ''}" style="left:${xs[i]}%;top:${ys[i]}%" data-progress-point="${i}" aria-label="${name}" title="${name}" aria-current="${active}"></button>`
  }).join('')
  const lines = powers.map((p, i) => i && p !== null && powers[i - 1] !== null && (entries[i].at === null) === (entries[i - 1].at === null)
    ? `<line x1="${xs[i - 1]}" y1="${ys[i - 1]}" x2="${xs[i]}" y2="${ys[i]}" vector-effect="non-scaling-stroke" />` : '').join('')
  return `<section class="card growth" id="squad-progress" aria-labelledby="growth-title">
    <div class="pair"><h2 id="growth-title">成长报告</h2><b translate="no">${esc(player.name)} #${esc(player.server)} ${esc(playerParts(player).heroes)}</b></div>
    <div class="growth-chart">
      <div class="growth-axis"><small>${fmt(hi || null)}</small><small>${lo && lo !== hi ? fmt(lo) : ''}</small></div>
      <div class="growth-scroll" data-growth-scroll>
        <div class="growth-track" style="min-width:${Math.max(180, entries.length * 22)}px">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${points}
        </div>
        <div class="growth-dates"><small>${esc(firstLabel)}</small><small>${entries.length > 1 ? esc(lastLabel) : ''}</small></div>
      </div>
    </div>
  </section>`
}
