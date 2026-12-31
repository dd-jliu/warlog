// The Simulator page's Gorilla cast switch: the only place the app turns `opts.gorillaCast` on.
// Off by default and never persisted, so a page load simulates exactly what it simulated before,
// and the engine options the switch stands for are then nothing at all rather than a flag set to
// false. On, the measured table goes through the projection first: only a registration
// (`reason === null`) reaches the engine, and a refusal leaves the engine options untouched and
// explains itself on the page. The switch also carries the counter opt-in (Step 3): one
// control means the Gorilla fights, so the two options travel together. The engine still reads
// each strictly, and a caller that passes one without the other gets nothing new.
import { GORILLA_RIOT_CAST_RATIOS, REASON, projectGorillaRiotCastRatios } from './sim41-gorilla-riot-cast.js'

const localeOf = language => (Object.hasOwn(copy, language) ? language : 'en')
// What the page says when the projection refuses. A refusal reason is an internal key: a
// build-level validation slug, sometimes with a dictionary row id appended. None of that belongs on
// a shipping page in any language, so it is mapped to readable copy here and the key itself stays
// in `resolveGorillaCast`'s return value and in the log line the page writes beside it.
const REFUSAL = {
  drift: {
    zh: '技能数据与实测记录不一致，本次模拟未启用猩猩施法。',
    en: 'The skill data no longer matches the measured table, so Gorilla casting is off for this run.',
    de: 'Die Skill-Daten weichen von der Messreihe ab, daher ist der Gorilla-Einsatz für diese Simulation aus.',
  },
  unregistered: {
    zh: '该技能行不在已校验范围内，本次模拟未启用猩猩施法。',
    en: 'This skill row is outside the validated set, so Gorilla casting is off for this run.',
    de: 'Diese Skill-Zeile ist ungeprüft, daher ist der Gorilla-Einsatz für diese Simulation aus.',
  },
  invalid: {
    zh: '施法倍率不是可用数值，本次模拟未启用猩猩施法。',
    en: 'The cast ratio is not a usable number, so Gorilla casting is off for this run.',
    de: 'Der Einsatzfaktor ist kein verwendbarer Wert, daher ist der Gorilla-Einsatz für diese Simulation aus.',
  },
  unvalidated: {
    zh: '配置未通过校验，本次模拟未启用猩猩施法。',
    en: 'The configuration was never validated, so Gorilla casting is off for this run.',
    de: 'Die Konfiguration ist ungeprüft, daher ist der Gorilla-Einsatz für diese Simulation aus.',
  },
  unknown: {
    zh: '本次模拟未启用猩猩施法。',
    en: 'Gorilla casting is off for this run.',
    de: 'Der Gorilla-Einsatz ist für diese Simulation aus.',
  },
}
// Which line a slug maps to. Every slug the projection can name is listed, so one that was never
// seen falls to `unknown` rather than to the raw key.
const REFUSAL_KIND = {
  [REASON.missing]: 'drift', [REASON.casts]: 'drift', [REASON.castsWithDamage]: 'drift',
  [REASON.intervalMs]: 'drift', [REASON.firstCastMs]: 'drift', [REASON.cadence]: 'drift',
  [REASON.enemySlots]: 'drift', [REASON.attackEffect]: 'drift',
  [REASON.unregistered]: 'unregistered',
  [REASON.ratioMissing]: 'invalid', [REASON.ratioInvalid]: 'invalid',
  [REASON.unvalidated]: 'unvalidated',
}

const refusalText = (language, reason) => {
  const kind = REFUSAL_KIND[String(reason).split(':')[0]] || 'unknown'
  return REFUSAL[kind][localeOf(language)]
}

const copy = {
  zh: { label: 'Gorilla 施法（实验）', refused: reason => refusalText('zh', reason) },
  en: { label: 'Gorilla casting (experimental)', refused: reason => refusalText('en', reason) },
  de: { label: 'Gorilla-Fähigkeitseinsatz (experimentell)', refused: reason => refusalText('de', reason) },
}
Object.values(copy).forEach(Object.freeze)
Object.freeze(copy)
export const simulatorGorillaCastCopy = language => copy[localeOf(language)]

// The engine options the switch stands for, and the named reason a projection refused for.
// `project` and `ratios` are parameters so a test can hand in a projection that refuses; the page
// calls this with the measured table and the real projection.
export function resolveGorillaCast(enabled, project = projectGorillaRiotCastRatios, ratios = GORILLA_RIOT_CAST_RATIOS) {
  if (enabled !== true) return { opts: {}, reason: null }
  const projected = project(ratios)
  if (!projected || projected.reason !== null || !projected.ratios) {
    return { opts: {}, reason: String(projected?.reason ?? REASON.unvalidated) }
  }
  return { opts: { gorillaCast: true, gorillaCounter: true, gorillaRatios: projected.ratios }, reason: null }
}

// The control itself, mounted beside the engine picker. Its copy is set from
// `simulatorGorillaCastCopy` on every draw, so a language change relabels it.
export const simulatorGorillaCastHtml = () => '<div class="sim-engine sim-gorilla-cast" translate=no>'
  + '<label id=simGorillaCastLabel for=simGorillaCast></label>'
  + '<input type=checkbox id=simGorillaCast>'
  + '<small id=simGorillaCastReason hidden></small></div>'
