import { schema } from './schema.js'
import { heroes } from './dict/heroes.js'
import { legacyHeroes } from './dict/legacy.js'
import { gearSlot } from './gear.js'
import { dominatorTrain } from './dominator.js'
import { reportHpFields } from './report-hp.js'
import { openingWireObserver } from './opening-wire.js'
import { swiftOpeningZeroObserver } from './swift-opening-taken.js'
import { captureDeployment, deploymentMatches } from './gorilla-deployment.js'
import { troopEnvelope, sameTroopSource, standaloneOpeningSource } from './gorilla-entry-source.js'
import { dvaUnitSourceObserver } from './dva-unit-source.js'
import { playerOriginObserver, samePlayerOrigin } from './report-player-origin.js'
import {luciusAidHpWireObserver,hasLuciusAidHpWireWitness,agreesLuciusAidHpWire} from './lucius-aid-hp-wire.js'
import {snapshotAidReport,aidGraphCurrent,aidGraphValuesEqual} from './lucius-aid-owned-graph.js'
const playerOrigins=new WeakMap(),aidOrigins=new WeakMap()
// Private parser-created report identity. Unknown caller objects are never reflected.
export function luciusAidReportState(report){
 if(!aidOrigins.has(report))return 'unbound'
 const source=aidOrigins.get(report)
 if(source&&aidGraphCurrent(report,source.graph))return 'bound'
 if(source)aidOrigins.set(report,null) // observed contradiction cannot be laundered
 return 'contradiction'
}
export function sameLuciusAidReportOrigin(a,b){
 if(luciusAidReportState(a)!=='bound'||luciusAidReportState(b)!=='bound')return false
 const x=aidOrigins.get(a),y=aidOrigins.get(b)
 return x.id===y.id&&samePlayerOrigin(x.pair,y.pair)&&aidGraphValuesEqual(x.graph,y.graph)&&agreesLuciusAidHpWire(a,b)
}
const ownSideValue=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
function currentPlayerSides(report){
 const sides=ownSideValue(report,'sides')
 if(!Array.isArray(sides)||sides.length!==2)return false
 for(let i=0;i<2;i++){
  const side=ownSideValue(sides,i),hs=ownSideValue(side,'heroes')
  if(ownSideValue(side,'npc')!==false||!Object.is(ownSideValue(side,'monster'),0)||!Array.isArray(hs)||hs.length!==5)return false
  for(let j=0;j<5;j++)if(!ownSideValue(hs,j))return false
 }
 return true
}
// Both records must be genuine byte decodes and still display two player
// sides. Raw account IDs, when present, must agree by side; neither the IDs
// nor the witness is exported or serialized. Account names are not evidence.
export function isOriginalPlayerBattle(report,other=report){
 return samePlayerOrigin(playerOrigins.get(report),playerOrigins.get(other))&&
   currentPlayerSides(report)&&(other===report||currentPlayerSides(other))
}
const deployments = new WeakMap()
export const gorillaEntryOf = (player, report, original=report) => sameTroopSource(player,report,original)
  ? deploymentMatches(player,report,deployments.get(original)):null
// Only an actual opt-in byte decode can attest to the original envelope;
// never infer an omitted false from a saved or caller-supplied report.
const noncombinedOpenings = new WeakSet()
export const hasNoncombinedOpening = report => noncombinedOpenings.has(report)
export function read(bytes, { openingWire = false, deploymentWire = false } = {}){
 const wireEvidence = openingWireObserver(openingWire)
 const envelope = troopEnvelope()
 const participants=playerOriginObserver(bytes),dvaSource=dvaUnitSourceObserver(bytes)
 const swiftOpening=swiftOpeningZeroObserver()
 const aidHp=luciusAidHpWireObserver()
 const deploy = deploymentWire ? captureDeployment() : null
 let combinedFlagSeen=false, noncombined=true
 let i=0;const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.length),string=new TextDecoder()
 function n(){let v=0n;for(let j=0;j<10&&i<bytes.length;j++){let b=bytes[i++];v|=BigInt(b&127)<<BigInt(7*j);if(b<128)return v}throw Error('数据不完整')}
 function parse(end,name,level=0,scope=null){
 if(end>bytes.length||level>35)throw Error('格式不支持')
 let o={},def=schema[name]||{},identityKind=level>2?0:participants.kind(name,level)
 const swiftFields=level===1&&name==='.protobuf.LwBattleUnit'?1:level===2&&name==='.protobuf.BattleEffectInfo'?2:0
 while(i<end){
 const fieldStart=i
 let rawTag=n(),tagEnd=i,tag=Number(rawTag),w=tag&7,[k,t,sub,multi]=def[tag>>>3]||[],v,raw,headerEnd=tagEnd
 if(w==0){let val=n();raw=val; v=t===3||t===4?String(val):t===8?!!Number(val):Number(BigInt.asIntN(32,val))}
 else if(w===5){v=t===2?dv.getFloat32(i,true):dv.getUint32(i,true);i+=4}
 else if(w===1){v=dv.getFloat64(i,true);i+=8}
 else if(w===2){let len=Number(n()),stop=i+len;headerEnd=i;if(stop>end)throw Error('文件长度错误')
 if(k==='actions'){if((o.actions?.length||0)<20000)(o.actions??=[]).push(parse(stop,sub,level+1));else o.dropped=(o.dropped||0)+1;i=stop;continue}
 if(t===11)v=parse(stop,sub,level+1,scope && deploy.child(scope,tag>>>3))
 else if(t===9)v=string.decode(bytes.subarray(i,stop))
 else if(multi&&[3,4,5,13,14].includes(t)){while(i<stop)(o[k]??=[]).push(Number(n()));continue}
 i=stop
 }else throw Error('不是支持的战报格式')
 // Field 23 is an int32 flag: accept only absence or a single canonical
 // varint zero. Wrong wire types, duplicates, wraparound and overlong tags
 // or values cannot become "false" through the normalized projection.
 if((wireEvidence||deploy) && level===0 && (rawTag>>3n)===23n){
  noncombined=!combinedFlagSeen && w===0 && raw===0n && i-fieldStart===3
  combinedFlagSeen=true
 }
 // Retain only the small root envelope, even on the ordinary UI cache decode.
 if(level===0) envelope.field(rawTag,raw,tagEnd-fieldStart,i-tagEnd,i<=end)
 if(level===1&&name==='.protobuf.LwBattleUnit')dvaSource.field(o,k,fieldStart,i)
 if(level===1&&name==='.protobuf.LwBattleUnit')aidHp.unit(o,rawTag,raw,v,tagEnd-fieldStart,i-tagEnd,i<=end)
 else if(level===0)aidHp.envelope(rawTag,v,tagEnd-fieldStart,headerEnd-tagEnd,i-headerEnd,i<=end)
 if(identityKind)participants.field(identityKind,o,k,rawTag,raw,v,fieldStart,tagEnd,headerEnd,i)
 if(swiftFields===2)swiftOpening.row(o,k,rawTag,raw,v,tagEnd-fieldStart,headerEnd-tagEnd,i-headerEnd,i<=end)
 else if(swiftFields===1)swiftOpening.unit(o,k,rawTag,raw,v,tagEnd-fieldStart,headerEnd-tagEnd,i-headerEnd,i<=end)
 else if(level===0&&k==='units')swiftOpening.envelope(rawTag,tagEnd-fieldStart,headerEnd-tagEnd,i-headerEnd,i<=end)
 if(scope) deploy.observe(o,scope,rawTag,raw,v,i<=end,tagEnd-fieldStart,headerEnd-tagEnd,i-headerEnd)
 if(wireEvidence) wireEvidence.observe(o,name,rawTag,raw,v,i<=end)
 if(k&&v!==undefined){if(multi)(o[k]??=[]).push(v);else o[k]=v}
 }return o}
 let r=parse(bytes.length,'.protobuf.LwBattleReport',0,deploy?'report':null)
 if(!r.uuid||r.player?.length!==2||r.units?.filter(x=>x.unitType===1).length!==10)throw Error('仅支持双方各 5 名英雄的单场 PvP 回放')
 let report={id:r.uuid,battleTime:r.battleTime,version:r.version,type:r.type,fightResult:r.fightResult,duration:(r.totalTime||r.detail?.actions?.at(-1)?.time||60000)/1000,actions:r.detail?.actions||[],droppedActions:r.detail?.dropped||0,units:(r.units||[]).map(u=>({index:u.index,unitType:u.unitType,heroId:u.heroId,name:u.name,hp:Number(u.hpBeforeStart||u.maxHp||0),hpAfter:u.hp==null?null:Number(u.hp),maxHp:Number(u.maxHp||0),soldiers:Number(u.maxSoldierCount||0),soldierBeforeStart:(u.soldierBeforeStart||[]).map(e=>e.value||e),level:u.heroLevel,rankLv:u.rankLv,weapon:u.weaponLevel||0,wp:u.weaponPower,awakenLv:u.awakenLv||0,skinId:u.skinId,heroSkinId:u.heroSkinId,summonId:u.summonId||0,weaponStrengthen:u.weaponStrengthen||[],skills:u.skillInfos||[],effects:u.effects||[],stat:u.stat||null,chips:u.skillChipInfos||[]})),sides:r.player.map((p,j)=>{
 let get=i=>r.units.find(x=>x.index===i),dr=get(11+j),ap=get(13+j),pr=p.progress||{}
 // Report-only conversion rows suppress inferences when settlement is adjusted.
 const {woundedToRemainDetail,seasonPvpDeadReduce}=p
 const settlementAdjustments={
  ...(woundedToRemainDetail?.length?{woundedToRemainDetail}:{}),
  ...(seasonPvpDeadReduce?.length?{seasonPvpDeadReduce}:{})
 }
 return {...settlementAdjustments,lost:p.soldierLost?.reduce((n,t)=>n+(t.lost||0),0),monster:p.monsterId||0,npc:!p.user,name:p.user?.name||['进攻方','防守方'][j],server:p.user?.srcServerId,power:p.totalHeroPower,tech:pr.sciencePower,science:pr.science,scienceEffects:pr.scienceEffects,buffs:buffs(p,pr),powers:{science:pr.sciencePower,deco:pr.decoPower,honor:pr.honorPower,skin:pr.skinProgress?.power,card:Number(p.battleCard?.power)||0,formation:pr.formationEquipPower,soldier:p.soldierPower,dominator:pr.dominator?.power},decor:pr.decoPower,form:pr.formationEquipPower,chip:p.chipTotalLevel,drone:dr?.heroLevel,droneSkin:dr?.skinId,chips:dr?.skillChipInfos,components:droneComponents(pr),ape:ap?.rankLv,gorilla:ap?.unitType===4?{id:ap.heroId,name:ap.name,hp:Number(ap.hpBeforeStart||ap.maxHp||0),maxHp:Number(ap.maxHp||0),damage:ap.stat?.damage||0,power:pr.dominator?.power,level:ap.heroLevel,rankLv:ap.rankLv,skills:ap.skillInfos||[],effects:ap.effects||[],stat:ap.stat||null,train:dominatorTrain(pr.dominator?.dominatorTrainInfos)}:null,soldiers:p.soldierCountBeforeStart,lostDetail:p.soldierLost||[],deadRate:p.deadRate,soldierPower:p.soldierPowerBeforeStart??p.soldierPower,card:p.battleCard?{power:Number(p.battleCard.power)||0,cards:p.battleCard.cards||[],effects:p.battleCard.effects||null,skillEffects:p.battleCard.skillEffects||null}:null,armyStartPower:p.armyStartPower,maxSoldierPower:p.maxSoldierPower,soldierCount:p.soldierCount,maxSoldierCount:p.maxSoldierCount,soldierBeforeStart:p.soldierBeforeStart||[],extraPowers:p.extraPowers||[],powerTabMap:p.powerTabMap||[],otherTabPowerInfo:p.otherTabPowerInfo||null,injuredRate:p.injured_rate,injuredRateBreakdown:p.injured_rate_breakdown||[],deadRateBreakdown:p.dead_rate_breakdown||[],soldierEleven:p.soldierEleven||null,dominatorTrain:pr.dominator?.dominatorTrainInfos||[],deco:pr.deco||[],honorWall:pr.honorWall||[],weaponStrengTotalLv:p.weaponStrengTotalLv||0,crystalTalent:p.crystalTalent||null,specialUnitType:p.specialUnitType||0,contentId:p.contentId||0,heroes:Array.from({length:5},(_,z)=>{
 const u=get(j*5+1+z);if(u?.unitType!==1)throw Error('不支持的阵容布局')
 const reportHp=reportHpFields(u.hpBeforeStart,u.maxHp)
 return {id:u.heroId,...(reportHp?{reportHp}:{}),name:(heroes[u.heroId]||legacyHeroes[u.heroId])?.name||'#'+u.heroId,level:u.heroLevel,star:u.rankLv,hp:Number(u.hpBeforeStart||u.maxHp),weapon:u.weaponLevel||0,wp:u.weaponPower,weaponStrengthen:u.weaponStrengthen||[],gear:(u.equipInfos||[]).sort((a,b)=>slot(a)-slot(b)),skills:u.skillInfos,effects:u.effects,damage:u.stat?.damage||0,crit:u.stat?.critNum||0,stat:u.stat||null,unitIndex:u.index,soldiers:(u.soldierBeforeStart||[]).map(e=>e.value||e),maxHp:Number(u.maxHp||0),hpAfter:u.hp==null?null:Number(u.hp)}
 })}})}
 const participantPair=participants.finish(r.player)
 const validTroopHeader=envelope.finish(report,participantPair)
 if(validTroopHeader&&participantPair){
  playerOrigins.set(report,participantPair)
  if(report.type===8){dvaSource.finish(report,r.units);swiftOpening.finish(report,r.units)}
 }
 if(wireEvidence){
  wireEvidence.finish(report,r,noncombined)
  if(openingWire&&noncombined) noncombinedOpenings.add(report)
 }
 aidHp.finish(report,r,!!(noncombined&&validTroopHeader&&participantPair),openingWire)
 // Keep only opening projection, no outcomes or additional data reads. Distinct
 // source objects require corroborated private participant identifiers.
 const aidGraph=validTroopHeader&&standaloneOpeningSource({reportId:report.id},report,report)&&participantPair?.every(x=>typeof x==='string'&&x.length>0)&&hasLuciusAidHpWireWitness(report)?snapshotAidReport(report):null
 aidOrigins.set(report,aidGraph?Object.freeze({id:report.id,pair:participantPair,graph:aidGraph}):null)
 if(deploy && noncombined && validTroopHeader) deployments.set(report,deploy.finish(r,report))
 return report
}
export const slot=gearSlot
// The six drone components travel as ids in progress.equipId, in no particular
// order, with the matching experience in progress.exp. An id is slot * 100 + level.
export function droneComponents(pr={}){
 const exp=pr.exp||[]
 return (pr.equipId||[]).map((id,k)=>({id,slot:Math.floor(id/100)%10,level:id%100,exp:exp[k]||0})).sort((a,b)=>a.slot-b.slot)
}
// Every source the battle mail folds into its combat details, tagged so the view can group them.
const SOURCES=[['science',(pr,p)=>pr.scienceEffects],['deco',pr=>pr.decoEffects],['skin',pr=>pr.skinProgress?.skinEffects],['other',pr=>(pr.otherEffects||[]).flatMap(t=>t.effects||[])],['extra',pr=>pr.extraEffects],['card',(pr,p)=>p.battleCard?.effects],['unit',(pr,p)=>p.soldierEleven?.effects]]
export function buffs(p,pr={}){return SOURCES.flatMap(([src,pick])=>(pick(pr,p)||[]).map(e=>({id:e.id,val:e.val,src})))}
