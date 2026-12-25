import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {carry,identity,scalar,speed,float} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read,sameLuciusAidReportOrigin} from '../src/read.js'
import {toPlayer,restoreSimulationInputs,fillSquadFromReport,withPlayerKey, captureLuciusAidHpSelection, luciusAidHpOriginState, sliceLuciusAidLineup, prepareLuciusAidPlayer, withLuciusAidImportedAt} from '../src/players.js'
import {fillWeaponStrengthen} from '../src/squad-backfill.js'
import {hasLuciusAidHpWireWitness,agreesLuciusAidHpWire,luciusAidOriginalOpeningHp} from '../src/lucius-aid-hp-wire.js'
import * as proofModule from '../src/lucius-aid-hp-proof.js'
import {init} from '../src/player-card.js'
import {luciusAidParentReport,luciusAidOpeningHpProof} from '../src/sim41-lucius-aid-parent.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {builtinModel4,lineUp4} from '../src/sim4.js'
const msg=(tag,body)=>{const a=scalar(tag,0).slice(0,-1);a[0]+=2;return [...a,...scalar(1,body.length).slice(1),...body]}
const text=s=>[...new TextEncoder().encode(s)]
const heroIds=[[50007,50009,50022,50010,50012],[50006,50016,50017,50014,50012]]
const normal=new Map([[50007,500705],[50009,500905],[50022,502205],[50010,501005],[50012,501205],
 [50006,500605],[50016,501605],[50017,501705],[50014,501405]])
const H=50021,P=502145,reportId=987654321000000123n
const allOpening=[200,100,160,180,190],allMax=[300,200,300,300,300]
function bytes({side=0,owner=0,ew=30,opening=allOpening,max=allMax,mode=8,support=false,parent=true,
  unitEdit=(_j,_k,row)=>row,rootExtra=[],id=reportId,uid='INVENTED',unitWrap=(j,k,b)=>msg(8,b)}={}){
 const child=ew===30?502190:502180,team=ew===30?502165:ew>=10?502155:502115
 const rows=[[P,30,1],[team,30,2],[502125,30,3],[502135,1,4],[child,1,5],...(ew>=20?[[502170,1,6]]:[])]
 if(!parent)rows.shift()
 const units=Array.from({length:10},(_,i)=>{
  const j=Math.floor(i/5),k=i%5,focal=j===side&&k===owner,id=focal?H:heroIds[j][k]
  const h=j===side?opening[k]:100000000,m=j===side?max[k]:100000000
  const parts={id:scalar(1,id),index:scalar(3,i+1),type:scalar(16,1),level:scalar(2,150),rank:scalar(10,26),
    max:scalar(7,m),opening:scalar(9,h),after:scalar(8,1),
    identity:identity(focal?ew:0,0,0),carry:focal?rows.flatMap(s=>carry(...s)):carry(normal.get(id),30,1),
    effects:speed(float(2,focal?10000:1000),50015)}
  return unitWrap(j,k,Object.values(unitEdit(j,k,parts)).flat(Infinity).filter(x=>x!=null))
 }).flat()
 return Uint8Array.from([...scalar(1,id),...scalar(2,mode),...scalar(20,8),
  ...msg(6,msg(1,msg(1,text(uid+'-LEFT')))),...msg(6,msg(1,msg(1,text(uid+'-RIGHT')))),
  ...units,...rootExtra,...(support?msg(8,[...scalar(1,1000000),...scalar(2,50),...scalar(3,side===0?13:14),
    ...scalar(16,4),...scalar(7,9000),...scalar(9,9000)]):[])])
}
function make(opts={}){
 const side=opts.side??0,b=bytes(opts),view=read(b,{openingWire:opts.enhanced===true}),player=toPlayer(view,side)
 return {b,view,player,side,opts}
}
const trustedLineup=player=>sliceLuciusAidLineup(player,init(player).h)
function prepare(f,{selected=f.player,lineup=trustedLineup(selected),view=f.view,b=f.b,restore=view,copy=true,context=undefined}={}){
 const proof=context===undefined?captureLuciusAidHpSelection(selected,lineup):context
 const derived=copy?prepareLuciusAidPlayer(selected,lineup):{...selected,heroes:lineup}
 const prepared=restoreSimulationInputs(derived,restore)
 const parent=luciusAidParentReport(prepared,view,b,selected,proof)
 return {prepared,parent,proof,receipt:luciusAidOpeningHpProof(prepared,parent),lineup,selected,view}
}
const who=(f,k)=>[String(reportId),f.side,k+1,f.player.heroes[k].id]
const edit=(side,k,field,value)=>(j,i,row)=>j===side&&i===k?{...row,[field]:value}:row
const overlong=(tag,v)=>{const b=scalar(tag,v);b[b.length-1]|=128;b.push(0);return b}
test('ordinary view is corroboration only; exact cached enhanced source + pre-copy lineage creates private opening receipt',()=>{
 const f=make(),enhanced=read(f.b,{openingWire:true})
 assert.equal(hasLuciusAidHpWireWitness(f.view),true);assert.equal(luciusAidOriginalOpeningHp(f.view,...who(f,0)),null)
 assert.ok(luciusAidOriginalOpeningHp(enhanced,...who(f,0)))
 assert.equal(agreesLuciusAidHpWire(f.view,enhanced),true)
 assert.equal(luciusAidHpOriginState(f.player),'bound')
 const {prepared,parent,receipt}=prepare(f)
 assert.ok(parent);assert.ok(receipt)
 assert.deepEqual(receipt.rows.map(r=>[r.slot,r.openingHp,r.maxHp]),allOpening.map((h,k)=>[k+1,h,allMax[k]]))
 assert.equal(receipt.kind,'lucius-aid-original-opening-hp');assert.ok(Object.isFrozen(receipt.rows))
 for(const x of [f.view,f.player,prepared,parent])assert.doesNotMatch(JSON.stringify(x),/lucius-aid-original-opening-hp|openingHpProof|liveMax/)
})
test('both sides, six legal EW stages, five owner slots, exact complete original roster',()=>{
 for(const side of [0,1])for(const ew of [1,9,10,20,29,30])for(const owner of [0,1,2,3,4]){
  const f=make({side,ew,owner}),r=prepare(f)
  assert.ok(r.parent);assert.ok(r.receipt);assert.equal(r.receipt.rows.length,5)
  assert.equal(r.receipt.rows[owner].heroId,H)
 }
})
test('enhanced direct view can corroborate existing parent path without any cached re-read',()=>{
 const f=make({enhanced:true}),r=prepare(f,{b:null})
 assert.ok(r.parent);assert.ok(r.receipt)
})
test('ordinary/no-cache, no proof context, copied without tracked lineage, and exact JSON restores abstain',()=>{
 const f=make()
 assert.equal(prepare(f,{b:null}).receipt,null)
 const noContext=prepare(f,{context:null});assert.ok(noContext.parent);assert.equal(noContext.receipt,null)
 assert.equal(prepare(f,{copy:false}).receipt,null)
 const saved=structuredClone(f.player),x=prepare(f,{selected:saved})
 assert.equal(luciusAidHpOriginState(saved),'unbound');assert.equal(x.receipt,null)
 assert.notEqual(luciusAidHpOriginState(x.prepared),'bound')
})
for(const [label,field,value] of [
 ['missing max','max',null],['duplicate max','max',[scalar(7,200),scalar(7,200)]],
 ['wrong-wire max','max',float(7,200)],['overlong max value','max',overlong(7,200)],
 ['overlong max tag','max',[184,0,...scalar(7,200).slice(1)]],['zero max','max',scalar(7,0)],
 ['oversafe max','max',scalar(7,9007199254740992n)],
 ['missing opening','opening',null],['duplicate opening','opening',[scalar(9,100),scalar(9,100)]],
 ['wrong-wire opening','opening',float(9,100)],['overlong opening value','opening',overlong(9,100)],
 ['overlong opening tag','opening',[200,0,...scalar(9,100).slice(1)]],
 ['oversafe opening','opening',scalar(9,9007199254740992n)],['opening exceeds max','opening',scalar(9,201)],
 ['duplicate level','level',[scalar(2,150),scalar(2,150)]],['duplicate weaponPower','wp',[scalar(19,500),scalar(19,500)]],['overlong identity level','level',overlong(2,150)],
 ['duplicate rank','rank',[scalar(10,26),scalar(10,26)]],['duplicate hero id','id',[scalar(1,50009),scalar(1,50009)]]
])test('typed original/display/cache rejection: '+label,()=>{
 for(const side of [0,1]){
  const f=make({side}),bad=make({side,unitEdit:edit(side,1,field,value)})
  assert.equal(hasLuciusAidHpWireWitness(bad.view),false)
  assert.equal(luciusAidHpOriginState(bad.player),'contradiction')
  assert.equal(prepare(f,{b:bad.b}).receipt,null)
  assert.equal(prepare(bad,{view:f.view,b:f.b}).receipt,null)
 }
})
test('all ten raw roster identities, no support, no wrong mode/combined/canonical framing',()=>{
 const f=make()
 for(const opts of [{mode:24},{support:true},{rootExtra:scalar(23,1)},
  {unitEdit:edit(1,1,'max',null)},
  {unitEdit:edit(1,1,'extra',[5,0,0,0,0])},{rootExtra:[5,0,0,0,0]},
  {unitWrap:(j,k,b)=>j===1&&k===1?[194,0,...msg(8,b).slice(1)]:msg(8,b)}]){
  const bad=make(opts)
  assert.equal(prepare(f,{b:bad.b}).receipt,null)
 }
})
test('same id/account but different canonical max on ally or opponent, and changed actor bytes refuse new proof',()=>{
 const f=make()
 for(const b of [bytes({max:[300,201,300,300,300]}),bytes({unitEdit:edit(1,1,'max',scalar(7,100000001))}),
  bytes({unitEdit:edit(1,1,'effects',speed(float(2,2000),50015))}),
  bytes({uid:'OTHER_INVENTED'})]){
  assert.equal(prepare(f,{b}).receipt,null)
 }
})
test('ordinary view cannot be laundered from malformed same-normalized original by exact cached bytes',()=>{
 const good=make(),bad=make({unitEdit:edit(0,1,'max',[scalar(7,200),scalar(7,200)])})
 assert.deepEqual(bad.player.heroes,good.player.heroes)
 const lineup=trustedLineup(bad.player),source=prepareLuciusAidPlayer(bad.player,lineup)
 assert.equal(captureLuciusAidHpSelection(bad.player,lineup),null)
 assert.equal(luciusAidHpOriginState(source),'contradiction')
 delete source.heroes[1].reportHp
 const restored=restoreSimulationInputs(source,good.view)
 assert.deepEqual(restored.heroes[1].reportHp,good.player.heroes[1].reportHp)
 assert.equal(luciusAidHpOriginState(restored),'contradiction')
 assert.equal(luciusAidOpeningHpProof(restored),null)
})
test('edited hint before UI spread cannot be repaired into positive proof by restore; unknown stays unknown',()=>{
 const f=make(),lineup=trustedLineup(f.player)
 delete lineup[1].reportHp
 assert.equal(captureLuciusAidHpSelection(f.player,lineup),null)
 const copied=prepareLuciusAidPlayer(f.player,lineup)
 assert.equal(luciusAidHpOriginState(copied),'contradiction')
 const restored=restoreSimulationInputs(copied,f.view)
 assert.deepEqual(restored.heroes[1].reportHp,f.player.heroes[1].reportHp)
 assert.equal(luciusAidHpOriginState(restored),'contradiction')
 const unknown=structuredClone(f.player);delete unknown.heroes[1].reportHp
 const filled=fillSquadFromReport(unknown,toPlayer(f.view,f.side))
 assert.equal(luciusAidHpOriginState(filled),'unbound')
})
test('known-copy lineage survives key/backfill copies but not normalization of invalid prior data',()=>{
 const f=make();const valid=withLuciusAidImportedAt(f.player,'invented-local-time');valid.key='stale'
 const keyed=withPlayerKey(valid)
 assert.equal(luciusAidHpOriginState(keyed),'bound')
 assert.ok(prepare(f,{selected:keyed}).receipt)
 const invalid=make({unitEdit:edit(0,1,'max',[scalar(7,200),scalar(7,200)])}).player
 delete invalid.heroes[0].weaponStrengthen
 const filled=fillWeaponStrengthen(invalid,f.view)
 assert.equal(luciusAidHpOriginState(filled),'contradiction')
 const copy=withPlayerKey(withLuciusAidImportedAt(filled,'invented-local-time'))
 assert.equal(luciusAidHpOriginState(copy),'contradiction')
})
for(const [label,mutate] of [
 ['selected hint',r=>{r.selected.heroes[1].reportHp.max='201'}],
 ['selected carry',r=>{r.selected.heroes[1].skills[0].skillLv=29}],
 ['pre-copy lineup reorder',r=>{[r.lineup[1],r.lineup[2]]=[r.lineup[2],r.lineup[1]]}],
 ['prepared hp',r=>{r.prepared.heroes[1].hp=101}],
 ['prepared hero id',r=>{r.prepared.heroes[1].id=50001}],
 ['prepared effects',r=>{r.prepared.heroes[1].effects[0].value=500}],
 ['prepared weapon power',r=>{r.prepared.heroes[1].wp=500}],
 ['prepared weapon strengthening',r=>{r.prepared.heroes[1].weaponStrengthen.push({slot:1,lv:1})}],
 ['display allied max',r=>{r.view.units.find(x=>x.index===2).maxHp=201}],
 ['display opponent roster',r=>{r.view.sides[1].heroes[0].id=50001}],
 ['display opponent hint',r=>{r.view.sides[1].heroes[0].reportHp.max='2'}],
 ['prepared support',r=>{r.prepared.gorilla={id:1000000,hp:3}}],
 ['prepared malformed support scalar',r=>{r.prepared.droneUnit=false}]
])test('receipt revalidation rejects mutation: '+label,()=>{
 const f=make(),r=prepare(f);assert.ok(r.receipt);mutate(r);assert.equal(luciusAidOpeningHpProof(r.prepared,r.parent),null)
})
test('ordinary data descriptor checks reject getters without invoking them',()=>{
 const f=make(),r=prepare(f);assert.ok(r.receipt)
 let calls=0;Object.defineProperty(r.prepared.heroes[1].reportHp,'max',{get(){calls++;return '200'}})
 assert.equal(luciusAidOpeningHpProof(r.prepared,r.parent),null);assert.equal(calls,0)
 const g=make(),lineup=trustedLineup(g.player)
 Object.defineProperty(lineup[1],'hp',{get(){calls++;return 100}})
 assert.equal(captureLuciusAidHpSelection(g.player,lineup),null);assert.equal(calls,0)
})
test('new failed or non-opt-in parent issuance clears an older proof-only receipt',()=>{
 const f=make(),r=prepare(f);assert.ok(r.receipt)
 luciusAidParentReport(r.prepared,f.view,null,r.selected,r.proof)
 assert.equal(luciusAidOpeningHpProof(r.prepared,r.parent),null)
 const s=prepare(f);assert.ok(s.receipt)
 assert.ok(luciusAidParentReport(s.prepared,f.view,f.b,s.selected))
 assert.equal(luciusAidOpeningHpProof(s.prepared,s.parent),null)
})
test('private proof has no selector, live max, new read or simulator option; UI captures before spread and restore',()=>{
 const ui=readFileSync(new URL('../src/ui.js',import.meta.url),'utf8')
 const proof=readFileSync(new URL('../src/lucius-aid-hp-proof.js',import.meta.url),'utf8')
 assert.ok(ui.indexOf('const luciusAidHpSelections=')<ui.indexOf('sides=selected.map(({player},i)=>restoreSimulationInputs(prepareLuciusAidPlayer(player,lineups[i])'))
 assert.match(ui,/luciusAidParentReport\(sides\[i\],view,binaries\.get\(sides\[i\]\.reportId\),selected\[i\]\.player,luciusAidHpSelections\?\.\[i\]\)/)
 assert.doesNotMatch(ui,/luciusAidOpeningHpProof\(/)
 assert.doesNotMatch(proof,/\b(?:fetch|read)\s*\(|\bliveMax\b|\bselectAgreementRecipient\b|\bsimulate4\b/)
})
test('proof-only context leaves complete selected-engine result unchanged, including actual old parent schedule',async()=>{
 const model={...builtinModel4,buffs:0,shields:1,counter:0,defScale:0,scale:0,spread:0,cap:6.1,seed:1}
 for(const side of [0,1])for(const ew of [1,30])for(const sole of [false,true]){
  const h=sole?[100000000,0,0,0,0]:[100000000,90000000,80000000,70000000,60000000]
  const f=make({side,ew,opening:h,max:Array(5).fill(100000000)})
  const enabled=prepare(f),disabled=prepare(f,{context:null})
  assert.ok(enabled.parent);assert.ok(disabled.parent);assert.ok(enabled.receipt);assert.equal(disabled.receipt,null)
  for(const engineVersion of ['v4','v4.1']){
   const run=(r,async=false)=>{
    const pair=f.view.sides.map((_,j)=>j===side?r.prepared:toPlayer(f.view,j)),parents=[null,null];parents[side]=r.parent
    const opts={engineVersion,trace:true,bucketMs:1000,openedReports:[f.view,f.view],luciusAidParentReports:parents}
    return async?simulate4AsyncWithEngine(...pair,model,1,opts):simulate4WithEngine(...pair,model,1,opts)
   }
   const actual=run(enabled),stock=run(disabled)
   assert.deepEqual(actual,stock)
   if(side===0&&ew===30)assert.deepEqual(await run(enabled,true),actual)
   const linked=actual.trace.filter(e=>e.side===side&&e.heroId===H&&e.modeledTrigger==='own-second-basic-sole-holder')
   if(engineVersion==='v4.1'&&sole){assert.ok(linked.length>0);for(const e of linked)assert.equal(e.modeledAidShield.until,e.t+3000)}
   else assert.equal(linked.length,0)
  }
 }
})


test('no caller-built target, unknown cloned or wrapped lineup can mint proof; actual internal UI clone/slice remains valid',()=>{
 const f=make(),r=prepare(f);assert.ok(r.receipt);assert.equal(lineUp4(r.prepared)[1].hp,r.receipt.rows[1].openingHp)
 const external=structuredClone(f.player.heroes)
 assert.equal(captureLuciusAidHpSelection(f.player,external),null)
 assert.equal(prepare(f,{lineup:external}).receipt,null)
 assert.equal(prepare(f,{selected:new Proxy(f.player,{})}).receipt,null)
 const w=init(f.player).h;[w[1],w[2]]=[w[2],w[1]]
 assert.equal(captureLuciusAidHpSelection(f.player,sliceLuciusAidLineup(f.player,w)),null)
 assert.ok(prepare(f).receipt) // actual fresh reset clone
})
const trap=(t,c)=>new Proxy(t,Object.fromEntries(['get','getPrototypeOf','ownKeys','getOwnPropertyDescriptor','has'].map(k=>[k,()=>{c.calls++;throw Error('INVENTED proxy trap')}])) )
for(const [what,mutate] of [
 ['prepared hero',(r,c)=>{r.prepared.heroes[1]=trap(r.prepared.heroes[1],c)}],
 ['prepared hero array',(r,c)=>{r.prepared.heroes=trap(r.prepared.heroes,c)}],
 ['nested skill row',(r,c)=>{r.prepared.heroes[1].skills[0]=trap(r.prepared.heroes[1].skills[0],c)}],
 ['nested gear array',(r,c)=>{r.prepared.heroes[1].gear=trap(r.prepared.heroes[1].gear,c)}],
 ['selected hero',(r,c)=>{r.selected.heroes[1]=trap(r.selected.heroes[1],c)}],
 ['opponent displayed hero',(r,c)=>{r.view.sides[1].heroes[0]=trap(r.view.sides[1].heroes[0],c)}],
 ['display side array',(r,c)=>{r.view.sides=trap(r.view.sides,c)}],
 ['working slice array element',(r,c)=>{r.lineup[1]=trap(r.lineup[1],c)}]
])test('proof-only zero new traps for substituted '+what,()=>{
 const f=make(),r=prepare(f),c={calls:0};assert.ok(r.receipt);mutate(r,c)
 assert.equal(luciusAidOpeningHpProof(r.prepared,r.parent),null);assert.equal(c.calls,0)
})
test('review counterexample forwarding proxy advertises false compiled HP but private proof rejects before any trap',()=>{
 const f=make(),r=prepare(f);assert.ok(r.receipt)
 const c={get:0,descriptor:0,proto:0},t=r.prepared.heroes[1]
 r.prepared.heroes[1]=new Proxy(t,{get(o,k,v){if(k==='hp'){c.get++;return 99999}return Reflect.get(o,k,v)},getOwnPropertyDescriptor(o,k){c.descriptor++;return Reflect.getOwnPropertyDescriptor(o,k)},getPrototypeOf(o){c.proto++;return Reflect.getPrototypeOf(o)}})
 assert.equal(luciusAidOpeningHpProof(r.prepared,r.parent),null);assert.deepEqual(c,{get:0,descriptor:0,proto:0})
 assert.equal(lineUp4(r.prepared)[1].hp,99999) // pre-existing compiler not modified
})
test('unknown wrappers/revoked proxies and unknown selected root are rejected before reflection by proof reader',()=>{
 const f=make(),r=prepare(f),c={calls:0};assert.ok(r.receipt)
 assert.equal(luciusAidOpeningHpProof(trap(r.prepared,c),r.parent),null)
 assert.equal(captureLuciusAidHpSelection(trap(f.player,c),r.lineup),null)
 assert.equal(captureLuciusAidHpSelection(f.player,trap(r.lineup,c)),null)
 const rev=Proxy.revocable(r.prepared.heroes[1],{});rev.revoke();r.prepared.heroes[1]=rev.proxy
 assert.equal(luciusAidOpeningHpProof(r.prepared,r.parent),null);assert.equal(c.calls,0)
})
for(const [field,value] of [['unitIndex',9],['unitType',4],['summonId',1],['awakenLv',1],['maxHp',1],['soldiers',345]])test('reject explicit contradictory prepared combat field '+field,()=>{
 const f=make(),r=prepare(f);assert.ok(r.receipt);r.prepared.heroes[1][field]=value
 assert.equal(luciusAidOpeningHpProof(r.prepared,r.parent),null)
 if(field==='soldiers')assert.equal(lineUp4(r.prepared)[1].soldiers,345)
})
test('array length change with identical existing keys, hole, prototype or role getter makes proof abstain without getter invocation',()=>{
 for(const mutate of [r=>{r.prepared.heroes.length=7},r=>{delete r.prepared.heroes[2]},r=>{Object.setPrototypeOf(r.prepared.heroes[1],{})}]){const r=prepare(make());assert.ok(r.receipt);mutate(r);assert.equal(luciusAidOpeningHpProof(r.prepared,r.parent),null)}
 const r=prepare(make());let calls=0;Object.defineProperty(r.prepared.heroes[1],'unitIndex',{get(){calls++;return 2}})
 assert.equal(luciusAidOpeningHpProof(r.prepared,r.parent),null);assert.equal(calls,0)
})
test('parent private mint requires actual current opaque handle and legal carried parent; new issuance clears earlier',()=>{
 assert.equal(Object.hasOwn(proofModule,'recordLuciusAidHpProof'),false)
 for(const options of [{ew:0},{parent:false}]){const r=prepare(make(options));assert.equal(r.receipt,null)}
 const f=make(),r=prepare(f);assert.ok(r.receipt)
 assert.equal(luciusAidOpeningHpProof(r.prepared),null);assert.equal(luciusAidOpeningHpProof(r.prepared,{}),null)
 const other=prepare(f);assert.equal(luciusAidOpeningHpProof(r.prepared,other.parent),null)
 const replacement=luciusAidParentReport(r.prepared,f.view,f.b,r.selected,r.proof)
 assert.ok(replacement);assert.ok(luciusAidOpeningHpProof(r.prepared,replacement));assert.equal(luciusAidOpeningHpProof(r.prepared,r.parent),null)
 assert.ok(luciusAidParentReport(r.prepared,f.view,f.b,r.selected,null));assert.equal(luciusAidOpeningHpProof(r.prepared,replacement),null)
})
test('distinct participant or unknown/edited secondary with actual copied prebattle soldiers cannot mint; unchanged no-op remains lawful',()=>{
 const f=make(),other=make({uid:'OTHER_INVENTED',unitEdit:edit(0,1,'soldiers',msg(24,[...scalar(1,1),...msg(2,scalar(6,123))]))})
 assert.equal(other.player.heroes[1].soldiers,123);assert.equal(luciusAidHpOriginState(other.player),'bound')
 const merged=fillSquadFromReport(f.player,other.player);assert.notEqual(merged,f.player);assert.equal(merged.heroes[1].soldiers,123)
 assert.equal(luciusAidHpOriginState(merged),'contradiction');assert.equal(prepare(f,{selected:merged}).receipt,null)
 const bad=make({uid:'OTHER_INVENTED'});bad.player.heroes[1].soldiers=123
 assert.equal(luciusAidHpOriginState(bad.player),'contradiction');const changed=fillSquadFromReport(f.player,bad.player)
 assert.equal(changed.heroes[1].soldiers,123);assert.equal(luciusAidHpOriginState(changed),'contradiction')
 const noop=fillSquadFromReport(f.player,make({uid:'OTHER_INVENTED'}).player)
 assert.equal(noop,f.player);assert.equal(luciusAidHpOriginState(noop),'bound');assert.ok(prepare(f).receipt)
 const original=make({unitEdit:edit(0,1,'soldiers',msg(24,[...scalar(1,1),...msg(2,scalar(6,123))]))})
 const q=prepare(original);assert.ok(q.receipt);assert.equal(lineUp4(q.prepared)[1].soldiers,123)
})

test('recognized equal-valued hero from another private root still cannot replace the original identity',()=>{
 const f=make(),r=prepare(f),other=make();assert.ok(r.receipt);assert.deepEqual(other.player.heroes[1],r.prepared.heroes[1])
 r.prepared.heroes[1]=other.player.heroes[1];assert.equal(luciusAidOpeningHpProof(r.prepared,r.parent),null)
})
test('observed contradictory known graph cannot regain authority after in-place restoration',()=>{
 const f=make(),r=prepare(f);assert.ok(r.receipt);const before=r.prepared.heroes[1].hp
 r.prepared.heroes[1].hp=before+1;assert.equal(luciusAidOpeningHpProof(r.prepared,r.parent),null)
 r.prepared.heroes[1].hp=before;assert.equal(luciusAidOpeningHpProof(r.prepared,r.parent),null)
 const root=make(),working=init(root.player).h,original=working[1].hp;working[1].hp++
 assert.equal(captureLuciusAidHpSelection(root.player,sliceLuciusAidLineup(root.player,working)),null)
 working[1].hp=original;assert.equal(captureLuciusAidHpSelection(root.player,sliceLuciusAidLineup(root.player,working)),null)
 assert.ok(prepare(root).receipt) // genuinely fresh clone from still-authentic source
})

test('raw typed opening query does not reflect arbitrary caller selector object',()=>{
 const f=make({enhanced:true}),c={calls:0};assert.ok(luciusAidOriginalOpeningHp(f.view,...who(f,0)))
 assert.equal(luciusAidOriginalOpeningHp(f.view,trap({},c)),null);assert.equal(c.calls,0)
})


for(const side of [0,1])test('exact prepared context C2 cannot borrow live equal-root C1 and selected is never a prepared slice, side '+side,()=>{
 const f=make({side}),selected=f.player
 const w1=init(selected).h,w2=init(selected).h,s1=sliceLuciusAidLineup(selected,w1),s2=sliceLuciusAidLineup(selected,w2)
 const c1=captureLuciusAidHpSelection(selected,s1),c2=captureLuciusAidHpSelection(selected,s2)
 assert.ok(c1);assert.ok(c2);assert.notEqual(c1,c2)
 const p1=restoreSimulationInputs(prepareLuciusAidPlayer(selected,s1),f.view),p2=restoreSimulationInputs(prepareLuciusAidPlayer(selected,s2),f.view)
 assert.deepEqual(p1,p2)
 const issue=(p,c)=>{const h=luciusAidParentReport(p,f.view,f.b,selected,c);assert.ok(h);return luciusAidOpeningHpProof(p,h)}
 assert.ok(issue(p1,c1));assert.ok(issue(p2,c2))
 assert.equal(issue(p2,c1),null);assert.equal(issue(p1,c2),null)
 assert.equal(issue(selected,c1),null)
 // Same actual trusted slice may prepare another fresh object; context is the
 // exact slice, not an arbitrary equal root/old working copy.
 const another=restoreSimulationInputs(prepareLuciusAidPlayer(selected,s1),f.view);assert.ok(issue(another,c1))
 const prior=w2[1].hp;w2[1].hp=prior+1
 assert.equal(captureLuciusAidHpSelection(selected,sliceLuciusAidLineup(selected,w2)),null)
 w2[1].hp=prior
 assert.equal(issue(p2,c2),null);assert.equal(issue(p2,c1),null)
 assert.equal(luciusAidHpOriginState(p2),'contradiction');assert.ok(issue(p1,c1))
 assert.equal(captureLuciusAidHpSelection(p1,sliceLuciusAidLineup(p1,init(p1).h)),null)
})
test('exact anchor survives permitted same-source async restore copy only, not public generic metadata/fill adoption',async()=>{
 const f=make({rootExtra:scalar(3,1234567)}),selected=f.player
 assert.equal(String(selected.battleTime),'1234567');delete selected.battleTime
 const lineup=trustedLineup(selected),context=captureLuciusAidHpSelection(selected,lineup);assert.ok(context)
 const prepared=prepareLuciusAidPlayer(selected,lineup);assert.equal(prepared.battleTime,undefined)
 const view=await Promise.resolve(f.view),restored=restoreSimulationInputs(prepared,view)
 assert.notEqual(restored,prepared);assert.equal(String(restored.battleTime),'1234567')
 const issue=(p,c)=>{const parent=luciusAidParentReport(p,f.view,f.b,selected,c);assert.ok(parent);return luciusAidOpeningHpProof(p,parent)}
 assert.ok(issue(restored,context));assert.ok(issue(prepared,context))
 assert.equal(restoreSimulationInputs(restored,view),restored);assert.ok(issue(restored,context))
 const generic=fillSquadFromReport(prepared,toPlayer(view,f.side));assert.deepEqual(generic,restored);assert.equal(issue(generic,context),null)
 const meta=withLuciusAidImportedAt(restored,'invented-local-time');assert.equal(issue(meta,context),null)
 assert.equal(captureLuciusAidHpSelection(meta,sliceLuciusAidLineup(meta,init(meta).h)),null)
})
test('standalone source equality requires immutable report identity and complete prebattle opening projection',()=>{
 const f=make(),same=read(f.b,{openingWire:true});assert.equal(sameLuciusAidReportOrigin(f.view,same),true)
 assert.equal(sameLuciusAidReportOrigin(f.view,make({id:reportId+1n}).view),false)
 const other=make({unitEdit:edit(1,1,'soldiers',msg(24,[...scalar(1,1),...msg(2,scalar(6,123))]))})
 assert.equal(other.player.reportId,f.player.reportId);assert.equal(sameLuciusAidReportOrigin(f.view,other.view),false)
 assert.equal(prepare(f,{b:other.b}).receipt,null)
})
