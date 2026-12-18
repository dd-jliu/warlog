import {baseLogScale,scaleOf} from '../src/scalemodel.js'
const exactTypeId=Object.freeze({physical:76058,energy:76059})
const fraction=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<1
const modelTypes={physical:0,energy:1,unknown:null}
const own=(o,k)=>Object.getOwnPropertyDescriptor(o??{},k)?.value
// Diagnostic only. Inputs are explicit aggregate resistance endpoints, not item tooltips.
export function compare({target,type,oldValue,newValue,attribution,ownPower,foePower}) {
 const id=own(exactTypeId,type)
 if(!id)return {status:'abstain',reason:'unresolved-damage-type'}
 if(attribution!=='synthetic-isolated-aggregate'||!fraction(oldValue)||!fraction(newValue)||
    own(target?.res,id)!==oldValue||!(ownPower>0)||!(foePower>0))
   return {status:'abstain',reason:'unverified-resistance-endpoint'}
 const t=modelTypes[type]
 const b0=baseLogScale(target,t,ownPower,foePower)
 const edited={...target,res:{...target.res,[id]:newValue}}
 const b1=baseLogScale(edited,t,ownPower,foePower)
 const patched=b0+(Math.log1p(-newValue)-Math.log1p(-oldValue))
 const deltas={stockLog:b1-b0,literalLog:patched-b0}
 const clipped=[b0,b1,patched].some(b=>Math.exp(b)!==scaleOf(b))
 return {status:clipped?'clipped':'comparable',baseLog:b0,stockLog:b1,literalLog:patched,
  stockScale:scaleOf(b1),literalScale:scaleOf(patched),baselineScale:scaleOf(b0),
  stockDelta:deltas.stockLog,literalDelta:deltas.literalLog}
}
