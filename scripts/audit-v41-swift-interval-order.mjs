// Detached ordering contract; neither simulator imports this module.
// It has no report/fitting input, no clock predictor, and emits no event.
const SWIFT = 50015, TACTIC = 501555, EFFECT = 5015550, RELEASE = 9090
const RAILS = Object.freeze(['sideA','sideB','pending','expiry'])
const clock = x => Number.isSafeInteger(x) && x >= 0
const positive = x => Number.isFinite(x) && x > 0
const side = x => x === 0 || x === 1
const slot = x => Number.isSafeInteger(x) && x >= 1 && x <= 5
const none = reason => ({ admitted:false, reason, predictedArrival:null, recipients:[] })

export function compareSwiftShieldOrder({ packet, window, cutoff, ledger, grant, rails } = {}) {
  const who = packet?.actor, t = packet?.issueAt
  if (packet?.basis!=='synthetic-native-direct-only' || packet.mode!==8 || packet.skill!==TACTIC ||
      packet.effect!==EFFECT || t!==RELEASE || who?.heroId!==SWIFT ||
      !side(who.side) || !slot(who.slot) || who.type!==1 || who.original!==true || !positive(who.hp) ||
      !Number.isSafeInteger(who.weapon) || who.weapon<10 || who.weapon>30 ||
      packet.buffs!==0 || packet.grantsShield!==false)
    return none('not-exact-live-ordinary-opening-direct-packet')
  if (window?.basis!=='independent-synthetic-flight-window' || !clock(window.earliest) ||
      !clock(window.latest) || window.earliest<=t || window.latest<window.earliest)
    return none('no-independent-arrival-window')
  if (!clock(cutoff) || cutoff<=window.latest) return none('unresolved-battle-cutoff')
  const targetSide = 1-who.side, targetRail = targetSide===0 ? 'sideA' : 'sideB'

  if (grant?.origin!=='synthetic-native-pure-shield' || !grant.token ||
      grant.targetSide!==targetSide || grant.casterSide!==targetSide || !slot(grant.casterSlot) ||
      grant.damage!==0 || grant.buffs!==0 || grant.targetRuleDependsOnHp!==false ||
      !clock(grant.at) || grant.at<=t || grant.at>=window.earliest ||
      !clock(grant.expires) || grant.expires<=window.latest ||
      !Array.isArray(grant.amounts))
    return none('no-single-independent-shield-before-entire-window')
  if (!rails || RAILS.some(k=>!Object.hasOwn(rails,k) || !clock(rails[k]?.knownThrough) ||
      rails[k].knownThrough<window.latest || !Array.isArray(rails[k]?.events)))
    return none('incomplete-native-rails')
  let certifiedGrants = 0
  for(const key of RAILS) for(const event of rails[key].events) {
    if (!clock(event?.at) || event.at<t) return none('unknown-or-stale-native-event')
    if (event.at>window.latest) continue
    // Any other event can affect HP, buffs, identity, RNG or shield spending.
    // Equal-clock scheduler priorities cannot be inferred from this bracket.
    if (key===targetRail && event.token===grant.token && event.at===grant.at &&
        event.kind==='pure-shield-grant') certifiedGrants++
    else return none('competing-event-or-same-clock-ambiguity')
  }
  if (certifiedGrants!==1) return none('shield-event-not-unique-on-native-rail')

  if (!Array.isArray(ledger) || !Array.isArray(packet.hits) || packet.hits.length!==3)
    return none('no-complete-atomic-original-three-recipient-packet')
  const states=new Map(), amounts=new Map(), hits=new Set()
  for(const x of ledger) {
    if(x?.side!==targetSide || x.type!==1 || x.original!==true ||
        !slot(x.slot) || !Number.isSafeInteger(x.heroId) || states.has(x.slot))
      return none('invalid-or-reused-original-recipient')
    states.set(x.slot,x)
  }
  if (!states.has(grant.casterSlot) || !positive(states.get(grant.casterSlot).hp))
    return none('shield-producer-not-proven-live')
  for(const a of grant.amounts) {
    const receiver=states.get(a?.slot)
    if (!receiver || a.heroId!==receiver.heroId || !positive(receiver.hp) ||
        !positive(a.amount) || amounts.has(a.slot))
      return none('grant-address-cannot-be-reconciled')
    amounts.set(a.slot,a.amount)
  }

  const recipients = []
  for(const hit of packet.hits) {
    const r=states.get(hit?.slot)
    if (!r || r.heroId!==hit.heroId || hits.has(hit.slot) || r.shield!==0 ||
        !positive(r.hp) || !positive(hit.gross) || r.hp<=hit.gross ||
        typeof hit.crit!=='boolean')
      return none('unknown-live-recipient-shield-or-immediate-lethal')
    hits.add(hit.slot)
    const granted=amounts.get(hit.slot)??0, absorbed=Math.min(granted,hit.gross)
    recipients.push({slot:hit.slot,heroId:hit.heroId,gross:hit.gross,crit:hit.crit,
      hpAtIssue:r.hp,granted,
      immediate:{hp:r.hp-hit.gross,shield:granted,absorbed:0},
      deferred:{hp:r.hp-(hit.gross-absorbed),shield:granted-absorbed,absorbed}})
  }
  if (!recipients.some(x=>x.granted>0)) return none('no-shared-shield-settlement')
  return {
    admitted:true, reason:'ordered-synthetic-shield-and-hp-contrast', predictedArrival:null,
    independentWindow:[window.earliest,window.latest], nativeShieldClock:grant.at, recipients
  }
}
