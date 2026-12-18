import test from 'node:test'
import assert from 'node:assert/strict'
import {v41McGregorSelfWindowNotes} from '../src/sim41-mcgregor-self-window-output.js'
import {progressEngineHtml} from '../src/simulator-progress.js'
const receipt={kind:'mcgregor-self-marker-window',basis:'observed-nominal-mcgregor-self-marker-window',heroId:50013,
 skillId:501362,effectId:5013620,markerId:501334,weaponLevel:30,fromMs:24544,toMs:8000,side:0,slot:1}

test('exact side and nominal duration appear in all three languages; no false first-attack or taunt note',()=>{
 for(const [lang,prefix,before,target] of [
  ['zh','A 麦格雷戈 · 乘胜追击','24.544 → 8 秒','自身减伤'],
  ['en','A McGregor · Winning Pursuit','24.544 → 8 seconds','self damage reduction'],
  ['de','A McGregor · Nachsetzen','24,544 → 8 Sekunden','eigenen Schadensreduktion']
 ]){
  assert.deepEqual(v41McGregorSelfWindowNotes([{...receipt,skillId:501345},{...receipt,markerId:501332}],lang),[])
  const [note]=v41McGregorSelfWindowNotes([receipt],lang)
  assert.ok(note.startsWith(prefix)&&note.includes(before)&&note.includes(target))
  const block=progressEngineHtml(lang)
  assert.ok(block.includes('data-progress-mcgregor-self-window')&&block.includes('data-progress-lucius-window'))
 }
})
