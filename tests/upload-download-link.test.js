import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { cdnUrl } from '../src/player-card.js'
import { uploadDialogHtml, uploadDownloadHtml } from '../src/upload-panel.js'

const ID = '1447880387786606626'

const known = new Map()
for (const block of readFileSync(resolve('src/lang.js'), 'utf8').matchAll(/`([^`]*)`/g)) {
  for (const line of block[1].split('\n')) {
    if (!line.includes('|')) continue
    const parts = line.split('|')
    if (parts.length >= 3 && !known.has(parts[0])) known.set(parts[0], parts.slice(1))
  }
}

const pausedState = (extra = {}) => ({
  known: true, paused: true, blockedUntil: 0, retryIn: 0, reason: 'switched off by the host', ...extra
})
const up = (id, extra = {}) => ({
  target: -1, id, clicked: false, report: null, bytes: null, file: '', side: null, fetching: false, tried: '', ...extra
})
const anchors = html => [...html.matchAll(/<a\b[^>]*>/g)].map(m => m[0])
const hrefOf = tag => /href="([^"]*)"/.exec(tag)?.[1]

describe('the upload panel generates the report download link', () => {
  it('renders an anchor whose href is exactly cdnUrl(id) for a complete 19-digit id', () => {
    const html = uploadDialogHtml(up(ID), pausedState())
    const links = anchors(html)
    expect(links).toHaveLength(1)
    expect(hrefOf(links[0])).toBe(cdnUrl(ID))
    expect(links[0]).toContain('target="_blank"')
    expect(links[0]).toContain('rel="noopener noreferrer"')
    // The URL itself is shown as copyable text, not only hidden inside href.
    expect(html).toContain('<code translate=no>' + cdnUrl(ID) + '</code>')
  })

  it('shows the same link in the paused, open and failed states', () => {
    for (const s of [pausedState(), pausedState({ paused: false }), pausedState({ known: false }), pausedState({ paused: false, reason: '' })]) {
      const html = uploadDialogHtml(up(ID), s)
      expect(anchors(html).map(hrefOf)).toEqual([cdnUrl(ID)])
    }
    // After an auto-fetch failure the panel re-renders with tried===id; the link stays.
    const failed = uploadDialogHtml(up(ID, { tried: ID, clicked: true }), pausedState({ paused: false }))
    expect(anchors(failed).map(hrefOf)).toEqual([cdnUrl(ID)])
    expect(failed).toContain('已点击下载')
    expect(failed).toContain(cdnUrl(ID))
  })

  it('renders no link and no URL for an incomplete or invalid id', () => {
    for (const id of ['', '1', '123', '144788038778660662', '14478803877866066260', '144788038778660662a', '14478803877866 06626']) {
      const html = uploadDialogHtml(up(id), pausedState())
      expect(anchors(html)).toEqual([])
      expect(html).not.toContain('lastwar-fight-report-s3')
      expect(uploadDownloadHtml(id)).toBe('')
    }
  })

  it('keeps every new and changed Chinese string trilingual in src/lang.js', () => {
    const html = uploadDialogHtml(up(ID), pausedState())
    const texts = [...new Set(html.replace(/<[^>]*>/g, '\n').split('\n').map(t => t.trim()).filter(t => /[\u4e00-\u9fff]/.test(t)))]
    const unknown = texts.filter(text => ![...known.keys()].some(key => text.includes(key)))
    expect(unknown).toEqual([])
    for (const key of [
      '自动获取已暂停，请点击或复制下面的下载链接下载战报后上传。',
      '复制下面的下载链接，在浏览器打开即可下载战报：'
    ]) {
      expect(known.get(key)).toBeTruthy()
      expect(known.get(key)[0]).not.toBe(key)
      expect(known.get(key)[1]).not.toBe(key)
    }
    // The upload page description no longer claims the server fetches the report.
    const ui = readFileSync(resolve('src/ui.js'), 'utf8')
    const desc = /function uploadHtml\(\)\{\s*return '<div class="pair title"><div><h1>战报上传<\/h1><p>([^<]*)<\/p>/.exec(ui)?.[1]
    expect(desc).toBeTruthy()
    expect(known.get(desc)).toBeTruthy()
    expect(desc).not.toContain('服务器会自动获取')
    expect(ui).toContain('uploadDialogHtml')
  })
})
