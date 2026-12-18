// Renders the battle analysis of one report and the comparison of two reports.
// The text is written in Chinese and translated by lang.js, like the rest of the page.
import { esc, fmt } from './format.js'
import { analyze, mirror, compareReports } from './analyze.js'
import { skills as skillTable } from './dict/skills.js'
import { skillName } from './dict/skillnames.js'
import { skillIcons } from './dict/skillicons.js'
import { buffChart } from './buffs.js'
import { iconImage } from './art.js'
import { scienceName, scienceIcon } from './lookup.js'
import { statsPanel } from './stats.js'
import { reportDisplayVerdict } from './report-display-verdict.js'
import { isOrdinaryReportAnalysis } from './report-analysis-mode.js'
import { reportOverview } from './report-analysis.js'
import { skillUsageForReport } from './report-skill-usage.js'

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
const sideSum = (a, j) => {
  const s = a.sides[j]
  return '<div class="gs-sum ' + (j ? 'b' : 'a') + '">总输出 ' + fmt(s.damage)
    + ' · 支援单位输出占比 ' + pct(share(s.supportDamage, s.damage))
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

const evidenceName = (e, index) => {
  const unit = e.units.get(index)
  return '<span translate=no>' + esc(unit?.name || '#' + index) + '</span>'
}

const windowTime = w => w.start + '–' + w.end + ' s'

const evidenceBlock = (a, side, language) => {
  const e = a.evidence
  const windows = e.windows.map(w => {
    const skill = w.skill
    const skillLabel = skill?.id ? ' · ' + skillIcon(skill.id) + ' <span translate=no>' + esc(skillName(skill.id, language)) + '</span>' : ''
    return '<li><b>' + windowTime(w) + '</b> · ' + (w.side ? '防守方' : '进攻方')
      + ' 该段伤害领先 ' + fmt(w.gap) + ' · A ' + fmt(w.damage[0]) + ' / B ' + fmt(w.damage[1])
      + '<div>' + evidenceName(e, skill.caster) + skillLabel + ' · ' + fmt(skill.damage)
      + ' · 主要目标 ' + evidenceName(e, w.target) + '</div></li>'
  }).join('')
  const counters = e.counterExamples.map((r, i) => r
    ? '<li>' + (i ? '防守方' : '进攻方') + ' · ' + evidenceName(e, r.caster)
      + ' · 不利兵种对位命中 ' + r.disadvantaged + '/' + r.known
      + ' · 主要目标 ' + evidenceName(e, r.target) + '</li>'
    : '').join('')
  return '<h4 class=ah>关键伤害窗口</h4>'
    + (windows ? '<ul class=notes>' + windows + '</ul>' : '<p>没有可用的伤害事件。</p>')
    + '<h4 class=ah>实际兵种对位</h4>'
    + (counters ? '<ul class=notes>' + counters + '</ul>' : '<p>没有记录到可确认的不利兵种命中。</p>')
    + '<small>命中比例仅统计双方兵种已知的有效伤害事件。</small>'
    + (a.droppedActions ? '<p>动作日志不完整，关键窗口仅供参考。</p>' : '')
}

const mirrorBlock = (a, j) => {
  const list = mirror(a, j)
  if (!list.length) return ''
  const row = (tag, h) => '<div>' + tag + '</div><div>' + h.level + ' · ' + h.star + '</div><div>' + h.weapon + '</div><div>' + fmt(h.gearScore) + '</div><div>' + pct(h.share) + '</div><div>' + pct(h.critRate) + '</div><div>' + (h.control || '—') + '</div>'
  return '<h4 class=ah>同英雄对比</h4><div class=atable><div class=h>英雄</div><div class=h>等级 · 星级</div><div class=h>专武</div><div class=h>装备评分</div><div class=h>输出占比</div><div class=h>暴击率</div><div class=h>被控</div>'
    + list.flatMap(m => [row('你 · ' + esc(m.name), m.mine), row('对方 · ' + esc(m.name), m.theirs)]).join('') + '</div>'
}

// Why the fight went the way it did: the verdict, the observations and the advice for one side.
const analysisTop = (a, side, language, verdict, showLegacyHeader = true) => {
  const c=analysisCopy(language), winner=verdict.winner
  const head = winner===null ? c.undecided : c.win((winner===0?c.attack:c.defense)+' · '+a.sides[winner].name)
  const observations=a.notes.filter(n=>n.kind!=='undecided')
  const notes = observations.length ? '<ul class=notes>' + observations.map(n => '<li>' + noteText(n, a) + '</li>').join('') + '</ul>' : ''
  const stray = a.stray.damage > 0 ? '<div class=asum>未归属伤害 (召唤物) ' + fmt(a.stray.damage) + '</div>' : ''
  return (showLegacyHeader ? '<div class=pair translate="no"><b>'+esc(c.title)+'</b><small>' + esc(head) + '</small></div>' : '')
    + evidenceBlock(a, side, language)
    + (notes || stray ? '<details><summary>其他观察</summary>' + notes + stray + '</details>' : '')
}

export function analysisPanel(report, side = 0, language = 'en') {
  if (!isOrdinaryReportAnalysis(report)) {
    const c=analysisCopy(language)
    return '<p data-analysis-mode-unverified translate="no">'+esc(c.modeWinner)+' '+esc(c.modeUnverified)+'</p>'
  }
  return analysisTop(analyze(report), side, language, reportDisplayVerdict(report))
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
  // Troops at entry and survivors appear once, in the report's settlement panel.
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

// Make readable names and actual observed levels primary. The exact skill
// ID remains discoverable on the label, and no effect number guesses a name.
const skillUsageCopy={
  en:{
    title:'Skill releases', rule:'Release counts come from release records only. Hits and damage count verified direct damage entries, not periodic damage, buffs, or the battle’s totals.',
    partialLog:'This report is incomplete. Only the available records are shown.', noRows:'No skill releases could be confirmed.',
    unlabelled:n=>n+' release records did not identify a skill and are not listed.',
    attack:'Attacker', defense:'Defender', hero:'Hero', skill:'Skill', releases:'Releases', hits:'Damaging hits',
    damage:'Direct damage', notes:'What was recorded', unknown:'Unknown skill', id:'Skill ID', missing:'Not recorded',
    level:n=>'Lv. '+n, part:n=>'Lv. '+n+' (some releases)', noLevel:'Level not recorded', conflict:'Level uncertain',
    action:'Level recorded in the release', carry:'Level recorded in the lineup',
    actionAndCarry:'The recorded release level agrees with the lineup', partialAction:'Level recorded for some releases only',
    shield:'Shield recorded', effect:'Buff or other effect recorded', summon:n=>n===1?'1 summon recorded':n+' summons recorded',
    miss:'Miss recorded', periodic:'Periodic damage recorded separately', noDamage:'No direct damage recorded',
    zeroDamage:'Direct damage recorded as 0', uncertain:'Some damage entries could not be verified',
    unknownDamage:'Direct damage could not be verified', incompleteReleases:'Some releases could not be counted.'
  },
  zh:{
    title:'技能触发次数', rule:'释放次数只统计战报明确记录的释放。命中和伤害只统计可核对的直接伤害，不含持续伤害、增益或战后汇总。',
    partialLog:'战报记录不完整，只显示可核实的部分。', noRows:'没有可确认的技能释放记录。',
    unlabelled:n=>n+' 条释放记录没有技能编号，未列入表内。',
    attack:'进攻方', defense:'防守方', hero:'英雄', skill:'技能', releases:'释放次数', hits:'伤害命中',
    damage:'直接伤害', notes:'战报记录', unknown:'未知技能', id:'技能编号', missing:'未记录',
    level:n=>n+' 级', part:n=>n+' 级（仅部分记录）', noLevel:'等级未记录', conflict:'等级存疑',
    action:'等级来自释放记录', carry:'等级来自战报里的阵容',
    actionAndCarry:'释放记录的等级与阵容一致', partialAction:'只有部分释放记录包含这个等级',
    shield:'有护盾记录', effect:'有增益或其他效果记录', summon:n=>'记录到 '+n+' 次召唤',
    miss:'有未命中记录', periodic:'另有持续伤害记录', noDamage:'未记录直接伤害',
    zeroDamage:'直接伤害记录为 0', uncertain:'部分伤害记录无法核对',
    unknownDamage:'无法核实直接伤害', incompleteReleases:'部分释放次数无法核对。'
  },
  de:{
    title:'Fähigkeitseinsätze', rule:'Es zählen nur erfasste Einsätze. Treffer und Schaden umfassen bestätigten direkten Schaden, nicht Dauerschaden, Buffs oder die Kampfendwerte.',
    partialLog:'Der Bericht ist unvollständig. Nur vorhandene Aufzeichnungen werden angezeigt.', noRows:'Keine Fähigkeitseinsätze bestätigt.',
    unlabelled:n=>n+' Einsätze ohne Fähigkeitskennung sind nicht aufgeführt.',
    attack:'Angreifer', defense:'Verteidiger', hero:'Held', skill:'Fähigkeit', releases:'Einsätze', hits:'Schadenstreffer',
    damage:'Direktschaden', notes:'Aufgezeichnete Effekte', unknown:'Unbekannte Fähigkeit', id:'Fähigkeits-ID', missing:'Nicht erfasst',
    level:n=>'St. '+n, part:n=>'St. '+n+' (teils erfasst)', noLevel:'Stufe nicht erfasst', conflict:'Stufe unklar',
    action:'Stufe im Einsatz erfasst', carry:'Stufe in der Aufstellung erfasst',
    actionAndCarry:'Die erfasste Stufe entspricht der Aufstellung', partialAction:'Stufe nur für einige Einsätze erfasst',
    shield:'Schild erfasst', effect:'Buff oder anderer Effekt erfasst', summon:n=>n===1?'1 Beschwörung erfasst':n+' Beschwörungen erfasst',
    miss:'Fehlschlag erfasst', periodic:'Dauerschaden separat erfasst', noDamage:'Kein Direktschaden erfasst',
    zeroDamage:'Direktschaden als 0 erfasst', uncertain:'Einige Schadenseinträge sind nicht nachprüfbar',
    unknownDamage:'Direktschaden nicht nachprüfbar', incompleteReleases:'Einige Einsätze sind nicht sicher zählbar.'
  }
}

export function castPanel(report, language='en') {
  const c=skillUsageCopy[language]??skillUsageCopy.en
  const num=numberIn(language,{maximumFractionDigits:0})
  const dash='<span class="analysis-missing" title="'+esc(c.missing)+'" aria-label="'+esc(c.missing)+'">—</span>'
  const labels=[c.hero,c.skill,c.releases,c.hits,c.damage,c.notes]
  const metric=(label,content)=>'<td role="cell"><span class="analysis-skill-mobile-label" aria-hidden="true">'
    +esc(label)+'</span>'+content+'</td>'
  const sections=skillUsageForReport(report).map(s=>{
    const title=(s.side?c.defense:c.attack)+(s.name?' · '+s.name:'')
    const rows=s.heroes.flatMap(h=>h.skills.map(k=>{
      const rawName=plainSkill(k.skillId,language), known=rawName!=='#'+k.skillId
      const n=language==='zh'?rawName:rawName.replace(/^\[([^\]]+)\]\s*(?=\S)/,'[$1] ')
      const level=k.level.value===null?(k.level.source==='conflict'?c.conflict:c.noLevel):
        k.level.source==='partialAction'?c.part(num.format(k.level.value)):c.level(num.format(k.level.value))
      const levelHelp=c[k.level.source]??level
      const partial=Boolean(k.unverifiedReleases)||Boolean(report.droppedActions)
      const release=k.releases?(partial?'≥':'')+num.format(k.releases):dash
      const hit=k.damage===null||k.damageUncertain&&k.hits===0?dash:(k.damageUncertain&&k.hits>0?'≥':'')+num.format(k.hits)
      const damage=k.damage===null||k.damageUncertain&&k.damage===0?dash:(k.damageUncertain&&k.damage>0?'≥':'')+num.format(k.damage)
      const notes=[
        k.shield&&c.shield, k.effect&&!k.shield&&c.effect, k.summons&&c.summon(k.summons),
        k.miss&&c.miss, k.periodic&&c.periodic,
        k.damage===null?(k.damageUncertain?c.unknownDamage:c.noDamage):k.damage===0&&k.damageUncertain?c.unknownDamage:k.damageUncertain?c.uncertain:k.damage===0&&c.zeroDamage,
        k.unverifiedReleases&&c.incompleteReleases
      ].filter(Boolean).map(esc).join(' · ')
      return '<tr data-skill-usage-row="'+k.skillId+'" role="row"><th scope="row" role="rowheader">'+esc(h.name)+'</th>'
        +'<td role="cell" class="analysis-skill-identity">'+skillIcon(k.skillId)
        +'<span class="analysis-skill-name" title="'+esc(c.id+': '+k.skillId)+'">'+esc(known?n:c.unknown+' #'+k.skillId)+'</span>'
        +'<small class="analysis-skill-level" title="'+esc(levelHelp)+'" aria-label="'+esc(level+(levelHelp===level?'':'. '+levelHelp))+'">'+esc(level)+'</small></td>'
        +metric(c.releases,release)+metric(c.hits,hit)+metric(c.damage,damage)
        +'<td role="cell" class="analysis-skill-annotations">'+(notes||dash)+'</td></tr>'
    })).join('')
    const main=rows?'<table role="table" aria-label="'+esc(title)+'"><thead role="rowgroup"><tr role="row">'
      +labels.map(v=>'<th scope="col" role="columnheader">'+esc(v)+'</th>').join('')+'</tr></thead><tbody role="rowgroup">'+rows+
      '</tbody></table>':'<p>'+esc(c.noRows)+'</p>'
    return '<section aria-labelledby="analysisSkillSide'+s.side+'"><h5 id="analysisSkillSide'+s.side+'">'+esc(title)+'</h5>'+main
      +(s.unlabelled?'<p>'+esc(c.unlabelled(num.format(s.unlabelled)))+'</p>':'')+'</section>'
  }).join('')
  return '<section class="analysis-skill-usage" data-analysis-skill-usage translate="no" aria-labelledby="analysisSkillUsage">'
    +'<h4 class="ah" id="analysisSkillUsage">'+esc(c.title)+'</h4><p>'+esc(c.rule)+'</p>'
    +(report.droppedActions?'<p>'+esc(c.partialLog)+'</p>':'')+sections+'</section>'
}

// User-facing language is sentence-level so timing and actor order stay natural.
export const analysisCopy = language => ({
  en:{
    title:'Battle analysis', intro:'See the key moments and what each hero contributed.',
    choose:'Select a battle report', sideLabel:'View from', compare:'Compare with another report',
    attack:'Attacker', defense:'Defender', uploaded:'Uploaded reports', samples:'Built-in samples',
    remove:'Remove this report', loading:'Loading this report…', failed:'This report could not be opened.',
    retry:'Try again', empty:'Choose an uploaded report or import a battle report first.', upload:'Import a report',
    result:'Battle result', win:n=>n+' won', undecided:'Winner not confirmed', resultWin:'Win', resultLoss:'Loss', resultUnknown:'Not confirmed', activityOnly:'Recorded activity', modeWinner:'Winner not confirmed for this battle mode.', modeCompare:'Outcome and turning-point comparisons aren’t verified for one or both battle modes.', modeUnverified:'Turning points aren’t verified for this battle mode. Recorded values are still available.', duration:'Last verified action',
    moments:'Turning points', momentsNote:'These are changes supported by the report, not a verdict on why the battle was won.',
    otherEvents:'Other recorded key events', activityPivot:'Key change', possiblePivot:'Possible turning point', sustainedPivot:'Sustained change in recorded damage share',
    activityTitle:(hero,own)=>'No further action was recorded for '+hero+', '+(own?'your selected side’s':'the opposing side’s')+' top damage dealer',
    activitySummary:share=>'Damage share among the five heroes: '+share+'.',
    activityRelease:'Last confirmed skill release', activityReceived:'Last confirmed hit taken',
    activityRetaliation:' (counterattack)', activityDefeat:'Defeat', activityDefeatUnknown:'Not confirmed',
    activityCoverage:(seconds,n)=>'There were '+n+' verified actions in the preceding '+seconds+' seconds and none by this hero in the following '+seconds+' seconds. Other heroes on both sides kept acting.',
    activityLimit:'The verified damage on both sides does not establish a sustained shift. The hit does not establish that the hero was defeated.',
    activityLimitWithShift:'The hit does not establish that the hero was defeated or explain the change in damage.',
    activityGorilla:(release,hit)=>'Earlier, your selected side’s Gorilla last had a verified action at '+release+(hit?' and a verified incoming hit at '+hit:'')+'. The report does not establish when it went down.',
    shiftTitle:side=>'Recorded damage share shifted toward the '+side.toLowerCase(),
    shiftWindow:(seconds,before,after)=>seconds+' s before and after: '+before+' → '+after+'.',
    shiftScope:'Only verified direct hits between regular heroes are compared. This does not establish what caused the change.',
    shiftLimit:'Not every longer window supports a sustained shift.',
    noPoints:'There isn’t enough clear evidence to highlight a turning point in this report.',
    truncated:'The battle record is incomplete. Only the available hero totals are shown.',
    noActions:'This report does not include enough timed hits to explain how the fight unfolded.',
    unsupported:'Turning points are available for supported player-versus-player reports only.',
    area:n=>n===1?'One hero was hit':n+' opposing heroes were hit',
    areaAction:(caster,skill,targets)=>caster+' hit '+targets+' with '+skill+'.',
    areaContinued:(hero,time)=>hero+' was recorded acting again at '+time+'.',
    areaMainContinued:(hero,time)=>'The other side’s top damage dealer, '+hero+', was recorded acting again at '+time+'.',
    areaMainSilent:(hero)=>'No further release by the other side’s top damage dealer, '+hero+', was recorded. This does not establish a death.',
    areaProof:(n,release)=>'One release at '+release+'; '+n+' distinct heroes hit. Repeated hits are not counted as extra heroes.',
    pressure:hero=>'Pressure on '+hero,
    pressureAction:(hero,n,caster,skill)=>hero+' was hit by '+n+' separate attacks, including '+caster+'’s '+skill+'. No later release by '+hero+' was recorded.',
    pressureProof:(share,last,end)=>'This hero dealt '+share+' of the five heroes’ damage. Last recorded release: '+last+'. Other actions were recorded through '+end+'. This does not establish a death.',
    test:'One thing to check next', tryAgain:(hero,skill)=>'If you can repeat this matchup with the same lineups and positions, check whether '+hero+' gets another action after '+skill+'.',
    noTest:'No specific lineup change is supported by this report.',
    team:'Hero contributions', share:'Damage share', incoming:'Damage taken', hero:'Hero',
    scope:'Shares are out of each side’s five heroes. Gorilla and drone damage are listed separately.',
    knownSupport:'Confirmed ally protection', shield:(n,to)=>n+' shield grants → '+to,
    mitigation:(n,to)=>n+' damage-reduction grants → '+to,
    supportLimit:'Only identified grants are shown. They do not measure how much damage was prevented.',
    other:'Gorilla and drone', unit:'Unit', gorilla:'Gorilla', drone:'Drone', damage:'Damage dealt', missing:'Not recorded',
    raw:'Detailed data', lineups:'Lineups and builds', buffs:'Research and buffs', comparison:'Report comparison',
    timeline:'Battle timeline', timelineDesc:'Recorded direct hit entries on regular heroes, grouped into five-second intervals. This is not a list of all attacks.',
    time:'Time', noTimeline:'No qualifying timed hit entries.',
  },
  zh:{
    title:'战报分析', intro:'看这场的关键时刻，以及每位英雄做了什么。',
    choose:'选择战报', sideLabel:'查看视角', compare:'选择另一份战报对比',
    attack:'进攻方', defense:'防守方', uploaded:'已上传战报', samples:'内置样本',
    remove:'删除这份战报', loading:'正在读取战报…', failed:'这份战报无法打开。',
    retry:'重试', empty:'请选择已上传的战报，或先导入一份战报。', upload:'导入战报',
    result:'战斗结果', win:n=>n+' 获胜', undecided:'战报未确认胜负', resultWin:'胜', resultLoss:'负', resultUnknown:'未确认', activityOnly:'已记录的出手情况', modeWinner:'此模式的胜负尚未确认。', modeCompare:'其中一份或两份战报的模式尚不支持胜负和转折对比。', modeUnverified:'此模式的战局转折尚未验证，仍可查看战报记录的数值。', duration:'最后一条已核对的动作',
    moments:'战局转折', momentsNote:'这些变化有战报证据支持，不等于找到了输赢的原因。',
    otherEvents:'其他记录到的关键事件', activityPivot:'关键变化', possiblePivot:'可能的转折', sustainedPivot:'已核对的伤害占比持续变化',
    activityTitle:(hero,own)=>(own?'本方':'对方')+'主输出 '+hero+' 此后未再有出手记录',
    activitySummary:share=>'占五名英雄输出的 '+share+'。',
    activityRelease:'最后确认施放技能', activityReceived:'最后确认受到命中',
    activityRetaliation:'（反击）', activityDefeat:'是否阵亡', activityDefeatUnknown:'未确认',
    activityCoverage:(seconds,n)=>'此前 '+seconds+' 秒记录到这名英雄出手 '+n+' 次，此后 '+seconds+' 秒未再记录到出手；双方其他英雄仍在交战。',
    activityLimit:'双方已核对的直接伤害没有显示出持续倒向某一方。这个命中也不能证明该英雄因此倒下。',
    activityLimitWithShift:'这个命中不能证明该英雄因此倒下，也不能解释伤害变化的原因。',
    activityGorilla:(release,hit)=>'更早时，本方 Gorilla 最后一次核对到出手是 '+release+(hit?'，最后一次核对到被命中是 '+hit:'')+'。战报不证明它何时倒下。',
    shiftTitle:side=>'已核对的直接伤害份额更偏向'+side,
    shiftWindow:(seconds,before,after)=>'前后各 '+seconds+' 秒：'+before+' → '+after+'。',
    shiftScope:'这里只比较普通英雄之间能核对的直接命中，不能据此认定变化的原因。',
    shiftLimit:'不是所有更长的时间段都支持持续变化。',
    noPoints:'这份战报没有足够明确的证据提炼战局转折。',
    truncated:'战斗过程记录不完整，只显示可用的英雄统计。',
    noActions:'战报缺少有时间记录的命中，无法还原战斗是怎么打的。',
    unsupported:'战局转折仅适用于支持的玩家对战战报。',
    area:n=>n+' 名敌方英雄被命中',
    areaAction:(caster,skill,targets)=>caster+' 用「'+skill+'」命中了 '+targets+'。',
    areaContinued:(hero,time)=>'之后在 '+time+' 记录到 '+hero+' 再次出手。',
    areaMainContinued:(hero,time)=>'对方主输出 '+hero+' 仍在 '+time+' 再次出手。',
    areaMainSilent:hero=>'此后未记录到对方主输出 '+hero+' 再出手，不能据此认定该英雄已经倒下。',
    areaProof:(n,release)=>release+' 释放一次，共命中 '+n+' 名不同英雄；对同一英雄的多段伤害不会重复计人。',
    pressure:hero=>hero+' 遭到集火',
    pressureAction:(hero,n,caster,skill)=>hero+' 连续受到 '+n+' 次攻击，其中包括 '+caster+' 的「'+skill+'」。此后未记录到 '+hero+' 再出手。',
    pressureProof:(share,last,end)=>'这名英雄占本方五英雄输出的 '+share+'。最后一次记录到的出手：'+last+'；其他单位的动作记录到 '+end+'。不能据此认定该英雄已经倒下。',
    test:'下一场可以验证什么', tryAgain:(hero,skill)=>'如果能用相同阵容和站位再打一次同样的对局，观察 '+hero+' 在「'+skill+'」之后还能不能再出手。',
    noTest:'仅凭这份战报，不建议具体调整阵容或站位。',
    team:'英雄贡献', share:'输出占比', incoming:'承伤', hero:'英雄',
    scope:'输出占比以本方五名英雄为分母；Gorilla 和无人机另列。',
    knownSupport:'已确认的队友保护', shield:(n,to)=>n+' 次给盾 → '+to,
    mitigation:(n,to)=>n+' 次减伤增益 → '+to,
    supportLimit:'只列出能确认的施加记录，不等于减免了多少伤害。',
    other:'Gorilla 与无人机', unit:'单位', gorilla:'Gorilla', drone:'无人机', damage:'输出', missing:'未记录',
    raw:'详细数据', lineups:'阵容与装备', buffs:'科技与加成', comparison:'战报对比',
    timeline:'战斗时间线', timelineDesc:'每五秒列出对普通英雄的直接命中记录。这不是所有出手的清单。',
    time:'时间', noTimeline:'没有可核对时间的命中记录。',
  },
  de:{
    title:'Kampfanalyse', intro:'Sieh die entscheidenden Momente und den Beitrag jedes Helden.',
    choose:'Kampfbericht auswählen', sideLabel:'Sicht der Seite', compare:'Mit anderem Bericht vergleichen',
    attack:'Angreifer', defense:'Verteidiger', uploaded:'Hochgeladene Berichte', samples:'Enthaltene Beispiele',
    remove:'Diesen Bericht löschen', loading:'Bericht wird geladen …', failed:'Dieser Bericht lässt sich nicht öffnen.',
    retry:'Erneut versuchen', empty:'Wähle einen hochgeladenen Bericht oder importiere zuerst einen Kampfbericht.', upload:'Bericht importieren',
    result:'Kampfergebnis', win:n=>n+' hat gewonnen', undecided:'Kein Sieger bestätigt', resultWin:'Sieg', resultLoss:'Niederlage', resultUnknown:'Nicht bestätigt', activityOnly:'Erfasste Aktivität', modeWinner:'Für diesen Kampfmodus ist kein Sieger bestätigt.', modeCompare:'Für mindestens einen der Kampfmodi sind Ergebnis- und Wendepunktvergleiche nicht bestätigt.', modeUnverified:'Für diesen Kampfmodus sind keine Wendepunkte bestätigt. Erfasste Werte bleiben sichtbar.', duration:'Letzte bestätigte Aktion',
    moments:'Wendepunkte', momentsNote:'Der Bericht stützt diese Veränderungen, erklärt damit aber nicht Sieg oder Niederlage.',
    otherEvents:'Weitere erfasste Schlüsselmomente', activityPivot:'Wichtige Veränderung', possiblePivot:'Möglicher Wendepunkt', sustainedPivot:'Anhaltende Änderung des erfassten Schadensanteils',
    activityTitle:(hero,own)=>'Für '+hero+', '+(own?'den stärksten Schadensverursacher der gewählten Seite':'den stärksten gegnerischen Schadensverursacher')+', ist danach keine Aktion erfasst',
    activitySummary:share=>'Anteil am Schaden der fünf Helden: '+share+'.',
    activityRelease:'Letzter bestätigter Fähigkeitseinsatz', activityReceived:'Letzter bestätigter erlittener Treffer',
    activityRetaliation:' (Gegenangriff)', activityDefeat:'Ausgeschieden', activityDefeatUnknown:'Nicht bestätigt',
    activityCoverage:(seconds,n)=>'In den '+seconds+' Sekunden davor sind '+n+' Einsätze dieses Helden erfasst, in den '+seconds+' Sekunden danach keiner. Andere Helden beider Seiten blieben aktiv.',
    activityLimit:'Die bestätigten Treffer belegen keine anhaltende Verschiebung zwischen den Seiten. Der Treffer beweist nicht, dass dieser Held ausgeschieden ist.',
    activityLimitWithShift:'Der Treffer beweist weder, dass der Held ausgeschieden ist, noch erklärt er die Änderung des Schadens.',
    activityGorilla:(release,hit)=>'Zuvor ist für den Gorilla der gewählten Seite ein letzter Einsatz bei '+release+(hit?' und ein letzter erlittener Treffer bei '+hit:'')+' bestätigt. Wann er ausgeschieden ist, belegt der Bericht nicht.',
    shiftTitle:side=>'Der erfasste direkte Schadensanteil verschob sich zugunsten der Seite „'+side+'“',
    shiftWindow:(seconds,before,after)=>'Jeweils '+seconds+' Sekunden davor und danach: '+before+' → '+after+'.',
    shiftScope:'Verglichen werden nur bestätigte direkte Treffer zwischen regulären Helden. Was die Änderung verursacht hat, geht daraus nicht hervor.',
    shiftLimit:'Nicht alle längeren Zeitfenster stützen eine anhaltende Verschiebung.',
    noPoints:'Dieser Bericht enthält nicht genug klare Indizien für einen Wendepunkt.',
    truncated:'Der Kampfverlauf ist unvollständig. Nur vorhandene Heldenwerte werden angezeigt.',
    noActions:'Es gibt nicht genug Treffer mit Zeitangabe, um den Kampfverlauf einzuordnen.',
    unsupported:'Wendepunkte gibt es nur für unterstützte PvP-Kampfberichte.',
    area:n=>n+' gegnerische Helden getroffen',
    areaAction:(caster,skill,targets)=>caster+' hat '+targets+' mit „'+skill+'“ getroffen.',
    areaContinued:(hero,time)=>'Für '+hero+' ist bei '+time+' ein weiterer Einsatz erfasst.',
    areaMainContinued:(hero,time)=>'Der gegnerische Held mit dem höchsten Schaden, '+hero+', setzte bei '+time+' erneut eine Fähigkeit ein.',
    areaMainSilent:hero=>'Für den gegnerischen Helden mit dem höchsten Schaden, '+hero+', ist kein weiterer Einsatz verzeichnet. Das belegt nicht, dass er ausgeschieden ist.',
    areaProof:(n,release)=>'Ein Einsatz bei '+release+'; '+n+' unterschiedliche Helden getroffen. Mehrfachtreffer auf dasselbe Ziel zählen nicht als weitere Helden.',
    pressure:hero=>'Druck auf '+hero,
    pressureAction:(hero,n,caster,skill)=>hero+' wurde von '+n+' getrennten Angriffen getroffen, darunter „'+skill+'“ von '+caster+'. Danach ist kein weiterer Einsatz von '+hero+' verzeichnet.',
    pressureProof:(share,last,end)=>'Der Held verursachte '+share+' des Schadens der fünf Helden. Letzter erfasster Einsatz: '+last+'. Andere Aktionen sind bis '+end+' erfasst. Das belegt keine Niederlage dieses Helden.',
    test:'Was du als Nächstes prüfen kannst', tryAgain:(hero,skill)=>'Wenn du dieselbe Begegnung mit gleicher Aufstellung und denselben Positionen wiederholen kannst, prüfe, ob '+hero+' nach „'+skill+'“ noch einmal zum Zug kommt.',
    noTest:'Dieser Bericht stützt keine konkrete Änderung der Aufstellung.',
    team:'Beiträge der Helden', share:'Schadensanteil', incoming:'Erlittener Schaden', hero:'Held',
    scope:'Die Anteile beziehen sich auf die fünf Helden pro Seite. Gorilla und Drohne stehen getrennt.',
    knownSupport:'Bestätigter Schutz für Verbündete', shield:(n,to)=>n+' Schildvergaben → '+to,
    mitigation:(n,to)=>n+' Schadensminderungen → '+to,
    supportLimit:'Nur bestätigte Vergaben sind sichtbar. Sie zeigen nicht, wie viel Schaden verhindert wurde.',
    other:'Gorilla und Drohne', unit:'Einheit', gorilla:'Gorilla', drone:'Drohne', damage:'Verursachter Schaden', missing:'Nicht erfasst',
    raw:'Detaildaten', lineups:'Aufstellungen und Ausrüstung', buffs:'Forschung und Buffs', comparison:'Berichtsvergleich',
    timeline:'Kampfzeitleiste', timelineDesc:'Erfasste direkte Treffer auf reguläre Helden je Fünf-Sekunden-Intervall. Dies ist keine Liste aller Angriffe.',
    time:'Zeit', noTimeline:'Keine nachprüfbaren Treffer mit Zeitangabe.',
  }
}[language] ?? analysisCopy('en'))

const analysisLocales={en:'en',de:'de',zh:'zh-CN'}
const numberIn=(language,options)=>new Intl.NumberFormat(analysisLocales[language] ?? 'en',options)
const timeCode=ms=>{
  const whole=Math.floor(ms/1000)
  return Math.floor(whole/60)+':'+String(whole%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')
}
const timeStamp=ms=>'<time datetime="PT'+String(ms/1000)+'S">'+timeCode(ms)+'</time>'
const timeSpan=(start,end)=>timeStamp(start)+(end===start?'':'–'+timeStamp(end))
const roundToWholeSeconds=ms=>timeCode(Math.floor(ms/1000)*1000).slice(0,-4)
const sideLabel=(c,side)=>side===1 ? c.defense : c.attack
const plainSkill=(id,language)=>skillName(id,language).replace(/<\/?color(?:=#[0-9a-f]{6})?>/gi,'')
const unavailable=c=>'<span class="analysis-missing" aria-label="'+esc(c.missing)+'" title="'+esc(c.missing)+'">—</span>'
const heroName=(a,index,c)=>a.teams.flatMap(t=>t.heroes).find(h=>h.index===index)?.name ?? c.missing
const namedTeam=(t,c)=>sideLabel(c,t.side)+(t.name?' · '+t.name:'')
const headings=(id, text)=>'<h2 id="'+id+'">'+esc(text)+'</h2>'

function activityFacts(x,c){
  if (x.kind!=='hero-activity'||![x.releaseMs,x.timeMs].every(ms=>Number.isSafeInteger(ms)&&ms>=0)
      || x.releaseMs>x.timeMs) return ''
  // The turning adapter confirms release and contact, not a defeat marker.
  // Terminal HP, including 0, cannot put a defeat on this timeline.
  const row=(field,label,value)=>'<div data-analysis-fact="'+field+'"><dt>'+esc(label)+'</dt><dd>'+value+'</dd></div>'
  return '<dl class="analysis-activity-facts">'+row('release',c.activityRelease,timeStamp(x.releaseMs))
    +row('received',c.activityReceived,timeStamp(x.timeMs)+(x.contactProvenance==='retaliation'?esc(c.activityRetaliation):''))
    +row('defeat',c.activityDefeat,esc(c.activityDefeatUnknown))+'</dl>'
}

function overviewHtml(report,preferredSide,language,verdict){
  const view=reportOverview(report,preferredSide,{allowDirectional:verdict.winner!==null}), c=analysisCopy(language)
  const amount=numberIn(language,{maximumFractionDigits:0}), ratio=numberIn(language,{style:'percent',minimumFractionDigits:1,maximumFractionDigits:1})
  const list=new Intl.ListFormat(analysisLocales[language] ?? 'en',{style:'short',type:'conjunction'})
  const name=index=>heroName(view,index,c)
  const ordinary=verdict.reason!=='mode', winner=verdict.winner, confirmed=winner!==null
  const winnerText=!ordinary?c.modeWinner:!confirmed?c.undecided:c.win(namedTeam(view.teams[winner],c))
  const last=view.lastOrderedAt===null?null:timeStamp(view.lastOrderedAt)
  const result='<div class="analysis-verdict" data-analysis-verdict="'+(ordinary?'verified-mode':'unverified-mode')+'"><p>'+esc(c.result)+': <strong>'+esc(winnerText)+'</strong></p>'
    + (last?'<p>'+esc(c.duration)+': <b>'+last+'</b></p>':'')+'</div>'
  const pivots=view.pivots.filter(x=>confirmed||x.kind==='hero-activity').map((x,i)=>{
    const label=!confirmed?c.activityOnly:x.kind==='hero-activity'?c.activityPivot:x.status==='sustained-observed-shift'?c.sustainedPivot:c.possiblePivot
    const activity=x.kind==='hero-activity'
    const title=activity?c.activityTitle(name(x.hero),x.side===view.side):c.shiftTitle(sideLabel(c,x.favorsSide))
    const line=activity?c.activitySummary(ratio.format(x.share)):
      x.windows.map(w=>c.shiftWindow(w.span/1000,ratio.format(w.before),ratio.format(w.after))).join(' ')
    const proof=activity?c.activityCoverage(x.windows.at(-1).span/1000,x.windows.at(-1).before):
      c.shiftScope+(x.limits.length?' '+c.shiftLimit:'')
    const caveat=activity?(confirmed&&x.teamShiftSupported?c.activityLimitWithShift:c.activityLimit):''
    const earlier=activity&&x.related?c.activityGorilla(timeCode(x.related.releaseMs),
      x.related.receivedMs===null?'':timeCode(x.related.receivedMs)):''
    const marker=confirmed?'data-analysis-turning-point':'data-analysis-observed-activity'
    return '<li '+marker+' class="analysis-moment"><div class="analysis-time">'+timeStamp(x.timeMs)+'</div><div>'
      +'<small class="analysis-explainer">'+esc(label)+'</small><h3>'+esc(title)+'</h3><p>'+esc(line)+'</p>'
      +activityFacts(x,c)+(caveat?'<p>'+esc(caveat)+'</p>':'')+'<details class="analysis-proof" data-analysis-keep="pivot-proof-'+i
      +'"><summary id="analysisPivotProof'+i+'">'+esc(c.raw)+'</summary><p>'+esc(proof)+'</p>'
      +(earlier?'<p>'+esc(earlier)+'</p>':'')+'</details></div></li>'
  }).join('')
  const observations=view.points.map((x,i)=>{
    const targets=x.targets?.map(name), skill=plainSkill(x.skillId,language)
    const title=x.kind==='pressure'?c.pressure(name(x.hero)):c.area(x.targets.length)
    const line=x.kind==='pressure'?c.pressureAction(name(x.hero),x.count,name(x.caster),skill):c.areaAction(name(x.caster),skill,list.format(targets))
    const proof=x.kind==='pressure'?c.pressureProof(ratio.format(x.share),timeCode(x.prior),timeCode(x.observedUntil)):
      c.areaProof(x.targets.length,timeCode(x.release))
    const follow=x.after?c[x.after.kind](name(x.after.hero),x.after.time==null?'':timeCode(x.after.time)):''
    return '<li data-analysis-key-event class="analysis-moment"><div class="analysis-time">'+timeSpan(x.start,x.end)+'</div><div>'
      +'<h3>'+esc(title)+'</h3><p>'+esc(line)+(follow?' '+esc(follow):'')+'</p>'
      +'<details class="analysis-proof" data-analysis-keep="proof-'+i+'"><summary id="analysisProof'+i+'">'+esc(c.raw)
      +'</summary><p>'+esc(proof)+'</p></details></div></li>'
  }).join('')
  const t=view.suggestion
  const suggestion=t?'<p data-analysis-suggestion>'+esc(c.tryAgain(name(t.hero),plainSkill(t.skillId,language)))+'</p>':'<p>'+esc(c.noTest)+'</p>'
  const format=n=>n===null?unavailable(c):esc(amount.format(n))
  const supportText=(h)=>h.support.map(s=>s.kind==='shield'?c.shield(s.count,list.format(s.targets.map(name))):c.mitigation(s.count,list.format(s.targets.map(name)))).join(' · ')
  const who=(r)=>'<span class="analysis-hero-name">'+(r.name?esc(r.name):unavailable(c))+'</span>'
  const team=(t)=>'<section data-analysis-team class="analysis-team" aria-labelledby="analysisTeam'+t.side+'">'
    +'<h3 id="analysisTeam'+t.side+'">'+esc(namedTeam(t,c))+'</h3>'
    +'<table><thead><tr><th scope="col">'+esc(c.hero)+'</th><th scope="col">'+esc(c.share)+'</th><th scope="col">'+esc(c.incoming)+'</th></tr></thead>'
    +'<tbody>'+t.heroes.map(h=>'<tr data-analysis-hero><th scope="row">'+who(h)
      +(h.support.length?'<p class="analysis-grants">'+esc(c.knownSupport)+': '+esc(supportText(h))+'</p>':'')+'</th>'
      +'<td>'+(h.share===null?unavailable(c):esc(ratio.format(h.share))+'<span class="analysis-share-track" aria-hidden="true"><i style="width:'+Math.min(100,h.share*100)+'%"></i></span>')+'</td>'
      +'<td>'+format(h.incoming)+'</td></tr>').join('')+'</tbody></table>'
    +'<div data-analysis-support class="analysis-support"><h4>'+esc(c.other)+'</h4><table>'
    +'<thead><tr><th scope="col">'+esc(c.unit)+'</th><th scope="col">'+esc(c.damage)+'</th><th scope="col">'+esc(c.incoming)+'</th></tr></thead><tbody>'
    +t.others.map(r=>'<tr><th scope="row">'+esc(c[r.kind])+'</th><td>'+format(r.damage)+'</td><td>'+format(r.incoming)+'</td></tr>').join('')
    +'</tbody></table></div></section>'
  const supportNote=view.teams.some(t=>t.heroes.some(h=>h.support.length))?'<p>'+esc(c.supportLimit)+'</p>':''
  const html='<div class="analysis-overview" data-analysis-overview translate="no">'+result
    +'<section class="analysis-moments" aria-labelledby="analysisMoments">'+headings('analysisMoments',c.moments)+'<p class="analysis-explainer">'
    +esc(view.limited?c[view.limited]:!confirmed?c.undecided:pivots?c.momentsNote:c.noPoints)+'</p>'+(pivots?'<ol>'+pivots+'</ol>':'')+'</section>'
    +(observations?'<section class="analysis-moments" aria-labelledby="analysisKeyEvents">'+headings('analysisKeyEvents',c.otherEvents)
      +'<ol>'+observations+'</ol></section>':'')
    +(confirmed?'<section class="analysis-next" aria-labelledby="analysisNext">'+headings('analysisNext',c.test)+suggestion+'</section>':'')
    +'<section class="analysis-contributions" aria-labelledby="analysisContributions">'+headings('analysisContributions',c.team)
    +'<p>'+esc(c.scope)+'</p><div class="analysis-teams">'+view.teams.map(team).join('')+'</div>'+supportNote+'</section></div>'
  return {html, timeline:view.timeline}
}

function detailedTimeline(timeline, c, language, ordinary = true) {
  const num=numberIn(language,{maximumFractionDigits:0})
  return '<section class="analysis-timeline" data-analysis-timeline translate="no" aria-labelledby="analysisTimeline">'
    +'<h3 id="analysisTimeline">'+esc(c.timeline)+'</h3><p>'+esc(!ordinary?c.modeUnverified:timeline.length?c.timelineDesc:c.noTimeline)+'</p>'
    +(timeline.length?'<table><thead><tr><th scope="col">'+esc(c.time)+'</th><th scope="col">'+esc(c.attack)+'</th><th scope="col">'+esc(c.defense)
      +'</th></tr></thead><tbody>'+timeline.map(x=>'<tr><th scope="row">'+roundToWholeSeconds(x.start)+'–'+roundToWholeSeconds(x.start+5000)
        +'</th>'+x.hits.map(n=>'<td>'+num.format(n)+'</td>').join('')+'</tr>').join('')+'</tbody></table>':'')+'</section>'
}

// The current report remains the source for both the player view and raw disclosure.
export function analysisPage(report, side = 0, language = 'en') {
  const a = analyze(report), c=analysisCopy(language), verdict=reportDisplayVerdict(report)
  const view=overviewHtml(report,side,language,verdict)
  return view.html + '<details class="analysis-raw" data-analysis-raw data-analysis-keep="raw"><summary id="analysisRaw" translate="no">'+esc(c.raw)+'</summary>'
    + detailedTimeline(view.timeline,c,language,isOrdinaryReportAnalysis(report))
    + (isOrdinaryReportAnalysis(report) ? analysisTop(a,side,language,verdict,false) : '') + statsPanel(a,report,language)
    + '<div class=gs-sums>' + sideSum(a,0) + sideSum(a,1) + '</div>'
    + mirrorBlock(a,side) + sideCompare(a) + castPanel(report,language) + '</details>'
}

const comparisonResult = (r, verdict, name) => {
  const matching=r.sides.map((s,i)=>s.name===name?i:null).filter(i=>i!==null)
  return verdict.winner===null||matching.length!==1?'Unknown':matching[0]===verdict.winner?'Win':'Loss'
}

const pairBlock = (p, outcomes, c) => {
  const rows = p.rows.map(r => {
    const big = RATES.includes(r.key) ? Math.abs(r.diff) >= 0.05 : Math.abs(r.diff) >= Math.max(1, Math.abs(r.a) * 0.1)
    return '<div>' + r.label + '</div><div>' + metric(r.key, r.a) + '</div><div>' + metric(r.key, r.b) + '</div><div' + (big ? ' style="font-weight:600"' : '') + '>' + delta(r.key, r.diff) + '</div>'
  }).join('')
  const heroes = p.heroes
    .filter(h => Math.abs((h.b.share ?? 0) - (h.a.share ?? 0)) >= 0.05 || h.a.control !== h.b.control)
    .map(h => '<li>' + esc(h.name) + ' 输出占比 ' + pct(h.a.share) + ' → ' + pct(h.b.share) + ' · 暴击率 ' + pct(h.a.critRate) + ' → ' + pct(h.b.critRate) + ' · 被控 ' + h.a.control + ' → ' + h.b.control + '</li>')
  return '<h4 class=ah><span translate=no>' + esc(p.name) + '</span> · A: ' + '<span data-comparison-result-a="'+outcomes[0].toLowerCase()+'" translate="no">'+esc(c['result'+outcomes[0]])+'</span> → B: <span data-comparison-result-b="'+outcomes[1].toLowerCase()+'" translate="no">'+esc(c['result'+outcomes[1]])+'</span>' + '</h4>'
    + '<div class="atable c4"><div class=h>指标</div><div class=h>A</div><div class=h>B</div><div class=h>变化</div>' + rows + '</div>'
    + (heroes.length ? '<ul class=notes>' + heroes.join('') + '</ul>' : '')
}

export function comparePanel(ra, rb, language = 'en') {
  if (![ra,rb].every(isOrdinaryReportAnalysis)) {
    return '<p data-analysis-compare-unverified translate="no">'+esc(analysisCopy(language).modeCompare)+'</p>'
  }
  const c = compareReports(ra, rb)
  const head = '<div class=pair><b>战报对比</b><small>A · <span translate=no>' + esc(ra.id.slice(-6)) + '</span> · ' + ra.duration.toFixed(1) + ' 秒 / B · <span translate=no>' + esc(rb.id.slice(-6)) + '</span> · ' + rb.duration.toFixed(1) + ' 秒</small></div>'
  if (!c.pairs.length) return head + '<small>两份战报里没有同名玩家，无法按玩家对比。</small>'
  const va=reportDisplayVerdict(ra), vb=reportDisplayVerdict(rb), copy=analysisCopy(language)
  return head + c.pairs.map(p=>pairBlock(p,[comparisonResult(ra,va,p.name),comparisonResult(rb,vb,p.name)],copy)).join('') + '<small>变化 = B 减 A；只列出两份战报里同名的玩家与英雄。</small>'
}
