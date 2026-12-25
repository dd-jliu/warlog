// Run-local, source-estimated next-repeat policy. Not a generic game cooldown
// integrator: never rescale a pending normal, and never forecast across an
// uncertain earliest expiry. A pending shortened due can be withdrawn.
export function boundedSpeedClock(grantAt,baseMs,fastMs,minimumWindowMs) {
 const end=grantAt+minimumWindowMs
 let pending=null,stopped=false
 return {
  get pending(){return pending},
  complete(at){const hit=pending?.fast===at;pending=null;return hit},
  propose(at){
   if(stopped||!Number.isSafeInteger(at)||at<=grantAt||at+baseMs>=end||at+fastMs>=end)return null
   pending={fast:at+fastMs,stock:at+baseMs}
   return pending.fast
  },
  withdraw(){stopped=true;const restore=pending?.stock??null;pending=null;return restore}
 }
}
