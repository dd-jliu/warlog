import test from 'node:test'
import assert from 'node:assert/strict'
import { skillName } from '../src/dict/skillnames.js'
import { runAudit } from '../scripts/gold17-runtime-audit.mjs'
import { progressEngineHtml } from '../src/simulator-progress.js'
import { STEEL_SCOPE, STEEL_CORE, STEEL_PROGRESS } from './wl517-r3-copy-control.mjs'
import { esc } from '../src/format.js'
import { MARSHALL_SCOPE,MARSHALL_RATE_PROGRESS,FIONA_SCOPE,PROGRESS_WINDOWS } from './wl519-r3-copy-control.mjs'

const expected = {
  zh: {
    title: 'V4.1 Alpha 开发进度',
    version: 'V4 是默认版；V4.1 Alpha 是实验版，两版共用 Fit 模型参数',
    history: '历史评估仅对应 V4',
    stages: [
      ['目标', '对照两版引擎', '实战依据'],
      ['本版已接入', 'DVA 和 McGregor 的首次普攻', 'Adam 专武的增益目标修正', 'Sarah 对空军友军的增益', 'Scarlett 的两项友军增益不加给自己', '任意阵容按所选引擎运行', '引擎和模型数据版本分别显示', '不完整的开场记录，会标明是假设'],
      ['开发中', '17 位英雄、718 个技能变体', '不代表全部已支持', '沿用旧规则', '未知', '独立 PvP 整战验证尚未完成', 'Alpha 不保证预测准确'],
      ['计划', '同一模型和随机种子逐条做 A/B', '首攻、开局生命、伤害、时长和胜负', '独立验证通过后才考虑改默认版']
    ]
  },
  en: {
    title: 'V4.1 Alpha progress',
    version: 'V4 is the default. V4.1 Alpha is experimental; both use the same Fit model parameters',
    history: 'historical evaluation below applies only to V4',
    stages: [
      ['Goal', 'Compare both engines', 'supported by battle evidence'],
      ['Included in this build', 'DVA and McGregor’s first basic attacks', 'Adam’s exclusive weapon buff', 'Sarah’s buff for Aircraft allies', 'Scarlett ally buffs that no longer apply to herself', 'Any lineup uses the selected engine', 'show engine and model data versions separately', 'incomplete opening records are marked as assumptions'],
      ['In development', '17 heroes and 718 skill variants', 'does not mean they are all supported', 'use the old rules', 'remain unknown', 'Independent full-battle PvP validation is pending', 'prediction accuracy is not established'],
      ['Plan', 'A/B test one rule at a time with the same model and random seeds', 'first basic attacks, starting HP, damage, battle length and outcomes', 'consider changing the default only after independent validation']
    ]
  },
  de: {
    title: 'V4.1 Alpha: Entwicklungsstand',
    version: 'V4 ist der Standard. V4.1 Alpha ist experimentell; beide verwenden dieselben Fit-Modellparameter',
    history: 'Auswertung unten gilt nur für V4',
    stages: [
      ['Ziel', 'Beide Engines vergleichen', 'anhand von Kampfberichten prüfen'],
      ['In dieser Version enthalten', 'erste normale Angriff von DVA und McGregor', 'korrigierte Ziele für den Buff von Adams exklusiver Waffe', 'Sarahs Buff für Luftwaffen-Verbündete', 'zwei Buffs von Scarlett, die nicht mehr auf sie selbst wirken', 'Jede Aufstellung nutzt die gewählte Engine', 'Engine- und Modelldatenversion werden getrennt angezeigt', 'unvollständiger Startdaten sind als Annahmen gekennzeichnet'],
      ['In Arbeit', '17 Helden und 718 Fertigkeitsvarianten', 'nicht alle sind bereits unterstützt', 'gelten die alten Regeln', 'Mechaniken ohne Belege bleiben offen', 'Unabhängige PvP-Tests über ganze Kämpfe stehen noch aus', 'Vorhersagegenauigkeit der Alpha ist nicht bestätigt'],
      ['Plan', 'einzeln im A/B-Test mit demselben Modell und denselben Zufalls-Startwerten', 'Ersten normalen Angriff, Start-LP, Schaden, Kampfdauer und Ausgang', 'den Standard erst nach unabhängiger Bestätigung ändern']
    ]
  }
}

test('Progress explains Alpha scope, named changes, limits, and the V4-only evaluation in all languages', () => {
  for (const [locale, c] of Object.entries(expected)) {
    const html = progressEngineHtml(locale)
    assert.match(html, new RegExp(`lang="${locale}" translate="no" aria-labelledby="progress-engine-versions-title"`))
    assert.ok(html.includes(`<h2 id="progress-engine-versions-title">${c.title}</h2>`))
    assert.ok(html.includes(c.version))
    assert.ok(html.includes(c.history))
    const rows = [...html.matchAll(/<li data-progress-stage="([^"]+)"><h3 id="progress-stage-\1">([^<]+)<\/h3><div class="progress-stage-copy">([\s\S]*?)<\/div><\/li>/g)]
    assert.deepEqual(rows.map(row => row[1]), ['goal', 'done', 'developing', 'plan'])
    c.stages.forEach(([label, ...details], i) => {
      assert.equal(rows[i][2], label)
      const paragraphs = [...rows[i][3].matchAll(/<p>([^<]+)<\/p>/g)].map(p => p[1])
      assert.ok(paragraphs.length > 0)
      for (const text of details) assert.ok(paragraphs.some(p => p.includes(text)), `Missing ${locale} copy in ${label}: ${text}`)
    })
  }
})

test('unknown language uses English without inserting user-supplied markup', () => {
  for (const locale of [undefined, 'fr', 'constructor', '<img src=x>']) {
    assert.equal(progressEngineHtml(locale), progressEngineHtml('en'))
  }
})

test('Progress lists the three conditional Alpha rules in all languages', () => {
  for (const [locale, fiona, kimberly, marshall] of [
    ['zh','第一次不变','还不模拟真实触发','开局攻击最高者唯一'],
    ['en','first cast is unchanged','real trigger is not simulated','unique highest opening attack'],
    ['de','erste Einsatz bleibt gleich','tatsächliche Auslöser wird noch nicht simuliert','eindeutig höchsten Startangriff'],
  ]) {
    const html = progressEngineHtml(locale)
    for (const [key,proof] of [['fiona-tactic-cadence',fiona],['kimberly-periodic',kimberly],['marshall-rapid-start',marshall]]) {
      const row = html.match(new RegExp('<p data-progress-'+key+'>([^<]+)</p>'))
      assert.ok(row,locale+' '+key)
      assert.ok(row[1].includes(proof),locale+' '+key)
    }
  }
})


test('Progress specifies Sarah’s grant-only 10-second duration in all supported languages', () => {
  for (const [locale, text] of [
    ['zh','生效后持续 10 秒；不改变谁获得增益或她的战技伤害'],
    ['en','lasts 10 seconds after it is applied. Who receives it and her tactic damage are unchanged.'],
    ['de','nach der Anwendung 10 Sekunden. Empfänger und Taktikschaden bleiben unverändert.']
  ]) {
    const row=progressEngineHtml(locale).match(/<p data-progress-sarah-aircraft-window>([^<]+)<\/p>/)
    assert.ok(row,locale)
    assert.ok(row[1].includes(text), locale)
  }
})


test('Progress specifies all three conditional support lifetimes without changing recipients or shield amount', () => {
  for (const [locale, text] of [
    ['zh','护盾生效后持续 9 秒；护盾量、目标和减伤不变'],
    ['en','shield lasts 9 seconds after it is applied. Shield amount, recipients and damage reduction are unchanged.'],
    ['de','nach der Anwendung 9 Sekunden. Schildstärke, Empfänger und Schadensreduktion bleiben unverändert.']
  ]) {
    const html=progressEngineHtml(locale)
    const row=html.match(/<p data-progress-scarlett-shield-window>([^<]+)<\/p>/)
    assert.ok(row,locale)
    assert.ok(row[1].includes(text), locale)
    assert.ok(html.includes('data-progress-sarah-aircraft-window'), locale)
    assert.ok(html.includes('data-progress-mcgregor-self-window'), locale)
  }
})


test('Progress lists the Adam team-defense lifetime separately from Spike Armor and counterattacks', () => {
  for (const [locale,text] of [
    ['zh','尖刺护甲和反击触发不变'],
    ['en','Spike Armor and counterattack triggers are unchanged'],
    ['de','Stachelpanzer und Konterauslösung bleiben unverändert']
  ]) {
    const row=progressEngineHtml(locale).match(/<p data-progress-adam-team-defense-window>([^<]+)<\/p>/)
    assert.ok(row,locale)
    assert.ok(row[1].includes(text),locale)
  }
})

test('Progress lists Marshall’s scoped 500855 first and recurring clocks apart from 500815 and Rapid Start', () => {
  for (const [locale, terms] of [
    ['zh',[esc(MARSHALL_SCOPE.zh),MARSHALL_RATE_PROGRESS.zh,'此时序规则不改变「战术指挥」的施放时机']],
    ['en',[esc(MARSHALL_SCOPE.en),MARSHALL_RATE_PROGRESS.en,'The cast timing of “Command Strategy” is unchanged by this clock rule']],
    ['de',[esc(MARSHALL_SCOPE.de),MARSHALL_RATE_PROGRESS.de,'Der Einsatzzeitpunkt von „Befehlsstrategie“ bleibt durch diese Taktik-Zeitregel unverändert']]
  ]) {
    const html = progressEngineHtml(locale)
    const row = html.match(/<p data-progress-marshall-500855-cadence>([^<]+)<\/p>/)
    assert.ok(row, locale)
    const exactName = { zh: '指挥：齐攻', en: 'Command: Full Assault', de: 'Befehl: Voller Angriff' }[locale]
    assert.doesNotMatch(row[1], /\b(?:500855|500815)\b/)
    for (const term of [exactName, ...terms]) assert.ok(row[1].includes(term), locale + ': ' + term)
    assert.equal((html.match(/data-progress-marshall-500855-cadence/g) ?? []).length, 1)
    assert.ok(html.includes('data-progress-marshall-rapid-start'), locale)
  }
})


test('Progress distinguishes Lucius’s 8-second team shield from his reduction and Shield Breaker in each language',()=>{
  for(const [locale, text] of [
    ['zh','团队护盾生效后持续 8 秒'],
    ['en','team shield lasts 8 seconds after application'],
    ['de','Teamschild von Ritterlichkeit II hält nach der Anwendung 8 Sekunden']
  ]){
    const html=progressEngineHtml(locale)
    assert.match(html,/<p data-progress-lucius-window>/)
    const row=html.match(/<p data-progress-lucius-team-shield-window>([^<]+)<\/p>/)
    assert.ok(row,locale)
    assert.ok(row[1].includes(text),locale)
  }
})

test('Progress states bounded Lucius aid and isolated single-layer break estimate, unchanged amount and unmodeled overlap',()=>{
  for(const [locale,parts] of [
    ['zh',['每完成两次自身五星普攻','唯一存活常规受益英雄','多人存活时保留原估算','护盾量不变','943毫秒','单层5秒','重叠/多层及其他持有者的破盾攻速尚未模拟','压缩齐射扣盾或同钟已发/待发盾']],
    ['en',['every second completed five-star normal attack','sole living regular holder','With multiple holders, the existing estimate remains','shield amount is unchanged','943 ms','one 5-second shield-break speed window','Overlap, multiple layers and other holders remain unmodeled','Compressed volley debits or same-clock shield grants (issued or pending)']],
    ['de',['jedem zweiten ausgeführten Fünf-Sterne-Standardangriff','einzige lebende reguläre Empfänger','Bei mehreren Empfängern bleibt die bisherige Schätzung','Schildstärke unverändert','943 ms','einzelnen 5-Sekunden-Tempofenster','Überlappung, mehrere Stapel und andere Empfänger bleiben unmodelliert','Komprimierte Salventreffer oder zeitgleiche bereits erfolgte oder ausstehende Schildgaben']]
  ]){
    const row=progressEngineHtml(locale).match(/<p data-progress-lucius-aid-shield-window>([^<]+)<\/p>/)
    assert.ok(row,locale)
    for(const part of parts)assert.ok(row[1].includes(part),locale+' '+part)
  }
})

const expectedLimits = {
  zh: {
    issuesTitle: '已知问题',
    confirmedLabel: '已确认的限制',
    openLabel: '仍在调查的问题',
    confirmed: ['部分临时减伤', '换装会影响装备评分', '经验证的幸存或不可用兵力数'],
    open: ['前排 Kimberly']
  },
  en: {
    issuesTitle: 'Known issues',
    confirmedLabel: 'Confirmed limits',
    openLabel: 'Open investigations',
    confirmed: ['both physical and energy damage', 'does not recalculate final resistances or received crit reduction', 'no validated survivor or unavailable troop counts'],
    open: ['front-row Kimberly can fall too early']
  },
  de: {
    issuesTitle: 'Bekannte Probleme',
    confirmedLabel: 'Bestätigte Grenzen',
    openLabel: 'Offene Untersuchungen',
    confirmed: ['physischen und energetischen Schaden zugleich', 'endgültige Resistenzen und erhaltene Krit-Reduktion aber nicht neu', 'keine bestätigten Zahlen für Überlebende'],
    open: ['Kimberly in der vorderen Reihe zu früh fallen']
  }
}

test('Progress labels confirmed limits separately from open investigations in every language', () => {
  for (const [locale, c] of Object.entries(expectedLimits)) {
    const html = progressEngineHtml(locale)
    assert.equal((html.match(/id="progress-known-issues-title"/g) ?? []).length, 1, locale + ' known-issues heading count')
    assert.ok(html.includes(`<h3 id="progress-known-issues-title">${c.issuesTitle}</h3>`), locale + ' known-issues heading')
    const first = selector => html.indexOf(selector)
    assert.ok(first('data-progress-stage="goal"') < first('data-progress-known-issues'), locale + ' summary precedes known issues')
    assert.ok(first('data-progress-known-issues') < first('data-progress-stage="done"'), locale + ' known issues precede shipped changes')
    assert.ok(first('data-progress-stage="plan"') < first('class="progress-history"'), locale + ' plan precedes the V4-only evaluation note')
    const start = html.indexOf('<section class="known-issues"')
    const issues = html.slice(start, html.indexOf('</section>', start) + 10)
    for (const term of ['denominator', 'cohort', '76051', 'gross', 'recipient', '分母', '队列', '毛伤', '受体', 'Nenner', 'Kohorte', 'Bruttoschaden', 'Empfänger']) {
      assert.ok(!issues.includes(term), locale + ' internal term must not appear: ' + term)
    }
    assert.equal((html.match(/data-progress-limits="confirmed"/g) ?? []).length, 1, locale + ' confirmed block count')
    assert.equal((html.match(/data-progress-limits="open"/g) ?? []).length, 1, locale + ' open block count')
    const confirmed = html.match(/<div data-progress-limits="confirmed"><h4>([^<]+)<\/h4><ul class="notes">(.*?)<\/ul><\/div>/)
    const open = html.match(/<div data-progress-limits="open"><h4>([^<]+)<\/h4><ul class="notes">(.*?)<\/ul><\/div>/)
    assert.ok(confirmed, locale + ' confirmed block')
    assert.ok(open, locale + ' open block')
    assert.equal(confirmed[1], c.confirmedLabel)
    assert.equal(open[1], c.openLabel)
    assert.notEqual(confirmed[1], open[1], locale + ' labels must differ')
    const confirmedItems = [...confirmed[2].matchAll(/<li data-progress-limit="confirmed">([^<]+)<\/li>/g)].map(m => m[1])
    const openItems = [...open[2].matchAll(/<li data-progress-limit="open">([^<]+)<\/li>/g)].map(m => m[1])
    assert.equal(confirmedItems.length, 4, locale + ' confirmed item count')
    assert.equal(confirmedItems.filter(item => item.includes('WL496')).length, 1, locale + ' explicit held Lucius confirmed limit')
    assert.equal(openItems.length, 1, locale + ' open item count')
    assert.equal(new Set(confirmedItems).size, confirmedItems.length, locale + ' confirmed items must be distinct')
    assert.equal(new Set(openItems).size, openItems.length, locale + ' open items must be distinct')
    for (const term of c.confirmed) assert.ok(confirmedItems.some(t => t.includes(term)), locale + ' confirmed: ' + term)
    const gear = confirmedItems.find(t => /装备评分|gear score|Ausrüstungswert/.test(t))
    assert.ok(gear, locale + ' gear-score item')
    for (const word of ['只', 'only', 'nur']) assert.ok(!gear.includes(word), locale + ' gear-score item must not claim exclusivity: ' + word)
    for (const term of c.open) assert.ok(openItems.some(t => t.includes(term)), locale + ' open: ' + term)
    for (const item of openItems) assert.ok(!confirmedItems.includes(item), locale + ' open item must not be a confirmed limit')
  }
})

test('Progress scopes deferred weapon validation to server unlocks in every language', () => {
  for (const [locale, label, priority, scope, followup, unchanged] of [
    ['zh', '按赛季暂缓验证', '优先验证基础技能和当前赛季已解锁的专武技能', '如果某个服务器还没解锁', '确认解锁后再继续', '模拟规则不变'],
    ['en', 'Deferred by season', 'Base skills and already unlocked exclusive weapons take priority', 'is not yet available', 'until its unlock is confirmed on that server', 'Simulation rules are unchanged'],
    ['de', 'Je nach Saison zurückgestellt', 'Vorrang haben Basisfertigkeiten und bereits freigeschaltete Spezialwaffen', 'auf einem Server noch nicht verfügbar', 'nach bestätigter Freischaltung auf diesem Server', 'Die Simulationsregeln bleiben unverändert']
  ]) {
    const html = progressEngineHtml(locale)
    const issues = html.match(/<section class="known-issues"[^>]*>[\s\S]*?<\/section>/)
    assert.ok(issues, locale + ' known issues section')
    assert.equal((html.match(/data-progress-limits="deferred"/g) ?? []).length, 1, locale)
    const block = issues[0].match(/<div data-progress-limits="deferred"><h4>([^<]+)<\/h4><ul class="notes">(.*?)<\/ul><\/div>/)
    assert.ok(block, locale + ' separate deferred block')
    assert.equal(block[1], label, locale)
    const rows = [...block[2].matchAll(/<li data-progress-limit="deferred">([^<]+)<\/li>/g)].map(row => row[1])
    assert.equal(rows.length, 2, locale)
    assert.ok(rows[0].includes(priority), locale + ' current validation priority')
    for (const term of ['Morrison', 'Fiona', 'Stetmann', scope, followup, unchanged]) {
      assert.ok(rows[1].includes(term), locale + ': ' + term)
    }
  }
})

test('An unsupported language keeps the English limit labels and never renders supplied markup', () => {
  const html = progressEngineHtml('<img src=x>')
  assert.ok(html.includes('<h4>Confirmed limits</h4>'))
  assert.ok(html.includes('<h4>Open investigations</h4>'))
  assert.ok(html.includes('<h3 id="progress-known-issues-title">Known issues</h3>'))
  assert.ok(!html.includes('<img src=x>'))
})


test('The 38 basic-attack variants have a visible bold heading and a distinct evidence caveat', () => {
  for (const [locale, title, evidence] of [
    ['zh', '新增 38 个星级普攻变体', '依据技能表估算；此前的 67 份战报未验证这 38 项。'],
    ['en', '38 more basic-attack star variants', 'Estimates from skill tables; not covered by the earlier 67-report check.'],
    ['de', '38 weitere Sternvarianten für Standardangriffe', 'Aus Fertigkeitstabellen geschätzt; die frühere Prüfung mit 67 Kampfberichten deckte sie nicht ab.']
  ]) {
    const html = progressEngineHtml(locale)
    const row = html.match(/<div class="progress-estimate" data-progress-basic-star>\s*<h4><strong>([^<]+)<\/strong><\/h4>\s*<p>([^<]+)<\/p>\s*<\/div>/)
    assert.ok(row, locale)
    assert.equal(row[1], title)
    assert.equal(row[2], evidence)
    assert.ok(row.index < html.indexOf('<details class="progress-hero-details">'), locale + ' estimates are visible with details closed')
  }
})

test('All existing hero notes appear once in three named native disclosure groups, with the plan outside', () => {
  const markerGroups = {
    timing: ['marshall-500855-cadence', 'fiona-tactic-cadence', 'tesla-tactic-repeat-estimate', 'kimberly-periodic'],
    protection: ['murphy-barrier-window', 'lucius-window', 'lucius-team-shield-window', 'lucius-aid-shield-window', 'mcgregor-self-window', 'scarlett-shield-window', 'adam-ew-mitigation'],
    recipients: ['lucius-aircraft', 'williams-front', 'marshall-rapid-start', 'adam-team-defense-window', 'sarah-aircraft-window', 'williams-top-defense-window', 'marshall-base-attack-window', 'marshall-first-team-attack-window']
  }
  for (const [locale, summary, ...labels] of [
    ['zh', '查看英雄技能改动明细', '施放时机与触发', '减伤与护盾', '增益目标与持续时间'],
    ['en', 'See hero skill changes', 'Timing and triggers', 'Damage reduction and shields', 'Buff targets and durations'],
    ['de', 'Heldenänderungen im Detail', 'Einsatzzeit und Auslöser', 'Schadensreduktion und Schilde', 'Empfänger und Dauer von Boni']
  ]) {
    const html = progressEngineHtml(locale)
    const details = html.match(/<details class="progress-hero-details">\s*<summary>([^<]+)<\/summary>([\s\S]+?)<\/details>/)
    assert.ok(details, locale)
    assert.equal(details[1], summary)
    const groups = [...details[2].matchAll(/data-progress-release-group="([^"]+)">\s*<h4>([^<]+)<\/h4>\s*<ul class="notes">([\s\S]*?)<\/ul>/g)]
    assert.deepEqual(groups.map(g => g[1]), Object.keys(markerGroups))
    assert.deepEqual(groups.map(g => g[2]), labels)
    for (const [_, key, __, notes] of groups) {
      const markers = [...notes.matchAll(/<li><p data-progress-([a-z0-9-]+)>[^<]+<\/p><\/li>/g)].map(m => m[1])
      assert.deepEqual(markers, markerGroups[key], locale + ' ' + key)
      for (const marker of markers) assert.equal((html.match(new RegExp('data-progress-' + marker + '>', 'g')) ?? []).length, 1)
    }
    assert.ok(html.indexOf('</details>') < html.indexOf('data-progress-stage="plan"'), locale + ' plan is visible with details closed')
    assert.ok(!details[0].includes('data-progress-known-issues'))
  }
})

test('included estimates and scoped marker correction appear in this build, not in the development backlog', () => {
  for (const [locale, title, scope, first, second, third, fourth, historical] of [
    ['en', 'More changes in this build', 'already-opened, unedited regular PvP',
      ['McGregor', 'Lv. 30', 'position 3', 'Lv. 40', '1.35 s instead of 1.00 s', 'still spaced 1.35 s apart', 'not the hit'],
      ['Lucius', 'no exclusive weapon', 'Lv. 30', 'primary damage reduction is granted', '17.49 s to 8 s', 'skill-table estimate', 'neither a shield duration nor an expiry observed'],
      ['no exclusive weapon', 'Lv. 30', 'skill table', 'Aircraft', 'verified Tank or Missile', 'without drawing again', 'Primary protection is unchanged', 'have not confirmed'],
      ['Murphy', 'Lv. 30', 'Lv. 40', 'skill slot 2', '0.320 instead of 0.311', '8 seconds', 'nominal value', 'not a flat 32% cut to final damage'],
      'That earlier duration change did not alter recipients, strength'],
    ['zh', '更多本版改动', '已打开且阵容未修改的特定普通 PvP',
      ['麦格雷戈', '专武 30 级', '3 号位', '40 级普攻', '1.00 秒改为 1.35 秒', '间隔仍是 1.35 秒', '不是命中'],
      ['卢修斯', '无专武', '30 级', '主减伤生效后', '17.49 秒改为 8 秒', '技能表估算', '不是护盾时长', '不是战报实测的失效时间'],
      ['无专武', '30 级', '按技能表', '仅限空军', '已核实的坦克或导弹', '也不重抽', '主减伤不变', '不是战报证实的选人规则'],
      ['墨菲', '专武 30 级', '技能槽 2', '40 级', '名义值从 0.311 改为 0.320', '仍是 8 秒', '不代表每次实际受到的伤害都减少 32%'],
      '当时只调整了时长，没有调整目标、减伤量'],
    ['de', 'Weitere Änderungen in dieser Version', 'bereits geöffnete, unveränderte Aufstellungen aus regulären PvP',
      ['McGregor', 'Spezialwaffe Stufe 30', 'Position 3', 'Standardangriff Stufe 40', '1,35 s statt nach 1,00 s', 'bleibt bei 1,35 s', 'nicht der Treffer'],
      ['Lucius', 'ohne Spezialwaffe', 'Stufe 30', 'primäre Schadensminderung greift', '8 s statt 17,49 s', 'Schätzung aus der Fertigkeitstabelle', 'weder eine Schilddauer noch ein im Kampfbericht beobachtetes Ende'],
      ['ohne Spezialwaffe', 'Stufe 30', 'Laut Fertigkeitstabelle', 'nur für Flugzeuge', 'bestätigten Panzer- oder Raketenhelden', 'kein Ersatzziel', 'Hauptschutz bleibt unverändert', 'bestätigen diese Zielwahl nicht'],
      ['Murphy', 'Spezialwaffe Stufe 30', 'Stufe 40', 'Fertigkeitsplatz 2', 'Nennwert', 'von 0,311 auf 0,320', '8 Sekunden', 'nicht pauschal um 32 %'],
      'Die damalige Änderung der Dauer betraf weder Empfänger noch Stärke'],
  ]) {
    const html = progressEngineHtml(locale)
    const included = html.match(/<section class="progress-block" aria-labelledby="progress-stage-done">([\s\S]*?)<\/section>/)?.[1] ?? ''
    assert.equal(html.split('data-progress-included>').length - 1, 1, locale)
    assert.doesNotMatch(html, /not yet released|尚未发布|noch nicht veröffentlicht/i)
    const group = included.match(/data-progress-included>([\s\S]*?)<\/details>/)?.[1] ?? ''
    assert.ok(group.includes(title) && group.includes(scope), locale)
    const rows = [...group.matchAll(/<li><strong>([^<]+)<\/strong><p>([^<]+)<\/p><\/li>/g)]
    assert.equal(rows.length, 8, locale)
    const durationCard = html.match(/data-progress-murphy-barrier-window>([^<]*)<\/p>/)?.[1] ?? ''
    assert.ok(durationCard.includes(historical), locale + ': scope the earlier duration correction')
    for (const [index, terms] of [first, second, third, fourth].entries()) {
      for (const term of terms) assert.ok(rows[index][0].includes(term), locale + ': ' + term)
    }
  }
})

test('included notes separate the conditional Scarlett estimate from Simulator and snapshot changes', () => {
  for (const [locale, scar, drone, gorilla] of [
    ['en', ['Gold Scarlett', 'Rank 26', 'no exclusive weapon', 'Lv. 30 tactic in skill slot 2', 'own damage reduction', '9 s per grant instead of 27.18 s', 'unverified in battles at this rank', 'Ally protection and shields are unchanged'], ['regular Simulator', 'only when', 'supported direct attack has a target', 'skipped', 'own attack power is missing', 'not zero damage', 'formula is unchanged'], ['Newly saved lineups', 'per-skill totals', 'finished fight', 'Raw reports and previous saves are retained', 'only models the damage the Gorilla takes', 'damage output and defensive skills are not implemented']],
    ['zh', ['金色 Scarlett', '阶位 26', '无专武', '技能槽 2 的 30 级战技', '自身减伤', '27.18 秒改为 9 秒', '该阶位的实战时长未验证', '队友减伤和护盾不变'], ['普通模拟器仅在', '可攻击目标', '缺少自身攻击力', '跳过已支持的直接攻击', '不等于零伤害', '伤害公式不变'], ['新保存', '上一场', '技能结算统计', '原始战报和历史存档保留', '只计算 Gorilla 承受的伤害', '尚未实现其伤害输出和防御技能']],
    ['de', ['Goldene Scarlett', 'Nur Rang 26', 'ohne Spezialwaffe', 'Stufe 30 in Fertigkeitsplatz 2', 'eigene Schadensreduktion', '9 s statt 27,18 s', 'Für diesen Rang ist die Dauer im Kampf nicht bestätigt', 'Schutz für Verbündete und Schilde bleiben unverändert'], ['reguläre Simulator', 'nur, wenn', 'unterstützter Direktangriff ein Ziel hat', 'fehlenden eigenen Angriffswerts der Drohne ausfällt', 'nicht null Schaden', 'Schadensformel bleibt unverändert'], ['Neu gespeicherte Aufstellungen', 'Fertigkeitsstatistik', 'abgeschlossenen Kampf', 'Originalberichte und frühere Speicherstände bleiben erhalten', 'nur den erlittenen Schaden des Gorillas', 'Schadensausstoß und seine Defensivfertigkeiten sind noch nicht implementiert']]
  ]) {
    const html = progressEngineHtml(locale)
    const group = html.match(/data-progress-included>([\s\S]*?)<\/details>/)?.[1] ?? ''
    const lists = [...group.matchAll(/<ul class="notes">([\s\S]*?)<\/ul>/g)].map(m => [...m[1].matchAll(/<li>([\s\S]*?)<\/li>/g)].map(row => row[1]))
    assert.deepEqual(lists.map(l => l.length), [6, 2], locale)
    for (const [row, terms] of [[lists[0][4], scar], [lists[1][0], drone], [lists[1][1], gorilla]]) {
      for (const term of terms) assert.ok(row.includes(term), locale + ': ' + term)
    }
    assert.doesNotMatch(lists[1][1], /Damage dealt and damage taken formulas are unchanged|输出和承伤公式不变|Formeln für verursachten und erlittenen Schaden ändern sich nicht/i, locale + ': no implication of an implemented Gorilla damage-output formula')
  }
})
test('development separates native modeled effects from additional synthetic casts in every locale', () => {
  const { native, runtime, probe } = runAudit()
  assert.equal(probe.realReportCount, 0)
  for (const [locale, title, modeled, cast, basic, support, incomplete, reports, lineups] of [
    ['en', 'synthetic tests', 'modeled variants', 'additional variants cast', 'basic-attack star variants', 'partially modeled support', 'complete skills', 'no real battle reports', 'every lineup'],
    ['zh', '合成测试', '个变体', '个变体触发', '个星级普攻', '个仅实现部分效果的辅助技能变体', '个完整技能', '没有使用真实战报', '所有阵容'],
    ['de', 'synthetischen Tests', 'modellierte Varianten', 'weitere Varianten ausgelöst', 'Sternvarianten', 'teilweise modellierte Unterstützungsvarianten', 'vollständig umgesetzte Fertigkeiten', 'keine echten Kampfberichte', 'jede Aufstellung']
  ]) {
    const html = progressEngineHtml(locale)
    const group = html.match(/<section aria-labelledby="progress-stage-developing">[\s\S]*?data-progress-runtime-coverage>([\s\S]*?)<\/div>/)?.[1]
    assert.equal(html.split('data-progress-runtime-coverage>').length - 1, 1, locale)
    assert.ok(group && group.includes(title), locale)
    for (const [count, label] of [
      [native.modeled.definitions, modeled], [runtime.observedAlphaOnly.definitions, cast],
      [runtime.basicAlphaOnlyBothRosters, basic], [runtime.supportAlphaOnly, support],
      [runtime.nativeModeledOrObservedExtra.definitions, incomplete]
    ]) assert.ok(group.includes(count + ' ' + label), locale + ': ' + label)
    for (const scope of [reports, lineups]) assert.ok(group.includes(scope), locale + ': ' + scope)
  }
})

test('current skill rules distinguish conditional Swift stacking and Marshall attack-only from the bilingual source inventory', () => {
  const {inventory, runtime} = runAudit()
  for (const [locale, terms] of Object.entries({
    zh: ['斯威夫特','弱点追踪Ⅱ型','专武 10 级','30 级','10%','4 层','实战上限尚未确认','暴击率加成还没有模拟','中英文','6 个效果相同','不是已实现'],
    en: ['Swift','Weakness Targeting II','weapon Lv. 10','Lv. 30','10%','four stacks','in-game cap remains unverified','crit-rate bonus in the skill description is not simulated','English and Chinese','six internal ranks','not implemented skills'],
    de: ['Swift','Schwachpunkt-Angriffen II','Waffenstufe 10','Stufe 30','10 %','vier Stapel','tatsächliche Limit ist nicht bestätigt','kritische Trefferchance wird noch nicht simuliert','Englisch als auch auf Chinesisch','sechs interne Ränge','nicht die Anzahl umgesetzter']
  })) {
    const html = progressEngineHtml(locale)
    const ruleBlock = html.match(/data-progress-current-rules>([\s\S]*?)<\/div>/)?.[1] ?? ''
    const inv = html.match(/data-progress-source-inventory>([\s\S]*?)<\/p>/)?.[1] ?? ''
    const coverage = html.match(/data-progress-runtime-coverage>([\s\S]*?)<\/div>/)?.[1] ?? ''
    for (const t of terms.slice(0,8)) assert.ok(ruleBlock.includes(t), locale+' '+t)
    for (const t of terms.slice(8)) assert.ok(inv.includes(t), locale+' '+t)
    for (const n of [inventory.heroes, inventory.families, inventory.definitions, 450,255,195]) assert.match(inv,new RegExp('\\b'+n+'\\b'),locale)
    assert.ok(coverage.includes(String(runtime.nativeModeledOrObservedExtra.families)+' '),locale+' runtime families')
    assert.doesNotMatch(ruleBlock,/501555|50156[12]|50081[234]|max_level/,'player copy uses names rather than internal IDs')
    assert.doesNotMatch(ruleBlock,/450|718/,'inventory is not an implemented feature')
  }
})

test('this build explains three distinct trigger corrections without claiming new skills or guaranteed hits', () => {
  const cases = {
    zh: [
      ['技能何时触发', '本版三项修正'],
      ['五星', '30 级', '两名前排英雄都存活', '按技能说明', '战技记在开场', '若攻击命中', '约 1.14 秒', '不会增加伤害', '不保证打中猩猩', '基于技能表和说明的 Alpha 实验估算', '仅适用于五飞机阵容', '开局攻速未记录（假定无加成）', '模拟的超速启动须实际命中两名原始前排', '共同有效窗口 4 秒', '675 毫秒', '首次普攻不变', '4/5 秒持续时间、刷新及不足五名飞机的情况尚未验证', '不符合条件的阵容保留原规则'],
      ['专武 10–30 级', '卡莉自己的战技', '没放战技就不追加', '每发仍用原伤害公式和选敌规则', '时机变化可能影响实际目标、总伤害和战果'],
      ['原战报', '未满 30 级', '本场不安排这些效果', '原有的 30 级规则不变'],
      ['双方是玩家', '选中哪一方', '缺失或相互矛盾', '不启用对应修正', '默认 V4 不变'],
      ['离线', '首场保留记录', '可能施加灼烧', '不增加伤害', '不是整批模拟']
    ],
    en: [
      ['Three corrections', 'when skills trigger'],
      ['five stars', 'Lv. 30', 'two living enemy front heroes', 'one tactic cast at battle start', 'tooltip suggests', 'If it hits', 'about 1.14 s', 'adds no damage', 'does not guarantee a Gorilla hit', 'source-based experimental Alpha estimate for five Aircraft only', 'unrecorded opening speed value (assumed absent)', 'modeled Overdrive must actually hit both original front heroes', 'conservative common 4-second window', '675 ms', 'first basic attack is unchanged', 'Actual effect duration in the game (4/5 seconds), refresh and smaller Aircraft lineups remain unverified', 'unsupported selections keep stock behavior'],
      ['weapon Lv. 10–30', 'Carlie’s own tactic', 'No tactic cast means no follow-up', 'Each shot uses the same damage formula and targeting rules', 'timing can change the target hit, total damage and the outcome'],
      ['original report', 'below Lv. 30', 'excluded for the entire simulated battle', 'Existing Lv. 30 behavior is unchanged'],
      ['two player sides', 'selected side', 'stays off', 'records are missing or conflict', 'default V4 engine is unchanged'],
      ['offline trace', 'first retained fight only', 'possible Burn targets', 'adds no Burn, damage or skill', 'not a total for the batch']
    ],
    de: [
      ['Drei Korrekturen', 'Auslösung von Fertigkeiten'],
      ['fünf Sternen', 'Waffenstufe 30', 'zwei lebenden gegnerischen Fronthelden', 'laut Fertigkeitsbeschreibung', 'zu Kampfbeginn', 'Trifft der Angriff', 'etwa 1,14 s', 'Kein zusätzlicher Schaden', 'kein garantierter Treffer auf den Gorilla', 'experimentelle Alpha-Schätzung auf Basis der Quelle', 'ausschließlich für fünf Lufteinheiten', 'nicht erfasstes Anfangstempo (ohne Bonus angenommen)', 'modellierte Overdrive muss beide ursprünglichen Fronthelden tatsächlich treffen', 'konservativen gemeinsamen Zeitfenster von 4 Sekunden', '675 ms', 'erste Normalangriff bleibt unverändert', 'Tatsächliche Effektdauer im Spiel (4/5 Sekunden), Erneuerung und Aufstellungen mit weniger Lufteinheiten sind unbestätigt', 'andere Aufstellungen behalten die bisherigen Regeln'],
      ['Waffenstufe 10–30', 'Carlies eigene Taktik', 'Ohne diese Taktik entfällt der Folgeschuss', 'Schadensformel und Zielauswahlregeln pro Schuss bleiben gleich', 'Zeitpunkt kann das tatsächliche Ziel, den Gesamtschaden und den Kampfausgang ändern'],
      ['Originalbericht', 'unter Stufe 30', 'bleibt er im gesamten simulierten Kampf aus', 'Für Waffenstufe 30 ändert sich nichts'],
      ['beide Spielerseiten', 'gewählte Seite', 'widersprechen sie sich', 'greift die jeweilige Korrektur nicht', 'Standard-Engine V4 bleibt unverändert'],
      ['Offline-Protokoll', 'ersten aufgezeichneten Kampf', 'mögliche Brandziele', 'weder Brandeffekte, Schaden noch Fertigkeiten', 'keine Gesamtstatistik']
    ]
  }
  for (const [locale, [title, dva, carlie, marshall, scope, diagnostic]] of Object.entries(cases)) {
    const html = progressEngineHtml(locale)
    const done = html.match(/<section class="progress-block" aria-labelledby="progress-stage-done">([\s\S]*?)<\/section>/)?.[1] ?? ''
    const group = done.match(/data-progress-skill-corrections>([\s\S]*?)<\/div>/)?.[1] ?? ''
    const terms = (part, words) => words.forEach(word => assert.ok(part.includes(word), locale + ': ' + word))
    const [heading] = group.match(/<h4>[^<]+<\/h4>/) ?? []
    terms(heading ?? '', title)
    const rows = [...group.matchAll(/<li><strong>([^<]+)<\/strong><p>([^<]+)<\/p><\/li>/g)]
    assert.equal(rows.length, 3, locale + ': pre-existing casts or stage restrictions, not three new skills')
    for (const [index, [id, words]] of [[501775, dva], [501961, carlie], [500861, marshall]].entries()) {
      // The title uses the localized skill name, without the game's decorative prefix.
      assert.ok(rows[index][1].endsWith(skillName(id, locale).split('</color>').at(-1).trim()), locale + ': localized skill ' + id)
      terms(rows[index][2], words)
    }
    terms(group.match(/data-progress-correction-scope>([^<]+)<\/p>/)?.[1] ?? '', scope)
    const trace = group.match(/<details data-progress-offline-diagnostic>([\s\S]*?)<\/details>/)?.[1] ?? ''
    terms(trace, diagnostic)
    assert.doesNotMatch(rows.map(r => r[2]).join(' '), /Storm Surge|Sturmflut|风暴突袭|灼烧|Burn|Brandeffekt/)
    assert.doesNotMatch(group, /501775|501961|500861|500862|damage reduction|Schadensreduktion|减伤|718|120/)
    assert.equal(html.split('data-progress-skill-corrections>').length - 1, 1)
    assert.ok(done.indexOf('data-progress-skill-corrections') < done.indexOf('data-progress-current-rules'))
    assert.doesNotMatch(html, /not yet released|尚未发布|待发布|noch nicht veröffentlicht|data-progress-next-release/i)
    const counts = html.split('data-progress-runtime-coverage>')[1].split('</div>')[0]
    for (const n of [69, 46, 115, 65, 718, 450]) assert.ok(counts.includes(String(n)), locale + ': coverage ' + n)
  }
})


test('compatibility and declaration changes remain separate from skill-coverage totals', () => {
  const terms = {
    zh: ['默认 V4','21.2 秒','18.715 秒','3 秒估算','本项时长兼容修复本身','护盾量','本人在模拟中施放战技且为本方存活常规英雄施加防护','次数与顺序','未经实战战报验证','未模拟该充能','不改变伤害'],
    en: ['Default V4','21.2 s','18.715 s','3-second estimate','lifetime-only compatibility fix','amount are unchanged','own simulated tactic cast grants protection','counts and ordering','not verified in battle reports','Charge application and consumption are not simulated','damage is unchanged'],
    de: ['V4 stellt','21,2 s','18,715 s','3 Sekunden','reinen Dauer-Korrektur','Schildmenge bleiben unverändert','eigener simulierter Taktikeinsatz','Anzahl und Reihenfolge','nicht durch Kampfberichte bestätigt','Vergabe und Verbrauch von Ladungen werden nicht simuliert','Schaden bleibt unverändert']
  }
  for (const [locale, expected] of Object.entries(terms)) {
    const html = progressEngineHtml(locale)
    const marker = 'data-progress-compatibility-corrections>'
    assert.equal(html.split(marker).length, 2)
    const section = html.split(marker)[1].split('</div>')[0]
    for (const phrase of expected) assert.ok(section.includes(phrase), locale + ': ' + phrase)
    assert.equal((section.match(/<li>/g) ?? []).length, 2)
    const coverage = html.split('data-progress-runtime-coverage>')[1].split('</div>')[0]
    for (const n of [69, 46, 115, 65, 718, 450]) assert.ok(coverage.includes(String(n)), locale + ': coverage ' + n)
  }
})

test('the public progress page distinguishes canonical guarded table estimates from the Adam-only generic exclusion',()=>{
 const rows=[["zh","低星技能表估算（条件规则）","保留主分支已有的条件估算：卡莉 4 个基础普攻、斯威夫特 5 个基础普攻（定点打击 501500–501504），斯威夫特 5 个基础战技（弱点追踪 501510–501514），卡莉 5 个基础战技（炽焰弥漫 501910–501914），威廉姆斯、卢修斯、斯威夫特、墨菲和麦格雷戈的 25 个变体，特斯拉 5 个基础战技（501610–501614），特斯拉 5 个基础普攻（闪电链接 501600–501604），卢修斯 5 个基础战技（骑士精神 502110–502114），金伯利 5 个基础普攻（500900–500904），以及菲欧娜 5 个基础战技（核爆轰炸 501410–501414），莫里森 5 个基础战技（穿甲射击 502010–502014），以及斯凯勒 5 个基础普攻（能量炮轰 501800–501802、501804–501805），斯台特曼 5 个基础战技（闪电奔涌 501010–501014），以及斯凯勒 5 个基础战技（轰炸天际 501810–501814），DVA 5 个基础战技（钢铁雨帘 501710–501714），Sarah 5 个基础战技（空域压制 502710–502714），Williams 2 个基础战技（钢铁之心 500713–500714），Fiona 4 个基础普攻（双重弹道 501400–501403），Williams 5 个基础普攻（震爆弹 500700–500704），Murphy 5 个基础普攻（坦克炮击 500600–500604），DVA 5 个基础普攻（涡流飞弹 501700–501704），金伯利 5 个基础战技（弹幕轰炸 500910–500914），Scarlett 5 个基础战技（锻钢装甲 502620–502624），Marshall 5 个基础普攻（三重奏 500800–500804），Marshall 5 个基础战技（快速启动 500820–500824），以及麦格雷戈 5 个基础战技（矢志不渝 501310–501314），以及 Adam 5 个基础战技（防守反击 502210–502214）。合计 150 个变体（68 个普攻、82 个战技），不是实战验证或专武解锁证明。"],["en","Guarded low-star table estimates","The existing guarded estimates are retained: four Carlie base attacks, five Swift base Targeted Strike attacks (501500–501504), five Swift base Weakness Targeting tactics (501510–501514), five Carlie base Inferno Blaze tactics (501910–501914), 25 variants for Williams, Lucius, Swift, Murphy and McGregor, five Tesla base tactics (501610–501614), five Tesla base Lightning Chain attacks (501600–501604), five Lucius base Knight's Spirit tactics (502110–502114), five Kimberly base attacks (500900–500904), five Fiona base Atomic Blast tactics (501410–501414), and five Morrison base Armor-Piercing Shot tactics (502010–502014), and five Schuyler base Power Barrage attacks (501800–501802, 501804–501805), and five Stetmann base Lightning Rush tactics (501010–501014), and five Schuyler base Blast Frenzy tactics (501810–501814), and five DVA base Steel Barrage tactics (501710–501714), and five Sarah base Airspace Supremacy tactics (502710–502714), and two Williams base Iron Will tactics (500713–500714), and four Fiona base Double Trajectory attacks (501400–501403), and five Williams base Stun Bomb attacks (500700–500704), and five Murphy base Cannon Fire attacks (500600–500604), and five DVA base Vortex Missile attacks (501700–501704), five Kimberly base Barrage Strike tactics (500910–500914) and five Scarlett base Armored Shell tactics (502620–502624), five Marshall base Triad Harmony attacks (500800–500804) and five Marshall base Rapid Start tactics (500820–500824), and five McGregor base Unyielding Heart tactics (501310–501314), and five Adam base Counter Defense tactics (502210–502214). These 150 variants (68 normals, 82 tactics) are not game-confirmed effects or proof of an exclusive-weapon unlock."],["de","Bedingte Schätzungen niedriger Sternstufen","Die bestehenden abgesicherten Schätzungen bleiben erhalten: vier Carlie-Basisangriffe, fünf Swift-Basisangriffe „Präzisionsschlag“ (501500–501504), fünf Swift-Basistaktiken „Schwachstellenangriff“ (501510–501514), fünf Carlie-Basistaktiken „Pyro-Chaos“ (501910–501914), 25 Varianten von Williams, Lucius, Swift, Murphy und McGregor, fünf Tesla-Basistaktiken (501610–501614), fünf Tesla-Basisangriffe „Kettenblitz“ (501600–501604), fünf Lucius-Basistaktiken „Ritterlichkeit“ (502110–502114), fünf Kimberly-Basisangriffe (500900–500904) sowie fünf Fiona-Basistaktiken Atomic Blast (501410–501414) und fünf Morrison-Basistaktiken „Panzerbrechender Schuss“ (502010–502014) sowie fünf Schuyler-Basisangriffe „Energiebeschuss“ (501800–501802, 501804–501805) sowie fünf Stetmann-Basistaktiken „Kugelblitzsturm“ (501010–501014) sowie fünf Schuyler-Basistaktiken „Ultra Bombardierung“ (501810–501814) sowie fünf DVA-Basistaktiken „Stahlhagel“ (501710–501714) sowie fünf Sarah-Basistaktiken „Luftüberlegenheit“ (502710–502714) sowie zwei Williams-Basistaktiken „Erhöht die Verteidigung der Vorderreihe“ (500713–500714) sowie vier Fiona-Basisangriffe „Doppelkuss“ (501400–501403) sowie fünf Williams-Basisangriffe „Schockgranate“ (500700–500704) sowie fünf Murphy-Basisangriffe „Panzerbeschuss“ (500600–500604) sowie fünf DVA-Basisangriffe „Hurrikan-Raketen“ (501700–501704) sowie fünf Kimberly-Basistaktiken „Raketenhagel“ (500910–500914) sowie fünf Scarlett-Basistaktiken „Gepanzerte Hülle“ (502620–502624), fünf Marshall-Basisangriffe „Trio-Schlag“ (500800–500804) sowie fünf Marshall-Basistaktiken „Schnell starten“ (500820–500824) sowie fünf McGregor-Basistaktiken „Standhaftigkeit“ (501310–501314) sowie fünf Adam-Basistaktiken „Gegenangriff“ (502210–502214). Diese 150 Varianten (68 Standardangriffe, 82 Taktiken) sind weder im Spiel bestätigte Wirkungen noch ein Nachweis einer Waffenfreischaltung."]]
 for(const [lang,title,body] of rows){
  const html=progressEngineHtml(lang),start=html.indexOf(title);assert.ok(start>=0,lang);assert.equal(html.split(title).length,2,lang)
  const shown=esc(body)
  assert.ok(html.slice(start,start+shown.length+100).includes(shown),lang+' exact current wording')
 }
 // WL-414 anti-regression: the Carlie base Inferno Blaze range is 501910–501914.
 for(const lang of ['zh','en','de']){
  const html=progressEngineHtml(lang)
  assert.equal(html.includes('501910–501514'),false,lang+' wrong Carlie Inferno Blaze range')
  assert.equal(html.includes('501910–501914'),true,lang+' Carlie Inferno Blaze range 501910–501914')
 }
 for(const [lang,scope] of [['zh','此通用审计不包含上述十七位英雄的独立低星估算系列。'],['en','This generic audit does not enumerate the seventeen heroes with separately guarded low-star families above.'],['de','Diese generische Prüfung umfasst die siebzehn oben genannten Helden mit separat abgesicherten Niedrigstern-Familien nicht.']]){
  assert.ok(progressEngineHtml(lang).includes(scope),lang+' measured generic cohort only')
 }
})

test('fixed EW correction eligibility is explicit without counting new skill effects',()=>{
 const rows=[['zh','五星专武修正规则'],['en','Five-star EW correction eligibility'],['de','Voraussetzungen für Exklusivkorrekturen']]
 for(const [lang,title] of rows){
   const html=progressEngineHtml(lang),start=html.indexOf(title)
   assert.ok(start>=0,lang);assert.doesNotMatch(html.slice(start,start+450),/500955|501755|502155/)
 }
})

 test('Progress distinguishes four active fixed-EW corrections from the held Lucius team-window known issue',()=>{
 const rows=[["zh", "五星专武修正规则", "金伯利的弹幕、麦克雷戈和亚当的减伤/防御及 DVA 首次普攻需明确五星和适用专武阶段。若已有战报，阶位与携带技能必须可核对；未知或矛盾时沿用原来的模拟数值，不删除原始技能。", "卢修斯两个团队技能的五星/原始战报准入修正尚待协调（WL496）。目前沿用主分支已有的盾与减伤估算，可能在阶位或来源有矛盾的阵容中仍生效；不代表游戏允许该技能。"], ["en", "Five-star EW correction eligibility", "Kimberly’s volley, McGregor’s self-protection, DVA’s opener and Adam’s team defense require an explicit five-star rank and the correct exclusive-weapon stage. If an original report is offered, the rank and carried skill must agree; otherwise the original modeled behavior remains.", "The five-star/original-report gate for Lucius’s two team variants is pending reconciliation (WL496). The existing main-branch shield and mitigation estimates are retained and can still apply on contradictory rank or source; that is not proof of game eligibility."], ["de", "Voraussetzungen für Exklusivkorrekturen", "Kimberlys Salve, McGregors Eigenschutz, DVAs erster Angriff und Adams Teamverteidigung setzen fünf Sterne sowie die passende Waffenstufe voraus. Bei einem vorhandenen Originalbericht müssen Rang und Fertigkeit übereinstimmen; andernfalls bleibt das bisherige Modellverhalten erhalten.", "Die Fünf-Sterne-/Originalbericht-Prüfung für Lucius’ zwei Teamvarianten ist noch in Abstimmung (WL496). Die bestehenden Schild- und Schadensreduktionsschätzungen bleiben erhalten und können bei widersprüchlichem Rang oder Quelle noch wirken; das belegt keine Zulässigkeit im Spiel."]]
 for(const [lang,title,body,issue] of rows){
  const html=progressEngineHtml(lang),start=html.indexOf(title);assert.ok(start>=0,lang);assert.ok(html.slice(start,start+body.length+100).includes(body),lang)
  assert.ok(html.includes(issue),lang+' known issue');assert.equal(html.split(issue).length,2,lang)
 }
})

test('Progress distinguishes Marshall explicit original EW0 from omitted weapon in all languages',()=>{
 for(const [locale,terms] of [['zh',['可核实的原始零值','缺失或歧义的零值本身不证明无专武','未改动的唯一战技携带']],['en',['verified original zero','Missing or ambiguous zero does not establish EW 0','unchanged matching sole tactic']],['de',['belegten ursprünglichen Nullwert','Fehlende oder mehrdeutige Nullwerte belegen Waffenstufe 0 nicht','unverändert passender einziger Taktik']]]){
  const html=progressEngineHtml(locale),row=html.match(/<p data-progress-marshall-500855-cadence>([^<]+)<\/p>/)
  assert.ok(row,locale);for(const term of terms)assert.ok(row[1].includes(term),locale+': '+term)
 }
})

 test('Progress adds exactly three independently localized marker lifetimes and complete Fiona compatibility without extra coverage',()=>{
 const markers={williamsTopDefenseWindow:'williams-top-defense-window',marshallBaseAttackWindow:'marshall-base-attack-window',marshallFirstTeamAttackWindow:'marshall-first-team-attack-window'}
 for(const locale of ['zh','en','de']){
  const html=progressEngineHtml(locale),rows={}
  for(const [key,marker] of Object.entries(markers)){
   const found=[...html.matchAll(new RegExp('<p data-progress-'+marker+'>([^<]+)</p>','g'))];assert.equal(found.length,1,locale+' '+key);assert.equal(found[0][1],esc(PROGRESS_WINDOWS[key][locale]),locale+' '+marker);assert.doesNotMatch(found[0][1],/\b\d{6,7}\b/);rows[key]=found[0][1]
  }
  assert.notEqual(rows.marshallBaseAttackWindow,rows.marshallFirstTeamAttackWindow)
  const fiona=html.match(/<p data-progress-fiona-tactic-cadence>([^<]+)<\/p>/);assert.ok(fiona&&fiona[1].includes(esc(FIONA_SCOPE[locale]))&&!/5014(?:00|40|70)/.test(fiona[1]))
  for(const key of Object.keys(markers))assert.ok(html.indexOf('data-progress-'+markers[key])<html.indexOf('data-progress-stage="plan"'))
 }
 })

 test('DVA Steel Barrage II source estimate states the exact roster, strict common window, carry and stock withdrawal in every locale',()=>{
 for(const locale of ['en','zh','de']){
  const html=progressEngineHtml(locale),group=html.match(/data-progress-included>([\s\S]*?)<\/details>/)?.[1]??''
  const rows=[...group.matchAll(/<li><strong>([^<]+)<\/strong><p>([^<]+)<\/p><\/li>/g)], steel=rows.filter(r=>r[1]===STEEL_PROGRESS[locale][0]);assert.equal(steel.length,1,locale)
  assert.equal(steel[0][1],'DVA · '+skillName(501765,locale).replace(/<[^>]*>/g,'').trim()+({en:' (exclusive weapon Lv. 10–29)',zh:'（专武10–29级）',de:' (Spezialwaffe Stufe 10–29)'})[locale])
  assert.equal(steel[0][0],rows[5][0],locale+' unchanged row position')
  for(const term of [...STEEL_SCOPE[locale],...STEEL_PROGRESS[locale]])assert.ok(steel[0][0].includes(term),locale+': '+term)
  for(const term of STEEL_CORE[locale]){
   if(locale==='zh'&&term==='附加涡流飞弹Ⅱ型1–30级'){assert.ok(steel[0][0].includes('槽5为1–30级附加涡流飞弹Ⅱ型'));continue}
   assert.ok(steel[0][0].includes(term),locale+': '+term)
  }
  assert.doesNotMatch(steel[0][0],/钢铁弹幕Ⅱ型|\b(?:500(?:17|18|19|20|21|27)|501(?:725|735|745|755|765|780|785)|75650)\b/)
 }
 })

test('Adam exclusive mitigation Progress explicitly matches the narrow numerical grant scope in all locales',()=>{
 for(const [lang,terms] of [
  ['zh',['未觉醒','等级至少31','专武10–30级','本方5名常规英雄开场存活','对方阵容可不同','防守反击Ⅱ型','尖刺装甲Ⅱ型','26、33、36、37、40','37级仅持续时间','前排常规导弹友军','无竞争减伤来源','非实战战报验证','不新增技能施放']],
  ['en',['unawakened five-star Adam Lv. 31+','EW Lv. 10–30','five original allied regular slots living','enemy lineup may differ','Counter Defense II','Spike Armor II','26, 33, 36, 37 or 40','Lv. 37 window only','front-row regular Missile ally','no competing mitigation writer','not battle-report-verified','No new scheduled cast']],
  ['de',['Nicht erweckter Fünf-Sterne-Adam ab Stufe 31','Spezialwaffe Stufe 10–30','fünf lebenden und übereinstimmenden eigenen regulären Plätzen','gegnerische Aufstellung darf abweichen','Defensiver Konter II','Stachelpanzer II','26, 33, 36, 37 oder 40','Stufe 37 nur Dauer','Raketenverbündete in der ersten Reihe','keine konkurrierende Minderungsquelle','nicht durch Kampfberichte bestätigt','Kein zusätzlicher Einsatz']]
 ]){
  const h=progressEngineHtml(lang),start=h.indexOf('data-progress-adam-ew-mitigation');assert.ok(start>=0,lang);assert.equal(h.indexOf('data-progress-adam-ew-mitigation',start+1),-1)
  const row=h.slice(start,h.indexOf('</li>',start));for(const term of terms)assert.ok(row.includes(term),lang+' '+term)
 }
})

test('Progress states the default-on buff removal, its 61 declared clauses and what is not modeled, in every language', () => {
  for (const [locale, title, terms] of [
    ['zh', '驱散 · 增益移除（默认开启）', ['默认执行已声明的增益移除', '显式关闭才不执行', '默认 V4 不受影响', '声明恰好 61 条', '同侧净化 59 条', 'DVA 自身层数消耗 2 条', '500640 / 500641', '未建模', '充能被格挡消耗', 'ASSUMPTION', '501820 / 501821 从不被授予', '501921 携带的效果也不被读取']],
    ['en', 'Dispel · buff removal (on by default)', ['performs the declared buff removals by default', 'explicit off', 'default V4 engine is unaffected', 'Exactly 61 clauses', '59 own-side purifications', '2 DVA stack consumptions', '500640 / 500641', 'not modeled', 'consumed by that block', 'ASSUMPTION', '501820 / 501821 are never granted', 'effect 501921 carries is never read']],
    ['de', 'Bann · Buff-Entfernung (standardmäßig aktiv)', ['führt die deklarierten Buff-Entfernungen standardmäßig aus', 'ausdrückliches Ausschalten', 'Standard-Engine V4 ist nicht betroffen', 'genau 61 Klauseln', '59 eigene Reinigungen', '2 DVA-Stapelverbräuche', '500640 / 500641', 'nicht modelliert', 'durch diesen Block verbraucht', 'ASSUMPTION', '501820 / 501821 werden nie vergeben', 'Effekt von 501921 wird nie gelesen']]
  ]) {
    const html = progressEngineHtml(locale)
    const block = html.match(/data-progress-current-rules>([\s\S]*?)<\/div>/)?.[1] ?? ''
    const rows = [...block.matchAll(/<li><strong>([^<]+)<\/strong><p>([^<]+)<\/p><\/li>/g)]
    const row = rows.find(r => r[1] === title)
    assert.ok(row, locale + ' removal row')
    for (const term of terms) assert.ok(row[2].includes(term), locale + ': ' + term)
    assert.equal(html.split(title).length - 1, 1, locale + ' one removal row')
  }
})
