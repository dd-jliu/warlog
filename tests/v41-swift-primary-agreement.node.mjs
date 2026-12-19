import test from 'node:test'
import assert from 'node:assert/strict'
import {builtinModel4,lineUp4} from '../src/sim4.js'
import {simulate4} from '../src/sim41-core.js'
import {read} from '../src/read.js'
import {toPlayer,parsePlayers,restoreSimulationInputs,isFullSquad} from '../src/players.js'
import {probeSwiftAgreedPrimary} from '../scripts/probe-v41-swift-primary-agreement.mjs'

const flags={...builtinModel4,cap:1.36,scale:0,defScale:0,spread:0,shields:0,buffs:0,counter:0}
const leftIds=[50006,50009,50015,50018,50019], rightIds=[50007,50017,50016,50021,50022]
const seeds=[1,37,177,1397,2137,3929,7907,71201]
function fixture({reverse=false,maxFirst=45_000,tie=false,prior=true}={}) {
  const h=(id,i,home,hp)=>({id,hp,maxHp:hp,unitType:1,originalSlot:i+1,originalInstance:(home?100:200)+i+1,
    eligible:true,hpProvenance:'authored-opening-and-max',soldiers:100,skills:[],gear:[],effects:[{effectId:50015,value:22000}]})
  const home={heroes:leftIds.map((id,i)=>h(id,i,true,1e6)),summons:[]}
  const away={heroes:rightIds.map((id,i)=>h(id,i,false,i===0?45_000:100_000)),summons:[]}
  away.heroes[0].maxHp=maxFirst
  home.heroes[0].skills=[{skillId:500645,skillLv:30,slot:1}]
  Object.assign(home.heroes[2],{star:5,weaponIdentity:5015,weapon:10,
    skills:[{skillId:501545,skillLv:30,slot:1,pvpEffectId:5015450}]})
  const side=Number(reverse), pair=reverse?[away,home]:[home,away], lineups=pair.map(lineUp4)
  const priorActor=lineups[side][0], shot=priorActor.skills[0]
  priorActor.skills=prior?[{...shot,at:tie?1350:1000,every:Infinity,ratio:1,
    rule:null,enemyCount:1,slots:{2:1},gorilla:0,state:{dealt:1,taken:1,staticDealt:1,countered:0}}]:[]
  return {pair,lineups,home,away,side}
}
const run=(f,seed=1397,mode=8)=>probeSwiftAgreedPrimary(...f.pair,{...flags,seed},f.lineups,{mode})
const native=(f,seed)=>simulate4(...f.pair,{...flags,seed},1,{trace:true,demoLineups:f.lineups})

test('unique primary intent survives both denominators, including underfill with agreement; native awards and RNG stay byte-identical',async()=>{
  const nativeTargets=new Set()
  for(const reverse of [false,true]) for(const seed of seeds) for(const [maxFirst,reason] of
    [[45_000,'verified-full-opening'],[50_000,'both-denominators-agree']]) {
    const f=fixture({reverse,maxFirst}), [old,{result,issues}]=[native(f,seed),await run(f,seed)]
    assert.deepEqual(result,old)
    assert.equal(issues.length,1)
    const [state]=issues
    assert.equal(state.reason,reason)
    assert.deepEqual([state.primary,state.byOpening,state.byMax,state.side,state.slot,state.at],[2,2,2,f.side,3,1350])
    assert.equal(state.after-state.before,1)
    assert.equal(state.awardDraws,2)
    const committed=result.trace.find(e=>e.skillId===501545).hits[0].slot
    assert.deepEqual(state.incumbent,[committed])
    assert.ok(Number.isInteger(state.selectedSeed)&&Number.isInteger(state.paidSeed))
    nativeTargets.add(committed)
  }
  assert.ok(nativeTargets.size>1&&[...nativeTargets].some(x=>x!==2))
})

test('a denominator-sensitive case is a discriminator, not a projected replacement; a tie also abstains',async()=>{
  for(const [fixtureOpts,reason,open,max] of [
    [{maxFirst:100_000},'denominator-disagreement',2,1],
    [{prior:false},'unproved-ratio-or-tie',null,null]
  ]) {
    const f=fixture(fixtureOpts), r=await run(f)
    assert.deepEqual(r.result,native(f,1397))
    assert.deepEqual([r.issues[0].reason,r.issues[0].primary,r.issues[0].byOpening,r.issues[0].byMax],
      [reason,null,open,max])
  }
})

test('missing or ambiguous provenance cannot create an issue target, in either tie order',async()=>{
  const cases=[
    [f=>{delete f.away.heroes[0].maxHp},'opening-or-max-unverified'],
    [f=>{delete f.away.heroes[0].hpProvenance},'opening-or-max-unverified'],
    [f=>{f.away.heroes[0].eligible=false},'complete-eligibility-unverified'],
    [f=>{f.away.heroes[0].unitType=4},'original-identity-unverified'],
    [f=>{f.away.heroes[0].originalInstance=f.away.heroes[1].originalInstance},'original-identity-unverified'],
    [f=>{f.away.heroes[0].originalSlot=2},'original-identity-unverified'],
    [f=>{f.away.heroes.pop()},'original-lineup-incomplete'],
    [f=>{f.home.heroes[2].weaponIdentity=5016},'exact-exclusive-carry-unverified'],
    [f=>{f.home.heroes[2].skills[0].pvpEffectId=5015440},'exact-exclusive-carry-unverified'],
    [f=>{f.away.summons.push({id:450019})},'support-or-summon-unverified'],
    [f=>{f.away.gorilla={id:1000000,hp:3e7,soldiers:100}},'support-or-summon-unverified'],
    [()=>{},'ordinary-pvp-unverified',24]
  ]
  for(const [configure,reason,mode=8] of cases) {
    const f=fixture();configure(f)
    const r=await run(f,1397,mode)
    assert.deepEqual(r.result,native(f,1397),reason)
    assert.deepEqual([r.issues[0].reason,r.issues[0].primary],[reason,null])
  }
  const order=new Set()
  for(const seed of seeds) {
    const f=fixture({tie:true}), r=await run(f,seed)
    assert.equal(r.issues[0].primary,null)
    assert.equal(r.issues[0].reason,'same-clock-tie')
    assert.deepEqual(r.result,native(f,seed))
    order.add(r.result.trace.find(e=>e.t===1350).skillId)
  }
  assert.deepEqual([...order].sort((a,b)=>a-b),[500645,501545])
  const rejected=fixture();rejected.home.reportId='synthetic identifier'
  await assert.rejects(run(rejected),/authored synthetic fixtures only/)
})

// A wire-level full-vs-unknown control is deliberately independent of the
// synthetic certificates. A normal player record cannot manufacture them.
const u=n=>{const out=[];let x=BigInt(n);while(x>=128n){out.push(Number(x&127n)|128);x>>=7n};return Buffer.from([...out,Number(x)])}
const field=(f,n)=>Buffer.concat([u(f*8),u(n)])
const list=(f,parts)=>{const bytes=Buffer.concat(parts);return Buffer.concat([u(f*8+2),u(bytes.length),bytes])}
const user=label=>list(6,[list(1,[list(2,[Buffer.from(label)])]),field(6,1_000_000)])
function wire({opening,max=100_000}) {
  return read(Buffer.concat([field(1,1111111111111111111n),field(2,8),field(20,8),user('Synthetic A'),user('Synthetic B'),
    ...[...leftIds,...rightIds].map((id,i)=>list(8,[field(1,id),field(3,i+1),field(16,1),field(7,max),
      ...(opening==null?[]:[field(9,opening)]),field(8,1)]))]))
}

test('saved-player round trip keeps explicit HP provenance but cannot certify target eligibility or lifetime',()=>{
  const explicit=wire({opening:100_000}), absent=wire({}), underfill=wire({opening:45_000})
  assert.deepEqual(explicit.sides[1].heroes[0].reportHp,{opening:'100000',max:'100000'})
  assert.deepEqual(absent.sides[1].heroes[0].reportHp,{max:'100000'})
  const source=underfill.sides[1].heroes[0]
  assert.deepEqual([source.hp,source.maxHp,source.unitIndex],[45_000,100_000,6])
  const [stored]=parsePlayers(JSON.stringify({players:[toPlayer(underfill,1)]}),{snapshots:true})
  const restored=restoreSimulationInputs(stored,underfill), compiled=lineUp4(restored)[0]
  assert.equal(isFullSquad(restored),true) // no troop-capacity proof; unknown is retained by design
  assert.deepEqual(restored.heroes[0].reportHp,{opening:'45000',max:'100000'})
  assert.equal(Object.hasOwn(compiled,'reportHp'),false)
  for(const h of [restored.heroes[0],compiled]) {
    assert.equal(h.hp,45_000)
    for(const k of ['maxHp','originalInstance','originalSlot','unitIndex','unitType','hpProvenance'])
      assert.equal(Object.hasOwn(h,k),false,k)
  }
})
