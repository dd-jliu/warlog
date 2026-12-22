// Projection-only audit. The caller has authenticated every input byte and passes
// only rows that actually contributed to the legacy damage/ATK distribution.
import { weaponSkillCaps } from '../src/dict/weaponcaps.js'
const regular = i => Number.isInteger(i) && i >= 1 && i <= 10
const side = i => Number(i > 5)
const uint = n => Number.isSafeInteger(n) && n >= 0
const clear = v => v == null || v === 0 || v === false
const arr = x => Array.isArray(x) ? x : []
const increment = (map, k) => map.set(k, (map.get(k) || 0) + 1)

// read.js emits one unit row and a second sorted roster projection. Compare
// recognized fields only; slot order may vary, duplicate IDs/slots may not.
function carriedSlots(rows) {
  if (!Array.isArray(rows)) return null
  const bySlot=new Map(), ids=new Set()
  for (const r of rows) {
    if (![r?.slot,r?.skillId,r?.skillLv].every(v=>uint(v) && v>0) ||
        bySlot.has(r.slot) || ids.has(r.skillId)) return null
    bySlot.set(r.slot,r);ids.add(r.skillId)
  }
  return bySlot
}
function compatibleRegular(unit,hero) {
  if (!unit || !hero || unit.unitType!==1 || unit.summonId!==0 ||
      !uint(unit.heroId) || !unit.heroId || hero.id!==unit.heroId ||
      !uint(unit.rankLv) || unit.rankLv!==hero.star ||
      !uint(unit.weapon) || unit.weapon!==hero.weapon) return false
  const u=carriedSlots(unit.skills), h=carriedSlots(hero.skills)
  return u!==null && h!==null && u.size===h.size && [...u].every(([slot,r])=>{
    const twin=h.get(slot)
    return twin?.skillId===r.skillId && twin.skillLv===r.skillLv
  })
}
// Same exact rank-26, two-stage scope as coherentMurphyCarry in the opened
// amount gate. This is only contradiction screening on a JSON projection.
function compatibleMurphyStage(u) {
  const aid=u.weapon===15 ? [500660,500661] : u.weapon===30 ? [500662,500663,500664] : []
  if (!aid.length) return false
  return u.skills.every(s=>[500645,500655,500625].includes(s.skillId)
    ? s.skillLv<=weaponSkillCaps[u.weapon]
    : (s.skillId===500635 || aid.includes(s.skillId)) && s.skillLv===1)
}
export const emptyTypedAudit = () => ({
  acceptedLegacyRatios: 0,
  exclusions: { notExplicitNoncritical:0, notExactDirectP2:0, notOrdinaryPlayerPair:0,
    unresolvedRegularUnits:0, ambiguousCastOrClock:0 },
  matchingProjectedP2: 0,
  writerState: { active:0, inactive:0, unknown:0 },
  // These are observations in a projection, never counts of active writers.
  unknownBreakdown: { ambiguousDeltaClock:0, earlierMarkerOrPropertyDelta:0,
    noEarlierDeltaObserved:0 },
  withPriorProjectedMurphyGrant:0,
  matchedOldVsMarkerExcluded:null
})

export function observeLegacyRatios(report, units, audit) {
  const casts = new Map(), stamps = new Map(), deltas = new Map()
  const playerPair = report.type === 8 && report.sides?.length === 2 &&
    Array.isArray(report.sides) && report.sides.every((s,side) => s?.npc === false && s.monster === 0 &&
      Array.isArray(s.heroes) && s.heroes.length===5 && s.heroes.every((h,i)=>h?.unitIndex===side*5+i+1))
  const roster = new Map()
  for (const [s, team] of arr(report.sides).entries()) for (const h of arr(team?.heroes)) {
    if (!regular(h?.unitIndex) || side(h.unitIndex) !== s) continue
    roster.set(h.unitIndex,roster.has(h.unitIndex) ? null : h)
  }
  const consistent = new Set([...roster].filter(([i,h])=>
    regular(i) && compatibleRegular(units.get(i),h)).map(([i])=>i))
  const typed = i => consistent.has(i)
  let unstable = false
  for (const a of report.actions) {
    if (a.phase === 8 || a.phase === 9 || a.summonUnit?.length) unstable = true
    if (uint(a.time) && uint(a.order)) increment(stamps,a.time + '/' + a.order)
    if (a.id != null) {
      // Numeric and string aliases share a collision domain here even though
      // the old extractor intentionally buckets them distinctly.
      const id = String(a.id), c = casts.get(id) ?? { declares:0, first:null, conflict:false }
      if (a.phase === 1) { c.declares++; c.first=a }
      if (a.phase===1 || a.skillId != null || a.effectId != null) {
        const key = [a.id,a.casterIndex,a.skillId,a.effectId]
        if (c.key && !key.every((v,i)=>v===c.key[i])) c.conflict=true
        c.key ??= key
      }
      casts.set(id,c)
    }
    for (const t of arr(a.targets)) {
      const hasStat = effects => arr(effects).some(e => (e?.effectId ?? e?.id) === 76051)
      if (!hasStat(t.effectChanges) && !arr(t.buffChanges).some(b=>b.buffId===500615 || hasStat(b.effectChanges))) continue
      const d = deltas.get(t.index) ?? { rows:[], undated:false }
      if (!uint(a.time) || !uint(a.order)) d.undated=true
      else d.rows.push({time:a.time,order:a.order})
      deltas.set(t.index,d)
    }
  }
  // Time and order must agree. Given a hit, one binary cut separates events
  // with earlier timestamps from the rest. Extrema find order inversions
  // without rescanning a target's entire history on every hit.
  for (const {rows} of deltas.values()) {
    rows.sort((a,b)=>a.time-b.time)
    let max=-Infinity,min=Infinity
    for (const row of rows) { max=Math.max(max,row.order);row.priorMax=max }
    for (let i=rows.length-1;i>=0;i--) { min=Math.min(min,rows[i].order);rows[i].laterMin=min }
  }
  const deltaReason=(delta,a)=>{
    if (!delta) return 'noEarlierDeltaObserved'
    const rows=delta.rows
    let lo=0, hi=rows.length
    while(lo<hi){const mid=lo+Math.floor((hi-lo)/2);if(rows[mid].time<a.time)lo=mid+1;else hi=mid}
    if (delta.undated || (lo>0 && rows[lo-1].priorMax>=a.order) ||
        (lo<rows.length && (rows[lo].time===a.time || rows[lo].laterMin<=a.order)))
      return 'ambiguousDeltaClock'
    return lo>0 ? 'earlierMarkerOrPropertyDelta' : 'noEarlierDeltaObserved'
  }
  const uniqueClock = a => uint(a.time) && uint(a.order) && stamps.get(a.time+'/'+a.order)===1
  // Positive-only observation: this ordered opening/P1/P3 shape can occur
  // even in a combined report or before later displacement/removal. Never
  // label it a qualified writer or treat it as an active interval.
  const projectedGrants = new Map()
  if (playerPair && !unstable) for (const a of report.actions) {
    if (a.phase!==3 || a.skillId!==500655 || a.effectId!==5006550 ||
        !uint(a.id) || !a.id || !uniqueClock(a) || !clear(a.actionParamType) || !typed(a.casterIndex)) continue
    const u=units.get(a.casterIndex), c=casts.get(String(a.id)), d=c?.first
    if (u.heroId!==50006 || u.rankLv!==26 || !compatibleMurphyStage(u) || !d || c.declares!==1 || c.conflict ||
        !uniqueClock(d) || !clear(d.actionParamType) || d.time>a.time || d.order>=a.order) continue
    const carry=arr(u.skills).filter(s=>s?.skillId===500655)
    if (carry.length!==1 || !uint(carry[0].slot) || !carry[0].slot) continue
    const lv=carry[0].skillLv
    const expected=u.weapon===15 && lv===35 ? .305 :
      u.weapon===30 && lv===40 && carry[0].slot===2 ? .320 : null
    if (expected===null || [a,d].some(k=>k.skillLevel!=null && k.skillLevel!==lv)) continue
    for (const t of arr(a.targets)) {
      if (!typed(t.index) || side(t.index)!==side(a.casterIndex) ||
          a.targets.filter(x=>x.index===t.index).length!==1 ||
          arr(d.targets).filter(x=>x.index===t.index).length!==1) continue
      const marks=arr(t.buffChanges).filter(b=>b.buffId===500615)
      if (marks.length!==1 || !clear(marks[0].remove) ||
          (marks[0].skillLevel!=null && marks[0].skillLevel!==lv) ||
          !(marks[0].buffDuration===String(a.time+8000) || marks[0].buffDuration===a.time+8000)) continue
      const entries=arr(marks[0].effectChanges).filter(e=>e.effectId===76051)
      if (entries.length!==1 || entries[0].value!==Math.fround(expected)) continue
      if (!projectedGrants.has(t.index)) projectedGrants.set(t.index,[])
      projectedGrants.get(t.index).push({time:a.time,order:a.order})
    }
  }
  for (const timeline of projectedGrants.values()) {
    timeline.sort((a,b)=>a.time-b.time)
    let min=Infinity
    for (const row of timeline) { min=Math.min(min,row.order);row.minOrder=min }
  }
  const sawEarlierGrant=(index,a)=>{
    const rows=projectedGrants.get(index) ?? []
    let lo=0, hi=rows.length
    while(lo<hi){const mid=lo+Math.floor((hi-lo)/2);if(rows[mid].time<a.time)lo=mid+1;else hi=mid}
    return lo>0 && rows[lo-1].minOrder<a.order
  }
  return (a,t) => {
    audit.acceptedLegacyRatios++
    const reject = key => { audit.exclusions[key]++ }
    if (!Object.hasOwn(t,'crit') || !(t.crit===false || t.crit===0)) return reject('notExplicitNoncritical')
    // Exact 1.0.328 source link: Tesla 501645 -> 5016450, action 1,
    // type 1 (energy). Not a classification of every Tesla packet.
    if (a.phase!==2 || a.skillId!==501645 || a.effectId!==5016450 ||
        !clear(a.actionParamType) || !clear(a.skillBuffId) || !clear(t.attackBack) ||
        !clear(t.miss) || !clear(t.dotDamageOnce) || (t.dotDamageDetail!=null &&
        !(Array.isArray(t.dotDamageDetail) && t.dotDamageDetail.length===0)) ||
        !Number.isSafeInteger(t.damage) || t.damage<=0) return reject('notExactDirectP2')
    if (!playerPair) return reject('notOrdinaryPlayerPair')
    if (unstable || !typed(a.casterIndex) || units.get(a.casterIndex).heroId!==50016 ||
        !typed(t.index) || side(a.casterIndex)===side(t.index)) return reject('unresolvedRegularUnits')
    const attacker=units.get(a.casterIndex), cap=weaponSkillCaps[attacker.weapon]
    const carried=attacker.skills.filter(s=>s.skillId===501645)
    if (carried.length!==1 || !uint(cap) || carried[0].skillLv>cap ||
        attacker.skills.some(s=>s.skillId>=501600 && s.skillId<=501605))
      return reject('unresolvedRegularUnits')
    const cast=casts.get(String(a.id)), d=cast?.first
    if (!uint(a.id) || !a.id || !d || cast.declares!==1 || cast.conflict ||
        !clear(d.actionParamType) || !clear(d.skillBuffId) || !uniqueClock(d) || !uniqueClock(a) ||
        d.time>a.time || d.order>=a.order || [d,a].some(k=>k.skillLevel!=null && k.skillLevel!==carried[0].skillLv) ||
        arr(d.targets).filter(x=>x.index===t.index).length!==1 || a.targets.filter(x=>x.index===t.index).length!==1)
      return reject('ambiguousCastOrClock')
    audit.matchingProjectedP2++
    audit.writerState.unknown++
    if (sawEarlierGrant(t.index,a)) audit.withPriorProjectedMurphyGrant++
    // JSON never carries read.js's noncombined-opening WeakSet/typed wire
    // receipts. Neither a plausible P3 nor silence proves active or inactive.
    // In particular, do NOT reinterpret absolute wire expiry as a duration,
    // replay remove/replacement by amount, or delete a stat shared by writers.
    audit.unknownBreakdown[deltaReason(deltas.get(t.index),a)]++
  }
}
