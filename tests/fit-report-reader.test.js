import assert from 'node:assert/strict'
import { test, vi } from 'vitest'
import { createFitDbRequest } from '../scripts/fit-db-request.mjs'
import { readFitReports } from '../scripts/fit-report-reader.mjs'

const env={SUPABASE_URL:'https://mock-fit.invalid/',SUPABASE_KEY:'DONT-LOG-SYNTHETIC-KEY'}
const rowsOf=n=>Array.from({length:n},(_,i)=>{
 const id=String(1000000000000000001n+BigInt(i))
 const created_at='2026-12-17T21:17:00.'+String(Math.floor(i/2)).padStart(6,'0')+'+00:00'
 return {id,created_at,version:8,payload:JSON.stringify({id,version:8,sides:[{},{}],mock:'DONT-LOG-ROW'})}
})
const meta=row=>({id:row.id,version:row.version,created_at:row.created_at})
const manifests=(rows,total=rows.length)=>Response.json(rows,
 {headers:{'content-range':rows.length?'0-'+(rows.length-1)+'/'+total:'*/0'}})
const keys=u=>{
 const s=u.searchParams.get('id');assert(/^in\.\([0-9,]+\)$/.test(s));return s.slice(4,-1).split(',')
}
function fixture(rows, overrides={}){
 const byId=new Map(rows.map(r=>[r.id,r])), calls=[], records=[], sleeps=[]
 let nm=0,np=0
 const fetchWith=async(url,options)=>{
  const u=new URL(url)
  assert.equal(u.hostname,'mock-fit.invalid');assert.equal(u.pathname,'/rest/v1/reports')
  assert.equal(options.method??'GET','GET');assert.equal(options.headers.Authorization,'Bearer '+env.SUPABASE_KEY)
  if (u.searchParams.get('select')==='id,version,created_at'){
   assert.equal(u.searchParams.get('order'),'created_at.asc,id.asc')
   assert.equal(options.headers.Prefer,'count=exact')
   calls.push('manifest');nm++
   return overrides.manifest?.(rows.map(meta),nm,u)??manifests(rows.map(meta))
  }
  assert.equal(u.searchParams.get('select'),'id,version,created_at,payload')
  const ids=keys(u);assert.equal(Number(u.searchParams.get('limit')),ids.length);assert(ids.length<=8)
  const p=ids.map(id=>byId.get(id));assert(p.every(Boolean))
  calls.push(p.length);np++
  return overrides.page?.(p,np,u)??Response.json(p)
 }
 const request=createFitDbRequest({fetchWith,record:r=>records.push(r),sleep:async n=>sleeps.push(n),jitter:()=>0})
 return {run:opts=>readFitReports(env,request,opts),calls,records,sleeps}
}
const rejects=(s,kind,opts)=>assert.rejects(s.run(opts),e=>e.name==='FitCohortError'&&e.kind===kind&&!e.message.includes('DONT-LOG'))
test('117 records stay complete and in chronological microsecond/id order across bounded batches and a second pass',async()=>{
 const rows=rowsOf(117), f=fixture(rows,{page:r=>Response.json([...r].reverse())})
 const r=await f.run()
 assert.equal(r.sourceRows,117);assert.equal(r.excludedNonPvp,0);assert.equal(r.payloadPages,30)
 assert.deepEqual(r.reports.map(r=>r.id),rows.map(r=>r.id))
 assert.deepEqual(f.calls,['manifest',...Array(14).fill(8),5,...Array(14).fill(8),5,'manifest'])
 const passBytes=Buffer.byteLength(JSON.stringify(rows.map(meta)))+Array.from({length:15},(_,i)=>Buffer.byteLength(JSON.stringify(rows.slice(i*8,(i+1)*8)))).reduce((a,b)=>a+b,0)
 assert.equal(r.successfulResponseBytes,2*passBytes) // exact synthetic GET byte cost of the repeat
})
test('keeps only the old explicit non-PvP exclusion, reporting its count',async()=>{
 const rs=rowsOf(4)
 for(const [i,x] of [[1,{monster:42}],[3,{npc:true}]])rs[i].payload=JSON.stringify({id:rs[i].id,version:8,sides:[x,{}]})
 const r=await fixture(rs).run()
 assert.equal(r.sourceRows,4);assert.equal(r.excludedNonPvp,2)
 assert.deepEqual(r.reports.map(h=>h.id),[rs[0].id,rs[2].id])
})
test('requires a valid exact range; empty exact manifests do not trigger payload reads',async()=>{
 const r=fixture([]);assert.equal((await r.run()).reports.length,0);assert.deepEqual(r.calls,['manifest','manifest'])
 await rejects(fixture(rowsOf(1),{manifest:r=>Response.json(r)}),'missing-exact-count')
 await rejects(fixture(rowsOf(1),{manifest:r=>Response.json(r,{headers:{'content-range':'0-0/*'}})}),'missing-exact-count')
})
test('refuses truncated manifests and a cohort exceeding configured row cap',async()=>{
 await rejects(fixture(rowsOf(2),{manifest:r=>manifests(r.slice(0,1),2)}),'incomplete-manifest')
 await rejects(fixture(rowsOf(3),{manifest:r=>manifests(r.slice(0,2),3)}),'cohort-row-limit',{maxRows:2})
})
test('Supabase-style 1000 of 1001 cannot turn into a silently truncated fit',async()=>{
 const s=fixture(rowsOf(1001),{manifest:r=>manifests(r.slice(0,1000),1001)})
 await rejects(s,'cohort-row-limit');assert.deepEqual(s.calls,['manifest'])
})
test('cannot exceed the total request-page limit even with smaller batch size',async()=>{
 const s=fixture(rowsOf(126));await rejects(s,'cohort-page-limit',{pageRows:1})
 assert.deepEqual(s.calls,['manifest'])
})
test('rejects duplicate IDs, unsafe labels and nonchronological manifests',async()=>{
 await rejects(fixture(rowsOf(2),{manifest:r=>manifests([r[0],r[0]])}),'duplicate-manifest-id')
 await rejects(fixture(rowsOf(2),{manifest:r=>manifests([...r].reverse())}),'nonchronological-manifest')
 await rejects(fixture(rowsOf(2),{manifest:r=>manifests([{...r[0],id:'DONT-LOG-(NOT A DECIMAL ID)'},r[1]])}),'invalid-row-metadata')
 await rejects(fixture(rowsOf(1),{manifest:r=>manifests([{...r[0],created_at:'DONT-LOG-INVALID'}])}),'invalid-row-timestamp')
})
test('does not silently tolerate a missing or unknown payload row in any page',async()=>{
 await rejects(fixture(rowsOf(4),{page:(p,n)=>n===2?Response.json(p.slice(1)):null}),'incomplete-payload-page',{pageRows:2})
 await rejects(fixture(rowsOf(4),{page:p=>Response.json([p[0],p[0]])}),'wrong-or-duplicate-payload-row',{pageRows:2})
 await rejects(fixture(rowsOf(2),{page:p=>Response.json([{...p[0],id:'9999999999999999999'},p[1]])}),'wrong-or-duplicate-payload-row')
})
test('fails closed on a malformed report, mismatched stored ID/version or missing side',async()=>{
 for(const [kind,alter] of [
  ['invalid-report-json',()=> 'DONT-LOG-RAW'],
  ['payload-identity-mismatch',p=>JSON.stringify({...p,id:'99999'})],
  ['payload-identity-mismatch',p=>JSON.stringify({...p,version:9})],
  ['invalid-report-sides',p=>JSON.stringify({...p,sides:[null,{}]})]
 ]){
  const rs=rowsOf(2);rs[1].payload=alter(JSON.parse(rs[1].payload))
  await rejects(fixture(rs),kind)
 }
})
test('fails closed on metadata moving or an in-place refresh with the same version',async()=>{
 await rejects(fixture(rowsOf(2),{page:p=>Response.json([{...p[0],version:9},p[1]])}),'payload-row-metadata-moved')
 const s=fixture(rowsOf(2),{page:(p,n)=>n===2?Response.json([{...p[0],payload:p[0].payload+' '},p[1]]):null})
 await rejects(s,'payload-changed-during-read')
 assert.deepEqual(s.calls,['manifest',2,2])
})
test('will not fit an earlier snapshot if a new upload or deletion changes membership',async()=>{
 const rs=rowsOf(5)
 await rejects(fixture(rs.slice(0,4),{manifest:(r,n)=>n===2?manifests(rs.map(meta)):null}),'manifest-changed-during-read')
 await rejects(fixture(rs,{manifest:(r,n)=>n===2?manifests(r.slice(1)):null}),'manifest-changed-during-read')
})
test('the stability check cannot see a same-version rewrite after its last payload observation',async()=>{
 const rs=rowsOf(1)
 const s=fixture(rs,{manifest:(ms,n)=>{
  if(n===2)rs[0].payload=JSON.stringify({...JSON.parse(rs[0].payload),mock:'NEW-AFTER-VERIFICATION'})
  return manifests(ms)
 }})
 const c=await s.run();assert.equal(c.reports[0].mock,'DONT-LOG-ROW')
 assert.notEqual(c.reports[0].mock,JSON.parse(rs[0].payload).mock)
})
test('a later PostgreSQL 57014 is bounded to three attempts and never returns earlier pages',async()=>{
 const s=fixture(rowsOf(4),{page:(r,n)=>n>=2?Response.json({code:'57014',message:'DONT-LOG-DB-SQL'}, {status:500}):null})
 await assert.rejects(s.run({pageRows:2}),e=>e.name==='FitDbError'&&e.info.providerCode==='57014'&&e.info.attempt===3&&e.info.operation==='read-reports-page')
 assert.deepEqual(s.sleeps,[250,500]);assert.deepEqual(s.calls,['manifest',2,2,2,2])
 assert(!JSON.stringify(s.records).includes('DONT-LOG'))
})
test('charges read caps across pages, rather than deciding after a heavy parse',async()=>{
 const rs=rowsOf(3), maxBytes=Buffer.byteLength(JSON.stringify(rs.map(meta)))+Buffer.byteLength(JSON.stringify([rs[0]]))+1
 const s=fixture(rs)
 await assert.rejects(s.run({pageRows:1,maxBytes}),e=>e.name==='FitDbError'&&e.info.kind==='cohort-byte-limit'&&e.info.attempt===1)
 assert.deepEqual(s.calls,['manifest',1,1])
})
test('also charges decoded chunks from failed successful-response attempts',async()=>{
 const rs=rowsOf(1),maxBytes=Buffer.byteLength(JSON.stringify(rs.map(meta)))+Buffer.byteLength(JSON.stringify(rs))+5
 const s=fixture(rs,{page:(p,n)=>{
  if(n!==1)return null
  let i=0
  return new Response(new ReadableStream({pull(c){
   if(i++===0)c.enqueue(Buffer.from('["DONT-LOG-START'))
   else c.error(new TypeError('DONT-LOG-SOCKET',{cause:{code:'UND_ERR_SOCKET'}}))
  }}))
 }})
 await assert.rejects(s.run({maxBytes}),e=>e.info.kind==='cohort-byte-limit'&&e.info.attempt===2)
 assert.deepEqual(s.sleeps,[250])
 assert(!JSON.stringify(s.records).includes('DONT-LOG'))
})
test('stops streaming an oversized individual metadata response',async()=>{
 let cancelled=false,n=0
 const s=fixture(rowsOf(1),{manifest:()=>new Response(new ReadableStream({
  pull(c){n++;c.enqueue(Buffer.alloc(1024**2,65))},
  cancel(){cancelled=true}
 }))})
 await assert.rejects(s.run(),e=>e.info.kind==='response-byte-limit'&&e.info.attempt===1)
 assert(cancelled);assert(n<=3);assert.deepEqual(s.calls,['manifest'])
})
// Control only elapsed time and the whole-cohort timeout. The reader's real
// abort composition, request path and error checks still run. A 20 ms clock
// starts before the manifest, not when the first payload page begins.
const deadlineMs=20
function controlCohortDeadline(){
 let now=0
 const deadline=new AbortController()
 const nativeTimeout=AbortSignal.timeout
 const clock=vi.spyOn(performance,'now').mockImplementation(()=>now)
 const timer=vi.spyOn(AbortSignal,'timeout').mockImplementation(ms=>
  ms===deadlineMs?deadline.signal:nativeTimeout.call(AbortSignal,ms))
 return {
  reachDeadline:()=>{now=deadlineMs},
  fireTimeout:()=>deadline.abort(new DOMException('Synthetic cohort deadline','TimeoutError')),
  assertArmed:()=>assert.deepEqual(timer.mock.calls.filter(([ms])=>ms===deadlineMs),[[deadlineMs]]),
  restore:()=>{timer.mockRestore();clock.mockRestore()}
 }
}
test('elapsed cohort deadline during the manifest refuses to start any payload page',async()=>{
 const time=controlCohortDeadline()
 try{
  const s=fixture(rowsOf(2),{manifest:rows=>{
   time.reachDeadline()
   return manifests(rows)
  }})
  await rejects(s,'cohort-read-deadline-or-cancelled',{deadlineMs})
  time.assertArmed()
  assert.deepEqual(s.calls,['manifest'])
  assert.deepEqual(s.sleeps,[])
 }finally{time.restore()}
})
test('one stalled page cannot outrun the whole-cohort deadline',async()=>{
 const time=controlCohortDeadline()
 const entered=Promise.withResolvers()
 try{
  // Deliberately never resolve the mocked transport, even on abort. The
  // reader's whole-cohort watchdog must reject without waiting for it.
  const s=fixture(rowsOf(2),{page:()=>{
   entered.resolve()
   return new Promise(()=>{})
  }})
  const failure=rejects(s,'cohort-read-deadline-or-cancelled',{deadlineMs})
  await Promise.race([
   entered.promise,
   failure.then(()=>assert.fail('the reader stopped before entering the first payload page'))
  ])
  time.assertArmed()
  assert.deepEqual(s.calls,['manifest',2])
  time.fireTimeout()
  await failure
  assert.deepEqual(s.calls,['manifest',2])
  assert.deepEqual(s.sleeps,[])
 }finally{time.restore()}
})
test('already-cancelled caller makes zero requests; invalid bounds cannot override limits',async()=>{
 const s=fixture(rowsOf(2)), controller=new AbortController();controller.abort()
 await rejects(s,'cohort-read-deadline-or-cancelled',{signal:controller.signal})
 await rejects(s,'invalid-read-limits',{pageRows:9})
 assert.deepEqual(s.calls,[])
})
