import test from 'node:test'
import assert from 'node:assert/strict'
import { simulatorResultHtml, normalizeSimulatorBracketSpacing } from '../src/simulator-result.js'
import { simulatorEngineCopy, simulationRulePresentation } from '../src/simulator-rule-notes.js'
import { skillName } from '../src/dict/skillnames.js'
import { williamsOverwhelmLabel } from '../src/sim41-basic-star-output.js'

const freeze=x=>{if(x&&typeof x==='object'){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x}
const legacy={side:0,slot:1,heroId:50017,skillId:501755,stockFirstMs:675,firstMs:1650,repeatMs:1350,basis:'assumed-no-opening-75650'}
const storm={kind:'dva-storm-common-window',heroId:50017,skillId:501775,side:1,shortened:17,grants:4}
const broken={kind:'lucius-break-single-speed-window',heroId:50021,markerId:502124,weapon:30,side:0,reportVerified:false,grants:2,shortened:6}
const unknown={kind:'future-stack',side:0,heroId:50017,payload:'<img id="unlisted-injection">'}
const locales=['zh','en','de']
const copy={
 zh:{unresolved:'技能名称待确认',legend:'本批模拟汇总',unknown:'记录了调整',no:'本场未触发实验规则',counts:['本批已实际缩短普攻 6 次','本批已缩短的实际普攻：17 次'],bracket:['【战技强化】裂盾急攻','【战技强化】超速启动']},
 en:{unresolved:'Unresolved skill name',legend:'totals across this simulation trial',unknown:'recorded an adjustment',no:'No experimental rules applied',counts:['Actual shortened normals in this trial: 6','Actual shortened normal attacks: 17'],bracket:['[Tactics Enhancement] Shield Breaker','[Tactics Boost] Overdrive']},
 de:{unresolved:'Fähigkeitsname ungeklärt',legend:'Summen dieses Simulationslaufs',unknown:'Anpassung erfasst',no:'keine experimentelle Regel',counts:['Tatsächlich verkürzte Standardangriffe: 6','Tatsächlich verkürzte Normalangriffe: 17'],bracket:['[Kampffähigkeitsverstärkung] Schildbrecher','[Kampffähigkeitsverstärkung] Overdrive']},
}
// Pin each distinct user-facing claim in the actual scope paragraph, rather
// than treating the presence of the older aggregate-count legend as evidence.
const ruleScopeClaims={
 zh:["这组阵容符合条件的实验规则，不代表每场都会触发","本批模拟汇总","不是单场的施放或叠层次数","也不是游戏实测数据"],
 en:["eligible for the listed rules, which may not trigger in every battle","totals across this simulation trial","not per-battle casts or stacks","not per-battle casts or stacks or measurements from the game"],
 de:["nur für geeignete Aufstellungen und greifen möglicherweise nicht in jedem Kampf","Summen dieses Simulationslaufs","keine Einsatz- oder Stapelzahlen pro Kampf","und keine Messwerte aus dem Spiel"],
}
function snapshot(){
 return {wins:[225,250,25],seconds:42.5,modelId:'fixture-fit',seed:1397,statsHtml:'',
   schedule:[[{unit:{id:50007,name:'<img id="name-injection">'},slot:1,scheduled:true,
     omitted:[502080,502090,502091,500780,500770,500662,501775,888888,'x"><img id="unknown-injection">']}],[]]}
}
test('result legend distinguishes lineup eligibility from this trial’s explicitly reported counts',()=>{
 const s=freeze(snapshot()),before=structuredClone(s)
 for(const locale of locales){
  const html=simulatorResultHtml(s,locale)
  assert.ok(html.includes(copy[locale].legend),locale)
  assert.match(html,/data-sim-rules-scope hidden/)
  const scope=html.match(/<p data-sim-rules-scope hidden>([^<]*)<\/p>/)?.[1]
  assert.ok(scope,locale+" scope paragraph")
  for(const claim of ruleScopeClaims[locale])assert.ok(scope.includes(claim),locale+" missing rule scope claim: "+claim)
  assert.doesNotMatch(html,/They are not cast or stack counts|keine Zahl an Einsätzen oder Stapeln an|也不是施放或叠层次数/)
 }
 assert.deepEqual(s,before)
})
test('unresolved labels use localized description and secondary exact ID without new aliases',()=>{
 const s=freeze(snapshot()),before=structuredClone(s)
 for(const locale of locales){
  const html=simulatorResultHtml(s,locale)
  for(const id of [502080,502090,502091,888888]){
   assert.equal(skillName(id,locale),'#'+id)
   assert.ok(html.includes('data-skill="'+id+'">'+copy[locale].unresolved+' <small class=sim-unresolved-skill-id>#'+id+'</small></span>'),locale+' '+id)
   assert.ok(!html.includes('data-skill="'+id+'">'+id+'</span>'))
  }
  assert.ok(html.includes('data-skill="500780">'+williamsOverwhelmLabel(locale)+'</span>'))
  assert.ok(!html.includes('<img id='))
  assert.ok(html.includes('&#60;img id='))
 }
 assert.deepEqual(s,before)
})
test("omitted Williams string id 500780 uses the existing localized fallback exactly like the numeric id",()=>{
 const forId=id=>{const s=snapshot();s.schedule[0][0].omitted=[id];return freeze(s)}
 const numeric=forId(500780),string=forId("500780"),before=structuredClone([numeric,string])
 for(const locale of locales){
  assert.equal(skillName("500780",locale),"#500780",locale)
  const html=simulatorResultHtml(string,locale)
  assert.ok(html.includes('data-skill="500780">'+williamsOverwhelmLabel(locale)+"</span>"),locale+" string fallback")
  assert.ok(!html.includes("sim-unresolved-skill-id"),locale+" string id is not an unresolved label")
  assert.equal(html,simulatorResultHtml(numeric,locale),locale+" numeric/string rendering parity")
 }
 assert.deepEqual([numeric,string],before)
})
test('standard bracket labels close with exactly the missing EN/DE presentation gap, Chinese unchanged',()=>{
 assert.equal(normalizeSimulatorBracketSpacing(skillName(500770,'en'),'en'),'<color=#FFC83F>[Tactics Boost]</color> Iron Will II')
 assert.equal(normalizeSimulatorBracketSpacing(skillName(500662,'de'),'de'),'<color=#FFC83F>[Kampffähigkeitsverstärkung]</color> Hochenergie-Panzerung')
 assert.equal(normalizeSimulatorBracketSpacing(skillName(500770,'zh'),'zh'),skillName(500770,'zh'))
 assert.equal(normalizeSimulatorBracketSpacing('[Unrelated]Text','en'),'[Unrelated]Text')
 assert.equal(normalizeSimulatorBracketSpacing('[Tactics Boost] Name','en'),'[Tactics Boost] Name')
 assert.equal(normalizeSimulatorBracketSpacing('[Tactics Boost]: Name','en'),'[Tactics Boost]: Name')
 assert.equal(skillName(502190,'en'),'<color=#FFC83F>[Tactics Enhancement]</color>Shield Breaker') // dictionary not touched
})
test('mixed receipts retain named lines, trial counts and a separate unlisted warning',()=>{
 const last=freeze({engineApplied:[legacy,storm,broken,unknown],engineEffective:'v4.1'})
 const before=structuredClone(last)
 for(const locale of locales){
  const v=simulationRulePresentation(last,locale),c=copy[locale]
  assert.equal(v.hasUnlisted,true)
  assert.equal(v.showScope,true);assert.equal(v.showMessage,true);assert.equal(v.showAssumption,true)
  assert.ok(v.message.includes(c.unknown))
  assert.equal(v.sides[0].length,1);assert.equal(v.sides[1].length,1);assert.equal(v.rest.length,1)
  assert.ok(v.sides[0][0].includes(c.counts[0]));assert.ok(v.sides[1][0].includes(c.counts[1]))
  assert.ok(v.sides[0][0].includes(c.bracket[0]));assert.ok(v.sides[1][0].includes(c.bracket[1]))
  assert.ok(!JSON.stringify(v).includes('unlisted-injection'))
 }
 assert.deepEqual(last,before)
})
test('unknown-only is not no-adjustment, known-only hides warning, and global counter cannot mask an unknown',()=>{
 for(const locale of locales){
  const c=copy[locale]
  let v=simulationRulePresentation({engineApplied:[unknown,null]},locale)
  assert.deepEqual(v.sides,[[],[]]);assert.deepEqual(v.rest,[])
  assert.equal(v.showScope,false);assert.equal(v.showMessage,true);assert.ok(v.message.includes(c.unknown))
  v=simulationRulePresentation({engineApplied:[storm,broken]},locale)
  assert.equal(v.hasUnlisted,false);assert.equal(v.showScope,true);assert.equal(v.showMessage,false)
  v=simulationRulePresentation({engineApplied:[]},locale)
  assert.equal(v.hasUnlisted,false);assert.equal(v.showScope,false);assert.equal(v.showMessage,true);assert.ok(v.message.includes(c.no))
  v=simulationRulePresentation({engineApplied:[unknown],williamsExcluded:2},locale)
  assert.equal(v.hasUnlisted,true);assert.equal(v.showMessage,true);assert.equal(v.showScope,true)
  assert.deepEqual(v.rest,[simulatorEngineCopy(locale).williams])
  v=simulationRulePresentation({engineApplied:[legacy,legacy]},locale)
  assert.equal(v.hasUnlisted,false);assert.equal(v.showScope,true);assert.equal(v.showMessage,false)
  assert.equal(v.rest.length,1) // two mapped receipts described together, not a row-count heuristic
 }
 assert.equal(simulationRulePresentation({engineApplied:[unknown]},'constructor').message,
   simulationRulePresentation({engineApplied:[unknown]},'en').message)
})
test('an opening tuple whose stock equals its target is described as already on the fitted clock, not as adjusted',()=>{
 // The McGregor tuple is 1350 -> 1350 since the counter-isolated refit. The receipt stays (the
 // stock-clock-drift guard is real logic), but no schedule changes, so the copy must not claim one.
 const onFitted={side:1,slot:5,heroId:50013,skillId:501345,stockFirstMs:1350,firstMs:1350,repeatMs:1350,evidence:'saved-opening-assumption'}
 const before=structuredClone([legacy,onFitted])
 for(const locale of locales){
  const c=simulatorEngineCopy(locale)
  const adjusted=simulationRulePresentation({engineApplied:[legacy],engineEffective:'v4.1'},locale)
  assert.deepEqual(adjusted.rest,[c.applied+' A DVA.'],locale+' adjusted wording')
  const none=simulationRulePresentation({engineApplied:[onFitted],engineEffective:'v4.1'},locale)
  assert.deepEqual(none.rest,[c.already+' B McGregor.'],locale+' already-on-fitted wording')
  assert.ok(!none.rest[0].includes(c.applied),locale+' a no-op row never uses the adjusted wording')
  const both=simulationRulePresentation({engineApplied:[legacy,onFitted],engineEffective:'v4.1'},locale)
  assert.deepEqual(both.rest,[c.applied+' A DVA.',c.already+' B McGregor.'],locale+' both wordings')
 }
 assert.deepEqual([legacy,onFitted],before)
})


// Canonical e045 restored these independently guarded estimates. Preserve both
// original localized builders and their order; receipt recognition is not
// evidence of an actual-game unlock and changes no simulation behavior.
import { make,carry,identity,scalar,speed,float } from '../scripts/fixtures/gold17-support-opening.mjs'
import { read } from '../src/read.js'
import { toPlayer } from '../src/players.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { builtinModel4 } from '../src/sim4.js'
import { heroSkills } from '../src/dict/heroskills.js'
import { v41LuciusLowStarNotes,v41MurphyLowStarNotes } from '../src/sim41-basic-star-output.js'
import { isLuciusLowStarReceipt } from '../src/sim41-lucius-low-star.js'
import { isMurphyLowStarReceipt } from '../src/sim41-murphy-low-star.js'

const canonicalNormal=(side,heroId,skillId,unitIds,isReceipt)=>{
 const source=heroSkills[heroId].skills.find(s=>s.id===skillId)
 const j=side*5+2
 const bytes=make({j,heroId,unitIds,mode:8,rank:source.nr,opening:identity(1,0,0),
  hpOffset:10000000,fields:scalar(2,150),carries:carry(skillId,source.ml,1),effect:speed(float(2,1000),50015)})
 const r=read(bytes,{openingWire:true}), p=r.sides.map((_,k)=>toPlayer(r,k))
 const model={...builtinModel4,buffs:1,shields:heroId===50021?1:0,counter:0,defScale:0,scale:0,spread:0,seed:11,cap:78}
 const actual=simulate4WithEngine(...p,model,1,{engineVersion:'v4.1',trace:true,openedReports:[r,r]})
 const matches=actual.engineExperiment.applied.filter(row=>row.side===side&&isReceipt(row))
 assert.equal(matches.length,1,'canonical guarded runtime emits one real synthetic receipt per slot')
 return matches[0]
}
test('canonical Lucius and Murphy low-star receipts keep prior localized rendering order on both sides',()=>{
 for(const side of [0,1]){
  const lucius=canonicalNormal(side,50021,502142,[50006,50009,50022,50021,50014,50010,50016,50017,50014,50012],isLuciusLowStarReceipt)
  const murphy=canonicalNormal(side,50006,500642,[50009,50022,50021,50014,50010,50016,50017,50014,50012,50008],isMurphyLowStarReceipt)
  const last=freeze({engineApplied:[murphy,lucius],engineEffective:'v4.1'})
  const before=structuredClone(last)
  for(const locale of locales){
   const lines=[...v41LuciusLowStarNotes([lucius],locale),...v41MurphyLowStarNotes([murphy],locale)]
   assert.equal(lines.length,2)
   assert.ok(lines.every(line=>line.startsWith('AB'[side]+' ')))
   const expected=lines.map(line=>normalizeSimulatorBracketSpacing(line,locale).slice(2))
   const clean=simulationRulePresentation(last,locale)
   assert.equal(clean.hasUnlisted,false);assert.equal(clean.showScope,true);assert.equal(clean.showMessage,false)
   assert.deepEqual(clean.sides[side],expected)
   assert.deepEqual(clean.sides[1-side],[]);assert.deepEqual(clean.rest,[])
   const mixed=simulationRulePresentation({engineApplied:[murphy,unknown,lucius]},locale)
   assert.equal(mixed.hasUnlisted,true);assert.equal(mixed.showScope,true);assert.equal(mixed.showMessage,true)
   assert.ok(mixed.message.includes(copy[locale].unknown));assert.deepEqual(mixed.sides,clean.sides)
   const tampered=simulationRulePresentation({engineApplied:[{...murphy,damageRatioFactor:99},lucius]},locale)
   assert.equal(tampered.hasUnlisted,true)
   assert.deepEqual(tampered.sides[side],[expected[0]])
   assert.equal(tampered.showScope,true);assert.equal(tampered.showMessage,true)
  }
  assert.deepEqual(last,before)
 }
})

// WL508 — the de-gated table-only Murphy base Barrier note and its
// neighboring table-only Marshall base Command Strategy note, using actual
// invented selected results. No opened report is supplied: the 2026-12-29
// fixed-formula ruling removed the report gates of both families.
import {murphyBaseBarrierLowStarNotes as murphyBaseNotes,isMurphyBaseBarrierLowStarReceipt as isMurphyBaseEstimate} from '../src/sim41-murphy-base-barrier-low-star.js'
import {marshallBaseCommandLowStarNotes as marshallLowNotes} from '../src/sim41-marshall-base-command-low-star.js'
import {isMarshallBaseCommandLowStarReceipt as isMarshallLowEstimate} from '../src/sim41-marshall-base-command-low-star.js'
import {renderSimulatorRuleLists} from '../src/simulator-rule-notes.js'
import {esc} from '../src/format.js'
import {restoreSimulationInputs} from '../src/players.js'
const baseReceipt=(heroId,side)=>{
 const murphy=heroId===50006,skillId=murphy?500610:500810, j=side*5+2
 const unitIds=murphy?[50009,50022,50021,50008,50013,50015,50016,50007,50019,50020]:[50006,50009,50022,50021,50014,50010,50016,50017,50014,50012]
 const bytes=make({heroId,j,unitIds,rank:1,carries:carry(skillId,1,2),effect:speed(float(2,0),75750),fields:scalar(2,5)})
 const normal=read(bytes),enhanced=read(bytes,{openingWire:true}),pair=[0,1].map(s=>restoreSimulationInputs(toPlayer(normal,s),normal))
 const model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,cap:25,seed:19}
 const result=simulate4WithEngine(...pair,model,1,{engineVersion:'v4.1',trace:true,support:true})
 const actual=result.engineExperiment.applied.filter(murphy?isMurphyBaseEstimate:isMarshallLowEstimate)
 assert.equal(actual.length,1);assert.equal(actual[0].side,side);assert.equal(actual[0].reportVerified,false);return actual[0]
}
test('table-only Murphy base Barrier estimate is recognized alone and follows Marshall in aggregate in all languages',()=>{
 for(const side of [0,1]){
  const murphy=baseReceipt(50006,side),marshall=baseReceipt(50008,side),snapshot=freeze({engineApplied:[murphy,marshall]})
  for(const locale of locales){
   const want=[...marshallLowNotes([marshall],locale),...murphyBaseNotes([murphy],locale)]
   assert.equal(want.length,2)
   const expected=want.map(line=>normalizeSimulatorBracketSpacing(line,locale).slice(2))
   const single=simulationRulePresentation({engineApplied:[murphy]},locale),both=simulationRulePresentation(snapshot,locale)
   assert.deepEqual(single.sides[side],[expected[1]]);assert.equal(single.hasUnlisted,false);assert.equal(single.showMessage,false)
   assert.deepEqual(both.sides[side],expected);assert.deepEqual(both.sides[1-side],[]);assert.deepEqual(both.rest,[])
   assert.equal(both.hasUnlisted,false);assert.equal(both.showScope,true);assert.equal(both.showMessage,false)
   const mixed=simulationRulePresentation({engineApplied:[murphy,unknown,marshall]},locale)
   assert.deepEqual(mixed.sides,both.sides);assert.equal(mixed.hasUnlisted,true);assert.ok(mixed.message.includes(copy[locale].unknown))
   const invalid=simulationRulePresentation({engineApplied:[{...murphy,reportVerified:true},marshall]},locale)
   assert.equal(invalid.hasUnlisted,true);assert.deepEqual(invalid.sides[side],[expected[0]])
   assert.match(expected[1],{en:/Not report-confirmed\./,zh:/未经战报确认/,de:/Nicht durch Kampfberichte bestätigt/}[locale])
  }
 }
})
test('non-array recorded adjustments fail safe without fabricated rule lines in each locale',()=>{
 for(const locale of locales){
  for(const recorded of [false,42,'unexpected source shape',{},Object.freeze({kind:'murphy-base-barrier'})]){
   const r=simulationRulePresentation({engineApplied:recorded},locale)
   assert.equal(r.hasUnlisted,true);assert.equal(r.showMessage,true);assert.equal(r.showScope,false);assert.equal(r.showAssumption,false)
   assert.deepEqual(r.sides,[[],[]]);assert.deepEqual(r.rest,[]);assert.ok(r.message.includes(copy[locale].unknown))
  }
  for(const recorded of [null,undefined]){
   const r=simulationRulePresentation({engineApplied:recorded},locale)
   assert.equal(r.hasUnlisted,false);assert.equal(r.showScope,false);assert.ok(r.message.includes(copy[locale].no))
  }
  const withCounter=simulationRulePresentation({engineApplied:{},williamsExcluded:2},locale)
  assert.equal(withCounter.hasUnlisted,true);assert.ok(withCounter.message.includes(copy[locale].unknown))
  assert.deepEqual(withCounter.rest,[simulatorEngineCopy(locale).williams]);assert.deepEqual(withCounter.sides,[[],[]])
 }
})
test('both actual note list sites escape ordinary literal comparison and quoted text',()=>{
 for(const locale of locales){
  const columns=[{},{}],groups={querySelectorAll:()=>columns},other={}
  const note={querySelector:s=>s==='[data-sim-rule-groups]'?groups:other}
  const text=[`${locale} A & B < cap`,`${locale} B > A "quote"`,`${locale} total < rating & cap 'text'`]
  renderSimulatorRuleLists(note,{sides:[[text[0]],[text[1]]],rest:[text[2]]})
  for(const [i,target] of [...columns,other].entries())assert.equal(target.innerHTML,'<li>'+esc(text[i])+'</li>')
  assert.equal(groups.hidden,false);assert.equal(other.hidden,false)
  renderSimulatorRuleLists(note,{sides:[[],[]],rest:[]})
  assert.ok([...columns,other].every(x=>x.innerHTML===''));assert.equal(groups.hidden,true);assert.equal(other.hidden,true)
 }
})

// Actual existing cadence receipts from authored inputs, not invented
// metadata. Presentation is separate from unchanged scheduled-cast status.
import {marshallNoteCase,fionaNoteCase} from './simulator-clock-notes.fixture.mjs'
import {simulationScheduleStatus,simulationOmissionDetails} from '../src/sim41-basic-star-output.js'
import {progressEngineHtml} from '../src/simulator-progress.js'
import {gameColorText} from '../src/format.js'
import {MARSHALL_SCOPE,FIONA_SCOPE} from './wl519-r3-copy-control.mjs'
const MARSHALL_CLOCK='marshall-observed-tactic-clock',FIONA_CLOCK='fiona-tactic-recurrence'
const cadenceRows=(r,kind)=>r.engineExperiment?.applied.filter(x=>x.kind===kind)??[]
const cadenceTimes=(r,side,id)=>r.trace.filter(e=>e.side===side&&e.skillId===id).map(e=>e.t)
const clockScope={
 zh:{M:['马歇尔（阵容位置 3） · 指挥：齐攻',MARSHALL_SCOPE.zh],F:['菲欧娜 · 核爆轰炸','后续施放间隔从 10 秒缩短至 9.09 秒（开场冷却速度 +10%）','首次施放仍为 9.09 秒',FIONA_SCOPE.zh],P:[esc(MARSHALL_SCOPE.zh),esc(FIONA_SCOPE.zh),'第一次不变','施放时机']},
 en:{M:['Marshall (lineup slot 3) · Command: Full Assault',MARSHALL_SCOPE.en],F:['Fiona · Atomic Blast','Repeat interval: 10 → 9.09 seconds (+10% opening cooldown speed)','First cast unchanged at 9.09 seconds',FIONA_SCOPE.en],P:[esc(MARSHALL_SCOPE.en),esc(FIONA_SCOPE.en),'Its first cast is unchanged','is unchanged by this clock rule']},
 de:{M:['Marshall (Aufstellungsplatz 3) · Befehl: Voller Angriff',MARSHALL_SCOPE.de],F:['Fiona · Liebe macht blind','Abstand zwischen weiteren Einsätzen: 10 → 9,09 Sekunden (+10 % Abklinggeschwindigkeit zu Beginn)','Erster Einsatz unverändert nach 9,09 Sekunden',FIONA_SCOPE.de],P:[esc(MARSHALL_SCOPE.de),esc(FIONA_SCOPE.de),'Der erste Einsatz bleibt gleich','bleibt durch diese Taktik-Zeitregel unverändert']}
}
function cadencePresentation(result,side,kind,expected,clock){
 const rows=cadenceRows(result,kind);assert.equal(rows.length,Number(expected))
 if(expected){assert.equal(rows[0].side,side);assert.equal(rows[0].slot,kind===MARSHALL_CLOCK?3:1)}
 for(const locale of ['zh','en','de']){
  const terms=clockScope[locale][kind===MARSHALL_CLOCK?'M':'F'],p=simulationRulePresentation({engineApplied:result.engineExperiment?.applied??[]},locale),lines=p.sides[side].filter(x=>x.startsWith(terms[0]))
  assert.equal(lines.length,Number(expected));assert.ok(!p.sides[1-side].some(x=>x.startsWith(terms[0]))&&!p.rest.some(x=>x.includes(terms[0])))
  if(expected){
   for(const term of terms)assert.ok(lines[0].includes(term),locale+': '+term+' in '+lines[0]);assert.ok(p.showScope)
   if(kind===MARSHALL_CLOCK){const f=new Intl.NumberFormat(locale,{maximumFractionDigits:3}),sec=f.format(clock/1000),rate=f.format(clock===8450?42:41.2)
    const exact={zh:`首次施放 ${sec} 秒，后续每 ${sec} 秒一次（开场冷却速度 +${rate}%）`,en:`First cast at ${sec} s; repeats every ${sec} s (+${rate}% opening cooldown speed)`,de:`Erster Einsatz nach ${sec} s; danach alle ${sec} s (+${rate} % Abklinggeschwindigkeit zu Beginn)`}[locale];assert.ok(lines[0].includes(exact))
   }
  }
  for(const term of clockScope[locale].P)assert.ok(progressEngineHtml(locale).includes(term),locale+': retained Progress '+term)
 }
}
for(const side of [0,1])test('actual ordinary Marshall 500855 notes identify source-qualified side, position and both clock strata; stock casts stay scheduled, side '+side,()=>{
 for(const rate of [.412,.42])for(const [weapon,level,rank,expected] of [[null,30,26,true],[10,33,26,true],[20,36,26,true],[30,40,26,true],[0,30,26,false],[9,33,26,false],[20,37,26,false],[20,36,25,false]]){
  const q=marshallNoteCase(side,{weapon,level,rank,rate}),clock=rate===.412?8498:8450
  assert.deepEqual(q.v4,q.stock);assert.deepEqual(cadenceTimes(q.stock,side,500855),[8474,16948]);assert.deepEqual(cadenceTimes(q.alpha,side,500855),expected?[clock,2*clock]:[8474,16948]);cadencePresentation(q.alpha,side,MARSHALL_CLOCK,expected,clock);cadencePresentation(q.v4,side,MARSHALL_CLOCK,false)
  const old=simulationScheduleStatus(q.pair,q.v4.engineExperiment),current=simulationScheduleStatus(q.pair,q.alpha.engineExperiment)
  assert.deepEqual(current,old);assert.ok(current[side][2].scheduled);assert.ok(!current[side][2].omitted.includes(500855))
 }
})
for(const side of [0,1])test('actual Fiona 501415 notes identify repeat-only scope, known-incompatible and missing metadata; V4 and omission stay stock, side '+side,()=>{
 for(const [rank,weapon,skillLv,speed,expected] of [[26,0,30,.1,true],[undefined,0,30,.1,true],[26,undefined,31,.1,true],[26,3,31,.1,true],[26,9,33,.1,true],[25,0,30,.1,false],[26,0,31,.1,false],[26,10,30,.1,false],[26,0,30,.2,false]]){
  const q=fionaNoteCase(side,{rank,weapon,skillLv,speed});assert.deepEqual(q.v4,q.stock)
  assert.deepEqual(cadenceTimes(q.stock,side,501415),[9090,19090,29090,39090]);assert.deepEqual(cadenceTimes(q.alpha,side,501415),expected?[9090,18180,27270,36360]:[9090,19090,29090,39090]);cadencePresentation(q.alpha,side,FIONA_CLOCK,expected);cadencePresentation(q.v4,side,FIONA_CLOCK,false)
  const raw=simulationScheduleStatus(q.pair,q.alpha.engineExperiment),old=simulationScheduleStatus(q.pair,q.v4.engineExperiment);assert.deepEqual(raw,old);assert.ok(raw[side][0].scheduled);assert.ok(!raw[side][0].omitted.includes(501415));assert.ok(raw[side][0].omitted.includes(501425)&&raw[side][0].omitted.includes(501430))
  assert.deepEqual(simulationOmissionDetails(raw)[side][0].omitted,[501425]);for(const locale of ['zh','en','de']){
   const html=simulatorResultHtml({...q.alpha,schedule:raw,modelId:'fixture',seed:1397,statsHtml:''},locale,{omissionsOpen:true});assert.ok(html.includes('data-skill="501425">'+gameColorText(skillName(501425,locale))+'</span>'));assert.ok(!html.includes('data-skill="501415"')&&!html.includes('data-skill="501430"'))
  }
 }
})
test('actual cadence receipt attribution validates complete field tuple, refuses malformed/side-less and keeps unrelated warnings',()=>{
 const a=cadenceRows(marshallNoteCase(0,{weapon:10,level:33,rate:.42}).alpha,MARSHALL_CLOCK)[0],b=cadenceRows(fionaNoteCase(1,{rank:26,weapon:0}).alpha,FIONA_CLOCK)[0]
 assert.ok(a&&b);for(const locale of ['zh','en','de']){
  const both=simulationRulePresentation({engineApplied:[b,a]},locale),m=simulationRulePresentation({engineApplied:[a]},locale),f=simulationRulePresentation({engineApplied:[b]},locale)
  assert.deepEqual(both.sides,[m.sides[0],f.sides[1]]);assert.deepEqual(both.rest,[]);assert.ok(!both.hasUnlisted)
  for(const row of [{...a,side:undefined},{...a,slot:0},{...a,slot:6},{...a,rateBps:4120},{...a,clockMs:NaN},{...a,fromMs:0},{...a,heroId:50014},{...b,side:2},{...b,slot:0},{...b,firstMs:0},{...b,openingCooldownBps:2000},{...b,basis:'unknown'}]){
   const p=simulationRulePresentation({engineApplied:[row]},locale);assert.ok(p.hasUnlisted&&p.showMessage&&!p.showScope);assert.deepEqual(p.sides,[[],[]]);assert.deepEqual(p.rest,[])
   const mixed=simulationRulePresentation({engineApplied:[row,a,b]},locale);assert.ok(mixed.hasUnlisted&&mixed.showMessage);assert.deepEqual(mixed.sides,both.sides);assert.deepEqual(mixed.rest,[])
  }
 }
})

for(const side of [0,1])test('Marshall display distinguishes genuinely verified zero from ambiguous plain zero, and actual observation/carry vetoes, side '+side,()=>{
 const cases=[
  [{weapon:0,plainSource:true},false],[{weapon:null,plainSource:true},true],[{weapon:0,weaponEncoding:'duplicate'},true],[{weapon:0,weaponEncoding:'wrong-wire'},true],[{weapon:0,carryEncoding:'duplicate-level'},true],[{weapon:0,combined:true},true],[{weapon:0,plainSource:true,cloneSource:true},true],
  [{weapon:10,level:33,rate:.412},true],[{weapon:10,level:33,rate:.42},true],[{weapon:10,rate:0},false],[{weapon:10,rate:.1},false],[{weapon:10,rate:.42,duplicateSpeed:true},false],[{weapon:9},false],[{weapon:10,selectedWeapon:20},false],[{weapon:10,selectedWeapon:0},false],[{weapon:20,level:36,selectedWeapon:0,plainSource:true},false],[{weapon:20,level:36,selectedWeapon:0,rate:.412},false],[{weapon:10,slot:3},false],[{weapon:10,rank:25},false],[{weapon:10,extraCarries:[[500815,30,1]]},false]
 ]
 for(const [spec,expected] of cases){const q=marshallNoteCase(side,spec);assert.deepEqual(q.v4,q.stock);const clock=spec.rate===.412?8498:8450
  cadencePresentation(q.alpha,side,MARSHALL_CLOCK,expected,clock);cadencePresentation(q.v4,side,MARSHALL_CLOCK,false)
  // The competing tactic can alter stock scheduling; the exact top clock
  // remains compared to its original stock whenever it is scheduled.
  const ta=cadenceTimes(q.alpha,side,500855),ts=cadenceTimes(q.stock,side,500855)
  assert.deepEqual(ta,expected?[clock,2*clock]:ts,JSON.stringify(spec))
  assert.deepEqual(simulationScheduleStatus(q.pair,q.alpha.engineExperiment),simulationScheduleStatus(q.pair,q.v4.engineExperiment))
 }
})
for(const side of [0,1])test('Fiona display matches actual optional normal-family compatibility and exact single +10% observation, side '+side,()=>{
 for(const [spec,expected] of [[{rank:26,weapon:0,normalIds:[501405]},true],[{rank:26,weapon:1,normalIds:[501445]},true],[{rank:26,weapon:9,normalIds:[501445]},true],[{rank:26,weapon:0,normalIds:[501445]},false],[{rank:26,weapon:1,normalIds:[501405]},false],[{rank:26,weapon:0,normalIds:[501405,501445]},false],[{rank:26,weapon:0,normalIds:[]},true],[{rank:26,weapon:9,normalIds:[]},true],[{rank:26,weapon:0,specialist:true},false],[{rank:26,weapon:0,speed:null},false],[{rank:26,weapon:0,extraSpeed:[.1]},false],[{rank:26,weapon:0,speed:.2},false]]){
  const q=fionaNoteCase(side,spec);assert.deepEqual(q.v4,q.stock);cadencePresentation(q.alpha,side,FIONA_CLOCK,expected);cadencePresentation(q.v4,side,FIONA_CLOCK,false)
  assert.deepEqual(cadenceTimes(q.alpha,side,501415),expected?[9090,18180,27270,36360]:cadenceTimes(q.stock,side,501415))
  const a=simulationScheduleStatus(q.pair,q.alpha.engineExperiment),b=simulationScheduleStatus(q.pair,q.v4.engineExperiment);assert.deepEqual(a,b);assert.ok(a[side][0].scheduled&&!a[side][0].omitted.includes(501415));assert.ok(!simulationOmissionDetails(a)[side][0].omitted.includes(501430))
 }
})

// WL-LUCIUS-FORWARD-PATH: the no-op absorption must only swallow the exact shape the engine
// emits (3000 → 3000 on a registered EW effect/marker), never a same-value row off that shape.
import {isV41LuciusAidShieldWindow} from '../src/sim41-lucius-aid-shield-window.js'
import {simulationRulesEmptyText} from '../src/simulator-result.js'
const unlistedCopy={
 zh:'本次引擎记录了调整，但暂时没有对应的显示说明。',
 en:'The engine recorded an adjustment that this view cannot describe yet.',
 de:'Die Engine hat eine Anpassung erfasst, für die hier noch keine Beschreibung vorliegt.',
}
const aidRow={kind:'lucius-aid-shield-window',basis:'observed-nominal-lucius-aid-shield-window',heroId:50021,
 weapon:30,skillId:502190,skillLv:1,effectId:5021452,markerId:502123,fromMs:3000,toMs:3000,side:0,slot:1}
test('an exact-shape 3000 → 3000 aid receipt stays absorbed with no adjustment claim',()=>{
 assert.ok(isV41LuciusAidShieldWindow(aidRow))
 for(const locale of locales){
  const v=simulationRulePresentation(freeze({engineApplied:[aidRow],engineEffective:'v4.1'}),locale)
  assert.equal(v.hasUnlisted,false,locale)
  assert.deepEqual(v.sides,[[],[]],locale);assert.deepEqual(v.rest,[],locale)
  assert.equal(v.showScope,false,locale);assert.equal(v.showMessage,true,locale)
  assert.equal(v.message,simulationRulesEmptyText(locale,false,simulatorEngineCopy(locale).unchanged),locale)
 }
})
test('a genuine aid adjustment row 3000 → 4000 raises the unlisted warning, never silence',()=>{
 const real={...aidRow,toMs:4000}
 assert.equal(real.fromMs,3000);assert.equal(real.toMs,4000)
 for(const locale of locales){
  const v=simulationRulePresentation(freeze({engineApplied:[real],engineEffective:'v4.1'}),locale)
  assert.equal(v.hasUnlisted,true,locale)
  assert.equal(v.message,unlistedCopy[locale],locale)
  assert.equal(v.message,simulationRulesEmptyText(locale,true,''),locale)
  assert.equal(v.showMessage,true,locale);assert.equal(v.showScope,false,locale)
  assert.deepEqual(v.sides,[[],[]],locale);assert.deepEqual(v.rest,[],locale)
 }
})
test('a malformed same-value aid row is reported unlisted instead of silently swallowed',()=>{
 for(const bad of [{effectId:5021900},{markerId:502122},{effectId:5021451},{markerId:502121},{weapon:29},{skillId:502180}]){
  const row={...aidRow,...bad}
  assert.equal(row.fromMs,row.toMs,'fixture keeps the same-value shape')
  assert.equal(isV41LuciusAidShieldWindow(row),false,'fixture is off the engine-emitted shape')
  for(const locale of locales){
   const v=simulationRulePresentation(freeze({engineApplied:[row],engineEffective:'v4.1'}),locale)
   assert.equal(v.hasUnlisted,true,locale+' '+JSON.stringify(bad))
   assert.equal(v.message,unlistedCopy[locale],locale+' '+JSON.stringify(bad))
   assert.deepEqual(v.sides,[[],[]],locale);assert.deepEqual(v.rest,[],locale)
  }
 }
})
