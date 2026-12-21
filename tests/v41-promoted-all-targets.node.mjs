import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {heroSkills} from '../src/dict/heroskills.js'
import {loadoutOf} from '../src/sim4.js'
import {v41BasicStarCandidates} from '../src/sim41-basic-star-rules.js'

const roots = new Map([[50026,[502600,502610,502620,502630]],[50027,[502700,502710,502720,502730]]])
const nativeCounts = new Map([[502605,1],[502615,0],[502625,0],[502705,1],[502715,6]])
const ranks = group => Array.from({length:6}, (_, i) => group + i)
const load = (owner,row) => loadoutOf({id:owner,skills:[{skillId:row.id,skillLv:row.ml,slot:1}]})

test('each source family has a row exactly once; the compact catalog covers exactly six stars per gold owner and family',()=>{
  const md = readFileSync(new URL('../docs/V41-PROMOTED-ALL-SKILL-TARGETS.md',import.meta.url),'utf8')
  const listed = [...md.matchAll(/^\| `(\d+)` /gm)].map(m=>Number(m[1]))
  assert.deepEqual(listed,[...roots.values()].flat())
  for(const [owner,groups] of roots){
    const source=heroSkills[owner].skills
    assert.equal(source.length,24)
    assert.deepEqual([...new Set(source.map(x=>x.g))],groups)
    for(const group of groups){
      const entries=source.filter(x=>x.g===group)
      assert.deepEqual(entries.map(x=>x.id),ranks(group))
      assert.deepEqual(entries.map(x=>x.s??0),[0,1,2,3,4,5])
    }
  }
})

test('all 48 exact carries distinguish native hostile, native support, and no native cast from Alpha-only estimates',()=>{
  for(const [owner] of roots){
    for(const row of heroSkills[owner].skills){
      const loaded=load(owner,row), expected=nativeCounts.get(row.id)
      assert.equal(loaded.length,expected==null?0:1,`${owner}/${row.id}`)
      if(loaded.length) assert.deepEqual([loaded[0].id,loaded[0].enemyCount],[row.id,expected])
      assert.deepEqual(load(owner===50026?40006:40019,row),[],`purple must not donate ${row.id}`)
    }
  }
  const extra=v41BasicStarCandidates().filter(r=>roots.has(r.heroId))
  assert.deepEqual(extra.map(x=>[x.heroId,x.groupId,x.skillId,x.donorSkillId]),
     [...ranks(502700).slice(0,5).map(x=>[50027,502700,x,502705]),
      ...ranks(502600).slice(0,5).map(x=>[50026,502600,x,502605])])
})
