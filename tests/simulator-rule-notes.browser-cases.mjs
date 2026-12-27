// Actual browser DOM assertions for the same presentation functions invoked by ui.js.
// No report/account/cache, no simulator execution, no network request.
import { simulatorResultHtml, normalizeSimulatorBracketSpacing } from '../src/simulator-result.js'
import { skillName } from '../src/dict/skillnames.js'
import { murphyBaseNotes } from '../src/sim41-murphy-base-barrier.js'
import { marshallLowNotes } from '../src/sim41-marshall-low-output.js'
import { renderSimulatorEngineResult, renderSimulatorRuleLists, simulatorEngineCopy } from '../src/simulator-rule-notes.js'
import { williamsOverwhelmLabel, simulationScheduleStatus } from '../src/sim41-basic-star-output.js'
import { projectV41LuciusKnightsSpirit, isLuciusKnightsSpiritReceipt, luciusKnightsSpiritNotes } from '../src/sim41-lucius-knights-spirit-ii.js'
import { projectV41TeslaChainLowStar, isTeslaChainLowStarReceipt, teslaChainLowStarNotes } from '../src/sim41-tesla-chain-low-star.js'
import { projectV41CarlieInfernoBlazeLowStar, isCarlieInfernoBlazeLowStarReceipt, carlieInfernoBlazeLowStarNotes } from '../src/sim41-carlie-inferno-blaze-low-star.js'
import { projectV41SwiftBaseWeaknessLowStar, isSwiftBaseWeaknessLowStarReceipt, swiftBaseWeaknessLowStarNotes } from '../src/sim41-swift-base-weakness-low-star.js'
import { projectV41DvaSteelBarrageLowStar, isDvaSteelBarrageLowStarReceipt, dvaSteelBarrageLowStarNotes } from '../src/sim41-dva-steel-barrage-low-star.js'
import { marshallNoteCase, fionaNoteCase } from './simulator-clock-notes.fixture.mjs'
import { progressEngineHtml } from '../src/simulator-progress.js'
import { MARSHALL_SCOPE,MARSHALL_RATE_PROGRESS,FIONA_SCOPE,MURPHY_DECLARATION,PROGRESS_WINDOWS } from './wl519-r3-copy-control.mjs'

const copy={
 zh:{unresolved:'技能名称待确认',legend:'本批模拟汇总',unknown:'记录了调整',none:'本场未触发实验规则',counts:['本批已实际缩短普攻 6 次','本批已缩短的实际普攻：17 次'],notes:['【战技强化】裂盾急攻','【战技强化】超速启动'],skills:['【战技强化】钢铁之心Ⅱ型','【战技强化】高能装甲','【战技强化】超速启动']},
 en:{unresolved:'Unresolved skill name',legend:'totals across this simulation trial',unknown:'recorded an adjustment',none:'No experimental rules applied',counts:['Actual shortened normals in this trial: 6','Actual shortened normal attacks: 17'],notes:['[Tactics Enhancement] Shield Breaker','[Tactics Boost] Overdrive'],skills:['[Tactics Boost] Iron Will II','[Tactics Boost] Power Armor','[Tactics Boost] Overdrive']},
 de:{unresolved:'Fähigkeitsname ungeklärt',legend:'Summen dieses Simulationslaufs',unknown:'Anpassung erfasst',none:'keine experimentelle Regel',counts:['Tatsächlich verkürzte Standardangriffe: 6','Tatsächlich verkürzte Normalangriffe: 17'],notes:['[Kampffähigkeitsverstärkung] Schildbrecher','[Kampffähigkeitsverstärkung] Overdrive'],skills:['[Kampffähigkeits-Verstärkung] Eiserner Wille II','[Kampffähigkeitsverstärkung] Hochenergie-Panzerung','[Kampffähigkeitsverstärkung] Overdrive']},
}
const freeze=x=>{if(x&&typeof x==='object'){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x}
const legacy={side:0,slot:1,heroId:50017,skillId:501755,stockFirstMs:675,firstMs:1650,repeatMs:1350,basis:'assumed-no-opening-75650'}
const storm={kind:'dva-storm-common-window',heroId:50017,skillId:501775,side:1,shortened:17,grants:4}
const broken={kind:'lucius-break-single-speed-window',heroId:50021,markerId:502124,weapon:30,side:0,reportVerified:false,grants:2,shortened:6}
const unknown={kind:'future-stack',side:0,payload:'<img id="unlisted-injection">'}
const murphy={kind:'murphy-base-barrier',side:0,slot:3,heroId:50006,skillId:500610,weapon:0,star:0,skillLv:1,markerId:500610,effectId:5006100,clockMs:10000,windowMs:5000,valueBps:1530,targetCount:2,sourceVersion:'1.0.328',reportVerified:false,evidence:'skill-table-estimate',awakeningProof:'matched-opened-original-zero'}
const marshall={kind:'marshall-low-team-command',side:0,slot:3,heroId:50008,skillId:500810,skillLv:1,markerId:500810,effectId:5008100,windowMs:6000,clockMs:12000,attackBps:615,sourceVersion:'1.0.328',reportVerified:false,evidence:'skill-table-estimate'}
const badId='x"><img id="unknown-injection">'
export function runSimulatorRuleRenderCases(root){
 let checks=0
 const check=(ok,name)=>{checks++;if(!ok)throw Error(name)}
 const q=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)]
 const base=freeze({wins:[225,250,25],seconds:42.5,modelId:'fixture-fit',seed:1397,statsHtml:'',
   schedule:[[{unit:{id:50007,name:'<img id="name-injection">'},slot:1,scheduled:true,
     omitted:[502080,502090,502091,500780,500770,500662,501775,888888,badId]}],[]],
   engineEffective:'v4.1',engineApplied:[legacy,storm,broken,unknown]})
 const before=JSON.stringify(base),results=[]
 // These are actual receipts from invented ordinary/selected simulations,
 // not receipt-shaped claims about unseen user/game metadata.
 const mq=marshallNoteCase(0,{weapon:10,level:33,rate:.42}),md=marshallNoteCase(0,{weapon:0,level:30,rate:.42}),fq=fionaNoteCase(1,{rank:26,weapon:0}),fd=fionaNoteCase(1,{rank:25,weapon:0})
 const clockRows=(r,kind)=>r.engineExperiment?.applied.filter(x=>x.kind===kind)??[]
 const ma=clockRows(mq.alpha,'marshall-observed-tactic-clock'),fi=clockRows(fq.alpha,'fiona-tactic-recurrence'),denied=[...clockRows(md.alpha,'marshall-observed-tactic-clock'),...clockRows(fd.alpha,'fiona-tactic-recurrence')]
 check(ma.length===1&&fi.length===1&&denied.length===0,'actual fixture receipts and stock-denied controls')
 const extraMarshall=[[{weapon:10,level:33,rate:.412},true],[{weapon:0,weaponEncoding:'duplicate'},true],[{weapon:0,weaponEncoding:'wrong-wire'},true],[{weapon:0,combined:true},true],[{weapon:0,plainSource:true,cloneSource:true},true],[{weapon:10,selectedWeapon:20},false],[{weapon:10,extraCarries:[[500815,30,1]]},false],[{weapon:10,duplicateSpeed:true},false]].map(([options,enabled])=>({fixture:marshallNoteCase(0,options),side:0,kind:'marshall-observed-tactic-clock',enabled}))
 const extraFiona=[[{weapon:0,normalIds:[501405]},true],[{weapon:1,normalIds:[501445]},true],[{weapon:9,normalIds:[501445]},true],[{weapon:1,normalIds:[501405]},false],[{weapon:0,normalIds:[501445]},false],[{weapon:0,normalIds:[501405,501445]},false],[{weapon:0,specialist:true},false],[{weapon:0,speed:null},false],[{weapon:0,extraSpeed:[.1]},false],[{weapon:0,speed:.2},false]].map(([options,enabled])=>({fixture:fionaNoteCase(1,{rank:26,...options}),side:1,kind:'fiona-tactic-recurrence',enabled}))
 const extra=[...extraMarshall,...extraFiona];check(extra.length===18&&extra.every(x=>clockRows(x.fixture.alpha,x.kind).length===Number(x.enabled)&&clockRows(x.fixture.v4,x.kind).length===0),'new actual malformed zero and incompatible carry receipts, V4 denied')
 const declaration={kind:'murphy-tactic-declaration',heroId:50006,side:0,slot:1,skillId:500655,children:[500663],parentScheduled:true,weapon:30,evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328'}
 const progressMarkers={williamsTopDefenseWindow:'williams-top-defense-window',marshallBaseAttackWindow:'marshall-base-attack-window',marshallFirstTeamAttackWindow:'marshall-first-team-attack-window'}
 const display={
  zh:{m:['马歇尔（阵容位置 3） · 指挥：齐攻','首次施放 8.45 秒，后续每 8.45 秒一次',MARSHALL_SCOPE.zh],f:['菲欧娜 · 核爆轰炸','后续施放间隔从 10 秒缩短至 9.09 秒','首次施放仍为 9.09 秒',FIONA_SCOPE.zh],omitted:'弹道升级'},
  en:{m:['Marshall (lineup slot 3) · Command: Full Assault','First cast at 8.45 s; repeats every 8.45 s',MARSHALL_SCOPE.en],f:['Fiona · Atomic Blast','Repeat interval: 10 → 9.09 seconds','First cast unchanged at 9.09 seconds',FIONA_SCOPE.en],omitted:'Ballistic Boost'},
  de:{m:['Marshall (Aufstellungsplatz 3) · Befehl: Voller Angriff','Erster Einsatz nach 8,45 s; danach alle 8,45 s',MARSHALL_SCOPE.de],f:['Fiona · Liebe macht blind','Abstand zwischen weiteren Einsätzen: 10 → 9,09 Sekunden','Erster Einsatz unverändert nach 9,09 Sekunden',FIONA_SCOPE.de],omitted:'Präzisionsmunition'}
 }
 for(const locale of ['zh','en','de']){
  const c=copy[locale]
  // Re-render the same completed result after a locale switch.
  root.innerHTML=simulatorResultHtml(base,locale,{omissionsOpen:true})
  const render=(rows,extra={})=>renderSimulatorEngineResult(root,{...base,engineApplied:rows,...extra},locale)
  render(base.engineApplied)
  check(q('[data-sim-experimental-notes]').hidden===false,locale+' alpha notes visible')
  check(q('[data-sim-rules-scope]').hidden===false&&q('[data-sim-rules-scope]').textContent.includes(c.legend),locale+' trial scope legend')
  check(q('[data-sim-rules-empty]').hidden===false&&q('[data-sim-rules-empty]').textContent.includes(c.unknown),locale+' mixed warning')
  const groups=all('[data-sim-rule-groups] ul')
  check(groups.length===2,locale+' two side columns')
  check(groups[0].textContent.includes(c.counts[0])&&groups[1].textContent.includes(c.counts[1]),locale+' actual counts kept')
  check(groups[0].textContent.includes(c.notes[0])&&groups[1].textContent.includes(c.notes[1]),locale+' note bracket spacing')
  check(q('[data-sim-rule-assumption]').hidden===false,locale+' opening assumption preserved')
  check(q('[data-sim-rules-other]').hidden===false,locale+' opening line preserved')
  check(!root.textContent.includes('unlisted-injection'),locale+' no unknown payload leaked')
  for(const id of [502080,502090,502091,888888]){
   const x=q('[data-skill="'+id+'"]')
   check(x?.textContent===c.unresolved+' #'+id,locale+' descriptive unknown '+id)
   check(x.querySelector('small.sim-unresolved-skill-id')?.textContent==='#'+id,locale+' secondary ID '+id)
  }
  check(q('[data-skill="500780"]').textContent===williamsOverwhelmLabel(locale),locale+' preserve Williams descriptive label')
  for(const [i,id] of [500770,500662,501775].entries()){
   check(q('[data-skill="'+id+'"]').textContent===c.skills[i],locale+' exact skill label '+id)
  }
  check(q('#unknown-injection')===null&&q('#name-injection')===null&&q('#unlisted-injection')===null,locale+' escaped DOM')
  const hostile=all('[data-skill]').find(x=>x.getAttribute('data-skill')===badId)
  check(hostile?.querySelector('small')?.textContent==='#'+badId,locale+' literal escaped ID')
  check(all('[data-sim-win-count]').map(x=>x.dataset.simWinCount).join(',')==='225,250',locale+' same completed score')
  // Reuse the actual node to exercise stale visibility reset.
  render([storm,broken])
  check(q('[data-sim-rules-empty]').hidden===true&&q('[data-sim-rule-assumption]').hidden===true,locale+' known-only clears obsolete warning and assumption')
  check(q('[data-sim-rule-groups]').hidden===false,locale+' known-only retains side notes')
  render([unknown])
  check(q('[data-sim-rules-empty]').hidden===false&&q('[data-sim-rules-empty]').textContent.includes(c.unknown),locale+' unknown-only warning')
  check(q('[data-sim-rules-scope]').hidden===true&&q('[data-sim-rule-groups]').hidden===true&&q('[data-sim-rules-other]').hidden===true,locale+' unknown-only no invented lines')
  render([], {})
  check(q('[data-sim-rules-empty]').hidden===false&&q('[data-sim-rules-empty]').textContent.includes(c.none),locale+' no adjustment distinct')
  render([unknown],{williamsExcluded:1})
  check(q('[data-sim-rules-empty]').hidden===false&&q('[data-sim-rules-empty]').textContent.includes(c.unknown),locale+' global counter cannot mask unknown')
  check(q('[data-sim-rules-other]').textContent===simulatorEngineCopy(locale).williams,locale+' known global counter kept')
  const expected=[...marshallLowNotes([marshall],locale,skillName),...murphyBaseNotes([murphy],locale)].map(line=>normalizeSimulatorBracketSpacing(line,locale).slice(2))
  render([murphy,marshall])
  check(expected.length===2&&JSON.stringify([...groups[0].querySelectorAll('li')].map(li=>li.textContent))===JSON.stringify(expected),locale+' Murphy base follows Marshall and both native note texts preserved')
  check(q('[data-sim-rules-empty]').hidden&&groups[1].querySelectorAll('li').length===0,locale+' both recognized, no unlisted warning')
  // No non-array payload may create a rule line. Keep the existing warning.
  for(const value of [{kind:'murphy-base-barrier'},false,'unrecognized']){
   render(value)
   check(q('[data-sim-rules-empty]').hidden===false&&q('[data-sim-rules-empty]').textContent.includes(c.unknown),locale+' non-array warning')
   check(q('[data-sim-rules-scope]').hidden&&q('[data-sim-rule-groups]').hidden&&q('[data-sim-rules-other]').hidden,locale+' non-array no fabricated notes')
  }
  // Ordinary literal comparison text must remain text at both real innerHTML sites.
  const note=q('[data-sim-experimental-notes]'),literal=[locale+' A & B < cap',locale+' B > A "quote"',locale+" total < rating & cap 'text'"]
  renderSimulatorRuleLists(note,{sides:[[literal[0]],[literal[1]]],rest:[literal[2]]})
  check(groups[0].querySelector('li')?.textContent===literal[0]&&groups[1].querySelector('li')?.textContent===literal[1],locale+' actual side list literal text')
  check(q('[data-sim-rules-other] li')?.textContent===literal[2],locale+' actual other list literal text')
  check(all('[data-sim-rule-groups] li').length===2&&all('[data-sim-rules-other] li').length===1,locale+' actual text-only list structure')
  render([unknown],{engineEffective:'v4'})
  check(q('[data-sim-experimental-notes]').hidden===true&&q('[data-sim-engine-result] b').textContent==='V4',locale+' V4 still hidden')
  // Keep the 130 incumbent assertions untouched; add side-specific actual
  // cadence receipt, rejected/malformed, omitted and default-V4 DOM controls.
  const cd=display[locale]
  render([...ma,...fi])
  check(groups[0].querySelectorAll('li').length===1&&cd.m.every(term=>groups[0].textContent.includes(term)),locale+' actual Marshall side/position/skill/cadence and conditional stage')
  check(groups[1].querySelectorAll('li').length===1&&cd.f.every(term=>groups[1].textContent.includes(term)),locale+' actual Fiona repeat-only cadence and negative guard')
  check(q('[data-sim-rules-scope]').hidden===false&&q('[data-sim-rules-other]').hidden&&q('[data-sim-rules-empty]').hidden,locale+' both actual side notes recognized without unlisted warning')
  render(denied)
  check(q('[data-sim-rule-groups]').hidden&&q('[data-sim-rules-other]').hidden&&q('[data-sim-rules-empty]').textContent.includes(c.none),locale+' stock-denied actual runs produce no positive experimental note')
  render([{...ma[0],slot:0},{...fi[0],openingCooldownBps:0}])
  check(q('[data-sim-rule-groups]').hidden&&q('[data-sim-rules-other]').hidden&&q('[data-sim-rules-empty]').textContent.includes(c.unknown),locale+' malformed actual tuple copies produce unlisted warning, no fabricated attribution')
  render([...ma,...fi,{...ma[0],side:undefined}])
  check(groups[0].querySelectorAll('li').length===1&&groups[1].querySelectorAll('li').length===1&&q('[data-sim-rules-empty]').textContent.includes(c.unknown),locale+' mixed valid and malformed keeps only genuine side notes with warning')
  for(const [fixture,result,enabled,version] of [[fq,fq.alpha,true,'v4.1'],[fd,fd.alpha,false,'v4.1'],[fq,fq.v4,false,'v4']]){
   const schedule=simulationScheduleStatus(fixture.pair,result.engineExperiment),sv={...result,modelId:'fixture-fit',seed:1397,statsHtml:'',schedule,engineEffective:version,engineApplied:result.engineExperiment?.applied??[]}
   root.innerHTML=simulatorResultHtml(sv,locale,{omissionsOpen:true});renderSimulatorEngineResult(root,sv,locale)
   check(q('[data-skill="501425"]')?.textContent===cd.omitted&&!q('[data-skill="501415"]')&&!q('[data-skill="501430"]'),locale+' actual Fiona omitted known localized and stock scheduled tactic retained '+version+' '+enabled)
   const actual=q('[data-sim-rule-groups]'),notes=q('[data-sim-experimental-notes]')
   check(enabled?!notes.hidden&&!actual.hidden&&cd.f.every(term=>actual.textContent.includes(term)):version==='v4'?notes.hidden:!notes.hidden&&actual.hidden&&q('[data-sim-rules-empty]').textContent.includes(c.none),locale+' actual Fiona supported, stock-denied and V4 visible state '+version+' '+enabled)
  }
  // Additional real synthetic cadence/omission assertions. Re-render actual
  // selected results, preserving all prior 167 checks above and below.
  for(const {fixture,side,kind,enabled} of extra){
   const renderActual=(result,version)=>{
    const schedule=simulationScheduleStatus(fixture.pair,result.engineExperiment),sv={...result,modelId:'fixture-fit',seed:1397,statsHtml:'',schedule,engineEffective:version,engineApplied:clockRows(result,kind)}
    root.innerHTML=simulatorResultHtml(sv,locale,{omissionsOpen:true});renderSimulatorEngineResult(root,sv,locale)
   }
   renderActual(fixture.v4,'v4');const before=all('[data-sim-omissions] [data-skill]').map(e=>[e.getAttribute('data-skill'),e.textContent]);renderActual(fixture.alpha,'v4.1')
   const actual=q('[data-sim-rule-groups]'),list=[...actual.querySelectorAll('ul')],scope=kind==='marshall-observed-tactic-clock'?MARSHALL_SCOPE[locale]:FIONA_SCOPE[locale]
   check(enabled?!actual.hidden&&list[side].querySelectorAll('li').length===1&&list[side].textContent.includes(scope)&&!list[1-side].querySelectorAll('li').length:actual.hidden&&q('[data-sim-rules-empty]').textContent.includes(c.none),locale+' actual new source/carry scope '+kind+' '+enabled)
   check(JSON.stringify(all('[data-sim-omissions] [data-skill]').map(e=>[e.getAttribute('data-skill'),e.textContent]))===JSON.stringify(before)&&!q('[data-skill="501415"]')&&!q('[data-skill="501430"]'),locale+' actual new receipt omission parity '+kind+' '+enabled)
  }
  root.innerHTML=simulatorResultHtml(base,locale,{omissionsOpen:true});render([], {engineEffective:'v4'})
  check(q('[data-sim-experimental-notes]').hidden===true,locale+' V4 still hidden after new actual fixtures')
  for(const parentScheduled of [true,false]){
   render([{...declaration,parentScheduled}]);const actual=q('[data-sim-rule-groups] li')
   check(actual?.textContent.endsWith(MURPHY_DECLARATION[locale][parentScheduled?0:1])&&!q('[data-sim-rules-empty]').textContent.includes('500663')&&q('[data-sim-rules-empty]').hidden&&!/<\/?color\b|\b5006(?:41|63|55)\b/i.test(actual.textContent),locale+' Murphy declared/parentless estimate not game confirmation '+parentScheduled)
  }
  for(const bad of [{evidence:'report-verified'},{reportVerified:true},{sourceVersion:'wrong'},{parentScheduled:'true'}]){
   render([{...declaration,...bad}]);check(q('[data-sim-rule-groups]').hidden&&q('[data-sim-rules-empty]').textContent.includes(c.unknown),locale+' Murphy malformed receipt remains unlisted')
  }
  render([declaration],{engineEffective:'v4'});check(q('[data-sim-experimental-notes]').hidden,locale+' Murphy V4 note hidden')
  // WL-449: an actual lower-star base Knight's Spirit receipt, projected here
  // and rendered through the same note path as a completed simulation.
  const spiritUnit={id:50021,hp:1000,attack:100,slot:1,army:'air',gorilla:false,target:true,skills:[]}
  const spiritRaw={id:50021,hp:1000,level:150,star:11,weapon:0,skills:[{skillId:502112,skillLv:5,slot:2}]}
  const projected=projectV41LuciusKnightsSpirit(spiritRaw,spiritUnit,0)
  const spirit={...projected.receipt,side:0}
  check(projected.reason===null&&isLuciusKnightsSpiritReceipt(spirit)&&projected.unit.skills.length===1,locale+' actual low-star Knight\'s Spirit projection')
  const spiritExpected=luciusKnightsSpiritNotes([spirit],locale).map(line=>normalizeSimulatorBracketSpacing(line,locale).slice(2))
  check(spiritExpected.length===1,locale+' one low-star Knight\'s Spirit note')
  render([spirit])
  const spiritList=q('[data-sim-rule-groups]')
  check(!spiritList.hidden&&JSON.stringify([...spiritList.querySelectorAll('li')].map(li=>li.textContent))===JSON.stringify(spiritExpected),locale+' actual low-star Knight\'s Spirit note text')
  check(q('[data-sim-rules-empty]').hidden===true,locale+' low-star Knight\'s Spirit receipt is recognized')
  const spiritStatus=simulationScheduleStatus([[{id:50021,skills:spiritRaw.skills}],[]],{effective:'v4.1',applied:[spirit]})
  check(spiritStatus[0][0].omitted.includes(502112)===false,locale+' projected low-star tactic is not listed as omitted')
  for(const bad of [{extraValue:0.2},{markers:[502112]},{clockMs:9090},{sourceNote:'forged'}]){
   render([{...spirit,...bad}])
   check(q('[data-sim-rule-groups]').hidden&&q('[data-sim-rules-empty]').textContent.includes(c.unknown),locale+' tampered low-star Knight\'s Spirit receipt stays unlisted')
  }
  render([spirit],{engineEffective:'v4'})
  check(q('[data-sim-experimental-notes]').hidden===true,locale+' low-star Knight\'s Spirit note hidden in V4')
  // WL-404: an actual lower-star base Lightning Chain receipt, projected here
  // and rendered through the same note path as a completed simulation.
  const chainUnit={id:50016,hp:1000,attack:100,slot:1,army:'missile',gorilla:false,target:true,skills:[]}
  const chainRaw={id:50016,hp:1000,level:150,star:16,weapon:0,skills:[{skillId:501603,skillLv:10,slot:1}]}
  const chainProjected=projectV41TeslaChainLowStar(chainRaw,chainUnit,0)
  const chain={...chainProjected.receipt,side:0}
  check(chainProjected.reason===null&&isTeslaChainLowStarReceipt(chain)&&chainProjected.unit.skills.length===1,locale+' actual low-star Lightning Chain projection')
  const chainExpected=teslaChainLowStarNotes([chain],locale).map(line=>normalizeSimulatorBracketSpacing(line,locale).slice(2))
  check(chainExpected.length===1,locale+' one low-star Lightning Chain note')
  render([chain])
  const chainList=q('[data-sim-rule-groups]')
  check(!chainList.hidden&&JSON.stringify([...chainList.querySelectorAll('li')].map(li=>li.textContent))===JSON.stringify(chainExpected),locale+' actual low-star Lightning Chain note text')
  check(q('[data-sim-rules-empty]').hidden===true,locale+' low-star Lightning Chain receipt is recognized')
  const chainStatus=simulationScheduleStatus([[{id:50016,skills:chainRaw.skills}],[]],{effective:'v4.1',applied:[chain]})
  check(chainStatus[0][0].omitted.includes(501603)===false,locale+' projected low-star normal is not listed as omitted')
  for(const bad of [{damageRatioFactor:0.99},{weapon:1},{clockMs:9090},{sourceNote:'forged'}]){
   render([{...chain,...bad}])
   check(q('[data-sim-rule-groups]').hidden&&q('[data-sim-rules-empty]').textContent.includes(c.unknown),locale+' tampered low-star Lightning Chain receipt stays unlisted')
  }
  render([chain],{engineEffective:'v4'})
  check(q('[data-sim-experimental-notes]').hidden===true,locale+' low-star Lightning Chain note hidden in V4')
  // WL-414: an actual lower-star base Inferno Blaze receipt, projected here
  // and rendered through the same note path as a completed simulation.
  const blazeUnit={id:50019,hp:1000,attack:100,slot:1,army:'air',gorilla:false,target:true,skills:[]}
  const blazeRaw={id:50019,hp:1000,level:150,star:11,weapon:0,skills:[{skillId:501912,skillLv:5,slot:2}]}
  const blazeProjected=projectV41CarlieInfernoBlazeLowStar(blazeRaw,blazeUnit,0)
  const blaze={...blazeProjected.receipt,side:0}
  check(blazeProjected.reason===null&&isCarlieInfernoBlazeLowStarReceipt(blaze)&&blazeProjected.unit.skills.length===1,locale+' actual low-star Inferno Blaze projection')
  const blazeExpected=carlieInfernoBlazeLowStarNotes([blaze],locale).map(line=>normalizeSimulatorBracketSpacing(line,locale).slice(2))
  check(blazeExpected.length===1,locale+' one low-star Inferno Blaze note')
  render([blaze])
  const blazeList=q('[data-sim-rule-groups]')
  check(!blazeList.hidden&&JSON.stringify([...blazeList.querySelectorAll('li')].map(li=>li.textContent))===JSON.stringify(blazeExpected),locale+' actual low-star Inferno Blaze note text')
  check(q('[data-sim-rules-empty]').hidden===true,locale+' low-star Inferno Blaze receipt is recognized')
  const blazeStatus=simulationScheduleStatus([[{id:50019,skills:blazeRaw.skills}],[]],{effective:'v4.1',applied:[blaze]})
  check(blazeStatus[0][0].omitted.includes(501912)===false,locale+' projected low-star tactic is not listed as omitted')
  for(const bad of [{damageRatioFactor:0.99},{weapon:10},{clockMs:9090},{sourceNote:'forged'}]){
   render([{...blaze,...bad}])
   check(q('[data-sim-rule-groups]').hidden&&q('[data-sim-rules-empty]').textContent.includes(c.unknown),locale+' tampered low-star Inferno Blaze receipt stays unlisted')
  }
  render([blaze],{engineEffective:'v4'})
  check(q('[data-sim-experimental-notes]').hidden===true,locale+' low-star Inferno Blaze note hidden in V4')
  // WL-402: an actual lower-star base Weakness Targeting receipt, projected
  // here and rendered through the same note path as a completed simulation.
  const weakUnit={id:50015,hp:1000,attack:100,slot:1,army:'missile',gorilla:false,target:true,skills:[]}
  const weakRaw={id:50015,hp:1000,level:150,star:11,weapon:0,skills:[{skillId:501512,skillLv:5,slot:2}]}
  const weakProjected=projectV41SwiftBaseWeaknessLowStar(weakRaw,weakUnit,0)
  const weak={...weakProjected.receipt,side:0}
  check(weakProjected.reason===null&&isSwiftBaseWeaknessLowStarReceipt(weak)&&weakProjected.unit.skills.length===1,locale+' actual low-star Weakness Targeting projection')
  const weakExpected=swiftBaseWeaknessLowStarNotes([weak],locale).map(line=>normalizeSimulatorBracketSpacing(line,locale).slice(2))
  check(weakExpected.length===1,locale+' one low-star Weakness Targeting note')
  render([weak])
  const weakList=q('[data-sim-rule-groups]')
  check(!weakList.hidden&&JSON.stringify([...weakList.querySelectorAll('li')].map(li=>li.textContent))===JSON.stringify(weakExpected),locale+' actual low-star Weakness Targeting note text')
  check(q('[data-sim-rules-empty]').hidden===true,locale+' low-star Weakness Targeting receipt is recognized')
  const weakStatus=simulationScheduleStatus([[{id:50015,skills:weakRaw.skills}],[]],{effective:'v4.1',applied:[weak]})
  check(weakStatus[0][0].omitted.includes(501512)===false,locale+' projected low-star tactic is not listed as omitted')
  for(const bad of [{damageRatioFactor:0.99},{weapon:10},{clockMs:9090},{sourceNote:'forged'}]){
   render([{...weak,...bad}])
   check(q('[data-sim-rule-groups]').hidden&&q('[data-sim-rules-empty]').textContent.includes(c.unknown),locale+' tampered low-star Weakness Targeting receipt stays unlisted')
  }
  render([weak],{engineEffective:'v4'})
  check(q('[data-sim-experimental-notes]').hidden===true,locale+' low-star Weakness Targeting note hidden in V4')
  // WL-409: an actual lower-star base Steel Barrage receipt, projected here
  // and rendered through the same note path as a completed simulation.
  const steelUnit={id:50017,hp:1000,attack:100,slot:1,army:'air',gorilla:false,target:true,skills:[]}
  const steelRaw={id:50017,hp:1000,level:150,star:11,weapon:0,skills:[{skillId:501712,skillLv:5,slot:2}]}
  const steelProjected=projectV41DvaSteelBarrageLowStar(steelRaw,steelUnit,0)
  const steel={...steelProjected.receipt,side:0}
  check(steelProjected.reason===null&&isDvaSteelBarrageLowStarReceipt(steel)&&steelProjected.unit.skills.length===1,locale+' actual low-star Steel Barrage projection')
  const steelExpected=dvaSteelBarrageLowStarNotes([steel],locale).map(line=>normalizeSimulatorBracketSpacing(line,locale).slice(2))
  check(steelExpected.length===1,locale+' one low-star Steel Barrage note')
  render([steel])
  const steelList=q('[data-sim-rule-groups]')
  check(!steelList.hidden&&JSON.stringify([...steelList.querySelectorAll('li')].map(li=>li.textContent))===JSON.stringify(steelExpected),locale+' actual low-star Steel Barrage note text')
  check(q('[data-sim-rules-empty]').hidden===true,locale+' low-star Steel Barrage receipt is recognized')
  const steelStatus=simulationScheduleStatus([[{id:50017,skills:steelRaw.skills}],[]],{effective:'v4.1',applied:[steel]})
  check(steelStatus[0][0].omitted.includes(501712)===false,locale+' projected low-star tactic is not listed as omitted')
  for(const bad of [{damageRatioFactor:0.99},{weapon:10},{clockMs:9090},{sourceNote:'forged'},{donorFitCasts:4},{targetCount:5}]){
   render([{...steel,...bad}])
   check(q('[data-sim-rule-groups]').hidden&&q('[data-sim-rules-empty]').textContent.includes(c.unknown),locale+' tampered low-star Steel Barrage receipt stays unlisted')
  }
  render([steel],{engineEffective:'v4'})
  check(q('[data-sim-experimental-notes]').hidden===true,locale+' low-star Steel Barrage note hidden in V4')
  root.innerHTML=progressEngineHtml(locale)
  for(const [key,marker] of Object.entries(progressMarkers)){
   const xs=all('[data-progress-'+marker+']');check(xs.length===1&&xs[0].textContent===PROGRESS_WINDOWS[key][locale]&&!/\b\d{6,7}\b/.test(xs[0].textContent),locale+' actual Progress row '+marker)
  }
  check(q('[data-progress-marshall-500855-cadence]').textContent.includes(MARSHALL_SCOPE[locale])&&q('[data-progress-marshall-500855-cadence]').textContent.includes(MARSHALL_RATE_PROGRESS[locale]),locale+' actual Progress complete Marshall scope and exact two-rate mapping')
  check(q('[data-progress-fiona-tactic-cadence]').textContent.includes(FIONA_SCOPE[locale]),locale+' actual Progress complete Fiona scope')
  results.push({locale,unknownIds:4,mixed: true,knownOnly: true,unknownOnly: true,noAdjustment: true,globalAndUnknown: true,scores:[225,250]})
 }
 check(JSON.stringify(base)===before,'render does not mutate finished result')
 return {checks,results}
}
