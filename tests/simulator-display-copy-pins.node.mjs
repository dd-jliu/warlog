// WL-UI-GUARD: positive regression pins on the user-visible simulator copy. Every assertion here
// compares a rendered (or shipped) string against the exact reviewed sentence, in each language the
// row carries - a reverted or reworded line fails, which the repo's older "must not contain" style
// assertions never did. Covers: the damage-table note in simStats (off and Gorilla-armed), the
// Simulator assumptions paragraph and its Gorilla-armed branch sentence, their zh|en|de rows in
// src/lang.js, the simulator opts whitelist that carries chipInputNote, and the chip-receipt line
// simulationRulePresentation draws from a run's chipNote.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { simStats } from '../src/stats.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { builtinModel4 } from '../src/sim4.js'
import { simulationRulePresentation } from '../src/simulator-rule-notes.js'
import { simulatorAssumptionsHtml } from '../src/simulator-assumptions.js'

const uiSrc = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8')
const langRows = readFileSync(new URL('../src/lang.js', import.meta.url), 'utf8').split('\n')

// The damage-table note.
const NOTE_OFF = "模拟含兵力、猩猩承伤、护盾与无人机命中伤害；无人机承伤未建模"
const NOTE_ARMED_SUFFIX = "；已开启 Gorilla 施法：猩猩伤害单列，不计入无人机一栏"
const NOTE_ROW = "模拟含兵力、猩猩承伤、护盾与无人机命中伤害；无人机承伤未建模|The engine simulates the troops, the Gorilla taking damage, the shields and the hits the drone lands; the drone taking damage is not modelled|Die Simulation rechnet Truppen, den Schaden am Gorilla, die Schilde und die Treffer der Drohne mit; der Schaden an der Drohne ist nicht modelliert"
// The assumptions panel as the builder renders it: served .275, built-in .2, en, de, armed tail.
const ZH_SERVED = "每个英雄按样本池里实测的间隔，释放它携带且被样本池见过该英雄释放的技能；一次命中造成 战报里的英雄攻击 × 该技能实测的伤害/攻击 比值，再按模型的浮动比例随机变化，并按该英雄战报里的暴击率与暴击伤害暴击。目标按技能选：能解释九成以上施法的规则直接重演，其余按实测的站位权重抽取，猩猩按实测比例分摊命中。战前生命直接取战报里的值；战报没有下发生命值的英雄按 0 处理。兵种克制：坦克受到导弹的伤害减少 27.5%，导弹受到飞机的伤害减少 27.5%，飞机受到坦克的伤害减少 27.5%，其余组合不减伤。增益效果按实测重演：一次施法把它带的增益发给实测落点的单位，命中按施法者与目标当时的增益状态相对该技能实测时的状态缩放；暴击类增益与控制未重演；护盾按实测重演：一次施法把护盾发给实测落点的己方单位，命中先扣护盾再扣生命；命中再乘上承伤刻度：按目标抗性包、双方战力比与目标装备拟合的倍率，把技能表预测值校到战报实际值（实测只解释刻度方差的 16%，新战报里约四成单位落在 0.8–1.25 倍之间）；猩猩带战报里的生命与士兵入场，只承伤、不施放技能；模型包含已支持的无人机技能伤害和增益，无人机不会被选为攻击目标；样本池里没有的技能不释放；只施放一次的技能按实测时刻施放一次。胜负按剩余兵力判：单位剩余士兵按剩余生命比例折算，一方士兵全灭即判负。超过模型的时长上限仍未分胜负计平局。仅用于比较假设，不是游戏公式。"
const ZH_BUILTIN = "每个英雄按样本池里实测的间隔，释放它携带且被样本池见过该英雄释放的技能；一次命中造成 战报里的英雄攻击 × 该技能实测的伤害/攻击 比值，再按模型的浮动比例随机变化，并按该英雄战报里的暴击率与暴击伤害暴击。目标按技能选：能解释九成以上施法的规则直接重演，其余按实测的站位权重抽取，猩猩按实测比例分摊命中。战前生命直接取战报里的值；战报没有下发生命值的英雄按 0 处理。兵种克制：坦克受到导弹的伤害减少 20%，导弹受到飞机的伤害减少 20%，飞机受到坦克的伤害减少 20%，其余组合不减伤。增益效果按实测重演：一次施法把它带的增益发给实测落点的单位，命中按施法者与目标当时的增益状态相对该技能实测时的状态缩放；暴击类增益与控制未重演；护盾按实测重演：一次施法把护盾发给实测落点的己方单位，命中先扣护盾再扣生命；命中再乘上承伤刻度：按目标抗性包、双方战力比与目标装备拟合的倍率，把技能表预测值校到战报实际值（实测只解释刻度方差的 16%，新战报里约四成单位落在 0.8–1.25 倍之间）；猩猩带战报里的生命与士兵入场，只承伤、不施放技能；模型包含已支持的无人机技能伤害和增益，无人机不会被选为攻击目标；样本池里没有的技能不释放；只施放一次的技能按实测时刻施放一次。胜负按剩余兵力判：单位剩余士兵按剩余生命比例折算，一方士兵全灭即判负。超过模型的时长上限仍未分胜负计平局。仅用于比较假设，不是游戏公式。"
const EN_SERVED = "Each hero casts the skills it carries that the sample pool has seen that hero cast, each on the interval the pool measured. A hit deals the attack the report gives the hero times the damage per point of attack measured for that skill, varies by the spread of the model and crits with the crit rate and crit damage the report gives that hero. Targets follow the skill: a rule that explains 90% or more of its casts is replayed, and any other skill draws its targets from the measured slot weights, with the Gorilla taking the share of the hits the log shows. Pre-battle hit points come from the report; a hero whose report sends no hit points counts as 0. Troop counters: a tank takes 27.5% less from a missile, a missile takes 27.5% less from an aircraft, an aircraft takes 27.5% less from a tank, and every other pairing is unchanged. Buffs are replayed as measured: a cast hands the buffs it applies to the units the log shows them land on, and a hit is scaled by the buff state of its caster and its target against the state that skill was measured in. Crit buffs and control are not replayed; shields are replayed as measured: a cast hands the shield it gives to the units of its own side the log shows it land on, and a hit eats the shield before it reaches the hit points; a hit is then scaled by the damage-taken scale: a factor fitted on the resistance package of the target, the power ratio of the two sides and the gear of the target, which moves the value the skill table predicts to the value the report shows (the fit explains 16% of the variance, and about four units in ten land within 0.8 to 1.25 times on reports it never saw); the Gorilla stands on the field with the hit points and the soldiers the report gives it and only takes damage, it casts nothing; the model includes damage and buffs from supported drone skills, but the drone cannot be targeted; a skill the pool has never seen is not cast, and a skill that is cast once goes off once, at the moment the log shows. The winner is the side with troops left: a unit keeps the share of its soldiers its remaining hit points allow, and a side with no soldiers left has lost. A fight still undecided after the time limit of the model is a draw. Experimental rules only."
const DE_SERVED = "Jeder Held setzt die Fähigkeiten ein, die er trägt und die der Sample-Pool bei diesem Helden gesehen hat, jeweils im gemessenen Intervall. Ein Treffer verursacht den Angriffswert des Helden aus dem Bericht mal dem für diese Fähigkeit gemessenen Schaden pro Angriffspunkt, schwankt um die Streuung des Modells und kritisiert mit Krit-Quote und Krit-Schaden aus dem Bericht. Ziele folgen der Fähigkeit: eine Regel, die 90% oder mehr der Einsätze erklärt, wird nachgespielt, jede andere Fähigkeit zieht ihre Ziele aus den gemessenen Platzgewichten, wobei der Gorilla den Anteil der Treffer abbekommt, den das Protokoll zeigt. LP vor dem Kampf stammen aus dem Bericht; ein Held ohne LP im Bericht zählt 0. Truppengattungen: ein Panzer nimmt 27,5% weniger Schaden von Raketen, eine Rakete 27,5% weniger von Flugzeugen, ein Flugzeug 27,5% weniger von Panzern, jede andere Paarung bleibt unverändert. Buffs werden wie gemessen nachgespielt: Ein Einsatz gibt die Buffs, die er anwendet, an die Einheiten weiter, auf denen sie im Protokoll landen, und ein Treffer wird mit dem Buff-Zustand von Angreifer und Ziel relativ zum Zustand skaliert, in dem diese Fähigkeit gemessen wurde. Krit-Buffs und Kontrolle werden nicht nachgespielt; Schilde werden wie gemessen nachgespielt: Ein Einsatz gibt den Schild an die Einheiten der eigenen Seite weiter, auf denen er im Protokoll landet, und ein Treffer zehrt zuerst am Schild, bevor er die LP erreicht; ein Treffer wird danach mit dem Schadensfaktor skaliert: einem auf das Widerstandspaket des Ziels, das Kräfteverhältnis beider Seiten und die Ausrüstung des Ziels gefitteten Faktor, der den von der Fähigkeitstabelle vorhergesagten Wert auf den Wert des Berichts bringt (der Fit erklärt 16% der Varianz, und rund vier von zehn Einheiten liegen bei neuen Berichten innerhalb von 0,8 bis 1,25); der Gorilla steht mit den LP und den Soldaten aus dem Bericht auf dem Feld und nimmt nur Schaden, er setzt keine Fähigkeit ein; das Modell berücksichtigt Schaden und Buffs unterstützter Drohnenfähigkeiten, aber die Drohne kann nicht als Ziel gewählt werden; eine Fähigkeit, die der Pool nie gesehen hat, wird nicht eingesetzt, und eine Fähigkeit, die einmal eingesetzt wird, geht einmal im gemessenen Moment los. Es gewinnt die Seite, die noch Truppen hat: eine Einheit behält so viele Soldaten, wie ihre verbleibenden LP erlauben, und eine Seite ohne Soldaten hat verloren. Ein nach dem Zeitlimit des Modells unentschiedener Kampf ist ein Unentschieden. Experimentelle Regeln."
const ARMED_TAIL = "本次已开启 Gorilla 施法（实验）：猩猩按实测比例施放 Riot Shot，伤害在伤害表里单列、不计入无人机一栏；其命中会改变战斗进程。"
// The chip-receipt line each language draws when a run reports carried chips.
const CHIPS_LINE = { zh: "本模型未计入芯片技能伤害。", en: "This model leaves chip skill damage out.", de: "Dieses Modell rechnet den Schaden von Chip-Fähigkeiten nicht ein." }

const sides = [
  { name: 'Left', heroes: [] },
  { name: 'Right', heroes: [] },
]
const sim = (extra = {}) => ({ damage: [[], []], taken: [[], []], takenSupport: [0, 0], damageSupport: [0, 0], ...extra })
const drawnNote = html => {
  const all = [...html.matchAll(/<small class=gs-note>([^<]*)<\/small>/g)].map(m => m[1])
  assert.equal(all.length, 1, 'note count: ' + all.join(' || '))
  return all[0]
}

test('the damage-table note renders the reviewed sentence verbatim, off and Gorilla-armed', () => {
  assert.equal(drawnNote(simStats(sides, sim())), NOTE_OFF)
  assert.equal(drawnNote(simStats(sides, sim({ damageGorilla: [0, 0] }))), NOTE_OFF + NOTE_ARMED_SUFFIX)
  // A falsy damageGorilla is off, not the armed sentence with zeros.
  for (const off of [null, undefined, false]) assert.equal(drawnNote(simStats(sides, sim({ damageGorilla: off }))), NOTE_OFF, String(off))
})

test('the damage-table note row carries exact en and de translations', () => {
  assert.ok(langRows.includes(NOTE_ROW), 'no exact zh|en|de row for the note')
})

test('the assumptions panel renders the reviewed sentence from the model in force: served .275 draws 27.5%, built-in .2 draws 20%', () => {
  const para = (c, armed, open, l) => simulatorAssumptionsHtml(c, armed, open, l).match(/<p>([\s\S]*)<\/p>/)[1]
  assert.equal(para(0.275, false, false, 'zh'), ZH_SERVED)
  assert.equal(para(0.2, false, false, 'zh'), ZH_BUILTIN)
  assert.equal(para(0.275, false, false, 'en'), EN_SERVED)
  assert.equal(para(0.275, false, false, 'de'), DE_SERVED)
  // an unknown language falls back to en; the page never draws a half-translated panel.
  assert.equal(para(0.275, false, false, 'fr'), EN_SERVED)
  // the counter is the engine's own cut: clamped, never NaN, percent with de's comma.
  assert.ok(para(5, false, false, 'zh').split('伤害减少 100%，').length - 1 === 3, 'counter not clamped to 1')
  assert.ok(para(undefined, false, false, 'zh').split('伤害减少 0%，').length - 1 === 3, 'a missing counter is not 0%')
  assert.ok(para(0.275, false, false, 'de').split('27,5%').length - 1 === 3, 'de decimal comma')
  for (const clause of [
    '兵种克制：坦克受到导弹的伤害减少 27.5%，导弹受到飞机的伤害减少 27.5%，飞机受到坦克的伤害减少 27.5%，其余组合不减伤。',
    '模型包含已支持的无人机技能伤害和增益，无人机不会被选为攻击目标',
    '伤害在伤害表里单列、不计入无人机一栏',
  ]) assert.equal(para(0.275, true, false, 'zh').split(clause).length - 1, 1, 'clause count: ' + clause)
})

test('the Simulator draws the panel through the model, and the armed tail is exact', () => {
  assert.ok(uiSrc.includes("${" + 'simulatorAssumptionsHtml(model.counter,gorillaCastOn,assumptionsOpen,language)' + "}"),
    'the panel is not drawn from model.counter')
  const open = simulatorAssumptionsHtml(0.275, false, true, 'zh')
  assert.match(open, /^<details class=sim-assumptions open><summary>试算假设与限制<\/summary>/)
  const armedPara = simulatorAssumptionsHtml(0.275, true, false, 'zh').match(/<p>([\s\S]*)<\/p>/)[1]
  assert.ok(armedPara.endsWith(ARMED_TAIL), 'armed tail drift: ' + armedPara.slice(-60))
  assert.equal(armedPara.split('本次已开启 Gorilla 施法').length - 1, 1)
})

test('the simulator passes chipInputNote through the opts whitelist', () => {
  const call = uiSrc.match(/simulate4AsyncWithEngine\(sides\[0\],sides\[1\],runModel,SIMULATOR_BATTLE_COUNT,\{[^]*?\},\{/)
  assert.ok(call, 'simulator engine call not found')
  assert.ok(call[0].includes('droneInputNote:true,chipInputNote:true'), 'chipInputNote is not whitelisted: ' + call[0].slice(0, 120))
})

test('chipInputNote:true answers with the receipt and the line renders in three languages', () => {
  const side = () => ({ heroes: Array.from({ length: 5 }, (_, i) => ({ id: 50006 + i, hp: 1e7, soldiers: 100, gear: [], skills: [] })) })
  const model = { ...builtinModel4, cap: 10, seed: 1397 }
  const off = simulate4WithEngine(side(), side(), model, 1, { taken: true, support: true })
  assert.equal(Object.hasOwn(off, 'chipNote'), false)
  const on = simulate4WithEngine(side(), side(), model, 1, { taken: true, support: true, chipInputNote: true })
  assert.equal(Object.hasOwn(on, 'chipNote'), true, 'the engine ignored chipInputNote')
  assert.equal(on.chipNote.length, 2)
  for (const language of ['zh', 'en', 'de']) {
    const withChips = simulationRulePresentation({ engineApplied: [], chipNote: [{ carried: 1 }, { carried: 0 }] }, language)
    assert.ok(withChips.rest.includes(CHIPS_LINE[language]), language + ': ' + withChips.rest.join(' | '))
    const noChips = simulationRulePresentation({ engineApplied: [] }, language)
    assert.ok(!noChips.rest.includes(CHIPS_LINE[language]), language + ': off drew the chip line')
  }
})
