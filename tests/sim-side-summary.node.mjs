import test from 'node:test'
import assert from 'node:assert/strict'
import { simulationSideSummary as summary, simulationSideSummaryHtml as markup } from '../src/sim-side-summary.js'
const hero=(id,name)=>({id,name})
const five=[hero(50022,'Adam'),hero(50015,'Swift'),hero(50012,'M'),hero(50017,'Lucius'),hero(50016,'Tesla')]
test('active order, Gorilla, power precision and explicit vehicle counts',()=>{
 const p={heroes:five,power:58150000,gorilla:{}}
 const a=summary(p)
 assert.equal(a.initials,'GASMLT')
 assert.equal(a.power,'58.15M')
 assert.equal(a.counts.reduce((sum,o)=>sum+o.count,0),5)
 assert.equal(summary({...p,gorilla:null,ape:6}).initials,'ASMLT')
 assert.equal(summary({...p,gorilla:undefined,ape:6}).initials,'GASMLT')
 const run=summary(p),changed=summary(p,[five[1],five[0],...five.slice(2)])
 assert.equal(changed.initials,'GSAMLT')
 assert.equal(changed.army,run.army);assert.equal(changed.power,run.power)
})
test('unselected has no secondary line; full single type is numeric; unknown remains distinct',()=>{
 assert.equal(summary(null),null)
 assert.equal(markup(null),'')
 assert.equal(summary({heroes:[50008,50006,50009,50007,50010].map(id=>hero(id,'T')),power:0}).army,'5T')
 assert.equal(summary({heroes:[hero(1234,'?')]}).army,'1?')
 assert.equal(summary({heroes:[],power:' 58150000 '}).power,'58.15M')
 for(const power of [null,undefined,'',' ',false,'Infinity','0x1','-1',Number.NaN])assert.equal(summary({heroes:[],power}).power,'—')
})
test('stable compact visible code and localized accessible descriptions',()=>{
 const meta=summary({heroes:[hero(50022,'A'),hero(50015,'S'),hero(50016,'M'),hero(50022,'L'),hero(50017,'T')],
  power:58150000,gorilla:{}})
 const html=markup(meta)
 assert.match(html,/aria-hidden=true><span>GASMLT<\/span> \/ <span>4M\+1A<\/span> \/ <span>58\.15M/)
 assert.match(html,/lang=zh>阵容: G A S M L T.*4 导弹, 1 飞机.*战报战力/)
 assert.match(html,/lang=en>Lineup: G A S M L T.*4 Missile, 1 Aircraft.*Recorded power: 58\.15 million/)
 assert.match(html,/lang=de>Aufstellung: G A S M L T.*4 Raketenfahrzeuge, 1 Flugzeuge.*58,15 Millionen/)
 assert.doesNotMatch(markup(summary({heroes:[hero(1234,'<')]})),/<span><<\/span>/)
})
