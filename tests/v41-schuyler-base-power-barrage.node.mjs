import test from 'node:test'
import assert from 'node:assert/strict'
import {builtinModel4,lineUp4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {simulationRulePresentation} from '../src/simulator-rule-notes.js'
import {heroSkills} from '../src/dict/heroskills.js'
import {skillOf} from '../src/skillmodel.js'
import {isSchuylerLowStarReceipt,schuylerLowStarNotes,schuylerLowStarFactor,projectV41SchuylerLowStar} from '../src/sim41-schuyler-low-star.js'

const ids=[501800,501801,501802,501803,501804,501805]
const caps=[1,1,5,10,20,30]
const versions=['v4','v4.1']
const hero=id=>({id,hp:30_000_000,unitType:1,weapon:0,gear:[],effects:[{effectId:50015,value:1000}],skills:[]})
const lineup=i=>({heroes:[{...hero(50018),skills:[{skillId:ids[i],skillLv:caps[i],slot:1}]}]})
const foe=gorilla=>({
  heroes:[50006,50007,50008,50013,50014].map(hero),
  ...(gorilla?{gorilla:{...hero(1000000),unitType:4}}:{})
})
const timeline=(version,i,withGorilla)=>simulate4WithEngine(
  lineup(i),foe(withGorilla),{...builtinModel4,seed:981,cap:5},1,{engineVersion:version,trace:true}
).trace.filter(x=>x.side===0 && x.heroId===50018 && x.skillId===ids[i]).slice(0,3)
  .map(x=>[x.t,x.hits.map(y=>y.slot)])

test('only the exact fitted three-star base carry dispatches in either selected engine',()=>{
  for(const [i,id] of ids.entries()){
    assert.equal(lineUp4(lineup(i))[0].skills.filter(s=>s.id===id).length,i===3?1:0)
    for(const version of versions) for(const withGorilla of [false,true]) {
      assert.deepEqual(timeline(version,i,withGorilla).map(x=>x[0]),i===3?[1000,2000,3000]:[])
    }
  }
})

test('the three-star fit targets Gorilla alone, with no regular substitute',()=>{
  const skill=lineUp4(lineup(3))[0].skills.find(s=>s.id===501803)
  assert.deepEqual([skill.slots,skill.gorilla,skill.enemyCount],[{},15,1])
  for(const version of versions){
    assert.deepEqual(timeline(version,3,true),[[1000,[6]],[2000,[6]],[3000,[6]]])
    assert.deepEqual(timeline(version,3,false),[[1000,[]],[2000,[]],[3000,[]]])
  }
})

// --- WL-434: V4.1-only table projection for the non-fitted base tiers ---

const stars=[1,6,11,16,21,26]
const carryRow=i=>({skillId:ids[i],skillLv:caps[i],slot:1})
const projected=i=>({heroes:[{...hero(50018),level:150,star:stars[i],skills:[carryRow(i)]}]})
const receiptOf=i=>{
  const raw=projected(i).heroes[0]
  const trial=projectV41SchuylerLowStar(raw,lineUp4(projected(i))[0],0)
  assert.ok(trial.receipt,'projection receipt for '+ids[i])
  return {...trial.receipt,side:0}
}
const run=(version,i,withGorilla)=>simulate4WithEngine(
  projected(i),foe(withGorilla),{...builtinModel4,seed:981,cap:5},1,{engineVersion:version,trace:true}
).trace.filter(x=>x.side===0 && x.heroId===50018 && x.skillId===ids[i]).slice(0,3)
  .map(x=>[x.t,x.hits.map(y=>y.slot)])

test('the projected base tiers dispatch only in v4.1, on the fitted 1000 ms clock',()=>{
  for(const [i,id] of ids.entries()){
    if(i===3)continue
    for(const withGorilla of [false,true]){
      assert.deepEqual(run('v4',i,withGorilla),[],`v4 ${id}`)
      assert.deepEqual(run('v4.1',i,withGorilla).map(x=>x[0]),[1000,2000,3000],`v4.1 ${id}`)
    }
  }
})

test('a projected tier inherits the Gorilla-only weights of the fitted donor',()=>{
  for(const [i,id] of ids.entries()){
    if(i===3)continue
    assert.deepEqual(run('v4.1',i,true),[[1000,[6]],[2000,[6]],[3000,[6]]],`${id} with Gorilla`)
    assert.deepEqual(run('v4.1',i,false),[[1000,[]],[2000,[]],[3000,[]]],`${id} without Gorilla`)
  }
})

test('the fitted three-star donor is untouched by the projection in both engines',()=>{
  for(const version of versions) for(const withGorilla of [false,true]){
    assert.deepEqual(run(version,3,withGorilla).map(x=>x[0]),[1000,2000,3000])
  }
})

test('the projection abstains without a star field, with a weapon, or beside a 501840 carry',()=>{
  const variants=[
    {level:150,skills:[carryRow(0)]},
    {level:150,star:1,weapon:30,skills:[carryRow(0)]},
    {level:150,star:1,skills:[carryRow(0),{skillId:501840,skillLv:1,slot:2}]},
    {level:150,star:1,skills:[carryRow(3)]}
  ]
  for(const extra of variants) for(const version of versions){
    const lineup={heroes:[{...hero(50018),...extra}]}
    const id=extra.skills[0].skillId
    const rows=simulate4WithEngine(lineup,foe(true),{...builtinModel4,seed:981,cap:5},1,{engineVersion:version,trace:true})
      .trace.filter(x=>x.side===0 && x.heroId===50018 && x.skillId===id).map(x=>x.t).slice(0,3)
    assert.deepEqual(rows,id===501803?[1000,2000,3000]:[],JSON.stringify(extra)+' '+version)
  }
})

test('declared dictionary rows give the projected tiers and 501803 is the fitted donor',()=>{
  const source=heroSkills[50018].skills
  const rowOf=id=>source.find(s=>s.id===id)
  for(const [i,id] of ids.entries()){
    const r=rowOf(id)
    assert.equal(r.g,501800)
    assert.equal(r.s??0,i)
    assert.equal(r.nr,stars[i])
    assert.equal(r.dr,[1,1.3,1.7,2.2,2.85,3.7][i])
    assert.equal(r.at,1)
    assert.equal(r.na,1)
    assert.equal(r.iv,1000)
    assert.equal(r.cd,1000)
    assert.equal(r.rg,40)
    assert.equal(r.pr,1)
    assert.equal(r.dt,2)
    assert.equal(r.oc,'1')
  }
  const measured=skillOf(501803)
  assert.deepEqual(measured.heroes,[50018])
  assert.equal(measured.damageOverAttack.median,0.2239)
  for(const [i,id] of ids.entries()) if(i!==3) assert.equal(skillOf(id),null)
})

test('schuylerLowStarFactor scales the declared dr against the three-star dr',()=>{
  const expected={501800:1/2.2,501801:1.3/2.2,501802:1.7/2.2,501804:2.85/2.2,501805:3.7/2.2}
  for(const [id,factor] of Object.entries(expected)){
    assert.equal(schuylerLowStarFactor(Number(id)),factor)
  }
  assert.equal(schuylerLowStarFactor(501803),null)
  assert.equal(schuylerLowStarFactor(999),null)
})

test('isSchuylerLowStarReceipt validates receipt shape and rejects tampered math',()=>{
  const valid=receiptOf(2)
  assert.equal(valid.skillId,501802)
  assert.equal(valid.damageRatio,0.2239*(1.7/2.2))
  assert.equal(isSchuylerLowStarReceipt(valid),true)
  assert.equal(isSchuylerLowStarReceipt({...valid,skillId:501803}),false)
  assert.equal(isSchuylerLowStarReceipt({...valid,side:2}),false)
  assert.equal(isSchuylerLowStarReceipt({...valid,damageRatioFactor:99}),false)
  assert.equal(isSchuylerLowStarReceipt({...valid,weapon:30}),false)
  assert.equal(isSchuylerLowStarReceipt(null),false)
})

test('schuylerLowStarNotes produces trilingual output',()=>{
  const receipt=receiptOf(5)
  for(const [lang,hero,expected] of [['en','Schuyler','168.18%'],['zh','斯凯勒','168.18%'],['de','Schuyler','168.18 %']]){
    const notes=schuylerLowStarNotes([receipt],lang)
    assert.equal(notes.length,1)
    assert.ok(notes[0].startsWith('A '+hero+' · '),lang+': '+notes[0])
    assert.ok(notes[0].includes(expected),lang+': '+notes[0])
  }
})

// --- WL-434 review follow-up: real damage, targets, the EW1 replacement and
// the user-visible limits of the estimate ---

const castOf=(i,withGorilla=true,overrides={})=>{
  const h={...hero(50018),level:150,star:stars[i],skills:[carryRow(i)],...overrides}
  const res=simulate4WithEngine({heroes:[h]},foe(withGorilla),{...builtinModel4,seed:981,cap:5},1,
    {engineVersion:'v4.1',trace:true})
  const events=res.trace.filter(x=>x.side===0 && x.heroId===50018 && x.skillId===ids[i])
  return {res,events,first:events[0]?.hits?.[0]?.damage}
}

test('a projected tier deals the fitted donor damage times the declared dr ratio, applied once',()=>{
  const donor=castOf(3).first
  assert.ok(Number.isFinite(donor)&&donor>0,'donor 501803 deals damage')
  for(const [i,dr] of [[0,1],[1,1.3],[2,1.7],[4,2.85],[5,3.7]]){
    const dmg=castOf(i).first
    const expected=donor*dr/2.2
    assert.ok(Number.isFinite(dmg)&&dmg>0,String(ids[i])+' deals damage')
    assert.ok(Math.abs(dmg-expected)<=Math.abs(expected)*1e-9,String(ids[i])+' damage '+dmg+' vs '+expected)
  }
})

test('a projected tier hits only Gorilla and deals nothing without one',()=>{
  for(const i of [0,1,2,4,5]){
    const withGorilla=castOf(i,true),without=castOf(i,false)
    assert.deepEqual(withGorilla.events.slice(0,3).map(e=>e.hits.map(h=>h.slot)),[[6],[6],[6]],String(ids[i]))
    assert.ok(withGorilla.first>0,String(ids[i])+' damages Gorilla')
    // The cast still happens on the declared clock; it simply has no recipient.
    assert.deepEqual(without.events.slice(0,3).map(e=>e.t),[1000,2000,3000],String(ids[i]))
    assert.deepEqual(without.events.slice(0,3).map(e=>e.hits),[[],[],[]],String(ids[i]))
    assert.equal(without.first,undefined,String(ids[i])+' deals no damage without Gorilla')
  }
})

test('the base tier is replaced from EW1: any positive weapon abstains and a carried 501840 row contradicts it',()=>{
  for(const weapon of [1,9,10,30]){
    const h={...hero(50018),level:150,star:1,weapon,skills:[carryRow(0)]}
    const out=projectV41SchuylerLowStar(h,lineUp4({heroes:[h]})[0],0)
    assert.equal(out.receipt,null,'weapon '+weapon)
    assert.equal(out.reason,'unverified-schuyler-low-star-weapon','weapon '+weapon)
    const res=simulate4WithEngine({heroes:[h]},foe(true),{...builtinModel4,seed:981,cap:5},1,
      {engineVersion:'v4.1',trace:true})
    assert.equal(res.trace.filter(x=>x.side===0 && x.heroId===50018 && x.skillId===501800).length,0,'weapon '+weapon)
  }
  for(const extra of [501840,501845]){
    const h={...hero(50018),level:150,star:1,skills:[carryRow(0),{skillId:extra,skillLv:1,slot:2}]}
    const out=projectV41SchuylerLowStar(h,lineUp4({heroes:[h]})[0],0)
    assert.equal(out.receipt,null,String(extra))
    assert.equal(out.reason,'missing-or-competing-schuyler-low-star-parent',String(extra))
  }
})

const LIMITS={
  en:['extrapolation beyond the fitted tier','scaled linearly by the declared dr','Gorilla-only targeting is a property of the fitted 501803 sample'],
  zh:['超出拟合档位的外推','按声明 dr 线性缩放','仅命中 Gorilla 是 501803 拟合样本的性质'],
  de:['Extrapolation über die angepasste Stufe hinaus','linear mit dem deklarierten dr skaliert','Eigenschaft der angepassten 501803-Stichprobe']
}

test('the notes disclose the upward extrapolation, the linear scaling and the Gorilla sample limit in three languages',()=>{
  for(const lang of ['en','zh','de']){
    const [extrapolation,linear,gorilla]=LIMITS[lang]
    // 501804 and 501805 sit above the fitted donor and must say so.
    for(const i of [4,5]){
      const line=schuylerLowStarNotes([receiptOf(i)],lang)[0]
      for(const needle of [extrapolation,linear,gorilla]) assert.ok(line.includes(needle),lang+' '+ids[i]+': '+needle)
    }
    // A tier below the donor is not an extrapolation, but carries the same limits.
    for(const i of [0,1,2]){
      const line=schuylerLowStarNotes([receiptOf(i)],lang)[0]
      assert.equal(line.includes(extrapolation),false,lang+' '+ids[i]+' is not an extrapolation')
      for(const needle of [linear,gorilla]) assert.ok(line.includes(needle),lang+' '+ids[i]+': '+needle)
    }
  }
})

test('the disclosure reaches the rendered simulator rule lists, not only the stored receipt',()=>{
  for(const lang of ['en','zh','de']){
    const note=simulationRulePresentation({engineApplied:[receiptOf(5)]},lang)
    const rendered=[...note.sides[0],...note.sides[1],...note.rest].join('\n')
    assert.equal(note.showScope,true,lang)
    for(const needle of LIMITS[lang]) assert.ok(rendered.includes(needle),lang+': '+needle)
  }
})
