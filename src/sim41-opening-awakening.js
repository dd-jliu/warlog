import { originalOpeningWire } from './opening-wire.js'

const own=(o,k)=>o&&typeof o==='object'?Object.getOwnPropertyDescriptor(o,k)?.value:undefined
const uint=n=>Number.isSafeInteger(n)&&n>=0
function sameRows(a,b,fields) {
  return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&
    Array.from({length:a.length},(_,i)=>i).every(i=>{
      const x=own(a,i), y=own(b,i)
      return !!x&&!!y&&fields.every(k=>Object.is(own(x,k),own(y,k)))
    })
}

// A saved squad loses awakening. The report's display default is not an
// observed zero. These narrow estimates can reuse an already-opened original
// but never fetch it, consult outcomes/actions or infer absence as zero.
export function proveV41OpeningNonAwakening(raw,roster,openedReport) {
  const claimed=own(raw,'awakenLv')
  if (roster!=null&&typeof roster!=='object') return null
  if (!roster||!('reportId' in roster))
    return claimed===0?'explicit-non-report-zero':null
  if (claimed!=null&&claimed!==0) return null
  const reportId=own(roster,'reportId'), originalSide=own(roster,'side')
  const sides=own(openedReport,'sides'), units=own(openedReport,'units')
  if (typeof reportId!=='string'||!reportId||own(openedReport,'id')!==reportId||
      own(openedReport,'version')!==8||(originalSide!==0&&originalSide!==1)||
      !Array.isArray(sides)||sides.length!==2||
      ![own(sides,0),own(sides,1)].every(s=>own(s,'npc')===false&&own(s,'monster')===0&&own(s,'heroes')?.length===5)||
      !Array.isArray(units)) return null

  // Match the same unique original actor by typed wire address, exact carry,
  // opening inputs, rank and EW. Position/gear changes are not awakening.
  const selected=own(roster,'heroes'), original=own(sides[originalSide],'heroes')
  if (!Array.isArray(selected)||selected.length!==5||!selected.includes(raw)||!Array.isArray(original)) return null
  const ids=new Set(Array.from({length:5},(_,i)=>own(own(selected,i),'id'))), sourceIds=Array.from({length:5},(_,i)=>own(own(original,i),'id'))
  if(ids.size!==5||new Set(sourceIds).size!==5||!sourceIds.every(id=>uint(id)&&id>0&&ids.has(id)))return null
  const id=own(raw,'id'), rank=own(raw,'star'), weapon=own(raw,'weapon'), hp=own(raw,'hp')
  const i=sourceIds.indexOf(id)
  if(i<0||!uint(rank)||!uint(weapon)||!Number.isFinite(hp)||hp<=0)return null
  const at=5*originalSide+i+1, source=own(original,i)
  const matched=units.filter(u=>own(u,'index')===at), unit=matched[0]
  const stage=originalOpeningWire(openedReport,{reportId,side:originalSide,slot:i+1,heroId:id})?.awakening
  if (own(source,'unitIndex')!==at||matched.length!==1||
      own(unit,'heroId')!==id||own(unit,'unitType')!==1||own(unit,'summonId')!==0||
      stage?.status!=='present'||stage.value!==0||own(unit,'awakenLv')!==0||own(unit,'rankLv')!==rank||own(source,'star')!==rank||
      own(unit,'weapon')!==weapon||own(source,'weapon')!==weapon||
      own(unit,'hp')!==hp||own(source,'hp')!==hp) return null
  for(const [key,fields] of [['skills',['skillId','skillLv','slot']],['effects',['effectId','value']]])
    if(!sameRows(own(raw,key),own(source,key),fields)||!sameRows(own(raw,key),own(unit,key),fields))return null
  return 'matched-opened-original-zero'
}
