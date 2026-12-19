import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { TAKEN_STATE_EXPONENT } from '../src/buffmodel.js'
import { builtinModel4, lineUp4, loadoutOf } from '../src/sim4.js'
import { simulate4 as nativeAlpha } from '../src/sim41-core.js'

const MURPHY=50006, GORILLA=1000000, LUC=50021, DVA=50017, SARAH=50027
const SKILL=500655, EFFECT=5006550, MARKER=500615, STAT=76051, AT=9090, G=6
const m={...builtinModel4,buffs:1,shields:1,spread:0,defScale:0,scale:0,counter:0,cap:9.1}
const seeds=[1397,2137,3929,7907]
const near=(a,b)=>assert(Math.abs(a-b)<1e-10,`${a} vs ${b}`)
const anchor=(code,from,to)=>{
  assert.equal(code.split(from).length,2)
  return code.replace(from,to)
}

const url=new URL('../src/sim41-core.js',import.meta.url)
let code=readFileSync(url,'utf8').replace(/from '(\.\/[^']+)'/g,(_,p)=>"from '"+new URL(p,url).href+"'")
// Keep the observer inside the committed branch, including when it follows else.
const write='carried[side][selected].set(buff.id, { until: at + buff.every, effects: buff.effects })'
code=anchor(code,write,`{
                ${write}
                opts.observeWrite({ at, side, caster:me.id, castSlot:me.slot, skill:sk.id,
                  marker:buff.id, values:[...buff.effects], until:at+buff.every, target:units[side][selected].slot })
              }`)
const read='          const live = useBuffs ? liveEffects(foeSide, k, at) : null'
code=anchor(code,read,`          const stockLive = useBuffs ? liveEffects(foeSide, k, at) : null
          const live = opts.shadowLive({ at, friendly:foeSide, target:foe, damageType:damageTypeOf(me.id), stockLive })`)
const grant='          list.push({ skill: sk.id, until: at + sk.shield.every, left: (amount * p.w) / total })'
code=anchor(code,grant,grant+`
          opts.observeShield({ at, side:aj, caster:me.id, skill:sk.id, target:units[aj][p.k].slot, ...list.at(-1) })
`)
code=anchor(code,'      note(hits)',`      opts.observeCast({ at, seed, side:aj, hero:me.id, skill:sk.id, targets:hits.map(h=>h.slot) })
      note(hits)`)
const {simulate4: detached}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))

const unit=(id,orig,skill=0,pvpEffectId=undefined)=>({
  id,unitType:1,originalInstance:orig,hp:1e9,soldiers:100,
  gear:[],skills:skill?[{skillId:skill,skillLv:30,slot:1,pvpEffectId}]:[],
  effects:[{effectId:50015,value:1000000},{effectId:50011,value:0}]
})
function fixture({reverse=false,weapon=10,skill=SKILL,withGorilla=true,lucius=false,hasOwner=true}={}){
  const defender={heroes:[unit(50007,101),unit(lucius?LUC:50008,102,lucius?502155:0),
    {...unit(MURPHY,103,hasOwner?skill:0,skill===SKILL?EFFECT:5006540),star:5,weapon},unit(50010,104),unit(50009,105)]}
  if(withGorilla) defender.gorilla={...unit(GORILLA,106),unitType:4,originalSlot:G}
  const foe={heroes:[unit(DVA,201,501765),unit(SARAH,202,502715),unit(50018,203),unit(50019,204),unit(50020,205)]}
  for(const s of [defender,foe]) s.heroes.forEach((h,i)=>h.originalSlot=i+1)
  return { pair:reverse?[foe,defender]:[defender,foe], friendly:Number(reverse), claim:{
    mode:8,skill:SKILL,effect:EFFECT,marker:MARKER,actor:103,recipient:106,side:Number(reverse),castAt:AT
  }}
}
function prepared({pair,friendly},weighted=false) {
  const bases=pair.map(lineUp4)
  for(const [i,actor] of bases[1-friendly].slice(0,2).entries()){
    const s=actor.skills[0]
    // Keep the compiled six-recipient pools; uniquely order the two probe impacts.
    actor.skills=[{...s,at:AT+1+i,every:Infinity,buffs:[]}]
  }
  if(weighted){
    const row=bases[friendly][2].skills[0].buffs[0]
    row.slots=new Map([...row.slots,[G,100]])
    row.count=6
  }
  return bases
}

// Test-only observation of one authored exact slot-6 recipient at one clock.
// The archived pooled summary is not a forecast-time witness. No extra buff,
// shield, RNG draw or runtime import is written. Do not copy this into a policy
// that gives every fielded Gorilla a mark.
function shadowLayer(f, c, frame, writes, policy){
  const same=frame.stockLive
  if(policy==='off'||!same||same.has(STAT)||frame.friendly!==f.friendly||
    frame.target.slot!==G||frame.target.gorilla!==true||
    (frame.at!==AT+1&&frame.at!==AT+2)) return same
  const side=f.pair[f.friendly], h=side.heroes[2], a=side.gorilla
  if(side.heroes.length!==5||h?.id!==MURPHY||h.unitType!==1||h.originalSlot!==3||
    h.star!==5||!Number.isInteger(h.weapon)||h.weapon<10||h.weapon>30||
    h.skills.length!==1||h.skills[0]?.skillId!==SKILL||h.skills[0]?.pvpEffectId!==EFFECT||
    a?.id!==GORILLA||a.unitType!==4||a.originalSlot!==G||!(a.hp>0)||
    c?.mode!==8||c.castAt!==AT||c.side!==f.friendly||c.skill!==SKILL||c.effect!==EFFECT||
    c.marker!==MARKER||c.actor!==h.originalInstance||c.recipient!==a.originalInstance) return same
  const stock=writes.find(w=>w.at===AT&&w.side===f.friendly&&w.caster===MURPHY&&w.castSlot===3&&
    w.skill===SKILL&&w.marker===MARKER&&w.values.length===1&&w.values[0][0]===STAT&&w.values[0][1]===.311)
  if(!stock||(policy==='physical'&&frame.damageType!==0)) return same
  return new Map([...same,stock.values[0]])
}
function run(f,{policy='off',seed=1397,claim=f.claim,buffs=1,weighted=false}={}){
  const bases=prepared(f,weighted), writes=[], casts=[], shields=[]
  const result=detached(...f.pair,{...m,seed,buffs},1,{demoLineups:bases,trace:true,
    observeWrite:x=>writes.push(x),observeCast:x=>casts.push(x),observeShield:x=>shields.push(x),
    shadowLive:frame=>shadowLayer(f,claim,frame,writes,policy)})
  if(policy==='off')assert.deepEqual(result,nativeAlpha(...f.pair,{...m,seed,buffs},1,{trace:true,demoLineups:bases}))
  return {result,writes,casts,shields}
}
const shots=o=>o.result.trace.filter(x=>x.heroId===DVA||x.heroId===SARAH)
const hit=(o,hero,slot)=>shots(o).find(x=>x.heroId===hero).hits.find(x=>x.slot===slot)

test('500655 compiles mitigation only; no native Murphy HP shield author exists on the four EW children',()=>{
  const [s]=loadoutOf(unit(MURPHY,103,SKILL,EFFECT))
  assert.equal(s.shield,null)
  assert.deepEqual(s.buffs.map(b=>[b.id,b.every,[...b.effects]]),[[MARKER,26280,[[STAT,.311]]]])
  for(const id of [500660,500661,500662,500663]){
    const [sk]=loadoutOf(unit(MURPHY,103,id))
    assert(sk.at>0)
    assert.deepEqual([sk.ratio,sk.buffs,sk.shield],[0,[],null])
  }
  for(const reverse of [false,true]){
    const f=fixture({reverse})
    const a=run(f), b=run(f,{weighted:true})
    assert.deepEqual(a,b) // the five-regular numerical scope never visits slot 6
    assert.deepEqual(a.writes.map(x=>x.target).sort(),[1,2,3,4,5])
    assert(a.writes.every(x=>x.marker===MARKER&&x.until===AT+26280))
    assert(shots(a).every(x=>x.hits.every(h=>h.absorbed===0)))
  }
})

test('one authored Gorilla-only arithmetic contrast leaves all regular grants, targeting and clocks alone',()=>{
  let cells=0
  for(const reverse of [false,true])for(const weapon of [10,30])for(const seed of seeds){
    const f=fixture({reverse,weapon}), stock=run(f,{seed})
    for(const policy of ['generic','physical']){
      const candidate=run(f,{policy,seed})
      assert.deepEqual(candidate.writes,stock.writes)
      assert.deepEqual(candidate.casts,stock.casts) // includes per-cast RNG seed and ordered hits
      for(const hitter of [DVA,SARAH]){
        for(const slot of [1,2,3,4,5])assert.deepEqual(hit(candidate,hitter,slot),hit(stock,hitter,slot))
        const b=hit(stock,hitter,G), c=hit(candidate,hitter,G)
        assert.equal(c.absorbed,b.absorbed)
        assert.equal(c.absorbed,0)
        near(c.damage/b.damage, policy==='physical'&&hitter===DVA?1:(1-.311)**TAKEN_STATE_EXPONENT)
      }
      cells++
    }
  }
  assert.equal(cells,32)
})

test('missing/incompatible recipient evidence and same-key overlap abstain; Lucius is independent HP shield evidence',()=>{
  const f=fixture()
  for(const patch of [{mode:24},{recipient:105},{effect:5006620},{marker:500641},{actor:104},{castAt:9091},{side:1}]){
    assert.deepEqual(run(f,{policy:'physical',claim:{...f.claim,...patch}}),run(f))
  }
  for(const config of [{withGorilla:false},{weapon:9},{skill:500654},{hasOwner:false}]){
    const x=fixture(config)
    assert.deepEqual(run(x,{policy:'physical'}),run(x))
  }
  const dead=fixture()
  dead.pair[0].gorilla.hp=0
  assert.deepEqual(run(dead,{policy:'physical'}),run(dead))
  const impostor=fixture()
  impostor.pair[0].gorilla.unitType=3
  assert.deepEqual(run(impostor,{policy:'physical'}),run(impostor))
  assert.deepEqual(run(f,{policy:'physical',buffs:0}),run(f,{buffs:0}))
  const existing=new Map([[STAT,.2]])
  assert.equal(shadowLayer(f,f.claim,{at:AT+1,friendly:0,target:{slot:G,gorilla:true},damageType:0,
    stockLive:existing},run(f).writes,'physical'),existing)
  const withOwner=run(fixture({lucius:true}),{buffs:0}), withoutOwner=run(fixture({lucius:true,hasOwner:false}),{buffs:0})
  const peer=fixture({lucius:true})
  const stock=run(peer), shadow=run(peer,{policy:'physical'})
  assert.deepEqual(shadow.shields,stock.shields)
  assert(stock.shields.some(g=>g.caster===LUC&&g.target===G&&g.left>0))
  assert(stock.shields.every(g=>g.caster!==MURPHY))
  assert(hit(withOwner,DVA,G).absorbed>0)
  assert.equal(hit(withOwner,DVA,G).absorbed,hit(withoutOwner,DVA,G).absorbed)
})
