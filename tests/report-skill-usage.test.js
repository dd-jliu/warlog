import { describe, it, expect } from 'vitest'
import { skillUsageForReport } from '../src/report-skill-usage.js'
import { castPanel } from '../src/analysis.js'

const Z=502180, Q=502190, S=501963, D=501775
const hids=[50021,50019,50017,50016,50018,50013,50006,50009,50024,50011]
const actor=(index,id=hids[index-1],skills=[])=>({index,unitType:1,heroId:id,skills})
const carried=(skillId,skillLv)=>({skillId,skillLv})
function example(){
  const units=hids.map((id,i)=>actor(i+1,id))
  return {version:8,droppedActions:0,sides:[0,1].map(side=>({name:'Test side '+side,
    heroes:units.slice(side*5,side*5+5).map(u=>({unitIndex:u.index,id:u.heroId,name:'Tactical '+u.index,skills:u.skills}))})),units,actions:[]}
}
const set=(r,i,...values)=>{
  r.units[i-1].skills=values
  r.sides[(i-1)/5|0].heroes[(i-1)%5].skills=values
}
const frame=(phase,id,skillId,casterIndex,order, time, targets=[], more={})=>({
  phase,id,skillId,casterIndex,order,time,effectId:skillId*10,targets,...more})
const row=(r,id,index=1)=>skillUsageForReport(r).flatMap(s=>s.heroes).find(h=>h.index===index)?.skills.find(k=>k.skillId===id)
const hit=(index,damage)=>({index,damage})
const buff=(index,id)=>({index,buffChanges:[{buffId:id}]})

describe('standalone exact report skill table',()=>{
  it('uses the exact learned skill per row, retaining both similarly named variants',()=>{
    const r=example();set(r,1,carried(Z,1),carried(Q,1))
    r.actions=[frame(1,11,Z,1,1,100),frame(1,12,Q,1,2,200)]
    expect(row(r,Z).level).toEqual({value:1,source:'carry'})
    expect(row(r,Q).level).toEqual({value:1,source:'carry'})
    for(const [lang,name,level] of [['en','Shield Breaker','Lv. 1'],['zh','裂盾急攻','1 级'],['de','Schildbrecher','St. 1']]){
      const html=castPanel(r,lang)
      expect((html.match(/data-skill-usage-row=/g)??[]).length).toBe(2)
      expect((html.match(/502180|502190/g)??[]).length).toBe(4)
      expect(html).toContain(name)
      expect(html).toContain(level)
      expect(html).not.toContain('>#502180<')
    }
    expect(castPanel(r,'en')).toContain('[Tactics Enhancement] Shield Breaker')
  })
  it('accepts real levels beyond thirty and does not erase action vs lineup conflicts',()=>{
    const r=example(), id=502155
    set(r,1,carried(id,33))
    r.actions=[frame(1,1,id,1,1,100)]
    expect(row(r,id).level).toEqual({value:33,source:'carry'})
    r.actions[0].skillLevel=40
    expect(row(r,id).level).toEqual({value:null,source:'conflict'})
    set(r,1)
    expect(row(r,id).level).toEqual({value:40,source:'action'})
    r.actions.push(frame(1,2,id,1,3,200))
    expect(row(r,id).level).toEqual({value:40,source:'partialAction'})
    set(r,1,carried(id,40))
    expect(row(r,id).level).toEqual({value:40,source:'actionAndCarry'})
    r.actions[1].skillLevel=41
    expect(row(r,id).level).toEqual({value:null,source:'conflict'})
  })
  it('does not borrow a name or a level from an effect number or a different carried ID',()=>{
    const r=example(), id=777777
    set(r,1,carried(Z,1))
    r.actions=[frame(1,1,id,1,1,100,[],{effectId:Z*10})]
    expect(row(r,id).level).toEqual({value:null,source:'missing'})
    const html=castPanel(r)
    expect(html).toContain('Unknown skill #777777')
    expect(html).toContain('Level not recorded')
    expect(html).not.toContain('Shield Breaker')
  })
  it('counts exact P1 releases, not P11 clocks, P3 effects, damage or ID-less rows',()=>{
    const r=example();set(r,1,carried(Z,1))
    const d=frame(1,1,Z,1,1,100)
    r.actions=[d,{...d},frame(11,44,Z,1,0,100),frame(3,1,Z,1,2,200,[buff(2,100)]),
      frame(2,1,Z,1,3,210,[hit(6,123)]),frame(7,70,0,1,4,220),frame(1,77,0,1,5,230)]
    const table=skillUsageForReport(r)
    expect(table[0].unlabelled).toBe(1)
    expect(table[0].heroes[0].skills).toHaveLength(1)
    expect(row(r,Z)).toMatchObject({releases:1,effect:true,damage:123,hits:1})
    r.actions.push(frame(1,1,Z,1,9,800))
    expect(row(r,Z)).toMatchObject({releases:0,unverifiedReleases:1,damage:null})
  })
  it('held same-time hits with distinct order are independent; ambiguous repeated recipient entries are not',()=>{
    const r=example();r.actions=[
      frame(1,1,D,3,10,100),frame(2,1,D,3,12,200,[hit(6,300),hit(6,400),hit(7,30)]),
      frame(2,1,D,3,13,200,[hit(6,50)])
    ]
    expect(row(r,D,3)).toMatchObject({releases:1,damage:80,hits:2,damageUncertain:true})
    r.actions[2].order=12
    expect(row(r,D,3)).toMatchObject({damage:null,hits:0,damageUncertain:true})
  })
  it('separates known measured zero from unmeasured support, explicit misses and unknown direct damage',()=>{
    const r=example();set(r,1,carried(Z,1),carried(Q,1))
    r.actions=[
      frame(1,1,Z,1,1,100),frame(3,51,Z,1,2,200,[{...buff(2,17),shieldChange:100}]),
      frame(1,2,Q,1,3,300),frame(2,2,Q,1,4,400,[{index:6,miss:1}]),
      frame(1,3,D,3,5,500),frame(2,3,D,3,6,600,[hit(6,0)]),
      frame(1,4,S,2,7,700),frame(2,5,S,2,8,800,[hit(6,31)])
    ]
    expect(row(r,Z)).toMatchObject({damage:null,effect:true,shield:true,miss:false})
    expect(row(r,Q)).toMatchObject({damage:null,miss:true,shield:false,damageUncertain:false})
    expect(row(r,D,3)).toMatchObject({damage:0,hits:0,miss:false})
    expect(row(r,S,2)).toMatchObject({damage:null,damageUncertain:true})
    const html=castPanel(r,'en')
    for(const v of ['Shield recorded','No direct damage recorded','Miss recorded','Direct damage recorded as 0','Direct damage could not be verified']){
      expect(html).toContain(v)
    }
  })
  it('a P3 on the exact branch can report only a typed effect; other effects and removes cannot',()=>{
    const r=example();set(r,1,carried(Z,1))
    r.actions=[frame(1,1,Z,1,1,100),frame(3,2,Z,1,2,200,[buff(2,50)],{effectId:Z*10+1}),
      frame(3,3,Z,1,3,210,[{index:8,shieldChange:50,buffChanges:[{buffId:50,remove:true}]}])]
    expect(row(r,Z)).toMatchObject({effect:false,shield:false})
    r.actions[1].effectId=Z*10
    expect(row(r,Z)).toMatchObject({effect:true,shield:false})
  })
  it('can join exact opening frames without a measured timestamp only by two unique wire orders',()=>{
    const r=example();set(r,1,carried(Z,1),carried(Q,1));set(r,3,carried(D,40))
    r.actions=[frame(1,1,Z,1,1,undefined),frame(3,1,Z,1,2,undefined,[buff(2,2)]),
      frame(1,3,D,3,3,undefined),frame(2,3,D,3,4,896,[hit(6,41)]),
      frame(1,4,Q,1,5,undefined),frame(3,5,Q,1,6,undefined,[buff(2,8)])]
    expect(row(r,Z)).toMatchObject({releases:1,effect:true,damage:null})
    expect(row(r,D,3)).toMatchObject({releases:1,damage:41})
    expect(row(r,Q)).toMatchObject({effect:false})
    r.actions.push(frame(11,71,Z,2,4,896))
    expect(row(r,D,3)).toMatchObject({damage:null,damageUncertain:true})
  })
  it('keeps explicit periodic evidence out of the direct amount',()=>{
    const r=example(), id=501525
    r.actions=[frame(1,1,id,1,1,100),frame(4,1,id,1,2,200,[{index:6,dotDamageDetail:[{damage:55}]}])]
    expect(row(r,id)).toMatchObject({releases:1,periodic:true,damage:null,hits:0})
    expect(castPanel(r)).toContain('Periodic damage recorded separately')
  })
  it('counts one independently recognized Carlie spawn, not every release',()=>{
    const r=example();set(r,2,carried(S,1))
    r.actions=[frame(1,1,S,2,1,100),frame(8,71,S,2,2,100,[],{
      summonUnit:[{heroId:450019,index:23,unitType:3,summonId:1}]}),
      frame(1,2,S,2,3,200),frame(1,3,S,2,4,300)]
    expect(row(r,S,2)).toMatchObject({releases:3,summons:1,damage:null})
    expect(castPanel(r)).toContain('1 summon recorded')
    r.actions[1].summonUnit[0].summonId=2
    expect(row(r,S,2)).toMatchObject({releases:3,summons:0})
  })
})
