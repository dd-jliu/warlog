import { expect, it } from 'vitest'
import { marshallRapidStartRecipient as choose } from '../src/v41-marshall-rapid-start.js'
const f=()=>({mode:8, openingRankVerified:true, at:264, heroId:50008, casterRegular:true,
  skillId:500825, markerId:500825, markerEffects:new Map([[76050,.1]]), onEnemy:false, count:1, incumbentIndex:0,
  originals:[1,2,3,4,5].map(slot=>({slot, index:slot-1, regular:true, attack:slot*20, hp:100,rankUnchanged:true}))})
it('moves exactly one already scheduled Rapid Start marker to the unique known opening maximum',()=>{
  const x=f(), before=structuredClone(x)
  expect(choose(x)).toBe(0)
  expect(choose(x,true)).toBe(4)
  expect(x).toEqual(before)
  x.originals[2].attack=120
  expect(choose(x,true)).toBe(2)
})
it('retains the incumbent if the original ranking, exact branch or scope is not proved',()=>{
  for(const patch of [{mode:24},{at:265},{heroId:50006},{skillId:500862},{markerId:500831},{markerEffects:new Map([[76051,.1]])},
    {onEnemy:true},{count:2},{openingRankVerified:false},{casterRegular:false}])
    expect(choose({...f(),...patch},true)).toBe(0)
  for(const patch of [{attack:80},{rankUnchanged:false},{hp:0},{slot:4},{regular:false}]){
    const x=f();Object.assign(x.originals[4],patch)
    expect(choose(x,true)).toBe(0)
  }
})
