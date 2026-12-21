import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { buildAlpha17Plan,serializeAlpha17Plan,serializeAlpha17Queue,validateAlpha17Shard } from '../scripts/alpha17-skill-gap-manifest.mjs'
import { heroSkills } from '../src/dict/heroskills.js'
import { v41BasicStarCandidates } from '../src/sim41-basic-star-rules.js'

const folder=new URL('../docs/v41-alpha17/',import.meta.url)
const file=p=>readFileSync(new URL(p,folder),'utf8')
const sizes=[
 [50006,12,42],[50007,11,46],[50008,10,40],[50009,9,39],[50010,11,46],[50013,11,46],
 [50014,10,45],[50015,10,40],[50016,10,55],[50017,10,55],[50018,9,39],[50019,13,43],
 [50020,12,42],[50021,11,46],[50022,11,46],[50026,4,24],[50027,4,24]
]
const sh=['a','b','c','d'].flatMap(c=>validateAlpha17Shard(c,JSON.parse(file('skills-'+c+'.json'))))

test('fixed source has exactly 168 owner/group keys with all 718 complete unmutated compact definitions',()=>{
 const p=buildAlpha17Plan(sh)
 const actual=Map.groupBy(p.groups,g=>g.heroId)
 assert.deepEqual([...actual].map(([hero,groups])=>[hero,groups.length,groups.reduce((n,g)=>n+g.variants.length,0)]),sizes)
 assert.equal(p.definitionSha256,'7eb98f704628a3ec9be198d800e61074cd4a4d5a4b7d21ba7d7abdd966682c89')
 for(const g of p.groups){
   assert.deepEqual(g.variants.map(s=>s.compact),heroSkills[g.heroId].skills.filter(s=>(s.g??s.id)===g.groupId))
   assert.ok(g.assessment.length)
 }
 assert.equal(p.counts.variants,718)
})

test('inert and unread native model paths do not become evidence of actual implementation or estimate overlap',()=>{
 const p=buildAlpha17Plan()
 assert.deepEqual([p.counts.nativeSchedules,p.counts.nativeInert,p.counts.nativeWritesWithoutReader,p.counts.noNativeGroups],
   [87,13,5,88])
 assert.equal(p.counts.unclassifiedGroups,168)
 assert.equal(p.counts.variantsNotExplicitlyReviewed,718)
 const variants=p.groups.flatMap(g=>g.variants.map(v=>[g.heroId,v]))
 const estimated=variants.filter(([,v])=>v.alphaBasicEstimate)
 assert.equal(estimated.length,38)
 assert.ok(estimated.every(([,v])=>!v.v4.payload))
 assert.deepEqual(estimated.map(([g,v])=>g+':'+v.skillId).sort(),
   v41BasicStarCandidates().map(x=>x.heroId+':'+x.skillId).sort())
 const unrelated=p.groups.find(g=>g.heroId===50019&&g.groupId===501960)
 assert.ok(unrelated.assessment.some(a=>a.origin==='unclassified-queue'&&a.status==='needs-evidence'))
 const adam=p.groups.find(g=>g.heroId===50022&&g.groupId===502250)
 assert.deepEqual(adam.assessment.filter(a=>a.origin==='released-scope').map(a=>a.id),
   ['adam-ew-missile-front','adam-team-defense-window'])
})

test('shard and exact variant guards reject foreign entries, duplicate owners, and unjustified duplicate suppression',()=>{
 const assessment={status:'needs-evidence',scope:'Acceptance branch',reason:'No valid evidence',next:'Check controls',variantIds:[501755]}
 const good={heroId:50017,groupId:501750,assessment:[assessment]}
 const reviewed=buildAlpha17Plan([good])
 const exact=reviewed.groups.find(g=>g.groupId===501750)
 assert.equal(exact.review.group,'assessed-scope')
 assert.ok(!exact.review.variantsNotExplicitlyReviewed.includes(501755))
 assert.ok(exact.review.variantsNotExplicitlyReviewed.includes(501754))
 assert.ok(exact.assessment.some(a=>a.origin==='variant-review-queue'&&a.variantIds.includes(501754)))
 assert.throws(()=>buildAlpha17Plan([good,good]),/same family/)
 assert.throws(()=>validateAlpha17Shard('a',[good]),/outside assigned shard/)
 assert.throws(()=>buildAlpha17Plan([{...good,assessment:[{...assessment,origin:'released-scope'}]}]),/origin is assigned/)
 assert.throws(()=>buildAlpha17Plan([{...good,heroId:50027}]),/out-of-scope/)
 assert.throws(()=>buildAlpha17Plan([{...good,assessment:[{...assessment,variantIds:[150017]}]}]),/Foreign/)
 assert.throws(()=>buildAlpha17Plan([{...good,assessment:[{...assessment,status:'duplicate-confirmed'}]}]),/Duplicate requires/)
})

test('manifest facts match the reviewed exact variant assessments',()=>{
 const {groups,...header}=buildAlpha17Plan(sh)
 assert.equal(header.counts.variantsNotExplicitlyReviewed,0)
 const facts={...header,groups:groups.map(g=>({...g,
   variants:g.variants.map(({names,...variant})=>variant),
   assessment:g.assessment.map(({scope,reason,next,...entry})=>entry)}))}
 assert.equal(createHash('sha256').update(JSON.stringify(facts)).digest('hex'),
   'bfe9451ff65710ca037c41c586f4f4721c5f2663890e2b2a79235138a18337f7')
})

test('generated documents use English display names and no Han-script prose',()=>{
 const p=buildAlpha17Plan(sh)
 for(const g of p.groups){
   for(const v of g.variants){
     assert.deepEqual(Object.keys(v.names),['en'])
     assert.ok(v.names.en.trim())
   }
 }
 const doc=serializeAlpha17Queue(p)
 assert.match(doc,/^# V4\.1 Alpha: Skill Work Queue for 17 Heroes/)
 assert.match(doc,/\| Skill family \| Variant definitions \| Current reachable paths \| Gap or next validation step \|/)
 assert.doesNotMatch(serializeAlpha17Plan(p),/\p{Script=Han}/u)
 assert.doesNotMatch(doc,/\p{Script=Han}/u)
})

test('round trip all specialist-owned groups and the checked-in JSON and readable execution queue',()=>{
 const p=buildAlpha17Plan(sh)
 assert.equal(p.counts.specialistReviewedGroups,168)
 assert.equal(p.counts.unclassifiedGroups,0)
 for(const g of p.groups){
    const checked=new Set(g.assessment.filter(a=>a.origin==='review').flatMap(a=>a.variantIds??[]))
    for(const v of g.variants)assert.ok(checked.has(v.skillId)||g.assessment.some(a=>
      a.origin==='variant-review-queue'&&a.variantIds.includes(v.skillId)),g.heroId+':'+v.skillId)
 }
 assert.equal(file('skill-gaps.json'),serializeAlpha17Plan(p))
 const doc=file('queue.md')
 assert.equal(doc,serializeAlpha17Queue(p))
 assert.equal(doc.split('\n').filter(l=>/^\| \d+ ·/.test(l)).length,p.counts.groups)
})

test('Williams low-star base and weapon stays unmodeled until the exact child projectile semantics are proven',()=>{
 const groups=buildAlpha17Plan(sh).groups
 for(const [family,last] of [[500700,500705],[500740,500745]]){
   const g=groups.find(row=>row.heroId===50007&&row.groupId===family)
   const low=Array.from({length:5},(_,i)=>family+i)
   const blocker=g.assessment.find(a=>a.origin==='review'&&a.status==='needs-evidence'&&a.variantIds?.join()===low.join())
   assert.ok(blocker, 'missing exact lower-star queue for '+family)
   assert.match(blocker.reason,/500701.*25612.*damage=100/)
   assert.match(blocker.reason,/\bprojectile-extra\b/)
   assert.match(blocker.next,/\bprojectile-extra\b/)
   assert.ok(g.variants.filter(v=>low.includes(v.skillId)).every(v=>!v.alphaBasicEstimate&&!v.v4.payload))
   assert.equal(g.variants.find(v=>v.skillId===last).v4.payload,'modeled')
 }
})

test('Murphy records the released original-only marker duration without revising frozen coverage',()=>{
 const p=buildAlpha17Plan(sh)
 const g=p.groups.find(g=>g.heroId===50006&&g.groupId===500650)
 const [exact,siblings]=g.assessment
 assert.deepEqual(g.assessment.map(a=>[a.origin,a.status,a.variantIds]),[
  ['review','implemented',[500655]],['review','needs-evidence',[500650,500651,500652,500653,500654]]
 ])
 assert.match(exact.scope,/released Alpha 8,000 ms duration only/)
 assert.match(exact.reason,/mode 8\/version 8.*raw rank 26.*exact EW15\/Lv35 or EW30\/Lv40/)
 assert.match(exact.reason,/V4 and unqualified Alpha contexts retain the 26,280 ms incumbent lifetime/)
 assert.match(exact.reason,/No Gorilla write or HP shield was added/)
 assert.match(exact.next,/earlier unscoped whole-battle duration candidate remains rejected/)
 assert.match(siblings.next,/exact star rank/)
 assert.ok(g.variants.filter(v=>v.skillId!==500655).every(v=>!v.v4.payload&&!v.alphaBasicEstimate))
 assert.equal(p.counts.alphaAssertions,15)
 const doc=serializeAlpha17Queue(p)
 assert.match(doc,/frozen engine baseline `1386353`/)
 const row=doc.split('\n').find(l=>l.startsWith('| 500650 ·'))
 assert.match(row,/V4 modeled 500655.*released Alpha 8,000 ms duration only.*EW15\/Lv35 or EW30\/Lv40/)
 assert.match(row,/\.\.\/V41-MURPHY-BARRIER-DURATION\.md/)
})

test('Falcon Strike records a verified PvP exclusion rather than an active Alpha release',()=>{
 const p=buildAlpha17Plan(sh)
 const g=p.groups.find(g=>g.heroId===50027&&g.groupId===502720)
 const [scope]=g.assessment
 assert.equal(g.assessment.length,1)
 assert.equal(scope.status,'implemented')
 assert.equal(scope.origin,'review')
 assert.deepEqual(scope.variantIds,[502720,502721,502722,502723,502724,502725])
 assert.match(scope.scope,/exclusion from PvP only/)
 assert.ok(g.variants.every(v=>!v.v4.payload&&!v.alphaBasicEstimate))
})

test('Sarah Super Sensing preserves opening inputs without certifying general haste or an active cast',()=>{
 const p=buildAlpha17Plan(sh)
 const g=p.groups.find(g=>g.heroId===50027&&g.groupId===502730)
 const ids=[502730,502731,502732,502733,502734,502735]
 assert.deepEqual(g.assessment.map(x=>[x.origin,x.status,x.variantIds]),[
   ['review','implemented',ids],['review','needs-evidence',ids]
 ])
 assert.match(g.assessment[0].scope,/opening-property inputs only/)
 assert.match(g.assessment[1].scope,/different explicit opening speed/)
 assert.ok(g.variants.every(v=>!v.v4.payload&&!v.alphaBasicEstimate))
})

test('Adam Spike Armor separates the verified opening total from unresolved position attribution',()=>{
 const p=buildAlpha17Plan(sh)
 const g=p.groups.find(g=>g.heroId===50022&&g.groupId===502220)
 const ids=[502220,502221,502222,502223,502224,502225]
 assert.deepEqual(g.assessment.map(x=>[x.origin,x.status,x.variantIds]),[
   ['review','implemented',ids],['review','needs-evidence',ids]
 ])
 assert.match(g.assessment[0].scope,/without a second base Spike Armor grant/)
 assert.match(g.assessment[1].scope,/front-row position change/)
 assert.ok(g.variants.every(v=>!v.v4.payload&&!v.alphaBasicEstimate))
})

test('Schuyler Antimatter Armor records verified opening inputs but no active EW Disruption producer',()=>{
 const p=buildAlpha17Plan(sh)
 const g=p.groups.find(g=>g.heroId===50018&&g.groupId===501820)
 const ids=[501820,501821,501822,501823,501824,501825]
 assert.deepEqual(g.assessment.map(x=>[x.origin,x.status,x.variantIds]),[
   ['review','implemented',ids],['review','needs-evidence',ids]
 ])
 assert.match(g.assessment[0].scope,/without reapplying Antimatter Armor/)
 assert.match(g.assessment[1].scope,/Independent attribution/)
 assert.ok(g.variants.every(v=>!v.v4.payload&&!v.alphaBasicEstimate))
 const weapon=p.groups.find(g=>g.heroId===50018&&g.groupId===501840)
 assert.ok(weapon.assessment.some(x=>x.status==='missing'&&x.variantIds.includes(501845)))
})

test('Carlie Aircraft Specialist records verified opening inputs but unresolved PvP eligibility',()=>{
 const p=buildAlpha17Plan(sh)
 const g=p.groups.find(g=>g.heroId===50019&&g.groupId===501962)
 assert.deepEqual(g.assessment.map(x=>[x.origin,x.status,x.variantIds]),[
   ['review','implemented',[501962]],['review','needs-evidence',[501962]]
 ])
 assert.match(g.assessment[0].scope,/without a separate Aircraft Specialist cast/)
 assert.match(g.assessment[1].reason,/selector 5019620 uses troop code 1/)
 assert.ok(g.variants.every(v=>!v.v4.payload&&!v.alphaBasicEstimate))
})

test('Gold Scarlett lower-star Inferno Strike is estimate-only, not native or report-confirmed',()=>{
 const g=buildAlpha17Plan(sh).groups.find(g=>g.heroId===50026&&g.groupId===502600)
 const ids=[502600,502601,502602,502603,502604]
 const review=g.assessment.filter(a=>a.origin==='review'&&a.variantIds?.some(v=>ids.includes(v)))
 assert.deepEqual(review.map(a=>[a.status,a.variantIds]),[['estimate-only',ids]])
 const estimates=g.variants.filter(v=>v.alphaBasicEstimate)
 assert.deepEqual(estimates.map(v=>v.skillId),ids)
 assert.ok(estimates.every(v=>!v.v4.payload&&v.alphaBasicEstimate.donorSkillId===502605))
})
