// WL-423: Stetmann base Lightning Rush low-star tiers 501010-501014.
// The five-star 501015 donor, the 501090 exclusive-weapon replacement and the
// 501099 triggered attack are unchanged; the projected tiers are V4.1-only
// skill-table estimates. Counts and values below come from the pinned 1.0.328
// tables (lw_hero_skill, lw_hero_skill_effect_pvp, lw_hero_unique_weapon).
import test from 'node:test'
import assert from 'node:assert/strict'
import {builtinModel4,lineUp4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {simulationRulePresentation} from '../src/simulator-rule-notes.js'
import {heroSkills} from '../src/dict/heroskills.js'
import {skillOf} from '../src/skillmodel.js'
import {isStetmannLowStarReceipt,stetmannLowStarNotes,stetmannLowStarFactor,projectV41StetmannLowStar} from '../src/sim41-stetmann-low-star.js'

const STETMANN=50010,NORMAL=501005
const ids=[501010,501011,501012,501013,501014,501015]
const caps=[1,1,5,10,20,30]
const stars=[1,6,11,16,21,26]
const drs=[1,1.3,1.3,1.7,1.7,2.2]
const candidates=[3,3,4,4,5,5]
const versions=['v4','v4.1']
const HP=100_000_000
const model={...builtinModel4,cap:25,seed:1397,spread:0,buffs:0,shields:0,scale:0}
const hero=(id,hp=HP)=>({id,hp,unitType:1,weapon:0,gear:[],effects:[{effectId:50015,value:50000}]})
const foe=(deadFirst=false)=>({
  heroes:[50007,50006,50009,50016,50019].map((id,i)=>hero(id,deadFirst&&i===0?0:HP)),
  gorilla:{id:150001,hp:HP,soldiers:500,skills:[],effects:[]}
})
const carryRow=i=>({skillId:ids[i],skillLv:caps[i],slot:2})
const projected=(i,overrides={})=>({heroes:[{...hero(STETMANN),level:150,star:stars[i],
  skills:[{skillId:NORMAL,skillLv:30,slot:1},carryRow(i)],...overrides}]})
const eventsOf=(res,i)=>res.trace.filter(e=>e.side===0&&e.heroId===STETMANN&&e.skillId===ids[i])
const run=(version,i,opts={},overrides={})=>eventsOf(
  simulate4WithEngine(projected(i,overrides),foe(opts.deadFirst),model,1,{engineVersion:version,trace:true}),i)
const project=(i,overrides={})=>{
  const lineup=projected(i,overrides),raw=lineup.heroes[0]
  return projectV41StetmannLowStar(raw,lineUp4(lineup)[0],0)
}
const receiptOf=i=>{
  const trial=project(i)
  assert.ok(trial.receipt,'projection receipt for '+ids[i])
  return {...trial.receipt,side:0}
}

test('declared dictionary rows match the pinned 1.0.328 source for 501010-501015',()=>{
  const source=heroSkills[STETMANN].skills
  for(const [i,id] of ids.entries()){
    const r=source.find(s=>s.id===id)
    assert.equal(r.g,501010,String(id))
    assert.equal(r.s??0,i,String(id))
    assert.equal(r.nr,stars[i],String(id))
    assert.equal(r.ml,caps[i],String(id))
    assert.equal(r.dr,drs[i],String(id))
    assert.equal(r.at,1,String(id))
    assert.equal(r.iv,10000,String(id))
    assert.equal(r.cd,10000,String(id))
    assert.equal(r.rg,40,String(id))
    assert.equal(r.pr,2,String(id))
    assert.equal(r.dt,2,String(id))
    assert.equal(r.oc,'1',String(id))
    for(const k of ['na','bf','bc','tt','tp','tg','dp']) assert.equal(r[k],undefined,String(id)+' '+k)
  }
  const measured=skillOf(501015)
  assert.deepEqual(measured.heroes,[STETMANN])
  assert.equal(measured.damageOverAttack.median,2.8354)
  assert.equal(measured.intervalMs,9090)
  for(const id of ids.slice(0,5)) assert.equal(skillOf(id),null,String(id))
})

test('only the fitted five-star carry dispatches natively, in both engines on the fitted 9090 ms clock',()=>{
  for(const [i,id] of ids.entries()){
    assert.equal(lineUp4(projected(i))[0].skills.filter(s=>s.id===id).length,i===5?1:0,String(id))
    // v4 never projects; v4.1 adds the lower tiers in the projection tests below.
    assert.deepEqual(run('v4',i).map(e=>e.t),i===5?[9090,18180]:[],'v4 '+id)
    if(i===5) assert.deepEqual(run('v4.1',i).map(e=>e.t),[9090,18180],'v4.1 '+id)
  }
})

test('the projected tiers dispatch only in v4.1, on the declared 10000 ms source clock',()=>{
  for(const [i,id] of ids.entries()){
    if(i===5)continue
    assert.deepEqual(run('v4',i),[],'v4 '+id)
    assert.deepEqual(run('v4.1',i).map(e=>e.t),[10000,20000],'v4.1 '+id)
  }
})

test('a projected tier deals the fitted donor damage times the declared dr ratio on every hit',()=>{
  const donor=new Map()
  for(const cast of run('v4.1',5)) for(const hit of cast.hits) donor.set(hit.slot,hit.damage)
  assert.equal(donor.size,6,'the donor reaches all five regulars and Gorilla across two casts')
  for(const hit of donor.values()) assert.ok(hit>0)
  for(const [i,dr] of [[0,1],[1,1.3],[2,1.3],[3,1.7],[4,1.7]]){
    const casts=run('v4.1',i)
    assert.ok(casts.length>=1,String(ids[i])+' casts')
    for(const hit of casts[0].hits){
      const expected=donor.get(hit.slot)*dr/2.2
      assert.ok(Number.isFinite(expected)&&expected>0,String(ids[i])+' slot '+hit.slot+' has a donor hit')
      assert.ok(Math.abs(hit.damage-expected)<=Math.abs(expected)*1e-9,String(ids[i])+' slot '+hit.slot+' damage '+hit.damage+' vs '+expected)
    }
  }
  // The shared declared dr pairs really do share a ratio.
  assert.equal(run('v4.1',1)[0].hits[0].damage,run('v4.1',2)[0].hits[0].damage)
  assert.equal(run('v4.1',3)[0].hits[0].damage,run('v4.1',4)[0].hits[0].damage)
})

test('a projected tier selects at most its own source candidate count of distinct living targets',()=>{
  for(const [i,id] of ids.entries()){
    for(const deadFirst of [false,true]){
      const pool=deadFirst?5:6
      const expected=Math.min(candidates[i],pool)
      for(const cast of run('v4.1',i,{deadFirst})){
        const slots=cast.hits.map(h=>h.slot)
        assert.equal(slots.length,expected,id+' deadFirst='+deadFirst)
        assert.equal(new Set(slots).size,slots.length,id+' distinct')
        for(const slot of slots){
          assert.ok(slot>=1&&slot<=6,id+' slot '+slot)
          assert.notEqual(slot,deadFirst?1:-1,id+' never targets the dead regular')
        }
      }
    }
  }
})

test('501014 is the four-star tier: rank 21-25, cap Lv.20, declared dr 1.7 and five source candidates',()=>{
  const receipt=receiptOf(4)
  assert.deepEqual([receipt.skillId,receipt.star,receipt.skillLv,receipt.candidateCount,receipt.clockMs],
    [501014,4,20,5,10000])
  assert.equal(receipt.damageRatio,2.8354*(1.7/2.2))
  // Same declared dr as 501013, so the same ratio; the tiers differ in cap and candidates.
  assert.equal(receipt.damageRatio,receiptOf(3).damageRatio)
  assert.equal(receiptOf(3).candidateCount,4)
  assert.equal(run('v4.1',4)[0].hits.length,5)
  for(const [overrides,reason] of [
    [{star:20},'unverified-stetmann-low-star-rank'],
    [{star:26},'unverified-stetmann-low-star-rank'],
    [{skills:[{skillId:NORMAL,skillLv:30,slot:1},{skillId:501014,skillLv:21,slot:2}]},'unverified-stetmann-low-star-skill-level']
  ]){
    const out=project(4,overrides)
    assert.equal(out.receipt,null,JSON.stringify(overrides))
    assert.equal(out.reason,reason,JSON.stringify(overrides))
  }
  for(const star of [21,22,23,24,25]) assert.ok(project(4,{star}).receipt,'star '+star)
})

test('the projected tiers are mutually exclusive with each other, the five-star row and the EW30 family',()=>{
  const competing=[
    [{skillId:NORMAL,skillLv:30,slot:1},carryRow(0),{skillId:501012,skillLv:5,slot:3}],
    [{skillId:NORMAL,skillLv:30,slot:1},carryRow(0),{skillId:501015,skillLv:30,slot:3}],
    [{skillId:NORMAL,skillLv:30,slot:1},carryRow(0),{skillId:501090,skillLv:1,slot:3}],
    [{skillId:NORMAL,skillLv:30,slot:1},carryRow(0),{skillId:501095,skillLv:30,slot:3}]
  ]
  for(const skills of competing){
    const out=project(0,{skills})
    assert.equal(out.receipt,null,JSON.stringify(skills))
    assert.equal(out.reason,'missing-or-competing-stetmann-low-star-parent',JSON.stringify(skills))
    const res=simulate4WithEngine({heroes:[{...hero(STETMANN),level:150,star:1,skills}]},
      foe(),model,1,{engineVersion:'v4.1',trace:true})
    assert.equal(eventsOf(res,0).length,0,JSON.stringify(skills)+' does not dispatch')
  }
  const five=project(5)
  assert.equal(five.receipt,null)
  assert.equal(five.reason,'missing-or-competing-stetmann-low-star-parent')
})

test('the base tactic is kept up to EW29: weapon 0..29 projects, EW30 and malformed weapon values abstain',()=>{
  for(const weapon of [0,1,9,10,19,20,29]){
    const out=project(0,{weapon})
    assert.ok(out.receipt,'weapon '+weapon)
    assert.equal(out.receipt.weapon,weapon)
  }
  for(const weapon of [30,31,-1,1.5,'1',null,undefined]){
    const out=project(0,{weapon})
    assert.equal(out.receipt,null,'weapon '+String(weapon))
    assert.equal(out.reason,'unverified-stetmann-low-star-weapon','weapon '+String(weapon))
    const res=simulate4WithEngine({heroes:[{...hero(STETMANN),level:150,star:1,weapon,
      skills:[{skillId:NORMAL,skillLv:30,slot:1},carryRow(0)]}]},foe(),model,1,{engineVersion:'v4.1',trace:true})
    assert.equal(eventsOf(res,0).length,0,'weapon '+String(weapon)+' does not dispatch')
  }
})

test('a contradictory actor, carry shape, level or star abstains',()=>{
  const cases=[
    [{level:0},'unverified-stetmann-low-star-actor'],
    [{unitType:4},'unverified-stetmann-low-star-actor'],
    [{id:50016},'unverified-stetmann-low-star-actor'],
    [{star:26},'unverified-stetmann-low-star-rank'],
    [{star:0},'unverified-stetmann-low-star-rank'],
    [{skills:[{skillId:NORMAL,skillLv:30,slot:1},{skillId:501010,skillLv:2,slot:2}]},'unverified-stetmann-low-star-skill-level'],
    [{skills:[{skillId:NORMAL,skillLv:30,slot:1},{skillId:501010,skillLv:1,slot:3}]},'unverified-stetmann-low-star-carry'],
    [{skills:[{skillId:NORMAL,skillLv:30,slot:1},{skillId:501010,skillLv:1,slot:1}]},'unverified-stetmann-low-star-carry'],
    [{skills:[{skillId:NORMAL,skillLv:30,slot:1}]},'missing-or-competing-stetmann-low-star-parent'],
    [{skills:[{skillId:NORMAL,skillLv:30,slot:1},{skillId:501010,skillLv:1,slot:2},{skillId:999999,skillLv:1,slot:3}]},'unverified-stetmann-low-star-carry']
  ]
  for(const [overrides,reason] of cases){
    const out=project(0,overrides)
    assert.equal(out.receipt,null,JSON.stringify(overrides))
    assert.equal(out.reason,reason,JSON.stringify(overrides))
  }
  // The same row on a five-star hero (rank 26) is never projected, and a tier
  // only projects inside its own five ranks: 501011 needs rank 6-10.
  assert.equal(project(0,{star:26}).reason,'unverified-stetmann-low-star-rank')
  assert.equal(project(1,{star:5}).reason,'unverified-stetmann-low-star-rank')
  assert.equal(project(1,{star:11}).reason,'unverified-stetmann-low-star-rank')
  assert.ok(project(1,{star:6}).receipt)
  assert.ok(project(1,{star:10}).receipt)
})

test('stetmannLowStarFactor scales the declared dr against the five-star dr',()=>{
  const expected={501010:1/2.2,501011:1.3/2.2,501012:1.3/2.2,501013:1.7/2.2,501014:1.7/2.2}
  for(const [id,factor] of Object.entries(expected)) assert.equal(stetmannLowStarFactor(Number(id)),factor)
  assert.equal(stetmannLowStarFactor(501015),null)
  assert.equal(stetmannLowStarFactor(501090),null)
  assert.equal(stetmannLowStarFactor(999),null)
})

test('isStetmannLowStarReceipt validates receipt shape and rejects tampered math',()=>{
  const valid=receiptOf(0)
  assert.equal(valid.skillId,501010)
  assert.equal(valid.damageRatio,2.8354*(1/2.2))
  assert.equal(valid.candidateCount,3)
  assert.equal(valid.donorCandidateCount,5)
  assert.equal(isStetmannLowStarReceipt(valid),true)
  assert.equal(isStetmannLowStarReceipt({...valid,skillId:501015}),false)
  assert.equal(isStetmannLowStarReceipt({...valid,side:2}),false)
  assert.equal(isStetmannLowStarReceipt({...valid,damageRatioFactor:99}),false)
  assert.equal(isStetmannLowStarReceipt({...valid,damageRatio:valid.damageRatio*2}),false)
  assert.equal(isStetmannLowStarReceipt({...valid,candidateCount:5}),false)
  assert.equal(isStetmannLowStarReceipt({...valid,donorCandidateCount:3}),false)
  assert.equal(isStetmannLowStarReceipt({...valid,clockMs:9090}),false)
  assert.equal(isStetmannLowStarReceipt({...valid,weapon:30}),false)
  assert.equal(isStetmannLowStarReceipt({...valid,skillLv:2}),false)
  assert.equal(isStetmannLowStarReceipt(null),false)
  // The engine's own applied row is a valid receipt.
  const res=simulate4WithEngine(projected(2),foe(),model,1,{engineVersion:'v4.1',trace:true})
  const applied=res.engineExperiment.applied.filter(r=>r.kind==='stetmann-low-star-tactic')
  assert.equal(applied.length,1)
  assert.equal(isStetmannLowStarReceipt(applied[0]),true)
})

const LIMITS={
  en:['scaled linearly by the declared dr','501011 and 501012 share a ratio','source candidate count','not a proven hit count','declared 10000 ms source clock'],
  zh:['按声明 dr 线性缩放','501011 与 501012 共用同一系数','源表候选数','而非已证实的命中数','声明的 10000 ms 源表时钟'],
  de:['linear mit dem deklarierten dr skaliert','501011 und 501012 ein Verhältnis','Kandidatenanzahl dieser Stufe aus der Quelle','keine nachgewiesene Trefferzahl','deklarierte Quell-Takt von 10000 ms']
}

test('stetmannLowStarNotes produces trilingual output with the tier percentage and the candidate count',()=>{
  const receipt=receiptOf(4)
  for(const [lang,heroName,expected] of [['en','Stetmann','77.27%'],['zh','斯台特曼','77.27%'],['de','Stetmann','77.27 %']]){
    const notes=stetmannLowStarNotes([receipt],lang)
    assert.equal(notes.length,1,lang)
    assert.ok(notes[0].startsWith('A '+heroName+' · '),lang+': '+notes[0])
    assert.ok(notes[0].includes(expected),lang+': '+notes[0])
    assert.ok(notes[0].includes('(5 of 5 at the five-star donor')||notes[0].includes('（五星 donor 为 5，本星级为 5')||notes[0].includes('(5 von 5 beim 5-Sterne-Donor'),lang+': '+notes[0])
    for(const needle of LIMITS[lang]) assert.ok(notes[0].includes(needle),lang+': '+needle)
  }
  // The five-star row and the EW30 family are never low-star notes.
  assert.deepEqual(stetmannLowStarNotes([{...receipt,skillId:501015}],'en'),[])
  assert.deepEqual(stetmannLowStarNotes([{...receipt,skillId:501090}],'en'),[])
  assert.deepEqual(stetmannLowStarNotes(undefined,'en'),[])
})

test('the disclosure reaches the rendered simulator rule lists, not only the stored receipt',()=>{
  for(const lang of ['en','zh','de']){
    const note=simulationRulePresentation({engineApplied:[receiptOf(0)]},lang)
    const rendered=[...note.sides[0],...note.sides[1],...note.rest].join('\n')
    assert.equal(note.showScope,true,lang)
    for(const needle of LIMITS[lang]) assert.ok(rendered.includes(needle),lang+': '+needle)
  }
})

// --- WL-423 replay onto main cf54583 (WL-404 Tesla base Lightning Chain
// landed): real scheduling must never read the source candidate count as a
// guaranteed hit count, and the weapon boundary is checked by dispatch. ---

const sparseFoe=(alive,gorilla)=>({
  heroes:[50007,50006,50009,50016,50019].map((id,i)=>hero(id,alive.includes(i)?HP:0)),
  ...(gorilla?{gorilla:{id:150001,hp:HP,soldiers:500,skills:[],effects:[]}}:{})
})
const sparseRun=(i,{alive,gorilla,weapon=0,seed=1397,version='v4.1'})=>{
  const h={...hero(STETMANN),level:150,star:stars[i],weapon,
    skills:[{skillId:NORMAL,skillLv:30,slot:1},carryRow(i)]}
  return eventsOf(simulate4WithEngine({heroes:[h]},sparseFoe(alive,gorilla),{...model,seed},1,
    {engineVersion:version,trace:true}),i)
}

test('real scheduling treats 3/3/4/4/5 as a cap: fewer eligible targets give fewer hits, never more',()=>{
  for(const [i,id] of ids.entries()){
    if(i===5)continue
    for(const pool of [1,2,3,4,5,6]){
      const alive=[0,1,2,3,4].slice(0,Math.min(pool,5)),gorilla=pool===6
      for(const seed of [1397,7,20261227]){
        const casts=sparseRun(i,{alive,gorilla,seed})
        assert.deepEqual(casts.map(e=>e.t),[10000,20000],id+' pool '+pool+' seed '+seed)
        for(const cast of casts){
          const slots=cast.hits.map(h=>h.slot)
          // The engine draws min(candidate count, eligible targets): the source
          // count caps the cast and is never a promise of that many hits.
          assert.equal(slots.length,Math.min(candidates[i],pool),id+' pool '+pool+' seed '+seed)
          assert.ok(slots.length<=candidates[i],id+' never exceeds its candidate count')
          assert.equal(new Set(slots).size,slots.length,id+' distinct')
          for(const hit of cast.hits){
            assert.ok(hit.damage>0&&hit.hpAfter<HP,id+' real damage on slot '+hit.slot)
          }
        }
      }
    }
    // With one eligible target a five-candidate tier lands exactly one hit.
    const single=sparseRun(i,{alive:[2],gorilla:false})
    assert.equal(single[0].hits.length,1,id+' one eligible target')
    assert.deepEqual(single[0].hits.map(h=>h.slot),[3],id+' the living slot only')
  }
  // The five-star donor keeps its own five-target draw and 9090 ms clock.
  const donor=sparseRun(5,{alive:[0,1,2,3,4],gorilla:true})
  assert.deepEqual(donor.map(e=>e.t),[9090,18180])
  assert.equal(donor[0].hits.length,5)
})

test('the weapon boundary 0/1/2/29 projects and dispatches, 30 abstains, in real scheduling',()=>{
  for(const weapon of [0,1,2,29]){
    for(const i of [0,2,4]){
      const casts=sparseRun(i,{alive:[0,1,2,3,4],gorilla:true,weapon})
      assert.deepEqual(casts.map(e=>e.t),[10000,20000],'weapon '+weapon+' '+ids[i])
      assert.equal(casts[0].hits.length,candidates[i],'weapon '+weapon+' '+ids[i])
      const res=simulate4WithEngine({heroes:[{...hero(STETMANN),level:150,star:stars[i],weapon,
        skills:[{skillId:NORMAL,skillLv:30,slot:1},carryRow(i)]}]},sparseFoe([0,1,2,3,4],true),model,1,
        {engineVersion:'v4.1',trace:true})
      const applied=res.engineExperiment.applied.filter(r=>r.kind==='stetmann-low-star-tactic')
      assert.equal(applied.length,1,'weapon '+weapon)
      assert.equal(applied[0].weapon,weapon)
      assert.equal(isStetmannLowStarReceipt(applied[0]),true,'weapon '+weapon)
    }
  }
  for(const weapon of [30]){
    for(const i of [0,2,4]){
      assert.deepEqual(sparseRun(i,{alive:[0,1,2,3,4],gorilla:true,weapon}),[],'weapon '+weapon+' '+ids[i])
      assert.deepEqual(sparseRun(i,{alive:[0,1,2,3,4],gorilla:true,weapon,version:'v4'}),[],'v4 weapon '+weapon)
    }
    const h={...hero(STETMANN),level:150,star:1,weapon,
      skills:[{skillId:NORMAL,skillLv:30,slot:1},carryRow(0)]}
    const out=projectV41StetmannLowStar(h,lineUp4({heroes:[h]})[0],0)
    assert.equal(out.receipt,null)
    assert.equal(out.reason,'unverified-stetmann-low-star-weapon')
  }
})

test('the Tesla base Lightning Chain projection on this baseline is untouched by the replay',()=>{
  const h={id:50016,unitType:1,hp:HP,weapon:0,gear:[],level:150,star:1,
    effects:[{effectId:50015,value:50000}],skills:[{skillId:501600,skillLv:1,slot:1}]}
  const res=simulate4WithEngine({heroes:[h]},sparseFoe([0,1,2,3,4],true),model,1,{engineVersion:'v4.1',trace:true})
  const applied=res.engineExperiment.applied.filter(r=>r.kind==='tesla-chain-low-star-normal')
  assert.equal(applied.length,1)
  assert.equal(applied[0].skillId,501600)
  assert.equal(applied[0].heroId,50016)
})
