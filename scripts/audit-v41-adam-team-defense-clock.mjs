// Only the already-exposed old-67 manifest is accepted by the CLI.
// Decode opening carry and ordered 5022550 P1/P3 marker fields, not player
// names, HP, damage, terminal state or outcome. Return anonymous aggregates.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname,resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const PIN='6fb09a545f191505f2a57b04d971085fb4ba77ecb182a36e9d833ad0e972109b'
const HERO=50022, SKILL=502255, EFFECT=5022550, MARKER=502272, STAT=75251
const sha=b=>createHash('sha256').update(b).digest('hex')
const need=(ok,code='Malformed old-67 Adam marker field')=>{if(!ok)throw Error(code)}
const uint=n=>Number.isSafeInteger(n)&&n>=0, pos=n=>uint(n)&&n>0
const once=a=>a.length===1?a[0]:null
const bump=(o,k)=>{o[k]=(o[k]??0)+1}
const side=i=>Number(i>5)
const before=(a,b)=>a.time < b.time||a.time===b.time&&a.order<b.order
const keys=['dev','test','related','excluded']

function fields(bytes,keep) {
  let at=0
  function vint(){
    let out=0n
    for(let i=0;i<10&&at<bytes.length;i++){
      const b=bytes[at++]
      need(i!==9||b<=1)
      out|=BigInt(b&127)<<BigInt(7*i)
      if(b<128)return out
    }
    throw Error('Malformed old-67 Adam marker field')
  }
  const out=[]
  while(at<bytes.length) {
    const tag=vint(), f=Number(tag>>3n), w=Number(tag&7n), take=keep.includes(f)
    need(f>0&&f<=0x1fffffff)
    let v
    if(w===0){
      const x=vint()
      if(take)v=x<=BigInt(Number.MAX_SAFE_INTEGER)?Number(x):x
    }else if(w===2){
      const n=vint(); need(n<=BigInt(bytes.length-at))
      const end=at+Number(n)
      if(take)v=bytes.subarray(at,end)
      at=end
    }else if(w===1||w===5){
      const n=w===1?8:4
      need(at+n<=bytes.length)
      if(take&&w===5)v=new DataView(bytes.buffer,bytes.byteOffset+at,4).getFloat32(0,true)
      at+=n
    }else throw Error('Malformed old-67 Adam marker field')
    if(take)out.push({f,w,v})
  }
  return out
}
function unique(q,f,w) {
  const rows=q.filter(x=>x.f===f)
  if(!rows.length)return undefined
  need(rows.length===1&&rows[0].w===w)
  return rows[0].v
}
function children(q,f){
  return q.filter(x=>x.f===f).map(x=>{need(x.w===2);return x.v})
}
function target(raw,phase) {
  const row=fields(raw,phase===3?[1,6]:[1]), index=unique(row,1,0)
  return {index,markers:children(row,6).flatMap(b=>{
    const f=fields(b,[1])
    if(unique(f,1,0)!==MARKER)return []
    const x=fields(b,[2,3,4,5])
    return [{end:unique(x,5,0),removed:unique(x,4,0),lv:unique(x,3,0),
      properties:children(x,2).map(p=>{const e=fields(p,[1,2]);return [unique(e,1,0),unique(e,2,5)]})}]
  })}
}

export function inspectOldAdamDefense(b) {
  const env=fields(b,[1,2,6,8,12,16,20,23])
  const id=unique(env,1,0), mode=unique(env,2,0), version=unique(env,20,0), combined=unique(env,23,0)
  const players=children(env,6).map(p=>fields(p,[1,28]))
  need(id&&version===8&&!combined&&players.length===2&&players.every(p=>unique(p,1,2)?.length&&!unique(p,28,0)),
    'Expected supported previously exposed PvP')
  const roster=children(env,8).map(u=>fields(u,[1,3,4,5,16,18])).filter(u=>unique(u,16,0)===1)
    .map(u=>({heroId:unique(u,1,0),index:unique(u,3,0),instance:unique(u,4,0),weaponLevel:unique(u,18,0),
      skills:children(u,5).map(c=>{const s=fields(c,[1,2,3]);return{id:unique(s,1,0),level:unique(s,2,0),slot:unique(s,3,0)}})}))
    .sort((a,b)=>a.index-b.index)
  need(roster.length===10&&roster.every((u,i)=>u.index===i+1&&u.instance&&pos(u.heroId))&&
    new Set(roster.map(u=>u.instance)).size===10,'Expected 10 stable regular original actors')
  const bySlot=new Map(roster.map(h=>[h.index,h]))
  const owners=roster.filter(h=>h.heroId===HERO&&h.skills.some(q=>q.id===SKILL))
  const out={mode:mode??'omitted',owners:owners.length,verifiedOwners:0,packets:0,byLevel:{},excluded:{},identity:id}
  if(!owners.length)return out
  const cutoff=unique(env,16,0), detail=unique(env,12,2)
  need(pos(cutoff)&&detail)
  const actions=children(fields(detail,[2]),2)
  need(actions.length>0&&actions.length<=20000)
  const members=new Map(owners.map(h=>[h.index,[]])), reuse=new Set()
  for(const raw of actions){
    const row=fields(raw,[4,5,6,13]), phase=unique(row,5,0), actor=unique(row,4,0)
    if(phase===8||phase===7)for(const unit of children(row,13))reuse.add(unique(fields(unit,[3]),3,0))
    if(phase===7&&children(row,13).length)reuse.add(actor)
    if(!members.has(actor)||![1,3].includes(phase)||unique(row,6,0)!==SKILL)continue
    const a=fields(raw,[1,2,3,7,9,15])
    const [id,order,time,lv,effect]=[1,2,3,9,15].map(f=>unique(a,f,0))
    if(effect!==EFFECT)continue
    members.get(actor).push({phase,id,order,time,lv,targets:children(a,7).map(t=>target(t,phase))})
  }
  const group=(a,id,phase)=>a.filter(x=>x.id===id&&x.phase===phase)
  for(const h of owners) {
    const s=once(h.skills.filter(c=>c.id===SKILL)), ew=h.weaponLevel
    if(!s||!pos(s.level)||!uint(s.slot)||h.skills.filter(c=>c.slot===s.slot).length!==1||
        h.skills.some(c=>c.id!==SKILL&&(c.id>=502210&&c.id<=502215||c.id>=502250&&c.id<=502254))||
        reuse.has(h.index)||!pos(ew)||ew<10||ew>30) {
      bump(out.excluded,'unverified-owner-level-or-carry')
      continue
    }
    const mine=members.get(h.index)
    const valid=a=>a&&pos(a.id)&&uint(a.order)&&uint(a.time)&&a.time<cutoff&&(a.lv===undefined||a.lv===s.level)
    let accepted=false
    for(const a of mine.filter(r=>r.phase===3&&r.targets.some(t=>t.markers.length))) {
      const d=once(group(mine,a.id,1))
      if(!valid(a)||!valid(d)||group(mine,a.id,3).length!==1||!before(d,a)){
        bump(out.excluded,'ambiguous-or-unordered-parent')
        continue
      }
      let acceptedPacket=false
      for(const t of a.targets.filter(x=>x.markers.length)){
        const index=t.index, m=once(t.markers)
        const effect=m && once(m.properties)
        if(!bySlot.has(index)){bump(out.excluded,'nonregular-recipient');continue}
        if(!m || (m.removed!==undefined&&m.removed!==0) || (m.lv!==undefined&&m.lv!==s.level) ||
            !effect || effect[0]!==STAT || Math.fround(effect[1])!==Math.fround(.1) ||
            !pos(m.end) || m.end<=a.time ||
            side(index)!==side(h.index)||reuse.has(index)||
            a.targets.filter(x=>x.index===index).length!==1||d.targets.filter(x=>x.index===index).length!==1) {
          bump(out.excluded,'recipient-marker-or-expiry-unverified')
          continue
        }
        acceptedPacket=true
        const score=out.byLevel[s.level]??={entries:0,matched:0,stockExact:0,deltaMs:{},fromP1Ms:{}}
        score.entries++
        if(m.end===a.time+7000+60*s.level)score.matched++
        if(m.end===a.time+18754)score.stockExact++
        bump(score.deltaMs,m.end-a.time)
        bump(score.fromP1Ms,a.time-d.time)
      }
      if(acceptedPacket){out.packets++;accepted=true}
    }
    if(accepted)out.verifiedOwners++
  }
  return out
}

function main([file,pin,...rest]){
  need(file&&pin===PIN&&!rest.length,'Use only the pinned exposed old-67 manifest')
  const bytes=readFileSync(file)
  need(sha(bytes)===PIN,'Manifest SHA mismatch')
  const m=JSON.parse(bytes)
  need(m.schema==='warlog/prebattle-holdout-v1'&&keys.every(k=>Array.isArray(m[k])))
  const entries=keys.flatMap(k=>m[k]), verified=new Set(), ids=new Set(), rows=[]
  need(entries.length===67,'Expected 67 pinned entries')
  for(const row of entries){
    need(typeof row.path==='string'&&/\.bin$/i.test(row.path)&&/^[a-f0-9]{64}$/.test(row.sha256)&&!verified.has(row.sha256))
    const b=readFileSync(resolve(dirname(resolve(file)),row.path))
    need(sha(b)===row.sha256,'Old report SHA mismatch')
    verified.add(row.sha256)
    const {identity,...score}=inspectOldAdamDefense(b)
    need(!ids.has(identity),'Duplicate old report identity')
    ids.add(identity)
    if(score.owners)rows.push(score)
  }
  const aggregate={manifestSha256:PIN,source:{heroId:HERO,skillId:SKILL,effectId:EFFECT,markerId:MARKER,stat:STAT},
    checked:entries.length,byMode:{},byLevel:{},excluded:{}}
  function merge(lhs,rhs){for(const [k,v] of Object.entries(rhs)){
    if(typeof v==='number')lhs[k]=(lhs[k]??0)+v
    else merge(lhs[k]??={},v)
  }}
  for(const {mode,owners,verifiedOwners,packets,byLevel,excluded} of rows){
    merge(aggregate.byMode[mode]??={}, {reports:1,owners,verifiedOwners,packets,byLevel})
    merge(aggregate.byLevel,byLevel)
    merge(aggregate.excluded,excluded)
  }
  console.log(JSON.stringify(aggregate))
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
  try{main(process.argv.slice(2))}catch(e){console.error(e.code?'Old local input unavailable':e.message);process.exitCode=1}
}
