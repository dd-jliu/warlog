import {gorillaOpening,s,m,countRow} from '../scripts/fixtures/gorilla-opening.mjs'
import {checkMarkerInBrowser} from './simulator-scarlett-top.browser-cases.mjs'

export function makeGorillaEntryCases({read,toPlayer,fixtures}){
  return ['eligible','ambiguous'].map((key,i)=>{
    const id=String(1000000000000000091n+BigInt(i)),name='Synthetic Gorilla entry '+key
    const bin=gorillaOpening({id,sideFields:(j,f)=>({...f,
      identity:m(1,m(2,Buffer.from(j?'Synthetic bench opponent':name)),s(4,98765)),
      power:s(6,8100000),cap:null,
      types:!j&&key==='ambiguous'?m(12,countRow(3015,550)):f.types})})
    const p=toPlayer(read(bin),0)
    // Existing local BIN restoration supplies these fields on the normal page.
    for(const h of p.heroes)delete h.soldiers
    fixtures.push(p);return {id,name,key,bin:bin.toString('base64')}
  })
}
export const checkGorillaEntryInBrowser=opts=>checkMarkerInBrowser(opts,{
  en:/^A: The Gorilla entered with 50 troops; its capacity of 350/,
  zh:/^A 的 Gorilla 按实际入场的 50 名士兵计算，而不是带兵上限 350/,
  de:/^A: Für den Gorilla zählen 50 angetretene Soldaten statt der Kapazität von 350/
})
