// Skill-table evidence only. Do not feed this into the simulator or the
// existing settlement totals. A release, a damage entry and an effect differ.
const pos=n=>Number.isSafeInteger(n)&&n>0
const uint=n=>Number.isSafeInteger(n)&&n>=0
const clear=n=>n===undefined||n===null||n===0||n===false
const list=v=>Array.isArray(v)?v:[]
const one=v=>v?.length===1?v[0]:null
const add=(m,key,value)=>{if(!m.has(key))m.set(key,[]);m.get(key).push(value)}
const clock=a=>uint(a?.time)&&uint(a?.order)
const before=(a,b)=>clock(a)&&clock(b)&&a.time<=b.time&&a.order<b.order
const key=a=>[a.casterIndex,a.id,a.skillId,a.effectId??null].join('/')
const branch=a=>[a.casterIndex,a.skillId,a.effectId].join('/')
const phaseStamp=a=>[a.phase,a.time,a.order].join('/')
const skillSort=(a,b)=>b.releases-a.releases||a.skillId-b.skillId

function exactCarry(actor, id) {
  function own(rows){
    const hits=list(rows).filter(s=>s?.skillId===id)
    const s=one(hits)
    return {value:s&&pos(s.skillLv)?s.skillLv:null, unresolved:hits.length>0&&(!s||!pos(s.skillLv))}
  }
  const u=own(actor.raw.skills), h=own(actor.hero.skills)
  return u.unresolved||h.unresolved||u.value!==null&&h.value!==null&&u.value!==h.value
    ? {conflict:true,value:null} : {conflict:false,value:u.value??h.value}
}
function displayLevel(actor, row) {
  const values=row.casts.map(d=>d.skillLevel), positive=[...new Set(values.filter(pos))], carry=exactCarry(actor,row.skillId)
  if (row.levelAmbiguous || values.some(v=>!clear(v)&&!pos(v)) || positive.length>1 ||
      positive.length&&carry.value!==null&&carry.value!==positive[0]){
    return {value:null,source:'conflict'}
  }
  if (positive.length && values.every(pos)) return {value:positive[0],source:'action'}
  if (carry.conflict) return {value:null,source:'conflict'}
  if (carry.value!==null) return {value:carry.value,source:positive.length?'actionAndCarry':'carry'}
  if (positive.length) return {value:positive[0],source:'partialAction'}
  return {value:null,source:'missing'}
}

function roster(report, actions) {
  const all=new Map(), units=new Map(), heroes=new Map()
  const reused=new Set(actions.flatMap(a=>list(a.summonUnit).map(u=>u?.index)).filter(i=>pos(i)&&i<=14))
  for (const u of list(report.units)) if(pos(u?.index))add(all,u.index,u)
  for(const [i,x] of all){
    const u=one(x)
    if(!u||reused.has(i))continue
    if(i<=10&&u.unitType===1)units.set(i,{side:Number(i>5),kind:'hero'})
    if((i===13||i===14)&&u.unitType===4)units.set(i,{side:i-13,kind:'gorilla'})
  }
  for(const [j,s] of list(report.sides).slice(0,2).entries()){
    const raw=new Map()
    for(const h of list(s.heroes))if(pos(h?.unitIndex))add(raw,h.unitIndex,h)
    for(const [i,x] of raw){
      const h=one(x),u=one(all.get(i)),t=units.get(i)
      if(h&&u&&t?.kind==='hero'&&t.side===j&&pos(h.id)&&h.id===u.heroId){
        heroes.set(i,{raw:u,hero:h,side:j,rows:new Map()})
      }
    }
  }
  return {units,heroes}
}
const rowFor=(actor, id)=>{
  if(!actor.rows.has(id))actor.rows.set(id,{skillId:id,casts:[],releases:0,unverifiedReleases:0,levelAmbiguous:false,
    damage:null,hits:0,damageUncertain:false,effect:false,shield:false,miss:false,summon:false,summons:0,periodic:false})
  return actor.rows.get(id)
}
const releaseSignature=a=>JSON.stringify([a.time,a.order,a.skillLevel,a.actionParamType,list(a.targets).map(t=>t?.index)])

export function skillUsageForReport(report) {
  const actions=list(report?.actions).filter(Boolean), {units,heroes}=roster(report,actions)
  const releases=new Map(), choice=new Map(), branches=new Map(), stamps=new Map(), orders=new Map(), unlabelled=[0,0]
  for(const a of actions){
    if(clock(a))add(stamps,phaseStamp(a),a)
    if(uint(a.order))add(orders,a.order,a)
    const actor=heroes.get(a.casterIndex)
    if(!actor||a.phase!==1)continue
    if(!pos(a.skillId)){unlabelled[actor.side]++;continue}
    const row=rowFor(actor,a.skillId)
    if(!pos(a.id)||(a.effectId!=null&&!uint(a.effectId))){row.unverifiedReleases++;continue}
    add(releases,[a.casterIndex,a.id].join('/'),a)
  }
  for(const group of releases.values()){
    const a=group[0], actor=heroes.get(a.casterIndex), k=key(a)
    if(group.every(x=>key(x)===k&&releaseSignature(x)===releaseSignature(a))){
      const row=rowFor(actor,a.skillId)
      row.casts.push(a);row.releases++
      choice.set(k,a)
      if(pos(a.effectId))add(branches,branch(a),a)
    }else{
      for(const id of new Set(group.map(x=>x.skillId))){
        const row=rowFor(actor,id)
        row.unverifiedReleases++
        if(new Set(group.filter(x=>x.skillId===id).map(x=>x.skillLevel).filter(pos)).size>1)row.levelAmbiguous=true
      }
    }
  }

  const stamped=a=>clock(a)&&stamps.get(phaseStamp(a))?.length===1
  const releaseStamped=d=>clock(d)&&stamps.get(phaseStamp(d))?.every(x=>
    key(x)===key(d)&&releaseSignature(x)===releaseSignature(d))
  const exactOrder=(d,a)=>{
    if(!uint(d.order)||!uint(a.order)||d.order>=a.order)return false
    if(clock(d)&&clock(a))return releaseStamped(d)&&stamped(a)&&before(d,a)
    // An opening time may be absent, not 0. Only exact action identity
    // and two unique explicit wire orders can bind this case.
    if(d.time!=null&&!uint(d.time)||a.time!=null&&!uint(a.time))return false
    return orders.get(d.order)?.length===1&&orders.get(a.order)?.length===1
  }

  for(const a of actions){
    if(a.phase!==2&&a.phase!==3&&a.phase!==4&&a.phase!==8)continue
    const actor=heroes.get(a.casterIndex), row=actor?.rows.get(a.skillId)
    if(!row)continue
    const prior=pos(a.id)&&pos(a.effectId)?choice.get(key(a)):null
    const trusted=pos(a.id)&&pos(a.effectId)&&stamped(a)
    const matched=Boolean(prior&&exactOrder(prior,a))
    const targets=new Map()
    for(const t of list(a.targets))if(t)add(targets,t.index,t)
    if(a.phase===2){
      if(!matched||!clear(a.actionParamType)){
        if([...targets.values()].some(xs=>xs.some(t=>t.damage!=null||t.damageDouble!=null||!clear(t.miss)))){
          row.damageUncertain=true
        }
        continue
      }
      for(const [i,x] of targets){
        const t=one(x), u=units.get(i)
        if(!t||!u||u.side===actor.side||!clear(t.attackBack)){
          row.damageUncertain=true
          continue
        }
        const miss=t.miss===1||t.miss===true
        if(miss){
          if(t.damage===undefined||t.damage===null||t.damage===0){
            if(!(t.damageDouble>0)){row.miss=true;if(t.damage===0)row.damage??=0;continue}
          }
          row.damageUncertain=true
          continue
        }
        if(!clear(t.miss)||!uint(t.damage)){
          row.damageUncertain=true
          continue
        }
        row.damage=(row.damage??0)+t.damage
        if(t.damage>0)row.hits++
      }
    }else if(a.phase===3){
      // A separate P3 ID is not a cast or proof of a specific release's
      // outcome. A typed, stamped application on this exact carried branch
      // can still attest that this skill has an effect recorded in the fight.
      if(!matched&&!(trusted&&branches.get(branch(a))?.some(d=>before(d,a))&&exactCarry(actor,row.skillId).value!==null))continue
      for(const [i,x] of targets){
        const t=one(x), u=units.get(i)
        if(!t||!u)continue
        if(u.side===actor.side&&Number.isFinite(t.shieldChange)&&t.shieldChange>0)row.shield=true
        if(list(t.buffChanges).some(b=>pos(b?.buffId)&&clear(b.remove)))row.effect=true
      }
    }else if(a.phase===4&&matched){
      for(const [i,x] of targets){
        const t=one(x),u=units.get(i)
        if(t&&u&&u.side!==actor.side&&(pos(t.damage)||list(t.dotDamageDetail).some(d=>pos(d?.damage))))row.periodic=true
      }
    }else if(a.phase===8&&trusted&&actor.raw.heroId===50019&&a.skillId===501963&&a.effectId===5019630){
      // FINDINGS §49: same-clock ordered exact Carlie branch with the
      // embedded typed spawn; the packet need not reuse the P1's raw ID.
      const spawn=one(list(a.summonUnit))
      const issue=one(branches.get(branch(a))?.filter(d=>d.time===a.time&&before(d,a)))
      if(issue&&spawn&&pos(spawn.index)&&spawn.index>14&&spawn.heroId===450019&&spawn.unitType===3&&
         spawn.summonId===1&&exactCarry(actor,501963).value===1){row.summon=true;row.summons++}
    }
  }
  return [0,1].map(side=>({
    side,name:report?.sides?.[side]?.name??'',unlabelled:unlabelled[side],
    heroes:[...heroes.entries()].filter(([,h])=>h.side===side).sort((a,b)=>a[0]-b[0]).flatMap(([index,h])=>{
      const skills=[...h.rows.values()].sort(skillSort).map(({casts,levelAmbiguous,...row})=>({
        ...row,level:displayLevel(h,{...row,casts,levelAmbiguous})
      }))
      return skills.length?[{index,name:h.hero.name,skills}]:[]
    })
  }))
}
