const finite=Number.isFinite
const rank=(rows,key)=>{
 if(rows.some(x=>!finite(x[key])||x[key]<=0||x.hp>x[key]))return null
 const ranked=rows.map(x=>({slot:x.slot,f:x.hp/x[key]})).sort((a,b)=>a.f-b.f)
 if(!ranked.length||ranked[1]&&Math.abs(ranked[0].f-ranked[1].f)<1e-12)return null
 return ranked[0].slot
}
// One rank calculation for the retrospective observer and the detached live issue.
export const comparePrimaryHp = live => ({byOpening:rank(live,'openingHp'),byMax:rank(live,'maxHp')})
// Synthetic, immutable opening snapshot must be supplied independently of the trace.
// The preceding model trace entry is after its own resolution, before Swift.
export function observePrimary({trace,rosters,sourceOrdered=false}){
 if(!sourceOrdered||!Array.isArray(trace)||rosters?.length!==2)return []
 return trace.flatMap((cast,i)=>{
  if(cast.heroId!==50015||cast.skillId!==501545||![0,1].includes(cast.side)||![1,2,3,4,5].includes(cast.slot))return []
  const side=1-cast.side, roster=rosters[side], previous=trace[i-1]
  const current=previous?.hp?.[side]??(i===0?roster?.map(x=>x.openingHp):null)
  if(!Array.isArray(roster)||!Array.isArray(current)||current.length!==roster.length||
     (previous&&!(previous.t<cast.t))||roster.some((x,k)=>x.unitType!==1||x.eligible!==true||x.slot!==k+1||
      !finite(current[k])||current[k]<0||!finite(x.openingHp)||x.openingHp<=0)||
     cast.hits?.length!==1)
    return [{status:'abstain',reason:'unresolved-order-roster-or-primary'}]
  const live=roster.map((x,k)=>({...x,hp:current[k]})).filter(x=>x.hp>0)
  const stock=cast.hits[0].slot
  if(!live.some(x=>x.slot===stock))return [{status:'abstain',reason:'unresolved-stock-primary'}]
  const {byOpening,byMax}=comparePrimaryHp(live)
  if(byOpening===null||byMax===null)
    return [{status:'abstain',reason:'unproved-denominator-or-tie',stock,byOpening,byMax}]
  return [{status:byMax===byOpening?'agree':'discriminator',stock,byOpening,byMax,t:cast.t}]
 })
}
