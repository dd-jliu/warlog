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
import {loadoutOf} from './sim4.js'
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
// explicitly an Alpha estimate. Lower-star parents use the separate table
// projection below, not this origin-bound five-star link.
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
export const swiftPursuitLink=u=>links.get(u)??lowStarLinks.get(u)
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
 }).concat(swiftLowStarNotes(xs,l))
}

// Low-star Weakness Targeting II (501550-501554): a V4.1-only table projection.
// The carried low-star parent has no measured skill-model row, so it is never
// scheduled here today. Only the declared source coefficient differs by tier.
// The shared fitted five-star median (3.2037) stays the sole anchor: the ratio
// is scaled by the declared same-level coefficient ratio
//   ((intercept + 0.05*level) * dr) / ((2.107 + 0.05*level) * 2.2)
// so the shared level term cancels and no unobserved level denominator is
// guessed. Star tiers 1/3/5 replace the damage tier (dr 1.3/1.7/2.2); they never
// sum to +220%. The five-star row is already final: 903.54% at Lv.40 already
// includes +120%, so 2.2 is never applied again to it and 501555 is not touched.
// The self ATK markers follow the current tooltip: none below two stars, +5%
// per cast from two stars, +10% from four stars, additive until battle end with
// no cap. Archive 1.0.328 gives buff rows 501512/3 and 501514/5 max_level=4.
// That conflicts with the unlimited tooltip; this Alpha estimate follows the
// tooltip per explicit ruling and keeps the four-plus tail unverified. One
// 501562 self-state write per actual linked parent dispatch, never per target;
// the 501521 mitigation marker and five-star calibrated 5% mitigation path are
// unchanged and not extended to low stars. Burn is not modeled here.
// Traceability of the low-star intercepts: the three constants used below
// (0/1-star 1.546, 2/3-star 1.609, 4/5-star 2.107) come from the block note
// Dot wrote on board task WL-385 (2026-12-23T10:05:26+00:00). That note reads
// verbatim: "source formula 0/1 star intercept1.546,2/3 1.609,4/5 2.107,
// +.05*level times star1/1.3/1.3/1.7/1.7/2.2. Lv40 five-star903.54 already
// includes bonus; no denominator to map fitted ratio to level." The repo's
// docs/GOLD17-STAR-ENHANCEMENTS.md:29 records only the five-star
// (2.107 + 0.05*L)*2.2 term. LIMITATION: this environment has no 1.0.328
// source-table archive, so these low-star intercepts have NOT been
// independently cross-checked against tables_lua's bullet_damage_rate.
const LOW_SOURCE_NOTE='WL-385 Dot board block note 2026-12-23T10:05:26+00:00: "source formula 0/1 star intercept1.546,2/3 1.609,4/5 2.107, +.05*level times star1/1.3/1.3/1.7/1.7/2.2. Lv40 five-star903.54 already includes bonus; no denominator to map fitted ratio to level." Not independently cross-checked against the 1.0.328 tables_lua bullet_damage_rate source table (archive unavailable in this environment).'
const LOW_KIND='swift-low-star-parent',STAR_GROUP=501550,STAR_SLOPE=.05,FIVE_INTERCEPT=2.107,FIVE_DR=2.2
const LOW_STARS={501550:{star:0,nr:1,ml:1,dr:1,intercept:1.546},
 501551:{star:1,nr:6,ml:1,dr:1.3,intercept:1.546},
 501552:{star:2,nr:11,ml:5,dr:1.3,intercept:1.609},
 501553:{star:3,nr:16,ml:10,dr:1.7,intercept:1.609},
 501554:{star:4,nr:21,ml:20,dr:1.7,intercept:2.107}}
const lowStarLinks=new WeakMap()
const unchangedSwift=(unit,reason)=>({unit,projected:null,reason})
const near=(a,b)=>typeof a==='number'&&typeof b==='number'&&Math.abs(a-b)<=1e-9
function declaredRow(r,id,spec){
 return r?.id===id&&r?.g===STAR_GROUP&&(r?.s??0)===spec.star&&r?.ml===spec.ml&&r?.nr===spec.nr&&
  r?.dr===spec.dr&&r?.at===1&&r?.iv===10000&&r?.cd===10000&&r?.rg===40&&r?.pr===2&&r?.dt===1&&
  r?.bf==='501520'&&r?.oc==='4'&&r?.bc==='1'&&
  !r?.na&&!r?.tt&&!r?.tp&&!r?.tg&&!r?.pv&&!r?.pp&&!r?.pc&&!r?.pn&&!r?.tc&&!r?.ob&&!r?.ap&&!r?.apt&&
  !r?.cc&&!r?.ci&&Array.isArray(r?.dp)&&r.dp.length===1&&r.dp[0]?.[0]===4.6354&&r.dp[0]?.[1]===.11
}
const fiveStarRow=def(PARENT)
const lowSourceOK=Object.entries(LOW_STARS).every(([id,spec])=>
  declaredRow(def(Number(id)),Number(id),spec))&&
 fiveStarRow?.id===PARENT&&fiveStarRow?.g===STAR_GROUP&&fiveStarRow?.s===5&&
 fiveStarRow?.ml===30&&fiveStarRow?.nr===26&&fiveStarRow?.dr===FIVE_DR&&
 fiveStarRow?.at===1&&fiveStarRow?.iv===10000&&fiveStarRow?.cd===10000&&
 fiveStarRow?.rg===40&&fiveStarRow?.pr===2&&fiveStarRow?.dt===1&&
 fiveStarRow?.bf==='501520'&&fiveStarRow?.oc==='4'&&fiveStarRow?.bc==='1'&&
 Array.isArray(fiveStarRow?.dp)&&fiveStarRow.dp.length===1&&
 fiveStarRow.dp[0]?.[0]===4.6354&&fiveStarRow.dp[0]?.[1]===.11&&
 // The declared five-star display parameter equals the raw term at both ends.
 near(FIVE_INTERCEPT*FIVE_DR+STAR_SLOPE*FIVE_DR*1,4.6354+.11*1)&&
 near(FIVE_INTERCEPT*FIVE_DR+STAR_SLOPE*FIVE_DR*40,4.6354+.11*40)

export function swiftLowStarFactor(skillId,level){
 const spec=LOW_STARS[skillId]
 if(!spec||!Number.isFinite(level)||!(level>0))return null
 const factor=((spec.intercept+STAR_SLOPE*level)*spec.dr)/((FIVE_INTERCEPT+STAR_SLOPE*level)*FIVE_DR)
 return Number.isFinite(factor)&&factor>0?factor:null
}
function openingSafeOf(rawHero,unit){
 const effects=own(rawHero,'effects')
 if(!Array.isArray(effects)||!effects.length)return false
 const rows=Array.from({length:effects.length},(_,i)=>own(effects,i))
 if(rows.some(e=>!e||typeof e!=='object'))return false
 const ids=rows.map(e=>own(e,'effectId')),values=rows.map(e=>own(e,'value'))
 if(ids.some(id=>!Number.isSafeInteger(id)||id<=0)||values.some(v=>!Number.isFinite(v)))return false
 if(ids.includes(75151))return false
 const attacks=rows.filter(e=>own(e,'effectId')===50015)
 return attacks.length===1&&Number.isFinite(unit.attack)&&unit.attack>0&&
  own(attacks[0],'value')===unit.attack
}
export function projectV41SwiftLowStar(rawHero,unit,index) {
 if(!lowSourceOK)return unchangedSwift(unit,'unverified-swift-low-star-source')
 const rawId=own(rawHero,'id'),hp=own(rawHero,'hp'),unitType=own(rawHero,'unitType')
 if(rawId!==HERO||unit?.id!==HERO||(unitType!==undefined&&unitType!==1)||unit.target===false||
    !Number.isFinite(hp)||!(hp>0)||hp!==unit.hp||!Number.isFinite(unit.attack)||!(unit.attack>0)||
    !Number.isSafeInteger(unit.slot)||unit.slot<1||unit.slot>5||unit.slot!==index+1||
    unit.army!=='missile'||unit.gorilla!==false)
  return unchangedSwift(unit,'unverified-swift-low-star-actor')
 const known=new Map((heroSkills[HERO]?.skills??[]).map(s=>[s.id,s]))
 const carried=own(rawHero,'skills')
 if(!Array.isArray(carried)||!carried.length||carried.length>64)
  return unchangedSwift(unit,'unverified-swift-low-star-carry')
 const rows=Array.from({length:carried.length},(_,i)=>{
  const s=own(carried,i)
  return s&&typeof s==='object'?{skillId:own(s,'skillId'),skillLv:own(s,'skillLv'),slot:own(s,'slot')}:null
 })
 if(rows.some(r=>!r||!known.has(r.skillId))||
    new Set(rows.map(r=>r.slot)).size!==rows.length||new Set(rows.map(r=>r.skillId)).size!==rows.length||
    rows.some(r=>!Number.isSafeInteger(r.slot)||r.slot<0||!Number.isSafeInteger(r.skillLv)||r.skillLv<1))
  return unchangedSwift(unit,'unverified-swift-low-star-carry')
 const parents=rows.filter(r=>known.get(r.skillId).g===STAR_GROUP)
 const parentRow=parents[0],spec=parents.length===1?LOW_STARS[parentRow.skillId]:null
 if(!spec||parentRow.skillId===PARENT)return unchangedSwift(unit,'missing-or-competing-swift-low-star-parent')
 if(parentRow.skillLv>spec.ml)return unchangedSwift(unit,'unverified-swift-low-star-skill-level')
 const star=own(rawHero,'star'),weapon=own(rawHero,'weapon')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedSwift(unit,'unverified-swift-low-star-rank')
 if(!Number.isSafeInteger(weapon)||weapon<10||weapon>30)
  return unchangedSwift(unit,'unverified-swift-low-star-weapon')
 if(!Array.isArray(unit.skills)||unit.skills.some(s=>{
  const k=known.get(s?.id);return s?.id===PARENT||(k&&k.g===STAR_GROUP)
 }))return unchangedSwift(unit,'swift-low-star-parent-already-scheduled')
 const stateIndex=unit.skills.findIndex(s=>s?.id===STATE),
  shotIndex=unit.skills.findIndex(s=>s?.id===SHOT)
 if(unit.skills.filter(s=>s?.id===STATE).length>1||unit.skills.filter(s=>s?.id===SHOT).length>1||
    (stateIndex<0&&shotIndex<0))return unchangedSwift(unit,'unverified-swift-low-star-components')
 const stock=(s,id)=>s?.id===id&&s.at===9090&&s.every===9090&&s.shield===null&&
  (id===STATE?s.ratio===0&&s.enemyCount===0&&s.buffs?.length===2&&s.buffs[0].id===501515&&s.buffs[1].id===501521:
   s.ratio===2.9308&&s.enemyCount===1&&s.buffs?.length===0)
 if((stateIndex>=0&&!stock(unit.skills[stateIndex],STATE))||
    (shotIndex>=0&&!stock(unit.skills[shotIndex],SHOT)))
  return unchangedSwift(unit,'unverified-swift-low-star-components')
 if(stateIndex>=0){
  const [grant,mitigation]=unit.skills[stateIndex].buffs
  if(grant.id!==501515||grant.onEnemy!==false||grant.count!==1||!(grant.selfWeight>0)||
     grant.slots?.size!==0||grant.effects?.size!==1||grant.effects.get(75151)!==.10||!(grant.every>0)||
     mitigation.id!==501521||mitigation.onEnemy!==false||mitigation.count!==1||
     !(mitigation.selfWeight>0)||mitigation.slots?.size!==0||mitigation.effects?.size!==1||
     mitigation.effects.get(76050)!==.05||!(mitigation.every>0))
   return unchangedSwift(unit,'unverified-swift-low-star-components')
 }
 const donor=loadoutOf({id:HERO,skills:[{skillId:PARENT,skillLv:30}]})[0]
 if(donor?.id!==PARENT||donor.ratio!==3.2037||donor.enemyCount!==3||donor.rule!==null||
    donor.shield!==null||donor.buffs?.length!==0||!Object.values(donor.slots??{}).some(v=>v>0)||
    !(donor.state?.dealt>0)||!(donor.state?.taken>0)||!(donor.state?.staticDealt>0)||
    !(donor.state?.countered>=0))
  return unchangedSwift(unit,'unverified-swift-low-star-donor')
 const factor=swiftLowStarFactor(parentRow.skillId,parentRow.skillLv)
 const ratio=factor===null?NaN:donor.ratio*factor
 if(!Number.isFinite(ratio)||!(ratio>0))return unchangedSwift(unit,'invalid-swift-low-star-ratio')
 // Below two stars the tooltip grants no self ATK marker: drop 501515 from the
 // projected self-state. 2/3-star replace the increment with +5%; 4-star keeps
 // the stock +10%. The 501521 mitigation write stays stock in every tier.
 const step=spec.star<2?null:spec.star<4?.05:.10
 const skills=unit.skills.map((sk,i)=>{
  if(i!==stateIndex)return sk
  const buffs=sk.buffs.map(b=>b.id!==501515?b:step===null?null:
   step===.10?b:{...b,effects:new Map([[75151,step]])}).filter(Boolean)
  return {...sk,buffs}
 })
 const clockMs=known.get(parentRow.skillId).iv
 const parentSkill={...donor,id:parentRow.skillId,at:clockMs,every:known.get(parentRow.skillId).cd,
  ratio,slots:{...donor.slots},state:{...donor.state},buffs:[],shield:null}
 const parentIndex=skills.length
 skills.push(parentSkill)
 return {unit:{...unit,skills},projected:{slot:unit.slot,skillId:parentRow.skillId,star:spec.star,
  skillLv:parentRow.skillLv,weapon,factor,ratio,donorRatio:donor.ratio,step,parentIndex,stateIndex,shotIndex,
  children:[...(stateIndex>=0?[STATE]:[]),...(shotIndex>=0?[SHOT]:[])],
  openingSafe:openingSafeOf(rawHero,unit),clockMs},reason:null}
}
function lowStarStackWriter(unit,projected,stateIndex,allUnits,side){
 if(projected.step===null||stateIndex<0||!allUnits||![0,1].includes(side)||!projected.openingSafe)return null
 const writer=unit.skills[stateIndex]?.buffs?.[0]
 if(!writer||writer.id!==501515||writer.onEnemy!==false||writer.count!==1||!(writer.selfWeight>0)||
    writer.slots?.size!==0||writer.effects?.size!==1||writer.effects.get(75151)!==projected.step)return null
 // Two live marker ids can supply 75151. The generic reader keeps one value
 // per effect id; do not silently decide how a different 75151 writer stacks.
 for(const [j,team] of allUnits().entries())for(const actor of team)for(const sk of actor.skills)for(const b of sk.buffs){
  if(b===writer||(b.onEnemy?1-j:j)!==side||!(b.id===501515||b.effects.has(75151)))continue
  if(b.slots.size||(!b.onEnemy&&actor===unit&&b.selfWeight>0))return null
 }
 return writer
}
export function finalizeV41SwiftLowStar(projected,unit,allUnits,side){
 if(!projected||!unit||unit.slot!==projected.slot)return null
 const stateIndex=projected.stateIndex
 const stack=stateIndex<0?null:lowStarStackWriter(unit,projected,stateIndex,allUnits,side)
 const children=new Set([...(stateIndex>=0?[stateIndex]:[]),
  ...(projected.shotIndex>=0?[projected.shotIndex]:[])])
 const link={parent:projected.parentIndex,children,stack,
  ...(stack&&projected.step===.05?{stackDivisor:20}:{})}
 lowStarLinks.set(unit,link)
 return {kind:LOW_KIND,side,slot:unit.slot,heroId:HERO,skillId:projected.skillId,star:projected.star,
  skillLv:projected.skillLv,weapon:projected.weapon,children:[...projected.children],parentScheduled:true,
  damageRatioFactor:projected.factor,damageRatio:projected.ratio,donorRatio:projected.donorRatio,
  clockMs:projected.clockMs,...(stack?{attackStackStep:projected.step}:{}),
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:LOW_SOURCE_NOTE}
}
export const isSwiftLowStarReceipt=x=>x?.kind===LOW_KIND&&x.heroId===HERO&&
 [0,1].includes(x.side)&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=5&&
 Object.hasOwn(LOW_STARS,x.skillId)&&LOW_STARS[x.skillId].star===x.star&&
 Number.isInteger(x.skillLv)&&x.skillLv>=1&&x.skillLv<=LOW_STARS[x.skillId].ml&&
 Number.isInteger(x.weapon)&&x.weapon>=10&&x.weapon<=30&&
 Number.isFinite(x.damageRatioFactor)&&x.damageRatioFactor>0&&
 Number.isFinite(x.damageRatio)&&x.damageRatio>0&&x.donorRatio===3.2037&&x.clockMs===10000&&
 x.parentScheduled===true&&x.evidence==='skill-table-estimate'&&x.reportVerified===false&&
 x.sourceVersion==='1.0.328'&&x.sourceNote===LOW_SOURCE_NOTE&&Array.isArray(x.children)&&x.children.length>0&&
 x.children.every(id=>id===STATE||id===SHOT)&&
 (x.attackStackStep===undefined||x.attackStackStep===.05||x.attackStackStep===.10)&&
 (x.attackStackStep===undefined||x.star>=2)&&
 (x.children.includes(STATE)||x.attackStackStep===undefined)
export function swiftLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (xs??[]).filter(isSwiftLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=Math.round(x.damageRatioFactor*10000)/100
  const head={
   en:'Star '+x.star+' tactic (skill Lv.'+x.skillLv+'): '+pct+'% of the five-star damage ratio; star tiers replace, never add (skill-table estimate).',
   de:'Taktik mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): '+pct+' % des 5-Sterne-Schadensverhältnisses; Sternstufen ersetzen, addieren nie (Schätzung aus der Skilltabelle).',
   zh:x.star+'星战技（技能等级'+x.skillLv+'）：五星伤害系数的'+pct+'%；星级层级替换而不累加（技能表估算）。'}[l]
  const stacking=x.attackStackStep!==undefined&&x.children.includes(STATE)?{
   en:' Each tactic self-grant adds '+(x.attackStackStep===.05?'5':'10')+'% ATK until battle end. Uncapped per the tooltip; more than four stacks are unverified.',
   de:' Jede Selbstvergabe der Taktik erhöht ANG bis zum Kampfende um weitere '+(x.attackStackStep===.05?'5':'10')+' %. Laut Spieltext unbegrenzt; mehr als vier Stapel sind nicht bestätigt.',
   zh:' 战技每次给自身加成时，攻击再增加'+(x.attackStackStep===.05?'5':'10')+'%，持续到战斗结束。按当前游戏说明不设上限；超过四层未经实战验证。'}[l]:''
  const none=x.star<2&&x.children.includes(STATE)?{
   en:' Below two stars no self ATK grant is scheduled (tooltip estimate).',
   de:' Unter zwei Sternen wird keine eigene ANG-Gabe eingeplant (Schätzung aus dem Spieltext).',
   zh:' 低于两星时不会产生自身攻击加成（按游戏说明估算）。'}[l]:''
  const blocked=x.star>=2&&x.children.includes(STATE)&&x.attackStackStep===undefined?{
   en:' Self ATK stacking is not applied for this opening; the stock single grant remains.',
   de:' Für diesen Start wird keine ANG-Stapelung angewendet; die einfache Gabe bleibt unverändert.',
   zh:' 本次开场未启用攻击叠加，保留单次加成。'}[l]:''
  return 'AB'[x.side]+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+stacking+none+blocked
 })
}
