import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { writeFileSync, renameSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { measure501645, audit501645Projection } from '../scripts/skill-501645-snapshot.mjs'
import { preflight } from '../scripts/fit-snapshot-preflight.mjs'

const sha = x => createHash('sha256').update(x).digest('hex')
const script = fileURLToPath(new URL('../scripts/skill-501645-snapshot.mjs', import.meta.url))
const unit = (index,unitType,effects = []) => ({index,unitType,effects})
const eff = (id,val) => ({id,val})
const act = (id,phase,time,casterIndex,targets=[],skillId=501645) => ({id,phase,time,casterIndex,skillId,targets})
const buff = (idx,id,dur,...effects) => ({index:idx,buffChanges:[{buffId:id,buffDuration:dur,effectChanges:effects}]})
const hit = (damage,...flags) => ({index:6,damage,...(flags.length ? {crit:flags[0]} : {})})
const report = (id='101') => ({id,version:8,units:[unit(1,1,[eff(50015,100)]),unit(13,4),unit(6,1)],actions:[
  {time:0,targets:[buff(1,301,'30',eff(75950,.25)),buff(6,303,20,eff(76050,.4))]},
  {time:10,targets:[buff(1,301,5,eff(75950,.5))]},
  act(1,1,10,1,[hit(999)]),act(1,2,undefined,1,[hit(100,false),hit(1,true),hit(1,1),hit(0,false)]),
  act(1,3,15,1,[hit(200)]),act(1,2,20,1,[hit(300,null)]),act(1,2,30,1,[hit(400,0)]),
  act(2,1,0,13),act(2,2,1,13,[hit(999,false)]), // valid side, no attack denominator
  act(3,2,0,1,[hit(999)]), // no declare
  act(4,1,0,90),act(4,2,0,90,[hit(999)]), // missing caster, not on either side
  act(5,1,0,1,[],999),act(5,2,0,1,[hit(999)],999)
]})
const row = (id,raw,version='8') => [id,version,'"'+raw.replaceAll('"','""')+'"','synthetic'].join(',')
const make = (...rows) => ['id,version,payload,created_at',...rows].join('\r\n')
async function fixture (t,csv,allow=['101']) {
  const d = await mkdtemp(join(tmpdir(),'wl340-synthetic-')); t.after(()=>rm(d,{recursive:true,force:true}))
  const manifest = ['warlog-fit-preflight-v1','csv-sha256 '+sha(csv),...allow.map(x=>'allow '+x),'deny 103',''].join('\n')
  const csvPath = join(d,'synthetic.csv'), manifestPath = join(d,'synthetic.manifest')
  await writeFile(csvPath,csv); await writeFile(manifestPath,manifest)
  return { csvPath,manifestPath,manifestSha256:sha(manifest) }
}
const basic = r => make(row('101',JSON.stringify(r)))
const zeros = {explicitTrue:0,explicitFalse:0,missing:0,null:0,otherTruthy:0,otherFalsy:0}
function cli (o) {
  return spawnSync(process.execPath,[script,...(o?['--extract-501645','--csv',o.csvPath,'--manifest',o.manifestPath,'--manifest-sha256',o.manifestSha256]:[])],{encoding:'utf8'})
}
test('legacy phase/side/denominator filters, critical truthiness and exact arithmetic', async t=>{
  const x = await measure501645(await fixture(t,basic(report())))
  assert.deepEqual(x,{skill:501645,reports:1,casts:2,positiveHits:7,legacyTruthyCritHits:2,
    critFieldsOnPositiveHits:{...zeros,explicitTrue:1,explicitFalse:2,missing:1,null:1,otherFalsy:1,otherTruthy:1},
    critFieldsOnAcceptedRatios:{...zeros,explicitFalse:1,missing:1,null:1,otherFalsy:1},
    damageOverAttack:{n:4,p25:2,median:3,p75:4},buffState:{n:4,dealt:1.25,taken:.8}})
})
test('CSV escapes, non-ASCII/chunk boundary, action IDs reset per report; drone attack fallback',async t=>{
  const r = report('102'); r.note='😀,"\r\n'+'a'.repeat(66000); r.actions=[act(1,1,0,11),act(1,2,1,11,[hit('40',false)])]
  r.units=[unit(11,2,[eff(50082,0),eff(50099,20)])]
  const x = await measure501645(await fixture(t,make(row('101',JSON.stringify(report(),null,2)),row('102',JSON.stringify(r))),['102','101']))
  assert.equal(x.reports,2); assert.equal(x.casts,3); assert.equal(x.damageOverAttack.n,5)
  assert.deepEqual(x.damageOverAttack,{n:5,p25:2,median:2,p75:3})
})
test('only declarations, no eligible rows: no manufactured quartiles or mean',async t=>{
  const r=report();r.actions=[act(1,1,0,1),act(3,1,0,6)]
  const x=await measure501645(await fixture(t,basic(r)))
  assert.equal(x.casts,2);assert.equal(x.positiveHits,0);assert.deepEqual(x.damageOverAttack,{n:0,p25:null,median:null,p75:null})
  assert.deepEqual(x.buffState,{n:0,dealt:null,taken:null})
})
test('no JSON decoded before both pins and full allow/deny/duplicate/exact-set checks',async t=>{
  const g=await fixture(t,basic(report()))
  const dirty=await fixture(t,basic(report()));await writeFile(dirty.csvPath,basic(report()).replace('synthetic','SYNTHETIC'))
  const cases=[
    {...g,manifestSha256:'0'.repeat(64)},dirty,
    await fixture(t,make(row('101','{bad}'),row('103','{}'))),
    await fixture(t,make(row('101','{bad}'),row('901','{}'))),
    await fixture(t,make(row('101','{bad}'),row('101','{}'))),
    await fixture(t,make(row('101','{bad}')),['101','102'])]
  const original=JSON.parse;let count=0
  JSON.parse=(...args)=>{count++;return original(...args)}
  try { for(const f of cases) await assert.rejects(measure501645(f),/manifest-integrity|input-integrity|row-membership|incomplete-membership/) }
  finally { JSON.parse=original }
  assert.equal(count,0)
})
test('prior preflight does not authorize later changed bytes',async t=>{
  const f=await fixture(t,basic(report()))
  await preflight(f);await writeFile(f.csvPath,basic(report('102')))
  await assert.rejects(measure501645(f),/input-integrity/)
})
test('replacing CSV + manifest after first decode cannot change the remaining rows',async t=>{
  const f=await fixture(t,make(row('101',JSON.stringify(report())),row('102',JSON.stringify(report('102')))),['101','102'])
  const original=JSON.parse;let swapped=false
  JSON.parse=(...args)=>{
    if(!swapped){swapped=true;writeFileSync(f.csvPath+'.next','invalid');renameSync(f.csvPath+'.next',f.csvPath);writeFileSync(f.manifestPath,'invalid')}
    return original(...args)
  }
  let x
  try { x=await measure501645(f) } finally { JSON.parse=original }
  assert.equal(swapped,true);assert.equal(x.reports,2);assert.equal(x.damageOverAttack.n,8)
})
test('identity stays exact beyond safe integer, wrong or ambiguous ID fails privately; no partial success',async t=>{
  const id='90071992547409930'
  const f=await fixture(t,make(row(id,JSON.stringify(report(id)))),[id])
  assert.equal((await measure501645(f)).reports,1)
  for(const [raw,reason] of [
    ['{not JSON}','invalid-json'],
    ['{"id":"90071992547409931","version":8,"units":[],"actions":[]}','report-identity'],
    ['{"id":90071992547409930,"version":8,"units":[],"actions":[]}','report-identity'],
    ['{"id":"ignored","i\\u0064":"90071992547409930","version":8,"units":[],"actions":[]}','duplicate-key'],
    ['{"id":"90071992547409930","version":8,"units":[],"actions":[{"time":2,"time":4}]}','duplicate-key'],
    ['{"id":"90071992547409930","version":8,"units":[],"actions":{}}','report-shape'],
    ['{"id":"90071992547409930","version":8,"units":[],"actions":[],"droppedActions":1}','incomplete-actions']
  ]){
    const out=cli(await fixture(t,make(row('101',JSON.stringify(report())),row(id,raw)),['101',id]))
    assert.equal(out.status,1);assert.equal(out.stdout,'');assert.equal(out.stderr.trim(),'Extraction rejected: '+reason)
  }
})
test('wrong scalar/list shape, ambiguous units and mismatched cast identities closed',async t=>{
  for(const mutate of [
    r=>{r.actions[0].targets='bad'},r=>{r.units.push(r.units[0])},r=>{r.actions[0].targets[0].buffChanges[0].buffDuration={}},
    r=>{r.actions[0].targets[0].buffChanges[0].effectChanges=[null]},r=>{r.actions.push(act(1,2,15,1,[],987))},
    r=>{r.actions.push(act(1,2,15,6))},r=>{r.actions.push(act(44,2,0,1,[hit({})]))}
  ]){
    const r=report();mutate(r);await assert.rejects(measure501645(await fixture(t,basic(r))),/report-shape|inconsistent-cast/)
  }
})
test('CLI requires explicit opt-in and returns aggregate only',async t=>{
  const absent=cli()
  assert.equal(absent.status,1);assert.equal(absent.stdout,'');assert.equal(absent.stderr.trim(),'Extraction rejected: arguments')
  const r=report();r.outcome='never_echo_outcomes'
  const out=cli(await fixture(t,basic(r)))
  assert.equal(out.status,0);assert.equal(out.stderr,'')
  assert.equal(JSON.parse(out.stdout).positiveHits,7)
  assert.doesNotMatch(out.stdout,/101|never_echo|caster|index|synthetic\.csv/)
})

test('only canonical historical CSV and payload version accepted, with no row data on failure',async t=>{
  for (const [outer,inner] of [
    ['8',999],['unrecognized','unrecognized'],['8',undefined],['9',9],['8','8'],
    ['08',8],['8.0',8],['+8',8],[' 8',8],['8 ',8],['8',null],['8',true],['8',{}]
  ]) {
    const r=report('102');r.version=inner
    const out=cli(await fixture(t,make(row('101',JSON.stringify(report())),row('102',JSON.stringify(r),outer)),['101','102']))
    assert.equal(out.status,1);assert.equal(out.stdout,'');assert.equal(out.stderr.trim(),'Extraction rejected: report-version')
  }
})
test('conservative critical flag encodings: reject objects, arrays, strings and unsupported numbers',async t=>{
  for (const flag of [{},[],[0],'false','0','1','',2,-1,.5]) {
    const r=report('102');r.actions.push(act(1,2,14,1,[hit(50,flag)]))
    const out=cli(await fixture(t,make(row('101',JSON.stringify(report())),row('102',JSON.stringify(r))),['101','102']))
    assert.equal(out.status,1);assert.equal(out.stdout,'');assert.equal(out.stderr.trim(),'Extraction rejected: critical-flag')
  }
})
test('first caster missing: do not repair legacy attribution; still reject contradictory later owners',async t=>{
  const r=report('102'); r.actions=[act(1,1,1,undefined),act(1,2,2,1,[hit(100)]),act(1,2,3,null,[hit(100)]),act(1,2,4,1,[hit(100)])]
  const makeCase=()=>fixture(t,make(row('101',JSON.stringify(report())),row('102',JSON.stringify(r))),['101','102'])
  const x=await measure501645(await makeCase());assert.equal(x.casts,2);assert.equal(x.positiveHits,7)
  r.actions.push(act(1,2,5,6,[hit(100)]))
  const out=cli(await makeCase());assert.equal(out.status,1);assert.equal(out.stdout,'')
  assert.equal(out.stderr.trim(),'Extraction rejected: inconsistent-cast')
})

function projected () {
  const units=Array.from({length:10},(_,i)=>({
    index:i+1,unitType:1,summonId:0,heroId:i===0?50016:i===6?50006:60000+i,rankLv:26,
    weapon:i===6?30:15,skills:[{skillId:i===6?500655:501645,slot:2,skillLv:i===6?40:35}],
    effects:[eff(50015,100)]}))
  const sides=[0,1].map(side=>({ npc:false,monster:0, heroes:units.slice(side*5,side*5+5).map(u=>({unitIndex:u.index,id:u.heroId,weapon:u.weapon,star:u.rankLv,skills:structuredClone(u.skills)})) }))
  return { id:'101',version:8,type:8,sides,units,actions:[
    {...act(11,1,1,1,[{index:6}]),effectId:5016450,order:1},
    {...act(51,1,3,7,[{index:6}],500655),effectId:5006550,order:2},
    {...act(51,3,5,7,[{index:6,buffChanges:[{buffId:500615,buffDuration:'8005',
      skillLevel:40,effectChanges:[{effectId:76051,value:Math.fround(.320)}]}]}],500655),effectId:5006550,order:3},
    {...act(11,2,9,1,[hit(50,0)]),effectId:5016450,order:4}
  ]}
}
test('typed diagnostic measures only actual accepted ratios; explicit noncrit and exact direct packet required', async t=>{
  const r=projected(), h=r.actions.at(-1), add=x=>r.actions.push({...h,time:10+r.actions.length,order:10+r.actions.length,...x})
  add({targets:[hit(50,false)]});add({targets:[hit(50,null)]});add({targets:[hit(50)]})
  add({phase:4});add({actionParamType:1});add({targets:[{...hit(50,0),attackBack:true}]})
  add({targets:[hit(50,true)]});add({targets:[hit(0,false)]})
  const opts=await fixture(t,basic(r)), old=await measure501645(opts), a=await audit501645Projection(opts)
  assert.equal(old.damageOverAttack.n,7);assert.equal(a.acceptedLegacyRatios,7)
  assert.equal(a.matchingProjectedP2,2);assert.equal(a.exclusions.notExplicitNoncritical,2)
  assert.equal(a.exclusions.notExactDirectP2,3);assert.deepEqual(a.writerState,{active:0,inactive:0,unknown:2})
  assert.equal(a.withPriorProjectedMurphyGrant,2);assert.equal(a.unknownBreakdown.earlierMarkerOrPropertyDelta,2);assert.equal(a.matchedOldVsMarkerExcluded,null)
})
test('receipt is not serialized: favorable grant, removal, collision, reapplication, expiry and no delta are never activity proof',async t=>{
  for (const [label,edit,reason] of [
    ['exact projected writer',()=>{},'earlierMarkerOrPropertyDelta'],
    ['unverifiable exporter assertions',r=>Object.assign(r,{noncombined:true,originalOpeningWire:{trusted:true},writerState:'active'}),'earlierMarkerOrPropertyDelta'],
    ['removal',r=>{r.actions[2].targets[0].buffChanges[0].remove=true},'earlierMarkerOrPropertyDelta'],
    ['overwrite or reapply',r=>{r.actions[3].order=8;r.actions.push({...r.actions[2],id:52,time:7,order:7})},'earlierMarkerOrPropertyDelta'],
    ['other marker competing for same stat',r=>{r.actions[2].targets[0].buffChanges[0].buffId=204},'earlierMarkerOrPropertyDelta'],
    ['alternate direct write',r=>{r.actions[2].targets=[{index:6,effectChanges:[{effectId:76051,value:.32}]}]},'earlierMarkerOrPropertyDelta'],
    ['exclusive expiry boundary',r=>{r.actions[3].time=8005},'earlierMarkerOrPropertyDelta'],
    ['after absolute expiry',r=>{r.actions[3].time=8006},'earlierMarkerOrPropertyDelta'],
    ['same-time writer',r=>{r.actions[2].time=9},'ambiguousDeltaClock'],
    ['unordered writer',r=>{delete r.actions[2].order},'ambiguousDeltaClock'],
    ['earlier time but later order',r=>{r.actions[2].order=9},'ambiguousDeltaClock'],
    ['earlier time but same order',r=>{r.actions[2].order=r.actions[3].order},'ambiguousDeltaClock'],
    ['future time but earlier order',r=>{r.actions[2].time=10},'ambiguousDeltaClock'],
    ['future only',r=>{r.actions[2].time=10;r.actions[2].order=5},'noEarlierDeltaObserved'],
    ['missing changes',r=>{r.actions[2].targets=[]},'noEarlierDeltaObserved'],
    ['different recipient',r=>{r.actions[2].targets[0].index=8},'noEarlierDeltaObserved']
  ]) {
    const r=projected();edit(r)
    const a=await audit501645Projection(await fixture(t,basic(r)))
    assert.equal(a.matchingProjectedP2,1,label);assert.deepEqual(a.writerState,{active:0,inactive:0,unknown:1},label)
    assert.equal(a.unknownBreakdown[reason],1,label);assert.equal(a.matchedOldVsMarkerExcluded,null,label)
  }
})
test('wrong source/effect/carry/target, ambiguous actor incarnation or frame order cannot enter matching subset',async t=>{
  for (const edit of [
    r=>{r.units[0].heroId=50006}, r=>{r.units[0].skills=[]}, r=>{r.sides[1].npc=true},
    r=>{r.actions[3].effectId=5016451}, r=>{delete r.actions[3].effectId},
    r=>{r.actions[0].effectId=999}, r=>{r.actions[3].casterIndex=undefined},
    r=>{r.actions[0].targets=[]}, r=>{r.actions[3].targets=[hit(50,0),hit(2,false)]},
    r=>{r.actions.push({...r.actions[3],id:52,phase:3,targets:[]})},
    r=>{r.actions[0].time=12}, r=>{r.actions[0].order=7},
    r=>{r.actions.push({id:11,phase:1,skillId:501645,effectId:5016450,time:1,order:5,casterIndex:1})},
    r=>{r.actions.push({phase:9,casterIndex:6,time:8,order:5})}
  ]) {
    const r=projected();edit(r)
    const opts=await fixture(t,basic(r)), old=await measure501645(opts), a=await audit501645Projection(opts)
    assert.equal(a.acceptedLegacyRatios,old.damageOverAttack.n)
    assert.equal(a.matchingProjectedP2,0);assert.equal(Object.values(a.exclusions).reduce((x,y)=>x+y,0),a.acceptedLegacyRatios)
  }
})
test('typed opt-in CLI shares byte gate and does not print row data or claim a paired ratio',async t=>{
  const r=projected();r.privateNote='sensitive-synthetic';const opts=await fixture(t,basic(r))
  const run=()=>spawnSync(process.execPath,[script,'--audit-501645-projection','--csv',opts.csvPath,
    '--manifest',opts.manifestPath,'--manifest-sha256',opts.manifestSha256],{encoding:'utf8'})
  const out=run();assert.equal(out.status,0);assert.equal(out.stderr,'')
  assert.deepEqual(JSON.parse(out.stdout),await audit501645Projection(opts))
  assert.doesNotMatch(out.stdout,/101|sensitive|outcome|fixture|script|5016450/)
  await writeFile(opts.csvPath,basic(r).replace('sensitive-synthetic','changed-synthetic'));const bad=run()
  assert.equal(bad.status,1);assert.equal(bad.stdout,'');assert.equal(bad.stderr.trim(),'Extraction rejected: input-integrity')
})

test('prior projected grant is target-, source-, stage-, order- and absolute-expiry-specific, not status',async t=>{
  for (const [edit,n] of [
    [()=>{},1],
    [r=>{r.units[6].weapon=r.sides[1].heroes[1].weapon=15;r.units[6].skills[0].skillLv=r.sides[1].heroes[1].skills[0].skillLv=35
      const b=r.actions[2].targets[0].buffChanges[0];b.skillLevel=35;b.effectChanges[0].value=Math.fround(.305)},1],
    [r=>{r.units[6].rankLv=25},0], [r=>{r.units[6].skills[0].slot=1},0],
    [r=>{r.actions[2].targets[0].buffChanges[0].buffDuration='8000'},0],
    [r=>{r.actions[2].order=5},0], [r=>{r.actions[2].time=9},0],
    [r=>{r.actions[2].effectId=222},0], [r=>{r.actions[2].targets[0].index=8},0],
    [r=>{r.actions[2].targets[0].buffChanges[0].remove=true},0],
    [r=>{r.actions[3].time=8005},1] // observed a prior grant, NOT a currently active grant
  ]){
    const r=projected();edit(r);const a=await audit501645Projection(await fixture(t,basic(r)))
    assert.equal(a.withPriorProjectedMurphyGrant,n);assert.deepEqual(a.writerState,{active:0,inactive:0,unknown:1})
  }
})

test('opening summon and unit/roster contradictions abstain for the source, recipient and grant writer',async t=>{
  const baseline=await measure501645(await fixture(t,basic(projected())))
  for (const [label,i,mutate] of [
    ...[0,5,6].flatMap(i=>[
      ['nonzero summon',i,u=>{u.summonId=77}],['omitted summon',i,u=>{delete u.summonId}],
      ['null summon',i,u=>{u.summonId=null}],
      ['roster EW differs',i,(u,h)=>{h.weapon=u.weapon+1}],
      ['roster rank differs',i,(u,h)=>{h.star=u.rankLv+1}],
      ['roster skill differs',i,(u,h)=>{h.skills[0].skillId++}],
      ['roster slot differs',i,(u,h)=>{h.skills[0].slot++}],
      ['roster skill level differs',i,(u,h)=>{h.skills[0].skillLv--}],
      ['only the ID/slot roster link remains',i,(u,h)=>{delete h.star;delete h.weapon;delete h.skills}]
    ]),
    ['wrong EW15 aid in EW30 tactic slot',6,(u,h)=>{
      const other={skillId:500660,skillLv:1,slot:2}
      u.skills.push(other);h.skills.push({...other})
    }],
    ['wrong EW15 aid in separate EW30 slot',6,(u,h)=>{
      const other={skillId:500661,skillLv:1,slot:4}
      u.skills.push(other);h.skills.push({...other})
    }],
    ['base Murphy plus EW carry',6,(u,h)=>{
      const other={skillId:500615,skillLv:30,slot:4}
      u.skills.push(other);h.skills.push({...other})
    }],
    ['zero weapon on both Tesla projections',0,(u,h)=>{u.weapon=h.weapon=0}],
    ['Tesla base normal and EW normal in different slots',0,(u,h)=>{
      const other={skillId:501605,skillLv:35,slot:1}
      u.skills.push(other);h.skills.push({...other})
    }]
  ]) {
    const r=projected(), h=r.sides[Math.floor(i/5)].heroes[i%5]
    mutate(r.units[i],h); const opts=await fixture(t,basic(r))
    const old=await measure501645(opts), a=await audit501645Projection(opts)
    assert.deepEqual(old,baseline,label)
    assert.equal(a.acceptedLegacyRatios,1,label)
    assert.equal(a.matchingProjectedP2,i===6 ? 1 : 0,label)
    assert.deepEqual(a.writerState,{active:0,inactive:0,unknown:i===6?1:0},label)
    assert.equal(a.withPriorProjectedMurphyGrant,0,label);assert.equal(a.matchedOldVsMarkerExcluded,null,label)
  }
})
test('EW stage companions may be reordered; missing opening evidence is never restored from one side',async t=>{
  const r=projected(), u=r.units[6], h=r.sides[1].heroes[1]
  const companion={skillId:500662,skillLv:1,slot:4}
  u.skills.push(companion);h.skills.unshift({...companion})
  const audit=async()=>audit501645Projection(await fixture(t,basic(r)))
  assert.equal((await audit()).withPriorProjectedMurphyGrant,1)
  delete u.skills
  const a=await audit();assert.equal(a.withPriorProjectedMurphyGrant,0)
  assert.deepEqual(a.writerState,{active:0,inactive:0,unknown:1})
})
