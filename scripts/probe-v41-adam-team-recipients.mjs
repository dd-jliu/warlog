// Detached research; the application does not import it. No report input.
import { readFile } from 'node:fs/promises'
import { heroSkills } from '../src/dict/heroskills.js'
import { heroArmy } from '../src/lookup.js'
import { simulate4WithEngine } from '../src/sim41.js'

const HERO=50022, SKILL=502255, EFFECT=5022550, TEAM=502272, DEFENSE=75251
const catalog=new Map(heroSkills[HERO].skills.map(s=>[s.id,s]))
const counterFamily=id=>[502210,502250].includes(catalog.get(id)?.g)
const levels=new Set([26,33,36,37,40])
const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const uint=n=>Number.isSafeInteger(n)&&n>=0
const positive=n=>uint(n)&&n>0
const weight=n=>Number.isFinite(n)&&n>0
const no=reason=>({reason,slots:null})

function scope({raw,me,unit,hp,heroCount,actor,skill,buff},mode) {
  if(mode!==8) return no('ordinary-fixture-unverified')
  const team=own(raw,'heroes'), summons=own(raw,'summons')
  if(!Array.isArray(team)||team.length!==heroCount||!(heroCount>=1&&heroCount<=5)||
     !Array.isArray(summons)||summons.length) return no('original-roster-unverified')
  const instances=new Set(), ids=new Set()
  for(let k=0;k<heroCount;k++) {
    const p=own(team,k), u=unit[k], id=own(p,'id'), instance=own(p,'originalInstance')
    if(!positive(instance)||!positive(id)||!heroArmy(id)||own(p,'unitType')!==1||
       own(p,'summonId')!==undefined||own(p,'originalSlot')!==k+1||
       u?.id!==id||u?.slot!==k+1||u?.gorilla!==false||u.target===false||
       !Number.isFinite(hp[k])||!Number.isFinite(own(p,'hp'))||
       u.hp!==p.hp||instances.has(instance)||ids.has(id))
      return no('original-identity-unverified')
    instances.add(instance)
    ids.add(id)
  }
  // Support occupancy may be known while marker eligibility is unknown.
  // Never promote a support ordinal to a regular slot, or admit summons.
  let k=heroCount
  for(const [key,type,slot,targetable] of [['gorilla',4,6,true],['droneUnit',2,7,false]]) {
    const p=own(raw,key)
    if(p===undefined) continue
    const id=own(p,'id'), instance=own(p,'originalInstance'), u=unit[k++]
    if(!positive(id)||!positive(instance)||own(p,'unitType')!==type||own(p,'originalSlot')!==slot||
       own(p,'summonId')!==undefined||u?.id!==id||u?.slot!==slot||u?.target!==targetable||
       instances.has(instance)||ids.has(id))
      return no('support-identity-unverified')
    instances.add(instance)
    ids.add(id)
  }
  if(k!==unit.length) return no('support-identity-unverified')
  const source=own(team,actor), weapon=own(source,'weapon'), carries=own(source,'skills')
  const matches=Array.isArray(carries)?carries.filter(c=>counterFamily(own(c,'skillId'))):[]
  const c=matches[0], lv=own(c,'skillLv'), slot=own(c,'slot')
  const d=catalog.get(SKILL)
  if(own(source,'id')!==HERO||own(source,'star')!==5||!(hp[actor]>0)||
     !uint(weapon)||weapon<10||weapon>30||!Array.isArray(carries)||carries.length>64||
     carries.some(s=>!catalog.has(own(s,'skillId')))||matches.length!==1||
     own(c,'skillId')!==SKILL||own(c,'pvpEffectId')!==EFFECT||!levels.has(lv)||
     !uint(slot)||carries.filter(s=>own(s,'slot')===slot).length!==1||
     d?.g!==502250||d.s!==5||d.at!==2)
    return no('exact-5022550-carry-unverified')
  if(me?.skills?.filter(s=>counterFamily(s.id)).length!==1||skill.id!==SKILL||
     skill.buffs?.length!==2||skill.buffs.filter(b=>b.id===502225&&b.onEnemy===false).length!==1||
     skill.enemyCount!==0||skill.ratio!==0||skill.shield!==null||
     buff.id!==TEAM||buff.onEnemy!==false||buff.count!==5||!(buff.effects instanceof Map)||
     buff.effects.size!==1||buff.effects.get(DEFENSE)!==.1||!weight(buff.every)||
     !(buff.slots instanceof Map)||buff.slots.size!==5||
     [1,2,3,4,5].some(s=>!weight(buff.slots.get(s)))||!weight(buff.selfWeight))
    return no('compiled-team-marker-drift')
  return {reason:'typed-regular-slot-projection',slots:Array.from({length:heroCount},(_,i)=>i)}
}

const origin=new URL('../src/sim41-core.js',import.meta.url)
const entry=new URL('../src/sim41.js',import.meta.url)
const moduleURL=src=>'data:text/javascript;base64,'+Buffer.from(src).toString('base64')
const absolute=(src,url)=>src.replace(/(\bfrom\s*)'(\.\/[^']+)'/g,
  (_,lead,rel)=>lead+"'"+new URL(rel,url).href+"'")
function once(src,key,to) {
  if(src.split(key).length!==2) throw Error('Adam recipient shadow source drift: '+key)
  return src.replace(key,()=>to)
}
async function loadShadow() {
  let core=absolute(await readFile(origin,'utf8'),origin)
  const pool='          const pool = slots\n            .filter(k => hp[side][k] > 0)'
  core=once(core,pool,`          const audit = me.id===${HERO}&&sk.id===${SKILL}&&buff.id===${TEAM}&&buff.onEnemy===false ?
            opts.probeAdamTeam?.({side,actor:ak,raw:aj===0?a:b,me,unit:units[side],hp:hp[side],
              heroCount:heroes[side],skill:sk,buff,at,seed}) : null
          const pool = (audit?.route ?? slots)
            .filter(k => hp[side][k] > 0)`)
  const tail='            pool.splice(i, 1)\n          }\n        }\n      }\n      if (useShields'
  core=once(core,tail,
    '            if (audit) audit.draws.push({ordinal:k+1,slot:target.slot,id:target.id,regular,seed,\n'+
    '              written:carried[side][k].get(buff.id)?.until===at+buff.every})\n'+
    '            pool.splice(i, 1)\n          }\n          if (audit) audit.seedOut=seed\n        }\n      }\n      if (useShields')
  let selected=await readFile(entry,'utf8')
  selected=once(selected,"from './sim41-core.js'","from '"+moduleURL(core)+"'")
  return (await import(moduleURL(absolute(selected,entry)))).simulate4WithEngine
}
let cached
export async function probeAdamTeamRecipients(a,b,model,{mode,policy='observe',engineVersion='v4.1'}={}) {
  if(!['off','observe','regular-only'].includes(policy)) throw Error('Unknown detached Adam policy')
  const options={engineVersion,trace:true}
  if(policy==='off'||engineVersion!=='v4.1') {
    return {result:simulate4WithEngine(a,b,model,1,options),observations:[]}
  }
  cached??=loadShadow()
  const observations=[]
  const result=(await cached)(a,b,model,1,{...options,probeAdamTeam:f=>{
    const verified=scope(f,mode)
    const row={side:f.side,casterSlot:f.actor+1,at:f.at,skillId:SKILL,markerId:TEAM,
      reason:verified.reason,every:f.buff.every,stat:f.buff.effects.get(DEFENSE),
      seedIn:f.seed,seedOut:f.seed,route:policy==='regular-only'?verified.slots:null,
      // Unknown is not a denied game recipient.
      supportEligibility:'unknown',draws:[]}
    observations.push(row)
    return row
  }})
  return {result,observations}
}
