import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../src/read.js'
import {schema} from '../src/schema.js'
import {deidentify} from '../src/pool.js'
import {toPlayer,parsePlayers,fillSquadFromReport,restoreSimulationInputs,playerKey} from '../src/players.js'
import {builtinModel4,lineUp4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'

const reportId='1111111111111111111'
const u=n=>{const out=[];let x=BigInt(n);while(x>=128n){out.push(Number(x&127n)|128);x>>=7n};return Buffer.from([...out,Number(x)])}
const v=(f,n)=>Buffer.concat([u(f*8),u(n)])
const l=(f,parts)=>{const bytes=Buffer.concat(parts);return Buffer.concat([u(f*8+2),u(bytes.length),bytes])}
const user=label=>l(6,[l(1,[l(2,[Buffer.from(label)])]),v(6,1_000_000)])
const skill=(id,slot=1)=>l(5,[v(1,id),v(2,30),v(3,slot)])
const fx=(id,n)=>{const b=Buffer.alloc(4);b.writeFloatLE(n);return l(6,[v(1,id),u(21),b])}
const types=[50006,50009,50015,50018,50019,50007,50017,50016,50021,50022]
const skills=[500645,500905,501545,501845,501905,500705,501755,501645,502145,502205]
const huge='9007199254740993'
const startCases=[{opening:45_000,max:100_000},{opening:100_000,max:100_000},{max:100_000},
  {opening:0,max:100_000},{opening:huge,max:huge}]
const snapshotId=p=>p.reportId+':'+p.side

function bytes(rows=startCases) {
  return Buffer.concat([v(1,reportId),v(2,8),v(20,8),user('Synthetic A'),user('Synthetic B'),
    ...types.map((id,i)=>{
      const {opening,max}=rows[i%5]
      return l(8,[v(1,id),v(3,i+1),v(16,1),v(10,5),v(8,333),
        ...(max===undefined?[]:[v(7,max)]),...(opening===undefined?[]:[v(9,opening)]),
        skill(skills[i]),fx(50015,6000+i)])
    })])
}
const omit=p=>({...p,heroes:p.heroes.map(({reportHp,...h})=>h)})
const info=p=>p.heroes.map(h=>h.reportHp)
const exported=players=>JSON.stringify({v:1,players})

test('exact field presence and 64-bit decimals survive parse, save shape and v1 JSON export/import without outcomes',()=>{
  const schemaUnit=schema['.protobuf.LwBattleUnit']
  assert.deepEqual([schemaUnit['7'].slice(0,2),schemaUnit['9'].slice(0,2)],[['maxHp',3],['hpBeforeStart',3]])
  const report=read(bytes()), players=[0,1].map(side=>toPlayer(report,side))
  const want=[{opening:'45000',max:'100000'},{opening:'100000',max:'100000'},{max:'100000'},
    {opening:'0',max:'100000'},{opening:huge,max:huge}]
  const loaded=parsePlayers(exported(structuredClone(players)),{snapshots:true})
  assert.deepEqual(loaded,JSON.parse(exported(players)).players)
  for(const [side,p] of players.entries()) {
    assert.deepEqual(info(report.sides[side]),want)
    assert.deepEqual(info(p),want)
    assert.deepEqual(p.heroes.map(h=>h.hp),[45000,100000,100000,0,Number(huge)])
    for(const h of p.heroes) for(const key of ['hpAfter','unitIndex','unitType','originalInstance','damage','stat'])
      assert.equal(Object.hasOwn(h,key),false)
  }
  const pool=deidentify(report)
  for(const side of pool.sides) assert.ok(side.heroes.every(h=>!Object.hasOwn(h,'reportHp')))
  assert.deepEqual(info(report.sides[0]),want)
  const partial=toPlayer(read(bytes([{opening:123},{},{},{},{}])),0)
  assert.deepEqual(partial.heroes[0].reportHp,{opening:'123'})
  assert.equal(Object.hasOwn(partial.heroes[1],'reportHp'),false)
})

test('legacy JSON stays legacy; guarded reattachment follows a unique hero across a reorder and preserves edits',()=>{
  const report=read(bytes()), source=toPlayer(report,1), legacy=omit(source)
  assert.deepEqual(parsePlayers(exported([legacy]),{snapshots:true}),JSON.parse(exported([legacy])).players)
  legacy.heroes.reverse()
  legacy.heroes[2].gear=[{equipId:420106,equipLv:5}]
  const restored=restoreSimulationInputs(legacy,report)
  assert.equal(restored.key,legacy.key)
  assert.deepEqual(info(restored),[undefined,...info(source).slice(0,4).reverse()]) // rounded unsafe HP cannot repair a legacy receipt
  assert.deepEqual(JSON.parse(exported([omit(restored)])),JSON.parse(exported([legacy])))
  assert.equal(restoreSimulationInputs(restored,report),restored)
  const changed=omit(source);changed.heroes[0].hp=44_999
  assert.equal(restoreSimulationInputs(changed,report).heroes[0].reportHp,undefined)
  const duplicate=omit(source);duplicate.heroes[0].id=duplicate.heroes[1].id
  assert.ok(info(restoreSimulationInputs(duplicate,report)).every(x=>x===undefined))
  assert.equal(restoreSimulationInputs(legacy,{...report,id:'2222222222222222222'}),legacy)
  assert.equal(fillSquadFromReport(legacy,toPlayer(report,0)),legacy)
  const known={...source,heroes:source.heroes.map(h=>({...h,reportHp:{...h.reportHp}}))}
  known.heroes[0].reportHp.max='120000'
  assert.equal(restoreSimulationInputs(known,report),known)
})

test('import strips invented nested data, refuses malformed explicit fields and never changes simulation HP',()=>{
  const [a,b]=[0,1].map(side=>toPlayer(read(bytes()),side)), extras=structuredClone(a)
  extras.heroes[0].reportHp.terminal='333'
  extras.heroes[1].reportHp.opening=100_000 // wrong input type must not impersonate a missing opening
  extras.heroes[2].reportHp.max='18446744073709551616'
  extras.heroes[3].hp=1 // contradicts the supplied opening
  extras.heroes[4].reportHp.max='09007199254740993'
  const [loaded]=parsePlayers(exported([extras]),{snapshots:true})
  assert.deepEqual(info(loaded),[{opening:'45000',max:'100000'},undefined,undefined,undefined,undefined])
  assert.deepEqual(loaded.heroes.map(h=>h.hp),extras.heroes.map(h=>h.hp))
  assert.deepEqual(lineUp4(a),lineUp4(omit(a)))
  assert.equal(playerKey(a),playerKey(omit(a)))
  for(const engineVersion of ['v4','v4.1']) for(const seed of [1397,3929]) {
    const run=(x,y)=>simulate4WithEngine(x,y,{...builtinModel4,cap:5,seed},4,{engineVersion,trace:true,taken:true})
    assert.deepEqual(run(a,b),run(omit(a),omit(b)))
  }
})

test('built Worker preserves report HP through both JSON storage modes and only repairs a legacy duplicate on the BIN path',async t=>{
  const worker=(await import('../dist/server/index.js')).default
  const env={SUPABASE_URL:'https://synthetic.example',SUPABASE_KEY:'ephemeral',SUPABASE_SERVICE_KEY:'ephemeral',WARLOG_ROW:'synthetic'}
  let blob
  const rows=new Map(), patches=[]
  const created_at='2026-12-19T00:00:00Z'
  t.mock.method(globalThis,'fetch',async (url,init={})=>{
    const {pathname,searchParams}=new URL(url)
    if(pathname.endsWith('/libraries')) {
      if(init.method==='POST') { blob=JSON.parse(init.body)[0].blob;return new Response(null,{status:201}) }
      return Response.json(blob?[{blob}]:[])
    }
    assert.ok(pathname.endsWith('/player_squads'))
    if(init.method==='POST') {
      for(const row of JSON.parse(init.body)) {
        const key=row.report_id+':'+row.side
        if(!rows.has(key)) rows.set(key,{payload:row.payload,created_at})
      }
      return new Response(null,{status:201})
    }
    if(searchParams.has('report_id')) {
      const key=searchParams.get('report_id').slice(3)+':'+searchParams.get('side').slice(3)
      if(init.method==='PATCH') {
        assert.equal(searchParams.get('payload->>_repairRevision'),'is.null')
        const payload=JSON.parse(init.body).payload
        const row={payload,created_at};rows.set(key,row);patches.push(key)
      }
      return Response.json(rows.has(key)?[rows.get(key)]:[])
    }
    return Response.json([...rows.values()])
  })
  const call=(env,{method='GET',body,bin=false,side}={})=>worker.fetch(new Request('https://warlog.test/players'+
    (side===undefined?'':'?side='+side),{method,body,headers:body===undefined?{}:{'content-type':bin?'application/octet-stream':'application/json'}}),env)
  const parsed=read(bytes()), a=toPlayer(parsed,0), b=toPlayer(parsed,1)
  assert.equal((await call(env,{method:'PUT',body:exported([a,b])})).status,200)
  assert.deepEqual((await (await call(env)).json()).players.map(info),[info(a),info(b)])
  const rowEnv={...env,WARLOG_PLAYERS_MODE:'rows'}
  assert.equal((await call(rowEnv,{method:'POST',body:exported([omit(a),b])})).status,200)
  assert.deepEqual((await (await call(rowEnv)).json()).players.map(info),[info(omit(a)),info(b)])
  assert.equal((await call(rowEnv,{method:'POST',body:exported([a])})).status,200)
  assert.ok(info(rows.get(snapshotId(a)).payload).every(x=>x===undefined))
  const fixed=await call(rowEnv,{method:'POST',body:bytes(),bin:true,side:0})
  assert.equal(fixed.status,200)
  const [repaired]=(await fixed.json()).players
  assert.deepEqual(info(repaired),[...info(a).slice(0,4),undefined])
  assert.deepEqual(patches,[snapshotId(a)])
  assert.deepEqual(info(rows.get(snapshotId(b)).payload),info(b))
  assert.equal(Object.hasOwn(repaired,'_repairRevision'),false)
  assert.deepEqual((await (await call(rowEnv)).json()).players.map(info),[info(repaired),info(b)])
})
