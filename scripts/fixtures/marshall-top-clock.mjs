// Invented ordinary PvP opening bytes for Marshall clock source tests only.
// No report/cache access, battle outcomes or external assets.
const A=[50009,50006,50008,50021,50013],B=[50017,50018,50019,50020,50027]
const passive={50009:500935,50006:500635,50021:502135,50013:501335,50017:501735,50018:501835,50019:501935,50020:502035,50027:502735}
const v=value=>{let n=BigInt(value);const out=[];while(n>127n){out.push(Number(n&127n)|128);n>>=7n}return [...out,Number(n)]}
const s=(k,x)=>[...v(k*8),...v(x)],msg=(k,b)=>[...v(k*8+2),...v(b.length),...b]
const f=(k,x)=>{const a=new Uint8Array(4);new DataView(a.buffer).setFloat32(0,x,true);return [...v(k*8+5),...a]}
const text=x=>[...new TextEncoder().encode(x)]
export function marshallTopClockWire({side=0,weapon=0,level=30,rank=26,skill=500855,slot=2,weaponEncoding='normal',carryEncoding='normal',combined=false,mode=8,
 id=1234567890123456789n,name='Synthetic Marshall top clock',rate=.42,extraCarries=[]}={}) {
 const ids=side?[...B,...A]:[...A,...B]
 const weaponField=weaponEncoding==='duplicate'?[...s(18,weapon),...s(18,weapon)]:weaponEncoding==='wrong-wire'?f(18,weapon):weapon==null?[]:s(18,weapon)
 const ownCarry=[...msg(5,[...s(1,skill),...s(2,level),...(carryEncoding==='duplicate-level'?s(2,level):[]),...s(3,slot)]),
  ...extraCarries.flatMap(([id,lv,pos])=>msg(5,[...s(1,id),...s(2,lv),...s(3,pos)]))]
 const units=ids.flatMap((id,k)=>msg(8,[...s(1,id),...s(2,150),...s(3,k+1),...s(7,30000000),...s(9,30000000),...s(10,id===50008?rank:26),...s(16,1),
   ...(id===50008?weaponField:s(18,0)),...s(20,0),...s(25,0),...msg(6,[...s(1,50015),...f(2,100000+k)]),
   ...(id===50008?msg(6,[...s(1,75750),...f(2,rate)]):[]),
   ...(id===50008?ownCarry:msg(5,[...s(1,passive[id]),...s(2,1),...s(3,4)]))]))
 const players=[side?name+' other':name,side?name:name+' other'].flatMap(n=>msg(6,msg(1,[...msg(2,text(n)),...s(4,98765)])))
 return Uint8Array.from([...s(1,id),...s(2,mode),...s(20,8),...(combined?s(23,1):[]),...players,...units])
}
