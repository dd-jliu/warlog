// Steel Barrage II only (EW10–29, rank26; EW20–29 requires exact Specialist carry). Pinned 1.0.328 card: one self
// 501742 layer per Aircraft hero on hit. Exact five living Aircraft makes the
// count unambiguous. Linked card 4s vs raw 5s: common window only; separated
// casts only. No pending clock rescale, guessed refresh, new grant/cast/target,
// team speed, or authorization from the independent EW30 Overdrive producer.
import {heroSkills} from './dict/heroskills.js'
import {skillOf} from './skillmodel.js'
import {skillName} from './dict/skillnames.js'
import {read,hasNoncombinedOpening,isOriginalPlayerBattle} from './read.js'
import {originalOpeningWire,originalOpeningPositiveHp} from './opening-wire.js'
import {standaloneOpeningSource,boundToOpenedSource,contradictsBoundOpening,contradictsBoundPlayerBattle} from './gorilla-entry-source.js'
import {makeEwActorOrigin} from './sim41-ew-actor-origin.js'
import {agreesExactDvaTenSourceRoster} from './sim41-dva-overdrive.js'
import {boundedSpeedClock} from './sim41-bounded-speed-clock.js'
const HERO=50017,NORMAL=501755,TACTIC=501765,MARKER=501742,KIND='dva-steel-barrage-common-window'
const FIRST=1650,BASE=1350,FAST=675,MIN=4000,RAW=5000,TACTIC_MS=9090
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const source=(id,skill)=>heroSkills[id]?.skills?.find(r=>r.id===skill)
const normal=source(HERO,NORMAL),tactic=source(HERO,TACTIC),fitted=skillOf(TACTIC),normalFit=skillOf(NORMAL)
const sourceOK=normal?.g===501750&&normal.na===1&&normal.nr===26&&normal.iv===BASE&&normal.cd===FIRST&&normalFit?.heroes?.length===1&&normalFit.heroes[0]===HERO&&normalFit.intervalMs===FAST&&
 tactic?.g===501760&&tactic.s===5&&tactic.nr===26&&tactic.ml===30&&tactic.at===1&&tactic.iv===10000&&tactic.cd===10000&&tactic.bf===String(MARKER)&&tactic.bc==='4'&&
 fitted?.heroes?.length===1&&fitted.heroes[0]===HERO&&fitted.firstCastMs===TACTIC_MS&&fitted.intervalMs===TACTIC_MS&&fitted.damageOverAttack?.median===2.5989&&
 [135,135,141,143,144].every((v,k)=>fitted.enemySlots?.[k+1]===v)&&fitted.enemySlots?.gorilla===83&&fitted.enemyTargets?.[6]===80
const core=[NORMAL,TACTIC,501725,501735,501745],fiveAircraft=new Set([50017,50018,50019,50020,50027])
const specialistIds=new Set([501780,501785])
const highBand=ew=>ew>=20&&ew<=29
// Only the two exact archived/five-star Lv1 property-only variants; none of
// their family may acquire a fitted cast. A changed definition fails only the
// new band. Never apply the property triple to already imported attributes.
function specialistSourceOK(id){
 if(!specialistIds.has(id))return false
 const d=source(HERO,id),exact={id,g:501780,...(id===501785?{s:5}:{}),ml:1,nr:1,tt:2,at:3,apt:1,iv:90000,dr:1,pr:1,fc:1,tc:'3',pp:[[75050,.075,0],[75150,.075,0],[75250,.075,0]],dp:[[.075,0]]}
 return d&&Object.keys(d).length===Object.keys(exact).length&&Object.entries(exact).every(([k,v])=>Array.isArray(v)?JSON.stringify(own(d,k))===JSON.stringify(v):Object.is(own(d,k),v))&&
  heroSkills[HERO].skills.filter(s=>s.g===501780).every(s=>skillOf(s.id)==null)
}
const compiledSpecialist=sk=>specialistIds.has(sk?.id)||source(HERO,sk?.id)?.g===501780
const compiledSpeed=teams=>teams.some(t=>t.some(u=>u.skills.some(sk=>sk.buffs?.some(b=>b.effects?.has(75650)))))
function highBandQuiet(q,caster,teams){
 if(!highBand(q.ew))return true
 try{return specialistSourceOK(q.specialistId)&&q.specialistLevel===1&&[5,6].includes(q.specialistSlot)&&
  Array.isArray(caster?.skills)&&!caster.skills.some(compiledSpecialist)&&!compiledSpeed(teams)}catch{return false}
}
export const isDvaSteelCarry=h=>own(h,'id')===HERO&&own(h,'star')===26&&Number.isSafeInteger(own(h,'weapon'))&&h.weapon>=10&&h.weapon<=29&&
 Array.isArray(own(h,'skills'))&&h.skills.some(r=>own(r,'skillId')===TACTIC)
function allowed(rows,ew){
 if(!Number.isSafeInteger(ew)||ew<10||ew>29||!Array.isArray(rows)||rows.length!==(highBand(ew)?6:5))return false
 const ids=new Set(),slots=new Set(),cap=30+Math.floor(ew/3)
 for(let k=0;k<rows.length;k++){
  const r=own(rows,k),id=own(r,'skillId'),lv=own(r,'skillLv'),slot=own(r,'slot'),i=core.indexOf(id)
  if(ids.has(id)||slots.has(slot)||!Number.isSafeInteger(lv)||lv<1)return false
  if(i<0){
   if(!highBand(ew)||!specialistSourceOK(id)||lv!==1||![5,6].includes(slot)||[...specialistIds].some(x=>ids.has(x)))return false
  }else if((highBand(ew)&&i===4?![5,6].includes(slot):slot!==i+1)||lv>(i===3?1:i===4?30:cap))return false
  ids.add(id);slots.add(slot)
 }
 return core.every(id=>ids.has(id))&&ids.size===(highBand(ew)?6:5)
}
const owner=makeEwActorOrigin({heroId:HERO,sourceOK,candidate:isDvaSteelCarry,allowed})
const offers=new WeakMap(),scopes=new WeakSet()
const fits=(p,r,view)=>!!p&&[0,1].includes(own(p,'side'))&&own(p,'reportId')===own(r,'id')&&standaloneOpeningSource(p,view,r)&&
 !contradictsBoundOpening(p,8)&&!contradictsBoundPlayerBattle(p,view,r)&&boundToOpenedSource(p,view,r)!==false
function exactOrigin(p,selected,r,view){
 return hasNoncombinedOpening(r)&&own(r,'type')===8&&own(r,'version')===8&&own(view,'type')===8&&own(view,'version')===8&&
 isOriginalPlayerBattle(view,r)&&own(p,'side')===own(selected,'side')&&[p,selected].every(q=>fits(q,r,view))&&
 agreesExactDvaTenSourceRoster({p,selected,r,view})
}
// Opaque Steel-specific source receipt. Generic all-ten corroboration is
// deliberately not an Overdrive declaration or Storm grant.
export function browserDvaSteelSource(p,view,bytes,selected=p){
 try{
  if(!view||!bytes&&!hasNoncombinedOpening(view))return null
  const r=bytes?read(bytes,{openingWire:true}):view
  if(!exactOrigin(p,selected,r,view))return null
  const token=Object.freeze({});offers.set(token,{p,selected,r,view,id:own(p,'reportId'),side:own(p,'side')});return token
 }catch{return null}
}
function origin(p,input){
 const o=offers.get(input),r=o?.r??input,view=o?.view??r,selected=o?.selected??p
 if(!p||!r||!view||(o?o.p!==p||o.id!==own(p,'reportId')||o.side!==own(p,'side'):boundToOpenedSource(p,r)!==true)||!exactOrigin(p,selected,r,view))return null
 return {p,r,view,selected}
}
const incumbent=sk=>sk?.id===TACTIC&&sk.at===TACTIC_MS&&sk.every===TACTIC_MS&&sk.ratio===2.5989&&sk.enemyCount===6&&
 [135,135,141,143,144].every((v,k)=>sk.slots?.[k+1]===v)&&Object.keys(sk.slots).length===5&&sk.gorilla===83&&sk.rule===null&&!sk.shield&&Array.isArray(sk.buffs)&&sk.buffs.length===0
export function dvaSteelScopes(pair,sources,teams){
 const out=[null,null]
 if(!sourceOK||!Array.isArray(sources)||sources.length!==2||!pair?.some(p=>p?.heroes?.some(isDvaSteelCarry))||!Array.isArray(teams)||teams.length!==2||teams.some(t=>!Array.isArray(t)||t.length!==5))return out
 try{
  const origins=pair.map((p,j)=>origin(p,sources[j]));if(origins.some(o=>!o))return out
  for(const [side,o] of origins.entries()){
   const actor=owner.positiveScope(o.p,o.r);if(!actor)continue
   const caster=teams[side][actor.slot-1],norm=caster.skills.filter(sk=>sk.id===NORMAL),casts=caster.skills.filter(sk=>sk.id===TACTIC)
   if(norm.length!==1||norm[0].at!==FIRST||norm[0].every!==BASE||casts.length!==1||!incumbent(casts[0])||
      caster.skills.filter(sk=>source(HERO,sk.id)?.na===1).length!==1||teams[side].some(u=>u.army!=='air'||!fiveAircraft.has(u.id))||new Set(teams[side].map(u=>u.id)).size!==5||
      teams.some(t=>t.some(u=>u.id===50021||u.skills.some(sk=>sk.buffs?.some(b=>b.effects?.has(75650))))))continue
   // No competing DVA/Overdrive or other known marker writer on the selected
   // actual teams. All roster source fields were independently corroborated.
   let quiet=true
   for(const [j,x] of origins.entries())for(let i=0;i<5;i++){
    const raw=x.p.heroes[i],u=teams[j][i],w=originalOpeningWire(x.r,{reportId:x.r.id,side:x.p.side,slot:i+1,heroId:raw?.id})
    const isOwner=j===side&&i===actor.slot-1
    if(!w||!raw||!u||u.id!==raw.id||u.slot!==i+1||u.target===false||u.gorilla!==false||
       originalOpeningPositiveHp(x.r,{reportId:x.r.id,side:x.p.side,slot:i+1,heroId:raw.id})!==u.hp||raw.hp!==u.hp||
       raw.id===HERO&&!isOwner||w.attackSpeed.status!=='unobserved'||raw.effects.some(e=>e.effectId===75650)||
       !raw.skills.every(r=>{const d=source(raw.id,r.skillId);return d&&(!(String(d.bf??'').split('|').some(x=>x==='501742'||x==='502124'))||isOwner&&r.skillId===TACTIC)}))quiet=false
   }
   if(!quiet)continue
   // The independently typed carried row supplies only admission identity.
   // A compiled Specialist cast or any competing speed writer vetoes the new
   // band, including a late mutation before the private run scope is consumed.
   const specialist=highBand(actor.ew)?actor.wire.skillCarry.rows.find(r=>specialistIds.has(r.skillId)):null
   const extra=specialist?{specialistId:specialist.skillId,specialistLevel:specialist.skillLv,specialistSlot:specialist.slot}:{}
   const scope=Object.freeze({side,slot:actor.slot,ew:actor.ew,...extra,normalIndex:caster.skills.indexOf(norm[0]),tacticIndex:caster.skills.indexOf(casts[0]),normal:norm[0],tactic:casts[0],prepared:Object.freeze(teams.map(t=>Object.freeze([...t])))})
   if(!highBandQuiet(scope,caster,teams))continue
   scopes.add(scope);out[side]=scope
  }
 }catch{return [null,null]}
 return out
}
function liveQuiet(st,hp,carried,at){
 const {side,slot}=st.scope
 return hp.every(t=>t.length===5&&t.every(v=>v>0))&&![...carried[side][slot-1].values()].some(b=>b.until>at&&b.effects.has(75650))
}
function withdraw(st,next){
 if(!st?.clock)return
 const due=st.clock.withdraw();if(due!==null)next[st.scope.side][st.scope.slot-1][st.scope.normalIndex]=due
}
export function makeSteelRun(inputs,units,useBuffs){
 if(!sourceOK||!useBuffs||!Array.isArray(inputs)||inputs.length!==2||units.some(t=>t.length!==5))return null
 const out=inputs.map(q=>{
  if(!scopes.has(q)||!q.prepared.every((t,j)=>t.every((u,k)=>u===units[j][k])))return null
  const u=units[q.side][q.slot-1]
  return highBandQuiet(q,u,units)&&u.skills[q.normalIndex]===q.normal&&q.normal.at===FIRST&&q.normal.every===BASE&&u.skills[q.tacticIndex]===q.tactic&&incumbent(q.tactic)?{scope:q,clock:null,last:-Infinity}:null
 })
 return out.some(Boolean)?out:null
}
export function cancelSteelTies(states,next,hp){
 if(!states)return
 const clashes=states.filter(st=>{
  const due=st?.clock?.pending?.fast;if(due===undefined)return false
  let n=0;for(const [j,team] of next.entries())for(const [k,row] of team.entries())if(hp[j][k]>0)for(const t of row)if(t===due)n++
  return n>1
 })
 for(const st of clashes)withdraw(st,next)
}
export function steelGrantHits(hits){return hits.length===5&&[1,2,3,4,5].every(slot=>hits.filter(h=>h.slot===slot&&Number.isFinite(h.damage)&&h.damage>0).length===1)}
export function settleSteel(states,{aj,ak,as,at,hits,next,hp,carried,grants,shortened}){
 if(!states)return
 const st=states[aj]
 if(st&&ak===st.scope.slot-1){
  // The actual 501765 paid hit is the only producer. A repeat beyond even
  // the longer raw source lifetime is a separated grant, never a refresh.
  if(as===st.scope.tacticIndex&&at>st.last+RAW&&!st.clock?.pending&&liveQuiet(st,hp,carried,at)&&steelGrantHits(hits)){
   st.last=at;st.clock=boundedSpeedClock(at,BASE,FAST,MIN);grants[aj]++
  }
  if(st.clock&&as===st.scope.normalIndex){
   if(st.clock.complete(at))shortened[aj]++
   if(liveQuiet(st,hp,carried,at)){
    const due=st.clock.propose(at);if(due!==null)next[aj][ak][as]=due
   }else withdraw(st,next)
  }
 }
 for(const s of states)if(s?.clock&&!liveQuiet(s,hp,carried,at))withdraw(s,next)
}
export function dvaSteelReceipt(q,grants,shortened){
 if(!scopes.has(q)||!Number.isSafeInteger(grants)||grants<=0||!Number.isSafeInteger(shortened)||shortened<0)return null
 const extra=highBand(q.ew)?{specialistId:q.specialistId,specialistLevel:q.specialistLevel,specialistSlot:q.specialistSlot}:{}
 return {kind:KIND,side:q.side,slot:q.slot,heroId:HERO,skillId:TACTIC,weapon:q.ew,...extra,stacks:5,baseRepeatMs:BASE,fastRepeatMs:FAST,minimumWindowMs:MIN,rawWindowMs:RAW,grants,shortened,evidence:'source-tooltip-estimate',reportVerified:false,sourceVersion:'1.0.328'}
}
const copy={
 en:"Source-table estimate (1.0.328; not battle-report-verified), DVA rank 26, EW Lv. 10–29 only. Matching original ordinary PvP: five distinct living regular, unawakened Lv. 31+ heroes per side at opening (positive HP), with opening identities, equipment, carries and attributes matched. DVA’s side must be exactly DVA, Schuyler, Carlie, Morrison and Gold Sarah. No Lucius on either side, no opposing DVA, no summon or extra combat unit; opening attack speed is unobserved (not verified zero), with no competing speed or marker source. Steel Barrage II must make one positive gross damage hit on each of the five enemy slots with all ten heroes alive; The clock estimate uses DVA’s five source-described self stacks, not a separately modeled buff or stack state. This rule leaves the first and already pending normal unchanged. A completed basic attack can propose its next 675 ms interval (stock 1350 ms) only if both due times are strictly before the common 4-second window expires: start before 2650 ms after the grant. All ten must remain alive at each settlement to continue. Any death, a competing active attack-speed buff on DVA or an equal-time competing live action withdraws pending shortening, restores its stock due and stops shortening from that grant. Completed shortening is still counted, even if that hit causes a death. Raw source lists 5 s; only separated grants more than 5 s apart with no pending shortened repeat, not refresh, smaller stack counts or real impact timing. Opening conditions not met retain stock timing.",
 zh:"技能表估算（1.0.328，非战报实测），仅限阶位26、专武10–29级DVA。核对未改动的原始普通PvP：双方开场各5名不同且存活的常规英雄（初始生命值大于零），均未觉醒、等级至少31，开场身份、装备、携带技能和属性一致。DVA一方必须正好为DVA、斯凯勒、卡莉、莫里森和金色萨拉；双方均无卢修斯，对方无另一名DVA，无召唤物或额外战斗单位。开场攻速未观测到（不代表已核实为零），无竞争攻速或标记来源。钢铁雨帘Ⅱ型的实际模拟伤害须对敌方5个位置各有一次正伤害（吸收前），且增益时10名英雄均存活；只用来源描述的DVA自身5层估算普攻间隔，不模拟独立增益或层数状态。首次及已排定的普攻不受本规则影响。完成一次普攻后，只有原间隔1350毫秒及缩短后675毫秒的到期时刻均严格早于4秒共同窗口结束，才可缩短下一次间隔：须在增益后2650毫秒之前开始。后续每次结算必须10名英雄均存活才可继续；任一英雄阵亡、DVA身上竞争的攻速增益已生效或存活单位有同一时刻的竞争动作，均撤回尚未释放的缩短普攻，恢复原定释放时刻，并停止此次增益继续缩短。已完成的缩短普攻仍计数，即使该攻击造成阵亡。原始表为5秒，只模拟分离的增益（间隔超过5秒且无待释放的缩短普攻），不模拟刷新、较少层数或实际命中时间。 不满足准入则沿用原模拟时序。",
 de:"Tabellenschätzung (1.0.328; nicht durch Kampfberichte bestätigt), DVA Rang 26, nur Spezialwaffe Stufe 10–29. Passende ursprüngliche reguläre PvP-Aufstellungen: je fünf verschiedene lebende reguläre, nicht erweckte Helden ab Stufe 31 bei Kampfbeginn (positive LP); Identitäten, Ausrüstung, getragene Fertigkeiten und Startwerte stimmen überein. DVAs Seite muss genau aus DVA, Schuyler, Carlie, Morrison und goldener Sarah bestehen. Auf keiner Seite Lucius, keine gegnerische DVA, keine Beschwörung oder zusätzliche Kampfeinheit. Start-Angriffstempo nicht beobachtet (kein belegter Nullwert), keine konkurrierende Tempo- oder Markerquelle. Stahlhagel II muss je einen positiven Bruttoschadenstreffer auf allen fünf Gegnerplätzen erzielen, während alle zehn Helden bei der Gewährung leben; Die Zeitschätzung nutzt fünf in der Quelle beschriebene eigene Stapel von DVA, keinen separat modellierten Bonus oder Stapelzustand. Der erste und bereits eingeplante Standardangriff bleiben unverändert. Ein abgeschlossener Standardangriff kann den nächsten Abstand auf 675 ms (bisher 1350 ms) verkürzen, wenn beide Fälligkeiten strikt vor Ablauf des gemeinsamen 4-Sekunden-Fensters liegen: Beginn vor 2650 ms nach Gewährung. Für die Fortsetzung müssen bei jeder Abrechnung alle zehn leben. Jeder Tod, ein aktiver konkurrierender Angriffstempobonus auf DVA oder eine zeitgleiche konkurrierende Aktion eines lebenden Helden zieht eine ausstehende Verkürzung zurück, stellt den ursprünglichen Termin wieder her und beendet die Verkürzung aus dieser Gewährung. Abgeschlossene Verkürzungen zählen weiter, auch wenn der Treffer einen Tod verursacht. Die Quelldaten nennen 5 s; nur getrennte Effekte im Abstand von mehr als 5 s ohne ausstehenden verkürzten Angriff, keine Erneuerung, geringeren Stapel oder tatsächlichen Trefferzeiten. Sind die Startbedingungen nicht erfüllt, bleibt das bisherige Timing erhalten."
}
const nameOf=(id,l)=>skillName(id,l).replace(/<[^>]*>/g,'').trim()
const actorLabel={en:r=>`DVA (lineup slot ${r.slot}, EW Lv. ${r.weapon})`,zh:r=>`DVA（阵容位置 ${r.slot}，专武 ${r.weapon} 级）`,de:r=>`DVA (Aufstellungsplatz ${r.slot}, Spezialwaffe Stufe ${r.weapon})`}
const admitted={
 en:r=>highBand(r.weapon)?` EW Lv. 20–29: the same original five skill families and level limits (Vortex Missile II basic attack, Steel Barrage II and Precision Upgrade in slots 1–3, each Lv. 1 to cap 30 + 1 per complete 3 weapon levels; Super Sensing Lv. 1 in slot 4; supplemental Vortex Missile II Lv. 1–30), plus exactly one original Lv. 1 ${nameOf(r.specialistId,'en')} in recorded skill slot ${r.specialistSlot} (slot 5 or 6); supplemental Vortex Missile II in the other of slots 5 and 6. The Specialist is an admission condition only; no Specialist cast or opening bonus is added here.`:" EW Lv. 10–19: exact original five-family carry, including Vortex Missile II basic attack, Steel Barrage II and Precision Upgrade in skill slots 1–3 (each Lv. 1 to cap 30 + 1 per complete 3 weapon levels), Super Sensing Lv. 1 in slot 4, supplemental Vortex Missile II Lv. 1–30 in slot 5.",
 zh:r=>highBand(r.weapon)?` 专武20–29级：保留原始五组技能及等级限制（技能槽1–3为涡流飞弹Ⅱ型普攻、钢铁雨帘Ⅱ型和武装升级，各1级至上限30＋专武等级每满3级加1；槽4为1级超级感应；附加涡流飞弹Ⅱ型1–30级），并且仅额外携带一个原始1级${nameOf(r.specialistId,'zh')}，其记录的技能槽 ${r.specialistSlot} 必须为5或6；附加涡流飞弹Ⅱ型占另一个槽。飞机专家仅用于验证准入，不在此新增专家施放或开场增益。`:" 专武10–19级：原始五组技能组合，技能槽1–3为涡流飞弹Ⅱ型普攻、钢铁雨帘Ⅱ型和武装升级（各1级至上限30＋专武等级每满3级加1），槽4为1级超级感应、槽5为1–30级附加涡流飞弹Ⅱ型。",
 de:r=>highBand(r.weapon)?` Spezialwaffe Stufe 20–29: dieselben ursprünglichen fünf Fähigkeitsfamilien und Stufenlimits (Hurrikan-Raketen II als Standardangriff, Stahlhagel II und Upgrade der Bewaffnung auf Plätzen 1–3, je Stufe 1 bis Limit 30 plus 1 je volle 3 Waffenstufen; Supersinn Stufe 1 auf Platz 4; ergänzende Hurrikan-Raketen II Stufe 1–30), zusätzlich genau ein ursprünglicher ${nameOf(r.specialistId,'de')} Stufe 1 auf erfasstem Fertigkeitsplatz ${r.specialistSlot} (Platz 5 oder 6); ergänzende Hurrikan-Raketen II auf dem anderen Platz. Der Spezialist dient nur der Zulassung; kein zusätzlicher Spezialisten-Einsatz oder Anfangsbonus.`:" Spezialwaffe Stufe 10–19: ursprüngliche fünf Fähigkeitsfamilien, Hurrikan-Raketen II als Standardangriff, Stahlhagel II und Upgrade der Bewaffnung auf Fertigkeitsplätzen 1–3 (je Stufe 1 bis Limit 30 plus 1 je volle 3 Waffenstufen), Supersinn Stufe 1 auf Platz 4 und ergänzende Hurrikan-Raketen II Stufe 1–30 auf Platz 5."
}
// Strict integer start t>grant and t+BASE<grant+MIN bound each separated
// grant to at most four completed FAST intervals. Withdrawal only reduces
// this count. Divide the safe integer aggregate by four instead of multiplying
// a potentially large grant count; this is a display validation, not a timing rule.
function validNote(r){
 return r?.kind===KIND&&r.heroId===HERO&&r.skillId===TACTIC&&r.evidence==='source-tooltip-estimate'&&r.reportVerified===false&&r.sourceVersion==='1.0.328'&&[0,1].includes(r.side)&&
  Number.isSafeInteger(r.slot)&&r.slot>=1&&r.slot<=5&&Number.isSafeInteger(r.weapon)&&r.weapon>=10&&r.weapon<=29&&r.stacks===5&&r.baseRepeatMs===BASE&&r.fastRepeatMs===FAST&&r.minimumWindowMs===MIN&&r.rawWindowMs===RAW&&
  Number.isSafeInteger(r.grants)&&r.grants>0&&Number.isSafeInteger(r.shortened)&&r.shortened>=0&&Math.ceil(r.shortened/4)<=r.grants&&
  (highBand(r.weapon)?specialistSourceOK(r.specialistId)&&r.specialistLevel===1&&[5,6].includes(r.specialistSlot):r.specialistId===undefined&&r.specialistLevel===undefined&&r.specialistSlot===undefined)
}
export function dvaSteelNotes(rows,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (rows??[]).filter(validNote)
 .map(r=>'AB'[r.side]+' '+actorLabel[l](r)+' · '+nameOf(TACTIC,l)+(l==='zh'?'：':': ')+copy[l]+admitted[l](r)+(l==='zh'?' 本批已缩短的实际普攻：'+r.shortened+' 次。':l==='de'?' Tatsächlich verkürzte Standardangriffe: '+r.shortened+'.':' Actual shortened normal attacks: '+r.shortened+'.'))
}
