import test from 'node:test'
import assert from 'node:assert/strict'
import {scoreTurningPoints} from '../src/report-turning-points.mjs'

const AT=20000
const UNIT=[
  {id:'focus',slot:1,side:0,kind:'hero',heroId:50017},
  {id:'a',slot:2,side:0,kind:'hero',heroId:50004},
  {id:'a2',slot:3,side:0,kind:'hero',heroId:50005},
  {id:'b',slot:6,side:1,kind:'hero',heroId:50011},
  {id:'b2',slot:7,side:1,kind:'hero',heroId:50013},
  {id:'gor',slot:14,side:1,kind:'gorilla',heroId:800000},
  {id:'air',slot:11,side:0,kind:'drone',heroId:900000},
]
const DELIVERABLE_PROOF='comparable-hero-direct'
const coverage=(throughMs=40000)=>[0,1].map(side=>({side,fromMs:0,throughMs,proof:DELIVERABLE_PROOF}))
const fire=(id,at,actor,slot=0)=>({kind:'release',id,at,actor,skillId:555,order:at*20+slot,proof:'exact-addressed-release'})
const land=(id,at,actor,action,targets,slot=0)=>({kind:'contact',id,at,actor,action,targets,order:at*20+10+slot,proof:'exact-direct-contact'})
const demise=(id,at,unit,source,attribution)=>({kind:'defeat',id,at,unit,source,attribution,order:at*20+19,proof:'explicit-defeat-marker'})
const t=(unit,amount)=>({unit,amount})
const base=()=>({units:structuredClone(UNIT),frames:[],coverage:coverage()})
const hit=(case_,prefix,ms,shooter,target,amount)=>{
  case_.frames.push(fire(prefix,ms-1,shooter),land(prefix+'-p',ms,shooter,prefix,[t(target,amount)]))
}
const build=(pre=[[50,50],[50,50],[50,50]],post=[[20,80],[20,80],[20,80]])=>{
  const c=base(), both=[...pre,...post]
  const starts=[5000,10000,15000,20001,25001,30001]
  for(const [block,[v0,v1]] of both.entries()){
    for(const n of [0,1]){
      const when=starts[block]+900+1000*n
      hit(c,'ra-'+block+'-'+n,when,'a','b',v0)
      hit(c,'rb-'+block+'-'+n,when+30,'b','a',v1)
    }
  }
  c.frames.push(fire('focus-op',19300,'focus'),land('focus-shot',19500,'focus','focus-op',[t('b',14)]))
  hit(c,'point',AT,'b2','focus',60)
  return c
}
const atFocus=s=>s.candidates.find(x=>x.anchor.unit==='focus'&&x.anchor.kind==='last-observed-received-hit'&&x.anchor.timeMs===AT)
const actor=(s,id)=>s.facts.find(v=>v.unit.id===id)
const clone=c=>structuredClone(c)
const noTurns=s=>assert.equal(s.turns.length,0)

function receipt(){
  const analyzed=scoreTurningPoints(build())
  const x=atFocus(analyzed)
  const short=build();short.coverage=coverage(30499)
  const possible=atFocus(scoreTurningPoints(short))
  const flat=build(undefined,[[50,50],[50,50],[50,50]])
  flat.frames.find(r=>r.id==='point-p').targets=[t('focus',900000),t('a2',900000)]
  const neutral=scoreTurningPoints(flat)
  const unknown=build();unknown.coverage.pop()
  return {version:'warlog-turning-synthetic-v1',status:x.status,favorsSide:x.favorsSide,
    deltas:x.matched.map(a=>[a.windowMs,a.delta0Bp,a.before.distinctCasts,a.after.distinctCasts]),
    independentAfter:x.later.map(a=>[a.fromMs,a.throughMs,a.share0Bp]),
    focusRole:actor(analyzed,'focus').unit.role,defeat:actor(analyzed,'focus').defeat.status,
    lastRelease:actor(analyzed,'focus').lastObservedRelease.timeMs,
    lastOutgoing:actor(analyzed,'focus').lastObservedOutgoingHit.timeMs,
    lastReceived:actor(analyzed,'focus').lastObservedReceivedHit.timeMs,
    possible:{status:possible.status,limits:possible.limits},
    neutral:neutral.neutralHighlights.map(v=>[v.framing,v.targets.length]),
    noEvidence:atFocus(scoreTurningPoints(unknown)).status}
}
if(process.argv.includes('--receipt')) console.log(JSON.stringify(receipt()))
else{
  test('exact ongoing response shifts at three sizes with equal matched spans and separate after blocks',()=>{
    const result=scoreTurningPoints(build()), x=atFocus(result), f=actor(result,'focus')
    assert.equal(x.status,'sustained-observed-shift')
    assert.equal(x.favorsSide,1)
    assert.equal(x.matched.length,3)
    for(const w of x.matched){
      assert.equal(w.before.throughMs-w.before.fromMs+1,w.windowMs)
      assert.equal(w.after.throughMs-w.after.fromMs+1,w.windowMs)
      assert.equal(w.before.throughMs,AT-1)
      assert.equal(w.after.fromMs,AT+1)
      assert(w.delta0Bp<0)
    }
    assert.deepEqual(x.later.map(v=>[v.fromMs,v.throughMs,v.share0Bp]),[[20001,25000,2000],[25001,30000,2000],[30001,35000,2000]])
    assert.deepEqual(f.unit.role,'dva')
    assert.deepEqual([f.lastObservedRelease.timeMs,f.lastObservedOutgoingHit.timeMs,f.lastObservedReceivedHit.timeMs],[19300,19500,AT])
    assert.equal(f.defeat.status,'not-established')
    assert.equal(result.neutralHighlights.length,0)
    assert(result.turns.length>0&&result.turns.length+result.possiblePivots.length<=2)
  })
  test('the paired comparison flips sign when sides are mirrored',()=>{
    const c=build()
    for(const u of c.units){
      const team=u.side;u.side=1-team
      u.slot+=team===0?(u.kind==='hero'?5:1):(u.kind==='hero'?-5:-1)
    }
    const a=atFocus(scoreTurningPoints(build())), b=atFocus(scoreTurningPoints(c))
    assert.equal(b.status,a.status)
    assert.equal(b.favorsSide,0)
    assert.deepEqual(b.matched.map(w=>w.delta0Bp),a.matched.map(w=>-w.delta0Bp))
  })
  test('a large isolated AoE remains a neutral highlight, even with multiple targets',()=>{
    const c=build(undefined,[[50,50],[50,50],[50,50]])
    c.frames.find(r=>r.id==='point-p').targets=[t('focus',900000),t('a2',900000)]
    const s=scoreTurningPoints(c);noTurns(s)
    assert.equal(s.possiblePivots.length,0)
    assert.equal(s.neutralHighlights.length,1)
    assert.equal(s.neutralHighlights[0].framing,'observation-not-turning-point')
    assert.deepEqual(s.neutralHighlights[0].targets,['a2','focus'])
    const x=s.candidates.find(z=>z.anchor.kind==='multi-target-contact')
    assert.notEqual(x.status,'sustained-observed-shift')
    assert(s.candidates.some(w=>w.status==='shift-depends-on-one-release'))
    assert(x.matched.every(w=>w.before.damage?.[1]<900000 && w.after.damage?.[1]<900000))
  })
  test('a short burst can pass the overlapping averages without passing independent later blocks',()=>{
    const c=build(undefined,[[20,2000],[50,50],[50,50]])
    const x=atFocus(scoreTurningPoints(c))
    assert(x.matched.every(w=>w.delta0Bp<-1600))
    assert.equal(x.status,'possible-observed-pivot')
    assert.deepEqual(x.limits,['disjoint-later-block-mixed'])
  })
  test('a clear shift underway before the anchor does not get assigned to the anchor',()=>{
    const c=build([[50,50],[50,50],[28,72]],[[5,95],[5,95],[5,95]])
    const x=atFocus(scoreTurningPoints(c))
    assert.equal(x.status,'shift-already-started-before-anchor')
  })
  test('two consistent covered windows support a possible pivot while the longer horizon is censored',()=>{
    const c=build();c.coverage=coverage(30499)
    const s=scoreTurningPoints(c),x=atFocus(s);noTurns(s)
    assert.equal(x.status,'possible-observed-pivot')
    assert.equal(x.matchedHorizonCount,2)
    assert.deepEqual(x.limits,['matched-horizon-incomplete','disjoint-later-block-incomplete'])
    assert(s.possiblePivots.length>0)
    assert.equal(s.neutralHighlights.length,0)
  })
  test('sparse disjoint support is a labelled possible pivot, not a confirmed continuation',()=>{
    const c=build()
    c.frames=c.frames.filter(f=>!['ra-5-1','ra-5-1-p','rb-5-1','rb-5-1-p'].includes(f.id))
    hit(c,'extra-a',23000,'a','b',20)
    hit(c,'extra-b',23100,'b','a',80)
    const x=atFocus(scoreTurningPoints(c))
    assert.equal(x.status,'possible-observed-pivot')
    assert.equal(x.matchedHorizonCount,3)
    assert.deepEqual(x.limits,['disjoint-later-block-incomplete'])
  })
  test('contradictory balanced evidence in an aggregate horizon does not qualify as possible',()=>{
    const c=build(undefined,[[80,20],[10,90],[10,90]])
    const x=atFocus(scoreTurningPoints(c))
    assert(x.matched[0].delta0Bp>0 && x.matched[2].delta0Bp<0)
    assert.equal(x.status,'small-or-mixed')
  })
  test('near-end censoring keeps the 5 s window but declines the wider pair',()=>{
    const c=build();c.coverage=coverage(25999)
    const s=scoreTurningPoints(c), x=atFocus(s)
    assert.equal(x.matched[0].after.status,'comparable')
    assert.equal(x.matched[1].after.status,'censored')
    assert.equal(x.matched[2].after.status,'censored')
    assert.equal(x.status,'insufficient-comparable-windows')
    assert.equal(actor(s,'focus').lastObservedReceivedHit.timeMs,AT)
  })
  test('truncated stream can support a last verified observation but not a shift',()=>{
    const c=build();c.truncated=true
    const s=scoreTurningPoints(c);noTurns(s)
    assert.equal(atFocus(s).matched[0].before.status,'truncated')
    assert.equal(actor(s,'focus').lastObservedReceivedHit.timeMs,AT)
    assert.equal(actor(s,'focus').defeat.status,'not-established')
  })
  test('never quietly assumes matching coverage or fills a missing side with zero',()=>{
    const c=build();c.coverage.pop()
    const s=scoreTurningPoints(c);noTurns(s)
    assert.equal(atFocus(s).matched[0].after.status,'unknown-coverage')
    const blank=build();blank.frames=blank.frames.filter(f=>f.actor!=='b'||f.at<AT)
    const x=atFocus(scoreTurningPoints(blank))
    assert.equal(x.matched[0].after.status,'too-few-distinct-casts')
    assert.equal(x.matched[0].after.damage,undefined)
  })
  test('a known coverage hole and an unplaced direct hit are barriers, not missing-zero adjustments',()=>{
    const c=build();c.coverage[1].gaps=[{fromMs:24500,throughMs:24600}]
    assert.equal(atFocus(scoreTurningPoints(c)).matched[0].after.status,'ambiguous-coverage')
    const d=build();d.frames.push({kind:'contact',actor:'a',id:'unplaced'})
    assert.equal(atFocus(scoreTurningPoints(d)).matched[1].before.status,'ambiguous-coverage')
  })
  test('single-packet duplicate addresses are unconfirmed, a separately ordered P2 is not a duplicate',()=>{
    const c=build(), g=c.frames.find(f=>f.id==='ra-3-0-p')
    g.targets=[t('b',10),t('b',30),t('b2',5)]
    let s=scoreTurningPoints(c)
    assert.equal(s.issues['unresolved-direct-target'],1)
    assert.equal(atFocus(s).matched[0].after.status,'ambiguous-coverage')
    assert(!s.neutralHighlights.some(h=>h.targets.includes('b2')&&h.targets.includes('b')))
    const d=build(), d0=d.frames.find(f=>f.id==='ra-3-0-p')
    d.frames.push(land('separate',d0.at,'a',d0.action,[t('b',9)],1))
    s=scoreTurningPoints(d)
    const block=atFocus(s).matched[0].after
    assert.deepEqual(block.damage,[49,160])
    assert.deepEqual(block.distinctCasts,[2,2])
  })
  test('same clock and same order across distinct frames is an abstention',()=>{
    const c=build(), old=c.frames.find(f=>f.id==='point-p')
    c.frames.push({...old,id:'tied',targets:[t('a2',3)]})
    const s=scoreTurningPoints(c)
    assert.equal(actor(s,'focus').lastObservedReceivedHit,null)
    assert.equal(s.issues['unresolved-direct-frame'],2)
    assert.equal(actor(s,'focus').defeat.status,'not-established')
  })
  test('a same-ms or later arbitrary hit does not turn an explicit defeat into a named kill',()=>{
    const c=build()
    c.frames.push(demise('death',AT,'focus','b2',null))
    let f=actor(scoreTurningPoints(c),'focus')
    assert.equal(f.defeat.status,'explicit')
    assert.equal(f.defeat.source,null)
    assert.equal(f.defeat.attribution,'not-established')
    c.frames.at(-1).attribution='explicit-opposing-source'
    f=actor(scoreTurningPoints(c),'focus')
    assert.equal(f.defeat.source,'b2')
    c.frames.at(-1).source='a'
    f=actor(scoreTurningPoints(c),'focus')
    assert.equal(f.defeat.source,null)
  })
  test('end HP, despawn or a suggestive marker do not supply a kill event',()=>{
    const c=build()
    c.units[0].hpAfter=0
    c.frames.push({kind:'defeat',id:'unverified',at:20100,order:402019,unit:'focus',source:'b',
      proof:'despawn-or-hp-fallback'})
    const s=scoreTurningPoints(c)
    assert.equal(actor(s,'focus').defeat.status,'not-established')
    assert.equal(s.issues['unresolved-defeat'],1)
  })
  test('a late impact in flight is compatible with a defeat, a later release makes it ambiguous',()=>{
    const c=build()
    c.frames.push(demise('death',19400,'focus','b2',null))
    let f=actor(scoreTurningPoints(c),'focus')
    assert.equal(f.defeat.status,'explicit')
    assert.equal(f.lastObservedOutgoingHit.timeMs,19500)
    c.frames.push(fire('post-death',20400,'focus'))
    f=actor(scoreTurningPoints(c),'focus')
    assert.equal(f.defeat.status,'ambiguous')
  })
  test('DVA, regular heroes, Gorilla and drone are typed; support attacks never pollute hero-pair denominators',()=>{
    const c=build()
    const before=atFocus(scoreTurningPoints(c)).matched
    hit(c,'gw',21800,'gor','a',900000)
    hit(c,'drone',23500,'air','gor',800000)
    const s=scoreTurningPoints(c)
    assert.deepEqual(atFocus(s).matched,before)
    assert.equal(actor(s,'focus').unit.role,'dva')
    assert.equal(actor(s,'a').unit.role,'hero')
    assert.equal(actor(s,'gor').unit.role,'gorilla')
    assert.equal(actor(s,'air').unit.role,'drone')
    assert.equal(actor(s,'gor').lastObservedOutgoingHit.timeMs,21800)
    assert.equal(actor(s,'gor').lastObservedReceivedHit.timeMs,23500)
    c.units[5].kind='hero'
    assert.equal(actor(scoreTurningPoints(c),'gor'),undefined)
  })
  test('unresolved recycled slots are not rebound by a name or numerical skill',()=>{
    const c=build()
    c.units.push({...c.units[0],id:'second-focus'})
    assert.equal(actor(scoreTurningPoints(c),'focus'),undefined)
    c.units.at(-1).id=null
    assert.equal(actor(scoreTurningPoints(c),'focus'),undefined)
    const d=build()
    d.units[0].heroId=50018
    d.units[0].name='DVA'
    assert.equal(actor(scoreTurningPoints(d),'focus').unit.role,'hero')
  })
  test('the whole anchor cast remains outside both arms even if a later packet lands well after it',()=>{
    const c=build(), x=atFocus(scoreTurningPoints(c)).matched
    c.frames.push(land('same-cast-late',21300,'b2','point',[t('a2',1000000)]))
    const after=atFocus(scoreTurningPoints(c)).matched
    assert.deepEqual(after,x)
  })
  test('exact boundaries are symmetric and no processing depends on input order',()=>{
    const c=build()
    hit(c,'edge-before',15000,'a','b',11)
    hit(c,'edge-after',25000,'b','a',13)
    const data=scoreTurningPoints(c), x=atFocus(data)
    assert.equal(x.matched[0].before.damage[0],125)
    assert.equal(x.matched[0].after.damage[1],173)
    const shuffled=clone(c);shuffled.units.reverse();shuffled.frames.reverse();shuffled.coverage.reverse()
    assert.deepEqual(scoreTurningPoints(shuffled),data)
  })
}
