import {stormScopeOf} from './sim41-dva-overdrive.js'
import {boundedSpeedClock} from './sim41-bounded-speed-clock.js'
import {heroSkills} from './dict/heroskills.js'
import {skillOf} from './skillmodel.js'
import {skillName} from './dict/skillnames.js'
const HERO=50017,NORMAL=501755,HIT=501775,MARKER=501742,KIND='dva-storm-common-window'
const normal=heroSkills[HERO]?.skills?.find(s=>s.id===NORMAL),tactic=heroSkills[HERO]?.skills?.find(s=>s.id===HIT)
const fitted=skillOf(NORMAL)
// Protect the unboosted table denominator from changes to the learned interval.
const sourceOK=normal?.na===1&&normal.iv===1350&&normal.cd===1650&&fitted?.intervalMs===675&&
 tactic?.bf===String(MARKER)&&tactic.bc==='4'
export function stormGrantHits(hits) {
 return [1,2].every(slot=>hits.filter(h=>h.slot===slot&&Number.isFinite(h.damage)&&h.damage>0).length===1)
}
export function makeStormRun(openings,units,useBuffs){
 if(!sourceOK||!useBuffs||!openings||units.some(t=>t.length!==5))return null
 const scopes=openings.map(o=>{
  const q=stormScopeOf(o)
  if(!q||!q.prepared.every((t,j)=>t.every((u,k)=>u===units[j][k])))return null
  const sk=units[q.side][q.slot-1].skills[q.normalIndex]
  return sk===q.normal&&sk.id===NORMAL&&sk.at===1650&&sk.every===1350?q:null
 })
 if(!scopes.some(Boolean))return null
 return scopes.map(scope=>scope?{scope,clock:null,grant:false}:null)
}
function aliveAndQuiet(state,hp,carried,at){
 const j=state.scope.side,k=state.scope.slot-1
 return hp[j].slice(0,5).every(v=>v>0)&&
  ![...carried[j][k].values()].some(b=>b.until>at&&b.effects.has(75650))
}
function cancel(state,next) {
 if(!state?.clock)return
 const restore=state.clock.withdraw()
 if(restore!==null)next[state.scope.side][state.scope.slot-1][state.scope.normalIndex]=restore
}
// At a known same-time conflict withdraw pending acceleration rather than
// invent an ordering rule. Collect first, so mirrored cases cannot privilege A.
export function cancelStormTies(states,next,hp){
 if(!states)return
 const clashes=states.filter(st=>{
  const due=st?.clock?.pending?.fast
  if(due===undefined)return false
  let n=0
  for(const [j,team] of next.entries())for(const [k,row] of team.entries())
   if(hp[j][k]>0)for(const t of row)if(t===due)n++
  return n>1
 })
 for(const st of clashes)cancel(st,next)
}
export function settleStorm(states,{aj,ak,as,at,dvaImpact,hits,next,hp,carried,grants,shortened}){
 if(!states)return
 const st=states[aj]
 if(st&&ak===st.scope.slot-1){
  if(dvaImpact&&!st.grant&&aliveAndQuiet(st,hp,carried,at)&&stormGrantHits(hits)){
   st.grant=true;grants[aj]++;st.clock=boundedSpeedClock(at,1350,675,4000)
  }
  if(st.clock&&as===st.scope.normalIndex){
   if(st.clock.complete(at))shortened[aj]++
   if(aliveAndQuiet(st,hp,carried,at)){
    const due=st.clock.propose(at)
    if(due!==null)next[aj][ak][as]=due
   }else cancel(st,next)
  }
 }
 for(const s of states)if(s?.clock&&!aliveAndQuiet(s,hp,carried,at))cancel(s,next)
}
export function dvaStormReceipt(opening,grants,shortened){
 const scope=stormScopeOf(opening)
 if(!scope||!Number.isSafeInteger(grants)||grants<=0||!Number.isSafeInteger(shortened)||shortened<0)return null
 return {kind:KIND,side:scope.side,slot:scope.slot,heroId:HERO,skillId:HIT,stacks:5,
  baseRepeatMs:1350,fastRepeatMs:675,minimumWindowMs:4000,grants,shortened,evidence:'source-tooltip-estimate',
  reportVerified:false,sourceVersion:'1.0.328'}
}
export function dvaStormNotes(rows,lang){
 const texts={en:'Five-Aircraft estimate: after a qualifying hit, DVA’s later basic attacks can recur at 675 ms only inside the shared duration window. Opening speed is assumed absent; the 4/5-second duration and refresh remain unverified.',
 zh:'五飞机阵容估算：符合条件的命中后，DVA仅在共同有效时间内以675毫秒间隔继续普攻。假定开局无攻速加成；4/5秒持续时间及刷新尚未验证。',
 de:'Schätzung für fünf Lufteinheiten: Nach einem qualifizierten Treffer können DVAs Folge-Normalangriffe im gemeinsamen Zeitfenster alle 675 ms erfolgen. Kein anfänglicher Tempobonus angenommen; Dauer (4/5 s) und Erneuerung unbestätigt.'}
 const l=['en','de','zh'].includes(lang)?lang:'en'
 return (rows??[]).filter(r=>r?.kind===KIND&&r.heroId===HERO&&r.skillId===HIT&&
  [0,1].includes(r.side)&&Number.isSafeInteger(r.shortened)&&r.shortened>=0&&Number.isSafeInteger(r.grants)&&r.grants>0)
  .map(r=>'AB'[r.side]+' DVA · '+skillName(HIT,l).replace(/<[^>]*>/g,'').trim()+(l==='zh'?'：':': ')+texts[l]+
   (l==='zh'?' 本批已缩短的实际普攻：'+r.shortened+' 次。':l==='de'?' Tatsächlich verkürzte Normalangriffe: '+r.shortened+'.':' Actual shortened normal attacks: '+r.shortened+'.'))
}
