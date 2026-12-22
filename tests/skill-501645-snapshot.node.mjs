import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { writeFileSync, renameSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { measure501645 } from '../scripts/skill-501645-snapshot.mjs'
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
