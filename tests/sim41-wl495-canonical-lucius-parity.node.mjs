import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {make,carry,identity,scalar,speed,float} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {builtinModel4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {admitsFixedEwRule} from '../src/sim41-fixed-ew-admission.js'
const golden=JSON.parse(readFileSync(new URL('./fixtures/wl495-canonical-lucius-held-goldens.json',import.meta.url)))
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
test('WL496 held Lucius team gates: nine exact canonical full outputs, mixed/duplicate versus unique top on both sides',()=>{
 assert.equal(golden.base,'e0450f794cf26b782d12ef7c0a1f6c788d5e87ce');assert.equal(golden.tree,'a171e23256ff14e8e53917f92d0e3ab7bc090bcc');assert.equal(golden.overlap.length,9)
 for(const q of golden.overlap){
  const ids=q.side===0?[50006,50009,50022,q.duplicate?50021:50008,50014,50010,50016,50017,50014,50012]:[50006,50009,50022,50008,50014,50010,50016,50017,q.duplicate?50021:50018,50012]
  const rows=[[q.parent,q.plv,1],[q.tactic,q.lv,2]],j=q.side*5+2
  const bytes=make({j,heroId:50021,unitIds:ids,mode:8,rank:q.rank,opening:identity(q.ew,0,0),hpOffset:10000000,fields:scalar(2,150),carries:rows.flatMap(s=>carry(...s)),effect:speed(float(2,1000),50015)})
  const r=read(bytes,{openingWire:true}),p=[0,1].map(side=>toPlayer(r,side)),opts={openedReports:[r,r],trace:true}
  assert.equal(p[q.side].heroes.filter(h=>h.id===50021).length,q.duplicate?2:1)
  assert.equal(admitsFixedEwRule(p[q.side],p[q.side].heroes[2],opts,q.side),q.rank===26&&!q.duplicate,q.name+' source gate remains separate')
  const m={...builtinModel4,buffs:1,shields:1,counter:0,defScale:0,scale:0,spread:0,seed:11,cap:78},input=hash(p)
  const v4=simulate4WithEngine(...p,m,1,{...opts,engineVersion:'v4'}),alpha=simulate4WithEngine(...p,m,1,{...opts,engineVersion:'v4.1'})
  assert.equal(hash(v4),q.v4,q.name+' V4');assert.equal(hash(alpha),q.alpha,q.name+' canonical Alpha');assert.equal(hash(p),input)
  const receipts=alpha.engineExperiment.applied.filter(x=>x.side===q.side&&x.heroId===50021)
  assert.equal(receipts.filter(x=>x.kind==='lucius-low-star-normal').length,Number(q.rank<26))
  // Both Lucius windows are already exact in the corrected dictionary.
  assert.equal(receipts.filter(x=>x.kind==='lucius-team-shield-window').length,0)
  assert.equal(receipts.filter(x=>x.basis==='observed-nominal-lucius-team-marker-window').length,0)
 }
})
