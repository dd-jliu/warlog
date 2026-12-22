import {admitsSupportUnlock} from './sim41-support-slot-unlock.js'
import { originalOpeningWire } from './opening-wire.js'
import { hasNoncombinedOpening } from './read.js'

const typed=(field,v)=>field?.status==='present'&&Object.is(field.value,v)
const absentOrZero=field=>field?.status==='absent'||typed(field,0)
const rowKeys={gear:['equipId','equipLv','promote'],effects:['effectId','value'],skills:['skillId','skillLv','slot']}
const sameRows=(a,b,keys)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&
 Array.from(a).every((x,i)=>x&&b[i]&&keys.every(k=>Object.is(x[k],b[i][k])))
// All five selected slots must still be the original formation. Opening-wire
// receipts cannot be recreated from JSON; no replay or outcome is inspected.
export function matchBaseOpening(input,report,eligible,{explicitZeroAwakening=false,expectedRank=26,expectMeasuredTacticSpeed=false,requireUnlocked=false}={}){
 if(!hasNoncombinedOpening(report)||report.type!==8||report.version!==8||typeof input?.reportId!=='string'||
  report.id!==input.reportId||![0,1].includes(input.side)||input.heroes?.length!==5||
  new Set(input.heroes.map(h=>h?.id)).size!==5||report.sides?.length!==2||
  !report.sides.every(s=>s?.npc===false&&s.monster===0&&s.heroes?.length===5)||!Array.isArray(report.units))return null
 const i=input.heroes.findIndex(eligible)
 if(i<0)return null
 const matched=input.heroes.every((hero,k)=>{
  const slot=k+1,index=input.side*5+slot,orig=report.sides[input.side].heroes[k]
  const rows=report.units.filter(u=>u?.index===index), unit=rows[0]
  const wire=originalOpeningWire(report,{reportId:input.reportId,side:input.side,slot,heroId:hero?.id})
  const p=wire?.projection
  if(!p||rows.length!==1||unit.heroId!==hero.id||orig?.id!==hero.id||orig.unitIndex!==index||
   (hero.unitIndex!==undefined&&hero.unitIndex!==index)||unit.unitType!==1||
   ![hero,orig,unit].every(h=>(h.unitType===undefined||h.unitType===1)&&(h.summonId===undefined||h.summonId===0))||
   !absentOrZero(wire.summon)||!Number.isSafeInteger(p.hp)||p.hp<=0||
   ![hero,orig,unit].every(h=>h.hp===p.hp&&sameRows(h.effects??[],p.effects??[],rowKeys.effects))||
   ![hero,orig].every(h=>sameRows(h.gear??[],p.gear??[],rowKeys.gear))||
   hero.star!==orig.star||orig.star!==unit.rankLv||
   !(typed(wire.rank,hero.star)||wire.rank.status==='absent'&&hero.star===undefined)||
   hero.weapon!==orig.weapon||orig.weapon!==unit.weapon||
   !(typed(wire.weapon,hero.weapon)||wire.weapon.status==='absent'&&hero.weapon===0))return false
  const skills=wire.skillCarry.status==='present'?wire.skillCarry.rows:wire.skillCarry.status==='unobserved'?[]:null
  if(!skills||![hero,orig,unit].every(h=>sameRows(h.skills??[],skills,rowKeys.skills)))return false
  if(k!==i)return true
  // Keep each lane's provenance contract: legacy marker updates require genuinely unobserved
  // speed; an opt-in new clock requires a present typed value. A row without a value is neither.
  return typed(wire.rank,expectedRank)&&typed(wire.weapon,0)&&(explicitZeroAwakening?typed(wire.awakening,0):absentOrZero(wire.awakening))&&
   [hero,orig,unit].every(h=>h.awakenLv===undefined||h.awakenLv===0)&&
   wire.skillCarry.status==='present'&&(expectMeasuredTacticSpeed
    ? typed(wire.tacticSpeed,0)||typed(wire.tacticSpeed,Math.fround(.1)) : wire.tacticSpeed?.status==='unobserved')
 })
 return matched&&(!requireUnlocked||admitsSupportUnlock(input.heroes[i],input,report))?{slot:i+1}:null
}
