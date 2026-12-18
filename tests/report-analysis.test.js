import { describe, expect, it } from 'vitest'
import { reportOverview } from '../src/report-analysis.js'
import { analysisCopy, analysisPage } from '../src/analysis.js'

const ids=[50006,50009,50024,50011,50017,50018,50013,50021,50007,50016]
const unit=(index,damage,incoming)=>({index,unitType:1,heroId:ids[index-1],hp:100,maxHp:100,skills:[],stat:{damage,injured:incoming}})
const hero=u=>({id:u.heroId,name:'Tactical '+u.index,unitIndex:u.index,gear:[],skills:[],stat:u.stat})
const row=(phase, id, order, time, casterIndex, skillId, effectId, targets)=>({phase,id,order,time,casterIndex,skillId,effectId,targets})
const launch=(id,order,time,casterIndex,skillId,effectId,...slots)=>row(1,id,order,time,casterIndex,skillId,effectId,slots.map(index=>({index})))
const settle=(id,order,time,casterIndex,skillId,effectId,...slots)=>row(2,id,order,time,casterIndex,skillId,effectId,slots.map(index=>({index,damage:100})))
function report(){
  const units=Array.from({length:10},(_,i)=>unit(i+1,i===1?60:10,i*3))
  const sides=[0,1].map(side=>({npc:false,monster:0,armyStartPower:side?110:100,name:side?'Endline':'Frontline',
     soldiers:100,lost:side?100:55,heroes:units.slice(side*5,side*5+5).map(hero)}))
  return {id:'synthetic',version:8,type:8,duration:24,droppedActions:0,fightResult:1,sides,units,actions:[
    launch(1,1,1000,2,500955,5009550,6),settle(1,2,1250,2,500955,5009550,6),
    launch(2,3,2000,6,501855,5018550,2,3),settle(2,4,2490,6,501855,5018550,2,3),
    launch(3,5,2750,7,501375,5013750,2),settle(3,6,3100,7,501375,5013750,2),
    launch(4,7,8000,5,501765,5017650,6,7),settle(4,8,8600,5,501765,5017650,6,7),
    launch(5,9,18000,8,502145,5021450,1),settle(5,10,18300,8,502145,5021450,1),
  ]}
}
function murphyGrants(r){
  const u=r.units[0];u.skills=[{skillId:500655,skillLv:30}]
  const d=launch(21,11,19000,1,500655,5006550,2,3)
  const buffs={buffId:500615,buffDuration:'27000',effectChanges:[{effectId:76051,value:0.1}]}
  const a=row(3,21,12,19000,1,500655,5006550,[{index:2,buffChanges:[buffs]},
    {index:3,buffChanges:[{...buffs,buffDuration:'8000'}]}])
  r.actions.push(d,a)
  return [d,a]
}

describe('report analysis overview',()=>{
  it('uses the five regular heroes as denominator, with separate known support actors and explicit zero',()=>{
    const r=report()
    r.units[4].stat.damage=0
    r.units.push({index:11,unitType:2,heroId:99,stat:{damage:10000}},{index:13,unitType:4,heroId:101,stat:{damage:600}})
    const team=reportOverview(r).teams[0]
    expect(team.heroes.map(x=>x.damage)).toEqual([10,60,10,10,0])
    expect(team.heroes.map(x=>x.share)).toEqual([1/9,2/3,1/9,1/9,0])
    expect(team.heroes.reduce((n,h)=>n+h.share,0)).toBeCloseTo(1)
    expect(team.heroes[0].incoming).toBe(0)
    expect(team.others.map(x=>[x.kind,x.damage,x.incoming])).toEqual([['gorilla',600,null],['drone',10000,null]])
  })
  it('hides the denominator on omitted or untyped settlement fields',()=>{
    const r=report()
    delete r.units[4].stat.damage
    delete r.units[4].stat.injured
    r.sides[0].heroes[4].damage=0 // The convenient parsed fallback is not the stat field.
    const t=reportOverview(r).teams[0]
    expect(t.heroes[4]).toMatchObject({damage:null,incoming:null,share:null})
    expect(t.heroes[1].share).toBeNull()
    r.units[4].unitType=4
    expect(reportOverview(r).teams[0].heroes[4].name).toBeNull()
  })
  it('does not make truncated or unsupported logs into a narrative',()=>{
    const r=report()
    r.droppedActions=2
    expect(reportOverview(r)).toMatchObject({limited:'truncated',points:[],suggestion:null,timeline:[]})
    r.droppedActions=0;r.sides[1].npc=true
    expect(reportOverview(r)).toMatchObject({limited:'unsupported',points:[],suggestion:null})
  })
  it('uses ordered hit evidence, distinct recipients and a bounded repeat test for the viewed side',()=>{
    const r=report(), v=reportOverview(r,0)
    expect(v.points).toHaveLength(2)
    expect(v.points[0]).toMatchObject({kind:'pressure',hero:2,caster:6,start:2490,end:3100,prior:1000,observedUntil:18300,count:2})
    expect(v.points[1]).toMatchObject({kind:'area',caster:5,skillId:501765,targets:[6,7],release:8000,start:8600})
    expect(v.suggestion).toEqual({hero:2,caster:6,skillId:501855})
    expect(reportOverview(r,1).suggestion).toBeNull()
    expect(reportOverview(r,1).points[0]).toMatchObject({
      kind:'area',caster:6,targets:[2,3],after:{kind:'areaMainSilent',hero:2}
    })
  })
  it('withholds a test when strengths are far apart or beginning strength is unknown',()=>{
    const r=report()
    r.sides[1].armyStartPower=200
    expect(reportOverview(r).points[0].kind).toBe('pressure')
    expect(reportOverview(r).suggestion).toBeNull()
    delete r.sides[1].armyStartPower
    expect(reportOverview(r).suggestion).toBeNull()
  })
  it('does not claim no later release when a later or untimed declaration is recorded',()=>{
    const r=report()
    r.actions.push(launch(22,11,19200,2,500955,5009550,6))
    expect(reportOverview(r).points.some(x=>x.kind==='pressure')).toBe(false)
    r.actions.at(-1).time=undefined
    expect(reportOverview(r).points.some(x=>x.kind==='pressure')).toBe(false)
  })
  it('omits pressure too near the observation limit',()=>{
    const r=report()
    r.actions=r.actions.slice(0,6)
    expect(reportOverview(r).points.some(x=>x.kind==='pressure')).toBe(false)
  })
  it('does not treat a periodic entry, wrong key or unresolved same-clock order as extra targets',()=>{
    const r=report()
    r.actions[3].targets=[{index:2,damage:100},{index:2,damage:100}]
    r.actions.push(row(4,2,17,2490,6,501855,5018550,[{index:3,damage:19999}]))
    r.actions[7].order=r.actions[6].order
    expect(reportOverview(r,1).points).toEqual([])
    r.actions[7].order=8
    r.actions[7].effectId=5017651
    expect(reportOverview(r,1).points).toEqual([])
  })
  it('abstains on repeated addresses within one packet, but retains separately ordered hits on a target',()=>{
    const r=report()
    r.actions[3].targets=[{index:2,damage:100},{index:2,damage:500},{index:3,damage:100}]
    let v=reportOverview(r,1)
    expect(v.timeline.find(t=>t.start===0).hits).toEqual([1,2])
    expect(v.points.some(t=>t.caster===6)).toBe(false)
    // An independently ordered same-clock P2 can corroborate that address.
    r.actions.splice(4,0,settle(2,41,2490,6,501855,5018550,2))
    // Preserve the wire order relationship of the remaining actions.
    r.actions.slice(5).forEach(a=>a.order+=50)
    v=reportOverview(r,1)
    expect(v.timeline.find(t=>t.start===0).hits).toEqual([1,3])
    expect(v.points.some(t=>t.caster===6&&t.targets.includes(2))).toBe(true)
  })
  it('never promotes a missing-clock 60-second default into an observed duration',()=>{
    const r=report()
    r.duration=60;r.actions=[]
    expect(reportOverview(r).lastOrderedAt).toBeNull()
    expect(/Last verified action|>\s*60\.0\s+s\s*</u.test(analysisPage(r,0,'en'))).toBe(false)
    const known=report()
    expect(reportOverview(known).lastOrderedAt).toBe(18300)
    expect(analysisPage(known,0,'en')).toContain('Last verified action')
  })
  it('does not give a new occupant a previous unit’s events',()=>{
    const r=report()
    r.actions.push({...row(8,21,11,19000,3,0,0,[]),summonUnit:[{index:7}]})
    expect(reportOverview(r,1).points.some(x=>x.targets?.includes(7))).toBe(false)
  })
  it('shows verified support recipients only for exact ordered, carried marks and absolute expiry',()=>{
    const r=report()
    const [launch,grant]=murphyGrants(r)
    expect(reportOverview(r).teams[0].heroes[0].support).toEqual([{kind:'mitigation',count:1,targets:[2]}])
    grant.order=launch.order
    expect(reportOverview(r).teams[0].heroes[0].support).toEqual([])
    grant.order=12;grant.effectId=5006150
    expect(reportOverview(r).teams[0].heroes[0].support).toEqual([])
  })
  it('keeps the first view short, with accessible details, escaped names and all three languages',()=>{
    const r=report()
    r.sides[0].name='Stack <b>Beta</b>'
    delete r.units[4].stat.injured
    for(const l of ['en','zh','de']){
      const c=analysisCopy(l), html=analysisPage(r,0,l)
      const n=(regex)=>(html.match(regex)??[]).length
      expect(html).toContain(c.moments)
      expect(html).toContain(c.team)
      expect(html).toContain('aria-label="'+c.missing+'"')
      expect(n(/data-analysis-team /g)).toBe(2)
      expect(n(/<tr data-analysis-hero>/g)).toBe(10)
      // The scripted hits are notable events, not supported turning points.
      expect(n(/data-analysis-turning-point /g)).toBe(0)
      expect(n(/data-analysis-key-event /g)).toBe(2)
      expect(html).toContain(c.otherEvents)
      expect(n(/<p data-analysis-suggestion>/g)).toBe(1)
      expect(html.indexOf('data-analysis-overview')).toBeLessThan(html.indexOf('data-analysis-raw'))
      expect(html.indexOf('data-analysis-raw')).toBeLessThan(html.indexOf('data-analysis-timeline'))
      expect(html).toContain('Stack &#60;b&#62;Beta&#60;/b&#62;')
      expect(html).not.toContain('Stack <b>Beta</b>')
    }
  })
})
