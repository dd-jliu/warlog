import test from 'node:test'
import assert from 'node:assert/strict'
import { read } from '../src/read.js'
import { toPlayer } from '../src/players.js'
import { openedScarlettFlameBarrierEvidence as proof } from '../src/sim41-scarlett-opening-evidence.js'

import { make, carry, speed, float, identity, scalar, cd } from '../scripts/fixtures/gold17-support-opening.mjs'
// The 2026-12-29 fixed-formula ruling de-gated the Scarlett self branch: the
// engine now uses the table-only projection (no opened report, no speed proof).
const { projectV41ScarlettSelfTable, isV41ScarlettSelfTableReceipt } = await import('../src/sim41-scarlett-self-table.js')
const { isWilliamsBaseIronWillFrontLowStarReceipt } = await import('../src/sim41-williams-base-iron-will-front-low-star.js')
const { v41ScarlettSelfTableNotes } = await import('../src/sim41-basic-star-output.js')
const decode = b => read(b, { openingWire: true })
test('binds original base Flame Barrier ranks and legal skill levels on both sides', () => {
  for (const [star, level] of [1, 1, 5, 10, 20].entries()) {
    for (const j of [0, 9]) {
      const side = Math.floor(j / 5), slot = j % 5 + 1
      const rank = star * 5 + 1, skillId = 502610 + star
      const r = decode(make({ j, rank, carries: carry(skillId, level) }))
      assert.deepEqual(proof(r, toPlayer(r, side), slot), {
        reportId: r.id, side, slot, heroId: 50026, weaponLevel: 0,
        rank, skillId, skillLevel: level, cooldownSpeed: Math.fround(.1),
      })
      const illegal = decode(make({ j, rank, carries: carry(skillId, level + 1) }))
      assert.equal(proof(illegal, toPlayer(illegal, side), slot), null)
    }
  }
})
test('rejects original mode, scope, incorrect ranks and absent or ambiguous wire fields', () => {
  for (const state of [{ mode: 24 }, { rank: 26 }, { rank: 20 }, { effect: [] },
    { effect: speed(float(2, .1), 75650) }, { effect: [...cd, ...cd] },
    { effect: speed(scalar(2, 0), 75750) }, { opening: identity(1, 0, 0) },
    { opening: [...scalar(20, 0), ...scalar(25, 0)] }, { opening: identity(0, 1, 0) },
    { opening: identity(0, 0, 1) }, { carries: carry(502614, 20, 1) },
    { carries: [...carry(502614, 20), ...carry(502615, 20)] }, { fields: [...scalar(2,150),...scalar(10, 21)] }]) {
    const r = decode(make(state))
    assert.equal(proof(r, toPlayer(r, 0), 1), null, JSON.stringify(state))
  }
  const ordinary = read(make()), original = decode(make())
  assert.equal(proof(ordinary, toPlayer(ordinary, 0), 1), null)
  const copied = structuredClone(original)
  assert.equal(proof(copied, toPlayer(copied, 0), 1), null)
  const changedMode = decode(make({ mode: 24 }))
  changedMode.type = 8
  assert.equal(proof(changedMode, toPlayer(changedMode, 0), 1), null)
})
test('does not trust coherent edits to the decoded actor and its derived lineup', () => {
  for (const j of [0, 9]) {
    const side = Math.floor(j / 5), slot = j % 5 + 1
    for (const mutate of [
      (hero, unit) => { hero.hp = unit.hp = 77 },
      (hero, unit) => { hero.effects[0].value = unit.effects[0].value = 0 },
      (hero) => { hero.gear.push({ equipId: 1, equipLv: 1, promote: 0 }) },
      (hero, unit) => { hero.skills[0].skillLv = unit.skills[0].skillLv = 19 },
    ]) {
      const r = decode(make({ j }))
      const hero = r.sides[side].heroes[slot - 1], unit = r.units.find(u => u.index === j + 1)
      mutate(hero, unit)
      assert.equal(proof(r, toPlayer(r, side), slot), null)
    }
  }
})

test('Alpha schedules the table-only self reduction without any opened report', async () => {
  const { builtinModel4, lineUp4 } = await import('../src/sim4.js')
  const { simulate4WithEngine, simulate4AsyncWithEngine } = await import('../src/sim41.js')
  const model = { ...builtinModel4, buffs: 1, spread: 0, cap: 19, seed: 777 }
  for (const j of [0, 9]) {
    const r = decode(make({ j })), pair = r.sides.map((_, side) => toPlayer(r, side))
    const side = Math.floor(j/5), slot = j%5+1, roster = pair[side], raw = roster.heroes[slot-1]
    const stock = lineUp4(roster)[slot-1]
    const direct = projectV41ScarlettSelfTable(raw, stock, slot-1)
    assert.equal(direct.reason, null)
    assert.deepEqual(direct.unit.res, stock.res)
    const skill = direct.unit.skills.at(-1), [buff] = skill.buffs
    assert.deepEqual([skill.id, skill.at, skill.every, skill.shield, skill.enemyCount], [502614, 9090, 9090, null, 0])
    assert.deepEqual([...buff.effects], [[76050, .19]])
    assert.deepEqual([buff.selfWeight, buff.every, buff.slots.size, buff.onEnemy], [1, 9000, 0, false])
    // A second call on the same unit abstains (idempotency).
    assert.equal(projectV41ScarlettSelfTable(raw, direct.unit, slot-1).receipt, null)
    const opts = { trace: true, engineVersion: 'v4.1', openedReports: [r, r] }
    const alpha = simulate4WithEngine(...pair, model, 2, opts)
    const rows = alpha.engineExperiment.applied.filter(isV41ScarlettSelfTableReceipt)
    assert.equal(rows.length, 1)
    assert.deepEqual([rows[0].side, rows[0].slot, rows[0].skillId, rows[0].skillLv, rows[0].buffAmount,
      rows[0].durationMs, rows[0].firstMs, rows[0].repeatMs, rows[0].openingCooldownBps,
      rows[0].evidence, rows[0].reportVerified, rows[0].sourceVersion],
      [side, slot, 502614, 20, .19, 9000, 9090, 9090, 1000, 'skill-table-estimate', false, '1.0.328'])
    assert.deepEqual(await simulate4AsyncWithEngine(...pair, model, 2, opts, {pause:async()=>{}}), alpha)
    for (const locale of ['zh','en','de']) assert.equal(v41ScarlettSelfTableNotes(alpha.engineExperiment.applied,locale).length, 1)
    assert.deepEqual(simulate4WithEngine(...pair, model, 2, {...opts, engineVersion:'v4'}),
      simulate4WithEngine(...pair, model, 2, {...opts, engineVersion:'v4', openedReports:undefined}))
    // No opened report is read: every report variant gives the identical result.
    for (const noProof of [undefined, [], [null, null], [structuredClone(r), structuredClone(r)]]) {
      const result = simulate4WithEngine(...pair, model, 2, {...opts, openedReports:noProof})
      assert.deepEqual(result, alpha)
    }
    const noBuff = simulate4WithEngine(...pair, {...model,buffs:0}, 2, opts)
    assert.equal(noBuff.engineExperiment.applied.some(isV41ScarlettSelfTableReceipt), false)
  }
  // The declared 10000 ms clock is used when the actor carries no explicit
  // +10% tactic-speed writer; a zero writer keeps 10000 ms as well.
  for (const [effect, clock] of [[speed(float(2, 0), 75750), 10000], [[], 10000]]) {
    const r = decode(make({ j: 0, effect })), pair = r.sides.map((_, side) => toPlayer(r, side))
    const result = simulate4WithEngine(...pair, model, 2, { trace: true, engineVersion: 'v4.1' })
    const [row] = result.engineExperiment.applied.filter(isV41ScarlettSelfTableReceipt)
    assert.ok(row); assert.deepEqual([row.firstMs, row.repeatMs, row.openingCooldownBps], [clock, clock, 0])
  }
  // An explicit writer that is not exactly +10% abstains.
  for (const effect of [speed(float(2, .10002), 75750), speed(float(2, .2), 75750),
    [...speed(float(2, .1), 75750), ...speed(float(2, 0), 75750)]]) {
    const r = decode(make({ j: 0, effect })), pair = r.sides.map((_, side) => toPlayer(r, side))
    const result = simulate4WithEngine(...pair, model, 2, { trace: true, engineVersion: 'v4.1' })
    assert.equal(result.engineExperiment.applied.some(isV41ScarlettSelfTableReceipt), false)
  }
})

const owner=50026
const close=(actual,value)=>assert.ok(Math.abs(actual-value)<1e-8,actual+' != '+value)
const strikeCarry=(skillId,skillLv,slot=1)=>({skillId,skillLv,slot})
const hero=(id,skills=[])=>({id,skills,hp:1e8,soldiers:100,gear:[],effects:[{effectId:50015,value:10000}]})
const packets=[[9089,1000],[9091,1000],[18089,1000],[18090,1000],[18179,1000],[18181,1000]]
test('only the living caster takes less physical and energy damage, with exact expiry and no shield debit',async()=>{
  const { builtinModel4, lineUp4 } = await import('../src/sim4.js')
  const { simulate4: nativeAlpha } = await import('../src/sim41-core.js')
  const { TAKEN_STATE_EXPONENT } = await import('../src/buffmodel.js')
  const flags={...builtinModel4,buffs:1,shields:1,cap:19,spread:0,scale:0,counter:0,defScale:0,seed:1397}
  const opts={trace:true}

  for (const [id,attackId,type] of [[50006,500645,0],[50016,501645,1]]) {
    assert.ok(type===0||type===1)
    for (const flip of [false,true]) {
      const r=decode(make({j:Number(flip)*5+1})), home=toPlayer(r,Number(flip)), raw=home.heroes[1]
      const foil={heroes:[hero(id,[strikeCarry(attackId,30)])]}, side=Number(flip)
      const pair=flip?[foil,home]:[home,foil], stock=pair.map(lineUp4), focus=stock[side][1]
      const hitter=stock[1-side][0], basic=hitter.skills[0]
      hitter.skills=packets.map(([at,gross])=>({...basic,at,every:Infinity,ratio:gross/hitter.attack,
        enemyCount:2,slots:{1:1,2:1},gorilla:0,rule:null,state:{dealt:1,taken:1,staticDealt:1,countered:0}}))
      const newSkill=projectV41ScarlettSelfTable(raw,focus,1).unit
      const next=stock.map((units,j)=>j===side?units.map((u,i)=>i===1?newSkill:u):units)
      const run=lineups=>nativeAlpha(...pair,flags,1,{...opts,demoLineups:lineups})
      const old=run(stock), changed=run(next), factor=Math.pow(1-.19,TAKEN_STATE_EXPONENT)
      const packetRows=x=>x.trace.filter(e=>e.side!==side)
      for (const [i,event] of packetRows(changed).entries()) {
        const neutral=packetRows(old)[i]
        assert.equal(neutral.t,event.t)
        const amounts=Object.fromEntries(neutral.hits.map(h=>[h.slot,h.damage]))
        assert.deepEqual(event.hits.map(h=>h.slot).sort(),[1,2])
        for (const hit of event.hits) {
          const loaded=[9091,18089,18181].includes(event.t)
          close(hit.damage, amounts[hit.slot]*(hit.slot===2&&loaded?factor:1))
          assert.equal(hit.absorbed,0)
        }
      }
      // A defeated caster is never resurrected or granted a queued mitigation.
      next[side][1]={...newSkill,hp:0}
      assert.ok(!run(next).trace.some(e=>e.heroId===owner))
    }
  }
})


test('modeled opposing cooldown speed no longer refuses the table-only Scarlett projection', async () => {
  const { builtinModel4, lineUp4 } = await import('../src/sim4.js')
  const { simulate4WithEngine } = await import('../src/sim41.js')
  const { skillOf } = await import('../src/skillmodel.js')
  const r = decode(make()), roster = toPlayer(r, 0)
  const foil = { heroes: [hero(50016, [strikeCarry(501645,30)])] }
  const opts = { engineVersion:'v4.1', openedReports:[r,null] }
  const model = {...builtinModel4,buffs:1,cap:19,seed:777}
  const run = () => simulate4WithEngine(roster,foil,model,1,opts).engineExperiment.applied.some(isV41ScarlettSelfTableReceipt)
  assert.equal(run(),true)
  const live = skillOf(501645), saved = live.buffs
  live.buffs = {...saved,999001:{durationMs:1000,n:1,on:{self:1},perCast:1,allySlots:{},effects:{75750:{value:.2}}}}
  try {
    assert.ok(lineUp4(foil)[0].skills[0].buffs.some(buff=>buff.effects.has(75750)))
    // The table-only projection reads no modeled cooldown-speed writer.
    assert.equal(run(),true)
  } finally { live.buffs=saved }
  assert.equal(run(),true)
})
test('the browser can reuse already-open original bytes for Scarlett without Williams',async()=>{
  const { v41BrowserOpenedReport } = await import('../src/sim41-browser-opening.js')
  const { restoreSimulationInputs } = await import('../src/players.js')
  const { builtinModel4 } = await import('../src/sim4.js')
  const { simulate4WithEngine } = await import('../src/sim41.js')
  const model = {...builtinModel4,buffs:1,cap:19,seed:777}
  for(const side of [0,1]) {
    const j=side*5
    function probe(configuration, byteOption='original', change=()=>{}) {
      const bytes=make({j,...configuration}), r=read(bytes)
      const sides=r.sides.map((_,k)=>restoreSimulationInputs(toPlayer(r,k),r))
      change(sides[side])
      const supplied=byteOption==='original'?bytes:byteOption==='invalid'?new Uint8Array([1]):undefined
      const typed=v41BrowserOpenedReport(sides[side],r,supplied)
      const openedReports=side===0?[typed,null]:[null,typed]
      const estimates=simulate4WithEngine(...sides,model,1,{engineVersion:'v4.1',openedReports}).engineExperiment.applied
      return {estimated:estimates.some(isV41ScarlettSelfTableReceipt),
        williams:estimates.some(isWilliamsBaseIronWillFrontLowStarReceipt),reparsed:typed!==r}
    }
    // The table-only projections read no opened report and no browser bytes:
    // the selected roster alone decides. Only the Williams two-star carry
    // (rank 12) adds a second projection.
    assert.deepEqual(probe({williamsRank:12}),{estimated:true,williams:true,reparsed:true})
    for(const option of ['original','missing','invalid'])
      assert.deepEqual(probe({williamsRank:12},option),{estimated:true,williams:true,reparsed:option==='original'})
    for(const rank of [null,10,16])
      assert.deepEqual(probe({williamsRank:rank}),{estimated:true,williams:false,reparsed:true})
    for(const mode of [8,24]) for(const option of ['missing','invalid'])
      assert.deepEqual(probe({mode},option),{estimated:true,williams:false,reparsed:false})
    assert.deepEqual(probe({mode:24}),{estimated:true,williams:false,reparsed:false})
    // Scarlett has no exclusive-weapon override for this family: weapon 0 only.
    assert.deepEqual(probe({opening:identity(1,0,0)}),{estimated:false,williams:false,reparsed:false})
    assert.deepEqual(probe({effect:[]}),{estimated:true,williams:false,reparsed:false})
    assert.deepEqual(probe({fields:[...scalar(2,150),...scalar(10,21)]}),{estimated:true,williams:false,reparsed:false})
    // An edited selected roster is no longer the report's own projection, so the
    // browser helper does not reparse it; the table-only projection still reads
    // only the selected roster.
    assert.deepEqual(probe({},'original',p=>{p.heroes[0].hp++}),{estimated:true,williams:false,reparsed:false})
    assert.deepEqual(probe({},'original',p=>{[p.heroes[0],p.heroes[2]]=[p.heroes[2],p.heroes[0]]}),
      {estimated:true,williams:false,reparsed:false})
    assert.equal(probe({williamsRank:12,mode:24}).estimated,true)
    assert.equal(probe({williamsRank:12},'original',p=>{p.heroes[0].hp++}).estimated,true)
    assert.equal(probe({williamsRank:12},'original',p=>{[p.heroes[0],p.heroes[2]]=[p.heroes[2],p.heroes[0]]}).estimated,true)
  }
})

test('browser reparse binds Scarlett to all regular slots and handles unreadable metadata', async () => {
  const { v41BrowserOpenedReport } = await import('../src/sim41-browser-opening.js')
  for (const side of [0, 1]) for (let slot = 1; slot <= 5; slot++) {
    const bytes = make({ j: side * 5 + slot - 1 }), report = read(bytes)
    const player = toPlayer(report, side)
    const typed = v41BrowserOpenedReport(player, report, bytes)
    assert.notEqual(typed, report, `side ${side}, slot ${slot}`)
    assert.equal(proof(typed, player, slot)?.slot, slot)
    const edited = structuredClone(player)
    edited.heroes[slot - 1].hp++
    assert.equal(v41BrowserOpenedReport(edited, report, bytes), report)
    for (const field of ['type', 'version']) {
      const malformed = Object.defineProperty({ ...report }, field, {
        get() { throw new Error('unreadable report metadata') },
      })
      assert.equal(v41BrowserOpenedReport(player, malformed, bytes), malformed)
    }
  }
  const bytes = make({ williamsRank: 12 }), report = read(bytes)
  const player = toPlayer(report, 0)
  const unreadableType = Object.defineProperty({ ...report }, 'type', {
    get() { throw new Error('not needed by the Williams path') },
  })
  assert.notEqual(v41BrowserOpenedReport(player, unreadableType, bytes), unreadableType)
})
