import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {compare} from '../scripts/audit-v41-typed-resistance.mjs'
const args=(type='energy',oldValue=0,newValue=.4)=>({
 target:{res:{76058:type==='physical'?oldValue:.2,76059:type==='energy'?oldValue:.2,76057:.08},def:2000,gearLevel:120,gearPromote:30,gearTier:1},
 type,oldValue,newValue,ownPower:4e6,foePower:4e6,attribution:'synthetic-isolated-aggregate'
})
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-12,[x,y].join(' != '))
test('physical and energy each replace the fitted delta with the literal delta, without stacking',()=>{
 for(const t of ['physical','energy']){
  const r=compare(args(t))
  assert.equal(r.status,'comparable')
  assert.ok(r.stockDelta<0 && r.stockDelta>r.literalDelta)
  near(Math.exp(r.literalDelta),.6)
  assert.ok(Math.abs(Math.exp(r.literalDelta)-Math.exp(r.stockDelta)*.6)>.01)
 }
})
test('nonzero start stays anchored: .20 to .40 is .60/.80, not .60',()=>{
 const r=compare(args('energy',.2,.4))
 near(Math.exp(r.literalDelta),.75)
 assert.ok(r.stockDelta<0 && r.stockDelta>r.literalDelta)
})
test('zero change preserves exact model output; unknown refuses candidate rather than global routing',()=>{
 const a=compare(args('energy',.2,.2));assert.equal(a.literalScale,a.baselineScale);assert.equal(a.stockScale,a.baselineScale)
 assert.deepEqual(compare(args('unknown')),{status:'abstain',reason:'unresolved-damage-type'})
})
test('editing the other type or generic features is not an implicit attributable endpoint',()=>{
 const a=args('physical'); a.target.res[76059]=.4
 const b=args('physical')
 assert.deepEqual(compare(a),compare(b))
 assert.equal(compare({...b,attribution:'tooltip'}).status,'abstain')
 assert.equal(compare({...b,oldValue:.1}).status,'abstain')
 assert.equal(compare({...b,newValue:1}).status,'abstain')
})
test('clipped arms are flagged, not counted as evidence of parity',()=>{
 const a=args(); a.target.def=1e15
 assert.equal(compare(a).status,'clipped')
})
test('this numeric comparison uses the reviewed existing scale source',()=>{
 const source=readFileSync(new URL('../src/scalemodel.js',import.meta.url))
 assert.equal(createHash('sha256').update(source).digest('hex'),'949709db0502b561161faeff6f8345730d2e56dd67cbb19bb7b22af5b132226c')
 const r=compare(args('energy'))
 near(r.baselineScale,.660567277861535)
 near(r.stockScale,.6409442947506276)
 near(r.literalScale,.396340366716921)
})
