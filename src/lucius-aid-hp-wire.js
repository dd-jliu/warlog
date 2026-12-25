// Private opening evidence only. Ordinary reads retain a bounded HP-source
// witness for comparison, never opening authority; enhanced reads may also
// attest the typed actor rows. No bytes are reread, fetched or serialized.
import {originalOpeningWire} from './opening-wire.js'
import {agreesDvaStormSource} from './dva-unit-source.js'

const witnesses=new WeakMap(),openings=new WeakMap()
const fields=new Set([1,2,3,7,9,10,16,18,19,20,25])
const required=[1,2,3,7,9,10,16,18,25]
const width=n=>{let w=1;for(;n>=128n;n>>=7n)w++;return w}
const goodIndex=i=>Number.isSafeInteger(i)&&i>=1&&i<=10
const samePair=(a,b)=>a&&b&&['id','index','level','rank','weapon','weaponPower','awakening','summon','opening','max'].every(k=>Object.is(a[k],b[k]))

export function luciusAidHpWireObserver(){
 const units=new WeakMap(),rootUnits=new Set()
 let badEnvelope=false
 return {
  unit(o,tag,raw,v,tagBytes,valueBytes,within){
   const f=Number(tag>>3n)
   if(!within||tag<8n||tag>0xffffffffn){
    const row=units.get(o)??new Map();row.set(-1,null);units.set(o,row);return
   }
   if(!fields.has(f))return
   const row=units.get(o)??new Map()
   const hp=f===7||f===9
   const good=tag===BigInt(f)*8n&&tagBytes===width(tag)&&typeof raw==='bigint'&&
    raw>=0n&&raw<=(hp?BigInt(Number.MAX_SAFE_INTEGER):0x7fffffffn)&&valueBytes===width(raw)&&
    (hp?v===String(raw):Object.is(v,Number(raw)))
   row.set(f,row.has(f)||!good?null:Number(raw));units.set(o,row)
  },
  envelope(tag,obj,t,h,p,within){
   if(!within||tag<8n||tag>0xffffffffn){badEnvelope=true;return}
   if((tag>>3n)!==8n)return
   if(tag!==66n||t!==1||!obj||typeof obj!=='object'||!Number.isSafeInteger(p)||p<0||
     h!==width(BigInt(p))||rootUnits.has(obj)){badEnvelope=true;return}
   rootUnits.add(obj)
  },
  finish(report,decoded,valid,enhanced){
   if(witnesses.has(report)||!valid||badEnvelope||report.type!==8||report.version!==8||
     !Array.isArray(decoded.units)||decoded.units.length!==10||rootUnits.size!==10||
     decoded.units.some(u=>!rootUnits.has(u)))return
   const rows=new Map(),orig=new Map()
   for(const u of decoded.units){
    const f=units.get(u)
    if(!f||f.has(-1)||required.some(k=>!Number.isSafeInteger(f.get(k))))return
    const id=f.get(1),index=f.get(3),level=f.get(2),rank=f.get(10),max=f.get(7),opening=f.get(9),
      weapon=f.get(18),weaponPower=f.has(19)?f.get(19):null,awakening=f.get(25),summon=f.has(20)?f.get(20):null
    if(!goodIndex(index)||rows.has(index)||id<=0||level<=0||rank<=0||weapon<0||awakening!==0||
      f.get(16)!==1||(f.has(19)&&!Number.isSafeInteger(weaponPower))||(f.has(20)&&summon!==0)||max<=0||opening<0||opening>max||
      u.index!==index||u.heroId!==id||u.unitType!==1)return
    const row=Object.freeze({id,index,level,rank,weapon,weaponPower,awakening,summon,opening,max})
    rows.set(index,row)
    if(enhanced){
     const who={reportId:report.id,side:Math.floor((index-1)/5),slot:(index-1)%5+1,heroId:id}
     const actor=originalOpeningWire(report,who)
     if(actor?.projection?.hp===opening&&actor.rank?.status==='present'&&actor.rank.value===rank&&
       actor.weapon?.status==='present'&&actor.weapon.value===weapon&&
       actor.awakening?.status==='present'&&actor.awakening.value===0&&
       ((summon===null&&actor.summon?.status==='absent')||(summon===0&&actor.summon?.status==='present'&&actor.summon.value===0)))
       orig.set(index,Object.freeze({...row,actor}))
    }
   }
   if(rows.size!==10||![...rows.values()].some(r=>r.id===50021)||[0,1].some(side=>new Set([...rows.values()].filter(r=>Math.floor((r.index-1)/5)===side).map(r=>r.id)).size!==5))return
   witnesses.set(report,rows)
   if(enhanced&&orig.size===10)openings.set(report,orig)
  }
 }
}

// No typed opening values are returned by the ordinary-source witness.
export const hasLuciusAidHpWireWitness=report=>witnesses.get(report)?.size===10
export function agreesLuciusAidHpWire(a,b){
 const x=witnesses.get(a),y=witnesses.get(b)
 return x?.size===10&&y?.size===10&&agreesDvaStormSource(a,b)&&[...x].every(([i,v])=>samePair(v,y.get(i)))
}
export function luciusAidOriginalOpeningHp(report,reportId,side,slot,heroId){
 if(typeof reportId!=='string'||(side!==0&&side!==1)||!Number.isSafeInteger(slot)||slot<1||slot>5||
   !Number.isSafeInteger(heroId)||heroId<=0)return null
 const row=openings.get(report)?.get(side*5+slot)
 return row&&originalOpeningWire(report,{reportId,side,slot,heroId})===row.actor?row:null
}
