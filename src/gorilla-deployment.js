import { droneUnitOf } from './drone-unit.js'
// A byte-backed OPENING receipt only. Never read side #15, lost rows or battle results.
// Schema codes: u=int32 nonnegative, i=exact report ID, m=message, *=repeated.
const specs = {
  report: {1:'i',2:'u',6:'*side',8:'*unit',20:'u'},
  side: {1:'m',12:'*count',13:'u',14:'u',28:'u'},
  unit: {1:'u',2:'u',3:'u',5:'*skill',6:'*effect',13:'u',16:'u',20:'u',24:'*entry'},
  skill:{1:'u',2:'u',3:'u'}, effect:{1:'u',2:'f'},
  entry: {1:'u',2:'count'}, count: {1:'u',6:'u'}
}
const variBytes = n => n === 0n ? 1 : Math.ceil(n.toString(2).length/7)
const validInt = x => Number.isSafeInteger(x) && x >= 0
const pick = (o, keys) => keys.map(k=>o?.[k] ?? null)
const sideKeys = ['name','server','power','tech','science','scienceEffects','buffs','powers','decor','form','chip',
  'drone','droneSkin','chips','components','ape','soldiers','maxSoldierCount']
const heroKeys = ['id','level','star','hp','weapon','wp']
const gorillaKeys = ['id','hp','maxHp','power','level','rankLv','train','skills','effects']
// A captured record is a published-caliber artifact: both the write side and the read side below
// must keep projecting the drone from the pre-bonus base, or every stored key invalidates silently
// the moment the projection default moves.
const DEPLOYMENT_DRONE_OPTS = { droneFinalAttack: false }
const droneKeys = ['id','level','attack','skills']
const supportExtras = u=>[u?.gear??[],u?.effects??[]]
const droneKey = d=>d == null ? null : [pick(d,droneKeys),supportExtras(d)]
function droneSource(report,j) {
  const index=11+j, u=report.units.find(v=>v.index===index)
  if (!u) return null
  return [u.index,u.unitType,u.summonId,u.heroId,u.level,u.skills,u.soldierBeforeStart?.map(r=>[r.soldierId,r.total]),
    (u.effects??[]).filter(e=>e.effectId===50082||e.effectId===50099),u.gear??[]]
}
const stable = (_,v) => v && typeof v === 'object' && !Array.isArray(v)
  ? Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])) : v
function openingRows(report,j){
  const indices=[1+j*5,2+j*5,3+j*5,4+j*5,5+j*5,13+j]
  return indices.map(idx=>{
    const matches=report.units.filter(u=>u?.index===idx),u=matches[0]
    return matches.length!==1?null:[u.index,u.unitType,u.heroId,u.summonId,u.hp,u.soldiers,
      u.soldierBeforeStart?.map(r=>[r.soldierId,r.total])]
  })
}
function currentSourceKey(report,j,counts){
  const side=report.sides?.[j]
  if(!Array.isArray(report.units)||!Array.isArray(side?.heroes)||side.heroes.length!==5||side.heroes.some(h=>!h))return null
  // Reject orphan/aliased slots even if a stale normalized side summary was not updated.
  const seen=new Set()
  if(!report.units.every(u=>u&&validInt(u.index)&&u.index>=1&&u.index<=14&&
    !seen.has(u.index)&&seen.add(u.index)))return null
  return JSON.stringify([fingerprint(side,counts,droneUnitOf(report.units.find(u=>u.index===11+j), DEPLOYMENT_DRONE_OPTS)),
    droneSource(report,j),openingRows(report,j),
    side.heroes.map(h=>[h.unitIndex,h.soldiers?.map(r=>[r.soldierId,r.total])]),side.soldierBeforeStart?.map(r=>[r.soldierId,r.total])])
}
function fingerprint(s, counts, drone) {
  return JSON.stringify([pick(s, sideKeys),s.heroes.map((h,k)=>[pick(h,heroKeys),
    h.gear??[],h.skills??[],h.effects??[],h.awakenLv??null,counts[k]]),pick(s.gorilla,gorillaKeys),
    s.gorilla?.gear??[],droneKey(drone)],stable)
}

export function captureDeployment() {
  const seen=new WeakMap()
  const abs=Symbol('absent'), bad=Symbol('malformed')
  const get=(o,k)=>seen.get(o)?.get(k)??abs
  const sane=o=>o && !seen.get(o)?.has(-1)
  const zeroOrAbsent=(o,k)=>get(o,k)===0 || get(o,k)===abs
  const same=(o,k,v)=>get(o,k)!==abs && get(o,k)===v
  const typedCounts=(rows,mapEntries)=>{
    if(!Array.isArray(rows)||!rows.length)return null
    const out=new Map()
    for(const entry of rows){
      const row=mapEntries?entry?.value:entry
      if(!sane(row)||!same(row,1,row.soldierId)||!same(row,6,row.total)||
          !validInt(row.soldierId)||row.soldierId===0||!validInt(row.total)||out.has(row.soldierId))return null
      if(mapEntries&&(!sane(entry)||!same(entry,1,row.soldierId)||get(entry,2)!==true))return null
      out.set(row.soldierId,row.total)
    }return out
  }
  function forSide(decoded,report,j){
    const s=decoded.player[j], side=report.sides[j], total=get(s,14), cap=get(s,13)
    if(!validInt(total)||cap!==abs&&(!validInt(cap)||total>cap)||side.heroes.length!==5||!side.gorilla)return null
    // A player's drone is projected differently from the normalized side. Bind the exact
    // combat-bearing projection from the original unit, including proved absence.
    const ds=decoded.units.filter(u=>u.index===11+j), drone=ds[0]
    if(ds.length>1)return null
    if(drone){
      if(!sane(drone)||!same(drone,16,2)||!same(drone,1,drone.heroId)||!(drone.heroId>0)||
         !same(drone,2,drone.heroLevel)||!zeroOrAbsent(drone,20)||
         ![true,abs].includes(get(drone,5))||![true,abs].includes(get(drone,6)))return null
      // Slot 7 is not a troop-bearing actor in this engine. A contradictory or
      // malformed field 24 must not disappear merely because the six other sums match.
      if(get(drone,24)!==abs){
        const counts=typedCounts(drone.soldierBeforeStart,true)
        if(get(drone,24)!==true||!counts||[...counts.values()].some(n=>n!==0))return null
      }
      const skills=drone.skillInfos??[], effects=drone.effects??[], skillIds=new Set(), attackIds=new Set()
      if(!skills.every(q=>sane(q)&&same(q,1,q.skillId)&&q.skillId>0&&!skillIds.has(q.skillId)&&
        skillIds.add(q.skillId)&&same(q,2,q.skillLv)&&q.skillLv>0&&same(q,3,q.slot)))return null
      for(const row of effects){
        if(!sane(row)||!same(row,1,row.effectId))return null
        if(row.effectId!==50082&&row.effectId!==50099)continue
        if(!same(row,2,row.value)||!Number.isFinite(row.value)||attackIds.has(row.effectId))return null
        attackIds.add(row.effectId)
      }
    }
    const sums=new Map(), slots=[], ids=new Set()
    for(const [n,index] of [1+j*5,2+j*5,3+j*5,4+j*5,5+j*5,13+j].entries()){
      const matching=decoded.units.filter(u=>u.index===index), u=matching[0]
      if(matching.length!==1||!sane(u)||!same(u,3,index)||!same(u,16,n===5?4:1)||
         !same(u,1,u.heroId)||u.heroId<=0||ids.has(u.heroId)||!zeroOrAbsent(u,20)||get(u,24)!==true)return null
      ids.add(u.heroId)
      const normal=n<5, selected=normal?side.heroes[n]:side.gorilla
      if(!selected||selected.id!==u.heroId||!Number.isSafeInteger(selected.hp)||selected.hp<=0||
         (normal&&selected.unitIndex!==index))return null
      const rows=typedCounts(u.soldierBeforeStart,true), uc=get(u,13)
      if(!rows)return null
      const amount=[...rows.values()].reduce((a,b)=>a+b,0)
      if(!validInt(amount)||(uc!==abs&&(!validInt(uc)||amount>uc)))return null
      slots.push(amount)
      for(const [id,k] of rows)sums.set(id,(sums.get(id)??0)+k)
      if(!normal&&(!validInt(uc)||amount>=uc))return null
    }
    if(slots.reduce((a,b)=>a+b,0)!==total)return null
    if(get(s,12)!==abs){
      const declared=typedCounts(s.soldierBeforeStart,false)
      if(get(s,12)!==true||!declared||declared.size!==sums.size||
          [...sums].some(([id,n])=>declared.get(id)!==n))return null
    }
    return {entry:slots[5],capacity:get(decoded.units.find(u=>u.index===13+j),13),
      key:fingerprint(side,slots,droneUnitOf(report.units.find(u=>u.index===11+j), DEPLOYMENT_DRONE_OPTS)),sourceKey:currentSourceKey(report,j,slots),id:report.id,mode:report.type,side:j}
  }
  return {
    child(scope,k){const v=specs[scope]?.[k];return v?.startsWith('*')?v.slice(1):v==='count'?'count':null},
    observe(o,scope,tag,raw,v,within,tagSize,lenSize,valueSize){
      const legit=tag>0n&&tag<=0xffffffffn&&within
      const k=legit?Number(tag>>3n):-1, t=specs[scope]?.[k]
      if(legit&&!t)return
      let record=seen.get(o);if(!record)seen.set(o,record=new Map())
      const prior=record.get(k), many=t?.startsWith('*'), wire=Number(tag&7n)
      const good=legit&&tagSize===variBytes(tag)&&
        (t==='u'||t==='i'?wire===0&&typeof raw==='bigint'&&raw>=0n&&raw<=(t==='i'?0x7fffffffffffffffn:0x7fffffffn)&&valueSize===variBytes(raw)
          :t==='f'?wire===5&&valueSize===4&&Number.isFinite(v)
          :wire===2&&lenSize===variBytes(BigInt(valueSize))&&v!=null&&typeof v==='object')
      record.set(k,!good||prior===bad||prior!==undefined&&!many?bad:t==='u'||t==='i'||t==='f'?v:true)
    },
    finish(r,report){
      if(!sane(r)||!same(r,1,report.id)||![8,24].includes(report.type)||!same(r,2,report.type)||!same(r,20,8)||
          get(r,6)!==true||get(r,8)!==true||r.player.length!==2||
          !r.player.every((p,i)=>sane(p)&&get(p,1)===true&&zeroOrAbsent(p,28)&&
            report.sides[i]?.npc===false&&report.sides[i].monster===0))return null
      // An unknown/aliased actor cannot certify the roster at an indexed position.
      const indices=new Set()
      if(!r.units.every(u=>sane(u)&&same(u,3,u.index)&&validInt(u.index)&&u.index>0&&u.index<=14&&
        !indices.has(u.index)&&indices.add(u.index)))return null
      return [forSide(r,report,0),forSide(r,report,1)]
    }
  }
}

export function deploymentMatches(player,report,records) {
  if(![0,1].includes(player?.side)||!Array.isArray(player.heroes)||player.heroes.length!==5)return null
  const g=player.gorilla
  if(!g||(g.unitType!==undefined&&g.unitType!==4)||(g.unitIndex!==undefined&&g.unitIndex!==13+player.side)||
     (g.summonId!==undefined&&g.summonId!==0))return null
  const r=records?.[player.side]
  if(!r||r.id!==player.reportId||r.id!==report?.id||r.side!==player.side||
     player.gorilla?.soldiers!==r.capacity||player.heroes.some((h,i)=>!h||
       (h.unitIndex!==undefined&&h.unitIndex!==player.side*5+i+1)||
       (h.unitType!==undefined&&h.unitType!==1)||(h.summonId!==undefined&&h.summonId!==0)))return null
  // toPlayer omits a regular's zero; never accept an absent Gorilla count as an observed zero.
  const counts=player.heroes.map(h=>h.soldiers===undefined?0:h.soldiers)
  if(!counts.every(validInt)||r.mode!==report.type||report.version!==8||report.sides?.length!==2||
     !report.sides.every(s=>s?.npc===false&&s.monster===0)||
     fingerprint(player,counts,player.droneUnit)!==r.key||currentSourceKey(report,r.side,counts)!==r.sourceKey)return null
  return r.entry
}
