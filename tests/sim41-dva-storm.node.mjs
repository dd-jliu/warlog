import test from 'node:test'
import assert from 'node:assert/strict'
import {carry,scalar,speed,float,identity} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {builtinModel4,simulate4,lineUp4} from '../src/sim4.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {dvaOverdriveReport,dvaOpeningNotes,isDvaOpeningReceipt,dvaOpeningScopes,stormScopeOf} from '../src/sim41-dva-overdrive.js'
import {isSimulatorOpeningClock} from '../src/simulator-result.js'
const va=n=>{let b=BigInt(n);const out=[];while(b>127n){out.push(Number(b&127n)|128);b>>=7n};return [...out,Number(b)]}
const msg=(tag,data)=>[...va(tag*8+2),...va(data.length),...data]
import {heroSkills} from '../src/dict/heroskills.js'
import {boundedSpeedClock} from '../src/sim41-bounded-speed-clock.js'
import {stormGrantHits,cancelStormTies,settleStorm,dvaStormNotes,makeStormRun} from '../src/sim41-dva-storm.js'
import {applyV41DvaFirstNormal} from '../src/sim41-dva-rules.js'
const D=50017, O=501775, model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,cap:6,seed:233}
function fixture({carryRows=x=>x,side=0,slot=3,ew=30,kind='valid',aircraft=5,openingSpeed=null,unknownPeer=false,rearVariant='',rawOnly=false,attached=false,real=true,violent=false,frontDie=false,frontSide=1-side,dual=false,earlyFrontLoss=false,competingPeer='',accounts=[null,null],reportId=1234567890123456790n}={}){
 const i=side*5+slot-1,kf=(1-side)*5,second=side*5+4
 const ids=[50006,50009,50022,50013,50014,50010,50016,50018,50009,50012]
 const list=[50018,50019,50020,50027].slice(0,aircraft-1).concat([50006,50009,50022,50013].slice(0,5-aircraft));for(let z=side*5;z<side*5+5;z++)if(z!==i)ids[z]=list.shift(); ids[i]=D;if(violent)ids[kf]=50020;if(frontDie)ids[second]=50020;if(dual)ids[kf+4]=D;if(rearVariant==='id')ids[second]=50006
 const foeSpeedSlot=ids.slice(kf,kf+5).indexOf(50013),peer=competingPeer==='speed'&&foeSpeedSlot>=0?kf+foeSpeedSlot:kf+4
 if(competingPeer==='speed')ids[peer]=50013
 if(competingPeer==='lucius')ids[peer]=50021
 const makePlayer=k=>msg(6,[...(kind==='npc'&&k===frontSide?[]:msg(1,accounts[k]===null?[]:msg(1,[...new TextEncoder().encode(accounts[k])])) ),...(kind==='monster'&&k===frontSide?scalar(28,92):[])])
 const roster=ids.flatMap((id,k)=>{
  const rear=k===second, rv=rear?rearVariant:'',hva=id===D,heroLv=150,front=Math.floor(k/5)===frontSide&&k%5<2
  const hp=(earlyFrontLoss&&front)||(frontDie&&front&&k%5===0)||(violent&&i===k)?125:10000000+k+(rv==='hp'?50:0), missing=kind==='no-hp'&&(k===i||front),dead=kind==='dead-front'&&front&&k%5===0
  let ohp=missing?[]:kind==='float-hp'&&(front||k===i)?float(9,hp):scalar(9,dead?0:hp)
  if(kind==='dupe-hp'&&(front||k===i))ohp.push(...scalar(9,hp))
  if(kind==='max-only-same'&&(k===i||front)||rv==='missing-hp')ohp=[]
  if(rv==='dupe-hp')ohp.push(...scalar(9,hp))
  const speedPeer=competingPeer==='speed'&&k===peer; const earlyMorrison=earlyFrontLoss&&Math.floor(k/5)===side&&id===50020
  const ss=hva?ew:speedPeer?30:rv==='weapon'?1:0,rank=(kind==='low-star'&&hva)||rv==='rank'?21:26
  const carries=hva?[[501755,30,1],[501765,30,2],[501725,30,3],[501735,1,4],[501745,1,5],[501785,1,6],...[...(kind==='missing'?[]:[[kind==='lower'?501774:O,kind==='overcap'?41:1,7]]),...(kind==='dup-skill'?[[O,1,9]]:[])]]:speedPeer?[[501375,40,1],[501355,40,2],[501325,40,3],[501335,1,4],[501360,1,5],[501361,1,6],[501362,1,7]]:id===50020&&(violent&&k===kf||earlyMorrison)?[[502005,30,1]]:[[unknownPeer&&k===second?999999:heroSkills[id].skills.find(s=>s.s===5&&s.at===3)?.id??heroSkills[id].skills[0].id,1,1]]
  if(rv==='carry')carries[0][1]++;if(rv==='duplicate-slot')carries.push([...carries[0]]);
  const at=earlyMorrison||id===50020&&violent&&k===kf?1e9:rv==='effect'?1001:1000,base=identity(ss,0,kind==='summoned'&&front||rv==='summon'?19:0)
  return msg(8,[...scalar(1,id),...scalar(3,k+1-(rv==='duplicate-index'?1:0)),...scalar(16,1),...scalar(7,kind==='max-only-same'&&(k===i||front)?hp:hp+100),...ohp,...scalar(2,heroLv),...scalar(10,rank),...base,...(hva?carryRows(carries):carries).flatMap(a=>carry(...a)),...speed(float(2,at),50015),...(rv==='gear'?msg(11,[...scalar(1,510100),...scalar(2,1)]):[]),...(openingSpeed!==null&&hva?speed(float(2,openingSpeed),75650):[])])
 })
 const g=attached?msg(8,[...scalar(1,150001),...scalar(3,13+(1-side)),...scalar(16,4),...scalar(7,9000000),...scalar(9,9000000)]):[]
 const buf=Uint8Array.from([...scalar(1,reportId),...scalar(2,kind==='duel'?24:8),...scalar(20,8),...makePlayer(0),...makePlayer(1),...roster,...g,...(kind==='combined'?scalar(23,1):[])])
 if(rawOnly)return {buf}
 const r=read(buf,{openingWire:real}),p=r.sides.map((_,j)=>toPlayer(r,j));return {p,r,buf,side,slot,ids}
}
const run=(f,opts={},m=model,n=3)=>simulate4WithEngine(...f.p,m,n,{engineVersion:'v4.1',trace:true,bucketMs:500,openedReports:[f.r,f.r],...opts})
const disabled=f=>run(f,{dvaOverdriveReports:[null,null]})
const rec=x=>x.engineExperiment?.applied.filter(isDvaOpeningReceipt)??[]
const strip=x=>x.trace.map(({modeledCastAtMs,modeledImpactAtMs,...e})=>e)

const storm=x=>x.engineExperiment.applied.find(r=>r.kind==='dva-storm-common-window')
const normals=(x,side)=>x.trace.filter(e=>e.heroId===D&&e.side===side&&e.skillId===501755).map(e=>e.t)
for(const side of [0,1]) test('five Aircraft: qualified hit accelerates only the bounded subsequent normal prefix '+side,()=>{
 const f=fixture({side}),a=run(f,{},model,1),base=run(f,{engineVersion:'v4'},model,1)
 assert.deepEqual(normals(a,side),[1650,2325,3000,3675,4350,5700])
 const rc=storm(a);assert.ok(rc);assert.equal(rc.grants,1);assert.equal(rc.shortened,4);assert.equal(rc.reportVerified,false)
 assert.equal(rec(a)[0].casts,1)
 assert.deepEqual(base,simulate4(...f.p,model,1,{trace:true,bucketMs:500}))
 assert.equal(a.trace.find(e=>e.side===side&&e.skillId===O).t,1144)
 const stock=run(f,{dvaOverdriveReports:[null,null]},model,1)
 assert.deepEqual(strip(a).filter(e=>e.t<=1650),stock.trace.filter(e=>e.t<=1650))
 for(const l of ['en','de','zh'])assert.ok(dvaStormNotes([rc],l)[0].includes('675'))
})
test('unverified source, mixed lineup, support and recorded speed never acquire a new clock',()=>{
 for(const options of [{aircraft:4},{aircraft:1},{real:false},{attached:true},{unknownPeer:true},{openingSpeed:0},{openingSpeed:.2},{ew:29},{kind:'dead-front'},{kind:'missing'}]){
  const f=fixture(options),a=run(f,{},model,1);assert.equal(storm(a),undefined,JSON.stringify(options))
  const stock=run(f,{dvaOverdriveReports:[null,null]},model,1)
  assert.deepEqual(strip(a),stock.trace,JSON.stringify(options))
 }
 const f=fixture(),a=run(f,{}, {...model,buffs:0},1);assert.equal(storm(a),undefined)
 const dead=fixture({violent:true,slot:1}),d=run(dead,{},model,1)
 assert.equal(storm(d),undefined);assert.equal(rec(d).length,1);assert.ok(!d.trace.some(e=>e.side===dead.side&&e.skillId===O))
})
test('gross, not HP loss, admits hit; no positive payment or missing front abstains',()=>{
 assert.ok(stormGrantHits([{slot:1,damage:100,absorbed:100,hpAfter:999},{slot:2,damage:200,absorbed:200,hpAfter:999}]))
 for(const row of [[],[{slot:1,damage:100}],[{slot:1,damage:0},{slot:2,damage:1}],[{slot:1,damage:1},{slot:6,damage:1}]])assert.equal(stormGrantHits(row),false)
})
test('bounded clock withdraws an uncompleted repeat and does not cross uncertain duration',()=>{
 const clock=boundedSpeedClock(1144,1350,675,4000);assert.equal(clock.propose(1650),2325);assert.ok(clock.complete(2325))
 assert.equal(clock.propose(2325),3000);assert.equal(clock.withdraw(),3675);assert.equal(clock.propose(3000),null)
 const b=boundedSpeedClock(1144,1350,675,4000)
 assert.equal(b.propose(4350),null)
})
test('same-time pending ties are withdrawn on both sides, not by side-first ordering',()=>{
 const states=[0,1].map(side=>({scope:{side,slot:1,normalIndex:0},clock:boundedSpeedClock(1144,1350,675,4000)}))
 states.forEach(s=>s.clock.propose(1650));const next=[[[2325]],[[2325]]],hp=[[1],[1]]
 cancelStormTies(states,next,hp);assert.deepEqual(next,[[[3000]],[[3000]]])
})
test('source-only estimate aggregate counts and sync/async reproduction',async()=>{
 const f=fixture(),opts={engineVersion:'v4.1',trace:true,bucketMs:500,openedReports:[f.r,f.r]}
 const a=simulate4WithEngine(...f.p,model,500,opts),b=await simulate4AsyncWithEngine(...f.p,model,500,opts,{pause:async()=>{}})
 assert.deepEqual(a,b);assert.equal(storm(a).grants,500);assert.equal(storm(a).shortened,2000)
})

test('whole runtime handler grants on fully absorbed positive gross hits, then withdraws pending speed on donor death',()=>{
 const scope={side:0,slot:1,normalIndex:0},state=[{scope,clock:null,grant:false},null]
 const hp=[[100,100,100,100,100],[100,100,100,100,100]],carried=hp.map(team=>team.map(()=>new Map())),next=[[[1650,Infinity]],[[Infinity]]],grants=[0,0],shortened=[0,0]
 const invoke=(data)=>settleStorm(state,{aj:0,ak:0,as:1,at:1144,dvaImpact:true,hits:[{slot:1,damage:100,absorbed:100,hpAfter:100},{slot:2,damage:100,absorbed:100,hpAfter:100}],next,hp,carried,grants,shortened,...data})
 invoke({});assert.deepEqual(grants,[1,0]);assert.equal(next[0][0][0],1650)
 invoke({as:0,at:1650,dvaImpact:false,hits:[]});assert.equal(next[0][0][0],2325)
 hp[0][1]=0;invoke({aj:1,ak:0,as:0,at:1800,dvaImpact:false,hits:[]});assert.equal(next[0][0][0],3000)
 next[0][0][0]=4350;invoke({as:0,at:3000,dvaImpact:false,hits:[]});assert.equal(next[0][0][0],4350);assert.deepEqual(shortened,[0,0])
})
test('competing live speed revokes pending acceleration without touching a different clock',()=>{
 const scope={side:0,slot:1,normalIndex:0},clock=boundedSpeedClock(1144,1350,675,4000);clock.propose(1650);
 const state=[{scope,clock,grant:true},null],next=[[[2325,9090]],[[3333]]],hp=[[1,1,1,1,1],[1,1,1,1,1]],carried=hp.map(team=>team.map(()=>new Map()))
 carried[0][0].set(502124,{until:7000,effects:new Map([[75650,.06]])})
 settleStorm(state,{aj:1,ak:0,as:0,at:1800,dvaImpact:false,hits:[],next,hp,carried,grants:[1,0],shortened:[0,0]})
 assert.deepEqual(next,[[[3000,9090]],[[3333]]])
})
test('enhanced selected gear, rear carry or original opening effect edits cannot qualify storm speed',()=>{
 for(const field of ['gear','skills','effects','star','weapon']){
  const f=fixture(),u=f.p[0].heroes[4]
  if(field==='star'||field==='weapon')u[field]++
  else u[field]=[...u[field],field==='effects'?{effectId:75650,value:.2}:field==='gear'?{equipId:1,equipLv:1,promote:0}:{slot:9,skillId:502005,skillLv:1}]
  assert.equal(storm(run(f,{},model,1)),undefined)
 }
})

test('refitted 675 ms repeat and borrowed prepared lineups cannot consume a genuine grant scope',()=>{
 const f=fixture(),teams=f.p.map(lineUp4),u=teams[0][f.slot-1]
 teams[0][f.slot-1]=applyV41DvaFirstNormal(f.p[0].heroes[f.slot-1],u).unit
 const openings=dvaOpeningScopes(f.p,[f.r,f.r],teams)
 const proof=stormScopeOf(openings[0]);assert.ok(proof)
 assert.ok(makeStormRun(openings,teams,true))
 assert.equal(makeStormRun(openings,structuredClone(teams),true),null)
 const normal=teams[0][f.slot-1].skills[proof.normalIndex];normal.every=675
 assert.equal(makeStormRun(openings,teams,true),null)
})
const browserInputs=(f,other=fixture({side:1,aircraft:2}),real=false)=>{
 const chosen=[f,other],views=chosen.map(q=>read(q.buf,{openingWire:real})),selected=chosen.map((q,j)=>toPlayer(views[j],0))
 // Use a standard selected player from report side zero; reverse by swapping the
 // two independently sourced output players and their corresponding tokens.
 const p=selected.map(q=>structuredClone(q)),proof=p.map((q,j)=>dvaOverdriveReport(q,views[j],chosen[j].buf,selected[j]))
 return {p,proof,views,selected,chosen}
}
test('real browser-shaped distinct original views and prepared/selected objects admit both source sides',()=>{
 for(const real of [false,true]){
  const own=fixture({side:0}),other=fixture({side:1,aircraft:2,slot:3})
  const b=browserInputs(own,other,real)
  const opts={engineVersion:'v4.1',trace:true,bucketMs:500,dvaOverdriveReports:b.proof}
  const out=simulate4WithEngine(...b.p,model,1,opts)
  assert.ok(storm(out),String(real));assert.deepEqual(normals(out,0),[1650,2325,3000,3675,4350,5700])
  const rev=simulate4WithEngine(...[...b.p].reverse(),model,1,{...opts,dvaOverdriveReports:[...b.proof].reverse()})
  assert.equal(storm(rev).side,1);assert.deepEqual(normals(rev,1),[1650,2325,3000,3675,4350,5700])
  assert.deepEqual(simulate4WithEngine(...b.p,model,1,{...opts,engineVersion:'v4'}),simulate4(...b.p,model,1,{trace:true,bucketMs:500}))
 }
})
test('browser selected/prepared rear edits or missing cached proof keep old opening rule but no acceleration',()=>{
 for(const [i,mutate] of [
  b=>b.selected[0].heroes[4].hp++,
  b=>b.p[0].heroes[4].effects[0].value++,
  b=>b.selected[0].heroes[4].gear.push({equipId:1,equipLv:1,promote:0}),
  b=>b.selected[0].heroes[4].weapon++,
  b=>b.selected[0].heroes[4].skills[0].skillLv++,
  b=>{[b.selected[0].heroes[3],b.selected[0].heroes[4]]=[b.selected[0].heroes[4],b.selected[0].heroes[3]]},
  b=>{b.proof[0]=dvaOverdriveReport(b.p[0],b.views[0],null,b.selected[0])}
 ].entries()){
  const b=browserInputs(fixture({side:0}));mutate(b)
  const out=simulate4WithEngine(...b.p,model,1,{engineVersion:'v4.1',trace:true,dvaOverdriveReports:b.proof})
  assert.equal(storm(out),undefined);if(i<6)assert.equal(rec(out).length,1,'rear mutation '+i)
  assert.deepEqual(normals(out,0),[1650,3000,4350,5700])
 }
})
test('same report ID with changed separately decoded rear bytes or ambiguous ten-slot topology abstains only from storm',()=>{
 const own=fixture({side:0}),opts={engineVersion:'v4.1',trace:true,bucketMs:500}
 for(const rearVariant of ['hp','missing-hp','dupe-hp','id','weapon','rank','carry','duplicate-slot','duplicate-index','summon','effect','gear']){
  const b=browserInputs(own)
  const altered=fixture({side:0,rearVariant,rawOnly:true})
  assert.notDeepEqual(altered.buf,own.buf,rearVariant)
  b.proof[0]=dvaOverdriveReport(b.p[0],b.views[0],altered.buf,b.selected[0])
  const out=simulate4WithEngine(...b.p,model,1,{...opts,dvaOverdriveReports:b.proof})
  assert.equal(storm(out),undefined,rearVariant)
  // Ordinary certified front and caster bytes still establish WL391.
  if(!['duplicate-index','summon'].includes(rearVariant))assert.equal(rec(out).length,1,rearVariant)
 }
})
test('selected or displayed original rear mutated after token issuance and unrelated opponent source abstain',()=>{
 for(const edit of [
  b=>b.views[0].sides[0].heroes[4].hp++,
  b=>b.views[0].units.find(u=>u.index===5).effects[0].value++,
  b=>b.proof[1]=b.proof[0],
  b=>b.proof[0]=dvaOverdriveReport(b.p[0],b.views[0],fixture({side:0,accounts:['other-a','other-b']}).buf,b.selected[0]),
  b=>b.proof[1]=dvaOverdriveReport(b.p[1],b.views[1],fixture({side:1,aircraft:2,rearVariant:'effect'}).buf,b.selected[1])
 ]){
  const b=browserInputs(fixture({side:0}));edit(b)
  const out=simulate4WithEngine(...b.p,model,1,{engineVersion:'v4.1',trace:true,dvaOverdriveReports:b.proof})
  assert.equal(storm(out),undefined)
 }
})

// Mutation regressions: these run the actual selected-engine grant path, not
// just an isolated predicate. The original source admission and WL391 opening
// declaration must succeed before the new Storm grant is tested.
const runBrowserPair=f=>{
 // Match the UI's independently decoded visible and cached-original views.
 // Both participants may legitimately be selected from the same original;
 // no enhanced openedReports shortcut is used here.
 const views=[0,1].map(()=>read(f.buf)),selected=views.map((r,j)=>toPlayer(r,j)),prepared=selected.map(x=>structuredClone(x))
 const proof=prepared.map((q,j)=>dvaOverdriveReport(q,views[j],f.buf,selected[j]))
 assert.ok(proof.every(Boolean))
 return simulate4WithEngine(...prepared,model,1,{engineVersion:'v4.1',trace:true,bucketMs:500,dvaOverdriveReports:proof})
}
test('storm does not grant after a qualified opening loses a front recipient before actual payment',()=>{
 for(const side of [0,1]){
  const f=fixture({side,earlyFrontLoss:true}),a=runBrowserPair(f)
  const receipt=rec(a).find(row=>row.side===side)
  assert.ok(receipt,'WL391 remains admitted from intact openings')
  const prior=a.trace.find(e=>e.side===side&&e.skillId===502005&&e.t<1144&&
    e.hits.some(h=>[1,2].includes(h.slot)&&h.damage>0&&e.hp[1-side][h.slot-1]===0))
  assert.ok(prior,'at least one front dies before payment')
  const pay=a.trace.find(e=>e.side===side&&e.skillId===O&&e.t===1144)
  assert.ok(pay,'actual existing payment resolves')
  assert.ok(pay.hits.some(h=>[1,2].includes(h.slot)&&h.damage>0),'other living front actually receives damage')
  assert.equal(stormGrantHits(pay.hits),false,'not two original positive front hits')
  assert.equal(storm(a),undefined,'no grant despite opening admission')
  assert.deepEqual(normals(a,side),[1650,3000,4350,5700])
 }
})
for(const competingPeer of ['lucius','speed'])test('actual selected-engine scope abstains with opposing '+competingPeer,()=>{
 for(const side of [0,1]){
  const f=fixture({side,competingPeer}),foe=lineUp4(f.p[1-side])
  assert.equal(foe.length,5)
  assert.ok(competingPeer==='lucius'?foe.some(u=>u.id===50021):
   foe.some(u=>u.id===50013&&u.skills.some(s=>s.id===501361&&s.buffs.some(b=>b.effects.has(75650)))),
   'controls must include the actual competing candidate')
  const a=runBrowserPair(f)
  assert.ok(rec(a).some(row=>row.side===side),'WL391 still admitted')
  const pay=a.trace.find(e=>e.side===side&&e.skillId===O&&e.t===1144)
  assert.ok(pay&&stormGrantHits(pay.hits),'positive payment even with competing candidate')
  assert.equal(storm(a),undefined,`${side}/${competingPeer}`)
  assert.deepEqual(normals(a,side),[1650,3000,4350,5700])
 }
})
