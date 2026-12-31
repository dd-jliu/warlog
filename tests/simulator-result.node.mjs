import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SIMULATOR_BATTLE_COUNT, simulationDockText, simulationScore, simulatorResultHtml, isSimulatorOpeningClock, simulationRulesEmptyText } from '../src/simulator-result.js'

test('regular dock count and localized labels share one 500-battle batch size',()=>{
  assert.equal(SIMULATOR_BATTLE_COUNT,500)
  assert.deepEqual(simulationDockText('en',275),{run:'Run 500 battles',progress:'Simulation progress',count:'275 / 500'})
  assert.equal(simulationDockText('zh',500).run,'模拟 500 场')
  assert.equal(simulationDockText('de',500).run,'500 Kämpfe starten')
})

test('win shares and neutral draws use the returned completed total, not a 1000-run constant',()=>{
  assert.deepEqual(simulationScore([225,250,25],'en'),
    {completed:500,widths:[45,50,5],labels:['45%','50%','5%']})
  assert.deepEqual(simulationScore([1,1,2],'en'),
    {completed:4,widths:[25,25,50],labels:['25%','25%','50%']})
  assert.deepEqual(simulationScore([0,0,500],'en').widths,[0,0,100])
  const actual=simulationScore([2,247,251],'de').labels[0]
  assert.equal(actual,new Intl.NumberFormat('de',{style:'percent',maximumFractionDigits:1}).format(2/500))
})

test('result separates simulated duration, model ID, estimate caveat and experimental rules',()=>{
  const result={wins:[225,250,25],seconds:42.5,modelId:'<fit-model>',seed:1397,schedule:[[],[]],statsHtml:''}
  const en=simulatorResultHtml(result,'en')
  assert.match(en,/Trial · 500 battles/)
  assert.match(en,/Average battle duration<\/dt><dd>42\.5 s/)
  assert.match(en,/data-sim-model-id>&#60;fit-model&#62;/)
  assert.match(en,/data-sim-draw-count>25/)
  assert.match(en,/data-sim-win-count="225">A 45%/)
  assert.match(en,/class=tie style="width:5%"/)
  assert.match(en,/not actual in-game win rates/)
  assert.match(en,/data-sim-experimental-notes hidden/)
  assert.match(en,/Average of 500 battles/)
  assert.doesNotMatch(en,/1,000/)
  assert.match(simulatorResultHtml(result,'de'),/Mittlere Kampfdauer<\/dt><dd>42,5 s/)
})

test('only known opening attack receipts are described as opening rules',()=>{
  const base={side:0,slot:1,heroId:50017,skillId:501755,stockFirstMs:675,firstMs:1650,repeatMs:1350}
  const mc={...base,side:1,slot:5,heroId:50013,skillId:501345,stockFirstMs:1350,firstMs:1350}
  for(const row of [base,mc,{...base,basis:'assumed-no-opening-75650'},{...mc,evidence:'opening-speed-assumption'}])
    assert.equal(isSimulatorOpeningClock(row),true)
  for(const row of [null,{},'unknown',{...base,kind:'future-stack'},{...base,side:2},{...base,slot:0},{...mc,skillId:501755},{...base,stockFirstMs:1650},{...base,firstMs:1000},{...base,repeatMs:null}])
    assert.equal(isSimulatorOpeningClock(row),false)
})
test('unrecognized evidence is not displayed as a first-attack change or as no adjustment',()=>{
  for(const [lang,p] of [['zh',/记录了调整/],['en',/recorded an adjustment/],['de',/Anpassung erfasst/]]){
    assert.equal(simulationRulesEmptyText(lang,false,'unchanged'),'unchanged')
    assert.match(simulationRulesEmptyText(lang,true,'unchanged'),p)
    assert.doesNotMatch(simulationRulesEmptyText(lang,true,'unchanged'),/opening attack|首攻|ersten Angriff/i)
  }
})

test('the default-on buff removal is not listed among the experimental rules',()=>{
  // The rule notes are built from engine receipts only and the removal path emits none, so no
  // builder describes it. A builder that adds it to the experimental list fails here.
  const notes=readFileSync(new URL('../src/simulator-rule-notes.js',import.meta.url),'utf8')
  assert.doesNotMatch(notes,/removal|dispel/i)
  const result={wins:[225,250,25],seconds:42.5,modelId:'<fit-model>',seed:1397,schedule:[[],[]],statsHtml:'',
    removalObservation:{castsWithRemoval:30,instances:60,instancesById:{501740:30,501741:30}}}
  for(const lang of ['zh','en','de']){
    const html=simulatorResultHtml(result,lang)
    assert.match(html,/data-sim-experimental-notes hidden/)
    assert.doesNotMatch(html,/removal|dispel|移除|驱散|Entfernung/i)
  }
})
