import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {validate} from '../scripts/check-counter-cohort-metadata.mjs'
const t=x=>createHash('sha256').update(x).digest('hex')
const row=(x,partition,def='air')=>({
 report:t('id'+x),revision:t('rev'+x),participants:[t('A'+x),t('B'+x)],builds:[t('X'+x),t('Y'+x)],series:[],
 armies:partition==='bridge'?null:[Array(5).fill('tank'),Array(5).fill(def)],mode:partition==='bridge'?null:8,partition,lineage:'verified'
})
const m=()=>{
 const rows=[row('train','train'),row('eval','potential'),row('exp','exposed'),row('ctrl','potential','missile')]
 const names=['active-fit','skill-ratio','counter-state','static-scale','buff-state']
 return {scope:'warlog/counter-cohort-metadata-v1',
 pins:Object.fromEntries(['parser','stock','activeFit','candidateCounter','cohort'].map(n=>[n,t(n)])),
 policy:{train:1,held:2,heldTankAir:1},
 dependencies:Object.fromEntries(names.map(n=>[n,{status:'complete',sha:t(n),members:[rows[0].report]}])),rows}
}
test('clean synthetic denominator tracked by matchup, not an independence certificate',()=>{
 const r=validate(m());assert.equal(r.status,'clears-recorded-lineage-gate')
 assert.deepEqual(r.totals,{train:1,exposed:1,potential:2,eligible:2,tankAir:1})
 assert.deepEqual(r.matchups['air-tank:attacker-damage-cut'],{train:1,exposed:1,potential:1,eligible:1})
})
test('metadata bridge creates transitive link across participant and build namespaces',()=>{
 const v=m(), b=row('bridge','bridge');
 b.participants[0]=v.rows[2].participants[1];b.builds[0]=v.rows[1].builds[1];v.rows.push(b)
 const r=validate(v);assert.equal(r.reason,'insufficient-unlinked-groups');assert.equal(r.totals.tankAir,0)
})
test('distinct IDs with one revision are one component; overlapping with exposed excludes both',()=>{
 const v=m();v.rows[1].revision=v.rows[2].revision
 assert.equal(validate(v).totals.eligible,1)
})
test('missing exact active Fit/static dependencies returns null eligible, not a clean zero',()=>{
 const v=m();v.dependencies['static-scale'].members=[]
 const r=validate(v);assert.equal(r.reason,'unverified-active-fit-or-static-membership')
 assert.equal(r.matchups['air-tank:attacker-damage-cut'].eligible,null)
 assert.equal(r.matchups['air-tank:attacker-damage-cut'].potential,1)
})
test('labels/payload/names, malformed metadata, and unverified bridges refuse',()=>{
 for(const patch of [{outcome:'attack'},{payload:'private'},{name:'private'},{lineage:'unknown'},{report:'0000000000000000000'}]){
  const v=m();Object.assign(v.rows[0],patch);assert.equal(validate(v).reason,'unverified-or-invalid-metadata')
 }
})
