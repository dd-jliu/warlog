import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {progressEngineHtml} from '../src/simulator-progress.js'

const read=path=>readFileSync(new URL(path,import.meta.url))
const json=path=>JSON.parse(read(path))
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const catalog=json('../docs/v41-alpha17/skill-gaps.json')
const census=json('../docs/v41-alpha17/legal-carry-census.json')
const snapshot=json('../docs/v41-alpha17/legal-carry-ready-task-snapshot.json')
const sorted=rows=>[...rows].sort((a,b)=>a-b)
const keys=Object.keys(census.bucketIds)
const buckets=new Map(Object.entries(census.bucketIds).flatMap(([k,ids])=>ids.map(id=>[id,k])))
const rawByGroup=new Map(catalog.groups.map(g=>[g.groupId,g]))
const byId=new Map(catalog.groups.flatMap(g=>g.variants.map(v=>[v.skillId,v])))
const low='inactive-sub-five-star-EW',deferred='season-deferred-EW',unknown='unknown-or-auxiliary',residual='residual-definition'
const seasonHeroes=new Set([50010,50014,50020])
const specialGroups=new Set([500780,501680,501780])
const count=(obj,key,n=1)=>obj[key]=(obj[key]??0)+n

test('the hash-pinned source inventory is conserved: 718 unique exact source IDs, 168 groups, no bucket overlap',()=>{
 assert.equal(census.schema,'warlog/gold17-legal-carry-census-v1')
 assert.equal(census.source.sourceVersion,'1.0.328')
 assert.equal(census.source.catalogSnapshot,'8a79c161a9d1b8ed9271cb9a094271d0acc0a932')
 assert.equal(census.source.catalogSha256,'369d9263022d215987f10e1773a2bb2689dc7e149e7c18de66102608b088c050')
 assert.equal(sha(read('../docs/v41-alpha17/skill-gaps.json')),census.source.catalogSha256)
 assert.equal(sha(read('../scripts/gold17-ew-carry-audit.py')),census.source.auditHelperSha256)
 assert.equal(census.source.archiveSha256,'f53659712df444fcf97f50e13ab9a6426bb3618ee258b37871f10e3a89e4486f')
 assert.equal(census.source.localeSha256,'cea34a24d1fd0e70c3e6cdf604181bc53aa55df39733169886cb37add2f9072d')
 assert.deepEqual(census.source.tablesSha256,{
  lw_hero:'aeeb35c7c215e10d6117e5979336876165acb92fb6b922a793e18cfcb2f59d05',
  lw_hero_unique_weapon:'edf10249df323a79e5d7619d2c0aade9a292057ffb63e5498a09d003cbfd20bc',
  lw_hero_skill:'8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5',
  lw_hero_skill_effect_pvp:'5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a',
  lw_buff:'9c52e9374da41f516d161c3c13b1e53b4af847938df9497eb8dc8b21869601d8'
 })
 assert.equal(census.source.localeReleaseAssociationVerified,false)
 assert.match(census.localeUnlockKeys.hero_unique_weapon_tips1,/5-star tier/)
 assert.match(census.localeUnlockKeys.activity_hero_change_unique_weapon_lock_tips,/locked and inactive in battle.*5 stars/)
 assert.match(census.localeUnlockKeys.activity_hero_change_cofirm_unique_weapon_tips_2,/locked until the hero reaches 5 stars/)
 assert.deepEqual(census.bucketCounts,{[residual]:469,[low]:200,[unknown]:32,[deferred]:17})
 assert.equal(census.scope.sourceDefinitions,718)
 assert.equal(census.scope.sourceGroups,168)
 assert.equal(census.scope.ordinaryStarEwFamilies,40)
 assert.equal(census.scope.ewStageRows,450)
 for(const flag of ['currentServerVerified','runtimeCoverage','independentCastCount'])assert.equal(census.scope[flag],false)
 const ids=keys.flatMap(k=>census.bucketIds[k])
 assert.equal(ids.length,718);assert.equal(new Set(ids).size,718)
 assert.deepEqual(sorted(ids),sorted(byId.keys()))
 assert.equal(census.groups.length,168)
 assert.equal(new Set(census.groups.map(g=>g.groupId)).size,168)
 for(const k of keys)assert.equal(census.bucketIds[k].length,census.bucketCounts[k])
})

test('exclusive-weapon stage roles, ordinary exact ranks and conservative precedence are independently conserved',()=>{
 const roles={},totals={}
 let ordinary=0,overlap=0
 for(const g of census.groups){
  const raw=rawByGroup.get(g.groupId)
  assert.ok(raw);assert.equal(raw.heroId,g.heroId);assert.equal(raw.hero,g.hero)
  assert.deepEqual(g.ids,raw.variants.map(v=>v.skillId))
  const h=census.perHero[g.hero]
  const role=h.baseGroupsReplaced.includes(g.groupId)?'base-replaced':
    h.baseGroupsRetained.includes(g.groupId)?'base-retained':
    h.ewDirectGroups.includes(g.groupId)?'direct-EW':'non-direct'
  assert.equal(g.role,role)
  const exact=role==='direct-EW'&&raw.variants.length===6&&
    raw.variants.every((v,i)=>(v.compact.s??0)===i&&v.compact.nr===1+i*5)
  assert.equal(g.exactOrdinaryStarFamily,exact)
  if(exact)ordinary++
  const groupCounts={}
  for(const v of raw.variants){
   let expected
   const id=v.skillId
   if(role==='non-direct'||specialGroups.has(g.groupId))expected=unknown
   else if(exact&&(v.compact.s??0)<5)expected=low
   else if(role==='direct-EW'&&seasonHeroes.has(g.heroId))expected=deferred
   else expected=residual
   assert.equal(buckets.get(id),expected,'skill '+id)
   if(expected===low&&seasonHeroes.has(g.heroId))overlap++
   count(roles,role);count(totals,expected);count(groupCounts,expected)
  }
  assert.deepEqual(g.counts,groupCounts)
 }
 assert.equal(ordinary,40)
 assert.equal(overlap,40)
 assert.deepEqual(census.scope.seasonDeferral,{userReportedS4ToS5HeroIds:[50010,50014,50020],alreadyInactiveSubFive:40})
 assert.deepEqual(roles,{ 'base-replaced':186,'base-retained':222,'direct-EW':291,'non-direct':19 })
 assert.deepEqual(roles,census.sourceRoleCounts)
 assert.deepEqual(totals,census.bucketCounts)
 assert.deepEqual(census.bucketIds[deferred],[501045,501055,501060,501070,501080,501095,501445,501455,501465,501470,502045,502055,502060,502080,502081,502090,502091])
 // EW-only s0/max-level1 singleton supplements are distinct from ordinary
 // rank-dependent lower stars. Source-defined child/marker ID is not a cast.
 for(const id of [500660,500663,501562,501963,502270,502290])assert.equal(buckets.get(id),residual)
 for(const h of ['Sarah','Scarlett']){
  assert.equal(census.perHero[h].roles['base-retained'],24)
  assert.deepEqual(census.perHero[h].ewDirectGroups,[])
  assert.deepEqual(census.perHero[h].buckets,{[residual]:24})
 }
 for(const [name,h] of Object.entries(census.perHero)){
  const rows=census.groups.filter(g=>g.hero===name)
  assert.equal(rows.reduce((sum,g)=>sum+g.ids.length,0),Object.values(h.buckets).reduce((a,b)=>a+b,0))
  const fromGroups={}
  for(const g of rows)for(const [k,n] of Object.entries(g.counts))count(fromGroups,k,n)
  assert.deepEqual(fromGroups,h.buckets)
  const groupRoles=new Set([...h.baseGroupsRetained,...h.baseGroupsReplaced,...h.ewDirectGroups])
  assert.equal(groupRoles.size,h.baseGroupsRetained.length+h.baseGroupsReplaced.length+h.ewDirectGroups.length)
 }
 assert.deepEqual(census.perHero.Williams.orderedMismatch,[500780,507780])
 assert.equal(byId.has(507780),false)
 assert.equal(buckets.get(500780),unknown)
})

test('all 32 special/auxiliary identities stay separate; residual has non-cast subcategories',()=>{
 const reasons=census.unknownOrAuxiliaryReasons
 assert.deepEqual(sorted(Object.keys(reasons).map(Number)),census.bucketIds[unknown])
 const specials=Object.keys(reasons).map(Number).filter(id=>reasons[id].startsWith('six maxStar'))
 assert.deepEqual(sorted(specials),[501680,501681,501682,501683,501684,501685,501780,501781,501782,501783,501784,501785])
 for(const id of specials)assert.equal(byId.get(id).compact.nr,1)
 assert.equal(Object.values(reasons).filter(r=>r.startsWith('ordered EW list')).length,1)
 assert.equal(Object.values(reasons).filter(r=>r==='summon-dependent separate actor').length,2)
 assert.equal(reasons[501964],'summon-dependent separate actor')
 assert.equal(reasons[501965],'summon-dependent separate actor')
 assert.equal(Object.values(reasons).filter(r=>r.startsWith('no base/EW direct grant')).length,17)
 const open=catalog.groups.filter(g=>g.variants[0].names.en==='Super Sensing').flatMap(g=>g.variants.map(v=>v.skillId))
 const monster=[502720,502721,502722,502723,502724,502725]
 assert.deepEqual(census.residualSubclasses.superSensingOpeningStat,sorted(open))
 assert.equal(open.length,102)
 assert.deepEqual(census.residualSubclasses.monsterOnly,monster)
 assert.equal(new Set([...open,...monster]).size,108)
 for(const id of [...open,...monster])assert.equal(buckets.get(id),residual)
})

test('frozen planning scope is a snapshot: 17 whole, 10 partial, 31 otherwise unaffected or meta',()=>{
 assert.match(snapshot.board_sha256,/^[a-f0-9]{64}$/)
 assert.deepEqual(snapshot.counts,{entire:17,partial:10,'unaffected-or-meta':31})
 assert.equal(snapshot.taskRows.length,58)
 assert.equal(new Set(snapshot.taskRows.map(r=>r.task)).size,58)
 const entire=[],partial=[],unaffected=[]
 const excluded=[]
 for(const r of snapshot.taskRows){
  const impacted=r.inactiveRangeIds
  for(const id of impacted){assert.equal(buckets.get(id),low);excluded.push(id)}
  if(r.reviewedImpact.startsWith('entire')){assert.equal(impacted.length,5);entire.push(r.task)}
  else if(r.reviewedImpact.startsWith('partial')){assert.equal(impacted.length,5);partial.push(r.task)}
  else{assert.equal(impacted.length,0);unaffected.push(r.task)}
 }
 assert.deepEqual(entire.sort(),['WL-415','WL-418','WL-419','WL-420','WL-421','WL-422','WL-424','WL-433','WL-438','WL-439','WL-442','WL-443','WL-444','WL-446','WL-451','WL-452','WL-454'])
 assert.deepEqual(partial.sort(),['WL-403','WL-405','WL-406','WL-407','WL-408','WL-410','WL-411','WL-413','WL-417','WL-435'])
 assert.equal(unaffected.length,31)
 assert.equal(excluded.length,135);assert.equal(new Set(excluded).size,135)
 assert.deepEqual(snapshot.taskRows.find(r=>r.task==='WL-415').inactiveRangeIds,[501950,501951,501952,501953,501954])
 assert.equal(buckets.get(501955),residual)
 assert.ok(snapshot.taskRows.find(r=>r.task==='WL-437').reviewedImpact.includes('summon-dependent'))
})

test('Progress clearly describes definition eligibility, not legal cast totals or implemented coverage, in all three languages',()=>{
 for(const [locale,words] of Object.entries({
  zh:['不代表覆盖率','五星专武解锁','低星专武','另有 17','32 条属于','待分类的 469','102 条超级感应','6 条仅对怪物','718 条源定义全部保留','不是当前服务器的实测、可施放技能总数或已实现覆盖率'],
  en:['not coverage','five-star exclusive-weapon unlock','lower-star weapon definitions','17 additional','32 are special','469 residual','102 Super Sensing','6 monster-only','All 718 source definitions remain','not current-server verification, a count of legally cast skills or implementation coverage'],
  de:['keine Abdeckung','Fünf-Sterne-Freischaltregel','niedrigerer Sternstufen','17 weitere','32 sind speziell','469 verbleibenden','102 Super-Sensing','6 ausschließlich gegen Monster','Alle 718 Quelldefinitionen bleiben erhalten','weder eine Prüfung des aktuellen Servers noch die Anzahl zulässiger Fertigkeitsauslösungen oder die Umsetzungsabdeckung']
 })){
  const html=progressEngineHtml(locale)
  const match=html.match(/<h5 data-progress-legal-carry-title>([^<]+)<\/h5>\s*<ul class="notes" data-progress-legal-carry>([\s\S]*?)<\/ul>\s*<p data-progress-legal-carry-scope>([^<]+)<\/p>/)
  assert.ok(match,locale)
  for(const w of words)assert.ok(match[0].includes(w),locale+' '+w)
  for(const n of [census.bucketCounts[low],census.bucketCounts[deferred],census.bucketCounts[unknown],census.bucketCounts[residual],census.residualSubclasses.superSensingOpeningStat.length,census.residualSubclasses.monsterOnly.length]){
   assert.match(match[2],new RegExp('\\b'+n+'\\b'),locale)
  }
  assert.doesNotMatch(match[0],/\d\s*%/)
  assert.equal((match[2].match(/<li>/g)??[]).length,3)
  assert.equal((html.match(/data-progress-legal-carry-title>/g)??[]).length,1)
  assert.ok(match.index>html.indexOf('data-progress-source-inventory'))
  assert.ok(match.index<html.indexOf('data-progress-stage="plan"'))
  assert.doesNotMatch(html.match(/data-progress-current-rules>([\s\S]*?)<\/div>/)?.[1]??'',/data-progress-legal-carry/)
 }
})
