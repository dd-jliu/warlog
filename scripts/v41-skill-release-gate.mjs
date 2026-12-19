import { readFileSync } from 'node:fs'

const manifest = JSON.parse(readFileSync(new URL('../docs/v41-alpha17/skill-gaps.json', import.meta.url), 'utf8'))
const variants = new Map(manifest.groups.flatMap(g=>g.variants.map(v=>[
  g.heroId+':'+v.skillId, {groupId:g.groupId, ...v}
])))
const clocks = ['trigger', 'initialTiming', 'recurrenceOrOneShot']
const targeting = ['recipientEligibility', 'selectionAndFallback']
const effects = ['payloadAndRankScaling','durationAndStacking','positiveAndNegativeControls']
export const activeMechanics = Object.freeze([...clocks,...targeting,...effects])
const openingMechanics = Object.freeze(['openingSource','alreadyIncluded','positiveAndNegativeControls'])
const exclusions = Object.freeze(['exactModeOrNoncastReason','negativeDispatchControl'])
const categories = Object.freeze({
  active: activeMechanics,
  reactive: activeMechanics,
  opening: openingMechanics,
  excluded: exclusions,
})

const validLevel = x => Number.isSafeInteger(x) && x >= 0
const evidence = x => x && x.status==='verified' && typeof x.receipt==='string' && x.receipt.trim().length>0
const runtimeEvidence = x => evidence(x) && typeof x.regression==='string' && x.regression.trim().length>0
const sameKey = (a,b) => a.heroId===b.heroId&&a.skillId===b.skillId&&a.weaponLevel===b.weaponLevel&&a.skillLevel===b.skillLevel&&a.mode===b.mode

// This gate never toggles engine behavior. Each row is an exact auditable cell,
// not authorization to generalize to another rank, weapon level or battle mode.
export function checkSkillCell(scope, proof) {
  const shape=scope&&variants.get(scope.heroId+':'+scope.skillId)
  if (!shape || !validLevel(scope.weaponLevel) || scope.weaponLevel>30 ||
      !validLevel(scope.skillLevel) || scope.skillLevel===0 || !['pvp','pve'].includes(scope.mode))
    return {status:'invalid-cell'}
  if (!proof || !sameKey(scope,proof) || !Object.hasOwn(categories,proof.category))
    return {status:'unverified', missing:['exactScope','category']}
  const required=['carryEligibility',...categories[proof.category]]
  const missing=required.filter(k=>
    !evidence(proof.mechanics?.[k]) ||
    ((k==='positiveAndNegativeControls'||k==='negativeDispatchControl')&&!runtimeEvidence(proof.mechanics?.[k])))
  if (!runtimeEvidence(proof.runtime)) missing.push('runtime')
  return {status:missing.length ? 'unverified' : 'verified-cell', missing}
}

export function sourceSkillScope() {
  return manifest.groups.map(g=>({
    heroId:g.heroId, groupId:g.groupId, skillIds:g.variants.map(v=>v.skillId)
  }))
}
