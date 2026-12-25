// WL-398: isolated source-estimate of one Lucius EW30 shield-break speed layer.
// Exact authored shield objects are tagged in the current run. Nothing is paid
// for expiry/overwrite/aggregate shield disappearance, and existing clocks are
// never retroactively rescaled. The DVA speed clock is strictly mutually exclusive.
import {heroSkills} from './dict/heroskills.js'
import {skillOf} from './skillmodel.js'
import {skillName} from './dict/skillnames.js'
import {read,hasNoncombinedOpening,isOriginalPlayerBattle} from './read.js'
import {originalOpeningWire,originalOpeningActorLevel,hasTenRegularOpening} from './opening-wire.js'
import {standaloneOpeningSource,contradictsBoundOpening,boundToOpenedSource,contradictsBoundPlayerBattle} from './gorilla-entry-source.js'
import {luciusAidParentLink,soleLuciusAidHolder} from './sim41-lucius-aid-parent.js'
import {boundedSpeedClock} from './sim41-bounded-speed-clock.js'
const HERO=50021,NORMAL=502145,TEAM=502165,AID=502190,MARKER=502124,KIND='lucius-break-single-speed-window'
const BASE=1000,FAST=943,WINDOW=5000
// Pinned 1.0.328 type-1 property 75650 direct writers, plus its two
// shield-conversion sources. Unknown/ambiguous carried rows abstain.
export const luciusBreakCompetingMarkers=Object.freeze([2,5,101,102,103,104,105,106,107,108,200,201,207,1001,1004,1007,1010,1026,1027,1044,2003,501332,501742,502124,810020,810021,810022,810023,810024,810025,810026,810220,810221,810222,810223,810224,810225,810226,502122,502123].sort((a,b)=>a-b))
const speedMarkers=new Set(luciusBreakCompetingMarkers.map(String))
const sourceSkill=(hero,id)=>heroSkills[hero]?.skills?.find(s=>s.id===id)
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const int=Number.isSafeInteger,finite=Number.isFinite,typed=(w,v)=>w?.status==='present'&&Object.is(w.value,v)
const sourceOK=sourceSkill(HERO,NORMAL)?.na===1&&sourceSkill(HERO,NORMAL)?.iv===BASE&&sourceSkill(HERO,NORMAL)?.cd===BASE&&
 skillOf(NORMAL)?.intervalMs===BASE&&sourceSkill(HERO,TEAM)?.bf?.split('|').includes('502122')&&sourceSkill(HERO,AID)?.bf==='502123'
// Require owned data properties, not inherited/accessor declarations. Saved
// player rows omit type/address/awakening/summon; if present they must agree
// exactly with the corresponding ordinary-v8 wire actor. Raw unit and
// displayed hero addresses are mandatory because the reader supplies them.
const owned=(o,k)=>{const d=o&&typeof o==='object'&&Object.getOwnPropertyDescriptor(o,k);return !!d&&'value' in d}
const optional=(o,k,v)=>!(k in o)||owned(o,k)&&Object.is(own(o,k),v)
const dense=(a,n)=>Array.isArray(a)&&a.length===n&&Array.from({length:n},(_,i)=>owned(a,i)).every(Boolean)
const optionalRows=(o,k)=>!(k in o)?[]:owned(o,k)?own(o,k)??[]:null
const rowsEqual=(a,b,keys)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&
 dense(a,a.length)&&dense(b,b.length)&&Array.from({length:a.length},(_,i)=>i).every(i=>{
   const x=own(a,i),y=own(b,i);return x&&y&&typeof x==='object'&&typeof y==='object'&&keys.every(k=>
     (!(k in x)||owned(x,k))&&(!(k in y)||owned(y,k))&&Object.is(own(x,k),own(y,k)))
 })
const regularIdentity=(q,idx,unit=false,display=false)=>q&&typeof q==='object'&&
 optional(q,'unitType',1)&&optional(q,'unitIndex',idx)&&optional(q,'index',idx)&&optional(q,'awakenLv',0)&&optional(q,'summonId',0)&&
 (!display||own(q,'unitIndex')===idx)&&(!unit||(own(q,'index')===idx&&own(q,'unitType')===1&&Object.is(own(q,'awakenLv'),0)&&Object.is(own(q,'summonId'),0)))
const noSupport=o=>o&&typeof o==='object'&&['gorilla','droneUnit','ape','drone'].every(k=>
 !(k in o)||owned(o,k)&&[undefined,null,false,0].includes(own(o,k)))
// A mutable normalized ten-unit list must corroborate the private topology
// captured when the bytes were decoded; removing an original support (even
// a zero-HP one) cannot turn an enhanced eleven-unit report into a ten-unit
// witness. For a plain displayed view fresh typed cached bytes are required.
const normalizedTen=v=>{
 const units=own(v,'units'),sides=own(v,'sides')
 return dense(units,10)&&dense(sides,2)&&new Set(units.map(u=>own(u,'index'))).size===10&&
 units.every(u=>int(own(u,'index'))&&own(u,'index')>=1&&own(u,'index')<=10&&own(u,'unitType')===1&&
   Object.is(own(u,'summonId'),0)&&optional(u,'unitIndex',own(u,'index')))&&sides.every(noSupport)
}
const scopeProofs=new WeakMap(),browserProofs=new WeakMap()
const identity=(p,view,r)=>p&&[0,1].includes(own(p,'side'))&&typeof own(p,'reportId')==='string'&&
 own(p,'reportId')===own(r,'id')&&own(view,'id')===own(r,'id')&&
 standaloneOpeningSource(p,view,r)&&!contradictsBoundOpening(p,8)&&!contradictsBoundPlayerBattle(p,view,r)&&boundToOpenedSource(p,view,r)!==false
// Already-opened bytes only. Do not feed this enhanced source into other hero
// policies. Save both selections to recheck after UI edits, and act on each
// side's actual report rather than borrowing a peer's display.
export function luciusBreakSpeedReport(p,view,bytes,selected=p){
 try{
   if(!p||!selected||!view||!bytes&&!hasNoncombinedOpening(view))return null
   const r=bytes?read(bytes,{openingWire:true}):view
   if(!hasNoncombinedOpening(r)||!isOriginalPlayerBattle(view,r)||own(p,'side')!==own(selected,'side')||
      ![p,selected].every(q=>identity(q,view,r)&&quietRoster(q,view,r)))return null
   const token=Object.freeze({});browserProofs.set(token,{p,selected,view,r,id:own(r,'id'),side:own(p,'side')});return token
 }catch{return null}
}
function quietRoster(p,view,r){
 const side=own(p,'side'),heroes=own(p,'heroes')
 if(!hasNoncombinedOpening(r)||!hasTenRegularOpening(r)||(hasNoncombinedOpening(view)&&!hasTenRegularOpening(view))||
    own(r,'type')!==8||own(r,'version')!==8||own(view,'type')!==8||own(view,'version')!==8||
    !isOriginalPlayerBattle(view,r)||!normalizedTen(r)||!normalizedTen(view)||!dense(heroes,5)||!noSupport(p)||
    new Set(heroes.map(h=>own(h,'id'))).size!==5)return false
 for(let k=0;k<5;k++){
   const h=own(heroes,k),idx=side*5+k+1,heroId=own(h,'id'),level=own(h,'level'),
     who={reportId:own(r,'id'),side,slot:k+1,heroId},w=originalOpeningWire(r,who)
   if(!regularIdentity(h,idx)||!w||!int(level)||originalOpeningActorLevel(r,who)!==level||
      !typed(w.rank,own(h,'star'))||!typed(w.weapon,own(h,'weapon'))||!typed(w.awakening,0)||
      !(w.summon?.status==='absent'||typed(w.summon,0))||!w.projection||!int(own(h,'hp'))||own(h,'hp')<0||
      w.projection.hp!==own(h,'hp')||w.skillCarry?.status!=='present'||!w.skillCarry.rows.length||
      !rowsEqual(own(h,'skills'),w.skillCarry.rows,['slot','skillId','skillLv'])||
      !rowsEqual(own(h,'effects'),w.projection.effects,['effectId','value'])||
      !rowsEqual(optionalRows(h,'gear'),w.projection.gear??[],['equipId','equipLv','promote']))return false
   const skills=own(h,'skills'),effects=own(h,'effects')
   if(effects.some(e=>!int(own(e,'effectId'))||!finite(own(e,'value')))||
      new Set(effects.map(e=>own(e,'effectId'))).size!==effects.length||
      new Set(skills.map(s=>own(s,'slot'))).size!==skills.length||new Set(skills.map(s=>own(s,'skillId'))).size!==skills.length||
      skills.some(s=>!int(own(s,'slot'))||own(s,'slot')<1||own(s,'slot')>8||!int(own(s,'skillLv'))||own(s,'skillLv')<1||
        own(s,'skillLv')>40||!sourceSkill(heroId,own(s,'skillId'))))return false
   // An already-enhanced displayed original is an independent typed witness.
   // Matching mutable normalized fields cannot repair contradictory wire fields.
   if(view!==r&&hasNoncombinedOpening(view)){
     const displayed=originalOpeningWire(view,who)
     if(!displayed||JSON.stringify(displayed)!==JSON.stringify(w))return false
   }
   for(const v of new Set([r,view])){
     const sides=own(v,'sides'),vHeroes=own(own(sides,side),'heroes'),units=own(v,'units')
     if(!dense(sides,2)||!dense(vHeroes,5))return false
     const vHero=own(vHeroes,k),vUnit=units.filter(u=>own(u,'index')===idx)
     const ok=(q,unit=false)=>regularIdentity(q,idx,unit,!unit)&&own(q,unit?'heroId':'id')===heroId&&
       own(q,'hp')===own(h,'hp')&&Object.is(own(q,'weapon'),own(h,'weapon'))&&
       Object.is(own(q,unit?'rankLv':'star'),own(h,'star'))&&own(q,'level')===level&&
       rowsEqual(own(q,'skills'),w.skillCarry.rows,['slot','skillId','skillLv'])&&rowsEqual(own(q,'effects'),w.projection.effects,['effectId','value'])&&
       (unit||rowsEqual(optionalRows(q,'gear'),w.projection.gear??[],['equipId','equipLv','promote']))
     if(!ok(vHero)||vUnit.length!==1||!ok(vUnit[0],true))return false
   }
 }
 return true
}
function origin(p,input){
 const b=browserProofs.get(input),r=b?.r??input,view=b?.view??r,selected=b?.selected??p
 if(!r||!view||!p||!selected||
    (b?b.p!==p||own(p,'side')!==b.side||own(selected,'side')!==b.side||own(p,'reportId')!==b.id||own(selected,'reportId')!==b.id:boundToOpenedSource(p,r)!==true)||
    ![p,selected].every(q=>identity(q,view,r)&&quietRoster(q,view,r)))return null
 return {p,r}
}
const hasSourceWriter=(h,allow)=>h.skills.some(row=>{
 const d=sourceSkill(h.id,row.skillId)
 return !d||String(d.bf??'').split('|').some(x=>speedMarkers.has(x)&&!(allow&&
   ((row.skillId===TEAM&&x==='502122')||(row.skillId===AID&&x==='502123'))))
})
const teamShield=(s)=> {
 const model=skillOf(TEAM),sh=model?.shields,marker=model?.buffs?.[502122]
 return s?.id===TEAM&&s.at===9090&&s.every===9090&&s.ratio===0&&s.enemyCount===0&&
  sh?.durationMs===26184&&marker?.durationMs===26184&&marker.n>0&&Object.keys(marker.effects??{}).length===0&&
  s.shield?.every===8000&&Number.isFinite(s.shield.perAttack)&&s.shield.perAttack>0&&s.shield.perAttack===sh.perAttack&&
  s.shield.perCast===sh.perCast&&s.shield.slots instanceof Map&&s.shield.slots.size===6&&
  [...s.shield.slots].every(([k,v])=>v>0&&v===sh.slots?.[k===6?'gorilla':k])&&
  [...s.shield.slots.values()].reduce((a,b)=>a+b,0)===s.shield.total
}
export function armLuciusBreakSpeed(pair,proofs,teams){
 try{
   for(const t of teams)for(const u of t)scopeProofs.delete(u)
   if(!sourceOK||!Array.isArray(proofs)||proofs.length!==2||teams.some(t=>t.length!==5))return
   const origins=pair.map((p,j)=>origin(p,proofs[j]))
   if(origins.some(o=>!o))return
   for(const [side,team] of teams.entries())for(const [k,u] of team.entries()){
     const link=luciusAidParentLink(u),owner=pair[side].heroes[k]
     if(!link||link.rule.child!==AID||!link.parent||owner.weapon!==30)continue
     const o=origins[side],w=originalOpeningWire(o.r,{reportId:o.r.id,side:o.p.side,slot:k+1,heroId:HERO})
     if(!typed(w?.attackSpeed,0)||owner.effects.filter(e=>e.effectId===75650).length!==1||owner.effects.find(e=>e.effectId===75650)?.value!==0)continue
     if(pair.some((p,j)=>p.heroes.some((h,i)=>hasSourceWriter(h,j===side&&i===k))))continue
     if(teams.some(t=>t.some(v=>v.skills.some(s=>s.buffs?.some(b=>b.effects?.has(75650))))))continue
     const tactic=u.skills.filter(s=>s.id===TEAM)
     if(tactic.length!==1||!teamShield(tactic[0])||link.parent.at!==BASE||link.parent.every!==BASE)continue
     scopeProofs.set(u,{side,k,normal:link.parent,normalIndex:u.skills.indexOf(link.parent),aid:link.child,team:tactic[0],teamIndex:u.skills.indexOf(tactic[0]),prepared:teams.map(t=>[...t])})
   }
 }catch{}
}
const scopesOf=units=>{
 const out=units.map(team=>team.map(u=>scopeProofs.get(u)??null))
 return out.some(t=>t.some(Boolean))?out:null
}
export function makeLuciusBreakRun(units,hp,heroCount,useBuffs,useShields,storm){
 if(!useBuffs||!useShields||storm||units.some(t=>t.length!==5))return null
 const scopes=scopesOf(units);if(!scopes)return null
 const states=scopes.map((team,j)=>team.map((q,k)=>{
   const u=units[j][k],link=luciusAidParentLink(u)
   if(!q||!link||q.normal!==link.parent||q.aid!==link.child||u.skills[q.normalIndex]!==q.normal||!teamShield(q.team)||
      u.skills[q.teamIndex]!==q.team||!q.prepared.every((t,s)=>t.every((v,i)=>v===units[s][i]))||
      units.some(t=>t.slice(5).some(v=>v.skills.length)))return null
   return {scope:q,clock:null,until:-Infinity,blocked:false}
 }))
 return states.some(t=>t.some(Boolean))?{states,tags:new WeakMap(),units,heroCount}:null
}
const state=(run,j,k)=>run?.states[j]?.[k]
const sole=(run,j,k,hp)=>soleLuciusAidHolder(run.units[j],hp[j],run.heroCount[j],k)
const quiet=(carried,j,k,at)=>![...carried[j][k].values()].some(b=>b.until>at&&b.effects.has(75650))
// The same native event time may contain an unexecuted own team shield or
// an even-numbered possible aid-parent completion. Their native grant order
// is not evidence of real simultaneous priority. Other dead regular actors
// and the silent linked-aid child clock are not candidate grants.
export function potentialLuciusShieldAt(run,j,k,{at,next,hp,basics,lastProxy}){
 const s=state(run,j,k)
 if(!s||s.blocked||!sole(run,j,k,hp))return false
 const {teamIndex,normalIndex}=s.scope,row=next[j][k]
 return row[teamIndex]===at||row[normalIndex]===at&&int(basics[j][k])&&basics[j][k]%2===1&&lastProxy[j][k]!==at
}
export function tagLuciusBreakShield(run,j,k,recipient,skill,grant,hp,linkedAid=false){
 const s=state(run,j,k)
 if(!s||recipient!==k||!sole(run,j,k,hp)||
   !(skill===s.scope.team||linkedAid&&skill===s.scope.aid)||
   !(grant.skill===skill.id&&Number.isFinite(grant.left)&&grant.left>0&&int(grant.until)&&int(grant.until-skill.shield.every)&&grant.until-skill.shield.every>=0))return
 run.tags.set(grant,{state:s,grantedAt:grant.until-skill.shield.every})
}
// Only observe actual live grants after stock expiry pruning. Snapshot every
// positive balance before debit so zero old grants can't masquerade as a
// break. Multiple positive native grants are ambiguous, never new credit.
export function beforeLuciusBreakDebit(run,j,k,list,at){
 const s=state(run,j,k);if(!s||s.blocked)return null
 const positive=list.filter(g=>g.until>at&&g.left>0)
 const tagged=positive.filter(g=>run.tags.get(g)?.state===s)
 return tagged.length?{s,tagged:tagged.map(g=>({g,left:g.left,grantedAt:run.tags.get(g).grantedAt})),
   isolated:positive.length===1&&tagged.length===1&&run.tags.get(tagged[0]).grantedAt<at}:null
}
const stats=(counts,side,k)=>counts[side]??=( {slot:k+1,grants:0,shortened:0,ambiguous:0} )
function stop(s,next,at,counts){
 if(s.blocked)return
 const {side,k,normalIndex}=s.scope,pending=s.clock?.pending
 const restore=s.clock?.withdraw()
 // Do not touch an already completed action or a timer owned by another
 // mechanism. Only an unexecuted due previously proposed by this clock.
 if(pending&&restore!==null&&next[side][k][normalIndex]===pending.fast&&pending.fast>=at)
   next[side][k][normalIndex]=restore
 s.blocked=true;stats(counts,side,k).ambiguous++
}
export function finishLuciusBreakDebit(run,probe,{at,hostileRegular,damage,absorbed,hp,carried,next,counts,uncertainPacketClock=false}){
 if(!probe||!(damage>0&&absorbed>0))return null
 const {s,tagged,isolated}=probe,{side,k}=s.scope
 // Kimberly's compressed multi-packet arrivals and pending same-clock shield
 // grants are not independently ordered break evidence. Even a partial
 // payment here makes future attribution uncertain. Keep previous completed
 // acceleration; only withdraw the pending future proposal.
 if(uncertainPacketClock||tagged.some(({grantedAt})=>grantedAt===at)){stop(s,next,at,counts);return null}
 const depleted=tagged.filter(({g,left})=>left>0&&g.left===0)
 if(!depleted.length)return null
 if(!hostileRegular||!isolated||!(hp[side][k]>0)||!sole(run,side,k,hp)||!quiet(carried,side,k,at)||at<s.until||!int(at)){
   stop(s,next,at,counts);return null
 }
 if(s.blocked)return null
 const {g,left}=depleted[0]
 if(absorbed!==left){stop(s,next,at,counts);return null}
 s.clock=boundedSpeedClock(at,BASE,FAST,WINDOW);s.until=at+WINDOW
 stats(counts,side,k).grants++
 return {markerId:MARKER,shieldSkillId:g.skill,until:s.until,evidence:'modeled-isolated-debit'}
}
// Collect all conflicts before withdrawal to avoid side-order preference.
export function cancelLuciusBreakTies(run,next,hp,counts,at){
 if(!run)return
 const clashes=run.states.flat().filter(s=>{
   const due=s?.clock?.pending?.fast
   if(due===undefined||s.blocked)return false
   let n=0
   for(const [j,t] of next.entries())for(const [k,row] of t.entries())if(hp[j][k]>0)
     for(const v of row)if(v===due)n++
   return n>1
 })
 for(const s of clashes)stop(s,next,at,counts)
}
export function settleLuciusBreak(run,{aj,ak,as,at,hits,next,hp,carried,counts}){
 if(!run)return
 const s=state(run,aj,ak)
 if(s?.clock&&!s.blocked&&as===s.scope.normalIndex){
   if(s.clock.complete(at))stats(counts,aj,ak).shortened++
   if(hits.length&&sole(run,aj,ak,hp)&&quiet(carried,aj,ak,at)){
     // No retiming of a pending normal at the instant of break; both the
     // stock and shortened repeat must lie strictly inside the same window.
     const due=s.clock.propose(at)
     if(due!==null)next[aj][ak][as]=due
   }else if(!sole(run,aj,ak,hp)||!quiet(carried,aj,ak,at))stop(s,next,at,counts)
 }
 for(const v of run.states.flat())if(v?.clock&&!v.blocked&&(!sole(run,v.scope.side,v.scope.k,hp)||!quiet(carried,v.scope.side,v.scope.k,at)))stop(v,next,at,counts)
}
export function luciusBreakSpeedReceipt(r,side){
 if(!r||![0,1].includes(side)||!int(r.slot)||r.slot<1||r.slot>5||!int(r.grants)||r.grants<=0||
    !int(r.shortened)||r.shortened<0||!int(r.ambiguous)||r.ambiguous<0)return null
 return {kind:KIND,side,slot:r.slot,heroId:HERO,markerId:MARKER,weapon:30,baseRepeatMs:BASE,fastRepeatMs:FAST,
   windowMs:WINDOW,grants:r.grants,shortened:r.shortened,ambiguous:r.ambiguous,evidence:'source-tooltip-estimate',reportVerified:false,sourceVersion:'1.0.328'}
}
export function luciusBreakSpeedNotes(rows,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 const text={en:'Isolated own-shield break estimate: as sole living holder, Lucius can use 943 ms for later normal-attack intervals fully inside one 5-second speed window. Pending clocks are not accelerated; stop future estimates for overlapping layers, compressed volley debits or same-clock issued or pending shield grants.',
 zh:'唯一存活持有者的自有护盾扣尽估算：卢修斯仅在单层5秒攻速窗内，对后续完整普攻间隔使用943毫秒。不提前已有计时；重叠叠层、压缩齐射扣盾或同钟已发或待发盾时停止后续估算。',
 de:'Schätzung eines isolierten eigenen Schildbruchs: Als einziger lebender Empfänger kann Lucius spätere Standardangriffe innerhalb eines einzigen 5-Sekunden-Tempofensters im Abstand von 943 ms ausführen. Laufende Intervalle bleiben unverändert; bei überlappenden Stapeln, komprimierten Salventreffern oder zeitgleichen bereits erfolgten oder ausstehenden Schildgaben endet die weitere Schätzung.'}
 return (rows??[]).filter(r=>r?.kind===KIND&&r.heroId===HERO&&r.markerId===MARKER&&r.weapon===30&&[0,1].includes(r.side)&&r.reportVerified===false&&int(r.grants)&&r.grants>0&&int(r.shortened)&&r.shortened>=0)
  .map(r=>'AB'[r.side]+' Lucius · '+skillName(AID,l).replace(/<[^>]*>/g,'').trim()+': '+text[l]+
   (l==='zh'?' 本批已实际缩短普攻 '+r.shortened+' 次。':l==='de'?' Tatsächlich verkürzte Standardangriffe: '+r.shortened+'.':' Actual shortened normals in this trial: '+r.shortened+'.'))
}
