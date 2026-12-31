// WL497: only an existing, retained Counter Defense II numerical write.
// This is an explicitly nominal skill-table estimate, not measured game mitigation.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {skillName} from './dict/skillnames.js'
import {weaponSkillCaps} from './dict/weaponcaps.js'
import {castIntervalOf} from './castinterval.js'
import {skillOf,durationFamilyFits,durationFamilyHas} from './skillmodel.js'
import {heroArmy} from './lookup.js'
import {supportOf} from './sim4.js'
import {originalOpeningWire} from './opening-wire.js'
import {makeEwActorOrigin} from './sim41-ew-actor-origin.js'

const HERO=50022, CAST=502255, PASSIVE=502265, MARKER=502225, STAT=76050
// STOCK_MS is the fitted 502225 lifetime: the median of the 7000 + 60 x level family the pool
// shows (8980 / 9040 / 9160 / 9220 / 9400), which is the 37-level value the fitted 13.7% names.
const STOCK_BPS=1370, STOCK_MS=9220, AMOUNT='adam-ew-mitigation-amount', WINDOW='adam-ew-mitigation-window'
const levels=new Set([26,33,36,37,40]), nominalBps=l=>1000+10*l, nominalMs=l=>7000+60*l
const def=id=>heroSkills[HERO]?.skills?.find(r=>r.id===id)
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const data=(o,k)=>!(k in o)||Object.hasOwn(Object.getOwnPropertyDescriptor(o,k)??{},'value')
const optional=(o,k,v)=>data(o,k)&&(!(k in o)||Object.is(own(o,k),v))
const typed=(f,n)=>f?.status==='present'&&Object.is(f.value,n)
const absentOrZero=f=>f?.status==='absent'||typed(f,0)
const slot=n=>Number.isSafeInteger(n)&&n>=1&&n<=5
const cap=ew=>Number.isSafeInteger(ew)&&ew>=10&&ew<=30&&weaponSkillCaps[ew]===30+Math.floor(ew/3)?weaponSkillCaps[ew]:null
const legal=(ew,lv)=>cap(ew)!==null&&levels.has(lv)&&lv<=cap(ew)
const exactMap=(m,entries)=>m instanceof Map&&m.size===entries.length&&entries.every(([k,v])=>m.get(k)===v)
const pair=(a,x,y)=>Array.isArray(a)&&a.length===2&&a[0]===x&&a[1]===y
function sourceShared(){
 const d=def(CAST),p=def(PASSIVE),fit=skillOf(CAST),n=fit?.buffs?.[MARKER],tick=castIntervalOf(CAST)
 return d?.g===502250&&d.s===5&&d.nr===26&&d.ml===30&&d.at===2&&!d.tt&&!d.pv&&!d.tp&&
  d.cd===10000&&d.iv===10000&&d.bf==='502255|502225'&&d.pc==='0|0'&&d.pn==='5|5'&&d.tc==='0|2'&&
  p?.g===502260&&p.s===5&&p.nr===26&&p.ml===30&&p.at===3&&p.tt===3&&p.apt===1&&heroArmy(HERO)==='missile'&&
  fit?.heroes?.length===1&&fit.heroes[0]===HERO&&fit.firstCastMs===9090&&fit.intervalMs===9090&&tick?.from==='log'&&tick.ms===9090&&
  n?.n===52&&n.removes===0&&n.perCast===2&&n.on?.self===10&&n.on.ally===42&&n.on.enemy===0&&n.on.other===0&&
  n.allySlots?.[1]===16&&n.allySlots?.[2]===26&&Object.keys(n.allySlots).length===2&&
  n.effects?.[STAT]?.n===52&&n.effects[STAT].value===STOCK_BPS/10000&&Object.keys(n.effects).length===1&&
  // The row is the 7000 + 60 x level family: every member fits the formula, the median is a
  // member, and the level the median names is the level the fitted amount names
  // (9220 ms <-> 1000 + 10 x 37 bps). The pool shows this marker at levels 33, 34, 36, 37 and
  // 40 only; the level 26 window the module can also write comes from the source row, not the fit.
  durationFamilyFits(n,7000,60)&&durationFamilyHas(n,n.durationMs)&&n.durationMs===STOCK_MS&&
  nominalBps((n.durationMs-7000)/60)===STOCK_BPS
}
function amountSource(){
 const p=def(PASSIVE),base=def(MARKER)
 return [p,base].every(d=>d?.pp?.length===1&&d.pp[0]?.length===3&&d.pp[0][0]===STAT&&d.pp[0][1]===.1&&d.pp[0][2]===.001)
}
function windowSource(){
 const d=def(CAST)
 return d?.dp?.length===2&&pair(d.dp[0],7,.06)&&pair(d.dp[1],.05,0)
}
// Deliberate first slice: exact core stage only. The optional EW30 actions and
// Specialist are not treated as proof of dynamic marker ownership.
const core=[502245,CAST,PASSIVE,502235]
function allowed(rows,ew){
 if(!Array.isArray(rows)||!rows.length||rows.length>4||cap(ew)===null)return false
 const ids=new Set(),slots=new Set();let cast=null,passive=null
 for(let i=0;i<rows.length;i++){
  const r=own(rows,i),id=own(r,'skillId'),s=own(r,'slot'),lv=own(r,'skillLv')
  if(!Number.isSafeInteger(s)||s<1||s>4||core[s-1]!==id||ids.has(id)||slots.has(s)||
     !Number.isSafeInteger(lv)||lv<1||lv>(s===4?1:cap(ew)))return false
  ids.add(id);slots.add(s);if(id===CAST)cast=lv;if(id===PASSIVE)passive=lv
 }
 return cast===passive&&legal(ew,cast)
}
export function isAdamEwMitigationCarry(h){
 return own(h,'id')===HERO&&own(h,'star')===26&&allowed(own(h,'skills'),own(h,'weapon'))
}
// Corroborate every original regular slot against the enhanced report's private
// opening projections; neither matching names nor a matching report ID suffices.
const rowsOf=(o,k)=>data(o,k)?own(o,k)??[]:null
function equalRows(rows,expected,keys){
 return Array.isArray(rows)&&Array.isArray(expected)&&rows.length===expected.length&&
  Array.from({length:rows.length},(_,i)=>own(rows,i)).every((r,i)=>r&&typeof r==='object'&&keys.every(k=>data(r,k)&&Object.is(own(r,k),expected[i]?.[k])))
}
const gearKeys=['equipId','equipLv','promote'],effectKeys=['effectId','value'],carryKeys=['skillId','skillLv','slot']
function corroboratesRoster(r,view,index,_browser,players){
 const side=Math.floor((index-1)/5),ids=new Set()
 if(!Array.isArray(players)||!players.length)return false
 const roster=own(players[0],'heroes')
 if(!Array.isArray(roster)||roster.length!==5)return false
 for(let i=0;i<5;i++){
  const h=own(roster,i),id=own(h,'id'),k=i+1,uIndex=side*5+k
  if(!Number.isSafeInteger(id)||ids.has(id))return false
  ids.add(id)
  const w=originalOpeningWire(r,{reportId:r.id,side,slot:k,heroId:id}),p=w?.projection
  if(!p||!Number.isSafeInteger(p.hp)||p.hp<=0||!absentOrZero(w.summon)||!absentOrZero(w.awakening))return false
  const carries=w.skillCarry.status==='present'?w.skillCarry.rows:w.skillCarry.status==='unobserved'?[]:null
  if(!carries)return false
  const conforms=(x,unit=false)=>x&&typeof x==='object'&&own(x,unit?'heroId':'id')===id&&
   optional(x,'unitType',1)&&optional(x,'summonId',0)&&optional(x,'awakenLv',0)&&own(x,'hp')===p.hp&&
   (typed(w.rank,own(x,unit?'rankLv':'star'))||w.rank.status==='absent'&&data(x,unit?'rankLv':'star')&&own(x,unit?'rankLv':'star')===undefined)&&
   (typed(w.weapon,own(x,'weapon'))||w.weapon.status==='absent'&&own(x,'weapon')===0)&&
   equalRows(rowsOf(x,'skills'),carries,carryKeys)&&equalRows(rowsOf(x,'effects'),p.effects??[],effectKeys)&&
   (unit||equalRows(rowsOf(x,'gear'),p.gear??[],gearKeys))
  for(const player of players){
   const team=own(player,'heroes'),x=Array.isArray(team)&&own(team,i)
   if(own(player,'side')!==side||own(player,'reportId')!==r.id||team?.length!==5||!conforms(x)||!optional(x,'unitIndex',uIndex))return false
  }
  for(const rep of new Set([r,view])){
   const team=own(own(own(rep,'sides'),side),'heroes'),units=own(rep,'units'),o=Array.isArray(team)&&own(team,i)
   if(!Array.isArray(units)||team?.length!==5)return false
   const matching=Array.from({length:units.length},(_,j)=>own(units,j)).filter(x=>own(x,'index')===uIndex)
   if(matching.length!==1||own(matching[0],'unitType')!==1||!conforms(matching[0],true)||!conforms(o)||own(o,'unitIndex')!==uIndex)return false
  }
 }
 return true
}
const origin=makeEwActorOrigin({heroId:HERO,sourceOK:sourceShared(),candidate:isAdamEwMitigationCarry,allowed,additionalWitness:corroboratesRoster})
export const adamEwMitigationReport=origin.attestPositive
const admitted=new WeakMap()
// A compiled marker of this family: every member fits 7000 + 60 x level and the lifetime it
// carries is one of the members. The compiled stock is the fitted median.
const familyMember=b=>durationFamilyFits(b,7000,60)&&durationFamilyHas(b,b?.every)
const scopeStock=(u,lv)=>{
 const family=u?.skills?.filter(s=>[502210,502250].includes(def(s?.id)?.g)),c=family?.[0]
 if(u?.id!==HERO||u.army!=='missile'||u.gorilla!==false||u.target===false||family?.length!==1||c.id!==CAST||
  c.at!==9090||c.every!==9090||c.ratio!==0||c.enemyCount!==0||c.gorilla!==0||c.rule!==null||c.shield!==null||
  !Array.isArray(c.buffs)||c.buffs.length!==2)return null
 const [b,t]=c.buffs
 if(b?.id!==MARKER||b.onEnemy!==false||b.count!==2||b.selfWeight!==10||b.every!==STOCK_MS||!familyMember(b)||
  !exactMap(b.slots,[[1,16],[2,26]])||!exactMap(b.effects,[[STAT,STOCK_BPS/10000]])||
  t?.id!==502272||t.onEnemy!==false||t.count!==5||t.selfWeight!==67||!(familyMember(t)||t.every===nominalMs(lv))||
  !exactMap(t.slots,[[1,62],[2,69],[3,55],[4,26],[5,47]])||!exactMap(t.effects,[[75251,.1]]))return null
 return c
}
// A second possible scheduled writer defeats the initial narrow ownership proof.
// This conservative check never suppresses a native write or predicts a later event.
function competes(teams,side,caster,cast,marker){
 return teams.some((team,j)=>team.some(u=>u?.skills?.some(s=>s.buffs?.some(b=>!(u===caster&&s===cast&&b===marker)&&
  (b.onEnemy?j!==side:j===side)&&(b.id===MARKER||b.effects?.has(STAT))))))
}
export function adamEwMitigationScopes(players,reports,compiled){
 if(!Array.isArray(reports)||reports.length!==2||!players.some(p=>p?.heroes?.some(isAdamEwMitigationCarry))||!sourceShared())return [null,null]
 const teams=compiled.map((team,j)=>[...team,...supportOf(players[j])])
 return players.map((player,side)=>{
  try{
   const proof=origin.positiveScope(player,reports[side]),team=compiled[side],roster=own(player,'heroes')
   if(!proof?.extra||team?.length!==5||!team.every((u,k)=>u?.id===own(roster[k],'id')&&u.slot===k+1&&u.hp===own(roster[k],'hp')&&
      u.gorilla===false&&u.target!==false&&u.army===heroArmy(u.id)))return null
   const caster=team[proof.slot-1],raw=roster[proof.slot-1],lv=own(raw,'skills').find(r=>own(r,'skillId')===CAST).skillLv
   const cast=scopeStock(caster,lv),marker=cast?.buffs[0]
   if(!cast||competes(teams,side,caster,cast,marker))return null
   // A level whose nominal window is the fitted stock (37) has no window to correct.
   const amount=amountSource()&&nominalBps(lv)!==STOCK_BPS,window=windowSource()&&nominalMs(lv)!==STOCK_MS
   if(!amount&&!window)return null
   const scope=Object.freeze({side,slot:proof.slot,weaponLevel:proof.ew,skillLevel:lv})
   admitted.set(scope,{caster,cast,marker,team:[...team],ids:team.map(u=>u.id),amount,window,grants:new WeakMap()})
   return scope
  }catch{return null}
 })
}
// Called only after the actual retained recipient draw and existing EW filter.
// Return null to perform the byte-for-byte stock write. No selection or RNG here.
export function adamEwMitigationGrant(scope,side,caster,cast,marker,target,k,live,at){
 const p=admitted.get(scope)
 if(!p||scope.side!==side||p.caster!==caster||p.cast!==cast||p.marker!==marker||
    scopeStock(caster,scope.skillLevel)!==cast||p.team[k]!==target||target.id!==p.ids[k]||target.slot!==k+1||
    k<0||k>1||target.gorilla!==false||target.target===false||target.army!=='missile'||!(live instanceof Map))return null
 const previous=live.get(MARKER)
 if(previous&&p.grants.get(previous)!==target)return null
 if([...live].some(([id,b])=>id!==MARKER&&b.until>at&&b.effects?.has(STAT)))return null
 const effects=p.amount?new Map(marker.effects):marker.effects
 if(p.amount)effects.set(STAT,nominalBps(scope.skillLevel)/10000)
 const entry={until:at+(p.window?nominalMs(scope.skillLevel):marker.every),effects}
 if(p.window)entry.primaryStockOrderUntil=at+marker.every
 p.grants.set(entry,target)
 return {entry,amount:p.amount,window:p.window}
}
// Render/count custody only. Use the actual cap and settled wins recorded at
// the end of this run, not a requested trial count, guessed global cap or data
// supplied in a receipt. Keep all existing result/receipt fields unchanged.
const completedBatches=new WeakMap(),receiptProof=new WeakMap(),experimentResults=new WeakMap(),presentations=new WeakMap()
export function adamEwGrantCeiling(capMs,wins,runs){
 if(!Number.isFinite(capMs)||capMs<=0||!Array.isArray(wins)||wins.length!==3||
    !wins.every(v=>Number.isSafeInteger(v)&&v>=0))return null
 const completed=wins[0]+wins[1]+wins[2]
 if(!Number.isSafeInteger(completed)||completed<=0||completed!==runs)return null
 const limit=2*Math.floor(capMs/9090)*completed
 return Number.isSafeInteger(limit)&&limit>=0?limit:null
}
export function recordAdamEwCompletedBatch(result,capMs){
 const limit=adamEwGrantCeiling(capMs,result.wins,result.runs)
 if(limit!==null)completedBatches.set(result,Object.freeze({limit,capMs,completed:result.runs,wins:Object.freeze([...result.wins])}))
}
export function adamEwMitigationReceipt(scope,count,kind,result){
 const p=admitted.get(scope),a=kind===AMOUNT,batch=completedBatches.get(result)
 if(!p||!(a?p.amount:kind===WINDOW&&p.window)||!Number.isSafeInteger(count)||count<=0||!batch||count>batch.limit)return null
 const r={kind,side:scope.side,slot:scope.slot,heroId:HERO,skillId:CAST,effectId:5022550,markerId:MARKER,statId:STAT,
  weaponLevel:scope.weaponLevel,skillLevel:scope.skillLevel,grants:count,...(a?{stockBps:STOCK_BPS,nominalBps:nominalBps(scope.skillLevel)}:
   {stockMs:STOCK_MS,nominalMs:nominalMs(scope.skillLevel)}),sourceVersion:'1.0.328',evidence:'skill-table-estimate',reportVerified:false}
 receiptProof.set(r,{batch,fields:Object.freeze({...r})})
 return r
}
export function rememberAdamEwExperimentResult(out,raw){
 const batch=completedBatches.get(raw),rows=out.engineExperiment?.applied
 if(batch&&Array.isArray(rows)&&rows.some(r=>receiptProof.get(r)?.batch===batch))
  experimentResults.set(out,{batch,rows,wins:out.wins})
 return out
}
// Bind only the actual fulfilled result and same already-captured receipt and
// wins objects. This helper has no source, scheduling or combat authority.
export function bindAdamEwPresentation(last,out){
 if(!last||typeof last!=='object')return false
 presentations.delete(last)
 const ctx=experimentResults.get(out)
 if(!ctx||last.engineApplied!==ctx.rows||last.wins!==ctx.wins||
    !ctx.batch.wins.every((v,i)=>ctx.wins[i]===v)||ctx.wins.length!==3)return false
 presentations.set(last,ctx)
 return true
}
export function adamEwPresentationBatch(last){
 const ctx=presentations.get(last)
 return ctx&&last.engineApplied===ctx.rows&&last.wins===ctx.wins&&ctx.wins.length===3&&
  ctx.batch.wins.every((v,i)=>ctx.wins[i]===v)?ctx.batch:null
}
export const isAdamEwMitigationKind=r=>own(r,'kind')===AMOUNT||own(r,'kind')===WINDOW
export function validAdamEwMitigationReceipt(r,batch=undefined){
 try{
  const verified=receiptProof.get(r)
  if(!verified||batch!==undefined&&verified.batch!==batch)return false
  const fields=verified.fields,expected=Object.keys(fields)
  if(Object.keys(r).length!==expected.length||!expected.every(k=>Object.is(own(r,k),fields[k])))return false
  return r.heroId===HERO&&r.skillId===CAST&&r.effectId===5022550&&r.markerId===MARKER&&r.statId===STAT&&
   (r.side===0||r.side===1)&&slot(r.slot)&&legal(r.weaponLevel,r.skillLevel)&&Number.isSafeInteger(r.grants)&&r.grants>0&&r.grants<=verified.batch.limit&&
   r.sourceVersion==='1.0.328'&&r.evidence==='skill-table-estimate'&&r.reportVerified===false&&
   (r.kind===AMOUNT&&r.stockBps===STOCK_BPS&&r.nominalBps===nominalBps(r.skillLevel)&&r.nominalBps!==STOCK_BPS&&
      !('stockMs' in r)&&!('nominalMs' in r)||
    r.kind===WINDOW&&r.stockMs===STOCK_MS&&r.nominalMs===nominalMs(r.skillLevel)&&
      !('stockBps' in r)&&!('nominalBps' in r))
 }catch{return false}
}
// Malformed siblings cannot suppress an independently valid row. Two otherwise
// valid same-side rows must be reciprocal kinds with identical owner, cast
// level, stage, counted retained grants and batch. No duplicated row can stand.
export function adamEwDisplayRows(rows,batch=undefined){
 const valid=(Array.isArray(rows)?rows:[]).filter(r=>validAdamEwMitigationReceipt(r,batch)),sides=[[],[]]
 for(const r of valid)sides[r.side].push(r)
 return valid.filter(r=>{
  const group=sides[r.side]
  if(group.length===1)return true
  if(group.length!==2)return false
  const [a,b]=group
  return a.kind!==b.kind&&['slot','weaponLevel','skillLevel','grants'].every(k=>a[k]===b[k])&&
   receiptProof.get(a).batch===receiptProof.get(b).batch
 })
}
const ownerCopy={
 en:r=>`lineup slot ${r.slot}, EW Lv. ${r.weaponLevel}, skill Lv. ${r.skillLevel}`,
 zh:r=>`阵容位置 ${r.slot}，专武 ${r.weaponLevel} 级，技能 ${r.skillLevel} 级`,
 de:r=>`Aufstellungsplatz ${r.slot}, Spezialwaffe Stufe ${r.weaponLevel}, Fertigkeitsstufe ${r.skillLevel}`
}
const scopeCopy={
 en:' Source-table estimate, not battle-report-verified. Only the exact original ordinary PvP five-star unawakened Adam Lv. 31+, EW Lv. 10–30, matching Counter Defense II and Spike Armor II in skill slots 2/3 at Lv. 26, 33, 36, 37 or 40 within the weapon cap (30 + 1 per complete 3 weapon levels; optional original normal and Super Sensing Lv. 1 only). All five original allied regular slots must match and be living at opening; the enemy lineup may differ. Only already-retained grants to regular front-row Missile allies, same-owner refresh, no competing mitigation writer. Unknown or conflicting source, extra carries or unsupported levels retain stock. No new cast, recipient, clock, direct damage reduction or counter trigger. Lv. 37 needs no correction: its fitted window and amount already equal the nominal ones.',
 zh:' 技能表估算，非实战战报验证。仅限原始普通PvP、未觉醒且等级至少31的五星亚当，专武10–30级；技能槽2/3的防守反击Ⅱ型与尖刺装甲Ⅱ型等级相同，为26、33、36、37或40级且不超过专武上限（30＋专武等级每满3级加1；仅可选携带原普攻与1级超级感应）。本方5名原始常规英雄开场存活且各位置记录一致；对方阵容可不同。仅调整已有、向前排常规导弹友军保留的减伤标记，同一施法者刷新、无竞争减伤来源。来源未知或冲突、额外携带技能和不适用等级仍沿用原模拟。不新增施放、目标、时钟、直接减伤或反击触发。37级无需调整：其拟合窗口与数值已等于技能表名义值。',
 de:' Schätzung aus der Fähigkeitstabelle, nicht durch Kampfberichte bestätigt. Nur ursprüngliches reguläres PvP mit nicht erwecktem Fünf-Sterne-Adam ab Stufe 31, Spezialwaffe Stufe 10–30, Defensiver Konter II und Stachelpanzer II in Fertigkeitsplätzen 2/3 auf gleicher Stufe 26, 33, 36, 37 oder 40 innerhalb des Waffenlimits (30 plus 1 je volle 3 Waffenstufen; nur optional ursprünglicher Standardangriff und Supersinn Stufe 1). Alle fünf ursprünglichen regulären eigenen Plätze bei Kampfbeginn lebend und übereinstimmend; gegnerische Aufstellung darf abweichen. Nur bereits beibehaltene Gewährungen an reguläre Raketenverbündete in der ersten Reihe, Erneuerung durch denselben Besitzer, keine konkurrierende Minderungsquelle. Unbekannte oder widersprüchliche Quelle, zusätzliche Fertigkeiten und nicht unterstützte Stufen behalten die bisherige Simulation bei. Kein neuer Einsatz, Empfänger, Timer, direkter Schadensabzug oder Konterauslöser. Stufe 37 braucht keine Korrektur: ihre angepasste Dauer und ihr Wert entsprechen bereits den Sollwerten.'
}
export function adamEwMitigationNotes(rows,language,batch=undefined){
 const lang=['zh','de','en'].includes(language)?language:'en',n=new Intl.NumberFormat(lang,{maximumFractionDigits:3})
 return adamEwDisplayRows(rows,batch).map(r=>{
  const a=r.kind===AMOUNT,from=n.format(a?r.stockBps/100:r.stockMs/1000),to=n.format(a?r.nominalBps/100:r.nominalMs/1000)
  const text=a?{en:`Skill-table estimate: mitigation modifier ${from}% → ${to}% for ${r.grants} retained grants; not a flat damage reduction.`,
    zh:`技能表估算：${r.grants} 次已有授予的减伤标记从 ${from}% 调整为 ${to}%；并非最终承伤的直接百分比。`,
    de:`Schätzung aus der Fähigkeitstabelle: Minderungswert ${from}% → ${to}% bei ${r.grants} beibehaltenen Gewährungen; keine pauschale Schadensminderung.`}[lang]:
   {en:`Skill-table estimate: mitigation window ${from} → ${to} seconds for ${r.grants} retained grants.`,
    zh:`技能表估算：${r.grants} 次已有授予的减伤持续时间从 ${from} 秒调整为 ${to} 秒。`,
    de:`Schätzung aus der Fähigkeitstabelle: Minderungsdauer ${from} → ${to} Sekunden bei ${r.grants} beibehaltenen Gewährungen.`}[lang]
  const actor=(heroes[HERO][lang]??heroes[HERO].name)+(lang==='zh'?'（':' (')+ownerCopy[lang](r)+(lang==='zh'?'）':')')
  return 'AB'[r.side]+' '+actor+' · '+skillName(CAST,lang)+(lang==='zh'?'：':': ')+text+scopeCopy[lang]
 })
}
