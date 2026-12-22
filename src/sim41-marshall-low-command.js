// Base Command Strategy: only the documented team attack grant is modeled.
// At two to four stars the separate +10% crit-rate marker has no live consumer.
import {heroSkills} from './dict/heroskills.js'
import {skillOf} from './skillmodel.js'
import {hasNoncombinedOpening} from './read.js'
import {sameOpeningSource} from './gorilla-entry-source.js'
import {matchBaseOpening} from './sim41-base-marker-opening.js'
import {originalOpeningWire,levelInTenRegularOpening,hasTenRegularOpening} from './opening-wire.js'

const HERO=50008, ATK=75151, SPEED=75750, KIND='marshall-low-team-command'
// The other selected player may originate from a different battle. Check
// that player's own original topology too, not the historical opponent of
// the caster. A saved or caller-edited lineup cannot certify omitted support.
export function ordinaryMarshallSource(player,report){
 return report?.type===8&&sameOpeningSource(player,report,report)
}
export function marshalRegularPeer(player,report) {
 if(!ordinaryMarshallSource(player,report)||!hasTenRegularOpening(report)||!hasNoncombinedOpening(report)||
    !plainSide(player)||report.id!==player.reportId||![0,1].includes(player.side)||
    report.sides?.length!==2||!report.sides.every(s=>plainSide(s)&&s.npc===false&&s.monster===0)||
    player.heroes?.length!==5||report.units?.length!==10||!report.units.every(u=>u.unitType===1))return false
 return player.heroes.every((hero,k)=>{
  const w=originalOpeningWire(report,{reportId:player.reportId,side:player.side,slot:k+1,heroId:hero?.id})
  const skills=w?.skillCarry?.status==='present'?w.skillCarry.rows:w?.skillCarry?.status==='unobserved'?[]:null
  const index=player.side*5+k+1,matches=report.units.filter(u=>u?.index===index),unit=matches[0]
  const p=w?.projection,orig=report.sides[player.side].heroes[k],clear=v=>v===undefined||v===0
  if(!w||!p||!Number.isSafeInteger(p.hp)||p.hp<=0||matches.length!==1||unit.heroId!==hero.id||
     unit.unitType!==1||orig?.unitIndex!==index||(hero.unitIndex!==undefined&&hero.unitIndex!==index)||
     !(w.summon?.status==='absent'||w.summon?.status==='present'&&Object.is(w.summon.value,0))||
     ![hero,orig,unit].every(v=>v&&(v.unitType===undefined||v.unitType===1)&&clear(v.summonId)))return false
  const same=(xs,ys,keys)=>Array.isArray(xs)&&Array.isArray(ys)&&xs.length===ys.length&&xs.every((v,i)=>keys.every(key=>Object.is(v?.[key],ys[i]?.[key])))
  return p&&hero.hp===p.hp&&orig?.id===hero.id&&hero.weapon===orig.weapon&&hero.star===orig.star&&
    skills&&same(hero.skills??[],skills,['skillId','skillLv','slot'])&&same(hero.effects??[],p.effects??[],['effectId','value'])&&
    same(hero.gear??[],p.gear??[],['equipId','equipLv','promote'])
 })
}
// A peer without its own enhanced evidence may reuse the other side of the
// *same* authenticated report. Never substitute for an explicit contradiction.
const peerOnlySource=new WeakMap()
export function marshallPeerFromSources(p,i,inputs){
 const sources=inputs.map(r=>peerOnlySource.get(r)??r),r=sources[i]
 if(marshalRegularPeer(p,r))return true
 if(r!=null&&(!ordinaryMarshallSource(p,r)||hasNoncombinedOpening(r)))return false
 return sources.some(other=>marshalRegularPeer(p,other))
}
// [star, raw rank floor, skill-level cap, attack basis points at level 0, duration].
const specs=new Map([[0,1,1,600,6000],[1,6,1,600,7000],[2,11,5,600,7000],
 [3,16,10,900,7000],[4,21,20,900,8000]].map(([star,rank,cap,base,window])=>
 [500810+star,{star,rank,cap,base,window}]))
const legalLv=(v,cap)=>Number.isSafeInteger(v)&&v>=1&&v<=cap
const amountBps=(spec,lv)=>spec.base+15*lv
const own=(o,k)=>Object.getOwnPropertyDescriptor(o,k)?.value
const zeroField=(o,k,optional)=>optional&&!(k in o)||Object.is(own(o,k),0)
const rows=new Map(heroSkills[HERO].skills.map(s=>[s.id,s]))
const plainSide=p=>p&&p.gorilla==null&&p.droneUnit==null&&
 (p.drone==null||p.drone===0)&&(p.ape==null||p.ape===0)
function specFor(h) {
 if(h?.id!==HERO||h.weapon!==0||!Number.isSafeInteger(h.star)||!Array.isArray(h.skills)||
    h.skills.length<1||h.skills.length>2)return null
 const tactic=h.skills.find(s=>s?.slot===2),id=tactic?.skillId,spec=specs.get(id),r=rows.get(id)
 if(!spec||skillOf(id)||h.star<spec.rank||h.star>=spec.rank+5||
    r?.g!==500810||(r.s??0)!==spec.star||r.nr!==spec.rank||r.ml!==spec.cap||r.at!==2||r.dt!==5||
    r.bf!==String(id)||r.cd!==12000||r.iv!==12000||r.na||r.pc||r.pn||r.oc||r.bc||r.tt||r.pv)return null
 const slots=new Set()
 for(const s of h.skills) {
  // Strict base normal + tactic only. Even a low-rank carried Rapid Start
  // has an independent cooldown property; do not infer its timing here.
  if(![1,2].includes(s?.slot)||slots.has(s.slot)||!legalLv(s.skillLv,spec.cap)||
    s.skillId!==(s.slot===1?500800:500810)+spec.star||rows.get(s.skillId)?.ml!==spec.cap)return null
  slots.add(s.slot)
 }
 return {id,spec,lv:tactic.skillLv}
}
export const isMarshallLowCarry=h=>!!specFor(h)
export const isLegacyMarshallCommand=h=>(specFor(h)?.spec.star??99)<2
// A previously admitted 0/1-star proposal keeps priority. A new partial
// command never suppresses it, or runs alongside another proposed command.
export function marshallCommandSide(pair){
 const sides=predicate=>pair.flatMap((p,i)=>Array.isArray(p?.heroes)&&p.heroes.some(predicate)?[i]:[])
 const before=sides(isLegacyMarshallCommand),eligible=before.length?before:sides(isMarshallLowCarry)
 return eligible.length===1?eligible[0]:-1
}
export function openedMarshallLow(roster,report,displayed=report) {
 const h=roster?.heroes?.find(isMarshallLowCarry)
 if(!h||!ordinaryMarshallSource(roster,report)||!plainSide(roster)||!Array.isArray(report?.units)||report.units.length!==10||
    !report.units.every(u=>u?.unitType===1)||!report.sides?.every(plainSide))return null
 const p=matchBaseOpening(roster,report,isMarshallLowCarry,{
  expectedRank:h.star,explicitZeroAwakening:true,expectMeasuredTacticSpeed:true})
 if(!p)return null
 const who={reportId:roster.reportId,side:roster.side,slot:p.slot,heroId:HERO}
 const level=levelInTenRegularOpening(report,who),orig=report.sides[roster.side].heroes[p.slot-1]
 const unit=report.units.find(u=>u.index===roster.side*5+p.slot),wire=originalOpeningWire(report,who)
 if(!Number.isSafeInteger(level)||level<5||![h,orig,unit].every(v=>v?.level===level)||
    wire?.tacticSpeed?.status!=='present'||!Object.is(wire.tacticSpeed.value,0))return null
 if(!isLegacyMarshallCommand(h)){
  const index=roster.side*5+p.slot
  const exact=(v,k,n)=>Object.is(own(v,k),n)
  const expected=wire.skillCarry.rows
  const matches=(v,kind)=>{
    if(!v)return false
   const sk=own(v,'skills'),effects=own(v,'effects'),rates=Array.isArray(effects)?effects.filter(e=>own(e,'effectId')===SPEED):[]
    return exact(v,kind==='unit'?'heroId':'id',HERO)&&exact(v,'level',level)&&exact(v,kind==='unit'?'rankLv':'star',wire.rank.value)&&
     (kind==='selected'&&!('unitIndex' in h)||exact(v,kind==='unit'?'index':'unitIndex',index))&&
     (kind!=='unit'&&!('unitType' in v)||exact(v,'unitType',1))&&zeroField(v,'weapon',false)&&
     zeroField(v,'awakenLv',kind!=='unit')&&zeroField(v,'summonId',kind!=='unit')&&rates.length===1&&exact(rates[0],'value',0)&&
     Array.isArray(sk)&&sk.length===expected.length&&expected.every((r,i)=>
      sk[i]&&['skillId','skillLv','slot'].every(k=>exact(sk[i],k,r[k])))
  }
  if(!matches(h,'selected')||!matches(orig,'side')||!matches(unit,'unit'))return null
  if(displayed!==report){
   // A shallow read has no immutable carry evidence; it still has real opening
   // projections. Do not repair a contradiction in the displayed actor by
   // replacing it with a fresh decode of the cached bytes.
   const ds=displayed?.sides?.[roster.side]?.heroes?.[p.slot-1]
   const us=displayed?.units?.filter(v=>v?.index===index)
   if(!ordinaryMarshallSource(roster,displayed)||!Array.isArray(us)||us.length!==1||
      !matches(ds,'side')||!matches(us[0],'unit')||
      !sameMarshallDisplayOpening(displayed,report))return null
  }
 }
 const rate=h.effects?.filter(x=>x.effectId===SPEED)
 return rate?.length===1&&Object.is(rate[0].value,0)?p:null
}
// Compare opening-only projections. Never inspect HP after a hit, settlement,
// skill outcomes or the action log. An absent optional field and an inherited
// value are not interchangeable. Arrays are matched in the read() order.
function sameMarshallDisplayOpening(view,source){
 const scalar=(a,b,k)=>a&&b&&(!(k in a)&&!(k in b)||
  Object.hasOwn(a,k)&&Object.hasOwn(b,k)&&Object.is(own(a,k),own(b,k)))
 const rows=(a,b,k,keys)=>{
  if(scalar(a,b,k))return true
  const x=own(a,k),y=own(b,k)
  return Array.isArray(x)&&Array.isArray(y)&&x.length===y.length&&
   Array.from(x).every((v,i)=>keys.every(key=>scalar(v,y[i],key)))
 }
 const same=(a,b,unit)=>(unit?['heroId','index','unitType','level','rankLv','weapon','hp','awakenLv','summonId']:
  ['id','unitIndex','level','star','weapon','hp']).every(k=>scalar(a,b,k))&&
  rows(a,b,'skills',['skillId','skillLv','slot'])&&rows(a,b,'effects',['effectId','value'])&&
  (unit||rows(a,b,'gear',['equipId','equipLv','promote']))
 return Array.isArray(view.units)&&view.units.length===10&&Array.from(view.units).every((v,i)=>same(v,source.units[i],true))&&
  view.sides?.length===2&&Array.from(view.sides).every((v,i)=>plainSide(v)&&v.npc===false&&v.monster===0&&
   v.heroes?.length===5&&Array.from(v.heroes).every((a,k)=>{
    const u=source.units.find(v=>v.index===5*i+k+1)
    return same(a,source.sides[i].heroes[k],false)&&u&&
     ['unitType','summonId','awakenLv'].every(key=>!(key in a)||Object.is(own(a,key),own(u,key)))
   }))
}
// One source may still prove a plain five-regular peer for a legacy opponent
// without authorizing the partial actor. Keep that distinction private and
// per call. Never mark a reusable opened report globally.
export function marshallBrowserGrant(player,selected,displayed,source){
 if(!player.heroes.some(h=>isMarshallLowCarry(h)&&!isLegacyMarshallCommand(h)))return source
 let grant=false
 try{
  grant=!!openedMarshallLow(player,source,displayed)&&!!openedMarshallLow(selected,source,displayed)&&
   (!hasNoncombinedOpening(displayed)||!!openedMarshallLow(player,displayed)&&!!openedMarshallLow(selected,displayed))
 }catch{/* malformed displayed actor: only the independently proved peer survives */}
 if(grant)return source
 const peer=Object.freeze({});peerOnlySource.set(peer,source);return peer
}
// Ordinary five-hero sides only. A single additional dynamic 75151 writer
// could replace or be replaced by this marker in the existing live map;
// do not presume stack/refresh ownership. Exclude mirrored low candidates
// symmetrically before inserting either to avoid side-order asymmetry.
export function safeMarshallLowBattle(pair,lines,supports){
 return pair.length===2&&lines.length===2&&supports.length===2&&supports.every(s=>s.length===0)&&
  pair.every((p,j)=>plainSide(p)&&p.heroes?.length===5&&new Set(p.heroes.map(h=>h.id)).size===5&&
   lines[j].length===5&&lines[j].every((u,k)=>u?.army&&u.slot===k+1&&u.id===p.heroes[k].id&&
     (p.heroes[k].unitType==null||p.heroes[k].unitType===1)))&&
  marshallCommandSide(pair)>=0&&
  lines.flat().every(u=>u.skills.every(s=>s.buffs.every(b=>!b.effects.has(ATK)&&!b.effects.has(SPEED))))
}
export function applyMarshallLow(roster,report,u,safe){
 if(!safe||u?.id!==HERO||u.gorilla!==false||u.target===false||!Array.isArray(u.skills))return null
 const p=openedMarshallLow(roster,report),h=roster?.heroes?.[u.slot-1]
 if(!p||p.slot!==u.slot||h?.hp!==u.hp||u.skills.some(s=>[500810,500850].includes(rows.get(s.id)?.g)))return null
 const {id,spec,lv}=specFor(h),attackBps=amountBps(spec,lv),clock=12000
 const skill={id,at:clock,every:clock,ratio:0,enemyCount:0,slots:{},gorilla:0,rule:null,shield:null,
  state:{dealt:1,taken:1,staticDealt:1,countered:0},buffs:[{id,every:spec.window,count:5,onEnemy:false,
   selfWeight:0,slots:new Map([1,2,3,4,5].map(k=>[k,1])),effects:new Map([[ATK,attackBps/10000]])}]}
 return {unit:{...u,skills:[...u.skills,skill]},applied:{kind:KIND,sourceVersion:'1.0.328',evidence:'skill-table-estimate',
  reportVerified:false,heroId:HERO,skillId:id,skillLv:lv,effectId:id*10,markerId:id,attackBps,windowMs:spec.window,clockMs:clock,
  ...(spec.star>=2?{critRateNotSimulated:true}:{})}}
}
export function isMarshallLowEstimate(r){
 const spec=specs.get(r?.skillId)
 return !!spec&&r.kind===KIND&&r.heroId===HERO&&legalLv(r.skillLv,spec.cap)&&r.effectId===r.skillId*10&&r.markerId===r.skillId&&
  r.windowMs===spec.window&&r.clockMs===12000&&r.attackBps===amountBps(spec,r.skillLv)&&
  (spec.star>=2?r.critRateNotSimulated===true:r.critRateNotSimulated===undefined)&&r.sourceVersion==='1.0.328'&&
  r.evidence==='skill-table-estimate'&&r.reportVerified===false
}
