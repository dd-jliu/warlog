// Diagnostic admission and identifiability only. No raw input, engine I/O,
// chosen denominator, cast, target policy, crit roll, or cooldown.
const CANDIDATES = [52012, 52014]
const p = x => Number.isFinite(x) && x > 0
const nonnegative = x => Number.isFinite(x) && x >= 0
const token = x => typeof x === 'string' && x.length > 0
const interval = x => Array.isArray(x) && x.length === 2 && x.every(p) && x[0] <= x[1]
const closeOverlap = (a,b) => a[0] <= b[1] && b[0] <= a[1]
const contains = (container,inner) => container[0] <= inner[0] && container[1] >= inner[1]
const abstain = why => ({status:'abstain',why})
const rowOK = x =>
 x?.mode === 8 && x.version === 8 && x.kind === 'ordered-ordinary-normal' &&
 x.heroId === 1000000 && x.unitType === 4 && x.skillId === 800004 && x.effectId === 8000040 &&
 x.originalActor === true && token(x.actorIdentity) && x.carrySlot === 2 &&
 Number.isSafeInteger(x.skillLevel) && x.skillLevel >= 1 && x.skillLevel <= 25 &&
 x.p11Bound === true && x.sameKeyP1P2 === true && x.singlePositiveP2 === true && x.counter === false &&
 x.target?.unitType === 1 && x.target.original === true && x.target.opponent === true &&
 token(x.target.identity) && x.target.linkedToDeclaration === true &&
 x.damage?.channel === 'gross-p2' && x.damage.unclipped === true &&
 p(x.damage.amount) && nonnegative(x.damage.error) && x.damage.error < x.damage.amount &&
 CANDIDATES.every(k => p(x.attackProperties?.[k]))

/**
 * Does this exact matched contrast distinguish two proportional hypotheses?
 * Other causes and the ratio of random factors must be controlled or bounded
 * independently; the helper does not establish that evidence on its own.
 * A compatible result is local to this contrast and never enables runtime.
 */
export function compareGorillaRiotDenominators(a,b,control) {
 if(!rowOK(a)||!rowOK(b))return abstain('exact-ordinary-gross-pair-unverified')
 if(a.actorIdentity!==b.actorIdentity||a.target.identity!==b.target.identity||
    a.skillLevel!==b.skillLevel||control?.sameEffectiveDamageContext!==true)
   return abstain('actor-target-level-or-state-mismatch')
 if(typeof a.crit?.applied!=='boolean'||a.crit.applied!==b.crit?.applied||
    a.crit?.verified!==true||b.crit?.verified!==true||
    a.crit.factor!==b.crit.factor||(a.crit.applied?!(p(a.crit.factor)&&a.crit.factor>1):a.crit.factor!==1))
   return abstain('crit-status-or-effective-multiplier-unverified')
 if(!interval(control?.randomFactorRatio)||
    !['controlled-roll','independent-random-factor-bound'].includes(control.randomFactorBasis)||
    control.randomFactorBasis==='controlled-roll'&&control.randomFactorRatio[0]!==control.randomFactorRatio[1])
   return abstain('independent-random-factor-bound-required')
 const byField=Object.fromEntries(CANDIDATES.map(k=>{
   const ratio=b.attackProperties[k]/a.attackProperties[k]
   return [k,control.randomFactorRatio.map(x=>ratio*x)]
 }))
 const actual=[
   (b.damage.amount-b.damage.error)/(a.damage.amount+a.damage.error),
   (b.damage.amount+b.damage.error)/(a.damage.amount-a.damage.error)
 ]
 if(!interval(actual)||!CANDIDATES.every(k=>interval(byField[k])))return abstain('invalid-ratio')
 if(closeOverlap(byField[52012],byField[52014]))return {status:'not-separating',byField,actual}
 // A wide measured interval that only touches one candidate is not a resolved
 // reading. Demand a consistent whole interval rather than a nearby midpoint.
 const compatible=CANDIDATES.filter(k=>contains(byField[k],actual))
 if(compatible.length===1)return {status:'local-contrast-only',compatibleProperty:compatible[0],byField,actual}
 if(CANDIDATES.every(k=>!closeOverlap(byField[k],actual)))return {status:'neither-hypothesis',byField,actual}
 return {status:'inconclusive-observation',byField,actual}
}
