// Selected-engine boundary: a dedicated original receipt can change one runtime-only input.
import { gorillaEntryOf, read } from './read.js'
import { sameTroopSource } from './gorilla-entry-source.js'
const count=n=>Number.isSafeInteger(n)&&n>=0
const kind='gorilla-deployed-opening'
export const isGorillaEntry=x=>x?.kind===kind
export function browserGorillaEntryReport(p,r,bytes,selected=p){
  try{
    if(!r||p?.reportId!==r.id||r.version!==8||![8,24].includes(r.type)||!count(p.soldiers)||
       !count(p.gorilla?.soldiers)||p.heroes?.length!==5)return null
    if(selected?.side!==p.side||!sameTroopSource(selected,r,r))return null
    if(!bytes)return gorillaEntryOf(p,r)!==null?r:null
    // Do not touch the cache for full-capacity, unknown or edited inputs. Never fetch.
    const counts=p.heroes.map(h=>h.soldiers===undefined?0:h.soldiers)
    if(!counts.every(count)||counts.reduce((a,b)=>a+b,p.gorilla.soldiers)<=p.soldiers)return null
    const source=read(bytes,{deploymentWire:true})
    return source.id===r.id&&gorillaEntryOf(p,source)!==null&&gorillaEntryOf(p,r,source)!==null?source:null
  }catch{return null}
}
export function pairWithGorillaEntry(pair,reports,meta){
  if(!Array.isArray(reports)||reports.length!==2)return {pair,meta}
  const applied=[...meta.applied]
  const local=pair.map((p,side)=>{
    let entry
    try{entry=gorillaEntryOf(p,reports[side])}catch{return p}
    if(entry===null)return p
    applied.push({kind,side,capacity:p.gorilla.soldiers,entry})
    return {...p,gorilla:{...p.gorilla,soldiers:entry}}
  })
  return applied.length===meta.applied.length?{pair,meta}:{pair:local,meta:{...meta,reason:null,applied}}
}
export function gorillaEntryNotes(rows,lang){
  return rows.filter(isGorillaEntry).map(({side,entry,capacity})=>{
    const s=side===0?'A':'B'
    if(lang==='zh')return s+' 的 Gorilla 按实际入场的 '+entry+' 名士兵计算，而不是带兵上限 '+capacity+'。'
    if(lang==='de')return s+': Für den Gorilla zählen '+entry+' angetretene Soldaten statt der Kapazität von '+capacity+'.'
    return s+': The Gorilla entered with '+entry+' troops; its capacity of '+capacity+' is not used as the deployed count.'
  })
}
