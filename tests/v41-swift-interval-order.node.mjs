import assert from 'node:assert/strict'
import test from 'node:test'
import {builtinModel4,lineUp4} from '../src/sim4.js'
import {simulate4} from '../src/sim41-core.js'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {compareSwiftShieldOrder} from '../scripts/audit-v41-swift-interval-order.mjs'

const SWIFT=50015, LUC=50021, TACTIC=501555, LUC_SHIELD=502155, RELEASE=9090
const sideTown=[50006,50009,LUC,50007,50008]
const sideSwift=[50013,50016,50014,SWIFT,50017]
const SWIFT_SLOT=4, LUC_SLOT=3, FLY_LO=10031, FLY_HI=10209, GRANT=9461, FOLLOW=10340, CAP=10450
const seedDefault=1397

const sourceUrl=new URL('../src/sim41-core.js',import.meta.url)
const nativeCore=await readFile(sourceUrl)
function checkedNativeCore(source) {
  // 76eaf1d added an optional Lucius Aircraft marker filter and counter. The
  // Marshall 500832 has an optional window; the Marshall 500815 team marker has an
  // optional first-grant window; Scarlett 502600 has a separate
  // non-self shield token. The fixture supplies none of these scopes and
  // strips Lucius's buff writes, including the optional EW0 Aircraft sublane; the native
  // clock, shield grant/debit, direct payout and RNG boundaries are unchanged.
  // WL-337 adds read-only observation after a booked hit/grant. This fixture
  // does not request the observer; its ordering and transform are unchanged.
  // WL-343 adds an opt-in drone receipt only. This fixture does not request it.
  // Removing the four display-hook lines reproduces the previous core byte for byte.
  // WL-344: optional Scarlett self-grant scope only. The Swift probe does not supply it.
  // WL-264 adds an optional ordinary Marshall grant scope, not supplied by this fixture.
  // WL-350 adds only an opt-in Williams 500715 defense-write window and its counter.
  // This fixture supplies no Williams scope, and its Swift/Lucius transforms are unchanged.
  // WL-351 rejects a proven other non-Missile Adam base marker only after the
  // existing draw; no Adam scope is present in this Swift/Lucius fixture.
  // WL-353 and WL-354 correct only a proven Adam twin-Lv30 numerical write and its lifetime;
  // no such scope or changed ordering branch is present in this Swift/Lucius probe.
  // WL-360 changes only a proved post-draw Scarlett allied grant. No Scarlett scope here.
  // WL-375 changes the timer only for explicitly linked, source-proven Swift
  // children. This fixture has neither an opening receipt nor either child.
  // Its native release clock, payout, shield debit, draws and transform anchors
  // are unchanged from 9e185d208a0d8737a9ca65b4064acfb56cfad113e07e2f3c03018b36512d9ae5.
  // WL-384 changes only the source-linked five-star self-state writer; the
  // fixture has no such writer. Retain the complete cross-revision payout/RNG comparison.
  // WL-386 adds four opt-in observer lines (one import, two-line construction, one call).
  // Removing just those lines reproduces the previous core byte-for-byte; the fixture
  // never requests this observer. Compare its clock, payments, shield ledger and RNG unchanged.
  // WL-380 adds the proven Carlie parent-link gate. This Swift/Lucius fixture has no
  // Carlie at all. Preserve WL-386 and all numeric shield, RNG, payout, hit and HP assertions.
  // WL-391 changes only DVA opening cast accounting and trace metadata. Stripping the
  // DVA-only additions reproduced the accepted 73c6d28ed9a32a07b0f51dd31c8822d81beb5b8043f3a1cb1ca19979dc6c8761 core byte for byte.
  // No DVA proof exists in this Swift/Lucius fixture; all numeric/order assertions remain.
  // WL-387 requires a proven exact 76050-zero Swift recipient; this fixture has no such proof.
  // WL-430 adds only the linked self-ATK stack divisor plus comments in the existing
  // five-star stack branch; this fixture carries no linked Swift self-state writer and no
  // low-star parent, so its clock, payments, shield ledger and RNG are unchanged.
  // WL-382 adds a source-bound Murphy declaration counter only; this fixture
  // carries no eligible Murphy parent. Retain all original WL-430 Swift
  // numeric/order/RNG assertions, now checking the merged native-core hash.
  // WL-328 isolates the existing Alpha aid stock compilation from archived V4.
  // Invert its one import and fallback call to recover the pinned WL-382 core
  // byte-for-byte; 448 full Swift probe results and 384 final RNG states match.
  // The actual transform, HP-debit mutation rejection and numeric checks remain.
  // WL-383 adds a source-bound sole-holder Lucius aid seam only. This
  // fixture has no qualified link; retain the exact original assertions.
  // V4.1-only runtime volley for Kimberly's carried 500955: a single guarded
  // target-draw branch runs only when a compiled skill carries an integer
  // volley > 1. This Swift/Lucius fixture has no Kimberly and no skill with a
  // volley field, so its clock, payments, shield ledger, draws and RNG are
  // unchanged; independent exact reverse of the volley patch restores c939
  // core b043f6b962f37c7e69cf86a4af409595153749af4ee44e3c335dde5b783b0ba4.
  // Reversing the approved local release patch restores 202ccd1 core
  // 5ad513bde358fc17bf78dee69eba4524a0a06e5a3d28dc44eca0ad3739225fc6.
  // Canonical reconciliation: WL-392 DVA Storm and WL-398 Lucius break
  // seams are activated only by their own authenticated scope, absent here.
  // The DVA/Lucius local core hunk payloads invert to the exact e0450f79
  // core, with the canonical guarded low-star stack divisor preserved.
  // WL401 adds an owned no-EW Murphy barrier only; this fixture has no admitted
  // base marker. The seven exact new core hunks invert to published 7041ac7 core
  // 677e4a1fea5668e9ab0d535f5950e5caebeda097784cf85c4398f06f37beb6b0.
  // WL411 adds an independent Steel Barrage II self timing estimate only
  // for exact source-qualified DVA EW10–19; this fixture has no such scope.
  // The six exact added core lines invert to the prior source SHA f5dd7e719c31e808a6fde64afa84628a36f4e4500cd77e79b9c024555a66de21.
  // WL511 adds only owned retained 502225 numerical writes and counted receipt
  // metadata. Exact reverse of those five edits restores the DVA core SHA
  // c9a43c5bdb1b76b896c59a6bb8b1ff22ab90a48bd9dacd8675a882b12be24546. This targeted Swift fixture has no Adam EW mitigation scope.
  // WL-MCGREGOR-LOWSTAR adds the 75200 reader: the caster's own live effects are read
  // once per caster turn and the hit uses effectiveAttack = me.attack * (1 - value)
  // when the caster carries the marker. The hardening pass clamps that multiplier at
  // zero, Math.max(0, 1 - value), so a value of 1 or more deals zero damage instead of
  // a negative number. This Swift/Lucius fixture has no McGregor skill and no 75200
  // writer, so neither the reader nor the clamp can reach it: its clock, payments,
  // shield ledger, draws and transform anchors are unchanged; the pin moves to the
  // core with the reader and the clamp.
  // WL-ADAM-WIRING-COUNTER-20261230 adds the Adam base Counter Defense counter-attack:
  // a dedicated random stream, per-run marker and attacker state, a marker grant after the
  // shield block, a recorder call in the hit loop, a settle hook beside the other settle
  // hooks and an engineRules receipt. The mechanism is armed only when a compiled skill
  // carries this family's counterMarkers field. This Swift/Lucius fixture compiles no
  // 502210-502214 row and no such field, so none of the added code runs: its clock,
  // payments, shield ledger, draws and transform anchors are unchanged, and the pin moves
  // to the core with the mechanism.
  // WL-DISPEL-IMPL-1-20261230 adds the opt-in buff-removal (dispel) path: three imports, the
  // option flags and tally before the run loop, one declared-additive branch in the live-effects
  // reader, the enemy-target capture, the declared stacking grant branch inside the stock buff
  // chain, the removal block after the shield grant, one removal trace event under
  // `dispelInstances` and the `removalObservation` receipt. As increment one shipped it, every
  // one of those was behind `opts.dispelObservation === true` / `opts.dispelInstances === true`
  // plus a declared clause (the default changed later, see below)
  // (src/sim41-removal-declarations.js), and this fixture sets neither option and compiles no
  // DVA 501755 row, so none of the added code runs: its clock, payments, shield ledger, draws
  // and transform anchors are unchanged, and the pin moves from
  // 8f7b792e5dbd64b0757ad271d598d4500f8c654e2f7b5e6d720fc24a85104e5d to the core with the
  // removal path. The two insertions that sit inside multi-line source-text anchors (the
  // enemy-target capture and the uncompiled declared id) are placed so that every anchor the
  // detached observers in tests/ and scripts/ rely on is intact. The pin only proves the source;
  // the behaviour is proved by
  // tests/sim41-removal-observation.node.mjs and tests/sim41-dva-removal-instances.node.mjs.
  // WL-DISPEL-2A-EVENT-GATE adds one condition, `removed`, to the existing
  // `if (removalInstances && events)` line of the removal block, so the diagnostic event is
  // emitted only by a cast that removed something. This fixture sets neither removal option and
  // compiles no declared clause, so the block never runs: its clock, payments, shield ledger,
  // draws and transform anchors are unchanged, and the pin moves from
  // 77dcd4f99791748ce934bf84b6a3826ff6ded5b27b2ad8910680954f3091df6b to the core with the
  // condition. The pin only proves the source; the behaviour is proved by
  // tests/sim41-removal-event-gate.node.mjs.
  // WL-DISPEL-2A-DEFAULT-ON (owner ruling 2026-12-31) makes `dispelInstances` default on: the read
  // becomes `opts.dispelInstances !== false`, so only an explicit false turns the removal path
  // off, and the comment above it says so. This fixture passes no removal option and compiles no
  // declared clause, so no clause runs: its clock, payments, shield ledger, draws and transform
  // anchors are unchanged, and the pin moves from
  // 85b741aa66d31d5fb67cafb1c6e4112e270c1b1b3c408e3eb7bd3522dbb32670 to the core with the
  // default. The pin only proves the source; the behaviour is proved by
  // tests/sim41-removal-event-gate.node.mjs and tests/sim41-removal-declarations.node.mjs.
  // WL-GORILLA-STEP1 threads `opts` into the support units this core builds: line 129 becomes
  // [supportOf(a, opts), supportOf(b, opts)]. supportOf compiles Gorilla rows only behind
  // opts.gorillaCast === true AND a registered ratio, and this fixture carries no Gorilla at all,
  // so the call returns exactly what it returned before: its clock, payments, shield ledger, draws
  // and transform anchors are unchanged, and the pin moves from
  // d41eba04c7ec614ac7d2189e6a1d75482795a588d669e799dea3f54368824d82 (the core as WL-DISPEL-2A
  // pushed it) to the core with the argument. The pin only proves the source; the behaviour is
  // proved by tests/sim41-gorilla-riot-cast-step1.node.mjs, which pins the whole result of both
  // engines by hash against the engine as it is at 7761696 with the seam absent, so a core that
  // matches a hash but changed what it pays would fail there rather than pass on the hash.
  // WL-GORILLA-STEP3 adds the Gorilla's counter as a second strict opt-in on top of that seam:
  // one import, the gate and the per-responder rows before the run loop, a per-run own-cast count
  // and pending list, a recorder call in the hit loop, a recorder and a settle beside the Adam
  // ones, an own-cast count and a settle hook beside the Adam settle hook, and an engineRules
  // receipt. It is armed only when opts.gorillaCounter === true AND opts.gorillaCast === true AND a
  // registered ratio map, and only for a Gorilla whose compiled Riot Shot rows give it a
  // normal-attack row. This Swift/Lucius fixture passes no such option and carries no Gorilla at
  // all, so none of the added code runs: its clock, payments, shield ledger, draws and transform
  // anchors are unchanged, and the pin moves from
  // 772a5c874de168939b5dda557f836348fa796ede34f4d4f5dc0a7f1e61ce6d40 (the core as WL-GORILLA-STEP2
  // left it) to the core with the mechanism. Every insertion sits outside the source-text anchors
  // the detached observers in tests/ and scripts/ rely on, and the Adam counter's own lines are
  // untouched. The pin only proves the source; the behaviour is proved by
  // tests/sim41-gorilla-riot-cast-step3.node.mjs, which replays the counter off the trace and pins
  // the whole result of the counter arm by hash, and by the Step 1 and Step 2 files, which still
  // pin every arm that existed before it and are unchanged.
  // WL-CHIP-STEP0 and WL-CHIP-STEP1.5 add two opt-in lines to this core: the chip receipt
  // (`opts.chipInputNote === true`, a display-only count that reads the unit list before the first
  // fight and attaches `result.chipNote`) and `firstDamageGate`, one `Number(opts.droneFirstDamageGate)`
  // read beside the drone receipt plus a `!gated &&` term on the existing support-damage condition.
  // This fixture passes neither option, so `chipReceipt` returns null and `firstDamageGate` is 0,
  // which makes `gated` false and leaves that condition exactly as it was: its clock, payments,
  // shield ledger, draws and transform anchors are unchanged, and the pin moves from
  // 3eca9dac8f5a80153da44a0dbf38e13e4ee3e83dc10ea01ec1bc9f50272e7207 (the core as WL-GORILLA-STEP3
  // left it) to the core with the two switches. Both insertions sit outside every source-text anchor
  // the detached observers in tests/ and scripts/ rely on, and the byte-pin test below still rejects
  // a changed native HP debit. The pin only proves the source; the behaviour is proved by
  // tests/chip-receipt-gate.node.mjs, which pins both engines' whole fight output with each switch on
  // and shows the gate holding back the 7000 ms opening the skill pool gives 700107.
  // The review of WL-CHIP-STEP0 replaces that one gate read with three lines that take only a count of
  // milliseconds: a string is trimmed and passed through `Number`, and the value is used only when it is
  // a finite number above zero, so an array, an object or a boolean can no longer arm the gate through
  // `Number`'s coercions. This fixture passes no `droneFirstDamageGate`, so `gateInput` is undefined,
  // `firstDamageGate` is still 0 and `gated` is still false: its clock, payments, shield ledger, draws
  // and transform anchors are unchanged, and the pin moves from
  // c76208db1442924df99d65a66474b571fd3344b89ee401ac425fabb0e94e41c8 (the core with the two switches) to
  // the core with the tighter read. The byte-pin test below still rejects a changed native HP debit, and
  // the narrowed range is pinned by the added arm in tests/chip-receipt-gate.node.mjs, which asserts
  // that every non-count input, from `[9000]` to `{ ms: 9000 }` to `true`, leaves the fight digest at
  // the default arm while `'9000'` leaves it at the `9000` arm.
  // WL-GORILLA-DISPLAY is the other lineage off the same 3eca9dac8f5a… core, and it moves this pin
  // for its own reasons: the additive `result.damageGorilla` accumulator, one imported predicate, one
  // tally that is null unless `opts.gorillaCast === true` with a registered ratio, one branch beside
  // the support tally in the ordinary hit path, one beside the Gorilla counter's tally (ruling A of
  // 2026-12-31: a counter hit is the Gorilla's damage as much as a cast is), and one conditional
  // result key. This fixture carries no Gorilla and passes neither option, so the tally stays null,
  // the branches and the key never run, and its clock, payments, shield ledger, draws and transform
  // anchors are unchanged.
  // The two lineages each moved the pin — the chip lines to
  // 8f032e1a4340c1b19ac8bd855f3d79e08ea286d148785c02a7a35b8b3f216771 and the Gorilla display lines to
  // 2857890f788647ec2ba8bba0a5607b88333939d80373924d53330e5935f49e4c — and neither value is this file.
  // Merging them keeps both changes in one core: the `firstDamageGate` read with its `!gated` term,
  // and the three `dealtGorilla` accounting sites. The pin below is the merged file's own sha256,
  // re-measured rather than inherited, and the merge is behaviour-free for a fixture that passes
  // neither option because every off arm of the chip, Gorilla and display suites still passes on it.
  // WL-CHIP-FLIP-PRECOND forwards the fight's `opts` to this core's own `chipReceipt` call, so the
  // fourth argument matches src/sim4.js:496 and the v4.1 engine stops booking the off-arm sentence on
  // the chip-damage arm. It is one argument plus its comment: `chipReceipt` returns null unless
  // `opts.chipInputNote === true`, and `opts` is read nowhere else in it, so this fixture passes no
  // such option, `chipNote` stays null, and its clock, payments, shield ledger, draws and transform
  // anchors are unchanged. The pin moves from
  // 50ec6c996b605ee3315f84c8b16746cfd55a8a5c3e6da9078baaf5094785b465 to the core with the argument.
  // The pin only proves the source; the behaviour is proved by the forward test in
  // tests/chip-damage.node.mjs, which asserts this engine's receipt reads the switch.
  assert.equal(createHash('sha256').update(source).digest('hex'),
    '9b690503ada5ec06d51f76f3e829bb4590125cb43790c242e939f9274b6e2e2a','native core drift; review fixture transform before running')
  return source.toString('utf8')
}
let core=checkedNativeCore(nativeCore)
function replaceOnce(anchor,replacement) {
  assert.equal(core.split(anchor).length,2,'native audit insertion point must be unique')
  core=core.replace(anchor,replacement)
}
replaceOnce('    let t = cap','    let t = cap\n    const syntheticSwiftPending = []')
replaceOnce('      if (!(at <= cap)) break',
'      if (syntheticSwiftPending.length) {\n'+
'        const impact = opts.syntheticSwiftImpact;\n'+
'        if (impact === at || impact >= cap) throw Error("synthetic pending equal priority/cutoff");\n'+
'        if (impact < at) {\n'+
'          if (syntheticSwiftPending.length!==3) throw Error("incomplete synthetic Swift direct packet");\n'+
'          const hits = [];\n'+
'          for(const p of syntheticSwiftPending) {\n'+
'            if (!(hp[p.aj][p.ak]>0) || !(hp[p.foeSide][p.k]>p.dmg)) throw Error("synthetic pending death");\n'+
'            const used = useShields ? absorb(p.foeSide,p.k,Math.min(shieldOf(p.foeSide,p.k,impact),p.dmg)) : 0;\n'+
'            hp[p.foeSide][p.k] -= p.dmg - used;\n'+
'            dealt[p.aj][p.ak] += p.dmg;\n'+
'            if (wantTaken) taken[p.foeSide][p.k] += p.dmg;\n'+
'            hits.push({slot:units[p.foeSide][p.k].slot,damage:p.dmg,crit:p.crit,absorbed:used,hpAfter:hp[p.foeSide][p.k]});\n'+
'          }\n'+
'          const p=syntheticSwiftPending[0];\n'+
'          events?.push({t:impact,side:p.aj,slot:units[p.aj][p.ak].slot,heroId:50015,skillId:501555,phase:"synthetic-frozen-payout",hits});\n'+
'          syntheticSwiftPending.length=0; t=impact; continue;\n'+
'        }\n'+
'      }\n'+
'      if (!(at <= cap)) break')
replaceOnce('          const absorbed = useShields ? absorb(foeSide, k, Math.min(shieldOf(foeSide, k, at), dmg)) : 0',
'          if (opts.syntheticSwiftImpact!=null && me.id===50015 && sk.id===501555 && at===9090) {\n'+
'            if (bucketMs || sk.buffs.length || sk.shield || !(hp[foeSide][k]>dmg)) throw Error("nonisolated Swift synthetic payment");\n'+
'            syntheticSwiftPending.push({aj,ak,foeSide,k,dmg,crit:crit>1});\n'+
'            continue;\n'+
'          }\n'+
'          const absorbed = useShields ? absorb(foeSide, k, Math.min(shieldOf(foeSide, k, at), dmg)) : 0')
replaceOnce('  if (trace) result.trace = trace','  if (trace) result.trace = trace\n  if (opts.syntheticClockQA) result.syntheticFinalRng = seed')
core=core.replace(/from '(\.[^']+)'/g,(_match,path)=>'from '+JSON.stringify(new URL(path,sourceUrl).href))
const nativeCopy=await import('data:text/javascript;base64,'+Buffer.from(core).toString('base64'))

const hero=id=>({id,hp:50000000,soldiers:500,gear:[],skills:[],weapon:30,
  effects:[{effectId:50015,value:id===LUC?2000:85000},{effectId:50011,value:.32},{effectId:50012,value:2.1}]})
function fixture({swiftSide=0,seed=seedDefault}={}) {
  const swiftRoster={heroes:sideSwift.map(hero)}, townRoster={heroes:sideTown.map(hero)}
  swiftRoster.heroes[SWIFT_SLOT-1].skills=[{skillId:TACTIC,skillLv:40,slot:2}]
  swiftRoster.heroes[1].skills=[{skillId:501645,skillLv:40,slot:1}]
  townRoster.heroes[LUC_SLOT-1].skills=[{skillId:LUC_SHIELD,skillLv:40,slot:2}]
  const pair=swiftSide===0?[swiftRoster,townRoster]:[townRoster,swiftRoster]
  const targetSide=1-swiftSide
  const lines=pair.map(lineUp4)
  const swift=lines[swiftSide][SWIFT_SLOT-1], luc=lines[targetSide][LUC_SLOT-1]
  const follow=lines[swiftSide][1].skills[0]
  assert.equal(follow.id,501645)
  assert.deepEqual(swift.skills.map(s=>[s.id,s.at,s.every,s.enemyCount,s.ratio,s.buffs.length,s.shield]),
    [[TACTIC,RELEASE,RELEASE,3,3.2037,0,null]])
  assert(luc.skills[0].buffs.length>0&&luc.skills[0].shield)
  // Artificial isolate: retain the exact compiled shield payout math, but
  // remove Lucius's other effects and supply a synthetic shield-only clock.
  // This is NOT a statement about how real Lucius targets or grants.
  const coat={...luc.skills[0],at:GRANT,every:90000,buffs:[]}
  const ledger=lines[targetSide].map(r=>({side:targetSide,slot:r.slot,heroId:r.id,type:1,original:true,hp:r.hp,shield:0}))
  const split=ledger.map(r=>({slot:r.slot,heroId:r.heroId,w:coat.shield.slots.get(r.slot)}))
  const sum=split.reduce((n,r)=>n+r.w,0)
  const amounts=split.map(({slot,heroId,w})=>({slot,heroId,amount:coat.shield.perAttack*luc.attack*w/sum}))
  const model={...builtinModel4,seed,cap:CAP/1000,buffs:1,shields:1,scale:0}
  const readyAt=clock=>{
    const cloned=lines.map(r=>r.map(x=>({...x})))
    cloned[swiftSide][SWIFT_SLOT-1].skills=[{...swift.skills[0],at:clock}]
    cloned[swiftSide][1].skills=[{...follow,at:FOLLOW,every:90000}]
    cloned[targetSide][LUC_SLOT-1].skills=[coat]
    return { trace:true,demoLineups:cloned }
  }
  const compile=sim=>{
    const hit=sim.trace.filter(a=>a.heroId===SWIFT&&a.skillId===TACTIC&&a.hits.length)
    assert.equal(hit.length,1)
    const shield=sim.trace.filter(a=>a.heroId===LUC&&a.skillId===LUC_SHIELD)
    assert.equal(shield.length,1)
    assert.equal(shield[0].t,GRANT)
    assert.deepEqual(shield[0].hits,[])
    return hit[0]
  }
  const original=simulate4(...pair,model,1,readyAt(RELEASE))
  const immediate=compile(original)
  assert.equal(immediate.t,RELEASE)
  const token='unique-synthetic-lucius-shield'
  const rails=Object.fromEntries(['sideA','sideB','pending','expiry'].map(k=>[k,{knownThrough:FOLLOW,events:[]}]))
  rails[targetSide?'sideB':'sideA'].events.push({token,at:GRANT,kind:'pure-shield-grant'})
  rails[swiftSide?'sideB':'sideA'].events.push({token:'synthetic-later-native-tesla',at:FOLLOW,kind:'later-action'})
  const context={
    packet:{basis:'synthetic-native-direct-only',mode:8,skill:TACTIC,effect:5015550,issueAt:RELEASE,buffs:0,grantsShield:false,
      actor:{side:swiftSide,heroId:SWIFT,slot:SWIFT_SLOT,type:1,original:true,weapon:30,hp:swift.hp},
      hits:immediate.hits.map(({slot,damage,crit})=>({slot,gross:damage,crit,heroId:ledger.find(r=>r.slot===slot).heroId}))},
    window:{basis:'independent-synthetic-flight-window',earliest:FLY_LO,latest:FLY_HI},
    cutoff:CAP,ledger,
    grant:{origin:'synthetic-native-pure-shield',targetSide,casterSide:targetSide,casterSlot:LUC_SLOT,
      token,at:GRANT,expires:GRANT+coat.shield.every,damage:0,buffs:0,targetRuleDependsOnHp:false,amounts},
    rails
  }
  const options=at=>({...readyAt(RELEASE),syntheticClockQA:true,...(at==null?{}:{syntheticSwiftImpact:at})})
  const payout=answer=>({hit:compile(answer),seed:answer.syntheticFinalRng,trace:answer.trace})
  return {context,immediate,originalTrace:original.trace,
    native:at=>payout(nativeCopy.simulate4(...pair,model,1,options(at))),
    asyncNative:async at=>payout(await nativeCopy.simulate4Async(...pair,model,1,options(at),{pause:async()=>{}})),
    reschedule:at=>compile(simulate4(...pair,model,1,readyAt(at)))}
}

const same = (a,b) => assert(Math.abs(a-b)<1e-6,String(a)+' != '+String(b))
const compareNative = (projection,observed) => {
  assert.deepEqual(projection.map(x=>x.slot),observed.hits.map(h=>h.slot))
  projection.forEach((x,i)=>{
    const hit=observed.hits[i]
    same(x.gross,hit.damage)
    same(x.deferred.absorbed,hit.absorbed)
    same(x.deferred.hp,hit.hpAfter)
    assert.equal(x.crit,hit.crit)
  })
}

test('the byte pin rejects a changed native HP debit even with unchanged insertion anchors',()=>{
  const source=nativeCore.toString('utf8')
  const debit='          hp[foeSide][k] -= dmg - absorbed'
  assert.equal(source.split(debit).length,2)
  const mutated=Buffer.from(source.replace(debit,'          hp[foeSide][k] -= dmg + absorbed'))
  assert.equal(mutated.length,nativeCore.length)
  assert.throws(()=>checkedNativeCore(mutated),{
    code:'ERR_ASSERTION',message:/native core drift; review fixture transform before running/
  })
})

test('modeled three-recipient atomic packet reorders shield spending and HP, with no change in gross/crit or owner choice',t=>{
  let laterShared=0,laterSeparate=0
  for(const swiftSide of [0,1]) for(const seed of [1397,2137,3929,7907]){
    const f=fixture({swiftSide,seed})
    const comparison=compareSwiftShieldOrder(f.context)
    assert.equal(comparison.admitted,true)
    assert.equal(comparison.predictedArrival,null)
    assert.deepEqual(comparison.independentWindow,[FLY_LO,FLY_HI])
    assert.equal(comparison.recipients.length,3)
    for(const [i,x] of comparison.recipients.entries()) {
      same(x.immediate.hp,f.immediate.hits[i].hpAfter)
      same(x.immediate.absorbed,f.immediate.hits[i].absorbed)
      same((x.hpAtIssue-x.deferred.hp)+x.deferred.absorbed,x.gross)
      same(x.deferred.shield+x.deferred.absorbed,x.granted)
      same(x.immediate.hp+x.immediate.shield,x.deferred.hp+x.deferred.shield)
      assert(x.deferred.hp>x.immediate.hp&&x.deferred.shield<x.immediate.shield)
    }
    const stock=f.native(),a=f.native(FLY_LO),b=f.native(FLY_HI)
    assert.deepEqual(stock.trace,f.originalTrace,'the entire off trace must match the unmodified engine')
    assert.equal(a.seed,stock.seed)
    assert.equal(b.seed,stock.seed)
    for (const [actual,at] of [[a,FLY_LO],[b,FLY_HI]]) {
      assert.deepEqual(actual.trace.map(x=>[x.t,x.hits.length]),[[RELEASE,0],[GRANT,0],[at,3],[FOLLOW,1]])
      compareNative(comparison.recipients,actual.hit)
      const later=x=>{
        const f=x.trace.find(f=>f.heroId===50016&&f.skillId===501645)
        assert(f?.t===FOLLOW && f.hits.length===1)
        return f.hits[0]
      }
      const baseline=later(stock), held=later(actual)
      assert.deepEqual([held.slot,held.crit,held.damage],[baseline.slot,baseline.crit,baseline.damage])
      const r=f.context.ledger.find(x=>x.slot===held.slot)
      const granted=f.context.grant.amounts.find(x=>x.slot===held.slot).amount
      const hitRow=comparison.recipients.find(x=>x.slot===held.slot)
      const baselinePrior=hitRow?.immediate??{hp:r.hp,shield:granted}
      const heldPrior=hitRow?.deferred??{hp:r.hp,shield:granted}
      for(const [prior,spent] of [[baselinePrior,baseline],[heldPrior,held]]) {
        same(spent.absorbed,Math.min(prior.shield,spent.damage))
        same((prior.hp-spent.hpAfter)+spent.absorbed,spent.damage)
      }
      if(hitRow) {
        laterShared++
        assert(held.absorbed<baseline.absorbed,'positive earlier shield consumption changes this later debit only')
      } else {
        laterSeparate++
        assert.deepEqual(held,baseline)
      }
    }
    if (swiftSide===0&&seed===1397)
      t.diagnostic('Synthetic HP retained / shield spent across 3 frozen targets: '+comparison.recipients.reduce((s,x)=>s+x.deferred.absorbed,0).toFixed(3))
  }
  assert(laterShared>0&&laterSeparate>0)
  t.diagnostic('Later native matched target/crit/gross draws: '+laterShared+' shared-target and '+laterSeparate+' separate-target endpoint comparisons')
})

test('rescheduling the issue is not replaying a frozen packet and can change the draws',()=>{
  const f=fixture()
  assert.notDeepEqual(f.reschedule(FLY_LO).hits.map(x=>x.slot),f.immediate.hits.map(x=>x.slot))
  assert.throws(()=>f.native(GRANT),/synthetic pending equal priority/)
})

test('async native counterfactual agrees at both fixture bounds',async()=>{
  const f=fixture()
  for(const t of [FLY_LO,FLY_HI]) assert.deepEqual(await f.asyncNative(t),f.native(t))
})

test('empirical window, source config, malformed bounds, unqualified carry and incomplete group all abstain',()=>{
  const base=fixture().context
  for(const x of [
    {...base,window:{basis:'observed-historical-lag-envelope',earliest:9986,latest:10325}},
    {...base,window:{basis:'game-visual-model',earliest:FLY_LO,latest:FLY_HI}},
    {...base,window:{...base.window,earliest:RELEASE}},
    {...base,window:{...base.window,earliest:FLY_HI+1}},
    {...base,cutoff:FLY_HI},
    {...base,packet:{...base.packet,mode:24}},
    {...base,packet:{...base.packet,skill:501545,effect:5015450}},
    {...base,packet:{...base.packet,buffs:1}},
    {...base,packet:{...base.packet,hits:base.packet.hits.slice(0,2)}},
    {...base,packet:{...base.packet,actor:{...base.packet.actor,weapon:9}}},
    {...base,packet:{...base.packet,actor:{...base.packet.actor,hp:0}}}
  ]){
    const r=compareSwiftShieldOrder(x)
    assert.equal(r.admitted,false)
    assert.equal(r.predictedArrival,null)
    assert.deepEqual(r.recipients,[])
  }
})

test('whole-window event inventory refuses pending impacts, source or target death, consumption, expiry and equal clocks',()=>{
  const base=fixture().context
  const events=[
    ['pending','competing-projectile',FLY_LO-1],['pending','shield-debit',FLY_LO+1],
    ['pending','competing-projectile',FLY_HI],['sideA','source-death',FLY_LO-1],
    ['sideB','target-death',GRANT],['sideB','shield-grant',FLY_LO],
    ['sideA','native-same-clock',RELEASE],['expiry','shield-expiry',FLY_HI]
  ]
  for(const [rail,kind,at] of events){
    const x=structuredClone(base)
    x.rails[rail].events.push({at,kind,token:'other'})
    assert.equal(compareSwiftShieldOrder(x).reason,'competing-event-or-same-clock-ambiguity')
  }
  const duplicate=structuredClone(base)
  duplicate.rails.sideB.events.push({...duplicate.rails.sideB.events[0]})
  assert.equal(compareSwiftShieldOrder(duplicate).reason,'shield-event-not-unique-on-native-rail')
  assert.equal(compareSwiftShieldOrder({...base,grant:{...base.grant,expires:FLY_HI}}).admitted,false)
  assert.equal(compareSwiftShieldOrder({...base,rails:{...base.rails,pending:{knownThrough:FLY_HI-1,events:[]}}}).admitted,false)
})

test('unproven shield, depletion/reused targets or other grant effects cannot borrow the quiet settlement',()=>{
  const base=fixture().context, first=base.packet.hits[0].slot
  const mutate=(field,value)=>base.ledger.map(x=>x.slot===first?{...x,[field]:value}:x)
  for(const x of [
    {...base,ledger:mutate('hp',base.packet.hits[0].gross)},
    {...base,ledger:mutate('hp',0)},
    {...base,ledger:mutate('shield',null)},
    {...base,ledger:mutate('shield',1)},
    {...base,ledger:mutate('heroId',50026)},
    {...base,grant:{...base.grant,at:FLY_LO}},
    {...base,grant:{...base.grant,buffs:1}},
    {...base,grant:{...base.grant,targetRuleDependsOnHp:true}},
    {...base,grant:{...base.grant,amounts:base.grant.amounts.filter(x=>!base.packet.hits.some(y=>y.slot===x.slot))}}
  ]) assert.equal(compareSwiftShieldOrder(x).admitted,false)
})
