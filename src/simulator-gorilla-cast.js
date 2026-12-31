// The Simulator page's Gorilla cast switch: the only place the app turns `opts.gorillaCast` on.
// Off by default and never persisted, so a page load simulates exactly what it simulated before,
// and the engine options the switch stands for are then nothing at all rather than a flag set to
// false. On, the measured table goes through the projection first: only a registration
// (`reason === null`) reaches the engine, and a refusal leaves the engine options untouched and
// names its reason on the page instead. The switch also carries the counter opt-in (Step 3): one
// control means the Gorilla fights, so the two options travel together. The engine still reads
// each strictly, and a caller that passes one without the other gets nothing new.
import { GORILLA_RIOT_CAST_RATIOS, REASON, projectGorillaRiotCastRatios } from './sim41-gorilla-riot-cast.js'

const copy = {
  zh: { label: 'Gorilla 施法（实验）', refused: reason => '未启用：' + reason },
  en: { label: 'Gorilla casting (experimental)', refused: reason => 'Not enabled: ' + reason },
  de: { label: 'Gorilla-Fähigkeitseinsatz (experimentell)', refused: reason => 'Nicht aktiviert: ' + reason },
}
Object.values(copy).forEach(Object.freeze)
Object.freeze(copy)
const localeOf = language => (Object.hasOwn(copy, language) ? language : 'en')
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
