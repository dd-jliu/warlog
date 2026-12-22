// The zero- and one-star base tactics have ONE attack grant. The 2-star
// crit sibling, EW team skill and Rapid Start are different mechanisms.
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
export function marshallPeerFromSources(p,i,sources){
 const r=sources[i]
 if(marshalRegularPeer(p,r))return true
 if(r!=null&&(!ordinaryMarshallSource(p,r)||hasNoncombinedOpening(r)))return false
 return sources.some(other=>marshalRegularPeer(p,other))
}
const specs=new Map([[500810,{star:0,rank:1,window:6000}],[500811,{star:1,rank:6,window:7000}]])
const rows=new Map(heroSkills[HERO].skills.map(s=>[s.id,s]))
const plainSide=p=>p&&p.gorilla==null&&p.droneUnit==null&&
 (p.drone==null||p.drone===0)&&(p.ape==null||p.ape===0)
function specFor(h) {
 if(h?.id!==HERO||h.weapon!==0||!Number.isSafeInteger(h.star)||!Array.isArray(h.skills)||
    h.skills.length<1||h.skills.length>2)return null
 const tactic=h.skills.find(s=>s?.slot===2),id=tactic?.skillId,spec=specs.get(id),r=rows.get(id)
 if(!spec||skillOf(id)||h.star<spec.rank||h.star>=spec.rank+5||
    r?.g!==500810||(r.s??0)!==spec.star||r.nr!==spec.rank||r.ml!==1||r.at!==2||r.dt!==5||
    r.bf!==String(id)||r.cd!==12000||r.iv!==12000||r.na||r.pc||r.pn||r.oc||r.bc||r.tt||r.pv)return null
 const slots=new Set()
 for(const s of h.skills) {
  // Strict base normal + tactic only. Even a low-rank carried Rapid Start
  // has an independent cooldown property; do not infer its timing here.
  if(![1,2].includes(s?.slot)||slots.has(s.slot)||s.skillLv!==1||
    s.skillId!==(s.slot===1?500800:500810)+spec.star||rows.get(s.skillId)?.ml!==1)return null
  slots.add(s.slot)
 }
 return {id,spec}
}
export const isMarshallLowCarry=h=>!!specFor(h)
export function openedMarshallLow(roster,report) {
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
 const rate=h.effects?.filter(x=>x.effectId===SPEED)
 return rate?.length===1&&Object.is(rate[0].value,0)?p:null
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
  pair.filter(p=>p.heroes.some(isMarshallLowCarry)).length===1&&
  lines.flat().every(u=>u.skills.every(s=>s.buffs.every(b=>!b.effects.has(ATK)&&!b.effects.has(SPEED))))
}
export function applyMarshallLow(roster,report,u,safe){
 if(!safe||u?.id!==HERO||u.gorilla!==false||u.target===false||!Array.isArray(u.skills))return null
 const p=openedMarshallLow(roster,report),h=roster?.heroes?.[u.slot-1]
 if(!p||p.slot!==u.slot||h?.hp!==u.hp||u.skills.some(s=>[500810,500850].includes(rows.get(s.id)?.g)))return null
 const {id,spec}=specFor(h),clock=12000
 const skill={id,at:clock,every:clock,ratio:0,enemyCount:0,slots:{},gorilla:0,rule:null,shield:null,
  state:{dealt:1,taken:1,staticDealt:1,countered:0},buffs:[{id,every:spec.window,count:5,onEnemy:false,
   selfWeight:0,slots:new Map([1,2,3,4,5].map(k=>[k,1])),effects:new Map([[ATK,.0615]])}]}
 return {unit:{...u,skills:[...u.skills,skill]},applied:{kind:KIND,sourceVersion:'1.0.328',evidence:'skill-table-estimate',
  reportVerified:false,heroId:HERO,skillId:id,skillLv:1,effectId:id*10,markerId:id,attackBps:615,windowMs:spec.window,clockMs:clock}}
}
export function isMarshallLowEstimate(r){
 const spec=specs.get(r?.skillId)
 return !!spec&&r.kind===KIND&&r.heroId===HERO&&r.skillLv===1&&r.effectId===r.skillId*10&&r.markerId===r.skillId&&
  r.windowMs===spec.window&&r.clockMs===12000&&r.attackBps===615&&r.sourceVersion==='1.0.328'&&
  r.evidence==='skill-table-estimate'&&r.reportVerified===false
}
