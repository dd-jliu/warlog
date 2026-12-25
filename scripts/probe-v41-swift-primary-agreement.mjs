// Decision-only, detached synthetic probe. Nothing in the application imports it.
import {readFile} from 'node:fs/promises'
import {heroArmy} from '../src/lookup.js'
import {heroSkills} from '../src/dict/heroskills.js'
import {weaponSkillCaps} from '../src/dict/weaponcaps.js'
import {comparePrimaryHp} from './audit-v41-swift-primary-hp.mjs'

const SWIFT=50015, BASIC=501545, EFFECT=5015450, WEAPON=5015, AT=1350
const skills=new Map(heroSkills[SWIFT].skills.map(s=>[s.id,s]))
const own=(o,k)=>o&&Object.getOwnPropertyDescriptor(o,k)?.value
const positive=n=>Number.isSafeInteger(n)&&n>0
const hpValue=n=>Number.isFinite(n)&&n>0
const skip=(reason,comparisons={})=>({primary:null,reason,...comparisons})

function plan(f,mode) {
  const {raw,units,hp,heroCount,side,actor,at,tie,live,targets,skill,before,after}=f
  if(mode!==8) return skip('ordinary-pvp-unverified')
  if(at!==AT) return skip('not-first-stock-issue')
  if(tie) return skip('same-clock-tie')
  const foe=1-side, seen=new Set(), source=[]
  for(const [j,team] of raw.entries()) {
    if(own(team,'gorilla')!=null||own(team,'droneUnit')!=null||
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
         !hpValue(own(p,'hp'))||u.hp!==p.hp||!Number.isFinite(hp[j][k])||
         seen.has(instance)||ids.has(id)) return skip('original-identity-unverified')
      seen.add(instance); ids.add(id)
      if(j!==foe) continue
      if(own(p,'eligible')!==true) return skip('complete-eligibility-unverified')
      const max=own(p,'maxHp')
      if(own(p,'hpProvenance')!=='authored-opening-and-max'||!hpValue(max)||max<p.hp)
        return skip('opening-or-max-unverified')
      source.push({slot:k+1,openingHp:p.hp,maxHp:max,hp:hp[j][k]})
    }
  }
  const caster=raw[side].heroes[actor], me=units[side][actor], def=skills.get(BASIC)
  const entries=own(caster,'skills'), weapon=own(caster,'weapon')
  const normals=Array.isArray(entries)?entries.filter(c=>skills.get(c?.skillId)?.na===1):[]
  const carry=normals[0], lv=own(carry,'skillLv'), slot=own(carry,'slot')
  if(own(caster,'id')!==SWIFT||own(caster,'star')!==5||own(caster,'weaponIdentity')!==WEAPON||
     !positive(weapon)||!weaponSkillCaps[weapon]||!positive(lv)||lv>weaponSkillCaps[weapon]||
     !Number.isSafeInteger(slot)||slot<0||normals.length!==1||own(carry,'skillId')!==BASIC||
     own(carry,'pvpEffectId')!==EFFECT||entries.some(c=>!skills.has(own(c,'skillId')))||
     entries.filter(c=>own(c,'slot')===slot).length!==1||heroSkills[SWIFT]?.weapon!==WEAPON||
     def?.g!==501540||def.s!==5||def.na!==1||def.oc!=='2'||def.bf!=='501520'||hp[side][actor]<=0)
    return skip('exact-exclusive-carry-unverified')
  if(me?.skills.filter(s=>skills.get(s?.id)?.na===1).length!==1||skill.id!==BASIC||
     skill.at!==AT||skill.every!==AT||skill.enemyCount!==1||!(skill.ratio>0)||skill.rule!==null||
     skill.shield!==null||skill.buffs?.length!==0||targets.length!==1||after-before!==1||!live.includes(targets[0]))
    return skip('native-primary-shape-unverified')
  const candidates=source.filter(x=>x.hp>0)
  if(candidates.length!==live.length||candidates.some(x=>!live.includes(x.slot-1)))
    return skip('live-eligibility-mismatch')
  const comparison=comparePrimaryHp(candidates)
  if(comparison.byOpening===null||comparison.byMax===null) return skip('unproved-ratio-or-tie',comparison)
  if(comparison.byOpening!==comparison.byMax) return skip('denominator-disagreement',comparison)
  return {primary:comparison.byOpening,...comparison,reason:source.every(x=>x.openingHp===x.maxHp)
    ?'verified-full-opening':'both-denominators-agree'}
}

const entry=new URL('../src/sim41-core.js',import.meta.url)
function once(src,from,to) {
  if(src.split(from).length!==2) throw Error(`Detached Swift seam drift: ${from}`)
  return src.replace(from,()=>to)
}
async function isolatedCore() {
  let src=(await readFile(entry,'utf8')).replace(/(\bfrom\s*)'(\.\/[^']+)'/g,
    (_m,from,ref)=>from+"'"+new URL(ref,entry).href+"'")
  const rand='  const rand = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)'
  src=once(src,rand,'  let draws = 0\n'+rand.replace('const rand =','const nextRand =')+
    '\n  const rand = () => { draws++; return nextRand() }')
  src=once(src,'    let t = cap','    let t = cap, previousIssue = null')
  src=once(src,'      t = at\n','      t = at\n      const tie = seen!==1||previousIssue===at\n      previousIssue = at\n')
  src=once(src,'        let targets = []','        const before = draws\n        let targets = []')
  const payout='        // What the caster carries and what the target carries, against the state the ratio was'
  src=once(src,payout,`        const observation = sk.id===${BASIC} ? opts.swiftProbe({raw:[a,b], side:aj, actor:ak,\n`+
    '          at,tie,units,hp,heroCount:heroes,skill:sk,live,targets,before,after:draws,selectedSeed:seed}) : null\n'+payout)
  src=once(src,'        }\n      }\n\n      const baseBarrier=murphyBaseGrants&&useBuffs&&ak<heroes[aj]&&murphyBaseCastSpec(me,sk)',
    '        }\n        if(observation) Object.assign(observation,{awardDraws:draws-observation.after,paidSeed:seed})\n'+
    '      }\n\n      const baseBarrier=murphyBaseGrants&&useBuffs&&ak<heroes[aj]&&murphyBaseCastSpec(me,sk)')
  return (await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))).simulate4
}
let trial
export async function probeSwiftAgreedPrimary(a,b,model,lineups,{mode}={}) {
  if([a,b].some(s=>s&&Object.hasOwn(s,'reportId'))) throw TypeError('This probe accepts authored synthetic fixtures only')
  trial??=isolatedCore()
  const issues=[]
  const result=(await trial)(a,b,model,1,{demoLineups:lineups,trace:true,swiftProbe:f=>{
    const row={...plan(f,mode),at:f.at,side:f.side,slot:f.actor+1,incumbent:f.targets.map(k=>k+1),
      before:f.before,after:f.after,selectedSeed:f.selectedSeed}
    issues.push(row)
    return row
  }})
  return {result,issues}
}
