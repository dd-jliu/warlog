// Read-only player observations from one decoded report. Independent of simulation,
// fit and the legacy damage tables. A missing field is never a measured zero.
import { isOrdinaryReportAnalysis } from './report-analysis-mode.js'
import { analysisTurningEvidence } from './report-turning-adapter.mjs'
const uint = n => Number.isSafeInteger(n) && n >= 0
const positive = n => Number.isFinite(n) && n > 0
const quantity = n => Number.isFinite(n) && n >= 0 ? n : null
const ordinary = n => uint(n) && n >= 1 && n <= 10
const sideOf = n => ordinary(n) ? Number(n > 5) : null
const clear = n => n == null || n === false || n === 0
const own = (o,k) => Object.hasOwn(o ?? {}, k)
const key = a => [a.id, a.casterIndex, a.skillId, a.effectId].join('/')
const clock = a => uint(a.time) && uint(a.order)
const precedes = (a,b) => clock(a) && clock(b) && a.time <= b.time && a.order < b.order
const sortAt = (a,b) => a.time - b.time || a.order - b.order
const push = (m,k,v) => { if (!m.has(k)) m.set(k, []); m.get(k).push(v) }
const one = a => a?.length === 1 ? a[0] : null
const keyable = a => uint(a?.id) && a.id > 0 && uint(a.skillId) && a.skillId > 0 && uint(a.effectId) && a.effectId > 0
const unique = xs => [...new Set(xs)]
const heroSlots = side => Array.from({length: 5}, (_,i) => 5 * side + i + 1)
const PRESSURE_WINDOW = 5000
const MIN_LATER_OBSERVATION = 8000
const MAX_COMPARABLE_POWER_GAP = 0.15

// Exact v8 grants already cross-checked against source + replay (FINDINGS
// §§64,75,125). No branch is inferred from a similarly named skill or buff.
const GRANTS = new Map([
  [5006550, {hero:50006, skill:500655, buff:500615, kind:'mitigation', attr:76051}],
  [5021550, {hero:50021, skill:502155, buff:502120, kind:'shield', minWeapon:10, maxWeapon:29}],
  [5021650, {hero:50021, skill:502165, buff:502122, kind:'shield', minWeapon:30, maxWeapon:30}],
])

function rosterFor(report) {
  const units = new Map()
  for (const u of report.units ?? []) if (uint(u?.index)) push(units,u.index,u)
  const heroes = new Map()
  for (let side=0; side<2; side++) {
    for (const h of report.sides?.[side]?.heroes ?? []) {
      if (sideOf(h.unitIndex) === side) push(heroes,h.unitIndex,h)
    }
  }
  return {units, heroes}
}

const stat = (r,k) => own(r?.stat,k) ? quantity(r.stat[k]) : null

function teamsFor(report, r) {
  return [0,1].map(side => {
    const heroes = heroSlots(side).map(index => {
      const row = one(r.heroes.get(index)), unit = one(r.units.get(index))
      const agrees = row && unit?.unitType === 1 && unit.heroId === row.id
      // The decoder keeps the stat object but defaults the convenience damage field.
      // Read only the optional settlement field, not the convenience field.
      const source = agrees ? unit : null
      return { index, name: agrees ? row.name ?? unit.name ?? null : null,
        damage:stat(source,'damage'), incoming:stat(source,'injured'), share:null, support:[] }
    })
    const knownTotal = heroes.every(h=>h.damage!==null) ? heroes.reduce((n,h)=>n+h.damage,0) : null
    if (knownTotal > 0) for (const h of heroes) h.share = h.damage / knownTotal
    const others = [
      { kind:'gorilla', index:13 + side, type:4 },
      { kind:'drone', index:11 + side, type:2 },
    ].map(({kind,index,type}) => {
      const unit=one(r.units.get(index))
      const shown=unit?.unitType===type
      return {kind, index, present:shown, damage:stat(shown ? unit : null,'damage'), incoming:stat(shown ? unit : null,'injured')}
    })
    return {side, name:report.sides?.[side]?.name ?? null, heroes, knownTotal, others}
  })
}

function frames(report, roster) {
  const rows = Array.isArray(report.actions) ? report.actions.filter(Boolean) : []
  const ids = new Map(), stamps = new Map(), groups = new Map(), actorP1 = new Map(), unstable = new Set()
  let unknownLifetime = false
  for (const a of rows) {
    if (uint(a.id)) push(ids,a.id,a)
    if (clock(a)) push(stamps,a.time+'/'+a.order,a)
    if (keyable(a)) push(groups,key(a),a)
    if (a.phase === 1) push(actorP1,a.casterIndex,a)
    if (a.phase === 8 || a.summonUnit?.length) {
      if (!a.summonUnit?.length || a.summonUnit.some(u=>!uint(u.index))) unknownLifetime = true
      else for (const u of a.summonUnit) unstable.add(u.index)
    }
    if (a.phase === 9) {
      if (!uint(a.casterIndex) || a.casterIndex === 0) unknownLifetime = true
      else unstable.add(a.casterIndex)
    }
  }
  const typed = i => {
    const unit=one(roster.units.get(i)), h=one(roster.heroes.get(i))
    return !unknownLifetime && !unstable.has(i) && ordinary(i) && unit?.unitType===1 && h && unit.heroId===h.id ? unit : null
  }
  const trusted = a => clock(a) && stamps.get(a.time+'/'+a.order)?.length===1
  const exact = a => keyable(a) && !ids.get(a.id).some(k=>(k.phase===1 || uint(k.skillId)&&k.skillId>0) && key(k)!==key(a))
  const confirmedEnd = rows.reduce((last,a) => typed(a.casterIndex) && trusted(a) && (a.phase===1 || a.phase===2) ? Math.max(last,a.time) : last, -1)
  return { rows, groups, actorP1, typed, trusted, exact, confirmedEnd }
}

// Count each positive phase-2 entry once, then count distinct typed recipients
// separately. P1 target mentions, P4 periodic details and effects aren't payouts.
function strictContacts(f) {
  const cases=[]
  for (const g of f.groups.values()) {
    const d=one(g.filter(a=>a.phase===1)), hits=[]
    if (!d || !f.exact(d) || !f.trusted(d) || !f.typed(d.casterIndex) || !clear(d.actionParamType)) continue
    for (const a of g.filter(k=>k.phase===2)) {
      if (!f.trusted(a) || !precedes(d,a) || !clear(a.actionParamType)) continue
      const packetTargets=new Map()
      for (const h of a.targets ?? []) if(h) push(packetTargets,h.index,h)
      for (const entry of packetTargets.values()) {
        // Two entries on one address in the same frame are ambiguous; this
        // does not collapse separately ordered frames on the same address.
        const h=one(entry)
        if (h && f.typed(h.index) && sideOf(h.index)!==sideOf(d.casterIndex) &&
            positive(h.damage) && clear(h.miss) && clear(h.attackBack)) {
          hits.push({target:h.index, time:a.time, order:a.order, amount:h.damage})
        }
      }
    }
    if (hits.length) cases.push({caster:d.casterIndex, skillId:d.skillId, release:d.time, hits:hits.sort(sortAt)})
  }
  return cases
}

function verifiedGrants(f, report) {
  const result=[]
  if (report.version !== 8) return result
  for (const frames of f.groups.values()) {
    const d=one(frames.filter(a=>a.phase===1)), a=one(frames.filter(a=>a.phase===3))
    if (!d || !a || !f.trusted(d) || !f.trusted(a) || !f.exact(d) || !precedes(d,a)) continue
    const rule=GRANTS.get(a.effectId), actor=f.typed(a.casterIndex)
    if (!rule || !actor || actor.heroId!==rule.hero || a.skillId!==rule.skill || !clear(a.actionParamType)) continue
    const carry=one(actor.skills?.filter(s=>s.skillId===rule.skill))
    if (!carry || !positive(carry.skillLv) || a.skillLevel!=null && a.skillLevel!==carry.skillLv ||
        d.skillLevel!=null && d.skillLevel!==carry.skillLv) continue
    if (rule.minWeapon!=null && (!uint(actor.weapon) || actor.weapon<rule.minWeapon || actor.weapon>rule.maxWeapon)) continue
    for (const t of a.targets ?? []) {
      if (t.index===a.casterIndex || !f.typed(t.index) || sideOf(t.index)!==sideOf(a.casterIndex) ||
          a.targets.filter(v=>v.index===t.index).length!==1 || d.targets?.filter(v=>v.index===t.index).length!==1) continue
      const mark=one(t.buffChanges?.filter(x=>x.buffId===rule.buff))
      if (!mark || !clear(mark.remove) || Number(mark.buffDuration)!==a.time+8000) continue
      if (rule.kind==='shield' ? !positive(t.shieldChange) :
          !mark.effectChanges?.some(e=>e.effectId===rule.attr && positive(e.value))) continue
      result.push({caster:a.casterIndex, target:t.index, kind:rule.kind, time:a.time})
    }
  }
  return result
}

function findPressure(f, contacts, team) {
  if (!(team.knownTotal > 0)) return null
  const ranked=[...team.heroes].sort((a,b)=>b.damage-a.damage)
  const hero=ranked[0]
  if (!hero || hero.damage<=ranked[1].damage || (hero.share ?? 0)<0.30) return null
  const releases=f.actorP1.get(hero.index) ?? []
  // An unplaced release by this hero prevents a "no later release" assertion.
  if (!releases.length || releases.some(a=>!f.trusted(a))) return null
  const final=[...releases].sort(sortAt).at(-1)
  if (!keyable(final) || !f.exact(final) || !final.targets?.some(t=>uint(t.index)&&t.index>0)) return null
  const incoming=contacts.map(c=>{
    const drops=c.hits.filter(h=>h.target===hero.index)
    return drops.length ? { ...c, time:drops[0].time, order:drops[0].order, last:drops.at(-1), damage:drops.reduce((n,h)=>n+h.amount,0)} : null
  }).filter(Boolean).sort(sortAt)
  const after=incoming.filter(c=>precedes(final,c) && c.time-final.time<=PRESSURE_WINDOW)
  for (const tail of after) {
    const parts=after.filter(c=>c.time<=tail.time && tail.time-c.time<=PRESSURE_WINDOW)
    const end=Math.max(...parts.map(c=>c.last.time))
    if (parts.length<2 || end-parts[0].time>PRESSURE_WINDOW || f.confirmedEnd-end<MIN_LATER_OBSERVATION ||
        parts.some(c=>!precedes(final,c.last))) continue
    // Select the earliest qualifying pressure, not a crop chosen for the result.
    const lead=[...parts].sort((a,b)=>b.damage-a.damage||sortAt(a,b))[0]
    return {kind:'pressure', hero:hero.index, share:hero.share, caster:lead.caster, skillId:lead.skillId,
      start:parts[0].time, end, count:parts.length,
      prior:final.time, observedUntil:f.confirmedEnd}
  }
  return null
}


function areaFollowThrough(f, contact, teams) {
  const end=contact.hits.at(-1), receiver=teams[1-sideOf(contact.caster)]
  const ranked=[...receiver.heroes].sort((a,b)=>(b.damage??0)-(a.damage??0))
  const leading=receiver.knownTotal>0 && ranked[0]?.damage>ranked[1]?.damage ? ranked[0].index : null
  const queue=contact.targets.includes(leading) ? [leading,...contact.targets.filter(i=>i!==leading)] : contact.targets
  for(const hero of queue){
    const rows=f.actorP1.get(hero)??[]
    const next=rows.filter(a=>f.trusted(a)&&keyable(a)&&f.exact(a)&&precedes(end,a)&&
      a.targets?.some(t=>uint(t.index)&&t.index>0)).sort(sortAt)[0]
    if(next) return {hero, time:next.time, kind:hero===leading?'areaMainContinued':'areaContinued'}
    if(hero!==leading || f.confirmedEnd-end.time<MIN_LATER_OBSERVATION || rows.some(a=>!f.trusted(a)||!clock(a))) continue
    const hadEarlier=rows.some(a=>keyable(a)&&f.exact(a)&&precedes(a,end)&&a.targets?.some(t=>uint(t.index)&&t.index>0))
    if(hadEarlier&&!rows.some(a=>!precedes(a,end)))return {hero,kind:'areaMainSilent'}
  }
  return null
}

function turningPoints(f, contacts, teams, side) {
  const pressure=findPressure(f,contacts,teams[side])
  const events=contacts.map(c=>{
    const targets=unique(c.hits.map(h=>h.target))
    return {...c, kind:'area', targets, start:c.hits[0].time, end:c.hits.at(-1).time,
      amount:c.hits.reduce((n,h)=>n+h.amount,0)}
  }).filter(c=>c.targets.length>=2)
    .filter(c=>!pressure || !c.targets.includes(pressure.hero) || c.end<pressure.start || c.start>pressure.end)
    .map(c=>({...c,after:areaFollowThrough(f,c,teams)}))
    .sort((a,b)=>b.amount-a.amount || b.targets.length-a.targets.length || a.start-b.start)
  if (pressure) return [pressure,...events.slice(0,1)]
  const first=events[0]
  if (!first) return []
  const next=events.find(e=>e!==first && Math.abs(first.start-e.start)>=PRESSURE_WINDOW &&
    (e.caster!==first.caster || e.skillId!==first.skillId))
  return next ? [first,next].sort((a,b)=>a.start-b.start) : [first]
}

function timelineFor(contacts) {
  const slots=new Map()
  for (const c of contacts) {
    for (const h of c.hits) {
      const at=Math.floor(h.time/5000)*5000
      if (!slots.has(at)) slots.set(at,{start:at, last:at, hits:[0,0]})
      const row=slots.get(at)
      row.last=Math.max(row.last,h.time)
      row.hits[sideOf(c.caster)]++
    }
  }
  return [...slots.values()].sort((a,b)=>a.start-b.start)
}

function nextTest(report, pressure) {
  if (!pressure) return null
  const a=report.sides?.[0]?.armyStartPower, b=report.sides?.[1]?.armyStartPower
  if (!positive(a)||!positive(b)||Math.abs(a-b)/Math.max(a,b)>MAX_COMPARABLE_POWER_GAP) return null
  // Re-run the observation under comparable conditions; no inferred swap,
  // counterfactual winner, or promise that the hero's timing will change.
  return {hero:pressure.hero, caster:pressure.caster, skillId:pressure.skillId}
}

export function reportOverview(report, preferredSide=0, { allowDirectional=true }={}) {
  const r=rosterFor(report), teams=teamsFor(report,r), side=preferredSide===1 ? 1 : 0
  const nonPvp=report.version!==8 || report.sides?.length!==2 ||
    report.sides.some(s=>s?.npc===true || positive(s?.monster))
  const limited=nonPvp ? 'unsupported' : !isOrdinaryReportAnalysis(report) ? 'modeUnverified' : report.droppedActions ? 'truncated' : !report.actions?.length ? 'noActions' : null
  if(limited) return {teams, side, limited, points:[], pivots:[], suggestion:null, timeline:[], lastOrderedAt:null}
  const f=frames(report,r), contacts=strictContacts(f), grants=verifiedGrants(f,report)
  for (const t of teams) for (const h of t.heroes) {
    h.support=['shield','mitigation'].flatMap(kind=>{
      const found=grants.filter(g=>g.caster===h.index&&g.kind===kind)
      return found.length ? [{kind, count:found.length, targets:unique(found.map(g=>g.target)).sort((a,b)=>a-b)}] : []
    })
  }
  const points=turningPoints(f,contacts,teams,side), timeline=timelineFor(contacts)
  return {teams, side, limited:timeline.length?null:'noActions', points, pivots:analysisTurningEvidence(report,side,{allowDirectional}),
    suggestion:nextTest(report,points.find(p=>p.kind==='pressure')), timeline,
    lastOrderedAt:timeline.length && f.confirmedEnd>=0 ? f.confirmedEnd : null}
}
