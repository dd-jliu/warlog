// Authored protobuf fixture. Does not read a report, cache or account.
const cat=(...chunks)=>Buffer.concat(chunks.flat(Infinity).filter(x=>x!=null))
export function vint(x){let n=BigInt.asUintN(64,BigInt(x)),o=[]
  while(n>127n){o.push(Number(n&127n)|128);n>>=7n}return Buffer.from([...o,Number(n)])}
export const s=(k,n)=>cat(vint(k*8),vint(n))
export const m=(k,...v)=>{const b=cat(v);return cat(vint(k*8+2),vint(b.length),b)}
export const countRow=(id,n)=>cat(s(1,id),s(6,n))
export const troop=(id,n)=>m(24,s(1,id),m(2,countRow(id,n)))
export function gorillaOpening(opts={}){
  const {id=1234567890123456789n,owner=0,mode=8,actual=50,regular=100,cap=350,addG=true,optionalRows=true,
    unitFields=(j,slot,fields)=>fields,sideFields=(j,fields)=>fields,extraUnits=[],header=[]}=opts
  const side=j=>{const n=j===owner?regular*5+(addG?actual:0):600
    const f={identity:m(1,m(1,Buffer.from('synthetic-'+j)),m(2,Buffer.from('s'+j))),
      cap:s(13,n+700),entry:s(14,n),types:optionalRows?m(12,countRow(3014,n)):null}
    return m(6,...Object.values(sideFields(j,f)))}
  const ids=[50009,50006,50007,50013,50018,50010,50016,50021,50020,50014]
  const unit=(j,slot,id,idx,t,maximum,entry)=>{
    const f={id:s(1,id),index:s(3,idx),maxHp:s(7,4000),hp:s(9,3000),capacity:s(13,maximum),
      type:s(16,t),counts:troop(3014,entry)}
    return m(8,...Object.values(unitFields(j,slot,f)))}
  const units=ids.map((id,k)=>unit(Math.floor(k/5),k%5+1,id,k+1,1,160,Math.floor(k/5)===owner?regular:120))
  if(addG)units.push(unit(owner,6,1000000,13+owner,4,cap,actual))
  return cat(s(1,id),s(2,mode),s(20,8),...header,side(0),side(1),units,extraUnits)
}
