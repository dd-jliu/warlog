// Read-only evidence scorer for one PvP report, independent of the simulator.
// Inputs are already normalized and attested by a local decoder adapter.
const SPANS=[5000,10000,15000]
const MIN_SHIFT=[1600,1200,1000] // basis points; conservative UI gates, not fit estimates
const MIN_PERSISTENCE=800
const CASTS_PER_SIDE_PER_BLOCK=2
const natural=n=>Number.isSafeInteger(n)&&n>=0
const name=k=>typeof k==='string'&&k.length>0&&k.length<=120
const singleton=xs=>xs?.length===1?xs[0]:null
const cohortSide=n=>n===0||n===1
const strictClock=(a,b)=>a.at<=b.at&&a.order<b.order
const lexical=(a,b)=>(a<b?-1:a>b?1:0)
const ordered=(a,b)=>a.at-b.at||a.order-b.order||lexical(a.id,b.id)
const array=xs=>Array.isArray(xs)?xs:[]
const append=(m,key,value)=>{ if(!m.has(key))m.set(key,[]);m.get(key).push(value) }
const group=(xs,fn)=>{const m=new Map();for(const x of xs)append(m,fn(x),x);return m}
const stamp=f=>f.at+'/'+f.order
const basis=n=>Math.round(n*10000)
const rightAmount=n=>Number.isSafeInteger(n)&&n>=0&&n<=0x7fffffff

function actorsFrom(input) {
  const candidates=array(input).filter(u=>u&&natural(u.slot))
  const ids=group(candidates.filter(u=>name(u.id)),u=>u.id), slots=group(candidates,u=>u.slot), out=new Map()
  for(const u of candidates){
    if(ids.get(u.id)?.length!==1||slots.get(u.slot).length!==1||!cohortSide(u.side)||
       !natural(u.heroId)||u.heroId===0)continue
    const hero=u.kind==='hero'&&u.slot>=1+5*u.side&&u.slot<=5+5*u.side
    const support=u.kind==='gorilla'&&u.slot===13+u.side||u.kind==='drone'&&u.slot===11+u.side
    if(!hero&&!support)continue
    // Do not infer a DVA or Gorilla from a name, skill number or slot alone.
    out.set(u.id,{id:u.id,slot:u.slot,side:u.side,kind:u.kind,
      role:hero&&u.heroId===50017?'dva':u.kind,heroId:u.heroId})
  }
  return new Map([...out].sort((a,b)=>a[1].slot-b[1].slot))
}

function readProjection(input, roster) {
  const all=array(input.frames).filter(Boolean)
  const ids=group(all,f=>f.id), clocks=group(all.filter(f=>natural(f.at)&&natural(f.order)),stamp)
  const valid=f=>name(f.id)&&natural(f.at)&&natural(f.order)&&ids.get(f.id)?.length===1&&clocks.get(stamp(f))?.length===1
  const releases=new Map(), contacts=[], contextContacts=[], deaths=[], gaps=[], notes={}
  const note=label=>{notes[label]=(notes[label]??0)+1}
  // A known-invalid eligible hit is not a recorded zero. Localize the gap
  // only when its class, time and side can themselves be attested.
  const gap=(f,why,side=null)=>{gaps.push({at:natural(f.at)?f.at:null,side});note(why)}
  for(const f of all.filter(f=>f.kind==='release')){
    if(!valid(f)||f.proof!=='exact-addressed-release'||!roster.has(f.actor)){
      note('unresolved-release');continue
    }
    releases.set(f.id,{id:f.id,at:f.at,order:f.order,actor:f.actor,skillId:natural(f.skillId)&&f.skillId>0?f.skillId:null})
  }
  for(const f of all.filter(f=>f.kind==='contact'||f.kind==='context-contact')){
    const context=f.kind==='context-contact'
    const actor=roster.get(f.actor), issued=releases.get(f.action)
    const maybeHero=actor==null||actor.kind==='hero'
    if(!valid(f)||f.proof!==(context?'exact-paired-retaliation-observation':'exact-direct-contact')||!actor||!issued||issued.actor!==f.actor||
       !strictClock(issued,f)||!Array.isArray(f.targets)||!f.targets.length){
      if(maybeHero&&!context)gap(f,'unresolved-direct-frame',actor?.side??null)
      else note('unresolved-excluded-direct-frame')
      continue
    }
    const addresses=group(f.targets,t=>t?.unit)
    for(const entries of addresses.values()){
      const t=singleton(entries), target=roster.get(entries[0]?.unit)
      if(!t||!target||!rightAmount(t.amount)||target.side===actor.side){
        if(maybeHero&&!context&&(!target||target.kind==='hero'))gap(f,'unresolved-direct-target',actor.side)
        else note('unresolved-excluded-direct-target')
        continue
      }
      if(t.amount===0)continue // Explicit typed zero is not a landed positive contact.
      (context?contextContacts:contacts).push({id:f.id,at:f.at,order:f.order,actor:f.actor,target:t.unit,action:f.action,
        amount:t.amount,heroPair:actor.kind==='hero'&&target.kind==='hero', side:actor.side,
        ...(context?{provenance:'retaliation'}:{})})
    }
  }
  for(const f of all.filter(f=>f.kind==='defeat')){
    const target=roster.get(f.unit), source=roster.get(f.source)
    if(!valid(f)||f.proof!=='explicit-defeat-marker'||!target){note('unresolved-defeat');continue}
    const sourceId=f.attribution==='explicit-opposing-source'&&source&&source.side!==target.side?source.id:null
    deaths.push({id:f.id,at:f.at,order:f.order,unit:f.unit,source:sourceId})
  }
  contacts.sort((a,b)=>ordered(a,b)||lexical(a.target,b.target))
  return {releases, contacts, contextContacts, deaths, gaps, issues:Object.fromEntries(Object.entries(notes).sort(([a],[b])=>lexical(a,b)))}
}
const timeFact=f=>f?{timeMs:f.at,order:f.order,frame:f.id,...(f.provenance?{provenance:f.provenance}:{})}:null

function observations(projection, roster) {
  const own=group([...projection.releases.values()].sort(ordered),r=>r.actor)
  const allContacts=projection.contacts.concat(projection.contextContacts).sort((a,b)=>ordered(a,b)||lexical(a.target,b.target))
  const out=group(allContacts,c=>c.actor), received=group(allContacts,c=>c.target)
  const defeats=group(projection.deaths,d=>d.unit)
  return [...roster.values()].map(unit=>{
    const released=array(own.get(unit.id)), latest= released.at(-1), outgoing=out.get(unit.id)?.at(-1), incoming=received.get(unit.id)?.at(-1)
    const d=singleton(defeats.get(unit.id))
    // A delayed hit may land after the actor's explicit defeat: only a later
    // addressed release by the same typed instance defeats this interpretation.
    const conflict=(defeats.get(unit.id)?.length??0)>1||Boolean(d&&released.some(r=>r.at>d.at||strictClock(d,r)))
    return {unit, lastObservedRelease:timeFact(latest), lastObservedOutgoingHit:timeFact(outgoing),
      lastObservedReceivedHit:timeFact(incoming),
      defeat:conflict?{status:'ambiguous'}:d?{status:'explicit',...timeFact(d),
        attribution:d.source?'explicit-opposing-source':'not-established',source:d.source}:{status:'not-established'}}
  })
}

function areaAnchors(p) {
  const collected=group(p.contacts.filter(h=>h.heroPair),h=>h.action)
  const candidates=[]
  for(const hits of collected.values()){
    const targets=[...new Set(hits.map(h=>h.target))].sort(lexical)
    if(targets.length<2)continue
    const first=hits[0],release=p.releases.get(first.action)
    candidates.push({kind:'multi-target-contact', unit:release.actor, timeMs:first.at, order:first.order,
      frame:first.id, excludeAction:first.action, skillId:release.skillId, targets,
      amount:hits.reduce((n,h)=>n+h.amount,0),side:first.side})
  }
  // Evaluate three qualifying multi-target releases per side; not a search
  // through hundreds of near-identical casts for a flattering breakpoint.
  candidates.sort((a,b)=>b.amount-a.amount||a.timeMs-b.timeMs||lexical(a.frame,b.frame))
  return [0,1].flatMap(side=>candidates.filter(a=>a.side===side).slice(0,3))
}
function candidateAnchors(facts, p, area) {
  const directByFrame=group(p.contacts.concat(p.contextContacts),c=>c.id)
  return [...facts.filter(x=>x.unit.kind!=='drone').flatMap(f=>{
    const a=f.defeat.status==='explicit'?{...f.defeat,kind:'explicit-defeat'}:null
    const b=f.lastObservedReceivedHit?{...f.lastObservedReceivedHit,kind:'last-observed-received-hit',
      excludeAction:directByFrame.get(f.lastObservedReceivedHit.frame)[0].action}:null
    const c=f.lastObservedRelease?{...f.lastObservedRelease,kind:'last-observed-release',
      excludeAction:f.lastObservedRelease.frame}:null
    return [a,b,c].filter(Boolean).map(x=>({...x,unit:f.unit.id}))
  }),...area].sort((a,b)=>a.timeMs-b.timeMs||a.order-b.order||lexical(a.kind,b.kind)||lexical(a.unit,b.unit))
}

const inBand=(time,lo,hi)=>lo<=time&&time<=hi
function coverageFor(input, p) {
  const sides=group(array(input.coverage).filter(e=>e&&cohortSide(e.side)),e=>e.side)
  return (lo,hi)=>{
    if(input.truncated===true)return 'truncated'
    if(lo<0)return 'censored'
    const facts=[0,1].map(s=>singleton(sides.get(s)))
    if(facts.some(f=>!f||f.proof!=='comparable-hero-direct'||!natural(f.fromMs)||
        !natural(f.throughMs)||f.fromMs>f.throughMs))return 'unknown-coverage'
    if(facts.some(f=>lo<f.fromMs||hi>f.throughMs))return 'censored'
    if(facts.some(c=>c.gaps!=null&&!Array.isArray(c.gaps)))return 'unknown-gap'
    const holes=facts.flatMap(c=>array(c.gaps))
    if(holes.some(h=>!h||!natural(h.fromMs)||!natural(h.throughMs)||h.fromMs>h.throughMs))return 'unknown-gap'
    if(holes.some(h=>h.fromMs<=hi&&h.throughMs>=lo)||p.gaps.some(h=>h.at==null||inBand(h.at,lo,hi)))return 'ambiguous-coverage'
    return 'comparable'
  }
}

function reader(projection, certify, anchor){
  const tally=projection.contacts.filter(h=>h.heroPair&&h.action!==anchor.excludeAction)
  const at=(lo,hi)=>{
    const status=certify(lo,hi)
    if(status!=='comparable')return {fromMs:lo,throughMs:hi,status}
    const damage=[0,0], releases=[new Set(),new Set()]
    for(const h of tally)if(inBand(h.at,lo,hi)){
      damage[h.side]+=h.amount;releases[h.side].add(h.action)
    }
    const distinctCasts=releases.map(x=>x.size), total=damage[0]+damage[1]
    if(!Number.isSafeInteger(total))return {fromMs:lo,throughMs:hi,status:'amount-out-of-range'}
    const needed=CASTS_PER_SIDE_PER_BLOCK*Math.ceil((hi-lo+1)/5000)
    if(!total||distinctCasts.some(x=>x<needed)){
      return {fromMs:lo,throughMs:hi,status:'too-few-distinct-casts',distinctCasts}
    }
    return {fromMs:lo,throughMs:hi,status,damage,distinctCasts,share0Bp:basis(damage[0]/total)}
  }
  const t=anchor.timeMs
  // The anchor millisecond is excluded from BOTH arms. At integer-ms
  // resolution there are exactly n ms on each side, even for boundary hits.
  const matched=SPANS.map(n=>{
    const before=at(t-n,t-1), after=at(t+1,t+n)
    return {windowMs:n,before,after,delta0Bp:before.status==='comparable'&&after.status==='comparable'?after.share0Bp-before.share0Bp:null}
  })
  const earlier=at(t-15000,t-5001)
  const later=SPANS.map((n,i)=>at(t+1+5000*i,t+n))
  // Check that neither an unrelated giant hit nor one multi-pulse release
  // is responsible for both nested averages around another event.
  function removeOne(w, direction) {
    const losses=new Map()
    for(const h of tally){
      const inBefore=inBand(h.at,w.before.fromMs,w.before.throughMs)
      const inAfter=inBand(h.at,w.after.fromMs,w.after.throughMs)
      if(!inBefore&&!inAfter)continue
      const x=losses.get(h.action)??{side:h.side,before:0,after:0}
      x[inBefore?'before':'after']+=h.amount
      losses.set(h.action,x)
    }
    const without=(damage,side,n)=>{
      const total=damage[0]+damage[1]-n
      return total>0?basis((damage[0]-(side===0?n:0))/total):null
    }
    let lower=direction*w.delta0Bp
    for(const x of losses.values()){
      const before=without(w.before.damage,x.side,x.before),after=without(w.after.damage,x.side,x.after)
      lower=Math.min(lower,before===null||after===null?0:direction*(after-before))
    }
    return lower
  }
  return {matched,earlier,later,removeOne}
}
function assess(anchor, p, coverage) {
  const {matched,earlier,later,removeOne}=reader(p,coverage,anchor)
  const evidence={matched,earlier,later}
  const tested=matched.flatMap((w,i)=>w.delta0Bp===null?[]:[{d:w.delta0Bp,i}])
  const result={anchor,...evidence,status:'insufficient-comparable-windows',favorsSide:null}
  // A single short window cannot distinguish a reversion from a lasting shift.
  if(tested.length<2||!tested.some(x=>x.i>=1))return result
  const direction=Math.sign(tested.at(-1).d)
  if(!direction||tested.some(x=>direction*x.d<MIN_SHIFT[x.i]))return {...result,status:'small-or-mixed'}
  const near=matched[0].before
  const priorCompared=earlier.status==='comparable'&&near.status==='comparable'
  if(priorCompared&&direction*(near.share0Bp-earlier.share0Bp)>=MIN_PERSISTENCE){
    return {...result,status:'shift-already-started-before-anchor'}
  }
  const robustShiftBp=tested.map(x=>removeOne(matched[x.i],direction))
  if(robustShiftBp.some(d=>d<MIN_PERSISTENCE))return {...result,status:'shift-depends-on-one-release',robustShiftBp}
  const limits=[]
  if(tested.length!==3)limits.push('matched-horizon-incomplete')
  if(!priorCompared)limits.push('earlier-context-not-comparable')
  if(later.some(w=>w.status!=='comparable'))limits.push('disjoint-later-block-incomplete')
  if(earlier.status==='comparable'&&later.some(w=>w.status==='comparable'&&
      direction*(w.share0Bp-earlier.share0Bp)<MIN_PERSISTENCE))limits.push('disjoint-later-block-mixed')
  return {...result,status:limits.length?'possible-observed-pivot':'sustained-observed-shift',
    limits,robustShiftBp,matchedHorizonCount:tested.length,favorsSide:direction===1?0:1,
    minimumShiftBp:Math.min(...tested.map(x=>direction*x.d))}
}

const strength={'explicit-defeat':0,'last-observed-received-hit':1,'last-observed-release':2,'multi-target-contact':3}
const spaced=(rows,getTime)=>{
  const chosen=[]
  for(const item of rows){
    if(chosen.every(x=>Math.abs(getTime(x)-getTime(item))>=5000))chosen.push(item)
    if(chosen.length===2)break
  }
  return chosen
}
export function scoreTurningPoints(input={}){
  const roster=actorsFrom(input.units), p=readProjection(input,roster)
  const facts=observations(p,roster), area=areaAnchors(p), coverage=coverageFor(input,p)
  const candidates=candidateAnchors(facts,p,area).map(a=>assess(a,p,coverage))
  const sorted=(a,b)=>b.matchedHorizonCount-a.matchedHorizonCount||
    b.minimumShiftBp-a.minimumShiftBp||strength[a.anchor.kind]-strength[b.anchor.kind]||
    a.anchor.timeMs-b.anchor.timeMs||lexical(a.anchor.unit,b.anchor.unit)
  const strong=candidates.filter(r=>r.status==='sustained-observed-shift').sort(sorted)
  const possible=candidates.filter(r=>r.status==='possible-observed-pivot').sort(sorted)
  const featured=spaced([...strong,...possible],x=>x.anchor.timeMs).sort((a,b)=>a.anchor.timeMs-b.anchor.timeMs)
  const turns=featured.filter(r=>r.status==='sustained-observed-shift')
  const possiblePivots=featured.filter(r=>r.status==='possible-observed-pivot')
  const neutralHighlights=featured.length?[]:spaced([...area].sort((a,b)=>b.amount-a.amount||
    a.timeMs-b.timeMs||lexical(a.frame,b.frame)),x=>x.timeMs)
    .map(x=>({kind:x.kind,framing:'observation-not-turning-point',actor:x.unit,skillId:x.skillId,
      timeMs:x.timeMs,targets:x.targets}))
  return {scope:'verified-regular-hero-direct-contacts-only',
    facts,turns,possiblePivots,neutralHighlights,candidates,issues:p.issues}
}
