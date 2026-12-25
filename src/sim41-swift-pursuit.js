// Swift's explicitly carried Winning Pursuit components share a source parent, not a clock.
// Source-estimated ordering and an optional tooltip-estimated five-star self ATK grant.
// No new direct-damage ratio, selector or Burn handling.
import {swiftStageVetoIndexes} from './sim41-swift-stage.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {heroSkills} from './dict/heroskills.js'
import {makeEwActorOrigin} from './sim41-ew-actor-origin.js'
import {skillOf} from './skillmodel.js'
import {showsSwiftOpeningTakenZero,boundSwiftOpeningAgrees} from './swift-opening-taken.js'
import {boundToOpenedSource} from './gorilla-entry-source.js'
const HERO=50015,PARENT=501555,STATE=501562,SHOT=501561,KIND='swift-pursuit-parent'
const links=new WeakMap()
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=heroSkills[HERO]?.skills??[]
const def=id=>source.find(s=>s.id===id)
const sourceOK=[STATE,SHOT].every(id=>def(id)?.g===id&&def(id)?.tt===6&&def(id)?.tp===501550&&def(id)?.tg===501550)&&
 def(STATE).at===2&&def(STATE).bf==='501515|501521'&&def(SHOT).at===1&&def(SHOT).oc==='7'&&
 def(SHOT).op==='501520'&&def(PARENT)?.g===501550&&def(PARENT)?.s===5

export const isSwiftPursuitCarry=h=>h?.id===HERO&&Number.isInteger(h.weapon)&&h.weapon>=10&&h.weapon<=30&&
 h.star===26&&Array.isArray(h.skills)&&h.skills.some(s=>s?.skillId===STATE||s?.skillId===SHOT)

// The report may omit a modeled parent; in that case no present child invents one.
// Never add an unobserved skill. Core and supplemental IDs are not inferred from list length.
function allowed(rows,ew) {
 if(!Array.isArray(rows)||!rows.length||new Set(rows.map(r=>r.slot)).size!==rows.length||
    new Set(rows.map(r=>r.skillId)).size!==rows.length)return false
 const core=[501545,PARENT,501525,501535]
 const ids=[...core,STATE,...(ew>=20?[501560]:[]),...(ew===30?[SHOT]:[])]
 return rows.every(r=>ids.includes(r.skillId)&&Number.isSafeInteger(r.slot)&&r.slot>=1&&
  (core.includes(r.skillId)?r.slot===core.indexOf(r.skillId)+1:(r.slot>=5&&r.slot<=7))&&
  Number.isSafeInteger(r.skillLv)&&r.skillLv>=1&&r.skillLv<=(core.includes(r.skillId)&&r.skillId!==501535 ? 30+Math.floor(ew/3) : def(r.skillId).ml))
}

// The negative proof must never pass the positive parent-link roster test.
export const isSwiftStageVetoCarry=h=>h?.id===HERO&&Number.isInteger(h.weapon)&&h.weapon>=0&&h.weapon<30&&
 h.star===26&&Array.isArray(h.skills)&&h.skills.some(s=>s?.skillId===SHOT||(s?.skillId===STATE&&h.weapon<10))
function vetoCarry(rows,ew){
 const core=[ew===0?501505:501545,ew<10?501515:PARENT,501525,501535]
 const extra=new Set([STATE,SHOT,...(ew>=20?[501560]:[])])
 return Array.isArray(rows)&&rows.length>0&&rows.every(r=>{
  const id=own(r,'skillId'),lv=own(r,'skillLv'),slot=own(r,'slot'),i=core.indexOf(id)
  return Number.isSafeInteger(slot)&&slot>=1&&Number.isSafeInteger(lv)&&lv>=1&&
   (i>=0 ? slot===i+1&&lv<=(i===3?1:30+Math.floor(ew/3)) : extra.has(id)&&lv===1)
 })
}
const positiveOrigin=makeEwActorOrigin({heroId:HERO,sourceOK,candidate:isSwiftPursuitCarry,allowed,
 additionalWitness:(raw,view,index,browser,participants)=>
  (browser?raw!==view:boundToOpenedSource(participants[0],raw)===true)&&showsSwiftOpeningTakenZero(raw,index)&&
  showsSwiftOpeningTakenZero(view,index)&&participants.every(p=>boundSwiftOpeningAgrees(p,index))})
const negativeOrigin=makeEwActorOrigin({heroId:HERO,sourceOK,candidate:isSwiftStageVetoCarry,allowed:vetoCarry})
export const swiftPursuitReport=positiveOrigin.attestPositive
export const swiftVetoReport=negativeOrigin.attest
export function applySwiftStageVeto(p,source,team) {
 const scope=negativeOrigin.negativeScope(p,source)
 if(!scope)return null
 const u=team[scope.slot-1]
 if(u?.id!==HERO||u.army!=='missile'||u.gorilla!==false||u.slot!==scope.slot||u.hp!==p.heroes[u.slot-1].hp)return null
 const indexes=new Set(swiftStageVetoIndexes(scope.wire.weapon,scope.wire.skillCarry,u.skills))
 if(!indexes.size)return null
 const suppressed=u.skills.filter((_,i)=>indexes.has(i)).map(s=>s.id)
 return {unit:{...u,skills:u.skills.filter((_,i)=>!indexes.has(i))},receipt:{
  kind:'swift-stage-veto',slot:u.slot,heroId:HERO,weapon:scope.ew,children:suppressed,
  evidence:'opened-exact-carry',reportVerified:false,sourceVersion:'1.0.328'}}
}
export const isSwiftStageVetoReceipt=x=>x?.kind==='swift-stage-veto'&&x.heroId===HERO&&[0,1].includes(x.side)&&
 Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&Number.isInteger(x.weapon)&&x.weapon>=0&&x.weapon<30&&
 x.evidence==='opened-exact-carry'&&x.sourceVersion==='1.0.328'&&Array.isArray(x.children)&&x.children.length>0&&
 x.children.every(id=>id===SHOT||(id===STATE&&x.weapon<10))
export function swiftStageVetoNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (xs??[]).filter(isSwiftStageVetoReceipt).map(x=>{
  const both=x.children.includes(STATE)&&x.children.includes(SHOT), shot=x.children.includes(SHOT)
  const what=({en:both?'bonus shot and self-buff':shot?'bonus shot':'self-buff',
   de:both?'Zusatzschuss und Selbstverstärkung':shot?'Zusatzschuss':'Selbstverstärkung',
   zh:both?'追加攻击和自身增益':shot?'追加攻击':'自身增益'})[l]
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+({
   zh:'此专武等级（'+x.weapon+'）尚未解锁'+what+'，本次不触发。',
   en:'Weapon Lv. '+x.weapon+': '+what+' not yet unlocked; omitted from this run.',
   de:'Waffenstufe '+x.weapon+': '+what+' noch nicht freigeschaltet und hier nicht ausgelöst.'})[l]
 })
}
// Five-star Weakness Targeting II's post-tactic ATK stack. This is a strict
// subset of the existing private parent receipt, not another clock. The current
// tooltip says unlimited; archive 1.0.328 has max_level=4, so the upper tail is
// explicitly an Alpha estimate. Lower-star parents are not scheduled here.
function stackWriter(scope,u,parent,stateIndex,allUnits,side) {
 if(parent<0||stateIndex<0||!allUnits||![0,1].includes(side))return null
 const opening=scope.wire.projection.effects
 if(!Array.isArray(opening)||opening.some(e=>e.effectId===75151))return null
 const attacks=opening.filter(e=>e.effectId===50015)
 if(attacks.length!==1||!Number.isFinite(u.attack)||!(u.attack>0)||attacks[0].value!==u.attack)return null
 const writer=u.skills[stateIndex]?.buffs?.[0]
 if(!writer||writer.id!==501515||writer.onEnemy!==false||writer.count!==1||!(writer.selfWeight>0)||
    writer.slots?.size!==0||writer.effects?.size!==1||writer.effects.get(75151)!==.10)return null
 // Two live marker ids can supply 75151. The generic reader keeps one value
 // per effect id; do not silently decide how a different 75151 writer stacks.
 // Include both teams and support; finite grant windows or observed draw order
 // are not sufficient to rule out overlap. Pure self-writes on other actors
 // cannot reach this Swift. Keep stock on a potential same-recipient overlap.
 for(const [j,team] of allUnits().entries())for(const actor of team)for(const sk of actor.skills)for(const b of sk.buffs){
  if(b===writer||(b.onEnemy?1-j:j)!==side||!(b.id===501515||b.effects.has(75151)))continue
  if(b.slots.size||(!b.onEnemy&&actor===u&&b.selfWeight>0))return null
 }
 return writer
}
// Do not identify two writers of the same stat just because their numbers match.
function mitigationWriter(scope,u,parent,stateIndex,allUnits,side){
 if(!scope.extra||parent<0||stateIndex<0||!allUnits||![0,1].includes(side)||!Object.is(u.res?.[76050],0))return null
 const w=u.skills[stateIndex]?.buffs?.[1]
 if(!w||w.id!==501521||w.onEnemy!==false||w.count!==1||!(w.selfWeight>0)||w.slots?.size!==0||
   w.effects?.size!==1||w.effects.get(76050)!==.05)return null
 for(const [j,team] of allUnits().entries())for(const actor of team)for(const sk of actor.skills)for(const b of sk.buffs){
  if(b===w||(b.onEnemy?1-j:j)!==side||!(b.id===501521||b.effects.has(76050)))continue
  if(b.slots.size||(!b.onEnemy&&actor===u&&b.selfWeight>0))return null
 }
 return w
}
export function linkSwiftPursuit(p,r,team,allUnits,side) {
 // Re-used lineups must not retain an earlier authorization after a later
 // participant/source check fails.
 if(!Array.isArray(team))return null
 for(const u of team)if(u?.id===HERO)links.delete(u)
 const scope=positiveOrigin.positiveScope(p,r)
 if(!scope)return null
 const u=team[scope.slot-1]
 if(u?.id!==HERO||u.army!=='missile'||u.gorilla!==false||u.slot!==scope.slot||u.hp!==p.heroes[u.slot-1].hp)return null
 const children=scope.ids.filter(id=>id===STATE||id===SHOT), idx=id=>u.skills.findIndex(s=>s.id===id)
 const parent=idx(PARENT),cc=children.map(idx)
 if(!cc.length||cc.some(i=>i<0)||u.skills.filter(s=>children.includes(s.id)).length!==cc.length||
    (parent>=0&&!scope.ids.includes(PARENT)))return null
 const stock=(s,id)=>s?.id===id&&s.at===9090&&s.every===9090&&s.shield===null&&
  (id===STATE?s.ratio===0&&s.enemyCount===0&&s.buffs?.length===2&&s.buffs[0].id===501515&&s.buffs[1].id===501521:
    id===SHOT?s.ratio===2.9308&&s.enemyCount===1&&s.buffs?.length===0:
    s.ratio>0&&s.enemyCount===3&&s.buffs?.length===0)
 if(!cc.every((i,k)=>stock(u.skills[i],children[k]))||(parent>=0&&!stock(u.skills[parent],PARENT)))return null
 // Private identity, not a writable property on the player or a caller-provided fixture.
 const stack=stackWriter(scope,u,parent,idx(STATE),allUnits,side)
 const mitigation=mitigationWriter(scope,u,parent,idx(STATE),allUnits,side)
 links.set(u,{parent,children:new Set(cc),stack,mitigation})
 return {kind:KIND,slot:u.slot,heroId:HERO,skillId:PARENT,weapon:scope.ew,children,parentScheduled:parent>=0,
  ...(stack?{attackStackStep:.10}:{}),...(mitigation?{selfMitigationPct:.05}:{}),evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328'}
}
// loadoutOf falls back to one when no taken-state measurement exists. That
// fallback is not evidence that the underlying skill ratio was unbuffed.
export function measuredSwiftIncoming(skill){
 const state=skillOf(skill.id)?.buffState
 return !!state&&state.n>0&&Number.isFinite(state.taken)&&state.taken>0&&state.taken===skill.state.taken
}
export const swiftPursuitLink=u=>links.get(u)
export const isSwiftPursuitReceipt=x=>x?.kind===KIND&&x.heroId===HERO&&x.skillId===PARENT&&[0,1].includes(x.side)&&
 typeof x.parentScheduled==='boolean'&&Array.isArray(x.children)&&x.children.length>0&&x.children.every(id=>id===STATE||id===SHOT)
export function swiftPursuitNotes(xs,lang) {
 const l=['en','de','zh'].includes(lang)?lang:'en'
 const label=skillName(SHOT,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
 return (xs??[]).filter(isSwiftPursuitReceipt).map(x=>{
  const msg=x.parentScheduled
   ? {en:'Carried effects wait for Swift’s own tactic instead of a separate timer (skill-table estimate).',
      de:'Mitgeführte Zusatzeffekte folgen Swifts eigener Taktik statt einem separaten Timer (Schätzung aus der Skilltabelle).',
      zh:'已携带的效果必须等本人的战技实际释放，不再独立按时触发（技能表估算）。'}[l]
   : {en:'Not scheduled: this Swift has no scheduled parent tactic (skill-table estimate).',
      de:'Nicht eingeplant: Für diesen Swift ist die auslösende Taktik nicht eingeplant (Schätzung aus der Skilltabelle).',
      zh:'未安排触发：这名斯威夫特没有已安排释放的对应战技（技能表估算）。'}[l]
  const stacking=x.attackStackStep===.10&&x.parentScheduled&&x.children.includes(STATE)?{
    en:' Each five-star tactic self-grant adds 10% ATK until battle end. Uncapped per the tooltip; more than four stacks are unverified.',
    de:' Jede Selbstvergabe der 5-Sterne-Taktik erhöht ANG bis zum Kampfende um weitere 10 %. Laut Spieltext unbegrenzt; mehr als vier Stapel sind nicht bestätigt.',
    zh:' 五星战技每次给自身加成时，攻击再增加10%，持续到战斗结束。按当前游戏说明不设上限；超过四层未经实战验证。'
   }[l]:''
  const mitigation=x.selfMitigationPct===.05&&x.parentScheduled&&x.children.includes(STATE)?{
    en:' After the first self-grant, qualifying incoming hits deal 5% less damage before shields until battle end. It does not stack (tooltip estimate).',
    de:' Ab der ersten Selbstvergabe verursachen geeignete Treffer bis Kampfende 5 % weniger Schaden vor Schilden. Nicht stapelbar (Schätzung aus dem Spieltext).',
    zh:' 首次给自身加成后，符合条件的来袭伤害在护盾吸收前减少5%，持续到战斗结束，不叠加（按游戏说明估算）。'
   }[l]:''
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+msg+stacking+mitigation
 })
}
