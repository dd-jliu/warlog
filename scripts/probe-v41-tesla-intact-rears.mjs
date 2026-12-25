// Detached synthetic research only. Never imported by the application.
import { readFile } from 'node:fs/promises'
import { heroArmy } from '../src/lookup.js'
import { heroSkills } from '../src/dict/heroskills.js'
import { weaponSkillCaps } from '../src/dict/weaponcaps.js'

const TESLA = 50016, GRID = 501655, EFFECT = 5016550, WEAPON = 5016
const REAR = [2, 3, 4] // Native zero-based addresses of original slots 3, 4, 5.
const policies = new Set(['off', 'observe', 'low-slot-fill', 'high-slot-fill'])
const catalog = new Map((heroSkills[TESLA]?.skills ?? []).map(row => [row.id, row]))
const otherTacticGroups = new Set([501610, 501650])
const own = (row, key) => row && Object.getOwnPropertyDescriptor(row, key)?.value
const positive = n => Number.isSafeInteger(n) && n > 0
const exactSet = (x, y) => x.length === y.length &&
  new Set(x).size === x.length && x.every(k => y.includes(k))

function exactOwner(raw, unit, sk) {
  const skill = catalog.get(GRID)
  if (heroSkills[TESLA]?.weapon !== WEAPON || skill?.g !== 501650 || skill.s !== 5 ||
      skill.at !== 1 || skill.dt !== 2 || skill.bf !== '501640' ||
      sk?.id !== GRID || unit?.id !== TESLA || sk.enemyCount !== 3 || sk.rule !== null ||
      !Number.isFinite(sk.ratio) || !(sk.ratio > 0) || sk.at !== 9090 || sk.every !== 9090 ||
      !Array.isArray(sk.buffs) || sk.buffs.length || sk.shield !== null) return false
  const w = own(raw, 'weapon'), carries = own(raw, 'skills')
  if (!Number.isSafeInteger(w) || w < 10 || w > 30 ||
      own(raw, 'star') !== 5 || own(raw, 'weaponIdentity') !== WEAPON ||
      !Array.isArray(carries) || carries.length > 64 ||
      carries.some(row => !catalog.has(own(row, 'skillId')))) return false
  const tactics = carries.filter(row => otherTacticGroups.has(catalog.get(own(row, 'skillId'))?.g))
  const carry = tactics[0], lv = own(carry, 'skillLv'), slot = own(carry, 'slot')
  return tactics.length === 1 && own(carry, 'skillId') === GRID &&
    own(carry, 'pvpEffectId') === EFFECT && positive(lv) && lv <= weaponSkillCaps[w] &&
    Number.isSafeInteger(slot) && slot >= 0 &&
    carries.filter(row => own(row, 'slot') === slot).length === 1 &&
    unit.skills.filter(row => otherTacticGroups.has(catalog.get(row.id)?.g)).length === 1
}

// The authored fixture supplies typed original instances. A saved-player
// position or a present-time hero ID by itself is not a lifetime witness.
function exactRosters(raw, units, heroCount, hp) {
  const allInstances = new Set()
  for (const [j, side] of raw.entries()) {
    const regular = own(side, 'heroes')
    const summons = own(side, 'summons')
    if (!Array.isArray(summons)) return 'summon-state-unverified'
    if (summons.length) return 'summon-present'
    if (!Array.isArray(regular) || regular.length !== 5 || heroCount[j] !== 5)
      return 'original-lineup-incomplete'
    const identities = new Set()
    for (let k = 0; k < regular.length; k++) {
      const row = own(regular, k), native = units[j][k]
      const id = own(row, 'id'), type = own(row, 'unitType')
      const instance = own(row, 'originalInstance')
      if (type === 3 || own(row, 'summonId') !== undefined) return 'summon-present'
      if (type !== 1 || own(row, 'originalSlot') !== k + 1 || !positive(instance) ||
          !positive(id) || !heroArmy(id) || native?.id !== id || native.slot !== k + 1 ||
          !Number.isFinite(own(row, 'hp')) || native.hp !== own(row, 'hp') ||
          !Number.isFinite(hp[j][k])) return 'original-identity-unverified'
      if (allInstances.has(instance) || identities.has(id)) return 'duplicate-original'
      identities.add(id); allInstances.add(instance)
    }
    const supports = [[own(side, 'gorilla'), 4, 6, true], [own(side, 'droneUnit'), 2, 7, false]]
    let next = 5
    for (const [row, type, slot, target] of supports) {
      if (row === undefined) continue
      const instance = own(row, 'originalInstance')
      if (own(row, 'unitType') !== type || own(row, 'originalSlot') !== slot ||
          !positive(instance) || !positive(own(row, 'id'))) return 'support-identity-unverified'
      if (own(row, 'summonId') !== undefined) return 'summon-present'
      if (allInstances.has(instance)) return 'duplicate-original'
      allInstances.add(instance)
      if (type === 4 && own(row, 'hp') === 0) continue
      const native = units[j][next++]
      if (native?.id !== own(row, 'id') || native.slot !== slot || native.target !== target)
        return 'support-identity-unverified'
    }
    if (units[j].length !== next) return 'support-identity-unverified'
  }
  return null
}

function plan(f, policy, mode) {
  const keep = reason => ({ selected: f.targets, changed: false, reason })
  if (policy === 'observe') return keep('observation-only')
  if (mode !== 8) return keep('ordinary-mode-unverified')
  if (f.ambiguousClock) return keep('same-clock-tie')
  // An emitted fielded Gorilla or another type can never be the caster.
  const owner = own(own(f.raw[f.side], 'heroes'), f.actor)
  if (f.actor >= f.heroCount[f.side] || f.hp[f.side][f.actor] <= 0 ||
      !exactOwner(owner, f.me, f.sk)) return keep('exact-exclusive-carry-unverified')
  const fault = exactRosters(f.raw, f.units, f.heroCount, f.hp)
  if (fault) return keep(fault)
  const foe = 1 - f.side
  if (REAR.some(k => !f.live.includes(k) || !(f.hp[foe][k] > 0) || f.units[foe][k].target === false))
    return keep('not-three-live-original-rears')
  if (f.targets.length !== 3 || new Set(f.targets).size !== 3 ||
      f.targets.some(k => !f.live.includes(k)) || f.afterSelection - f.beforeSelection !== 3)
    return keep('native-draw-shape-unverified')
  if (exactSet(f.targets, REAR)) return keep('native-rear-set-already-exact')

  // Keep the draw-pair position of every shared recipient. Only fill the
  // vacated positions. Neither fill order asserts how the game orders them.
  const missing = REAR.filter(k => !f.targets.includes(k))
  if (policy === 'high-slot-fill') missing.reverse()
  const selected = f.targets.map(k => REAR.includes(k) ? k : missing.shift())
  return { selected, changed: true, reason: 'replace-nonrear-with-live-original' }
}

const src = name => new URL('../src/' + name, import.meta.url)
const moduleData = code => 'data:text/javascript;base64,' + Buffer.from(code).toString('base64')
const absolutize = (code, entry, extra = {}) => code.replace(
  /(\bfrom\s*)(['"])(\.\/[^'"]+)\2/g, (_m, from, quote, rel) =>
    from + quote + (extra[rel] ?? new URL(rel, entry).href) + quote
)
function once(code, anchor, after) {
  if (code.split(anchor).length !== 2) throw Error('Detached Tesla seam drifted; do not activate the probe.')
  return code.replace(anchor, after)
}

let compiled
async function compileDetachedAlpha() {
  const core = src('sim41-core.js'), wrapper = src('sim41.js')
  let code = await readFile(core, 'utf8')
  const rand = '  const rand = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)'
  code = once(code, rand,
    '  let teslaProbeDraws = 0\n' + rand.replace('const rand =', 'const teslaUncountedRand =') +
    '\n  const rand = () => { teslaProbeDraws++; return teslaUncountedRand() }')
  code = once(code, '    const events = wantTrace',
    '    let teslaAmbiguousClock = null\n    const events = wantTrace')
  code = once(code, '      if (aj < 0) break\n      t = at',
    '      if (aj < 0) break\n      if (seen > 1) teslaAmbiguousClock = at\n      t = at')
  code = once(code, '        let targets = []',
    '        const teslaBeforeSelection = teslaProbeDraws\n        let targets = []')
  const payout = '        // What the caster carries and what the target carries, against the state the ratio was'
  code = once(code, payout,
    '        const teslaProbe = sk.id === 501655 ? opts.__detachedTeslaGridProbe : null\n' +
    '        const teslaDecision = teslaProbe?.begin({ raw:[a,b], side:aj, actor:ak, me, sk, run, at, units,\n' +
    '          heroCount:heroes, hp, live, targets, ambiguousClock:teslaAmbiguousClock===at,\n' +
    '          beforeSelection:teslaBeforeSelection, afterSelection:teslaProbeDraws, selectedSeed:seed })\n' +
    '        if (teslaDecision?.changed) targets = teslaDecision.selected\n\n' + payout)
  code = once(code, '        }\n      }\n\n      const baseBarrier=murphyBaseGrants&&useBuffs&&ak<heroes[aj]&&murphyBaseCastSpec(me,sk)',
    '        }\n        teslaProbe?.finish(teslaDecision, teslaProbeDraws, seed)\n      }\n\n      const baseBarrier=murphyBaseGrants&&useBuffs&&ak<heroes[aj]&&murphyBaseCastSpec(me,sk)')
  const data = moduleData(absolutize(code, core))
  const entry = await readFile(wrapper, 'utf8')
  if (entry.split("from './sim41-core.js'").length !== 2)
    throw Error('Detached Tesla Alpha entry drifted; do not activate the probe.')
  return import(moduleData(absolutize(entry, wrapper, { './sim41-core.js': data })))
}

// Consumes authored synthetic in-memory fixtures, not a report path or a
// live player binding. Experimental policies are explicit and fail closed.
export async function runTeslaIntactRearShadow(a, b, model, runs, {
  policy = 'off', mode, engineVersion = 'v4.1', trace = true, taken = true
} = {}) {
  if (!policies.has(policy)) throw TypeError('Unknown detached order policy')
  if ([a, b].some(side => side && Object.hasOwn(side, 'reportId')))
    throw TypeError('The detached Tesla probe does not accept report-owned inputs')
  const { simulate4WithEngine } = await (compiled ??= compileDetachedAlpha())
  const observations = []
  const probe = policy === 'off' ? null : {
    begin(frame) {
      const decision = plan(frame, policy, mode)
      const address = k => frame.units[1 - frame.side][k].slot
      const observation = {
        round: frame.run, t: frame.at, side: frame.side, casterSlot: frame.me.slot,
        reason: decision.reason, changed: decision.changed,
        native: frame.targets.map(address), selected: decision.selected.map(address),
        beforeSelection: frame.beforeSelection, afterSelection: frame.afterSelection,
        selectedSeed: frame.selectedSeed
      }
      return { ...decision, observation }
    },
    finish(decision, afterHits, paidSeed) {
      observations.push({ ...decision.observation, afterHits, paidSeed })
    }
  }
  const result = simulate4WithEngine(a, b, model, runs, {
    engineVersion, trace, taken, __detachedTeslaGridProbe: probe
  })
  return { result, observations }
}
