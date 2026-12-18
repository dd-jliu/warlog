// Typed, read-only v8 projection for the turning-point scorer. Raw replay
// action amounts remain one explicitly encoded direct-hit channel, never HP.
import { scoreTurningPoints } from './report-turning-points.mjs'

const uint=n=>Number.isSafeInteger(n)&&n>=0
const clear=n=>n==null||n===false||n===0
const yes=n=>n===true||n===1
const ordinary=i=>uint(i)&&i>=1&&i<=10
const sideOf=i=>ordinary(i)?Number(i>5):i===11||i===13?0:i===12||i===14?1:null
const knownAmount=v=>uint(v)&&v<=0x7fffffff
const only=xs=>xs?.length===1?xs[0]:null
const clocks=a=>uint(a?.time)&&uint(a?.order)
const clockKey=a=>a.time+'/'+a.order
const older=(a,b)=>clocks(a)&&clocks(b)&&a.time<=b.time&&a.order<b.order
const exactKey=a=>uint(a?.id)&&a.id>0&&uint(a.skillId)&&a.skillId>0&&uint(a.effectId)&&a.effectId>0
  ?[a.id,a.casterIndex,a.skillId,a.effectId].join('/') : null
const add=(m,k,x)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(x)}
const twoSides=r=>r.version===8&&r.sides?.length===2&&r.sides.every(s=>s?.npc===false&&s.monster===0)
const list=x=>Array.isArray(x)?x.filter(Boolean):[]

function typedUnits(report, rows) {
  const sources=new Map(), unsafe=new Set(), units=new Map()
  for(const u of list(report.units))if(sideOf(u.index)!=null)add(sources,u.index,u)
  for(const a of rows) {
    if(a.phase===8||a.summonUnit?.length){
      const spawns=list(a.summonUnit)
      if(!spawns.length||spawns.some(u=>!uint(u.index)||u.index===0))return units
      for(const u of spawns)unsafe.add(u.index)
    }
    if(a.phase===9){
      if(!uint(a.casterIndex)||a.casterIndex===0)return units
      unsafe.add(a.casterIndex)
    }
  }
  for(const [index,same] of sources){
    const u=only(same), side=sideOf(index)
    if(!u||unsafe.has(index)||!uint(u.heroId)||u.heroId===0)continue
    let kind
    if(ordinary(index)){
      const listed=only(list(report.sides[side]?.heroes).filter(h=>h.unitIndex===index))
      if(u.unitType!==1||listed?.id!==u.heroId)continue
      kind='hero'
    }else if(index===13+side&&u.unitType===4&&u.heroId===1000000)kind='gorilla'
    else if(index===11+side&&u.unitType===2)kind='drone'
    if(kind)units.set(index,{id:'u'+index,slot:index,side,kind,heroId:u.heroId})
  }
  return units
}

export function projectReportTurningPoints(report={}) {
  const empty={units:[],frames:[],coverage:[],truncated:report.droppedActions>0}
  if(!twoSides(report)||!Array.isArray(report.actions)||!report.actions.length)return empty
  const rows=list(report.actions), units=typedUnits(report,rows)
  const stamps=new Map(), declarationsByKey=new Map(), packetReceipts=[], releases=new Map()
  const gaps=[[],[]], counts={ordinary:0,retaliation:0,sharedPeriodicStamps:0,unplacedGap:0}
  // The parsed duration is used only as a conservative cap if present. It
  // never fills a window: coverage is bounded below by actual paired contacts.
  const ceiling=Number.isFinite(report.duration)&&report.duration>0
    ?Math.round(report.duration*1000):Infinity
  for(const a of rows){
    if(clocks(a))add(stamps,clockKey(a),a)
    if(a.phase===1&&exactKey(a))add(declarationsByKey,exactKey(a),a)
  }
  // Phase 4 is the separate periodic-detail channel. A sole P1/P2 that
  // shares its wire stamp only with P4 is still additive and observed at
  // that ms. This never imposes within-stamp HP order, even on a shared target.
  const timeOwned=a=>clocks(a)&&a.time<=ceiling&&(
    stamps.get(clockKey(a))?.filter(other=>other.phase!==4).length===1)
  for(const [k,rows] of declarationsByKey){
    const a=only(rows), actor=units.get(a?.casterIndex)
    if(!a||!actor||!timeOwned(a)||!list(a.targets).some(t=>units.has(t.index)))continue
    releases.set(k,{raw:a,frame:{kind:'release',id:'r'+a.order+'@'+a.time,at:a.time,order:a.order,
      actor:actor.id,skillId:a.skillId,proof:'exact-addressed-release'}})
  }
  const gap=(a,from)=>{
    if(!uint(a.time)||a.time>ceiling){counts.unplacedGap++;return}
    const side=sideOf(from)
    const hole={fromMs:a.time,throughMs:a.time}
    if(side==null){gaps[0].push(hole);gaps[1].push(hole)}else gaps[side].push(hole)
  }
  const scope=[[],[]]
  for(const a of rows){
    if(a.phase!==2)continue
    const actor=units.get(a.casterIndex), potentialHero=ordinary(a.casterIndex)||a.casterIndex==null||a.casterIndex===0
    const release=releases.get(exactKey(a))
    const rowByTarget=new Map()
    for(const t of list(a.targets))if(sideOf(t.index)!=null&&sideOf(t.index)!==sideOf(a.casterIndex))
      add(rowByTarget,t.index,t)
    if(!rowByTarget.size)continue
    const normal=clear(a.actionParamType), retaliation=a.actionParamType===5
    const frameEligible=actor&&release&&timeOwned(a)&&older(release.raw,a)
    const targets=[], context=[]
    for(const [index,entries] of rowByTarget){
      const target=units.get(index), h=only(entries)
      const candidate=potentialHero&&ordinary(index)
      const positiveOrUnknown=entries.some(t=>{
        const explicitMiss=!clear(t.miss)
        return knownAmount(t.damage)&&t.damage>0 || Number.isFinite(t.damageDouble)&&t.damageDouble>0 ||
          (!explicitMiss&&!knownAmount(t.damage))
      })
      // Non-combat and ambiguous rows are never zeros. A retaliation line
      // is outside ordinary pressure only when both raw tags agree.
      if(retaliation&&h&&yes(h.attackBack)){
        if(frameEligible&&target&&knownAmount(h.damage)&&h.damage>0&&clear(h.miss))
          context.push({unit:target.id,amount:h.damage})
        continue
      }
      if(!positiveOrUnknown)continue
      if(!normal||!h||!clear(h.attackBack)||!clear(h.miss)||!knownAmount(h.damage)||h.damage===0||
          !frameEligible||!target){
        if(candidate)gap(a,a.casterIndex)
        continue
      }
      targets.push({unit:target.id,amount:h.damage})
      if(actor.kind==='hero'&&target.kind==='hero')scope[actor.side].push(a.time)
    }
    if(!targets.length&&!context.length)continue
    if(stamps.get(clockKey(a))?.length>1)counts.sharedPeriodicStamps++
    const base={at:a.time,order:a.order,actor:actor.id,action:release.frame.id}
    if(targets.length){
      counts.ordinary+=targets.length
      packetReceipts.push({...base,kind:'contact',id:'c'+a.order+'@'+a.time,targets,proof:'exact-direct-contact'})
    }
    if(context.length){
      counts.retaliation+=context.length
      packetReceipts.push({...base,kind:'context-contact',id:'x'+a.order+'@'+a.time,targets:context,
        proof:'exact-paired-retaliation-observation'})
    }
  }
  const bounds=scope.map(at=>at.length?at.reduce(([lo,hi],x)=>[Math.min(lo,x),Math.max(hi,x)],[Infinity,-Infinity]):null)
  // Same regular-vs-regular scope and shared observation envelope on both
  // sides. Independently unresolved candidate packets are carried as gaps.
  const lower=bounds.every(Boolean)?Math.max(...bounds.map(x=>x[0])):null
  const upper=bounds.every(Boolean)?Math.min(...bounds.map(x=>x[1])):null
  const coverage=report.droppedActions===0&&!counts.unplacedGap&&lower!=null&&lower<=upper
    ? [0,1].map(side=>({side,fromMs:lower,throughMs:upper,proof:'comparable-hero-direct',gaps:gaps[side]})):[]
  return { units:[...units.values()], frames:[...releases.values()].map(x=>x.frame).concat(packetReceipts),
    coverage,truncated:report.droppedActions>0,counts }
}

export function reportTurningPoints(report) {
  return scoreTurningPoints(projectReportTurningPoints(report))
}

// Separate evidence dimension: a material contributor's recorded activity
// changes while the match continues on both sides. This is possible context,
// never a determination of death or an increase of either side's damage share.
const ACTIVITY_HORIZONS=[5000,10000,15000]
const MAJOR_HERO_SHARE=0.30
const MIN_OTHER_HEROES=2
const sameKey=(a,b)=>a.anchor.unit===b.unit.id&&a.anchor.kind==='last-observed-received-hit'&&
  a.anchor.timeMs===b.lastObservedReceivedHit?.timeMs
const relation=(a,point)=>{
  const t=uint(a.time)?Math.sign(a.time-point.timeMs):null
  const o=uint(a.order)?Math.sign(a.order-point.order):null
  // Conflicting clocks are ambiguous/conservative. A strictly earlier
  // explicit wire order is sufficient for an untimed *prior* row.
  if(t===1||o===1)return 'possibly-later'
  if(t===-1||o===-1)return 'earlier'
  return t===0&&o===0?'same':'unknown'
}
function mainHeroFor(report,projection,side) {
  const members=projection.units.filter(u=>u.kind==='hero'&&u.side===side)
  if(members.length!==5)return null
  const ranked=members.map(u=>{
    const row=only(list(report.units).filter(h=>h.index===u.slot&&h.unitType===1&&h.heroId===u.heroId))
    const damage=row?.stat?.damage
    return {u,damage:Number.isFinite(damage)&&damage>=0?damage:null}
  }).sort((a,b)=>(b.damage??-1)-(a.damage??-1))
  if(ranked.some(h=>h.damage===null)||!(ranked[0].damage>ranked[1].damage))return null
  const total=ranked.reduce((n,h)=>n+h.damage,0), ratio=ranked[0].damage/total
  return total>0&&ratio>=MAJOR_HERO_SHARE?{unit:ranked[0].u,share:ratio}:null
}
const possiblyPositiveTarget=(a,focus)=>list(a.targets).some(t=>
  sideOf(t.index)!=null&&sideOf(t.index)!==focus.side&&(
    (knownAmount(t.damage)&&t.damage>0)||Number.isFinite(t.damageDouble)&&t.damageDouble>0||
      (!knownAmount(t.damage)&&clear(t.miss))))
function stillActiveInRaw(report,unit,release,hit) {
  for(const a of list(report.actions)){
    if(a.casterIndex!==unit.slot)continue
    if(a.phase===1){
      const t=relation(a,release)
      if(t!=='earlier'&&t!=='same')return true
    }
    // Even an ambiguous or retaliation-tagged outgoing positive packet can
    // defeat an inactivity interpretation. A late impact from an earlier
    // release that still precedes this *received* hit is kept distinct.
    if(a.phase===2&&(!list(a.targets).length||possiblyPositiveTarget(a,unit))&&relation(a,hit)!=='earlier')return true
  }
  return false
}
function mainActivity(report, projection, score, perspective) {
  if(projection.truncated||projection.coverage.length!==2)return []
  const byId=new Map(projection.units.map(u=>[u.id,u]))
  const releases=projection.frames.filter(a=>a.kind==='release'&&byId.get(a.actor)?.kind==='hero')
  const candidates=[]
  for(const side of [0,1]){
    const leader=mainHeroFor(report,projection,side)
    if(!leader)continue
    const f=score.facts.find(u=>u.unit.id===leader.unit.id)
    const release=f?.lastObservedRelease, incoming=f?.lastObservedReceivedHit
    if(!release||!incoming||incoming.timeMs<release.timeMs||incoming.timeMs-release.timeMs>ACTIVITY_HORIZONS[0]
      ||incoming.order<=release.order||stillActiveInRaw(report,f.unit,release,incoming))continue
    const x=score.candidates.find(c=>sameKey(c,f))
    if(x?.matched?.length!==ACTIVITY_HORIZONS.length||x.matched.some(w=>w.before.status!=='comparable'||w.after.status!=='comparable'))continue
    const windows=ACTIVITY_HORIZONS.map((span,i)=>{
      const lo=incoming.timeMs+i*ACTIVITY_HORIZONS[0], hi=incoming.timeMs+span
      const otherActors=[0,1].map(s=>new Set(releases.filter(r=>r.actor!==f.unit.id&&byId.get(r.actor).side===s
        &&lo<r.at&&r.at<=hi).map(r=>r.actor)).size)
      const before=releases.filter(r=>r.actor===f.unit.id&&incoming.timeMs-span<=r.at&&r.at<incoming.timeMs).length
      const after=releases.filter(r=>r.actor===f.unit.id&&incoming.timeMs<r.at&&r.at<=hi).length
      return {span,before,after,otherActors}
    })
    if(windows.some((w,i)=>w.before<2*(i+1)||w.after!==0||w.otherActors.some(n=>n<MIN_OTHER_HEROES)))continue
    const gorilla=score.facts.find(u=>u.unit.kind==='gorilla'&&u.unit.side===perspective)
    const gRelease=gorilla?.lastObservedRelease, gHit=gorilla?.lastObservedReceivedHit
    const related=gRelease&&gRelease.timeMs<=incoming.timeMs-ACTIVITY_HORIZONS[0]
      ? {releaseMs:gRelease.timeMs, receivedMs:gHit&&gHit.timeMs<incoming.timeMs?gHit.timeMs:null} : null
    candidates.push({kind:'hero-activity',timeMs:incoming.timeMs,side,hero:f.unit.slot,share:leader.share,
      releaseMs:release.timeMs,contactProvenance:incoming.provenance??'direct',windows,related,
      teamShiftSupported:x.status==='sustained-observed-shift'})
  }
  return candidates.sort((a,b)=>Number(a.side===perspective)-Number(b.side===perspective)||
    b.share-a.share||a.timeMs-b.timeMs)
}
function momentumView(c) {
  const slot=Number(c.anchor.unit.slice(1))
  return {kind:'momentum',timeMs:c.anchor.timeMs,hero:ordinary(slot)?slot:null,
    favorsSide:c.favorsSide,status:c.status, limits:c.limits??[],
    windows:c.matched.filter(w=>w.delta0Bp!==null).map(w=>({span:w.windowMs,
      before:(c.favorsSide===0?w.before.share0Bp:10000-w.before.share0Bp)/10000,
      after:(c.favorsSide===0?w.after.share0Bp:10000-w.after.share0Bp)/10000}))}
}
export function analysisTurningEvidence(report, preferredSide=0, { allowDirectional=true }={}) {
  const perspective=preferredSide===1?1:0
  const projection=projectReportTurningPoints(report), result=scoreTurningPoints(projection)
  // Ordinary multi-target releases remain observations. They are never
  // promoted here simply because their neighborhood might also show a shift.
  const sustained=result.turns.filter(x=>x.anchor.kind!=='multi-target-contact').map(momentumView)
  const possible=result.possiblePivots.filter(x=>x.anchor.kind!=='multi-target-contact').map(momentumView)
  const activity=mainActivity(report,projection,result,perspective)
  const chosen=[]
  for(const event of allowDirectional?[...sustained,...activity,...possible]:activity){
    if(chosen.every(x=>Math.abs(x.timeMs-event.timeMs)>=ACTIVITY_HORIZONS[0]))chosen.push(event)
    if(chosen.length===2)break
  }
  return chosen.sort((a,b)=>a.timeMs-b.timeMs)
}
