import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'

const token=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const policyKeys=['train','held','heldTankAir']
const stages=['active-fit','skill-ratio','counter-state','static-scale','buff-state']
const rowKeys=['report','revision','participants','builds','series','armies','mode','partition','lineage']
const factionSet=new Set(['tank','air','missile'])
const directions=new Map([['tank','air'],['air','missile'],['missile','tank']])
const object=(o,keys)=>o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).every(k=>keys.includes(k))&&keys.every(k=>Object.hasOwn(o,k))
const pinPair=v=>Array.isArray(v)&&v.length===2&&v.every(token)
const pins=v=>Array.isArray(v)&&v.every(token)&&new Set(v).size===v.length
const positive=v=>Number.isSafeInteger(v)&&v>0
const refuse=reason=>({status:'unknown',reason})

function matchup(armies){
 const major=armies.map(row=>[...factionSet].find(f=>row.filter(x=>x===f).length>=4))
 if(major.some(x=>!x))return 'mixed-or-unknown'
 const undirected=major.slice().sort().join('-')
 const arrow=major[0]===major[1]?'same-type':directions.get(major[0])===major[1]?'attacker-damage-cut':'defender-damage-cut'
 return undirected+':'+arrow
}
export function validate(m){
 if(!object(m,['scope','pins','policy','dependencies','rows'])||m.scope!=='warlog/counter-cohort-metadata-v1'
    ||!object(m.pins,['parser','stock','activeFit','candidateCounter','cohort'])||!Object.values(m.pins).every(token)
    ||!object(m.policy,policyKeys)||!policyKeys.every(k=>positive(m.policy[k]))||!Array.isArray(m.rows))
   return refuse('missing-pins-or-preregistered-minima')
 if(m.rows.some(r=>!object(r,rowKeys)||!token(r.report)||!token(r.revision)||!pinPair(r.participants)
   ||r.participants[0]===r.participants[1]||!pinPair(r.builds)||!pins(r.series)
   ||!['train','exposed','potential','bridge'].includes(r.partition)||r.lineage!=='verified'
   ||r.partition!=='bridge'&&(r.mode!==8||!Array.isArray(r.armies)||r.armies.length!==2||
     r.armies.some(side=>!Array.isArray(side)||side.length!==5||side.some(x=>!factionSet.has(x))))
   ||r.partition==='bridge'&&(r.mode!==null||r.armies!==null)))
   return refuse('unverified-or-invalid-metadata')
 const byId=new Map(m.rows.map((r,i)=>[r.report,i]))
 if(byId.size!==m.rows.length)return refuse('duplicate-report-revision-ambiguity')
 const roots=m.rows.map((_,i)=>i), indices=new Map()
 const find=i=>{while(roots[i]!==i){roots[i]=roots[roots[i]];i=roots[i]}return i}
 for(const [i,r] of m.rows.entries()){
  for(const [ns,keys] of [['participant',r.participants],['build',r.builds],['series',r.series],['revision',[r.revision]]]){
   for(const token of keys){
    const key=ns+':'+token
    if(indices.has(key))roots[find(i)]=find(indices.get(key))
    else indices.set(key,i)
   }
  }
 }
 const groups=Object.fromEntries(['train','exposed','potential'].map(s=>[s,new Set()]))
 const counts={}
 for(const [i,r] of m.rows.entries()){
  if(r.partition==='bridge')continue
  const label=matchup(r.armies), root=find(i)
  groups[r.partition].add(root)
  const cohort=(counts[label]??={train:new Set(),exposed:new Set(),potential:new Set()})
  cohort[r.partition].add(root)
 }
 const complete=object(m.dependencies,stages)&&stages.every(k=>{
   const d=m.dependencies[k];return object(d,['status','sha','members'])&&d.status==='complete'&&token(d.sha)&&pins(d.members)&&d.members.length>0&&d.members.every(id=>byId.has(id))
 })
 const blocking=new Set([...groups.train,...groups.exposed])
 if(complete){
  for(const k of stages)for(const id of m.dependencies[k].members)blocking.add(find(byId.get(id)))
 }
 const clean=set=>new Set([...set].filter(g=>!blocking.has(g)))
 const summary=Object.fromEntries(Object.keys(counts).sort().map(k=>[k,{
   train:counts[k].train.size,exposed:counts[k].exposed.size,potential:counts[k].potential.size,
   eligible:complete?clean(counts[k].potential).size:null
 }]))
 if(!complete)return {status:'unknown',reason:'unverified-active-fit-or-static-membership',matchups:summary}
 const tankAir=new Set(Object.entries(counts).filter(([k])=>k.startsWith('air-tank:')).flatMap(([,v])=>[...clean(v.potential)]))
 const totals={train:groups.train.size,exposed:groups.exposed.size,potential:groups.potential.size,eligible:clean(groups.potential).size,tankAir: tankAir.size}
 return {status:totals.train>=m.policy.train&&totals.eligible>=m.policy.held&&totals.tankAir>=m.policy.heldTankAir?'clears-recorded-lineage-gate':'unknown',
  reason:totals.train>=m.policy.train&&totals.eligible>=m.policy.held&&totals.tankAir>=m.policy.heldTankAir?'not-independence-certification':'insufficient-unlinked-groups',totals,matchups:summary}
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==3||!process.argv[2].endsWith('.metadata.json')){
  console.error('Usage: node validate.mjs path.metadata.json (metadata only)');process.exitCode=2
 }else{
  try {
   const r=validate(JSON.parse(readFileSync(process.argv[2],'utf8')))
   console.log(JSON.stringify(r));if(r.status==='unknown')process.exitCode=2
  }catch{console.error('Invalid metadata input');process.exitCode=2}
 }
}
