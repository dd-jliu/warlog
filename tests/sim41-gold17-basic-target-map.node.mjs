import test from 'node:test'
import assert from 'node:assert/strict'
import { heroes } from '../src/dict/heroes.js'
import { heroSkills } from '../src/dict/heroskills.js'
import { builtinModel4, lineUp4, loadoutOf } from '../src/sim4.js'
import { skillOf } from '../src/skillmodel.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { projectV41BasicStarForDiagnostics, applyV41BasicStar, v41BasicStarCandidates } from '../src/sim41-basic-star-rules.js'
import { targetRules } from '../src/targetrules.js'

const roster=[50006,50007,50008,50013,50009,50020,50010,50014,50019,50015,50017,50018,50016,50022,50021,50027,50026]
const userMap=[1,2,1,1,2]
// Pinned exclusive-weapon group replacements; other tested natives are base.
const weaponStarts=new Map([500645,500745,500845,501345,500945,501545,501755,501845,501645,502245,502145].map(id=>[id,1]))
weaponStarts.set(501375,30)
const five=[1,2,3,4,5]
const match=(s)=>s.na===1&&s.at===1&&s.iv>0&&!s.tt&&!s.pv
const seeds=[1397,2137,3929,7907]
const Gorilla={id:1000000,hp:1_000_000_000,soldiers:100}
const skills=(skillId,skillLv=33)=>[{skillId,skillLv,slot:1}]
const h=(id,fields={})=>({id,hp:1_000_000_000,soldiers:100,weapon:0,gear:[],skills:[],
  effects:[{effectId:50015,value:10000},{effectId:75650,value:0}],...fields})
const row=(owner,skillId,w=weaponStarts.get(skillId)??0,lv=33)=>h(owner,{weapon:w,skills:skills(skillId,Math.min(lv,heroSkills[owner].skills.find(s=>s.id===skillId)?.ml??lv))})
const estimated=new Map(v41BasicStarCandidates().map(x=>[x.skillId,x]))
const lockedEW = id => id>=502240 && id<=502244
const corpus=roster.flatMap(owner=>heroSkills[owner].skills.filter(match).map(s=>{
  const compiled=loadoutOf(row(owner,s.id))[0], learned=skillOf(s.id)
  return {owner,id:s.id,group:s.g,compiled,learned,
    kind:compiled?.ratio>0&&compiled.enemyCount>0?'native':lockedEW(s.id)?'source-only-locked':estimated.has(s.id)?'table-estimate':'no-positive-schedule'}
}))
const native=corpus.filter(x=>x.kind==='native')
const tag=sk=>Object.entries(targetRules).find(([_,f])=>f===sk?.rule)?.[0]??null
const model={...builtinModel4,buffs:0,shields:0,counter:0,scale:0,defScale:0,spread:0,cap:3}
const opts={trace:true,engineVersion:'v4.1'}
const contexts=[
  {name:'none',a:false,b:false,dead:[]},
  {name:'own-only',a:true,b:false,dead:[]},
  {name:'enemy-only',a:false,b:true,dead:[]},
  {name:'both',a:true,b:true,dead:[]},
  ...[false,true].flatMap(b=>[[1],[2],[1,2]].map(dead=>({name:(b?'both':'none')+'-front-out-'+dead.join(''),a:b,b,dead})))
]
const laneOrders={
  'odd 1 / even 2':[1,2,1,2,1],
  'left 3 -> 1, right 2 -> 2':[1,1,1,2,2]
}

function sides(source,start,ctx,reverse) {
  const a={heroes:[50011,50012,50023,50024,50025].map((id,i)=>i===start-1?source:h(id)),
    ...(ctx.a?{gorilla:{...Gorilla}}:{})}
  const b={heroes:[50006,50007,50008,50009,50010].map((id,i)=>h(id,ctx.dead.includes(i+1)?{hp:0}:{})),
    ...(ctx.b?{gorilla:{...Gorilla}}:{})}
  return reverse?[b,a]:[a,b]
}

function targetOf(x,start,ctx,reverse,seed) {
  const out=simulate4WithEngine(...sides(x,start,ctx,reverse),{...model,seed},1,opts)
  const hit=out.trace.find(e=>e.side===Number(reverse)&&e.slot===start&&e.heroId===x.id&&e.skillId===x.skills[0].skillId)
  assert.ok(hit,JSON.stringify({id:x.id,skills:x.skills,start,ctx:ctx.name,reverse}))
  assert.ok(hit.hits.length<=1)
  return [hit.hits[0]?.slot??null,out.engineExperiment.applied]
}

function predictor(sk,start,ctx,seed) {
  const alive=five.filter(slot=>!ctx.dead.includes(slot))
  const lane=laneOrders[tag(sk)]
  if(lane && !(ctx.b&&sk.gorilla>0)){
    const first=lane[start-1]
    return [first,1,2,3,4,5].find(s=>alive.includes(s))??null
  }
  // With the only acting unit firing its first cast, roll 1 selects that
  // event and roll 2 is the untouched target draw. Weights are a prior
  // on living slots; nothing renormalizes over zero/unsupported slots.
  const next=s=>((Math.imul(1664525,s)+1013904223)>>>0)
  const pool=alive.map(s=>[s,sk.slots[s]??0])
  if(ctx.b) pool.push([6,sk.gorilla])
  const total=pool.reduce((a,[_,n])=>a+n,0)
  if(!(total>0)) return null
  let r=(next(next(seed))/4294967296)*total
  for(const [s,n] of pool) if(n>0 && (r-=n)<=0) return s
  assert.fail('finite weighted draw should resolve')
}

test('the 17 gold heroes, exact family distinctions, and the 29 + 33 positive paths and five source-only selectors are fully classified',t=>{
  assert.equal(new Set(corpus.map(x=>x.group)).size,33)
  assert.equal(corpus.length,198)
  assert.equal(native.length,29)
  assert.equal(corpus.filter(x=>x.kind==='table-estimate').length,33)
  assert.deepEqual(corpus.filter(x=>x.kind==='source-only-locked').map(x=>x.id),[502240,502241,502242,502243,502244])
  assert.equal(corpus.filter(x=>x.kind==='no-positive-schedule').length,131)
  assert.deepEqual(native.filter(x=>tag(x.compiled)).map(x=>[x.id,tag(x.compiled),x.learned.targetRule.n]),
    [[500745,'odd 1 / even 2',519],[502705,'left 3 -> 1, right 2 -> 2',967]])
  for(const owner of roster){
    const c=corpus.filter(x=>x.owner===owner), n=c.filter(x=>x.kind==='native')
    assert.ok(n.length>0,owner)
    assert.ok(n.every(x=>x.compiled.enemyCount===1))
    if(process.env.WARLOG_TARGET_MATRIX==='1') t.diagnostic(JSON.stringify({hero:heroes[owner].name,owner,
      natives:n.map(x=>({id:x.id,slots:x.compiled.slots,gorilla:x.compiled.gorilla,
        modelRule:tag(x.compiled),testedRule:x.learned.targetRule,declaredCasts:x.learned.casts,casterEntries:x.learned.casters})),
      tableEstimates:c.filter(x=>x.kind==='table-estimate').map(x=>[x.id,estimated.get(x.id).donorSkillId]),
      unmodeled:c.filter(x=>x.kind==='no-positive-schedule').map(x=>x.id)}))
  }
})

test('29 exact native basics, every regular caster slot, mirrored sides, all 10 Gorilla/dead-front combinations',()=>{
  let cells=0, empty=0
  for(const {owner,id,compiled} of native) for(const start of five) for(const ctx of contexts){
    for(const reverse of [false,true]) for(const seed of seeds){
      const [actual]=targetOf(row(owner,id),start,ctx,reverse,seed)
      const want=predictor(compiled,start,ctx,seed)
      assert.equal(actual,want,JSON.stringify({owner,id,start,ctx:ctx.name,reverse,seed}))
      cells++; if(actual===null)empty++
    }
  }
  assert.equal(cells,11600)
  assert.ok(empty>0)
})

test('the proposed 1/3/4→1 and 2/5→2 is neither no-Gorilla hard rule; dead-front controls and thin-pool exceptions remain explicit',()=>{
  for(const [id,owner,expected] of [[500745,50007,[1,2,1,2,1]],[502705,50027,[1,1,1,2,2]]]){
    const get=ctx=>five.map(start=>targetOf(row(owner,id),start,ctx,false,seeds[0])[0])
    assert.deepEqual(get(contexts[0]),expected)
    assert.deepEqual(get(contexts[1]),expected)
    assert.notDeepEqual(expected,userMap)
    assert.deepEqual(get(contexts[4]),[2,2,2,2,2])
    assert.deepEqual(get(contexts[5]),[1,1,1,1,1])
    assert.deepEqual(get(contexts[6]),[3,3,3,3,3])
    assert.equal(new Set(get(contexts[3])).size,1) // same weight draw across caster positions
  }
  assert.equal(targetOf(row(50018,501803),3,contexts[0],false,seeds[0])[0],null) // Gorilla-only measured weights.
  assert.equal(targetOf(row(50018,501803),3,contexts[3],false,seeds[0])[0],6)
  assert.equal(targetOf(row(50015,501505),3,contexts[0],false,seeds[0])[0],4) // non-front weight only.
  assert.equal(targetOf(row(50007,500705),3,contexts[4],false,seeds[0])[0],null) // front 1 alone has a weight.
})

test('all additional table-estimate ranks inherit the exact donor selector; not independent game evidence',()=>{
  for(const p of estimated.values()){
    const raw=row(p.heroId,p.skillId,p.native?0:p.weaponLevels[0],Math.min(p.maxSkillLv,33))
    if(p.heroId===50026) raw.star=heroSkills[50026].skills.find(s=>s.id===p.skillId).nr
    const donor=loadoutOf(row(p.heroId,p.donorSkillId))[0]
    const x=projectV41BasicStarForDiagnostics(raw,lineUp4([raw])[0])
    if(lockedEW(p.skillId)) assert.equal(applyV41BasicStar(raw,lineUp4([raw])[0]).applied,null)
    assert.equal(x.applied?.donorSkillId,p.donorSkillId)
    const sk=x.unit.skills[0]
    assert.equal(sk.rule,donor.rule)
    assert.equal(sk.enemyCount,donor.enemyCount)
    assert.deepEqual(sk.slots,donor.slots); assert.equal(sk.gorilla,donor.gorilla)
    for(const ctx of [contexts[0],contexts[3]]){
      if(lockedEW(p.skillId)){
        const res=simulate4WithEngine(...sides(raw,4,ctx,false),{...model,seed:seeds[0]},1,opts)
        assert.ok(!res.trace.some(e=>e.heroId===p.heroId&&e.skillId===p.skillId))
        assert.ok(!res.engineExperiment.applied.some(e=>e.skillId===p.skillId))
        continue
      }
      const [actual,applied]=targetOf(raw,4,ctx,false,seeds[0])
      assert.ok(applied.some(v=>v.skillId===p.skillId&&v.kind==='basic-star-addition'))
      assert.equal(actual,predictor(donor,4,ctx,seeds[0]))
    }
  }
})
