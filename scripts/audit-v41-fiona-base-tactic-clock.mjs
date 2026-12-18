// Read only the pinned already-exposed old-67 binary set. No winner, HP,
// damage, player names, or terminal state is decoded or emitted.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname,resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { previewPrebattle } from './pvp-blind-intake.mjs'

const MANIFEST='6fb09a545f191505f2a57b04d971085fb4ba77ecb182a36e9d833ad0e972109b'
const HERO=50014, SKILL=501415, EFFECT=5014150, SPEED=75750
const SIM_FIRST=9090, OLD_EVERY=10000, PROPOSED_EVERY=9090
const sha=b=>createHash('sha256').update(b).digest('hex')
const need=(ok,code='Malformed old-67 clock field')=>{if(!ok)throw Error(code)}
const uint=n=>Number.isSafeInteger(n)&&n>=0
const once=a=>a.length===1?a[0]:null
const bump=(o,k)=>{o[k]=(o[k]??0)+1}
const plusTen=v=>Number.isFinite(v)&&Math.fround(v)===Math.fround(.1)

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
    throw Error('Malformed old-67 clock field')
  }
  const out=[]
  while(at<bytes.length) {
    const tag=vint(), f=Number(tag>>3n), w=Number(tag&7n), take=keep.includes(f)
    need(f>0&&f<=0x1fffffff)
    let v
    if(w===0){
      const x=vint()
      if(take) {need(x<=0xffffffffn);v=Number(x)}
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
    }else throw Error('Malformed old-67 clock field')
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
function changes(target){
  const t=fields(target,[1,5,6])
  return [unique(t,1,0),children(t,5).concat(children(t,6).flatMap(b=>children(fields(b,[2]),2)))
    .some(e=>unique(fields(e,[1]),1,0)===SPEED)]
}

function clockProjection(b,roster) {
  const env=fields(b,[8,12,16]), cutoff=unique(env,16,0), detail=unique(env,12,2)
  need(cutoff>0&&detail)
  const roleSet=new Set(roster.map(h=>h.index))
  const openings=new Map(),swaps=new Set(),live=new Set(),ticks=[]
  for(const raw of children(env,8)){
    const row=fields(raw,[3,6]), idx=unique(row,3,0)
    if(!roleSet.has(idx))continue
    need(!openings.has(idx))
    const speed=children(row,6).map(x=>fields(x,[1,2]))
      .filter(x=>unique(x,1,0)===SPEED).map(x=>unique(x,2,5))
    openings.set(idx,speed)
  }
  const actions=children(fields(detail,[2]),2)
  need(actions.length>0&&actions.length<=20000)
  for(const raw of actions){
    const row=fields(raw,[4,5,6,7,13])
    const phase=unique(row,5,0), actor=unique(row,4,0)
    if(phase===8) for(const unit of children(row,13)){
      const i=unique(fields(unit,[3]),3,0)
      if(roleSet.has(i))swaps.add(i)
    }
    if(phase===7&&roleSet.has(actor)&&children(row,13).length)swaps.add(actor)
    for(const t of children(row,7)){
      const [i,change]=changes(t)
      if(change&&roleSet.has(i))live.add(i)
    }
    if(roleSet.has(actor)&&[1,11].includes(phase)&&unique(row,6,0)===SKILL){
      const clock=fields(raw,[1,2,3,9,15])
      const [id,order,time,lv,effect]=[1,2,3,9,15].map(f=>unique(clock,f,0))
      if(time!==undefined&&time>=cutoff)continue
      ticks.push({actor,phase,id,order,time,lv,effect})
    }
  }
  return {openings,swaps,live,ticks}
}

export function inspectOldFionaClock(b,stats) {
  const pre=previewPrebattle(b)
  const roster=pre.sides.flatMap(s=>s.heroes).filter(h=>h.heroId===HERO&&h.skills?.some(q=>q.id===SKILL))
  if(!roster.length)return
  const p=clockProjection(b,roster), mode=pre.type??'omitted'
  bump(stats.reportsWithExactCarryByMode,mode)
  const strata=stats.byMode[mode]??={actors:0,eligible:0,plusTen:0,liveChanges:0,first:{},gaps:{},
    rejected:{},strictReleasePairs:0,oldExactGaps:0,newExactGaps:0}
  for(const h of roster){
    strata.actors++
    const carries=h.skills.filter(x=>x.id===SKILL)
    const s=once(carries)
    const opening=p.openings.get(h.index)
    if(opening?.length===1&&plusTen(opening[0]))strata.plusTen++
    if(p.live.has(h.index))strata.liveChanges++
    if(!s||!(s.level>0)||!uint(s.slot)||h.skills.filter(c=>c.slot===s.slot).length!==1||
        h.skills.some(c=>c.id!==SKILL&&(c.id>=501410&&c.id<=501415||c.id>=501450&&c.id<=501465))||
        p.swaps.has(h.index)||p.live.has(h.index)||opening?.length!==1||!plusTen(opening[0])) {
      bump(strata.rejected,'carry-speed-or-identity')
      continue
    }
    const mine=p.ticks.filter(q=>q.actor===h.index)
    if(mine.some(q=>!(q.id>0)||!uint(q.order)||!uint(q.time)||
        q.lv!==undefined&&q.lv!==s.level||
        (q.phase===11?q.effect!==undefined&&q.effect!==EFFECT:q.effect!==EFFECT))) {
      bump(strata.rejected,'ambiguous-tick-or-link')
      continue
    }
    const timer=mine.filter(q=>q.phase===11).sort((a,b)=>a.time-b.time), releases=mine.filter(q=>q.phase===1)
    if(!timer.length||timer.length!==releases.length||
        new Set(timer.map(q=>q.time)).size!==timer.length||
        timer.some(q=>!once(releases.filter(r=>r.time===q.time&&r.order>q.order&&r.id!==q.id)))) {
      bump(strata.rejected,'no-unique-ordered-release-pair')
      continue
    }
    strata.eligible++
    bump(strata.first,timer[0].time)
    strata.strictReleasePairs+=timer.length
    for(let i=1;i<timer.length;i++){
      const d=timer[i].time-timer[i-1].time
      bump(strata.gaps,d)
      if(d===OLD_EVERY)strata.oldExactGaps++
      if(d===PROPOSED_EVERY)strata.newExactGaps++
    }
  }
}

function main([file,pin,...left]){
  need(file&&pin===MANIFEST&&!left.length,'Use only the pinned exposed old-67 manifest')
  const bytes=readFileSync(file)
  need(sha(bytes)===MANIFEST,'Manifest SHA mismatch')
  const m=JSON.parse(bytes)
  const cohorts=['dev','test','related','excluded']
  need(m.schema==='warlog/prebattle-holdout-v1'&&cohorts.every(k=>Array.isArray(m[k])))
  const e=cohorts.flatMap(k=>m[k]), verified=new Set()
  need(e.length===67,'Expected 67 pinned entries')
  const stats={reports:67, reportsWithExactCarryByMode:{},byMode:{},firstStockMs:SIM_FIRST,repeatStockMs:OLD_EVERY,
    repeatCandidateMs:PROPOSED_EVERY}
  for(const row of e){
    need(typeof row.path==='string'&&/\.bin$/i.test(row.path)&&/^[a-f0-9]{64}$/.test(row.sha256)&&!verified.has(row.sha256))
    const b=readFileSync(resolve(dirname(resolve(file)),row.path))
    need(sha(b)===row.sha256,'Old report SHA mismatch')
    verified.add(row.sha256)
    inspectOldFionaClock(b,stats)
  }
  console.log(JSON.stringify(stats))
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  try{main(process.argv.slice(2))}
  catch(e){console.error(e.code?'Pinned local input unavailable':e.message);process.exitCode=1}
}
