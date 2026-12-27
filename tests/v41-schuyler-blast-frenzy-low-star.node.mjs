// WL-412: V4.1-only table projection for the non-fitted base Blast Frenzy
// tiers (501810-501814). Real scheduling, real damage, the declared target
// counts, the source clock, the replacement/mutual-exclusion guards, the
// exclusive-weapon boundary and the trilingual disclosure of the estimate.
import test from 'node:test'
import assert from 'node:assert/strict'
import {builtinModel4,lineUp4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {simulationRulePresentation} from '../src/simulator-rule-notes.js'
import {heroSkills} from '../src/dict/heroskills.js'
import {skillOf} from '../src/skillmodel.js'
import {
  isSchuylerBlastFrenzyLowStarReceipt,schuylerBlastFrenzyLowStarNotes,
  schuylerBlastFrenzyLowStarFactor,projectV41SchuylerBlastFrenzyLowStar
} from '../src/sim41-schuyler-blast-frenzy-low-star.js'

const HERO=50018,FIVE=501815
const ids=[501810,501811,501812,501813,501814]
const caps=[1,1,5,10,20]
const ranks=[1,6,11,16,21]
const drs=[1,1.3,1.3,1.7,1.7]
const counts=[1,1,2,2,3]
const model={...builtinModel4,buffs:1,shields:1,counter:0,defScale:0,scale:0,spread:0,seed:1397,cap:40}
const hero=id=>({id,unitType:1,hp:100_000_000,soldiers:100,gear:[],level:150,effects:[{effectId:50015,value:10000}],skills:[]})
const foe=({gorilla=false,live=[1,2,3,4,5]}={})=>({
  heroes:[50006,50007,50008,50013,50014].map((id,i)=>({...hero(id),hp:live.includes(i+1)?100_000_000:0})),
  ...(gorilla?{gorilla:{...hero(1000000),unitType:4}}:{})
})
const run=(heroes,opts={},side=foe())=>simulate4WithEngine({heroes},side,{...model,...(opts.model??{})},1,
  {engineVersion:opts.engine??'v4.1',trace:true})
const casts=(res,skillId,heroId=HERO)=>res.trace.filter(e=>e.heroId===heroId&&e.skillId===skillId)

// The canonical carry: the base tactic sits in the second source slot.
const carrier=(i,over={})=>({...hero(HERO),star:ranks[i],weapon:0,
  skills:[{skillId:ids[i],skillLv:caps[i],slot:2}],...over})
const donorHero=()=>({...hero(HERO),star:26,weapon:0,skills:[{skillId:FIVE,skillLv:30,slot:2}]})
const project=(raw)=>projectV41SchuylerBlastFrenzyLowStar(raw,lineUp4({heroes:[raw]})[0],0)
const receiptOf=(i,over={})=>{
  const trial=project(carrier(i,over))
  assert.ok(trial.receipt,'projection receipt for '+ids[i])
  return {...trial.receipt,side:0}
}

test('the declared dictionary rows, the fitted donor and the declared marker fields agree with the projection table',()=>{
  const source=heroSkills[HERO].skills
  const rowOf=id=>source.find(s=>s.id===id)
  for(const [i,id] of ids.entries()){
    const r=rowOf(id)
    assert.equal(r.g,501810,String(id))
    assert.equal(r.s??0,i,String(id))
    assert.equal(r.nr,ranks[i],String(id))
    assert.equal(r.ml,caps[i],String(id))
    assert.equal(r.dr,drs[i],String(id))
    assert.equal(r.at,1,String(id))
    assert.equal(r.na,undefined,String(id))
    assert.equal(r.iv,10000,String(id))
    assert.equal(r.cd,10000,String(id))
    assert.equal(r.rg,40,String(id))
    assert.equal(r.pr,3,String(id))
    assert.equal(r.dt,2,String(id))
    assert.equal(r.oc,'1',String(id))
    // The source declares a control marker on every row of the family.
    assert.equal(r.bf,String(id),String(id))
    assert.equal(r.bc,'2',String(id))
    assert.equal(r.bp,'20',String(id))
    assert.equal(r.dp,undefined,String(id))
    assert.equal(skillOf(id),null,String(id)+' has no measured model')
  }
  const five=rowOf(FIVE)
  assert.equal(five.g,501810);assert.equal(five.s,5);assert.equal(five.nr,26);assert.equal(five.ml,30)
  assert.equal(five.dr,2.2);assert.equal(five.iv,10000);assert.equal(five.cd,10000)
  assert.equal(five.bf,'501815');assert.equal(five.bc,'2');assert.equal(five.bp,'20')
  const measured=skillOf(FIVE)
  assert.deepEqual(measured.heroes,[HERO])
  assert.equal(measured.damageOverAttack.median,2.9592)
  assert.deepEqual(measured.enemyTargets,{3:6})
  assert.deepEqual(measured.enemySlots,{2:1,3:6,4:6,5:4,gorilla:1})
  assert.equal(measured.targetRule,null)
  assert.deepEqual(measured.buffs,{})
  // The EW10 replacement reuses the base marker ids and adds a damage parameter.
  assert.equal(rowOf(501850).g,501850);assert.equal(rowOf(501850).bf,'501810')
  assert.equal(rowOf(501855).g,501850);assert.equal(rowOf(501855).bf,'501815')
  assert.equal(rowOf(501855).dp.length,2)
})

test('schuylerBlastFrenzyLowStarFactor scales the declared dr against the five-star dr',()=>{
  for(const [i,id] of ids.entries())assert.equal(schuylerBlastFrenzyLowStarFactor(id),drs[i]/2.2,String(id))
  assert.equal(schuylerBlastFrenzyLowStarFactor(FIVE),null)
  assert.equal(schuylerBlastFrenzyLowStarFactor(999),null)
})

test('only v4.1 schedules the projected tiers, on the declared 10000 ms clock and never on the donor 9090 ms',()=>{
  for(const [i,id] of ids.entries()){
    const h=carrier(i)
    assert.deepEqual(casts(run([h],{engine:'v4'}),id),[],'v4 '+id)
    const res=run([h]),events=casts(res,id)
    assert.ok(events.length>=2,String(id))
    assert.deepEqual(events.slice(0,2).map(e=>e.t),[10000,20000],String(id))
    assert.equal(events.some(e=>e.t===9090),false,String(id))
    const rc=res.engineExperiment.applied.find(isSchuylerBlastFrenzyLowStarReceipt)
    assert.ok(rc,'receipt '+id)
    assert.equal(rc.skillId,id);assert.equal(rc.clockMs,10000)
    assert.equal(rc.damageRatio,2.9592*(drs[i]/2.2))
    assert.equal(rc.enemyCount,counts[i])
    assert.equal(rc.donorEnemyCount,3)
    // The five-star donor is never scheduled next to a projected tier.
    assert.equal(casts(res,FIVE).length,0,String(id))
  }
})

test('a projected tier deals the fitted five-star damage times the declared dr ratio on the same target',()=>{
  const five=casts(run([donorHero()]),FIVE)
  assert.ok(five.length>=1,'the fitted five-star casts')
  const donorDamage=new Map(five[0].hits.map(h=>[h.slot,h.damage]))
  assert.ok(donorDamage.size>0)
  for(const [i,id] of ids.entries()){
    const events=casts(run([carrier(i)]),id)
    const hits=events[0].hits
    assert.ok(hits.length>0,String(id)+' deals damage')
    const shared=hits.filter(h=>donorDamage.has(h.slot))
    assert.ok(shared.length>0,String(id)+' shares a target with the donor cast')
    for(const h of shared){
      const expected=donorDamage.get(h.slot)*drs[i]/2.2
      assert.ok(Math.abs(h.damage-expected)<=Math.abs(expected)*1e-9,String(id)+' slot '+h.slot+' '+h.damage+' vs '+expected)
    }
  }
})

test('a projected tier hits exactly the declared target count, drawn from the inherited weights',()=>{
  for(const [i,id] of ids.entries()){
    const projected=project(carrier(i)).unit.skills.find(s=>s.id===id)
    const donor=lineUp4({heroes:[donorHero()]})[0].skills.find(s=>s.id===FIVE)
    // Inherited selection: same slot/Gorilla weights, same null rule, no
    // rear-row-only filter and no fallback field is projected.
    assert.deepEqual(projected.slots,donor.slots,String(id))
    assert.equal(projected.gorilla,donor.gorilla,String(id))
    assert.equal(projected.rule,null,String(id))
    for(const withGorilla of [false,true]){
      const events=casts(run([carrier(i)],{},foe({gorilla:withGorilla})),id)
      assert.ok(events.length>=2,String(id))
      for(const e of events.slice(0,2)){
        assert.equal(e.hits.length,counts[i],String(id)+' cast at '+e.t)
        assert.equal(new Set(e.hits.map(h=>h.slot)).size,e.hits.length,String(id)+' distinct targets')
        // Without a Gorilla on the field no hit may land on the Gorilla slot.
        if(!withGorilla)assert.equal(e.hits.some(h=>h.slot===6),false,String(id)+' hits no Gorilla')
      }
    }
    // A shortage never invents a target beyond the living units: one living
    // eligible target is hit once even where the tier declares two or three.
    const short=casts(run([carrier(i)],{},foe({live:[2]})),id)
    assert.ok(short.length>=1,String(id))
    assert.equal(short[0].hits.length,1,String(id)+' with a single living target')
    // A living target with no inherited weight is never invented as a target.
    const unweighted=casts(run([carrier(i)],{},foe({live:[1]})),id)
    for(const e of unweighted)assert.equal(e.hits.length,0,String(id)+' never hits an unweighted slot')
  }
})

test('no control effect is projected: the declared stun-type marker stays out of the schedule',()=>{
  for(const [i,id] of ids.entries()){
    const trial=project(carrier(i))
    const skill=trial.unit.skills.find(s=>s.id===id)
    assert.deepEqual(skill.buffs,[],String(id))
    assert.equal(skill.shield,null,String(id))
    // The donor's own fitted model applies no buff either.
    assert.deepEqual(skillOf(FIVE).buffs,{})
    const events=casts(run([carrier(i)]),id)
    for(const e of events)assert.equal(e.buffs,undefined,String(id)+' writes no buff event')
  }
})

test('the fitted five-star donor is untouched by the projection in both engines',()=>{
  for(const engine of ['v4','v4.1']){
    const res=run([donorHero()],{engine})
    const events=casts(res,FIVE)
    assert.ok(events.length>=2,engine)
    assert.deepEqual(events.slice(0,2).map(e=>e.t),[9090,19090],engine)
    assert.equal(events[0].hits.length,3,engine)
    assert.equal((res.engineExperiment?.applied??[]).some(isSchuylerBlastFrenzyLowStarReceipt),false,engine)
  }
})

test('the projection abstains on the exclusive-weapon boundary and on contradictory carries',()=>{
  // EW10 replaces the base tactic with the 501850 family: weapon 0..9 only.
  for(const weapon of [0,9]){
    const out=project(carrier(2,{weapon}))
    assert.ok(out.receipt,'weapon '+weapon)
  }
  for(const weapon of [10,20,30]){
    const out=project(carrier(2,{weapon}))
    assert.equal(out.receipt,null,'weapon '+weapon)
    assert.equal(out.reason,'unverified-schuyler-blast-frenzy-low-star-weapon','weapon '+weapon)
    const res=run([carrier(2,{weapon})])
    assert.equal(casts(res,501812).length,0,'weapon '+weapon)
    assert.equal(res.engineExperiment.applied.some(isSchuylerBlastFrenzyLowStarReceipt),false,'weapon '+weapon)
  }
  // A carried replacement or EW20/EW30 supplement contradicts the base tier.
  for(const extra of [501850,501855,501861,501860]){
    const raw=carrier(2,{skills:[{skillId:501812,skillLv:5,slot:2},{skillId:extra,skillLv:1,slot:3}]})
    const out=project(raw)
    assert.equal(out.receipt,null,String(extra))
    assert.equal(out.reason,'missing-or-competing-schuyler-blast-frenzy-low-star-parent',String(extra))
  }
  // A second parent in the family, or the donor itself, is a competing parent.
  for(const extra of [501813,501815]){
    const raw=carrier(2,{skills:[{skillId:501812,skillLv:5,slot:2},{skillId:extra,skillLv:1,slot:3}]})
    const out=project(raw)
    assert.equal(out.receipt,null,String(extra))
    assert.equal(out.reason,'missing-or-competing-schuyler-blast-frenzy-low-star-parent',String(extra))
  }
  // The parent has to sit in its canonical source slot.
  const wrongSlot=project(carrier(2,{skills:[{skillId:501812,skillLv:5,slot:1}]}))
  assert.equal(wrongSlot.receipt,null)
  assert.equal(wrongSlot.reason,'unverified-schuyler-blast-frenzy-low-star-carry')
  // Star rank, skill level and actor level gates fail closed.
  assert.equal(project(carrier(2,{star:26})).reason,'unverified-schuyler-blast-frenzy-low-star-rank')
  assert.equal(project(carrier(2,{star:undefined})).reason,'unverified-schuyler-blast-frenzy-low-star-rank')
  assert.equal(project(carrier(2,{skills:[{skillId:501812,skillLv:6,slot:2}]})).reason,
    'unverified-schuyler-blast-frenzy-low-star-skill-level')
  assert.equal(project(carrier(2,{level:0})).reason,'unverified-schuyler-blast-frenzy-low-star-actor')
  assert.equal(project(carrier(2,{weapon:undefined})).reason,'unverified-schuyler-blast-frenzy-low-star-weapon')
  // A parent that is already scheduled is never scheduled twice.
  const already=projectV41SchuylerBlastFrenzyLowStar(carrier(2),project(carrier(2)).unit,0)
  assert.equal(already.receipt,null)
  assert.equal(already.reason,'schuyler-blast-frenzy-low-star-parent-already-scheduled')
})

test('isSchuylerBlastFrenzyLowStarReceipt validates receipt shape and rejects tampered math',()=>{
  const valid=receiptOf(2)
  assert.equal(valid.skillId,501812)
  assert.equal(valid.damageRatio,2.9592*(1.3/2.2))
  assert.equal(valid.enemyCount,2)
  assert.equal(isSchuylerBlastFrenzyLowStarReceipt(valid),true)
  assert.equal(isSchuylerBlastFrenzyLowStarReceipt({...valid,skillId:FIVE}),false)
  assert.equal(isSchuylerBlastFrenzyLowStarReceipt({...valid,side:2}),false)
  assert.equal(isSchuylerBlastFrenzyLowStarReceipt({...valid,damageRatioFactor:99}),false)
  assert.equal(isSchuylerBlastFrenzyLowStarReceipt({...valid,damageRatio:1}),false)
  assert.equal(isSchuylerBlastFrenzyLowStarReceipt({...valid,enemyCount:3}),false)
  assert.equal(isSchuylerBlastFrenzyLowStarReceipt({...valid,weapon:30}),false)
  assert.equal(isSchuylerBlastFrenzyLowStarReceipt({...valid,clockMs:9090}),false)
  assert.equal(isSchuylerBlastFrenzyLowStarReceipt({...valid,sourceNote:'x'}),false)
  assert.equal(isSchuylerBlastFrenzyLowStarReceipt(null),false)
})

const LIMITS={
  en:['scaled linearly by the declared dr','declared 10000 ms','inherited from the fitted 501815 sample',
    'no rear-row-only rule, front fallback or Gorilla fallback is projected','no stun, EMP, interruption or marker is projected',
    '501811/501812 share the declared dr 1.3'],
  zh:['按声明 dr 线性缩放','声明的 10000 毫秒','继承自 501815 拟合样本',
    '不投影仅后排规则、前排回退或 Gorilla 回退','不投影眩晕、EMP、打断或任何标记','501811/501812 的声明 dr 同为 1.3'],
  de:['linear mit dem deklarierten dr skaliert','deklarierte 10000-ms-Wert','aus der angepassten 501815-Stichprobe',
    'keine Nur-Hinterreihen-Regel, kein Front-Ausweichziel und kein Gorilla-Ausweichziel wird projiziert',
    'weder Stun, EMP, Unterbrechung noch Marker projiziert','501811/501812 teilen das deklarierte dr 1.3']
}

test('schuylerBlastFrenzyLowStarNotes produces trilingual output with the estimate limits',()=>{
  for(const [lang,hero,expected] of [['en','Schuyler','59.09%'],['zh','斯凯勒','59.09%'],['de','Schuyler','59.09 %']]){
    const notes=schuylerBlastFrenzyLowStarNotes([receiptOf(2)],lang)
    assert.equal(notes.length,1,lang)
    assert.ok(notes[0].startsWith('A '+hero+' · '),lang+': '+notes[0])
    assert.ok(notes[0].includes(expected),lang+': '+notes[0])
    for(const needle of LIMITS[lang])assert.ok(notes[0].includes(needle),lang+': '+needle)
  }
  // The declared target count reaches the user-visible note in every language.
  assert.ok(schuylerBlastFrenzyLowStarNotes([receiptOf(0)],'en')[0].includes('1 declared target'))
  assert.ok(schuylerBlastFrenzyLowStarNotes([receiptOf(4)],'en')[0].includes('3 declared targets'))
  assert.ok(schuylerBlastFrenzyLowStarNotes([receiptOf(4)],'zh')[0].includes('命中源表声明的 3 个目标'))
  assert.ok(schuylerBlastFrenzyLowStarNotes([receiptOf(4)],'de')[0].includes('3 deklarierte Ziele'))
})

test('the disclosure reaches the rendered simulator rule lists, not only the stored receipt',()=>{
  for(const lang of ['en','zh','de']){
    const note=simulationRulePresentation({engineApplied:[receiptOf(4)]},lang)
    const rendered=[...note.sides[0],...note.sides[1],...note.rest].join('\n')
    assert.equal(note.showScope,true,lang)
    for(const needle of LIMITS[lang])assert.ok(rendered.includes(needle),lang+': '+needle)
  }
})
