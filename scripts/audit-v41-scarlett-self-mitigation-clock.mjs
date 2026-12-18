// Read only the pinned, already exposed archive; no result, HP, damage,
// settlement, or other report payload fields are interpreted.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname,resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const PIN='6fb09a545f191505f2a57b04d971085fb4ba77ecb182a36e9d833ad0e972109b'
const HERO=50026, SKILL=502615, EFFECT=5026150, MARKER=502615, STAT=76050
const sha=b=>createHash('sha256').update(b).digest('hex')
const need=(ok,code='Malformed old-67 Scarlett marker field')=>{if(!ok)throw Error(code)}
const uint=n=>Number.isSafeInteger(n)&&n>=0, pos=n=>uint(n)&&n>0
const before=(a,b)=>a.position<b.position&&(a.time<b.time||a.time===b.time&&a.order<b.order)
const once=a=>a.length===1?a[0]:null
const bump=(o,k)=>{o[k]=(o[k]??0)+1}
const keys=['dev','test','related','excluded']

function fields(bytes,keep) {
  let at=0
  function vint(project=true){
    let out=0n
    for(let i=0;i<10&&at<bytes.length;i++){
      const b=bytes[at++]
      need(i!==9||b<=1)
      if(project)out|=BigInt(b&127)<<BigInt(7*i)
      if(b<128)return out
    }
    throw Error('Malformed old-67 Scarlett marker field')
  }
  const out=[]
  while(at<bytes.length) {
    const tag=vint(), f=Number(tag>>3n), w=Number(tag&7n), take=keep.includes(f)
    need(f>0&&f<=0x1fffffff)
    let v
    if(w===0){
      const x=vint(take)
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
    }else throw Error('Malformed old-67 Scarlett marker field')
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
function target(raw,phase,actor,effect) {
  const row=fields(raw,phase===3&&effect===EFFECT?[1,6]:[1]), index=unique(row,1,0)
  return {index,markers:children(row,6).flatMap(b=>{
    if(unique(fields(b,[1]),1,0)!==MARKER)return []
    if(index!==actor)return [{}] // Count an off-owner write without decoding its property or time.
    const x=fields(b,[2,3,4,5])
    return [{end:unique(x,5,0),removed:unique(x,4,0),lv:unique(x,3,0),
      properties:children(x,2).map(p=>{const e=fields(p,[1,2]);return [unique(e,1,0),unique(e,2,5)]})}]
  })}
}

export function inspectScarlettSelfClock(bytes) {
  const header=fields(bytes,[1,2,20,23])
  const id=unique(header,1,0), mode=unique(header,2,0), version=unique(header,20,0)
  need(id&&version===8,'Expected previously exposed v8 report')
  const out={id,ordinary:mode===8&&!unique(header,23,0),owners:0,qualifiedOwners:0,acceptedOwners:0,eligibleP1:0,candidateP3:0,pairs:[],excluded:{}}
  if(!out.ordinary)return out

  const env=fields(bytes,[6,8,12])
  const players=children(env,6)
  need(players.length===2&&players.every(p=>!unique(fields(p,[28]),28,0)),
    'Expected supported ordinary PvP')
  const roster=children(env,8).map(u=>fields(u,[1,3,4,5,16])).filter(u=>unique(u,16,0)===1)
    .map(u=>({heroId:unique(u,1,0),index:unique(u,3,0),instance:unique(u,4,0),
      skills:children(u,5).map(c=>{const s=fields(c,[1,2,3]);return{id:unique(s,1,0),level:unique(s,2,0),slot:unique(s,3,0)}})}))
    .sort((a,b)=>a.index-b.index)
  need(roster.length===10&&roster.every((u,i)=>u.index===i+1&&u.instance&&pos(u.heroId))&&
    new Set(roster.map(u=>u.instance)).size===10,'Expected 10 stable regular original actors')
  const owners=roster.filter(h=>h.heroId===HERO&&h.skills.some(q=>q.id===SKILL))
  out.owners=owners.length
  if(!owners.length)return out
  const detail=unique(env,12,2)
  need(detail)
  const actions=children(fields(detail,[2]),2)
  need(actions.length>0&&actions.length<=20000)
  const members=new Map(owners.map(h=>[h.index,[]])), reuse=new Set()
  for(const [position,raw] of actions.entries()){
    const row=fields(raw,[4,5,6,13]), phase=unique(row,5,0), actor=unique(row,4,0)
    if(phase===8||phase===7)for(const unit of children(row,13))reuse.add(unique(fields(unit,[3]),3,0))
    if(phase===7&&children(row,13).length)reuse.add(actor)
    if(!members.has(actor)||![1,3].includes(phase)||unique(row,6,0)!==SKILL)continue
    const a=fields(raw,[1,2,3,7,9,15])
    const [instance,order,time,lv,effect]=[1,2,3,9,15].map(f=>unique(a,f,0))
    members.get(actor).push({phase,instance,order,time,lv,effect,position,
      targets:children(a,7).map(t=>target(t,phase,actor,effect))})
  }
  for(const h of owners) {
    const carry=once(h.skills.filter(c=>c.id>=502610&&c.id<=502615))
    if(carry?.id!==SKILL||!pos(carry.level)||!uint(carry.slot)||
        h.skills.filter(c=>c.slot===carry.slot).length!==1||reuse.has(h.index)) {
      bump(out.excluded,'unverified-owner-or-carry')
      continue
    }
    out.qualifiedOwners++
    const mine=members.get(h.index)
    const valid=a=>a&&a.effect===EFFECT&&pos(a.instance)&&uint(a.order)&&pos(a.time)&&
      (a.lv===undefined||a.lv===carry.level)
    out.eligibleP1+=mine.filter(x=>x.phase===1&&valid(x)&&x.targets.filter(t=>t.index===h.index).length===1).length
    const grants=mine.filter(r=>r.phase===3&&r.targets.some(t=>t.markers.length))
    out.candidateP3+=grants.length
    let accepted=false
    for(const a of grants){
      const d=once(mine.filter(x=>x.instance===a.instance&&x.phase===1))
      const oneApplication=mine.filter(x=>x.instance===a.instance&&x.phase===3).length===1
      if(!valid(a)||!valid(d)||!before(d,a)||!oneApplication||
          grants.filter(x=>x.time===a.time).length!==1) {
        bump(out.excluded,'ambiguous-or-unordered-parent')
        continue
      }
      const self=once(a.targets.filter(t=>t.index===h.index)), m=once(self?.markers??[])
      const property=once(m?.properties??[])
      if(d.targets.filter(t=>t.index===h.index).length!==1||
          a.targets.some(t=>t.index!==h.index&&t.markers.length)||
          !m||(m.removed!==undefined&&m.removed!==0)||(m.lv!==undefined&&m.lv!==carry.level)||
          property?.[0]!==STAT||!Number.isFinite(property[1])||property[1]<=0||property[1]>=1||!pos(m.end)){
        bump(out.excluded,'unverified-exact-self-grant')
        continue
      }
      // A raw duration can be smaller than a late application time. Do not
      // require E>T before comparing the absolute and relative hypotheses.
      out.pairs.push({issue:d.time, T:a.time, E:m.end})
      accepted=true
    }
    if(accepted)out.acceptedOwners++
  }
  return out
}

function main([file,pin,...rest]){
  need(file&&pin===PIN&&!rest.length,'Use only the pinned exposed old-67 manifest')
  const bytes=readFileSync(file)
  need(sha(bytes)===PIN,'Manifest SHA mismatch')
  const m=JSON.parse(bytes)
  need(m.schema==='warlog/prebattle-holdout-v1'&&keys.every(k=>Array.isArray(m[k])))
  const entries=keys.flatMap(k=>m[k]), verified=new Set(), ids=new Set(), groups=new Set()
  need(entries.length===67,'Expected 67 pinned entries')
  const out={manifestSha256:PIN,source:{heroId:HERO,skillId:SKILL,effectId:EFFECT,markerId:MARKER,stat:STAT},
    checked:entries.length,mode:8,ordinaryReports:0,ownerReports:0,qualifiedReports:0,scoringReports:0,
    knownLineupGroups:0,owners:0,qualifiedOwners:0,acceptedOwners:0,eligibleP1:0,candidateP3:0,paired:0,
    absolute9000:0,relative9000:0,absolute27180:0,relative27180:0,
    pairedTimes:{},deltaMs:{},p1ToP3Ms:{},rawEnd:{},excluded:{}}
  for(const row of entries){
    need(typeof row.path==='string'&&/\.bin$/i.test(row.path)&&/^[a-f0-9]{64}$/.test(row.sha256)&&
      typeof row.lineupGroup==='string'&&!verified.has(row.sha256))
    const b=readFileSync(resolve(dirname(resolve(file)),row.path))
    need(sha(b)===row.sha256,'Old report SHA mismatch')
    verified.add(row.sha256)
    const d=inspectScarlettSelfClock(b)
    need(!ids.has(d.id),'Duplicate old report identity')
    ids.add(d.id)
    if(!d.ordinary)continue
    out.ordinaryReports++
    if(d.owners)out.ownerReports++
    if(d.qualifiedOwners)out.qualifiedReports++
    if(d.pairs.length){out.scoringReports++; groups.add(row.lineupGroup)}
    for(const k of ['owners','qualifiedOwners','acceptedOwners','eligibleP1','candidateP3'])out[k]+=d[k]
    for(const [k,v] of Object.entries(d.excluded))out.excluded[k]=(out.excluded[k]??0)+v
    for(const {issue,T,E} of d.pairs){
      out.paired++
      if(E-T===9000)out.absolute9000++
      if(E===9000)out.relative9000++
      if(E-T===27180)out.absolute27180++
      if(E===27180)out.relative27180++
      bump(out.pairedTimes,[issue,T,E].join('/'))
      bump(out.deltaMs,E-T)
      bump(out.p1ToP3Ms,T-issue)
      bump(out.rawEnd,E)
    }
  }
  out.knownLineupGroups=groups.size
  console.log(JSON.stringify(out))
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
  try{main(process.argv.slice(2))}catch(e){console.error(e.code?'Old local input unavailable':e.message);process.exitCode=1}
}
