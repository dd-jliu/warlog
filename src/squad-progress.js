import { equipment } from './dict/equipment.js'
import { esc, fmt } from './format.js'
import { language, tr } from './lang.js'
import { scienceName } from './lookup.js'
import { playerParts } from './players.js'
import { squadTimeline } from './squad-history.js'

const labels = {
  heroLevel: '英雄等级', heroStars: '英雄星级', exclusiveWeapon: '专武等级',
  gearItem: '装备更换', gearStars: '装备星级', gearTier: '装备阶级', gearLevel: '装备等级',
  drone: '无人机等级', research: '科技进度'
}
const gearName = id => equipment[id]?.[language] || equipment[id]?.name || '#' + id
const dateOf = (entry, withTime = true) => entry.at == null ? tr('日期未知') : new Intl.DateTimeFormat(
  { zh: 'zh-CN', en: 'en-GB', de: 'de-DE' }[language], { dateStyle: 'medium', ...(withTime ? { timeStyle: 'short' } : {}) }
).format(entry.at)

function changeText({ kind, label, from, to }) {
  const subject = kind === 'research' ? scienceName(label)
    : kind === 'gearItem' ? label.hero
      : label?.gear != null ? label.hero + ' · ' + gearName(label.gear) : label
  const value = kind === 'gearItem' ? gearName
    : kind === 'research' ? n => n + '%'
      : kind.endsWith('Stars') ? n => n + ' ★' : String
  const values = esc(value(from)) + ' → ' + esc(value(to))
  return (subject ? '<span translate="no">' + esc(subject) + '</span> · ' : '')
    + tr(labels[kind]) + ' <b>' + values + '</b>'
}

function pointDetails(entry, i) {
  const { player, source, changes } = entry
  const date = esc(dateOf(entry))
  const imported = source === 'import' ? ' · ' + tr('导入时间') : ''
  const note = changes.length ? '<ul>' + changes.map(c => '<li>' + changeText(c) + '</li>').join('') + '</ul>'
    : '<small>' + tr(i === 0 ? '首份阵容快照' : '此处没有可比较的变更') + '</small>'
  return '<div class="pair"><b>' + date + imported + '</b><b>' + tr('阵容战力') + ' ' + fmt(player.power) +
    '</b></div><small>' + tr('战报') + ' ' + esc(player.reportId) + '</small>' + note
}

export function squadProgressHtml(player, snapshots, open) {
  if (!open) return '<section id="squad-progress" hidden></section>'
  const entries = squadTimeline(player, snapshots)
  const powers = entries.map(({ player }) => Number.isFinite(player.power) && player.power > 0 ? player.power : null)
  const values = powers.filter(power => power !== null)
  const lo = values.length ? Math.min(...values) : 0
  const hi = values.length ? Math.max(...values) : 0
  const xs = entries.map((_, i) => entries.length === 1 ? 50 : 2 + i * 96 / (entries.length - 1))
  const ys = powers.map(p => p === null ? 92 : lo === hi ? 50 : 84 - (p - lo) * 68 / (hi - lo))
  const points = entries.map((entry, i) => {
    const active = i === entries.length - 1
    const name = esc(dateOf(entry) + ' · ' + fmt(powers[i]))
    return `<button type="button" class="growth-point${entry.changes.length ? ' changed' : ''}" style="left:${xs[i]}%;top:${ys[i]}%" data-progress-point="${i}" aria-label="${name}" aria-current="${active}"></button>`
  }).join('')
  const lines = powers.map((p, i) => i && p !== null && powers[i - 1] !== null && entries[i].at != null
    ? `<line x1="${xs[i - 1]}" y1="${ys[i - 1]}" x2="${xs[i]}" y2="${ys[i]}" vector-effect="non-scaling-stroke" />` : '').join('')
  const detail = entries.map((entry, i) => pointDetails(entry, i))
  return `<section class="card growth" id="squad-progress" aria-labelledby="growth-title">
    <div class="pair"><h2 id="growth-title">成长报告</h2><b translate="no">${esc(player.name)} #${esc(player.server)} ${esc(playerParts(player).heroes)}</b></div>
    <div class="growth-chart">
      <div class="growth-axis"><small>${fmt(hi || null)}</small><small>${lo && lo !== hi ? fmt(lo) : ''}</small></div>
      <div class="growth-scroll" data-growth-scroll>
        <div class="growth-track" style="min-width:${Math.max(180, entries.length * 22)}px">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${points}
        </div>
        <div class="growth-dates"><small>${esc(dateOf(entries[0], false))}</small><small>${entries.length > 1 ? esc(dateOf(entries.at(-1), false)) : ''}</small></div>
      </div>
    </div>
    <p>${entries.length === 1 ? '再导入一份同阵容的战报即可比较。' : '悬停、聚焦或点按数据点，查看战力和阵容变化。'}</p>
    <div class="growth-detail" data-growth-detail>${detail.at(-1)}</div>
    ${detail.map((html, i) => `<template id="growth-point-${i}">${html}</template>`).join('')}
  </section>`
}

export function showProgressPoint(event) {
  const point = event.target.closest('[data-progress-point]')
  if (!point || point.getAttribute('aria-current') === 'true') return
  const panel = point.closest('#squad-progress')
  panel.querySelector('[aria-current="true"]')?.setAttribute('aria-current', 'false')
  point.setAttribute('aria-current', 'true')
  const template = panel.querySelector('#growth-point-' + point.dataset.progressPoint)
  panel.querySelector('[data-growth-detail]').replaceChildren(template.content.cloneNode(true))
}
