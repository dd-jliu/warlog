// Turns docs/guide/shots.json and the screenshots into one tall page per language.
// Run after capture.mjs:  node docs/guide/compose.mjs
// Use --de with locally captured German screenshots for a German copy.
import { readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const args = process.argv.slice(2)
if (args.length && (args.length !== 1 || args[0] !== '--de')) {
  throw Error('Usage: node docs/guide/compose.mjs [--de]')
}
const lang = args.length ? 'de' : 'en'
const shots = JSON.parse(await readFile(resolve(here, lang === 'de' ? 'shots.de.json' : 'shots.json'), 'utf8'))
const chip = s => '<span class="chip">' + s + '</span>'

const T = {
  en: {
    title: 'Upload a battle report',
    sub: 'Five steps &middot; no login &middot; no password',
    urlLabel: 'Open this page',
    langHint: 'Page in another language? Pick <b>EN</b> in the top right corner.',
    steps: [
      { t: 'In the game', b: 'Open the battle report and take a full portrait screenshot. The 19-digit ID is at the bottom of the screen.' },
      { t: 'Open the upload tab', b: 'Open the tab ' + chip('Upload report') + '. Type the 19-digit ID, or leave the field empty and scan in the next step. Then press ' + chip('Upload') + '.', shot: 'A', callouts: { tab: ['Open this tab', ''], id: ['Type the 19-digit ID', 'or leave it empty'], go: ['Press Upload', ''] } },
      { t: 'Type the ID or scan a screenshot', b: 'A dialog opens. Type the 19-digit ID into the first field, or press ' + chip('Scan image') + ' and pick the screenshot you took in the game.', shot: 'B', callouts: { id: ['Type the ID here', ''], scan: ['Or scan a screenshot', 'from the game'] } },
      { t: 'Download the file, then pick it', b: 'Click the download link and keep the .bin file. Then press ' + chip('Choose file') + ' and select the file you just downloaded.', shot: 'C', callouts: { dl: ['Download the .bin', ''], pick: ['Then choose that file', ''] } },
      { t: 'Finish', b: 'The page shows both sides. Optionally pick ' + chip('Attacker') + ', ' + chip('Defender') + ' or ' + chip('Import both') + ' to add that player to the shared library, then press ' + chip('Upload the report only') + '.', shot: 'D', callouts: { sides: ['Optional: pick a side', 'adds the player to the library'], go: ['Then confirm', ''] } }
    ],
    notesTitle: 'Good to know',
    notes: [
      'No account, no password: opening the page is enough.',
      'Only player-versus-player reports are kept. A fight against a monster or an NPC is skipped.',
      'Player names, alliance and server numbers are removed before the report is stored.',
      'The screenshot is read on your device and never uploaded.'
    ],
    foot: 'Warlog &middot; Last War: Survival &middot; PvP battle reports'
  },
  de: {
    title: 'Kampfbericht hochladen',
    sub: 'F&uuml;nf Schritte &middot; ohne Anmeldung &middot; ohne Passwort',
    urlLabel: 'Diese Seite &ouml;ffnen',
    langHint: 'Seite in einer anderen Sprache? Oben rechts <b>DE</b> w&auml;hlen.',
    steps: [
      { t: 'Im Spiel', b: 'Kampfbericht &ouml;ffnen und einen vollst&auml;ndigen Screenshot im Hochformat machen. Die 19-stellige ID steht unten.' },
      { t: 'Upload-Tab &ouml;ffnen', b: 'Den Tab ' + chip('Bericht hochladen') + ' &ouml;ffnen. Die 19-stellige ID eingeben oder das Feld leer lassen und im n&auml;chsten Schritt scannen. Dann ' + chip('Hochladen') + ' dr&uuml;cken.', shot: 'A', callouts: { tab: ['Diesen Tab &ouml;ffnen', ''], id: ['19-stellige ID eingeben', 'oder leer lassen'], go: ['Hochladen dr&uuml;cken', ''] } },
      { t: 'ID eingeben oder Screenshot scannen', b: 'Ein Dialog &ouml;ffnet sich. Die 19-stellige ID in das erste Feld eingeben oder ' + chip('Bild scannen') + ' dr&uuml;cken und den Screenshot aus dem Spiel w&auml;hlen.', shot: 'B', callouts: { id: ['ID hier eingeben', ''], scan: ['Oder Screenshot scannen', 'aus dem Spiel'] } },
      { t: 'Datei herunterladen und w&auml;hlen', b: 'Den Download-Link anklicken und die .bin-Datei behalten. Dann ' + chip('Datei w&auml;hlen') + ' dr&uuml;cken und die eben geladene Datei ausw&auml;hlen.', shot: 'C', callouts: { dl: ['.bin herunterladen', ''], pick: ['Dann diese Datei w&auml;hlen', ''] } },
      { t: 'Fertig', b: 'Die Seite zeigt beide Seiten. Optional ' + chip('Angriff') + ', ' + chip('Verteidigung') + ' oder ' + chip('Beide importieren') + ' w&auml;hlen, um den Spieler in die gemeinsame Bibliothek zu legen, dann ' + chip('Nur den Bericht hochladen') + ' dr&uuml;cken.', shot: 'D', callouts: { sides: ['Optional: Seite w&auml;hlen', 'legt den Spieler in die Bibliothek'], go: ['Dann best&auml;tigen', ''] } }
    ],
    notesTitle: 'Gut zu wissen',
    notes: [
      'Kein Konto, kein Passwort: die Seite &ouml;ffnen gen&uuml;gt.',
      'Nur PvP-Berichte (Spieler gegen Spieler) werden gespeichert. K&auml;mpfe gegen Monster oder NPCs werden &uuml;bersprungen.',
      'Spielernamen, B&uuml;ndnis und Servernummern werden vor dem Speichern entfernt.',
      'Der Screenshot wird auf deinem Ger&auml;t gelesen und nicht hochgeladen.'
    ],
    foot: 'Warlog &middot; Last War: Survival &middot; PvP-Kampfberichte'
  }
}

const IMG_COL = 700
const CALLOUT_X = 740
const CALLOUT_W = 300
const BLOCK_W = 1040
const CALLOUT_H = 88

// One screenshot with a box around every target and a labelled arrow from the right-hand column.
const shotBlock = (lang, s) => {
  const shot = shots[lang][s.shot]
  const left = Math.round((IMG_COL - shot.w) / 2)
  const blockH = Math.max(shot.h, Object.keys(s.callouts).length * CALLOUT_H)
  const placed = []
  let boxes = ''
  let callouts = ''
  let arrows = ''
  for (const key of Object.keys(s.callouts)) {
    const hl = shot.hl[key]
    const cy = hl.y + hl.h / 2
    let top = Math.max(0, Math.min(blockH - CALLOUT_H, Math.round(cy - CALLOUT_H / 2)))
    for (const p of placed) if (Math.abs(p - top) < CALLOUT_H) top = p + CALLOUT_H
    placed.push(top)
    const c = s.callouts[key]
    callouts += '<div class="callout" style="top:' + top + 'px"><b>' + c[0] + '</b>' + (c[1] ? '<small>' + c[1] + '</small>' : '') + '</div>'
    boxes += '<div class="hl" style="left:' + (left + hl.x - 3) + 'px;top:' + (hl.y - 3) + 'px;width:' + (hl.w + 6) + 'px;height:' + (hl.h + 6) + 'px"></div>'
    const x1 = CALLOUT_X - 8, y1 = top + 40
    const x2 = left + hl.x + hl.w + 9, y2 = cy
    const d = 'M' + x1 + ' ' + y1 + ' C' + (x1 - 80) + ' ' + y1 + ', ' + (x2 + 80) + ' ' + y2 + ', ' + x2 + ' ' + y2
    arrows += '<path class="halo" d="' + d + '"/><path class="arrow" d="' + d + '" marker-end="url(#head)"/>'
  }
  return '<div class="shotblock" style="height:' + blockH + 'px">'
    + '<img src="shots/' + shot.file + '" width="' + shot.w + '" height="' + shot.h + '" style="left:' + left + 'px">'
    + boxes + callouts
    + '<svg class="arrows" width="' + BLOCK_W + '" height="' + blockH + '">' + arrows + '</svg></div>'
}

const page = (lang, t) => {
  const steps = t.steps.map((s, i) => '<section class="step"><div class="num">' + (i + 1) + '</div><div class="body"><h3>' + s.t + '</h3><p>' + s.b + '</p></div></section>' + (s.shot ? shotBlock(lang, s) : '')).join('')
  return '<!doctype html>\n<html lang="' + lang + '">\n<head>\n<meta charset="utf-8">\n<title>Warlog upload guide</title>\n<style>\n'
    + ':root{--ink:#12202f;--muted:#5d6b7d;--teal:#106453;--tealbg:#e1f3ee;--bg:#f3f6f9;--line:#dde5ee;--mark:#ff5a1f}'
    + '*{box-sizing:border-box}html,body{margin:0;padding:0}'
    + 'body{width:1120px;background:var(--bg);color:var(--ink);font-family:-apple-system,"Helvetica Neue","Segoe UI",Roboto,Arial,sans-serif;-webkit-font-smoothing:antialiased}'
    + 'header{background:var(--ink);color:#fff;padding:46px 40px 42px}'
    + '.brand{font-size:22px;letter-spacing:.18em;color:#8fd8c8;font-weight:700}'
    + 'h1{margin:14px 0 10px;font-size:62px;line-height:1.06;letter-spacing:-.01em}'
    + '.sub{font-size:26px;color:#c7d4e2}'
    + '.wrap{padding:0 40px 40px}'
    + '.url{margin-top:34px;background:#fff;border:1px solid var(--line);border-radius:16px;padding:22px 28px}'
    + '.url small{display:block;font-size:20px;color:var(--muted);margin-bottom:12px}'
    + '.url .blank{height:44px;border-bottom:3px dashed #b9c6d4}'
    + '.hint{margin:12px 0 0;font-size:20px;color:var(--muted)}'
    + '.step{display:flex;gap:20px;background:#fff;border:1px solid var(--line);border-radius:16px;padding:20px 24px;margin-top:26px}'
    + '.num{flex:none;width:46px;height:46px;border-radius:50%;background:var(--tealbg);color:var(--teal);font-size:26px;font-weight:700;display:grid;place-items:center}'
    + '.step h3{margin:2px 0 6px;font-size:29px}'
    + '.step p{margin:0;font-size:23px;line-height:1.42;color:#2c3a4a}'
    + '.chip{display:inline-block;background:#eef3f8;border:1px solid #cfdae6;border-radius:8px;padding:1px 9px;font-size:22px;font-weight:600;color:#123a52;white-space:nowrap}'
    + '.shotblock{position:relative;width:' + BLOCK_W + 'px;margin:16px 0 0}'
    + '.shotblock img{position:absolute;top:0;border-radius:14px;box-shadow:0 12px 32px rgba(18,32,47,.2)}'
    + '.hl{position:absolute;border:3px solid var(--mark);border-radius:9px;background:rgba(255,90,31,.07);box-shadow:0 0 0 2px rgba(255,255,255,.95),0 0 0 6px rgba(255,90,31,.18)}'
    + '.callout{position:absolute;left:' + CALLOUT_X + 'px;width:' + CALLOUT_W + 'px;background:#fff;border-left:6px solid var(--mark);border-radius:10px;padding:10px 14px 12px;box-shadow:0 8px 22px rgba(18,32,47,.16)}'
    + '.callout b{display:block;font-size:22px;line-height:1.22}'
    + '.callout small{display:block;font-size:18px;color:var(--muted);margin-top:4px}'
    + '.arrows{position:absolute;left:0;top:0;overflow:visible}'
    + '.arrow{fill:none;stroke:var(--mark);stroke-width:3.5;stroke-linecap:round}'
    + '.halo{fill:none;stroke:#fff;stroke-width:8;stroke-linecap:round;opacity:.92}'
    + '.notes{margin-top:30px;background:#e9f6f2;border:1px solid #c3e4da;border-radius:16px;padding:22px 28px 20px}'
    + '.notes h2{margin:0 0 12px;font-size:27px;color:var(--teal)}'
    + '.notes ul{margin:0;padding:0;list-style:none}'
    + '.notes li{position:relative;padding-left:34px;font-size:22px;line-height:1.4;margin:9px 0;color:#233b45}'
    + '.notes li::before{content:"";position:absolute;left:6px;top:9px;width:12px;height:12px;border-radius:50%;background:var(--teal)}'
    + 'footer{margin-top:26px;font-size:19px;color:#7d8b9c}'
    + '</style>\n</head>\n<body>\n'
    + '<svg width="0" height="0" style="position:absolute"><defs><marker id="head" viewBox="0 0 12 12" refX="9" refY="6" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M1 1 L11 6 L1 11 z" fill="#ff5a1f"/></marker></defs></svg>\n'
    + '<header><div class="brand">/// WARLOG</div><h1>' + t.title + '</h1><div class="sub">' + t.sub + '</div></header>\n'
    + '<div class="wrap"><div class="url"><small>' + t.urlLabel + '</small><div class="blank"></div></div>'
    + '<div class="hint">' + t.langHint + '</div>'
    + steps
    + '<div class="notes"><h2>' + t.notesTitle + '</h2><ul>' + t.notes.map(n => '<li>' + n + '</li>').join('') + '</ul></div>'
    + '<footer>' + t.foot + '</footer></div>\n</body>\n</html>\n'
}

await writeFile(resolve(here, 'upload-guide.' + lang + '.html'), page(lang, T[lang]))
console.log('wrote upload-guide.' + lang + '.html')
