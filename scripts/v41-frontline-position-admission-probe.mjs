// Bounded offline check: against one fixed already opened original, do a
// pure slot-2/slot-3 exchange and a pure gear edit change which V4.1 opened
// admission scopes are admitted? Every other field is unchanged in each
// arm. Synthetic authored fixture only: no report file, no player identity,
// no engine execution, no Fit or runtime change.
import { lineUp4 } from '../src/sim4.js'
import {
  openedClockCandidates, openedKimberlyTriggerScopes, openedMurphyBarrierScopes
} from '../src/sim41-opened-report.js'
import { openedLuciusAirOnlyScopes } from '../src/sim41-lucius-aircraft-scope.js'
import { marshallRapidStartSides } from '../src/v41-marshall-rapid-start.js'

const REPORT_ID = 'synthetic-frontline-position-probe'
// Slot order mirrors the diagnostic rosters by hero id only. No saved values.
const TANK = [50006, 50009, 50007, 50021, 50008]
const AIR = [50021, 50019, 50018, 50017, 50027]

function row(id, side, i) {
  const unitIndex = side * 5 + i + 1
  const skills = id === 50006 ? [{ skillId: 500655, skillLv: 40, slot: 2 }]
    : id === 50021 ? [{ skillId: 502165, skillLv: 40, slot: 2 }]
    : id === 50009 ? [{ skillId: 500945, skillLv: 40, slot: 2 }, { skillId: 500960, skillLv: 1, slot: 3 }]
    : []
  return {
    id, unitIndex, star: 26, hp: 100000 + i,
    weapon: id === 50006 || id === 50021 || id === 50009 ? 30 : 0,
    skills,
    effects: [{ effectId: 50015, value: 1000 + i }],
    gear: [{ equipId: 20101, equipLv: 17, promote: 0 }]
  }
}

// The opened original is authored ONCE, in the pre-edit arrangement.
function original() {
  const opening = [TANK, AIR].map((ids, side) => ids.map((id, i) => row(id, side, i)))
  const report = {
    id: REPORT_ID, type: 8, version: 8,
    sides: opening.map(heroes => ({ npc: false, monster: 0, heroes })),
    units: opening.flat().map(h => ({
      index: h.unitIndex, heroId: h.id, unitType: 1, summonId: 0,
      rankLv: h.star, hp: h.hp, weapon: h.weapon,
      skills: structuredClone(h.skills), effects: structuredClone(h.effects)
    }))
  }
  return { report, opening }
}

// mode: 'as-authored' | 'slot-exchange' | 'gear-edit'.
// The exchange moves whole row objects, exactly as the UI swap does
// (src/ui.js:728). The gear edit changes one item level on a side-0 hero
// that carries none of the gated skills, and touches nothing else.
function editedSides(opening, mode) {
  return opening.map((heroes, side) => {
    const rows = structuredClone(heroes)
    if (side === 0 && mode === 'slot-exchange') [rows[1], rows[2]] = [rows[2], rows[1]]
    if (side === 0 && mode === 'gear-edit') rows[2].gear[0].equipLv = 18
    return { reportId: REPORT_ID, side, heroes: rows }
  })
}

const gates = {
  openedClockCandidates: (s, r) => openedClockCandidates(s, r),
  openedMurphyBarrierScopes: (s, r) => openedMurphyBarrierScopes(s, r),
  openedLuciusAirOnlyScopes: (s, r) => openedLuciusAirOnlyScopes(s, r),
  openedKimberlyTriggerScopes: (s, r) => openedKimberlyTriggerScopes(s, r),
  marshallRapidStartSides: (s, r) => marshallRapidStartSides(s, r, s.map(lineUp4))
}

export function run() {
  const { report, opening } = original()
  const opened = [report, report]
  const out = {}
  for (const mode of ['as-authored', 'slot-exchange', 'gear-edit']) {
    const sides = editedSides(opening, mode)
    out[mode] = { noContext: {}, withOpenedOriginal: {} }
    for (const [name, fn] of Object.entries(gates)) {
      out[mode].noContext[name] = fn(sides, undefined)
      out[mode].withOpenedOriginal[name] = fn(sides, opened)
    }
  }
  return out
}

if (process.argv[1] && process.argv[1].endsWith('v41-frontline-position-admission-probe.mjs')) {
  const result = run()
  for (const [label, arms] of Object.entries(result)) {
    console.log('=== ' + label)
    for (const [arm, gatesOut] of Object.entries(arms)) {
      console.log('  [' + arm + ']')
      for (const [name, value] of Object.entries(gatesOut)) {
        const shown = Array.isArray(value) && value.every(v => typeof v === 'boolean')
          ? JSON.stringify(value)
          : value.length + ' row(s)' + (value.length ? ' ' + JSON.stringify(value.map(r => ({ side: r.side, slot: r.slot, hero: r.hero ?? r.heroId ?? r.skillId }))) : '')
        console.log('    ' + name.padEnd(28) + ' ' + shown)
      }
    }
  }
}