// Detached synthetic research only. Never imported by the application.
import {readFile} from 'node:fs/promises'
import {heroArmy} from '../src/lookup.js'
import {heroSkills} from '../src/dict/heroskills.js'

const HERO=50026, SKILL=502615, EFFECT=5026150, SELF=502615, MITIGATION=502635, SHIELD=502600
const catalog=new Map(heroSkills[HERO].skills.map(s=>[s.id,s]))
const positive=n=>Number.isSafeInteger(n)&&n>0
const own=(o,k)=>o&&Object.getOwnPropertyDescriptor(o,k)?.value
const goodWeight=n=>Number.isFinite(n)&&n>0
const skip=(reason,sourceSlot=null)=>({reason,sourceSlot,selected:null})

// The authored certificate states *every* original's adjacency to this
// caster at this issue. It is not derived from slot number, alive count, or
// the old weighted pool. Reject incomplete or stale identity outright.
function select(f,{mode,layouts}) {
  const {side,actor,at,tie,raw,units,hp,heroCount,skill,useBuffs,useShields}=f
  if(mode!==8) return skip('ordinary-pvp-unverified')
  if(tie) return skip('same-clock-tie')
  if(!useBuffs||!useShields) return skip('one-path-disabled')
  const origins=new Set()
  for(const [j,team] of raw.entries()) {
    if(own(team,'gorilla')!==undefined||own(team,'droneUnit')!==undefined||
       !Array.isArray(own(team,'summons'))||team.summons.length) return skip('support-or-summon-unverified')
    const roster=own(team,'heroes')
    if(!Array.isArray(roster)||roster.length!==5||heroCount[j]!==5||units[j].length!==5)
      return skip('original-lineup-incomplete')
    const ids=new Set()
    for(let k=0;k<5;k++) {
      const p=own(roster,k), u=units[j][k], id=own(p,'id'), instance=own(p,'originalInstance')
      if(!positive(instance)||!positive(id)||!heroArmy(id)||own(p,'unitType')!==1||
         own(p,'summonId')!==undefined||own(p,'originalSlot')!==k+1||
         u?.slot!==k+1||u?.id!==id||u?.gorilla!==false||u.target===false||
         !Number.isFinite(own(p,'hp'))||u.hp!==p.hp||!Number.isFinite(hp[j][k])||
         origins.has(instance)||ids.has(id)) return skip('original-identity-unverified')
      origins.add(instance); ids.add(id)
    }
  }
  const caster=raw[side].heroes[actor], me=units[side][actor]
  const def=catalog.get(SKILL), family=s=>catalog.get(s?.skillId)?.g===502610
  const carries=own(caster,'skills'), tactics=Array.isArray(carries)?carries.filter(family):[]
  const carry=tactics[0], lv=own(carry,'skillLv'), slot=own(carry,'slot')
  if(!me||own(caster,'id')!==HERO||own(caster,'star')!==5||hp[side][actor]<=0||
     !Array.isArray(carries)||carries.some(s=>!catalog.has(own(s,'skillId')))||tactics.length!==1||
     own(carry,'skillId')!==SKILL||own(carry,'pvpEffectId')!==EFFECT||!positive(lv)||lv>def?.ml||
     !Number.isSafeInteger(slot)||slot<0||carries.filter(s=>own(s,'slot')===slot).length!==1||
     def?.g!==502610||def.s!==5||def.bf!=='502615|502600|502635') return skip('exact-gold-carry-unverified')
  const self=skill.buffs?.find(b=>b.id===SELF), ally=skill.buffs?.find(b=>b.id===MITIGATION), sh=skill.shield
  if(me.skills.filter(s=>catalog.get(s?.id)?.g===502610).length!==1||skill.id!==SKILL||
     skill.at!==9090||skill.every!==9090||skill.enemyCount!==0||skill.ratio!==0||
     skill.buffs?.length!==2||[self,ally].some(b=>b?.count!==1||b?.onEnemy!==false||
       !(b?.effects instanceof Map)||b.effects.size!==1||!goodWeight(b.effects.get(76050))||
       !goodWeight(b.every)||!(b.slots instanceof Map))||self.slots.size!==0||!goodWeight(self.selfWeight)||
     ally.selfWeight!==0||sh?.every!==9000||!goodWeight(sh?.perCast)||!goodWeight(sh?.perAttack)||
     !(sh?.slots instanceof Map)||!goodWeight(me.attack)||
     [...sh.slots].some(([s,w])=>!positive(s)||s>5||!goodWeight(w))||
     [...sh.slots.values()].reduce((n,w)=>n+w,0)!==sh.total)
    return skip('native-flame-barrier-shape-unverified')
  const matches=Array.isArray(layouts)?layouts.filter(l=>l?.side===side&&l.at===at&&
    l.effectId===EFFECT&&l.casterInstance===caster.originalInstance):[]
  const layout=matches[0]
  if(matches.length!==1||layout.kind!=='authored-complete-adjacency'||!Array.isArray(layout.members)||
     layout.members.length!==5) return skip('layout-unverified')
  const bySlot=new Map(layout.members.map(m=>[m?.slot,m]))
  if(bySlot.size!==5) return skip('layout-identity-unverified')
  const eligible=[]
  for(const [i,p] of raw[side].heroes.entries()) {
    const m=bySlot.get(i+1)
    if(m?.instance!==p.originalInstance||m?.heroId!==p.id||typeof m.adjacent!=='boolean'||
       (i===actor&&m.adjacent)) return skip('layout-identity-unverified')
    if(m.adjacent) eligible.push(i)
  }
  if(eligible.length!==1) return skip(eligible.length?'adjacency-ambiguous':'no-attested-adjacent-ally')
  const k=eligible[0]
  if(!(hp[side][k]>0)) return skip('adjacent-original-depleted',k+1)
  // Without an incumbent share/draw the experiment would be testing a new
  // payout/selection clock too. A source-selected address can still be recorded.
  if(!goodWeight(sh.slots.get(k+1))) return skip('native-shield-share-missing',k+1)
  if(![...ally.slots].some(([s,w])=>hp[side][s-1]>0&&goodWeight(w)))
    return skip('native-ally-draw-missing',k+1)
  return {reason:'exact-live-original-co-recipient',sourceSlot:k+1,selected:k}
}

const entry=new URL('../src/sim41-core.js',import.meta.url)
function once(src,from,to) {
  if(src.split(from).length!==2) throw Error(`Flame Barrier shadow source drift: ${from}`)
  return src.replace(from,()=>to)
}
async function isolatedCore() {
  let src=(await readFile(entry,'utf8')).replace(/(\bfrom\s*)'([^']+)'/g,
    (_m,from,ref)=>from+"'"+new URL(ref,entry).href+"'")
  src=once(src,'  const rand = () =>','  let draws = 0\n  const rand = () => (++draws, (')
  src=once(src,'/ 4294967296)','/ 4294967296)))')
  src=once(src,'    let t = cap','    let t = cap, previousIssue = null')
  src=once(src,'      const sk = me.skills[as]','      const sk = me.skills[as]\n'+
    `      const audit = sk.id===${SKILL} ? opts.startScarlett({side:aj,actor:ak,at,tie:seen!==1||previousIssue===at,\n`+
    '        raw:[a,b],units,hp,heroCount:heroes,skill:sk,useBuffs,useShields,draws}) : null\n'+
    '      previousIssue = at')
  // Consume the same native draw. Redirect only the exact allied mitigation
  // write; the self marker and all other native write guards are unchanged.
  src=once(src,'            if (adamEwSpike &&',`            if (audit?.route!=null && buff.id===${MITIGATION}) {\n`+
    '              carried[side][audit.route].set(buff.id, {until:at+buff.every,effects:buff.effects})\n'+
    '              audit.reduction.push({marker:buff.id,slot:audit.route+1,every:buff.every,stat:buff.effects.get(76050)})\n'+
    '            } else if (adamEwSpike &&')
  const old='              carried[side][selected].set(buff.id, { until: at + buff.every, effects: buff.effects })'
  src=once(src,old,old+'\n              audit?.reduction.push({marker:buff.id,slot:selected+1,every:buff.every,stat:buff.effects.get(76050)})')
  src=once(src,'        for (const p of pool) {','        for (const p of pool) {\n'+
    '          if (audit?.route!=null && p.k!==audit.route) continue')
  const shield='          list.push({ skill: sk.id, until: at + sk.shield.every, left: (amount * p.w) / total })'
  src=once(src,shield,shield+`\n          audit?.shield.push({marker:${SHIELD},slot:units[aj][p.k].slot,every:sk.shield.every,amount:(amount*p.w)/total})`)
  src=once(src,'      note(hits)\n','      if (audit) audit.drawsUsed = draws - audit.drawsBefore\n      note(hits)\n')
  return (await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))).simulate4
}
let trial
export async function probeFlameBarrier(a,b,model,lineups,{mode,layouts,shadow=false}={}) {
  trial??=isolatedCore()
  const casts=[]
  const result=(await trial)(a,b,model,1,{demoLineups:lineups,trace:true,startScarlett:f=>{
    const plan=select(f,{mode,layouts})
    const row={side:f.side,slot:f.actor+1,at:f.at,drawsBefore:f.draws,reason:plan.reason,
      sourceSlot:plan.sourceSlot,route:shadow?plan.selected:null,reduction:[],shield:[]}
    casts.push(row)
    return row
  }})
  return {result,casts}
}
