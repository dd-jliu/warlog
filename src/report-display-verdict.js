// Report-presentation only. Never change replay data, analyze(), or eligibility for Fit.
import { isOrdinaryReportAnalysis } from './report-analysis-mode.js'
import { soldierSettlement } from './soldier-settlement.js'
const unknown=(reason)=>({winner:null,reason})
export function reportDisplayVerdict(report){
  if(!isOrdinaryReportAnalysis(report))return unknown('mode')
  const s=report.sides.map(side=>soldierSettlement(side))
  if(s.some(x=>x.issues.length||x.units.survive.state==='conflict'))return unknown('settlement-conflict')
  const alive=s.map(x=>!x.adjusted&&['observed','derived'].includes(x.units.survive.state)
    ? x.units.survive.value>0 : null)
  const inferred=alive.includes(null)||alive[0]===alive[1]?null:alive[0]?0:1
  // Only 1 is mapped to a winner for ordinary reports. An unfamiliar code is not
  // an absent result or an indication of a draw.
  if(report.fightResult!=null){
    if(report.fightResult!==1)return unknown('unrecognized-result')
    if(inferred===1)return unknown('encoded-settlement-conflict')
    return {winner:0,reason:'encoded'}
  }
  return inferred===null?unknown('settlement-insufficient'):{winner:inferred,reason:'settlement'}
}
