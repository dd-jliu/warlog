import test from 'node:test'
import assert from 'node:assert/strict'
import { applyV41FionaTacticCadence, isV41FionaTacticCadence } from '../src/sim41-fiona-tactic-clock.js'
import { v41FionaTacticCadenceNotes } from '../src/sim41-fiona-tactic-output.js'
import { builtinModel4,lineUp4,simulate4 } from '../src/sim4.js'
import { simulate4 as runV41 } from '../src/sim41-core.js'
import { swapGear } from '../src/gear.js'
import { restoreSimulationInputs } from '../src/players.js'

const pv=.10000000149011612
const c=(skillId,slot=1,skillLv=30)=>({skillId,slot,skillLv})
const u=(id,skills=[],fields={})=>({id,skills,hp:100_000_000,soldiers:100,
  gear:[],effects:[{effectId:50015,value:10000}],...fields})
const speed=(...values)=>[{effectId:50015,value:10000},...values.map(value=>({effectId:75750,value}))]
const f=(extra={})=>u(50014,[c(501405),c(501415,2)],{weapon:0,effects:speed(pv),...extra})
const hero=h=>({heroes:[h]})
const unit=h=>lineUp4(hero(h))[0]
const fix=(h,s=unit(h))=>applyV41FionaTacticCadence(h,s)
const times=(run,skillId=501415)=>run.trace.filter(e=>e.side===0&&e.heroId===50014&&e.skillId===skillId).map(e=>e.t)
const foe=hero(u(50010,[c(501005),c(501015,2)]))

test('replace only the already-scheduled recurrence, without applying +10% to the first clock or damage',()=>{
 const h=f(), compiled=unit(h), original=structuredClone(compiled)
 const r=fix(h,compiled)
 assert.deepEqual(r.applied,{kind:'fiona-tactic-recurrence',heroId:50014,skillId:501415,effectId:5014150,
  firstMs:9090,stockRepeatMs:10000,repeatMs:9090,openingCooldownBps:1000,basis:'observed-fiona-exact-opening-plus-ten'})
 assert.deepEqual(compiled,original)
 assert.deepEqual(r.unit,{...compiled,skills:compiled.skills.map(s=>s.id===501415?{...s,every:9090}:s)})
 assert.equal(fix(h,r.unit).reason,'fiona-tactic-recurrence-already-exact')
 // Fractional F32 wire encoding and exact JSON .10 are the same observed input stratum.
 assert.deepEqual(fix(f({effects:speed(.10)})).applied,r.applied)
})

test('fixed-seed V4 / detached V4.1: same opening, distinct four-cast cadence, unaffected controls match',()=>{
 for(const seed of [1397,2137,3929]){
  const m={...builtinModel4,seed,cap:40}, opt={trace:true,taken:true,bucketMs:50}
  const a=hero(f()), o=lineUp4(foe), stock=simulate4(a,foe,m,5,opt)
  const r=fix(a.heroes[0]), next=runV41(a,foe,m,5,{...opt,demoLineups:[[r.unit],o]})
  assert.deepEqual(times(stock),[9090,19090,29090,39090])
  assert.deepEqual(times(next),[9090,18180,27270,36360])
  assert.deepEqual(next.trace.filter(e=>e.t<=9090),stock.trace.filter(e=>e.t<=9090))
  assert.deepEqual(times(next,501405),times(stock,501405))
  assert.deepEqual(simulate4(a,foe,m,5,opt),stock)
  for(const incompatible of [hero(f({effects:speed(.2)})),hero(u(50010,[c(501005),c(501015,2)]))]){
    const raw=incompatible.heroes[0], q=fix(raw)
    assert.equal(q.applied,null)
    assert.deepEqual(runV41(incompatible,foe,m,5,{...opt,demoLineups:[[q.unit],o]}),simulate4(incompatible,foe,m,5,opt))
  }
 }
})

test('ordinary gear swaps and reorder preserve the actual selected hero’s own speed, not the gear donor’s',()=>{
 const h=f({gear:[{equipId:410100,equipLv:40,promote:20}]}), enemy=u(50010,[c(501015)],{
  effects:speed(.2),gear:[{equipId:510100,equipLv:20,promote:12}]
 })
 const roster={reportId:"99123456789",side:0,heroes:[h,enemy]}
 const originalEffects=h.effects
 assert.equal(swapGear(roster.heroes,{k:0,m:0},{k:1,m:0}),'swapped')
 assert.equal(h.gear[0].equipId,510100)
 assert.equal(h.effects,originalEffects)
 roster.heroes.reverse()
 assert.equal(restoreSimulationInputs(roster,null),roster)
 h.soldiers=undefined
 const fixture={id:roster.reportId,sides:[{heroes:[{...h,soldiers:100,
  effects:speed(.2)},{...enemy}]}],units:[]}
 const live=restoreSimulationInputs(roster,fixture)
 const [other,actor]=lineUp4(live)
 assert.equal(live.heroes[1].effects,h.effects)
 assert.equal(live.heroes[1].soldiers,100)
 assert.equal(actor.slot,2)
 assert.equal(fix(live.heroes[1],actor).applied.repeatMs,9090)
 assert.equal(fix(enemy,other).applied,null)
})

test('missing, zero, duplicate, malformed and different speeds and competing tactics all abstain',()=>{
 for(const h of [
   f({effects:[]}),f({effects:speed()}),f({effects:speed(0)}),f({effects:speed(.2)}),f({effects:speed(.095)}),
   f({effects:speed(.10,.10)}),f({effects:speed(.10,undefined)}),f({effects:speed(undefined)}),
   f({effects:speed('0.1')}),f({effects:[{effectId:75650,value:.1}]}),
   f({effects:[{effectId:75750,value:.1},{effectId:'75750',value:.1}]}),
   f({skills:[c(501414),c(501405,2)]}),f({skills:[c(501455),c(501405,2)],weapon:10}),
   f({skills:[c(501415),c(501455,2)]}),f({skills:[c(501415),c(501415,2)]}),
   f({skills:[c(501415),c(501405)]}),f({skills:[c(501415,2,0)]}),
   f({weapon:10}),f({unitType:4}),f({hp:0}),
   u(50010,[c(501415)],{effects:speed(.1)})
 ]) assert.equal(fix(h).applied,null,JSON.stringify(h))
 const s=unit(f())
 s.skills.find(x=>x.id===501415).every=9500
 assert.equal(fix(f(),s).applied,null)
 assert.ok(fix(f({weapon:9,skills:[c(501445),c(501415,2)]})).applied)
 assert.ok(fix(f({weapon:undefined})).applied)
 // The attack-speed field never substitutes for the explicit tactic-speed field.
 assert.ok(fix(f({effects:[...speed(.1),{effectId:75650,value:.4}]})).applied)
})

test('zh/en/de result labels describe recurrence only, never a first-attack or whole-PvP accuracy claim',()=>{
 const row={...fix(f()).applied,side:1,slot:2}
 assert.ok(isV41FionaTacticCadence(row))
 const expected={
  zh:'B 菲欧娜 · 核爆轰炸：后续施放间隔从 10 秒缩短至 9.09 秒（开场冷却速度 +10%）。首次施放仍为 9.09 秒。适用条件：开场必须明确记录唯一一条 +10% 的战技冷却速度增益；仅限该原生战技，已知专武须为 0–9 级。若携带普通攻击系列，仅能有一个；已知无专武时须为原版，专武 1–9 级时须为专武替换版；专武 20 级的导弹专家不在此范围。已知阶位 1–25，或明确无专武但技能超过 30 级时保留原间隔。缺失或未知数据仍可沿用旧估算，不代表确认符合解锁条件。',
  en:'B Fiona · Atomic Blast: Repeat interval: 10 → 9.09 seconds (+10% opening cooldown speed). First cast unchanged at 9.09 seconds. Scope: exactly one explicitly recorded +10% opening tactic-cooldown bonus; only this native tactic, known exclusive weapon Lv. 0–9. If a normal-attack family is carried, there may be only one: the base family for known EW 0, or its replacement for EW 1–9. The EW20 Missile Specialist carry is excluded. Known ranks 1–25 or explicit EW 0 with skill above Lv. 30 keep the stock interval. Missing or unknown metadata may retain the legacy estimate, not unlock verification.',
  de:'B Fiona · Liebe macht blind: Abstand zwischen weiteren Einsätzen: 10 → 9,09 Sekunden (+10 % Abklinggeschwindigkeit zu Beginn). Erster Einsatz unverändert nach 9,09 Sekunden. Geltungsbereich: genau ein ausdrücklich erfasster Startbonus fürs Taktik-Abklingtempo von +10 %; nur diese Basistaktik, bekannte Spezialwaffe Stufe 0–9. Wird eine Standardangriffsfamilie mitgeführt, darf es nur eine sein: bei bekannter Waffenstufe 0 die Basisvariante, bei Stufe 1–9 ihre Exklusiv-Ersatzvariante. Der Raketen-Experten-Effekt von Waffenstufe 20 ist ausgeschlossen. Bekannte Ränge 1–25 oder explizit erfasste Spezialwaffe Stufe 0 mit Fertigkeit über Stufe 30 behalten den bisherigen Takt. Fehlende oder unbekannte Daten können die bisherige Schätzung beibehalten, sind aber kein Freischaltungsnachweis.'
 }
 for(const [language,label] of Object.entries(expected))assert.deepEqual(v41FionaTacticCadenceNotes([row],language),[label])
 assert.deepEqual(v41FionaTacticCadenceNotes([row],'constructor'),[expected.en])
 assert.deepEqual(v41FionaTacticCadenceNotes([{...row,side:2},{...row,kind:'opening-attack'}],'zh'),[])
})
