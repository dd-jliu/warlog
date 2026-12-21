// Source/compiler inventory, not game validation. No report, Fit or network I/O.
// Keep one planning group per exact owner plus source group ID.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { goldSkillInventory } from './check-v41-gold-skill-inventory.mjs'
import { heroSkills } from '../src/dict/heroskills.js'
import { skillName } from '../src/dict/skillnames.js'
import { loadoutOf } from '../src/sim4.js'
import { isBuffEffect } from '../src/buffmodel.js'
import { CRIT_CHANCE_TAKEN,CRIT_DAMAGE_TAKEN } from '../src/critmodel.js'
import { v41BasicStarCandidates } from '../src/sim41-basic-star-rules.js'

export const scope=Object.freeze({
  sourceCommit:'542e60c666c0d9deb6092a652b046b0773dd2ca8',
  engineCommit:'138635306fe1a26dbaa324809390373aa2682ad8',
  sourceVersion:'1.0.328',
  roster:[50006,50007,50008,50009,50010,50013,50014,50015,50016,50017,50018,50019,50020,50021,50022,50026,50027],
  counts:{groups:168,variants:718,nativeSchedules:87,nativeScheduleGroups:80,estimates:38,alphaAssertions:15}
})
const shardOwners=new Map([
  ['a',[50006,50007,50008,50013]],['b',[50009,50010,50014,50020]],
  ['c',[50015,50016,50017,50018,50019]],['d',[50021,50022,50026,50027]]
])
export function validateAlpha17Shard(slot,rows) {
  const owners=shardOwners.get(slot)
  assert.ok(owners&&Array.isArray(rows),'Expected known shard and array')
  assert.ok(rows.every(r=>owners.includes(r?.heroId)),'Owner outside assigned shard '+slot)
  return rows
}
const statuses=new Set(['implemented','estimate-only','missing','needs-evidence','duplicate-confirmed'])
const stable=(value)=>Array.isArray(value)?value.map(stable):
  value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,stable(value[k])])):value
const digest=value=>createHash('sha256').update(JSON.stringify(stable(value))).digest('hex')
const key=(owner,id)=>owner+':'+id
const hasReader=id=>isBuffEffect(id)||id===CRIT_CHANCE_TAKEN||id===CRIT_DAMAGE_TAKEN

// Exact released assertions only. A cell references the named scope/negative
// controls in docs/V41-ALPHA-COVERAGE.md; no whole family is auto-certified.
const released=[
 [50007,500750,[500755],'williams-front','Existing 500710 buff keeps only selected front-row recipients'],
 [50008,500820,[500825],'marshall-rapid-start','Opening highest-attack hero in a matching original ordinary PvP lineup'],
 [50009,500960,[500960],'kimberly-ew30-inert-timer','Suppress the inert periodic timer for EW30 in an original ordinary PvP lineup'],
 [50013,501340,[501345],'mcgregor-first-normal','Explicit first-attack hypothesis for the unique carry at EW1–29'],
 [50013,501362,[501362],'mcgregor-ew30-self-window','501334 self damage-reduction duration at EW30 and skill Lv. 1'],
 [50014,501410,[501415],'fiona-tactic-repeat','Base tactic recurrence with an explicit opening +10% 75750'],
 [50017,501750,[501755],'dva-first-normal','Independent first basic attack adjustment for exact 501755'],
 [50021,502150,[502155],'lucius-team-window','Duration of two team damage-reduction markers at EW10–29'],
 [50021,502160,[502165],'lucius-team-window','Duration of the same two damage-reduction markers at EW30, not the shield'],
 [50022,502250,[502255],'adam-ew-missile-front','Front-row Missile recipient exclusion for 502225 only'],
 [50022,502250,[502255],'adam-team-defense-window','Existing 502272 team-defense duration only, at verified levels'],
 [50026,502620,[502625],'scarlett-nonself-625','Exclude the caster from this ally marker only'],
 [50026,502610,[502615],'scarlett-nonself-635','Exclude the caster from 502635 only'],
 [50026,502610,[502615],'scarlett-shield-window','Duration after the 502600 shield is applied only'],
 [50027,502710,[502715],'sarah-aircraft-only','Keep only the selected Aircraft recipients for ally 5027150'],
 [50027,502710,[502715],'sarah-aircraft-window','Duration of the existing ally 5027150 buff only']
]
function nativeProbe(heroId,skillId,base){
  const n=loadoutOf({id:heroId,skills:[{skillId,skillLv:1,slot:1}]}).find(a=>a.id===skillId)
  assert.equal(!!n,!!base.effects.model)
  if(!n)return {admission:base.status}
  const buffs=n.buffs.map(b=>{
    const ids=[...b.effects.keys()].sort((a,b)=>a-b)
    return {markerId:b.id,effectIds:ids,modelReadEffectIds:ids.filter(hasReader)}
  })
  const hit=n.ratio>0&&n.enemyCount>0
  return {admission:base.status,firstMs:n.at,repeatMs:Number.isFinite(n.every)?n.every:'once',hit,
    enemyCount:n.enemyCount,shield:!!n.shield,buffs,
    payload:hit||n.shield||buffs.some(b=>b.modelReadEffectIds.length)?'modeled':
      buffs.length?'writes-unconsumed-markers':'inert-timer'}
}

export function buildAlpha17Plan(shards=[]) {
  assert.ok(Array.isArray(shards))
  const ids=new Set(scope.roster), candidates=v41BasicStarCandidates()
  const byEstimate=new Map(candidates.map(x=>[key(x.heroId,x.skillId),x]))
  assert.equal(byEstimate.size,candidates.length)
  const groups=new Map()
  for(const hero of goldSkillInventory().heroes.filter(h=>ids.has(h.heroId))){
    const compact=heroSkills[hero.heroId].skills
    assert.deepEqual(hero.skills.map(s=>s.skillId),compact.map(s=>s.id))
    for(const [i,s] of compact.entries()){
      const family=s.g??s.id, k=key(hero.heroId,family)
      if(!groups.has(k))groups.set(k,{heroId:hero.heroId,hero:hero.name,groupId:family,variants:[],assessment:[]})
      const g=groups.get(k), probe=nativeProbe(hero.heroId,s.id,hero.skills[i])
      const est=byEstimate.get(key(hero.heroId,s.id))
      const names={en:skillName(s.id,'en')}
      g.variants.push({skillId:s.id,names,compact:s,v4:probe,...(est?{alphaBasicEstimate:{
        effectId:est.effectId,donorSkillId:est.donorSkillId,sourceVersion:scope.sourceVersion,
        weaponLevels:est.weaponLevels,rankFactor:est.rankFactor
      }}:{})})
      assert.ok(!est||!probe.payload,'Basic estimate must not count an already scheduled V4 variant')
    }
  }

  function add(row,origin){
    const g=groups.get(key(row?.heroId,row?.groupId))
    assert.ok(g,'Unknown or out-of-scope owner/family '+key(row?.heroId,row?.groupId))
    assert.ok(Array.isArray(row.assessment)&&row.assessment.length,'Missing assessment '+key(g.heroId,g.groupId))
    const allowed=new Set(g.variants.map(s=>s.skillId))
    for(const a of row.assessment){
      assert.ok(statuses.has(a?.status),'Invalid assessment status '+a?.status)
      assert.ok(!Object.hasOwn(a,'origin'),'Assessment origin is assigned by the compiler')
      for(const field of ['scope','reason','next'])assert.ok(typeof a[field]==='string'&&a[field].trim(),field+' required')
      if(a.variantIds!==undefined){
        assert.ok(Array.isArray(a.variantIds)&&a.variantIds.length&&new Set(a.variantIds).size===a.variantIds.length)
        for(const v of a.variantIds)assert.ok(allowed.has(v),'Foreign/missing variant '+v+' in '+g.heroId+':'+g.groupId)
      }
      if(a.status==='duplicate-confirmed')
        assert.ok(a.variantIds?.length&&typeof a.duplicateOf==='string'&&a.duplicateOf.trim(),
          'Duplicate requires exact variants and a proven duplicateOf reference')
      const rowOut={origin,...a,...(a.variantIds?{variantIds:[...a.variantIds].sort((a,b)=>a-b)}:{})}
      assert.ok(!g.assessment.some(x=>digest(x)===digest(rowOut)),'Duplicate assessment')
      g.assessment.push(rowOut)
    }
  }
  for(const [heroId,groupId,variantIds,id,scope] of released)
    add({heroId,groupId,assessment:[{status:'implemented',variantIds,id,scope,
      reason:'The named release branch is implemented. This does not verify the full skill or all star variants.',
      next:'Keep positive and negative controls for this branch. Handle unsupported sibling effects and independent whole-battle validation separately.'}]},'released-scope')
  const seen=new Set()
  for(const s of shards){
    const k=key(s.heroId,s.groupId)
    assert.ok(!seen.has(k),'Two reviewer shards claim the same family '+k)
    seen.add(k)
    add(s,'review')
  }

  for(const g of groups.values()){
    const candidates=g.variants.filter(v=>v.alphaBasicEstimate)
    if(candidates.length)add({heroId:g.heroId,groupId:g.groupId,assessment:[{
      status:'estimate-only',variantIds:candidates.map(v=>v.skillId),scope:'Previously unscheduled basic attacks in the same family',
      reason:'The runtime permits a ratio estimate from the same skill family. The frozen validation set lacks these exact carried skills.',
      next:'Find authorized controls for each exact owner and carried skill. Verify the first attack, recurrence, and effective hits without extrapolating to other families.'
    }]},'basic-star')
    const reviewed=g.assessment.filter(x=>x.origin==='review'), individuallyReviewed=new Set(reviewed.flatMap(x=>x.variantIds??[]))
    g.review={group:reviewed.length?'assessed-scope':'unclassified-queue',
      variantsNotExplicitlyReviewed:g.variants.map(v=>v.skillId).filter(id=>!individuallyReviewed.has(id))}
    if(!reviewed.length)add({heroId:g.heroId,groupId:g.groupId,assessment:[{
      status:'needs-evidence',scope:'Classify each group; the automated probe does not establish implementation or game mechanics',
      reason:'Only the compact definitions and current compilation results are available. No reviewer has checked this group against trigger, resolution, or static-source evidence.',
      next:'Check source-table ownership, reachable V4 and V4.1 paths, and previously verified summaries. Then record what is implemented or missing.'
    }]},'unclassified-queue')
    else if(g.review.variantsNotExplicitlyReviewed.length)add({heroId:g.heroId,groupId:g.groupId,assessment:[{
      status:'needs-evidence',variantIds:g.review.variantsNotExplicitlyReviewed,scope:'Group evidence does not cover these exact star variants',
      reason:'Group-level evidence or a modeled sibling variant does not verify these exact carried skills or their triggers.',
      next:'Use this group’s controls to check these exact variants and record any differences in triggers, positions, durations, or effects.'
    }]},'variant-review-queue')
  }
  const arr=[...groups.values()].sort((a,b)=>a.heroId-b.heroId||a.groupId-b.groupId)
  const defs=arr.flatMap(g=>g.variants.map(v=>[g.heroId,g.groupId,v.compact]))
  assert.deepEqual([...new Set(arr.map(g=>g.heroId))],scope.roster)
  assert.equal(new Set(defs.map(([h,,s])=>key(h,s.id))).size,scope.counts.variants)
  const variants=arr.flatMap(g=>g.variants)
  const nativeSchedules=variants.filter(v=>v.v4.payload)
  const counts={
    groups:arr.length,variants:variants.length,
    nativeSchedules:nativeSchedules.length,
    nativeScheduleGroups:arr.filter(g=>g.variants.some(v=>v.v4.payload)).length,
    estimates:variants.filter(v=>v.alphaBasicEstimate).length,
    alphaAssertions:new Set(released.map(row=>row[3])).size
  }
  assert.deepEqual(counts,scope.counts,'Pinned source/engine counts changed; review before regenerating')
  return {schema:'warlog/v41-alpha17-skill-gaps-v1',scope,definitionSha256:digest(defs),counts:{
    ...counts,
    nativeInert:nativeSchedules.filter(x=>x.v4.payload==='inert-timer').length,
    nativeWritesWithoutReader:nativeSchedules.filter(x=>x.v4.payload==='writes-unconsumed-markers').length,
    noNativeGroups:arr.length-counts.nativeScheduleGroups,
    specialistReviewedGroups:arr.filter(g=>g.review.group==='assessed-scope').length,
    unclassifiedGroups:arr.filter(g=>g.review.group==='unclassified-queue').length,
    variantsNotExplicitlyReviewed:arr.reduce((s,g)=>s+g.review.variantsNotExplicitlyReviewed.length,0)
  }, groups:arr}
}

// One family per line keeps the generated file diffable; do not hand-edit.
export function serializeAlpha17Plan(plan) {
  const {groups,...header}=plan
  return JSON.stringify(header,null,2).slice(0,-2)+',\n  "groups": [\n'+
    groups.map(g=>'    '+JSON.stringify(g)).join(',\n')+'\n  ]\n}\n'
}

const labels={
  implemented:'Implemented (listed branch only)','estimate-only':'Estimate only',missing:'Not implemented',
  'needs-evidence':'Targeting, trigger, or mechanics evidence needed','duplicate-confirmed':'Confirmed duplicate'
}
function ranges(ids) {
  const x=[...new Set(ids)].sort((a,b)=>a-b), groups=[]
  for(const n of x){
    const last=groups.at(-1)
    if(last&&n===last[1]+1)last[1]=n
    else groups.push([n,n])
  }
  return groups.map(([a,b])=>a===b?String(a):a+'–'+b).join(', ')
}
const cell=s=>String(s).replace(/<[^>]*>/g,'').replace(/\|/g,'\\|').replace(/\s+/g,' ').trim()

export function serializeAlpha17Queue(plan) {
  const {counts,groups}=plan
  const lines=[
    '# V4.1 Alpha: Skill Work Queue for 17 Heroes',
    '',
    'Generated by `scripts/alpha17-skill-gap-manifest.mjs --markdown`. Source definition SHA-256: '+plan.definitionSha256+'.',
    '',
    'Each row is one skill family. See the [machine-readable manifest](skill-gaps.json) for exact variants, status rationale, and evidence.',
    'The reachable-path column uses the frozen engine baseline `'+plan.scope.engineCommit.slice(0,7)+'`. Later scoped releases may appear in the assessments without changing the frozen inventory counts.',
    'Current coverage: '+counts.specialistReviewedGroups+'/'+counts.groups+' groups have branch assessments, '+counts.unclassifiedGroups+
      ' groups await classification, and '+counts.variantsNotExplicitlyReviewed+' definitions lack an explicit variant-level assessment. Assessment does not mean implementation or validation.',
    ''
  ]
  for(const owner of plan.scope.roster){
    const owned=groups.filter(g=>g.heroId===owner)
    lines.push('## '+owned[0].hero+' · '+owner,'',
      '| Skill family | Variant definitions | Current reachable paths | Gap or next validation step |',
      '|---|---|---|---|')
    for(const g of owned) {
      const current=[]
      for(const [tag,name] of [['modeled','V4 modeled'],['inert-timer','V4 inert timer'],['writes-unconsumed-markers','V4 writes unconsumed markers']]){
        const v=g.variants.filter(x=>x.v4.payload===tag).map(x=>x.skillId)
        if(v.length)current.push(name+' '+ranges(v))
      }
      const est=g.variants.filter(v=>v.alphaBasicEstimate).map(v=>v.skillId)
      if(est.length)current.push('Alpha estimates '+ranges(est))
      const rules=g.assessment.filter(a=>a.origin==='released-scope').map(a=>a.id)
      if(rules.length)current.push('Alpha scoped rules '+rules.join(', '))
      const name=g.variants.at(-1).names.en
      const next=g.assessment.filter(a=>['review','unclassified-queue','variant-review-queue'].includes(a.origin))
        .map(a=>labels[a.status]+' ['+(a.variantIds?ranges(a.variantIds):'group-level') + '] '+a.scope + ': '+a.next)
      lines.push('| '+[g.groupId+' · '+name,ranges(g.variants.map(x=>x.skillId)),current.join('; ')||'No reachable schedule',
        next.join('; ')].map(cell).join(' | ')+' |')
    }
    lines.push('')
  }
  return lines.join('\n')
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
  const args=process.argv.slice(2)
  const markdown=args[0]==='--markdown'
  if(markdown)args.shift()
  const paths=args.length?args.map(p=>[p,null]):[...shardOwners.keys()]
    .map(c=>[fileURLToPath(new URL('../docs/v41-alpha17/skills-'+c+'.json',import.meta.url)),c])
  const shards=paths.flatMap(([p,slot])=>{
    const rows=JSON.parse(readFileSync(p,'utf8'))
    assert.ok(Array.isArray(rows),'Expected shard array')
    return slot?validateAlpha17Shard(slot,rows):rows
  })
  const plan=buildAlpha17Plan(shards)
  process.stdout.write(markdown?serializeAlpha17Queue(plan):serializeAlpha17Plan(plan))
}
