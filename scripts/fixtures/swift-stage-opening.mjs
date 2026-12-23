// Synthetic openers only, no report file, credentials, or game outcomes.
import {make,carry,scalar,float,speed} from './gold17-support-opening.mjs';
import {read} from '../../src/read.js';import {toPlayer} from '../../src/players.js';
const ids=[50006,50009,50022,50021,50014,50010,50016,50017,50014,50012];
const c=(i,lv,slot)=>[i,lv,slot];export const SHOT=501561,STATE=501562;
export function swiftFixture({side=0,stage=29,kind='clean',childs=[SHOT,STATE],swapped=false}={}){
 const w=stage,wire=kind==='missing-stage'?[]:kind==='duplicate-stage'?[...scalar(18,30),...scalar(18,w)]:kind==='malformed-stage'?float(18,w):scalar(18,w);
 const rowMap=new Map([[SHOT,swapped?7:5],[STATE,swapped?5:6],[501560,swapped?6:7]]);
 const rows=[c(w>=1?501545:501505,30,1),c(w>=10?501555:501515,30,2),c(501525,30,3),c(501535,1,4),...(w>=20?[c(501560,1,rowMap.get(501560))]:[]),...childs.map(id=>c(id,1,rowMap.get(id)))];
 if(kind==='duplicate-shot')rows.push(c(SHOT,1,8));
 const j=side*5+2,bytes=make({j,heroId:50015,mode:kind==='duel'?24:8,rank:26,unitIds:ids,carries:rows.flatMap(s=>carry(...s)),opening:[...wire,...scalar(25,0),...scalar(20,0)],effect:speed(float(2,1000),50015)});
 const r=read(bytes,{openingWire:kind!=='no-proof'}),p=r.sides.map((_,k)=>toPlayer(r,k));let selected=p[side],h=selected.heroes[2],oh=r.sides[side].heroes[2],u=r.units.find(u=>u.index===j+1);
 if(kind==='selected-stage')h.weapon=30;
 else if(kind==='rawside-stage')oh.weapon=30;
 else if(kind==='unit-stage')u.weapon=30;
 else if(kind==='selected-summon')h.summonId=911;
 else if(kind==='rawside-unit-type')oh.unitType=2;
 else if(kind==='unit-summon')u.summonId=911;
 else if(kind==='selected-child-level')h.skills.find(s=>s.skillId===SHOT).skillLv=2;
 else if(kind==='source-slot')oh.skills=oh.skills.map(s=>s.skillId===SHOT?{...s,slot:9}:s);
 else if(kind==='foreign-id')p[side]={...selected,reportId:String(BigInt(selected.reportId)+1n)};
 else if(kind==='manual')p[side]=JSON.parse(JSON.stringify(selected)),delete p[side].reportId;
 else if(kind==='same-id-distinct')p[side]=toPlayer(read(make({j,heroId:50015,mode:24,rank:26,unitIds:ids,carries:rows.flatMap(s=>carry(...s)),opening:[...wire,...scalar(25,0),...scalar(20,0)],effect:speed(float(2,1000),50015)})),side);
 else if(kind==='reordered')p[side]={...selected,heroes:[h,...selected.heroes.slice(0,2),...selected.heroes.slice(3)]};
 else if(kind==='changed-gear')h.gear=[{equipId:900000,equipLv:0,promote:0}];
 return {r,p,bytes,side,j,rows};
}
